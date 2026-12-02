package cl.furgonapp.cotizaciones;

import cl.furgonapp.autenticacion.*;
import cl.furgonapp.contratos.*;
import cl.furgonapp.cobertura.*;
import cl.furgonapp.furgonistas.*;
import cl.furgonapp.notificaciones.*;
import cl.furgonapp.tarifas.*;
import cl.furgonapp.compartido.*;
import cl.furgonapp.usuarios.*;
import java.math.BigDecimal;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * SOLICITUD → OFERTA → CONTRATO. Las reglas del negocio están aquí. Para cupos, abre aceptarOfertaYReservarCupo.
 */
@Service
@Transactional
public class ServicioCotizaciones {

  private final Repositorios repositorios;
  private final UsuarioAutenticado actor;
  private final ServicioFurgonistas drivers;
  private final ServicioTarifas pricing;
  private final ServicioGeocodificacion geo;
  private final ServicioNotificaciones notifications;
  public final BigDecimal maxDeviation;

  public ServicioCotizaciones(
    Repositorios repositorios,
    UsuarioAutenticado a,
    ServicioFurgonistas servicioFurgonistas,
    ServicioTarifas p,
    ServicioGeocodificacion g,
    ServicioNotificaciones n,
    @Value("${app.max-price-deviation-percentage}") BigDecimal porcentajeMaximoDesviacion
  ) {
    this.repositorios = repositorios;
    actor = a;
    drivers = servicioFurgonistas;
    pricing = p;
    geo = g;
    notifications = n;
    maxDeviation = porcentajeMaximoDesviacion;
    if (porcentajeMaximoDesviacion.signum() < 0) throw new IllegalArgumentException(
      "El margen debe ser positivo."
    );
  }

  /** Comprueba colegio guardado, cobertura y disponibilidad. Crea la solicitud con estimación del servidor y avisa al furgonista. */
  public Cotizacion crearSolicitud(Peticiones.NuevaCotizacion datos) {
    actor.exigirRol(Rol.APODERADO);
    var usuario = actor.obtener();
    if (
      !repositorios
        .savedInstitutions()
        .existsByGuardianIdAndInstitutionId(usuario.id, datos.institutionId())
    ) throw ErrorDeNegocio.bad(
      "Guarda la institución antes de solicitar una cotización."
    );
    var furgonista = repositorios
      .drivers()
      .lockById(datos.driverId())
      .orElseThrow(ErrorDeNegocio::missing);
    var commune = geo.validarComuna(datos.address(), datos.commune());
    if (
      !drivers.puedeAtenderViaje(furgonista, datos.institutionId(), commune, datos.latitude(), datos.longitude())
    ) throw ErrorDeNegocio.conflict(
      "El furgonista ya no está disponible para esta zona e institución."
    );
    var cotizacion = new Cotizacion();
    cotizacion.guardianId = usuario.id;
    cotizacion.driverId = furgonista.id;
    cotizacion.institutionId = datos.institutionId();
    cotizacion.address = datos.address();
    cotizacion.commune = commune;
    cotizacion.pickupLatitude = datos.latitude(); cotizacion.pickupLongitude = datos.longitude();
    cotizacion.suggestedPrice = pricing.estimarMensualidad(commune, datos.institutionId());
    repositorios.quotes().save(cotizacion);
    notifications.crearNotificacion(
      furgonista.userId,
      "Nueva solicitud de cotización",
      usuario.firstName + " solicita transporte desde " + commune,
      cotizacion.id
    );
    return cotizacion;
  }

  /** Obtiene la cotización con bloqueo de escritura hasta que termine la transacción; evita resolver la misma oferta dos veces. */
  private Cotizacion bloquearCotizacion(UUID id) {
    return repositorios.quotes().lockById(id).orElseThrow(ErrorDeNegocio::missing);
  }

  /** Solo el furgonista involucrado o ADMIN puede pasar una solicitud de SOLICITADA a EN_REVISION. */
  public void marcarEnRevision(UUID id) {
    var cotizacion = bloquearCotizacion(id);
    exigirFurgonistaDeCotizacion(cotizacion);
    if (cotizacion.status != EstadoCotizacion.SOLICITADA) throw ErrorDeNegocio.conflict(
      "La solicitud ya fue revisada."
    );
    cotizacion.status = EstadoCotizacion.EN_REVISION;
  }

  /** Comprueba que quien responde es el dueño del perfil furgonista de esta solicitud o un administrador. */
  private void exigirFurgonistaDeCotizacion(Cotizacion cotizacion) {
    actor.exigirRol(Rol.FURGONISTA);
    actor.exigirPropietario(repositorios.drivers().findById(cotizacion.driverId).orElseThrow().userId);
  }

