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
// Spring registra esta clase como servicio e inyecta sus dependencias.
@Service
// Ejecuta el método dentro de una transacción; los errores no comprobados revierten los cambios
// pendientes.
@Transactional
public class ServicioFurgonistas {

  // acceso a las consultas de todos los módulos de la base de datos
  private final Repositorios r;
  // cuenta actual y comprobación de permisos
  private final UsuarioAutenticado actor;

  // Constructor de ServicioFurgonistas: Spring le entrega las dependencias que se conservan para
  // atender las operaciones de esta clase.
  public ServicioFurgonistas(/* acceso a las consultas de todos los módulos de la base de datos */ Repositorios r, /* cuenta actual y comprobación de permisos */ UsuarioAutenticado a) {
    // Guarda en r el argumento recibido por el constructor; los métodos de esta clase podrán
    // reutilizarlo sin crear otra instancia.
    this.r = r;
    // Guarda en actor el argumento recibido por el constructor; los métodos de esta clase podrán
    // reutilizarlo sin crear otra instancia.
    actor = a;
  }

  /** Busca el perfil y comprueba que pertenece a la cuenta actual; ADMIN también puede acceder. */
  public PerfilFurgonista obtenerPerfilPropio(/* identificador único UUID del registro */ UUID id) {
    // Busca el registro por su identificador; si no existe, corta la operación con HTTP 404.
    var d = r.drivers().findById(id).orElseThrow(ErrorDeNegocio::missing);
    // Comprueba que el recurso pertenezca al usuario autenticado; ADMIN puede operar según la
    // excepción del servicio.
    actor.exigirPropietario(d.userId);
    return d;
  }

  /** Además de comprobar el dueño, bloquea el perfil para coordinar ediciones, revisiones y reservas concurrentes. */
  public PerfilFurgonista bloquearPerfilPropio(/* identificador único UUID del registro */ UUID id) {
    // Obtiene el registro con bloqueo de escritura; otra operación debe esperar hasta que termine
    // esta transacción.
    var d = r.drivers().lockById(id).orElseThrow(ErrorDeNegocio::missing);
    // Comprueba que el recurso pertenezca al usuario autenticado; ADMIN puede operar según la
    // excepción del servicio.
    actor.exigirPropietario(d.userId);
    return d;
  }

  /** Guarda biografía y foto del furgonista. Cambiar la foto deja el perfil INCOMPLETO para una nueva revisión. */
  public void actualizarPresentacion(/* identificador único UUID del registro */ UUID id, /* datos de entrada del formulario; sus accesores entregan cada campo */ Peticiones.ActualizarPresentacion b) {
    // Obtiene el registro con bloqueo de escritura; otra operación debe esperar hasta que termine
    // esta transacción.
    var d = bloquearPerfilPropio(id);
    // Impide asociar a este perfil una imagen que fue subida por una cuenta distinta.
    exigirImagenDelPropietario(b.photoId(), d.userId);
    // Asigna presentación escrita del servicio al objeto d; el valor se obtiene de los datos o
    // servicios indicados.
    d.bio = b.bio();
    // Distingue un cambio de fotografía; esa modificación puede exigir una nueva revisión del
    // perfil.
    if (!Objects.equals(d.photoId, b.photoId())) {
      // Asigna UUID de una foto pública al objeto d; el valor se obtiene de los datos o servicios
      // indicados.
      d.photoId = b.photoId();
      // Cambia el estado a INCOMPLETO. En un modelo gestionado, JPA detecta esta asignación al
      // confirmar la transacción.
      d.status = EstadoPerfil.INCOMPLETO;
    }
  }

