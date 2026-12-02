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
// Spring registra esta clase como servicio e inyecta sus dependencias.
@Service
// Ejecuta el método dentro de una transacción; los errores no comprobados revierten los cambios
// pendientes.
@Transactional
public class ServicioCotizaciones {

  // acceso a las consultas de todos los módulos de la base de datos
  private final Repositorios repositorios;
  // cuenta actual y comprobación de permisos
  private final UsuarioAutenticado actor;
  // reglas del perfil, vehículo, cobertura y disponibilidad
  private final ServicioFurgonistas drivers;
  // proveedor de la mensualidad sugerida
  private final ServicioTarifas pricing;
  // validación de la comuna y dirección recibidas
  private final ServicioGeocodificacion geo;
  // creación de avisos internos
  private final ServicioNotificaciones notifications;
  public final BigDecimal maxDeviation;

  // Constructor de ServicioCotizaciones: Spring le entrega las dependencias que se conservan para
  // atender las operaciones de esta clase.
  public ServicioCotizaciones(
    // acceso a las consultas de todos los módulos de la base de datos
    Repositorios repositorios,
    // cuenta actual y comprobación de permisos
    UsuarioAutenticado a,
    // reglas del perfil, vehículo, cobertura y disponibilidad
    ServicioFurgonistas servicioFurgonistas,
    // proveedor de la mensualidad sugerida
    ServicioTarifas p,
    // validación de la comuna y dirección recibidas
    ServicioGeocodificacion g,
    // creación de avisos internos
    ServicioNotificaciones n,
    // porcentaje máximo que puede superar una oferta al estimado. @Value toma su valor de las
    // propiedades de configuración de Spring.
    @Value("${app.max-price-deviation-percentage}") BigDecimal porcentajeMaximoDesviacion
  ) {
    // Guarda en repositorios el argumento recibido por el constructor; los métodos de esta clase
    // podrán reutilizarlo sin crear otra instancia.
    this.repositorios = repositorios;
    // Guarda en actor el argumento recibido por el constructor; los métodos de esta clase podrán
    // reutilizarlo sin crear otra instancia.
    actor = a;
    // Guarda en drivers el argumento recibido por el constructor; los métodos de esta clase podrán
    // reutilizarlo sin crear otra instancia.
    drivers = servicioFurgonistas;
    // Guarda en pricing el argumento recibido por el constructor; los métodos de esta clase podrán
    // reutilizarlo sin crear otra instancia.
    pricing = p;
    // Guarda en geo el argumento recibido por el constructor; los métodos de esta clase podrán
    // reutilizarlo sin crear otra instancia.
    geo = g;
    // Guarda en notifications el argumento recibido por el constructor; los métodos de esta clase
    // podrán reutilizarlo sin crear otra instancia.
    notifications = n;
    // Guarda en maxDeviation el argumento recibido por el constructor; los métodos de esta clase
    // podrán reutilizarlo sin crear otra instancia.
    maxDeviation = porcentajeMaximoDesviacion;
    // Detiene esta operación si se cumple la condición: El margen debe ser positivo.
    if (porcentajeMaximoDesviacion.signum() < 0) throw new IllegalArgumentException(
      "El margen debe ser positivo."
    );
  }

