package cl.furgonapp.usuarios;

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
 * ENTRADA HTTP DE USUARIOS. Las anotaciones Mapping muestran la URL y el verbo; el servicio aplica las reglas del negocio.
 */
@RestController
@RequestMapping("/api")
public class ControladorUsuarios {

  private final ServicioUsuarios users;

  public ControladorUsuarios(ServicioUsuarios users) {
    this.users = users;
  }

  @PutMapping("/users/{id}")
  /** Actualiza datos del dueño o bajo ADMIN. Cambiar nombre, apellido o RUT del furgonista obliga a revisar nuevamente el perfil. */
  public void actualizarDatosPersonales(
    @PathVariable UUID id,
    @Valid @RequestBody Peticiones.ActualizarUsuario body
  ) {
    users.actualizarDatosPersonales(id, body);
  }
}