  /** Verifica que el UUID de imagen pertenece al usuario que la quiere asociar a su perfil, vehículo o colegio. */
  public void exigirImagenDelPropietario(/* identificador único UUID del registro */ UUID id, /* UUID del propietario esperado */ UUID owner) {
    // Resuelve el caso en que el dato o registro está ausente antes de utilizarlo en las líneas
    // siguientes.
    if (
      id != null &&
      !r
        .media()
        .findById(id)
        // Si el Optional está vacío, lanza la excepción indicada en vez de continuar sin un
        // registro válido.
        .orElseThrow(ErrorDeNegocio::missing)
        .ownerId.equals(owner)
    ) throw ErrorDeNegocio.forbidden();
  }

  /** Bloquea perfil y vehículo. Impide reducir capacidad por debajo de contratos activos y exige nueva revisión si cambian los datos. */
  public void guardarVehiculo(/* identificador único UUID del registro */ UUID id, /* datos de entrada del formulario; sus accesores entregan cada campo */ Peticiones.ActualizarVehiculo b) {
    // Obtiene el registro con bloqueo de escritura; otra operación debe esperar hasta que termine
    // esta transacción.
    var d = bloquearPerfilPropio(id);
    // Obtiene el registro con bloqueo de escritura; otra operación debe esperar hasta que termine
    // esta transacción.
    var v = r.vehicles().lockByDriverId(id).orElseGet(Vehiculo::new);
    // Cuenta contratos activos: cada uno ocupa un asiento. No usa un contador de disponibilidad
    // guardado aparte.
    long used = r
      .contracts()
      .countByVehicleIdAndStatus(v.id, EstadoContrato.ACTIVO);
    // Detiene esta operación si se cumple la condición: La capacidad no puede ser menor que los
    // contratos activos.
    if (b.capacity() < used) throw ErrorDeNegocio.conflict(
      "La capacidad no puede ser menor que los contratos activos."
    );
    // Impide asociar a este perfil una imagen que fue subida por una cuenta distinta.
    exigirImagenDelPropietario(b.photoId(), d.userId);
    // Compara los datos anteriores con los nuevos para saber si el vehículo requiere una nueva
    // revisión administrativa.
    boolean changed =
      v.driverId == null ||
      !Objects.equals(v.plate, b.plate().toUpperCase()) ||
      !Objects.equals(v.photoId, b.photoId()) ||
      !Objects.equals(v.brand, b.brand()) ||
      !Objects.equals(v.model, b.model()) ||
      !Objects.equals(v.color, b.color()) ||
      v.manufactureYear != b.manufactureYear() ||
      v.capacity != b.capacity();
    // Asigna UUID del perfil furgonista, distinto del UUID de su cuenta al objeto v; la línea de la
    // derecha indica de qué registro se obtiene.
    v.driverId = id;
    // Asigna patente del vehículo al objeto v; el valor se obtiene de los datos o servicios
    // indicados.
    v.plate = b.plate().toUpperCase();
    // Asigna marca del vehículo al objeto v; el valor se obtiene de los datos o servicios
    // indicados.
    v.brand = b.brand();
    // Asigna modelo del vehículo al objeto v; el valor se obtiene de los datos o servicios
    // indicados.
    v.model = b.model();
    // Asigna año de fabricación al objeto v; el valor se obtiene de los datos o servicios
    // indicados.
    v.manufactureYear = b.manufactureYear();
    // Asigna color del furgón al objeto v; el valor se obtiene de los datos o servicios indicados.
    v.color = b.color();
    // Asigna capacidad total de asientos al objeto v; el valor se obtiene de los datos o servicios
    // indicados.
    v.capacity = b.capacity();
    // Asigna UUID de una foto pública al objeto v; el valor se obtiene de los datos o servicios
    // indicados.
    v.photoId = b.photoId();
    // Entrega el modelo al repositorio para persistirlo. Los cambios se confirman al finalizar
    // correctamente la transacción.
    r.vehicles().save(v);
    // Si cambió algún dato relevante del vehículo, invalida la aprobación para que administración
    // lo revise nuevamente.
    if (changed) /* Cambia el estado a INCOMPLETO. En un modelo gestionado, JPA detecta esta asignación al confirmar la transacción. */ d.status = EstadoPerfil.INCOMPLETO;
  }

