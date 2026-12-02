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
@RestController
@RequestMapping("/api")
public class ControladorColegios {

  private final ServicioColegios institutions;

  public ControladorColegios(ServicioColegios institutions) {
    this.institutions = institutions;
  }

  @PostMapping("/institutions")
  @PreAuthorize("hasAnyRole('COLEGIO','ADMIN')")
  @ResponseStatus(HttpStatus.CREATED)
  /** Recibe los datos validados del colegio y delega la creación en ServicioColegios. */
  public Colegio crearColegio(
    @Valid @RequestBody Peticiones.ActualizarColegio b
  ) {
    return institutions.guardarColegio(null, b);
  }

  @PutMapping("/institutions/{id}")
  @PreAuthorize("hasAnyRole('COLEGIO','ADMIN')")
  /** Recibe el UUID y los nuevos datos del colegio; el servicio verifica propietario y persiste los cambios. */
  public Colegio actualizarColegio(
    @PathVariable UUID id,
    @Valid @RequestBody Peticiones.ActualizarColegio b
  ) {
    return institutions.guardarColegio(id, b);
  }
}