  /** Comprueba colegio guardado, cobertura y disponibilidad. Crea la solicitud con estimación del servidor y avisa al furgonista. */
  public Cotizacion crearSolicitud(
    /* datos recibidos y validados desde la petición */ Peticiones.NuevaCotizacion datos
  ) {
    // Exige el rol de esta operación o ADMIN antes de consultar o modificar datos privados.
    actor.exigirRol(Rol.APODERADO);
    // Recupera la cuenta autenticada y comprueba que siga activa; no toma la identidad del cuerpo
    // del formulario.
    var usuario = actor.obtener();
    // Detiene esta operación si se cumple la condición: Guarda la institución antes de solicitar
    // una cotización.
    if (
      !repositorios
        .savedInstitutions()
        .existsByGuardianIdAndInstitutionId(usuario.id, datos.institutionId())
    ) throw ErrorDeNegocio.bad("Guarda la institución antes de solicitar una cotización.");
    // Obtiene el registro con bloqueo de escritura; otra operación debe esperar hasta que termine
    // esta transacción.
    var furgonista = repositorios
      .drivers()
      .lockById(datos.driverId())
      // Si el Optional está vacío, lanza la excepción indicada en vez de continuar sin un registro
      // válido.
      .orElseThrow(ErrorDeNegocio::missing);
    // Comprueba que haya dirección y comuna y obtiene la comuna recibida; este proveedor no vuelve
    // a consultar Google.
    var commune = geo.validarComuna(datos.address(), datos.commune());
    // Detiene esta operación si se cumple la condición: El furgonista ya no está disponible para
    // esta zona e institución.
    if (
      !drivers.puedeAtenderViaje(
        furgonista,
        datos.institutionId(),
        commune,
        datos.latitude(),
        datos.longitude()
      )
    ) throw ErrorDeNegocio.conflict(
      "El furgonista ya no está disponible para esta zona e institución."
    );
    // Construye Cotizacion en memoria. Todavía no se ha insertado en la base: eso ocurre al llamar
    // save o saveAndFlush.
    var cotizacion = new Cotizacion();
    // Asigna UUID de la cuenta del apoderado al objeto cotizacion; la línea de la derecha indica de
    // qué registro se obtiene.
    cotizacion.guardianId = usuario.id;
    // Asigna UUID del perfil furgonista, distinto del UUID de su cuenta al objeto cotizacion; la
    // línea de la derecha indica de qué registro se obtiene.
    cotizacion.driverId = furgonista.id;
    // Asigna UUID del colegio al objeto cotizacion; el valor se obtiene de los datos o servicios
    // indicados.
    cotizacion.institutionId = datos.institutionId();
    // Asigna dirección escrita al objeto cotizacion; el valor se obtiene de los datos o servicios
    // indicados.
    cotizacion.address = datos.address();
    // Asigna comuna al objeto cotizacion; la línea de la derecha indica de qué registro se obtiene.
    cotizacion.commune = commune;
    // Conserva las dos coordenadas en la solicitud: al aceptar se volverá a validar ese mismo
    // domicilio aunque la cobertura haya cambiado.
    cotizacion.pickupLatitude = datos.latitude();
    /* Asigna longitud de recogida conservada en la cotización al objeto cotizacion; el valor se obtiene de los datos o servicios indicados. */ cotizacion.pickupLongitude =
      datos.longitude();
    // Asigna mensualidad sugerida por el servidor al objeto cotizacion; el valor se obtiene de los
    // datos o servicios indicados.
    cotizacion.suggestedPrice = pricing.estimarMensualidad(commune, datos.institutionId());
    // Entrega el modelo al repositorio para persistirlo. Los cambios se confirman al finalizar
    // correctamente la transacción.
    repositorios.quotes().save(cotizacion);
    // Guarda un aviso interno para el destinatario de esta operación; no envía correo ni un push al
    // teléfono.
    notifications.crearNotificacion(
      furgonista.userId,
      "Nueva solicitud de cotización",
      usuario.firstName + " solicita transporte desde " + commune,
      cotizacion.id
    );
    // Devuelve la solicitud creada para que el controlador pueda entregar su UUID al navegador.
    return cotizacion;
  }

  /** Obtiene la cotización con bloqueo de escritura hasta que termine la transacción; evita resolver la misma oferta dos veces. */
  private Cotizacion bloquearCotizacion(/* identificador único UUID del registro */ UUID id) {
    return repositorios.quotes().lockById(id).orElseThrow(ErrorDeNegocio::missing);
  }