  /** Valida el polígono y los colegios elegidos; reemplaza las relaciones y la cobertura dentro de la transacción. */
  public void guardarCobertura(/* identificador único UUID del registro */ UUID id, /* datos de entrada del formulario; sus accesores entregan cada campo */ Peticiones.ActualizarCobertura b) {
    // Obtiene el registro con bloqueo de escritura; otra operación debe esperar hasta que termine
    // esta transacción.
    var profile = bloquearPerfilPropio(id);
    // Convierte cada vértice recibido en un PuntoGeografico que el modelo del perfil puede
    // persistir.
    var territory = b.territory().stream().map(p -> new PuntoGeografico(p.latitude(), p.longitude())).toList();
    // Comprueba que la zona tenga 3–100 vértices, coordenadas válidas, área y bordes sin cruces.
    GeometriaDelTerritorio.validarPoligono(territory);
    // Vacía los vértices anteriores del perfil para reemplazarlos por el dibujo recibido.
    profile.territory.clear(); /* Agrega los vértices nuevos conservando su orden, que es lo que define los bordes del territorio. */ profile.territory.addAll(territory);
    // Recorre los UUID de colegios seleccionados para comprobarlos o guardar la relación con el
    // furgonista.
    for (var institutionId : b.institutionIds())
      // Comprueba la existencia de la relación antes de actuar; así no duplica asociaciones ni usa
      // recursos inexistentes.
      if (
        !r.institutions().existsById(institutionId)
      ) throw ErrorDeNegocio.missing();
    // Quita las relaciones anteriores de este furgonista para reemplazarlas por la selección que
    // acaba de enviar.
    r.coverage().deleteByDriverId(id);
    // Ejecuta las eliminaciones pendientes antes de insertar relaciones nuevas y así evita
    // conflictos de unicidad.
    r.coverage().flush();
    // Quita comunas repetidas con LinkedHashSet y recorre la selección conservando su orden.
    for (String commune : new LinkedHashSet<>(b.communes() == null ? List.<String>of() : b.communes())) {
      // Construye CoberturaPorComuna en memoria. Todavía no se ha insertado en la base: eso ocurre
      // al llamar save o saveAndFlush.
      var a = new CoberturaPorComuna();
      // Asigna UUID del perfil furgonista, distinto del UUID de su cuenta al objeto a; la línea de
      // la derecha indica de qué registro se obtiene.
      a.driverId = id;
      // Asigna región al objeto a; el valor se obtiene de los datos o servicios indicados.
      a.region = b.region();
      // Asigna comuna al objeto a; el valor se obtiene de los datos o servicios indicados.
      a.commune = commune.trim();
      // Entrega el modelo al repositorio para persistirlo. Los cambios se confirman al finalizar
      // correctamente la transacción.
      r.coverage().save(a);
    }
    // Quita las relaciones anteriores de este furgonista para reemplazarlas por la selección que
    // acaba de enviar.
    r.driverInstitutions().deleteByDriverId(id);
    // Ejecuta las eliminaciones pendientes antes de insertar relaciones nuevas y así evita
    // conflictos de unicidad.
    r.driverInstitutions().flush();
    // Recorre los UUID de colegios seleccionados para comprobarlos o guardar la relación con el
    // furgonista.
    for (var institutionId : b.institutionIds()) {
      // Construye ColegioAtendido en memoria. Todavía no se ha insertado en la base: eso ocurre al
      // llamar save o saveAndFlush.
      var x = new ColegioAtendido();
      // Asigna UUID del perfil furgonista, distinto del UUID de su cuenta al objeto x; la línea de
      // la derecha indica de qué registro se obtiene.
      x.driverId = id;
      // Asigna UUID del colegio al objeto x; la línea de la derecha indica de qué registro se
      // obtiene.
      x.institutionId = institutionId;
      // Entrega el modelo al repositorio para persistirlo. Los cambios se confirman al finalizar
      // correctamente la transacción.
      r.driverInstitutions().save(x);
    }
  }

