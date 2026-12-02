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
@Service
@Transactional
public class ServicioAdministracion {

  private final Repositorios r;
  private final UsuarioAutenticado actor;
  private final ValidacionDocumentos validation;

  public ServicioAdministracion(
    Repositorios r,
    UsuarioAutenticado a,
    ValidacionDocumentos v
  ) {
    this.r = r;
    actor = a;
    validation = v;
  }

  /** Guarda estado y observación de la revisión administrativa y ajusta el estado del perfil si el documento no está aprobado. */
  public void revisarDocumento(UUID id, Peticiones.RevisionDocumento body) {
    actor.exigirRol(Rol.ADMIN);
    var driverId = r
      .documents()
      .findDriverIdById(id)
      .orElseThrow(ErrorDeNegocio::missing);
    var driver = r.drivers().lockById(driverId).orElseThrow();
    var d = r.documents().findById(id).orElseThrow();
    d.status = body.status();
    d.reviewNote = body.note();
    if (body.status() != EstadoDocumento.APROBADO) driver.status =
      body.status() == EstadoDocumento.RECHAZADO
        ? EstadoPerfil.RECHAZADO
        : EstadoPerfil.PENDIENTE_VERIFICACION;
  }

  /** Solo ADMIN puede aprobar o rechazar. Aprobar exige datos completos y todos los documentos aprobados mediante la validación manual. */
  public void revisarPerfilFurgonista(UUID id, Peticiones.RevisionPerfil body) {
    actor.exigirRol(Rol.ADMIN);
    var d = r.drivers().lockById(id).orElseThrow(ErrorDeNegocio::missing);
    if (body.status() == EstadoPerfil.APROBADO) validation.aprobarPerfilConDocumentos(d);
    else {
      d.status = body.status();
      d.rejectionReason = body.reason();
    }
  }

  /** Activa o desactiva una cuenta. ADMIN no puede desactivar su propia cuenta desde esta operación. */
  public void cambiarEstadoDeCuenta(UUID id, boolean active) {
    actor.exigirRol(Rol.ADMIN);
    if (actor.obtener().id.equals(id) && !active) throw ErrorDeNegocio.bad(
      "No puedes desactivar tu propia cuenta."
    );
    var u = r.users().findById(id).orElseThrow(ErrorDeNegocio::missing);
    u.active = active;
  }
}