  /** Solo el furgonista involucrado o ADMIN puede pasar una solicitud de SOLICITADA a EN_REVISION. */
  public void marcarEnRevision(/* identificador único UUID del registro */ UUID id) {
    // Obtiene el registro con bloqueo de escritura; otra operación debe esperar hasta que termine
    // esta transacción.
    var cotizacion = bloquearCotizacion(id);
    exigirFurgonistaDeCotizacion(cotizacion);
    // Detiene esta operación si se cumple la condición: La solicitud ya fue revisada.
    if (cotizacion.status != EstadoCotizacion.SOLICITADA) throw ErrorDeNegocio.conflict(
      "La solicitud ya fue revisada."
    );
    // Cambia el estado a EN_REVISION. En un modelo gestionado, JPA detecta esta asignación al
    // confirmar la transacción.
    cotizacion.status = EstadoCotizacion.EN_REVISION;
  }

  /** Comprueba que quien responde es el dueño del perfil furgonista de esta solicitud o un administrador. */
  private void exigirFurgonistaDeCotizacion(
    /* solicitud u oferta que se está procesando */ Cotizacion cotizacion
  ) {
    // Exige el rol de esta operación o ADMIN antes de consultar o modificar datos privados.
    actor.exigirRol(Rol.FURGONISTA);
    // Comprueba que el recurso pertenezca al usuario autenticado; ADMIN puede operar según la
    // excepción del servicio.
    actor.exigirPropietario(
      repositorios.drivers().findById(cotizacion.driverId).orElseThrow().userId
    );
  }

  /** Comprueba estado y propietario. El precio no puede superar la estimación más el margen configurado; avisa al apoderado. */
  public void enviarOferta(
    /* identificador único UUID del registro */ UUID id,
    /* datos recibidos y validados desde la petición */ Peticiones.OfertaMensual datos
  ) {
    // Obtiene el registro con bloqueo de escritura; otra operación debe esperar hasta que termine
    // esta transacción.
    var cotizacion = bloquearCotizacion(id);
    exigirFurgonistaDeCotizacion(cotizacion);
    // Detiene esta operación si se cumple la condición: La cotización no admite nuevas ofertas.
    if (
      cotizacion.status != EstadoCotizacion.SOLICITADA &&
      cotizacion.status != EstadoCotizacion.EN_REVISION
    ) throw ErrorDeNegocio.conflict("La cotización no admite nuevas ofertas.");
    // Calcula el techo de la oferta: precio sugerido × (1 + porcentaje / 100). Con 25 %, $75.000
    // pasa a $93.750.
    var precioMaximo = cotizacion.suggestedPrice.multiply(
      // movePointLeft(2) convierte 25 en 0,25; sumar ONE produce 1,25. multiply aplica ese factor
      // al precio sugerido sin usar decimales binarios.
      BigDecimal.ONE.add(maxDeviation.movePointLeft(2))
    );
    // compareTo devuelve un número positivo si la oferta es mayor que el máximo: > 0 detecta que el
    // precio supera el techo permitido.
    if (datos.monthlyPrice().compareTo(precioMaximo) > 0) throw ErrorDeNegocio.bad(
      "La oferta excede el rango permitido por FurgonApp."
    );
    // Asigna mensualidad ofrecida por el furgonista al objeto cotizacion; el valor se obtiene de
    // los datos o servicios indicados.
    cotizacion.offeredPrice = datos.monthlyPrice();
    // Cambia el estado a OFERTA_ENVIADA. En un modelo gestionado, JPA detecta esta asignación al
    // confirmar la transacción.
    cotizacion.status = EstadoCotizacion.OFERTA_ENVIADA;
    // Guarda un aviso interno para el destinatario de esta operación; no envía correo ni un push al
    // teléfono.
    notifications.crearNotificacion(
      cotizacion.guardianId,
      "Tu oferta está lista",
      "Recibiste una oferta por $" + cotizacion.offeredPrice + " mensuales.",
      cotizacion.id
    );
  }