  /** Exige perfil completo y lo pasa a PENDIENTE_VERIFICACION; la aprobación posterior corresponde a administración. */
  public void solicitarRevision(/* identificador único UUID del registro */ UUID id) {
    // Obtiene el registro con bloqueo de escritura; otra operación debe esperar hasta que termine
    // esta transacción.
    var d = bloquearPerfilPropio(id);
    // Comprueba los datos y requisitos mínimos del furgonista antes de permitir que avance a
    // revisión.
    exigirPerfilCompleto(d);
    // Cambia el estado a PENDIENTE_VERIFICACION. En un modelo gestionado, JPA detecta esta
    // asignación al confirmar la transacción.
    d.status = EstadoPerfil.PENDIENTE_VERIFICACION;
  }

  /** Comprueba RUT, teléfono, fotos, vehículo, zona o comunas, colegios atendidos y los cinco tipos de documentos. */
  public void exigirPerfilCompleto(/* perfil del furgonista, con su estado y cobertura */ PerfilFurgonista d) {
    // Busca el registro por su identificador; si no existe, corta la operación con HTTP 404.
    var u = r.users().findById(d.userId).orElseThrow(ErrorDeNegocio::missing);
    // Consulta el repositorio con los filtros indicados y conserva el resultado para las
    // comprobaciones siguientes.
    var v = r
      .vehicles()
      .findByDriverId(d.id)
      // Si el Optional está vacío, lanza la excepción indicada en vez de continuar sin un registro
      // válido.
      .orElseThrow(() -> ErrorDeNegocio.bad("Registra tu vehículo."));
    // Detiene esta operación si se cumple la condición: Completa datos personales, fotografías,
    // cobertura, instituciones y los cinco documentos.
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
  public Respuestas.DatosFurgonista datosPublicos(/* perfil del furgonista, con su estado y cobertura */ PerfilFurgonista d) {
    // Busca el registro por su identificador; si no existe, corta la operación con HTTP 404.
    var u = r.users().findById(d.userId).orElseThrow(ErrorDeNegocio::missing);
    // Busca el registro y usa null si no existe; la condición siguiente decide cómo resolver ese
    // caso.
    var v = r
      .vehicles()
      .findByDriverId(d.id)
      // Transforma cada elemento al dato que indica la función o referencia de método.
      .map(x ->
        Respuestas.vehicle(
          x,
          r.contracts().countByVehicleIdAndStatus(x.id, EstadoContrato.ACTIVO)
        )
      )
      // Proporciona el valor alternativo cuando el resultado de la búsqueda está vacío.
      .orElse(null);
    // Filtra primero los registros permitidos, los convierte a sus datos de pantalla y materializa
    // el resultado en una lista.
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
        // Abre un recorrido declarativo de la colección; las operaciones posteriores describen qué
        // filtrar o transformar.
        .stream()
        // Transforma cada elemento al dato que indica la función o referencia de método.
        .map(x -> x.commune)
        // Materializa los resultados del recorrido en una lista que podrá usar la respuesta.
        .toList(),
      r
        .driverInstitutions()
        .findByDriverId(d.id)
        // Abre un recorrido declarativo de la colección; las operaciones posteriores describen qué
        // filtrar o transformar.
        .stream()
        // Transforma cada elemento al dato que indica la función o referencia de método.
        .map(x -> x.institutionId)
        // Materializa los resultados del recorrido en una lista que podrá usar la respuesta.
        .toList(),
      r
        .documents()
        .findByDriverId(d.id)
        // Abre un recorrido declarativo de la colección; las operaciones posteriores describen qué
        // filtrar o transformar.
        .stream()
        // Conserva solo los elementos para los que la condición devuelve true.
        .filter(x -> x.status == EstadoDocumento.APROBADO)
        // Transforma cada elemento al dato que indica la función o referencia de método.
        .map(x -> x.type)
        // Materializa los resultados del recorrido en una lista que podrá usar la respuesta.
        .toList(),
      List.copyOf(d.territory)
    );
  }

