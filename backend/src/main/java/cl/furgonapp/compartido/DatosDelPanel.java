package cl.furgonapp.compartido;

import cl.furgonapp.autenticacion.*;
import cl.furgonapp.contratos.*;
import cl.furgonapp.furgonistas.*;
import cl.furgonapp.colegios.*;
import cl.furgonapp.notificaciones.*;
import cl.furgonapp.cotizaciones.*;
import cl.furgonapp.usuarios.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * DATOS VISIBLES POR ROL. cargarSegunRol arma /api/workspace y filtra solicitudes, contratos y perfiles según la cuenta.
 */
// Spring registra esta clase como servicio e inyecta sus dependencias.
@Service
// Agrupa las lecturas en una transacción marcada de solo lectura.
@Transactional(readOnly = true)
public class DatosDelPanel {

  // acceso a las consultas de todos los módulos de la base de datos
  private final Repositorios r;
  // cuenta actual y comprobación de permisos
  private final UsuarioAutenticado actor;
  // reglas del perfil, vehículo, cobertura y disponibilidad
  private final ServicioFurgonistas drivers;
  // reglas de solicitudes, ofertas y reservas
  private final ServicioCotizaciones quotes;

  // Constructor de DatosDelPanel: Spring le entrega las dependencias que se conservan para atender
  // las operaciones de esta clase.
  public DatosDelPanel(
    // acceso a las consultas de todos los módulos de la base de datos
    Repositorios r,
    // cuenta actual y comprobación de permisos
    UsuarioAutenticado a,
    // reglas del perfil, vehículo, cobertura y disponibilidad
    ServicioFurgonistas d,
    // reglas de solicitudes, ofertas y reservas
    ServicioCotizaciones q
  ) {
    // Guarda en r el argumento recibido por el constructor; los métodos de esta clase podrán
    // reutilizarlo sin crear otra instancia.
    this.r = r;
    // Guarda en actor el argumento recibido por el constructor; los métodos de esta clase podrán
    // reutilizarlo sin crear otra instancia.
    actor = a;
    // Guarda en drivers el argumento recibido por el constructor; los métodos de esta clase podrán
    // reutilizarlo sin crear otra instancia.
    drivers = d;
    // Guarda en quotes el argumento recibido por el constructor; los métodos de esta clase podrán
    // reutilizarlo sin crear otra instancia.
    quotes = q;
  }

  public record DatosCotizacion(
    // id: identificador único UUID del registro.
    UUID id,
    // guardianId: UUID de la cuenta del apoderado.
    UUID guardianId,
    // driverId: UUID del perfil furgonista, distinto del UUID de su cuenta.
    UUID driverId,
    // institutionId: UUID del colegio.
    UUID institutionId,
    // address: dirección escrita.
    String address,
    // commune: comuna.
    String commune,
    // suggestedPrice: mensualidad sugerida por el servidor.
    BigDecimal suggestedPrice,
    // offeredPrice: mensualidad ofrecida por el furgonista.
    BigDecimal offeredPrice,
    // status: estado actual del registro.
    EstadoCotizacion status,
    // createdAt: instante de creación.
    Instant createdAt,
    // guardianName: nombre del apoderado para mostrar en pantalla.
    String guardianName,
    // guardianPhone: teléfono del apoderado involucrado.
    String guardianPhone,
    // guardianEmail: correo del apoderado involucrado.
    String guardianEmail,
    // driverName: nombre del furgonista.
    String driverName,
    // institutionName: nombre del colegio.
    String institutionName
  ) {}

  public record DatosContrato(
    // id: identificador único UUID del registro.
    UUID id,
    // quoteId: UUID de la cotización de origen.
    UUID quoteId,
    // driverId: UUID del perfil furgonista, distinto del UUID de su cuenta.
    UUID driverId,
    // institutionId: UUID del colegio.
    UUID institutionId,
    // monthlyPrice: mensualidad acordada, sin efectuar un cobro.
    BigDecimal monthlyPrice,
    // status: estado actual del registro.
    EstadoContrato status,
    // createdAt: instante de creación.
    Instant createdAt,
    // guardianName: nombre del apoderado para mostrar en pantalla.
    String guardianName,
    // driverName: nombre del furgonista.
    String driverName,
    // institutionName: nombre del colegio.
    String institutionName,
    // paymentStatus: estado informativo de pagos, aún sin integración.
    String paymentStatus
  ) {}