  /** Acepta la oferta y crea el contrato en una transacción. Bloquea cotización, perfil y vehículo; vuelve a contar cupos antes de reservar. */
  public Contrato aceptarOfertaYReservarCupo(/* identificador único UUID del registro */ UUID id) {
    // 1. Bloquear la oferta impide aceptarla dos veces al mismo tiempo.
    // Obtiene el registro con bloqueo de escritura; otra operación debe esperar hasta que termine
    // esta transacción.
    var cotizacion = bloquearCotizacion(id);
    // Exige el rol de esta operación o ADMIN antes de consultar o modificar datos privados.
    actor.exigirRol(Rol.APODERADO);
    // El UUID guardado en la cotización identifica al apoderado dueño de la oferta; no basta con
    // que quien la acepta tenga rol APODERADO.
    actor.exigirPropietario(cotizacion.guardianId);
    // Detiene esta operación si se cumple la condición: Esta oferta ya fue resuelta o aún no fue
    // enviada.
    if (cotizacion.status != EstadoCotizacion.OFERTA_ENVIADA) throw ErrorDeNegocio.conflict(
      "Esta oferta ya fue resuelta o aún no fue enviada."
    );
    // 2. El orden perfil -> vehículo también lo respeta la edición de capacidad.
    // Así, dos familias que intentan tomar el último asiento deben esperar su turno.
    // Obtiene el registro con bloqueo de escritura; otra operación debe esperar hasta que termine
    // esta transacción.
    var furgonista = repositorios
      .drivers()
      .lockById(cotizacion.driverId)
      .orElseThrow(ErrorDeNegocio::missing);
    // Obtiene el registro con bloqueo de escritura; otra operación debe esperar hasta que termine
    // esta transacción.
    var vehiculo = repositorios
      .vehicles()
      .lockByDriverId(cotizacion.driverId)
      // Si el Optional está vacío, lanza la excepción indicada en vez de continuar sin un registro
      // válido.
      .orElseThrow(ErrorDeNegocio::missing);
    // 3. La disponibilidad pudo cambiar desde que se envió la oferta: revalidarla aquí.
    // Detiene esta operación si se cumple la condición: El furgonista ya no cumple las condiciones
    // o no tiene cupos disponibles.
    if (
      !drivers.puedeAtenderViaje(
        furgonista,
        cotizacion.institutionId,
        cotizacion.commune,
        cotizacion.pickupLatitude,
        cotizacion.pickupLongitude
      )
    ) throw ErrorDeNegocio.conflict(
      "El furgonista ya no cumple las condiciones o no tiene cupos disponibles."
    );
    // Detiene esta operación si se cumple la condición: No quedan cupos disponibles.
    if (
      repositorios.contracts().countByVehicleIdAndStatus(vehiculo.id, EstadoContrato.ACTIVO) >=
      vehiculo.capacity
    ) throw ErrorDeNegocio.conflict("No quedan cupos disponibles.");
    // 4. El contrato activo ocupa el asiento. No se guarda un contador de cupos paralelo.
    // Construye Contrato en memoria. Todavía no se ha insertado en la base: eso ocurre al llamar
    // save o saveAndFlush.
    var contrato = new Contrato();
    // Asigna UUID de la cotización de origen al objeto contrato; la línea de la derecha indica de
    // qué registro se obtiene.
    contrato.quoteId = cotizacion.id;
    // Asigna UUID de la cuenta del apoderado al objeto contrato; la línea de la derecha indica de
    // qué registro se obtiene.
    contrato.guardianId = cotizacion.guardianId;
    // Asigna UUID del perfil furgonista, distinto del UUID de su cuenta al objeto contrato; la
    // línea de la derecha indica de qué registro se obtiene.
    contrato.driverId = cotizacion.driverId;
    // Asigna UUID del colegio al objeto contrato; la línea de la derecha indica de qué registro se
    // obtiene.
    contrato.institutionId = cotizacion.institutionId;
    // Asigna UUID del vehículo reservado al objeto contrato; la línea de la derecha indica de qué
    // registro se obtiene.
    contrato.vehicleId = vehiculo.id;
    // Asigna mensualidad acordada, sin efectuar un cobro al objeto contrato; la línea de la derecha
    // indica de qué registro se obtiene.
    contrato.monthlyPrice = cotizacion.offeredPrice;
    // Guarda y envía los cambios a SQL ahora para detectar restricciones antes de continuar; el
    // commit sigue dependiendo de la transacción.
    repositorios.contracts().saveAndFlush(contrato);
    // 5. Contrato, estado y avisos se confirman juntos por @Transactional.
    // Si una validación lanza una excepción, la operación se revierte completa.
    // Cambia el estado a ACEPTADA. En un modelo gestionado, JPA detecta esta asignación al
    // confirmar la transacción.
    cotizacion.status = EstadoCotizacion.ACEPTADA;
    // Guarda un aviso interno para el destinatario de esta operación; no envía correo ni un push al
    // teléfono.
    notifications.crearNotificacion(
      furgonista.userId,
      "Oferta aceptada · nuevo contrato",
      "Se reservó un cupo en tu vehículo.",
      cotizacion.id
    );
    // Guarda un aviso interno para el destinatario de esta operación; no envía correo ni un push al
    // teléfono.
    notifications.crearNotificacion(
      cotizacion.guardianId,
      "Contrato activo",
      "Tu cupo está reservado. Pago pendiente de implementación.",
      cotizacion.id
    );
    // Devuelve el contrato que ocupa el cupo; si la transacción falla, esa reserva no se confirma.
    return contrato;
  }