  /** Comprueba aprobación, cuenta activa, vehículo con cupos, colegio atendido y punto dentro de la zona; sin polígono usa comuna. */
  public boolean puedeAtenderViaje(/* perfil del furgonista, con su estado y cobertura */ PerfilFurgonista d, /* UUID del colegio */ UUID institutionId, /* comuna */ String commune) {
    return puedeAtenderViaje(d, institutionId, commune, null, null);
  }
  /** Comprueba aprobación, cuenta activa, vehículo con cupos, colegio atendido y punto dentro de la zona; sin polígono usa comuna. */
  public boolean puedeAtenderViaje(/* perfil del furgonista, con su estado y cobertura */ PerfilFurgonista d, /* UUID del colegio */ UUID institutionId, /* comuna */ String commune, /* latitud, entre -90 y 90 */ Double latitude, /* longitud, entre -180 y 180 */ Double longitude) {
    // Primero se descartan perfiles sin aprobar o cuentas desactivadas.
    // Decide la acción permitida según el estado actual del registro; los estados cerrados no
    // pueden resolverse de nuevo.
    if (
      d.status != EstadoPerfil.APROBADO ||
      !r.users().findById(d.userId).orElseThrow().active
    ) return false;
    // Consulta el repositorio con los filtros indicados y conserva el resultado para las
    // comprobaciones siguientes.
    var v = r.vehicles().findByDriverId(d.id);
    // Solo devuelve true si hay vehículo, cupos, colegio compatible y cobertura geográfica; &&
    // exige que se cumplan todas las condiciones.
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
        // Abre un recorrido declarativo de la colección; las operaciones posteriores describen qué
        // filtrar o transformar.
        .stream()
        .anyMatch(a -> a.commune.equalsIgnoreCase(commune.trim())))
    );
  }

  /** Valida las coordenadas y filtra furgonistas con puedeAtenderViaje; devuelve únicamente sus perfiles públicos. */
  public List<Respuestas.DatosFurgonista> buscarDisponibles(/* UUID del colegio */ UUID institutionId, /* comuna */ String commune, /* latitud, entre -90 y 90 */ Double latitude, /* longitud, entre -180 y 180 */ Double longitude) {
    // Detiene esta operación si se cumple la condición: Punto de recogida inválido.
    if ((latitude == null) != (longitude == null) || (latitude != null && (!Double.isFinite(latitude) || !Double.isFinite(longitude) || Math.abs(latitude)>90 || Math.abs(longitude)>180))) throw ErrorDeNegocio.bad("Punto de recogida inválido.");
    actor.obtener();
    // Comprueba la existencia de la relación antes de actuar; así no duplica asociaciones ni usa
    // recursos inexistentes.
    if (
      !r.institutions().existsById(institutionId)
    ) throw ErrorDeNegocio.missing();
    // Filtra primero los registros permitidos, los convierte a sus datos de pantalla y materializa
    // el resultado en una lista.
    return r
      .drivers()
      .findAll()
      // Abre un recorrido declarativo de la colección; las operaciones posteriores describen qué
      // filtrar o transformar.
      .stream()
      // Conserva solo los elementos para los que la condición devuelve true.
      .filter(d -> puedeAtenderViaje(d, institutionId, commune, latitude, longitude))
      // Transforma cada elemento al dato que indica la función o referencia de método.
      .map(this::datosPublicos)
      // Materializa los resultados del recorrido en una lista que podrá usar la respuesta.
      .toList();
  }
}