  /** Combina cotización, participantes y colegio para el panel. Esta vista se usa únicamente dentro del alcance filtrado por rol. */
  public DatosCotizacion datosDeCotizacion(
    /* solicitud u oferta que se está procesando */ Cotizacion q
  ) {
    // Consulta el repositorio con los filtros indicados y conserva el resultado para las
    // comprobaciones siguientes.
    var g = r.users().findById(q.guardianId).orElseThrow();
    // Consulta el repositorio con los filtros indicados y conserva el resultado para las
    // comprobaciones siguientes.
    var d = r.drivers().findById(q.driverId).orElseThrow();
    // Consulta el repositorio con los filtros indicados y conserva el resultado para las
    // comprobaciones siguientes.
    var u = r.users().findById(d.userId).orElseThrow();
    // Devuelve la vista con nombres y datos relacionados que necesita la pantalla, sin modificar el
    // registro original.
    return new DatosCotizacion(
      q.id,
      q.guardianId,
      q.driverId,
      q.institutionId,
      q.address,
      q.commune,
      q.suggestedPrice,
      q.offeredPrice,
      q.status,
      q.createdAt,
      g.firstName + " " + g.lastName,
      g.phone,
      g.email,
      u.firstName + " " + u.lastName,
      r.institutions().findById(q.institutionId).orElseThrow().name
    );
  }

  /** Prepara el contrato para la interfaz y declara el pago como pendiente de implementación. */
  public DatosContrato datosDeContrato(/* acuerdo que mantiene reservado un asiento */ Contrato c) {
    // Consulta el repositorio con los filtros indicados y conserva el resultado para las
    // comprobaciones siguientes.
    var q = datosDeCotizacion(r.quotes().findById(c.quoteId).orElseThrow());
    // Devuelve la vista con nombres y datos relacionados que necesita la pantalla, sin modificar el
    // registro original.
    return new DatosContrato(
      c.id,
      c.quoteId,
      c.driverId,
      c.institutionId,
      c.monthlyPrice,
      c.status,
      c.createdAt,
      q.guardianName(),
      q.driverName(),
      q.institutionName(),
      "PENDIENTE_IMPLEMENTACION"
    );
  }

