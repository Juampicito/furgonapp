package cl.furgonapp.colegios;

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
 * ENTRADA HTTP DE COLEGIOS. Las anotaciones Mapping muestran la URL y el verbo; el servicio aplica las reglas del negocio.
 */
// Los métodos Mapping de esta clase responden peticiones HTTP; Spring transforma sus resultados en
// respuestas.
@RestController
// Asocia el prefijo común de las peticiones con "/api"; la interfaz llama a esa URL.
@RequestMapping("/api")
public class ControladorColegios {

  // datos institucionales y favoritos
  private final ServicioColegios institutions;

  // Constructor de ControladorColegios: Spring le entrega las dependencias que se conservan para
  // atender las operaciones de esta clase.
  public ControladorColegios(
    /* datos institucionales y favoritos */ ServicioColegios institutions
  ) {
    // Guarda en institutions el argumento recibido por el constructor; los métodos de esta clase
    // podrán reutilizarlo sin crear otra instancia.
    this.institutions = institutions;
  }

  // Asocia POST para crear o ejecutar una acción con "/institutions"; la interfaz llama a esa URL.
  @PostMapping("/institutions")
  // Spring comprueba esta expresión de permisos antes de entrar al método.
  @PreAuthorize("hasAnyRole('COLEGIO','ADMIN')")
  // Fija el estado HTTP que devuelve la operación cuando termina correctamente.
  @ResponseStatus(HttpStatus.CREATED)
  /** Recibe los datos validados del colegio y delega la creación en ServicioColegios. */
  public Colegio crearColegio(
    // datos de entrada del formulario; sus accesores entregan cada campo. @RequestBody lo obtiene
    // del JSON enviado por la interfaz.. @Valid comprueba las restricciones del DTO antes de
    // ejecutar este método.
    @Valid @RequestBody Peticiones.ActualizarColegio b
  ) {
    // Entrega este resultado a Spring MVC para construir la respuesta HTTP con los datos o el
    // identificador de la operación.
    return institutions.guardarColegio(null, b);
  }

  // Asocia PUT para reemplazar datos con "/institutions/{id}"; la interfaz llama a esa URL.
  @PutMapping("/institutions/{id}")
  // Spring comprueba esta expresión de permisos antes de entrar al método.
  @PreAuthorize("hasAnyRole('COLEGIO','ADMIN')")
  /** Recibe el UUID y los nuevos datos del colegio; el servicio verifica propietario y persiste los cambios. */
  public Colegio actualizarColegio(
    // identificador único UUID del registro. @PathVariable lo obtiene del segmento {id} de la URL.
    @PathVariable UUID id,
    // datos de entrada del formulario; sus accesores entregan cada campo. @RequestBody lo obtiene
    // del JSON enviado por la interfaz.. @Valid comprueba las restricciones del DTO antes de
    // ejecutar este método.
    @Valid @RequestBody Peticiones.ActualizarColegio b
  ) {
    // Entrega este resultado a Spring MVC para construir la respuesta HTTP con los datos o el
    // identificador de la operación.
    return institutions.guardarColegio(id, b);
  }
}
