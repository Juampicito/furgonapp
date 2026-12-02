package cl.furgonapp.cotizaciones;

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
 * ENTRADA HTTP DE COTIZACIONES. Las anotaciones Mapping muestran la URL y el verbo; el servicio aplica las reglas del negocio.
 */
@RestController
@RequestMapping("/api")
public class ControladorCotizaciones {

  private final ServicioCotizaciones quotes;

  public ControladorCotizaciones(ServicioCotizaciones quotes) {
    this.quotes = quotes;
  }

  @PostMapping("/quotes")
  @PreAuthorize("hasAnyRole('APODERADO','ADMIN')")
  @ResponseStatus(HttpStatus.CREATED)
  public Map<String, UUID> solicitarCotizacion(@Valid @RequestBody Peticiones.NuevaCotizacion b) {
    return Map.of("id", quotes.crearSolicitud(b).id);
  }

  @PostMapping("/quotes/{id}/review")
  @PreAuthorize("hasAnyRole('FURGONISTA','ADMIN')")
  public void revisarSolicitud(@PathVariable UUID id) {
    quotes.marcarEnRevision(id);
  }

  @PostMapping("/quotes/{id}/offer")
  @PreAuthorize("hasAnyRole('FURGONISTA','ADMIN')")
  /** Comprueba estado y propietario. El precio no puede superar la estimación más el margen configurado; avisa al apoderado. */
  public void enviarOferta(
    @PathVariable UUID id,
    @Valid @RequestBody Peticiones.OfertaMensual b
  ) {
    quotes.enviarOferta(id, b);
  }

  @PostMapping("/quotes/{id}/accept")
  @PreAuthorize("hasAnyRole('APODERADO','ADMIN')")
  /** Acepta la oferta y crea el contrato en una transacción. Bloquea cotización, perfil y vehículo; vuelve a contar cupos antes de reservar. */
  public Map<String, UUID> aceptarOfertaYReservarCupo(@PathVariable UUID id) {
    return Map.of("id", quotes.aceptarOfertaYReservarCupo(id).id);
  }

  @PostMapping("/quotes/{id}/reject")
  @PreAuthorize("hasAnyRole('APODERADO','FURGONISTA','ADMIN')")
  /** Cierra una cotización abierta. El apoderado cancela si aún no hay oferta; los demás rechazos usan RECHAZADA. */
  public void rechazarOCancelar(@PathVariable UUID id) {
    quotes.rechazarOCancelar(id);
  }
}
