package cl.furgonapp.documentos;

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
 * ENTRADA HTTP DE DOCUMENTOS. Las anotaciones Mapping muestran la URL y el verbo; el servicio aplica las reglas del negocio.
 */
// Los métodos Mapping de esta clase responden peticiones HTTP; Spring transforma sus resultados en
// respuestas.
@RestController
// Asocia el prefijo común de las peticiones con "/api"; la interfaz llama a esa URL.
@RequestMapping("/api")
public class ControladorDocumentos {

  // acceso a las consultas de todos los módulos de la base de datos
  private final Repositorios r;
  // reglas del perfil, vehículo, cobertura y disponibilidad
  private final ServicioFurgonistas drivers;
  // validación y almacenamiento de fotos y documentos
  private final ServicioArchivos files;

  // Constructor de ControladorDocumentos: Spring le entrega las dependencias que se conservan para
  // atender las operaciones de esta clase.
  public ControladorDocumentos(
    // acceso a las consultas de todos los módulos de la base de datos
    Repositorios r,
    // reglas del perfil, vehículo, cobertura y disponibilidad
    ServicioFurgonistas drivers,
    // validación y almacenamiento de fotos y documentos
    ServicioArchivos files
  ) {
    // Guarda en r el argumento recibido por el constructor; los métodos de esta clase podrán
    // reutilizarlo sin crear otra instancia.
    this.r = r;
    // Guarda en drivers el argumento recibido por el constructor; los métodos de esta clase podrán
    // reutilizarlo sin crear otra instancia.
    this.drivers = drivers;
    // Guarda en files el argumento recibido por el constructor; los métodos de esta clase podrán
    // reutilizarlo sin crear otra instancia.
    this.files = files;
  }

  // Asocia POST para crear o ejecutar una acción con "/drivers/{id}/documents"; la interfaz llama a
  // esa URL.
  @PostMapping("/drivers/{id}/documents")
  // Spring comprueba esta expresión de permisos antes de entrar al método.
  @PreAuthorize("hasAnyRole('FURGONISTA','ADMIN')")
  /** Recibe el archivo multipart y su tipo; el servicio verifica dueño, tamaño y formato antes de guardarlo. */
  public Respuestas.DatosDocumento subirDocumento(
    // identificador único UUID del registro. @PathVariable lo obtiene del segmento {id} de la URL.
    @PathVariable UUID id,
    // tipo de requisito documental. @RequestParam lo obtiene del parámetro de consulta o campo
    // multipart con este nombre.
    @RequestParam TipoDocumento type,
    // archivo multipart enviado por el navegador. @RequestParam lo obtiene del parámetro de
    // consulta o campo multipart con este nombre.
    @RequestParam MultipartFile file
  ) {
    // Entrega este resultado a Spring MVC para construir la respuesta HTTP con los datos o el
    // identificador de la operación.
    return files.guardarDocumentoPrivado(id, type, file);
  }

  // Asocia GET para consultar con "/documents/{id}/content"; la interfaz llama a esa URL.
  @GetMapping("/documents/{id}/content")
  // Spring comprueba esta expresión de permisos antes de entrar al método.
  @PreAuthorize("hasAnyRole('FURGONISTA','ADMIN')")
  /** Comprueba dueño del perfil o ADMIN y devuelve bytes con descarga y no-store; el documento nunca se sirve como imagen pública. */
  public ResponseEntity<byte[]> descargarDocumentoPrivado(
    /* identificador único UUID del registro. @PathVariable lo obtiene del segmento {id} de la URL. */ @PathVariable UUID id
  ) {
    // Busca el registro por su identificador; si no existe, corta la operación con HTTP 404.
    var d = r.documents().findById(id).orElseThrow(ErrorDeNegocio::missing);
    drivers.obtenerPerfilPropio(d.driverId);
    // Construye la respuesta HTTP exitosa con cabeceras y bytes del archivo; su tipo de contenido
    // indica cómo debe tratarlo el navegador.
    return ResponseEntity.ok()
      .contentType(MediaType.parseMediaType(d.contentType))
      .header(
        "Content-Disposition",
        ContentDisposition.attachment().filename(d.filename).build().toString()
      )
      .header("Cache-Control", "no-store")
      .header("X-Content-Type-Options", "nosniff")
      .body(d.content);
  }
}
