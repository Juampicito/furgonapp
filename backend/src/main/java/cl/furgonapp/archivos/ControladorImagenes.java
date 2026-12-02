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
@RestController
@RequestMapping("/api")
public class ControladorImagenes {

  private final Repositorios r;
  private final ServicioArchivos files;

  public ControladorImagenes(Repositorios r, ServicioArchivos files) {
    this.r = r;
    this.files = files;
  }

  @PostMapping("/media")
  /** Punto de entrada para subir o consultar una fotografía/logo público. La anotación HTTP distingue POST de GET. */
  public Map<String, UUID> imagenPublica(@RequestParam MultipartFile file) {
    return Map.of("id", files.guardarImagenPublica(file));
  }

  @GetMapping("/media/{id}")
  /** Punto de entrada para subir o consultar una fotografía/logo público. La anotación HTTP distingue POST de GET. */
  public ResponseEntity<byte[]> imagenPublica(@PathVariable UUID id) {
    var m = r.media().findById(id).orElseThrow(ErrorDeNegocio::missing);
    return ResponseEntity.ok()
      .contentType(MediaType.parseMediaType(m.contentType))
      .header("X-Content-Type-Options", "nosniff")
      .header("Content-Security-Policy", "default-src 'none'; sandbox")
      .body(m.content);
  }
}
