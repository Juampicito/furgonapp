package cl.furgonapp.archivos;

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
 * ENTRADA HTTP DE IMAGENES. Las anotaciones Mapping muestran la URL y el verbo; el servicio aplica las reglas del negocio.
 */
// Los métodos Mapping de esta clase responden peticiones HTTP; Spring transforma sus resultados en
// respuestas.
@RestController
// Asocia el prefijo común de las peticiones con "/api"; la interfaz llama a esa URL.
@RequestMapping("/api")
public class ControladorImagenes {

  // acceso a las consultas de todos los módulos de la base de datos
  private final Repositorios r;
  // validación y almacenamiento de fotos y documentos
  private final ServicioArchivos files;

  // Constructor de ControladorImagenes: Spring le entrega las dependencias que se conservan para
  // atender las operaciones de esta clase.
  public ControladorImagenes(
    /* acceso a las consultas de todos los módulos de la base de datos */ Repositorios r,
    /* validación y almacenamiento de fotos y documentos */ ServicioArchivos files
  ) {
    // Guarda en r el argumento recibido por el constructor; los métodos de esta clase podrán
    // reutilizarlo sin crear otra instancia.
    this.r = r;
    // Guarda en files el argumento recibido por el constructor; los métodos de esta clase podrán
    // reutilizarlo sin crear otra instancia.
    this.files = files;
  }

  // Asocia POST para crear o ejecutar una acción con "/media"; la interfaz llama a esa URL.
  @PostMapping("/media")
  /** Punto de entrada para subir o consultar una fotografía/logo público. La anotación HTTP distingue POST de GET. */
  public Map<String, UUID> imagenPublica(
    /* archivo multipart enviado por el navegador. @RequestParam lo obtiene del parámetro de consulta o campo multipart con este nombre. */ @RequestParam MultipartFile file
  ) {
    // Entrega este resultado a Spring MVC para construir la respuesta HTTP con los datos o el
    // identificador de la operación.
    return Map.of("id", files.guardarImagenPublica(file));
  }

  // Asocia GET para consultar con "/media/{id}"; la interfaz llama a esa URL.
  @GetMapping("/media/{id}")
  /** Punto de entrada para subir o consultar una fotografía/logo público. La anotación HTTP distingue POST de GET. */
  public ResponseEntity<byte[]> imagenPublica(
    /* identificador único UUID del registro. @PathVariable lo obtiene del segmento {id} de la URL. */ @PathVariable UUID id
  ) {
    // Busca el registro por su identificador; si no existe, corta la operación con HTTP 404.
    var m = r.media().findById(id).orElseThrow(ErrorDeNegocio::missing);
    // Construye la respuesta HTTP exitosa con cabeceras y bytes del archivo; su tipo de contenido
    // indica cómo debe tratarlo el navegador.
    return ResponseEntity.ok()
      .contentType(MediaType.parseMediaType(m.contentType))
      .header("X-Content-Type-Options", "nosniff")
      .header("Content-Security-Policy", "default-src 'none'; sandbox")
      .body(m.content);
  }
}
