package cl.furgonapp.administracion;

import cl.furgonapp.administracion.*;
import cl.furgonapp.autenticacion.*;
import cl.furgonapp.documentos.*;
import cl.furgonapp.furgonistas.*;
import cl.furgonapp.colegios.*;
import cl.furgonapp.archivos.*;
import cl.furgonapp.cotizaciones.*;
import cl.furgonapp.compartido.*;
import cl.furgonapp.usuarios.*;
import jakarta.validation.Valid;
import java.util.*;
import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

/**
 * ENTRADA HTTP DE ADMINISTRACION. Las anotaciones Mapping muestran la URL y el verbo; el servicio aplica las reglas del negocio.
 */
@RestController
@RequestMapping("/api")
public class ControladorAdministracion {

  private final ServicioAdministracion admin;

  public ControladorAdministracion(ServicioAdministracion admin) {
    this.admin = admin;
  }

  @PatchMapping("/admin/users/{id}/active")
  @PreAuthorize("hasRole('ADMIN')")
  /** Activa o desactiva una cuenta. ADMIN no puede desactivar su propia cuenta desde esta operación. */
  public void cambiarEstadoDeCuenta(
    @PathVariable UUID id,
    @Valid @RequestBody Peticiones.EstadoDeCuenta b
  ) {
    admin.cambiarEstadoDeCuenta(id, b.active());
  }

  @PatchMapping("/admin/documents/{id}")
  @PreAuthorize("hasRole('ADMIN')")
  /** Guarda estado y observación de la revisión administrativa y ajusta el estado del perfil si el documento no está aprobado. */
  public void revisarDocumento(
    @PathVariable UUID id,
    @Valid @RequestBody Peticiones.RevisionDocumento b
  ) {
    admin.revisarDocumento(id, b);
  }

  @PatchMapping("/admin/drivers/{id}")
  @PreAuthorize("hasRole('ADMIN')")
  /** Solo ADMIN puede aprobar o rechazar. Aprobar exige datos completos y todos los documentos aprobados mediante la validación manual. */
  public void revisarPerfilFurgonista(
    @PathVariable UUID id,
    @Valid @RequestBody Peticiones.RevisionPerfil b
  ) {
    admin.revisarPerfilFurgonista(id, b);
  }
}
