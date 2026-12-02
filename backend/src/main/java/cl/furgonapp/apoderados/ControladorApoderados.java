package cl.furgonapp.apoderados;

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
 * ENTRADA HTTP DE APODERADOS. Las anotaciones Mapping muestran la URL y el verbo; el servicio aplica las reglas del negocio.
 */
// Los métodos Mapping de esta clase responden peticiones HTTP; Spring transforma sus resultados en
// respuestas.
@RestController
// Asocia el prefijo común de las peticiones con "/api"; la interfaz llama a esa URL.
@RequestMapping("/api")
public class ControladorApoderados {

  // datos institucionales y favoritos
  private final ServicioColegios institutions;

  // Constructor de ControladorApoderados: Spring le entrega las dependencias que se conservan para
  // atender las operaciones de esta clase.
  public ControladorApoderados(
    /* datos institucionales y favoritos */ ServicioColegios institutions
  ) {
    // Guarda en institutions el argumento recibido por el constructor; los métodos de esta clase
    // podrán reutilizarlo sin crear otra instancia.
    this.institutions = institutions;
  }

  // Asocia POST para crear o ejecutar una acción con "/guardians/me/institutions/{id}"; la interfaz
  // llama a esa URL.
  @PostMapping("/guardians/me/institutions/{id}")
  // Spring comprueba esta expresión de permisos antes de entrar al método.
  @PreAuthorize("hasAnyRole('APODERADO','ADMIN')")
  /** Crea o actualiza el colegio del usuario autorizado, con ubicación, contacto, logo y colores. Comprueba el dueño de la imagen. */
  public void guardarColegio(
    /* identificador único UUID del registro. @PathVariable lo obtiene del segmento {id} de la URL. */ @PathVariable UUID id
  ) {
    institutions.guardarEnFavoritos(id);
  }

  // Asocia DELETE para quitar una relación o recurso con "/guardians/me/institutions/{id}"; la
  // interfaz llama a esa URL.
  @DeleteMapping("/guardians/me/institutions/{id}")
  // Spring comprueba esta expresión de permisos antes de entrar al método.
  @PreAuthorize("hasAnyRole('APODERADO','ADMIN')")
  /** Recibe la petición para quitar un colegio de favoritos y delega la comprobación de permisos al servicio. */
  public void quitarColegio(
    /* identificador único UUID del registro. @PathVariable lo obtiene del segmento {id} de la URL. */ @PathVariable UUID id
  ) {
    institutions.quitarDeFavoritos(id);
  }
}
