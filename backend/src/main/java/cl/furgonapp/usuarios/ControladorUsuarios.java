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
// Los métodos Mapping de esta clase responden peticiones HTTP; Spring transforma sus resultados en
// respuestas.
@RestController
// Asocia el prefijo común de las peticiones con "/api"; la interfaz llama a esa URL.
@RequestMapping("/api")
public class ControladorUsuarios {

  // edición autorizada de datos personales
  private final ServicioUsuarios users;

  // Constructor de ControladorUsuarios: Spring le entrega las dependencias que se conservan para
  // atender las operaciones de esta clase.
  public ControladorUsuarios(/* edición autorizada de datos personales */ ServicioUsuarios users) {
    // Guarda en users el argumento recibido por el constructor; los métodos de esta clase podrán
    // reutilizarlo sin crear otra instancia.
    this.users = users;
  }

  // Asocia PUT para reemplazar datos con "/users/{id}"; la interfaz llama a esa URL.
  @PutMapping("/users/{id}")
  /** Actualiza datos del dueño o bajo ADMIN. Cambiar nombre, apellido o RUT del furgonista obliga a revisar nuevamente el perfil. */
  public void actualizarDatosPersonales(
    // identificador único UUID del registro. @PathVariable lo obtiene del segmento {id} de la URL.
    @PathVariable UUID id,
    // cuerpo de la solicitud con los campos del formulario. @RequestBody lo obtiene del JSON
    // enviado por la interfaz.. @Valid comprueba las restricciones del DTO antes de ejecutar este
    // método.
    @Valid @RequestBody Peticiones.ActualizarUsuario body
  ) {
    users.actualizarDatosPersonales(id, body);
  }
}
