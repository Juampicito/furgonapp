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
@RestController
@RequestMapping("/api")
public class ControladorApoderados {

  private final ServicioColegios institutions;

  public ControladorApoderados(ServicioColegios institutions) {
    this.institutions = institutions;
  }

  @PostMapping("/guardians/me/institutions/{id}")
  @PreAuthorize("hasAnyRole('APODERADO','ADMIN')")
  /** Crea o actualiza el colegio del usuario autorizado, con ubicación, contacto, logo y colores. Comprueba el dueño de la imagen. */
  public void guardarColegio(@PathVariable UUID id) {
    institutions.guardarEnFavoritos(id);
  }

  @DeleteMapping("/guardians/me/institutions/{id}")
  @PreAuthorize("hasAnyRole('APODERADO','ADMIN')")
  /** Recibe la petición para quitar un colegio de favoritos y delega la comprobación de permisos al servicio. */
  public void quitarColegio(@PathVariable UUID id) {
    institutions.quitarDeFavoritos(id);
  }
}