  /** Comprueba estado y propietario. El precio no puede superar la estimación más el margen configurado; avisa al apoderado. */
  public void enviarOferta(UUID id, Peticiones.OfertaMensual datos) {
    var cotizacion = bloquearCotizacion(id);
    exigirFurgonistaDeCotizacion(cotizacion);
    if (
      cotizacion.status != EstadoCotizacion.SOLICITADA && cotizacion.status != EstadoCotizacion.EN_REVISION
    ) throw ErrorDeNegocio.conflict("La cotización no admite nuevas ofertas.");
    var precioMaximo = cotizacion.suggestedPrice.multiply(
      BigDecimal.ONE.add(maxDeviation.movePointLeft(2))
    );
    if (datos.monthlyPrice().compareTo(precioMaximo) > 0) throw ErrorDeNegocio.bad(
      "La oferta excede el rango permitido por FurgonApp."
    );
    cotizacion.offeredPrice = datos.monthlyPrice();
    cotizacion.status = EstadoCotizacion.OFERTA_ENVIADA;
    notifications.crearNotificacion(
      cotizacion.guardianId,
      "Tu oferta está lista",
      "Recibiste una oferta por $" + cotizacion.offeredPrice + " mensuales.",
      cotizacion.id
    );
  }

  /** Acepta la oferta y crea el contrato en una transacción. Bloquea cotización, perfil y vehículo; vuelve a contar cupos antes de reservar. */
  public Contrato aceptarOfertaYReservarCupo(UUID id) {
    // 1. Bloquear la oferta impide aceptarla dos veces al mismo tiempo.
    var cotizacion = bloquearCotizacion(id);
    actor.exigirRol(Rol.APODERADO);
    actor.exigirPropietario(cotizacion.guardianId);
    if (cotizacion.status != EstadoCotizacion.OFERTA_ENVIADA) throw ErrorDeNegocio.conflict(
      "Esta oferta ya fue resuelta o aún no fue enviada."
    );
    // 2. El orden perfil -> vehículo también lo respeta la edición de capacidad.
    // Así, dos familias que intentan tomar el último asiento deben esperar su turno.
    var furgonista = repositorios.drivers().lockById(cotizacion.driverId).orElseThrow(ErrorDeNegocio::missing);
    var vehiculo = repositorios
      .vehicles()
      .lockByDriverId(cotizacion.driverId)
      .orElseThrow(ErrorDeNegocio::missing);
    // 3. La disponibilidad pudo cambiar desde que se envió la oferta: revalidarla aquí.
    if (
      !drivers.puedeAtenderViaje(furgonista, cotizacion.institutionId, cotizacion.commune, cotizacion.pickupLatitude, cotizacion.pickupLongitude)
    ) throw ErrorDeNegocio.conflict(
      "El furgonista ya no cumple las condiciones o no tiene cupos disponibles."
    );
    if (
      repositorios.contracts().countByVehicleIdAndStatus(vehiculo.id, EstadoContrato.ACTIVO) >=
      vehiculo.capacity
    ) throw ErrorDeNegocio.conflict("No quedan cupos disponibles.");
    // 4. El contrato activo ocupa el asiento. No se guarda un contador de cupos paralelo.
    var contrato = new Contrato();
    contrato.quoteId = cotizacion.id;
    contrato.guardianId = cotizacion.guardianId;
    contrato.driverId = cotizacion.driverId;
    contrato.institutionId = cotizacion.institutionId;
    contrato.vehicleId = vehiculo.id;
    contrato.monthlyPrice = cotizacion.offeredPrice;
    repositorios.contracts().saveAndFlush(contrato);
    // 5. Contrato, estado y avisos se confirman juntos por @Transactional.
    // Si una validación lanza una excepción, la operación se revierte completa.
    cotizacion.status = EstadoCotizacion.ACEPTADA;
    notifications.crearNotificacion(
      furgonista.userId,
      "Oferta aceptada · nuevo contrato",
      "Se reservó un cupo en tu vehículo.",
      cotizacion.id
    );
    notifications.crearNotificacion(
      cotizacion.guardianId,
      "Contrato activo",
      "Tu cupo está reservado. Pago pendiente de implementación.",
      cotizacion.id
    );
    return contrato;
  }

  /** Cierra una cotización abierta. El apoderado cancela si aún no hay oferta; los demás rechazos usan RECHAZADA. */
  public void rechazarOCancelar(UUID id) {
    var cotizacion = bloquearCotizacion(id);
    var usuario = actor.obtener();
    var furgonista = repositorios.drivers().findById(cotizacion.driverId).orElseThrow();
    if (
      usuario.role != Rol.ADMIN &&
      !usuario.id.equals(cotizacion.guardianId) &&
      !usuario.id.equals(furgonista.userId)
    ) throw ErrorDeNegocio.forbidden();
    if (
      cotizacion.status == EstadoCotizacion.ACEPTADA ||
      cotizacion.status == EstadoCotizacion.RECHAZADA ||
      cotizacion.status == EstadoCotizacion.CANCELADA
    ) throw ErrorDeNegocio.conflict("La cotización ya fue resuelta.");
    if (
      usuario.id.equals(cotizacion.guardianId) && cotizacion.status != EstadoCotizacion.OFERTA_ENVIADA
    ) cotizacion.status = EstadoCotizacion.CANCELADA;
    else cotizacion.status = EstadoCotizacion.RECHAZADA;
    notifications.crearNotificacion(
      usuario.id.equals(cotizacion.guardianId) ? furgonista.userId : cotizacion.guardianId,
      "Cotización cerrada",
      "La solicitud fue rechazada o cancelada.",
      cotizacion.id
    );
  }
}
