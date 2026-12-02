package cl.furgonapp.furgonistas;

import cl.furgonapp.autenticacion.*;
import cl.furgonapp.contratos.*;
import cl.furgonapp.cobertura.*;
import cl.furgonapp.documentos.*;
import cl.furgonapp.colegios.*;
import cl.furgonapp.compartido.*;
import cl.furgonapp.usuarios.*;
import cl.furgonapp.vehiculos.*;
import java.util.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * PERFIL, VEHÍCULO, COBERTURA Y DISPONIBILIDAD. Para buscar transporte: buscarDisponibles y puedeAtenderViaje; para cupos: guardarVehiculo.
 */
@Service
@Transactional
public class ServicioFurgonistas {

  private final Repositorios r;
  private final UsuarioAutenticado actor;

  public ServicioFurgonistas(Repositorios r, UsuarioAutenticado a) {
    this.r = r;
    actor = a;
  }

  /** Busca el perfil y comprueba que pertenece a la cuenta actual; ADMIN también puede acceder. */
  public PerfilFurgonista obtenerPerfilPropio(UUID id) {
    var d = r.drivers().findById(id).orElseThrow(ErrorDeNegocio::missing);
    actor.exigirPropietario(d.userId);
    return d;
  }

  /** Además de comprobar el dueño, bloquea el perfil para coordinar ediciones, revisiones y reservas concurrentes. */
  public PerfilFurgonista bloquearPerfilPropio(UUID id) {
    var d = r.drivers().lockById(id).orElseThrow(ErrorDeNegocio::missing);
    actor.exigirPropietario(d.userId);
    return d;
  }

  /** Guarda biografía y foto del furgonista. Cambiar la foto deja el perfil INCOMPLETO para una nueva revisión. */
  public void actualizarPresentacion(UUID id, Peticiones.ActualizarPresentacion b) {
    var d = bloquearPerfilPropio(id);
    exigirImagenDelPropietario(b.photoId(), d.userId);
    d.bio = b.bio();
    if (!Objects.equals(d.photoId, b.photoId())) {
      d.photoId = b.photoId();
      d.status = EstadoPerfil.INCOMPLETO;
    }
  }

  /** Verifica que el UUID de imagen pertenece al usuario que la quiere asociar a su perfil, vehículo o colegio. */
  public void exigirImagenDelPropietario(UUID id, UUID owner) {
    if (
      id != null &&
      !r
        .media()
        .findById(id)
        .orElseThrow(ErrorDeNegocio::missing)
        .ownerId.equals(owner)
    ) throw ErrorDeNegocio.forbidden();
  }

  /** Bloquea perfil y vehículo. Impide reducir capacidad por debajo de contratos activos y exige nueva revisión si cambian los datos. */
  public void guardarVehiculo(UUID id, Peticiones.ActualizarVehiculo b) {
    var d = bloquearPerfilPropio(id);
    var v = r.vehicles().lockByDriverId(id).orElseGet(Vehiculo::new);
    long used = r
      .contracts()
      .countByVehicleIdAndStatus(v.id, EstadoContrato.ACTIVO);
    if (b.capacity() < used) throw ErrorDeNegocio.conflict(
      "La capacidad no puede ser menor que los contratos activos."
    );
    exigirImagenDelPropietario(b.photoId(), d.userId);
    boolean changed =
      v.driverId == null ||
      !Objects.equals(v.plate, b.plate().toUpperCase()) ||
      !Objects.equals(v.photoId, b.photoId()) ||
      !Objects.equals(v.brand, b.brand()) ||
      !Objects.equals(v.model, b.model()) ||
      !Objects.equals(v.color, b.color()) ||
      v.manufactureYear != b.manufactureYear() ||
      v.capacity != b.capacity();
    v.driverId = id;
    v.plate = b.plate().toUpperCase();
    v.brand = b.brand();
    v.model = b.model();
    v.manufactureYear = b.manufactureYear();
    v.color = b.color();
    v.capacity = b.capacity();
    v.photoId = b.photoId();
    r.vehicles().save(v);
    if (changed) d.status = EstadoPerfil.INCOMPLETO;
  }

  /** Valida el polígono y los colegios elegidos; reemplaza las relaciones y la cobertura dentro de la transacción. */
  public void guardarCobertura(UUID id, Peticiones.ActualizarCobertura b) {
    var profile = bloquearPerfilPropio(id);
    var territory = b.territory().stream().map(p -> new PuntoGeografico(p.latitude(), p.longitude())).toList();
    GeometriaDelTerritorio.validarPoligono(territory);
    profile.territory.clear(); profile.territory.addAll(territory);
    for (var institutionId : b.institutionIds())
      if (
        !r.institutions().existsById(institutionId)
      ) throw ErrorDeNegocio.missing();
    r.coverage().deleteByDriverId(id);
    r.coverage().flush();
    for (String commune : new LinkedHashSet<>(b.communes() == null ? List.<String>of() : b.communes())) {
      var a = new CoberturaPorComuna();
      a.driverId = id;
      a.region = b.region();
      a.commune = commune.trim();
      r.coverage().save(a);
    }
    r.driverInstitutions().deleteByDriverId(id);
    r.driverInstitutions().flush();
    for (var institutionId : b.institutionIds()) {
      var x = new ColegioAtendido();
      x.driverId = id;
      x.institutionId = institutionId;
      r.driverInstitutions().save(x);
    }
  }