  /** Construye el panel según la cuenta: ADMIN ve el conjunto, furgonista sus datos, apoderado sus solicitudes y colegio sus asociados. */
  public Map<String, Object> cargarSegunRol() {
    // Recupera la cuenta autenticada y comprueba que siga activa; no toma la identidad del cuerpo
    // del formulario.
    var u = actor.obtener();
    // Crea un mapa que conserva el orden de inserción; aquí se irán agregando los campos de la
    // respuesta.
    var data = new LinkedHashMap<String, Object>();
    // Agrega la cuenta actual sin el hash de contraseña al campo JSON user, que luego consume el
    // panel de React.
    data.put("user", Respuestas.user(u));
    // Agrega el directorio de colegios al campo JSON institutions, que luego consume el panel de
    // React.
    data.put("institutions", r.institutions().findAll());
    // Agrega el margen que viene de la configuración del servidor al campo JSON
    // maxPriceDeviationPercentage, que luego consume el panel de React.
    data.put("maxPriceDeviationPercentage", quotes.maxDeviation);
    // Agrega los avisos visibles para este rol al campo JSON notifications, que luego consume el
    // panel de React.
    data.put("notifications", r.notifications().findByUserIdOrderByCreatedAtDesc(u.id));
    // Parte con una lista vacía; el caso del rol correspondiente la reemplazará por sus datos
    // permitidos.
    List<Cotizacion> qs = List.of();
    // Parte con una lista vacía; el caso del rol correspondiente la reemplazará por sus datos
    // permitidos.
    List<Contrato> cs = List.of();
    // Parte con una lista vacía; el caso del rol correspondiente la reemplazará por sus datos
    // permitidos.
    List<PerfilFurgonista> ds = List.of();
    // Separa los datos permitidos por rol; la URL del navegador no decide qué información puede
    // leer una cuenta.
    switch (u.role) {
      // Administración obtiene las listas completas que necesita para supervisar el sistema.
      case ADMIN -> {
        // Agrega las cuentas para la administración al campo JSON users, que luego consume el panel
        // de React.
        data.put("users", r.users().findAll().stream().map(Respuestas::user).toList());
        // Agrega los metadatos documentales autorizados para esta cuenta al campo JSON documents,
        // que luego consume el panel de React.
        data.put("documents", r.documents().findAll().stream().map(Respuestas::document).toList());
        // Agrega los avisos visibles para este rol al campo JSON notifications, que luego consume
        // el panel de React.
        data.put("notifications", r.notifications().findAll());
        // Selecciona las cotizaciones que este rol tiene permitido consultar.
        qs = r.quotes().findAll();
        // Selecciona los contratos que este rol tiene permitido consultar.
        cs = r.contracts().findAll();
        // Selecciona los perfiles de furgonistas que este rol tiene permitido consultar.
        ds = r.drivers().findAll();
      }
      // El furgonista obtiene únicamente su perfil, documentación, solicitudes y contratos.
      case FURGONISTA -> {
        // Busca el registro por su identificador; si no existe, corta la operación con HTTP 404.
        var d = r
          .drivers()
          .findByUserId(u.id)
          // Si el Optional está vacío, lanza la excepción indicada en vez de continuar sin un
          // registro válido.
          .orElseThrow(ErrorDeNegocio::missing);
        // Selecciona los perfiles de furgonistas que este rol tiene permitido consultar.
        ds = List.of(d);
        // Selecciona las cotizaciones que este rol tiene permitido consultar.
        qs = r.quotes().findByDriverId(d.id);
        // Selecciona los contratos que este rol tiene permitido consultar.
        cs = r.contracts().findByDriverId(d.id);
        // Agrega los metadatos documentales autorizados para esta cuenta al campo JSON documents,
        // que luego consume el panel de React.
        data.put(
          "documents",
          r
            .documents()
            .findByDriverId(d.id)
            // Abre un recorrido declarativo de la colección; las operaciones posteriores describen
            // qué filtrar o transformar.
            .stream()
            // Transforma cada elemento al dato que indica la función o referencia de método.
            .map(Respuestas::document)
            // Materializa los resultados del recorrido en una lista que podrá usar la respuesta.
            .toList()
        );
      }
      // El apoderado obtiene sus colegios favoritos, solicitudes y contratos.
      case APODERADO -> {
        // Agrega los UUID de los colegios favoritos del apoderado al campo JSON
        // savedInstitutionIds, que luego consume el panel de React.
        data.put(
          "savedInstitutionIds",
          r
            .savedInstitutions()
            .findByGuardianId(u.id)
            // Abre un recorrido declarativo de la colección; las operaciones posteriores describen
            // qué filtrar o transformar.
            .stream()
            // Transforma cada elemento al dato que indica la función o referencia de método.
            .map(x -> x.institutionId)
            // Materializa los resultados del recorrido en una lista que podrá usar la respuesta.
            .toList()
        );
        // Selecciona las cotizaciones que este rol tiene permitido consultar.
        qs = r.quotes().findByGuardianId(u.id);
        // Selecciona los contratos que este rol tiene permitido consultar.
        cs = r.contracts().findByGuardianId(u.id);
      }
      // El colegio obtiene los furgonistas asociados a su institución; no recibe los contratos
      // privados de las familias.
      case COLEGIO -> {
        // Consulta el repositorio con los filtros indicados y conserva el resultado para las
        // comprobaciones siguientes.
        var institution = r.institutions().findByOwnerId(u.id);
        // Selecciona los perfiles de furgonistas que este rol tiene permitido consultar.
        ds = institution
          // Transforma cada elemento al dato que indica la función o referencia de método.
          .map(i ->
            r
              .drivers()
              .findAll()
              // Abre un recorrido declarativo de la colección; las operaciones posteriores
              // describen qué filtrar o transformar.
              .stream()
              // Conserva solo los elementos para los que la condición devuelve true.
              .filter(d -> r.driverInstitutions().existsByDriverIdAndInstitutionId(d.id, i.id))
              // Materializa los resultados del recorrido en una lista que podrá usar la respuesta.
              .toList()
          )
          // Proporciona el valor alternativo cuando el resultado de la búsqueda está vacío.
          .orElse(List.of());
      }
    }
    // Agrega los perfiles convertidos a su vista pública al campo JSON drivers, que luego consume
    // el panel de React.
    data.put("drivers", ds.stream().map(drivers::datosPublicos).toList());
    // Agrega las cotizaciones permitidas, preparadas para la interfaz al campo JSON quotes, que
    // luego consume el panel de React.
    data.put(
      "quotes",
      qs
        // Abre un recorrido declarativo de la colección; las operaciones posteriores describen qué
        // filtrar o transformar.
        .stream()
        // Ordena los registros; reversed invierte el orden para mostrar los más recientes primero.
        .sorted(Comparator.comparing((Cotizacion q) -> q.createdAt).reversed())
        // Transforma cada elemento al dato que indica la función o referencia de método.
        .map(this::datosDeCotizacion)
        // Materializa los resultados del recorrido en una lista que podrá usar la respuesta.
        .toList()
    );
    // Agrega los contratos permitidos, con su vista para pantalla al campo JSON contracts, que
    // luego consume el panel de React.
    data.put("contracts", cs.stream().map(this::datosDeContrato).toList());
    // Entrega el mapa completo del panel después de aplicar el alcance del rol autenticado.
    return data;
  }
}
