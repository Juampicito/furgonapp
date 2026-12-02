package cl.furgonapp.administracion;

import cl.furgonapp.autenticacion.*;
import cl.furgonapp.documentos.*;
import cl.furgonapp.furgonistas.*;
import cl.furgonapp.compartido.*;
import cl.furgonapp.usuarios.*;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * REGLAS DEL NEGOCIO: ADMINISTRACION. Coordina permisos y persistencia dentro de las transacciones declaradas.
 */
// Spring registra esta clase como servicio e inyecta sus dependencias.
@Service
// Ejecuta el método dentro de una transacción; los errores no comprobados revierten los cambios
// pendientes.
@Transactional
public class ServicioAdministracion {

  // acceso a las consultas de todos los módulos de la base de datos
  private final Repositorios r;
  // cuenta actual y comprobación de permisos
  private final UsuarioAutenticado actor;
  // comprobación de requisitos antes de aprobar un perfil
  private final ValidacionDocumentos validation;

  // Constructor de ServicioAdministracion: Spring le entrega las dependencias que se conservan para
  // atender las operaciones de esta clase.
  public ServicioAdministracion(
    // acceso a las consultas de todos los módulos de la base de datos
    Repositorios r,
    // cuenta actual y comprobación de permisos
    UsuarioAutenticado a,
    // comprobación de requisitos antes de aprobar un perfil
    ValidacionDocumentos v
  ) {
    // Guarda en r el argumento recibido por el constructor; los métodos de esta clase podrán
    // reutilizarlo sin crear otra instancia.
    this.r = r;
    // Guarda en actor el argumento recibido por el constructor; los métodos de esta clase podrán
    // reutilizarlo sin crear otra instancia.
    actor = a;
    // Guarda en validation el argumento recibido por el constructor; los métodos de esta clase
    // podrán reutilizarlo sin crear otra instancia.
    validation = v;
  }

  /** Guarda estado y observación de la revisión administrativa y ajusta el estado del perfil si el documento no está aprobado. */
  public void revisarDocumento(
    /* identificador único UUID del registro */ UUID id,
    /* cuerpo de la solicitud con los campos del formulario */ Peticiones.RevisionDocumento body
  ) {
    // Exige el rol de esta operación o ADMIN antes de consultar o modificar datos privados.
    actor.exigirRol(Rol.ADMIN);
    var driverId = r
      .documents()
      .findDriverIdById(id)
      // Si el Optional está vacío, lanza la excepción indicada en vez de continuar sin un registro
      // válido.
      .orElseThrow(ErrorDeNegocio::missing);
    // Obtiene el registro con bloqueo de escritura; otra operación debe esperar hasta que termine
    // esta transacción.
    var driver = r.drivers().lockById(driverId).orElseThrow();
    // Consulta el repositorio con los filtros indicados y conserva el resultado para las
    // comprobaciones siguientes.
    var d = r.documents().findById(id).orElseThrow();
    // Cambia el estado a status(). En un modelo gestionado, JPA detecta esta asignación al
    // confirmar la transacción.
    d.status = body.status();
    // Asigna observación de la revisión documental al objeto d; el valor se obtiene de los datos o
    // servicios indicados.
    d.reviewNote = body.note();
    // Decide la acción permitida según el estado actual del registro; los estados cerrados no
    // pueden resolverse de nuevo.
    if (
      body.status() != EstadoDocumento.APROBADO
    ) /* Cambia el estado a status() == EstadoDocumento.RECHAZADO ? EstadoPerfil.RECHAZADO : EstadoPerfil.PENDIENTE_VERIFICACION. En un modelo gestionado, JPA detecta esta asignación al confirmar la transacción. */ driver.status =
      body.status() == EstadoDocumento.RECHAZADO
        ? EstadoPerfil.RECHAZADO
        : EstadoPerfil.PENDIENTE_VERIFICACION;
  }

  /** Solo ADMIN puede aprobar o rechazar. Aprobar exige datos completos y todos los documentos aprobados mediante la validación manual. */
  public void revisarPerfilFurgonista(
    /* identificador único UUID del registro */ UUID id,
    /* cuerpo de la solicitud con los campos del formulario */ Peticiones.RevisionPerfil body
  ) {
    // Exige el rol de esta operación o ADMIN antes de consultar o modificar datos privados.
    actor.exigirRol(Rol.ADMIN);
    // Obtiene el registro con bloqueo de escritura; otra operación debe esperar hasta que termine
    // esta transacción.
    var d = r.drivers().lockById(id).orElseThrow(ErrorDeNegocio::missing);
    // Decide la acción permitida según el estado actual del registro; los estados cerrados no
    // pueden resolverse de nuevo.
    if (
      body.status() == EstadoPerfil.APROBADO
    ) /* Exige que estén completos el perfil y sus cinco tipos de documentos aprobados antes de habilitar al conductor. */ validation.aprobarPerfilConDocumentos(
      d
    );
    else {
      // Cambia el estado a status(). En un modelo gestionado, JPA detecta esta asignación al
      // confirmar la transacción.
      d.status = body.status();
      // Asigna motivo del rechazo administrativo al objeto d; el valor se obtiene de los datos o
      // servicios indicados.
      d.rejectionReason = body.reason();
    }
  }

  /** Activa o desactiva una cuenta. ADMIN no puede desactivar su propia cuenta desde esta operación. */
  public void cambiarEstadoDeCuenta(
    /* identificador único UUID del registro */ UUID id,
    /* indicador de cuenta habilitada */ boolean active
  ) {
    // Exige el rol de esta operación o ADMIN antes de consultar o modificar datos privados.
    actor.exigirRol(Rol.ADMIN);
    // Detiene esta operación si se cumple la condición: No puedes desactivar tu propia cuenta.
    if (actor.obtener().id.equals(id) && !active) throw ErrorDeNegocio.bad(
      "No puedes desactivar tu propia cuenta."
    );
    // Busca el registro por su identificador; si no existe, corta la operación con HTTP 404.
    var u = r.users().findById(id).orElseThrow(ErrorDeNegocio::missing);
    // Asigna indicador de cuenta habilitada al objeto u; la línea de la derecha indica de qué
    // registro se obtiene.
    u.active = active;
  }
}
