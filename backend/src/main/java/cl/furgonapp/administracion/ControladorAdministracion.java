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
// Los métodos Mapping de esta clase responden peticiones HTTP; Spring transforma sus resultados en
// respuestas.
@RestController
// Asocia el prefijo común de las peticiones con "/api"; la interfaz llama a esa URL.
@RequestMapping("/api")
public class ControladorAdministracion {

  // revisiones y activación de cuentas
  private final ServicioAdministracion admin;

  // Constructor de ControladorAdministracion: Spring le entrega las dependencias que se conservan
  // para atender las operaciones de esta clase.
  public ControladorAdministracion(
    /* revisiones y activación de cuentas */ ServicioAdministracion admin
  ) {
    // Guarda en admin el argumento recibido por el constructor; los métodos de esta clase podrán
    // reutilizarlo sin crear otra instancia.
    this.admin = admin;
  }

  // Asocia PATCH para una modificación puntual con "/admin/users/{id}/active"; la interfaz llama a
  // esa URL.
  @PatchMapping("/admin/users/{id}/active")
  // Spring comprueba esta expresión de permisos antes de entrar al método.
  @PreAuthorize("hasRole('ADMIN')")
  /** Activa o desactiva una cuenta. ADMIN no puede desactivar su propia cuenta desde esta operación. */
  public void cambiarEstadoDeCuenta(
    // identificador único UUID del registro. @PathVariable lo obtiene del segmento {id} de la URL.
    @PathVariable UUID id,
    // datos de entrada del formulario; sus accesores entregan cada campo. @RequestBody lo obtiene
    // del JSON enviado por la interfaz.. @Valid comprueba las restricciones del DTO antes de
    // ejecutar este método.
    @Valid @RequestBody Peticiones.EstadoDeCuenta b
  ) {
    admin.cambiarEstadoDeCuenta(id, b.active());
  }

  // Asocia PATCH para una modificación puntual con "/admin/documents/{id}"; la interfaz llama a esa
  // URL.
  @PatchMapping("/admin/documents/{id}")
  // Spring comprueba esta expresión de permisos antes de entrar al método.
  @PreAuthorize("hasRole('ADMIN')")
  /** Guarda estado y observación de la revisión administrativa y ajusta el estado del perfil si el documento no está aprobado. */
  public void revisarDocumento(
    // identificador único UUID del registro. @PathVariable lo obtiene del segmento {id} de la URL.
    @PathVariable UUID id,
    // datos de entrada del formulario; sus accesores entregan cada campo. @RequestBody lo obtiene
    // del JSON enviado por la interfaz.. @Valid comprueba las restricciones del DTO antes de
    // ejecutar este método.
    @Valid @RequestBody Peticiones.RevisionDocumento b
  ) {
    admin.revisarDocumento(id, b);
  }

  // Asocia PATCH para una modificación puntual con "/admin/drivers/{id}"; la interfaz llama a esa
  // URL.
  @PatchMapping("/admin/drivers/{id}")
  // Spring comprueba esta expresión de permisos antes de entrar al método.
  @PreAuthorize("hasRole('ADMIN')")
  /** Solo ADMIN puede aprobar o rechazar. Aprobar exige datos completos y todos los documentos aprobados mediante la validación manual. */
  public void revisarPerfilFurgonista(
    // identificador único UUID del registro. @PathVariable lo obtiene del segmento {id} de la URL.
    @PathVariable UUID id,
    // datos de entrada del formulario; sus accesores entregan cada campo. @RequestBody lo obtiene
    // del JSON enviado por la interfaz.. @Valid comprueba las restricciones del DTO antes de
    // ejecutar este método.
    @Valid @RequestBody Peticiones.RevisionPerfil b
  ) {
    admin.revisarPerfilFurgonista(id, b);
  }
}