  /** Cierra una cotización abierta. El apoderado cancela si aún no hay oferta; los demás rechazos usan RECHAZADA. */
  public void rechazarOCancelar(/* identificador único UUID del registro */ UUID id) {
    // Obtiene el registro con bloqueo de escritura; otra operación debe esperar hasta que termine
    // esta transacción.
    var cotizacion = bloquearCotizacion(id);
    // Recupera la cuenta autenticada y comprueba que siga activa; no toma la identidad del cuerpo
    // del formulario.
    var usuario = actor.obtener();
    // Consulta el repositorio con los filtros indicados y conserva el resultado para las
    // comprobaciones siguientes.
    var furgonista = repositorios.drivers().findById(cotizacion.driverId).orElseThrow();
    // Comprueba la combinación de rol y propiedad para impedir que otra cuenta opere sobre este
    // recurso.
    if (
      usuario.role != Rol.ADMIN &&
      !usuario.id.equals(cotizacion.guardianId) &&
      !usuario.id.equals(furgonista.userId)
    ) throw ErrorDeNegocio.forbidden();
    // Detiene esta operación si se cumple la condición: La cotización ya fue resuelta.
    if (
      cotizacion.status == EstadoCotizacion.ACEPTADA ||
      cotizacion.status == EstadoCotizacion.RECHAZADA ||
      cotizacion.status == EstadoCotizacion.CANCELADA
    ) throw ErrorDeNegocio.conflict("La cotización ya fue resuelta.");
    // Comprueba la combinación de rol y propiedad para impedir que otra cuenta opere sobre este
    // recurso.
    if (
      usuario.id.equals(cotizacion.guardianId) &&
      cotizacion.status != EstadoCotizacion.OFERTA_ENVIADA
    ) /* Cambia el estado a CANCELADA. En un modelo gestionado, JPA detecta esta asignación al confirmar la transacción. */ cotizacion.status =
      EstadoCotizacion.CANCELADA;
    else /* Cambia el estado a RECHAZADA. En un modelo gestionado, JPA detecta esta asignación al confirmar la transacción. */ cotizacion.status =
      EstadoCotizacion.RECHAZADA;
    // Guarda un aviso interno para el destinatario de esta operación; no envía correo ni un push al
    // teléfono.
    notifications.crearNotificacion(
      usuario.id.equals(cotizacion.guardianId) ? furgonista.userId : cotizacion.guardianId,
      "Cotización cerrada",
      "La solicitud fue rechazada o cancelada.",
      cotizacion.id
    );
  }
}