  /** Exige perfil completo y lo pasa a PENDIENTE_VERIFICACION; la aprobación posterior corresponde a administración. */
  public void solicitarRevision(UUID id) {
    var d = bloquearPerfilPropio(id);
    exigirPerfilCompleto(d);
    d.status = EstadoPerfil.PENDIENTE_VERIFICACION;
  }

  /** Comprueba RUT, teléfono, fotos, vehículo, zona o comunas, colegios atendidos y los cinco tipos de documentos. */
  public void exigirPerfilCompleto(PerfilFurgonista d) {
    var u = r.users().findById(d.userId).orElseThrow(ErrorDeNegocio::missing);
    var v = r
      .vehicles()
      .findByDriverId(d.id)
      .orElseThrow(() -> ErrorDeNegocio.bad("Registra tu vehículo."));
    if (
      u.rut == null ||
      u.rut.isBlank() ||
      u.phone == null ||
      u.phone.isBlank() ||
      d.photoId == null ||
      v.photoId == null ||
      (d.territory.isEmpty() && r.coverage().findByDriverId(d.id).isEmpty()) ||
      r.driverInstitutions().findByDriverId(d.id).isEmpty() ||
      r.documents().findByDriverId(d.id).size() < TipoDocumento.values().length
    ) throw ErrorDeNegocio.bad(
      "Completa datos personales, fotografías, cobertura, instituciones y los cinco documentos."
    );
  }

  /** Arma el perfil que puede ver la interfaz sin exponer documentos ni credenciales. Calcula cupos a partir de contratos activos. */
  public Respuestas.DatosFurgonista datosPublicos(PerfilFurgonista d) {
    var u = r.users().findById(d.userId).orElseThrow(ErrorDeNegocio::missing);
    var v = r
      .vehicles()
      .findByDriverId(d.id)
      .map(x ->
        Respuestas.vehicle(
          x,
          r.contracts().countByVehicleIdAndStatus(x.id, EstadoContrato.ACTIVO)
        )
      )
      .orElse(null);
    return new Respuestas.DatosFurgonista(
      d.id,
      d.userId,
      u.firstName + " " + u.lastName,
      "" + u.firstName.charAt(0) + u.lastName.charAt(0),
      d.status,
      d.photoId,
      d.bio,
      v,
      r
        .coverage()
        .findByDriverId(d.id)
        .stream()
        .map(x -> x.commune)
        .toList(),
      r
        .driverInstitutions()
        .findByDriverId(d.id)
        .stream()
        .map(x -> x.institutionId)
        .toList(),
      r
        .documents()
        .findByDriverId(d.id)
        .stream()
        .filter(x -> x.status == EstadoDocumento.APROBADO)
        .map(x -> x.type)
        .toList(),
      List.copyOf(d.territory)
    );
  }

  /** Comprueba aprobación, cuenta activa, vehículo con cupos, colegio atendido y punto dentro de la zona; sin polígono usa comuna. */
  public boolean puedeAtenderViaje(PerfilFurgonista d, UUID institutionId, String commune) {
    return puedeAtenderViaje(d, institutionId, commune, null, null);
  }
  /** Comprueba aprobación, cuenta activa, vehículo con cupos, colegio atendido y punto dentro de la zona; sin polígono usa comuna. */
  public boolean puedeAtenderViaje(PerfilFurgonista d, UUID institutionId, String commune, Double latitude, Double longitude) {
    // Primero se descartan perfiles sin aprobar o cuentas desactivadas.
    if (
      d.status != EstadoPerfil.APROBADO ||
      !r.users().findById(d.userId).orElseThrow().active
    ) return false;
    var v = r.vehicles().findByDriverId(d.id);
    return (
      v.isPresent() &&
      r
        .contracts()
        .countByVehicleIdAndStatus(v.get().id, EstadoContrato.ACTIVO) <
        v.get().capacity &&
      r
        .driverInstitutions()
        .existsByDriverIdAndInstitutionId(d.id, institutionId) &&
      // Una zona dibujada tiene prioridad. Las comunas son la alternativa para perfiles antiguos.
      (!d.territory.isEmpty() ? GeometriaDelTerritorio.contienePunto(d.territory, latitude, longitude) : r
        .coverage()
        .findByDriverId(d.id)
        .stream()
        .anyMatch(a -> a.commune.equalsIgnoreCase(commune.trim())))
    );
  }

  /** Valida las coordenadas y filtra furgonistas con puedeAtenderViaje; devuelve únicamente sus perfiles públicos. */
  public List<Respuestas.DatosFurgonista> buscarDisponibles(UUID institutionId, String commune, Double latitude, Double longitude) {
    if ((latitude == null) != (longitude == null) || (latitude != null && (!Double.isFinite(latitude) || !Double.isFinite(longitude) || Math.abs(latitude)>90 || Math.abs(longitude)>180))) throw ErrorDeNegocio.bad("Punto de recogida inválido.");
    actor.obtener();
    if (
      !r.institutions().existsById(institutionId)
    ) throw ErrorDeNegocio.missing();
    return r
      .drivers()
      .findAll()
      .stream()
      .filter(d -> puedeAtenderViaje(d, institutionId, commune, latitude, longitude))
      .map(this::datosPublicos)
      .toList();
  }
}
