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
@RestController
@RequestMapping("/api")
public class ControladorDocumentos {

  private final Repositorios r;
  private final ServicioFurgonistas drivers;
  private final ServicioArchivos files;

  public ControladorDocumentos(
    Repositorios r,
    ServicioFurgonistas drivers,
    ServicioArchivos files
  ) {
    this.r = r;
    this.drivers = drivers;
    this.files = files;
  }

  @PostMapping("/drivers/{id}/documents")
  @PreAuthorize("hasAnyRole('FURGONISTA','ADMIN')")
  /** Recibe el archivo multipart y su tipo; el servicio verifica dueño, tamaño y formato antes de guardarlo. */
  public Respuestas.DatosDocumento subirDocumento(
    @PathVariable UUID id,
    @RequestParam TipoDocumento type,
    @RequestParam MultipartFile file
  ) {
    return files.guardarDocumentoPrivado(id, type, file);
  }

  @GetMapping("/documents/{id}/content")
  @PreAuthorize("hasAnyRole('FURGONISTA','ADMIN')")
  /** Comprueba dueño del perfil o ADMIN y devuelve bytes con descarga y no-store; el documento nunca se sirve como imagen pública. */
  public ResponseEntity<byte[]> descargarDocumentoPrivado(@PathVariable UUID id) {
    var d = r.documents().findById(id).orElseThrow(ErrorDeNegocio::missing);
    drivers.obtenerPerfilPropio(d.driverId);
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
