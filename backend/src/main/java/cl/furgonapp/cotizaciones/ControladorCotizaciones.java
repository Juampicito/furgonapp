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
// Los métodos Mapping de esta clase responden peticiones HTTP; Spring transforma sus resultados en
// respuestas.
@RestController
// Asocia el prefijo común de las peticiones con "/api"; la interfaz llama a esa URL.
@RequestMapping("/api")
public class ControladorCotizaciones {

  // reglas de solicitudes, ofertas y reservas
  private final ServicioCotizaciones quotes;

  // Constructor de ControladorCotizaciones: Spring le entrega las dependencias que se conservan
  // para atender las operaciones de esta clase.
  public ControladorCotizaciones(
    /* reglas de solicitudes, ofertas y reservas */ ServicioCotizaciones quotes
  ) {
    // Guarda en quotes el argumento recibido por el constructor; los métodos de esta clase podrán
    // reutilizarlo sin crear otra instancia.
    this.quotes = quotes;
  }

  // Asocia POST para crear o ejecutar una acción con "/quotes"; la interfaz llama a esa URL.
  @PostMapping("/quotes")
  // Spring comprueba esta expresión de permisos antes de entrar al método.
  @PreAuthorize("hasAnyRole('APODERADO','ADMIN')")
  // Fija el estado HTTP que devuelve la operación cuando termina correctamente.
  @ResponseStatus(HttpStatus.CREATED)
  public Map<String, UUID> solicitarCotizacion(
    /* datos de entrada del formulario; sus accesores entregan cada campo. @RequestBody lo obtiene del JSON enviado por la interfaz.. @Valid comprueba las restricciones del DTO antes de ejecutar este método. */ @Valid @RequestBody Peticiones.NuevaCotizacion b
  ) {
    // Entrega este resultado a Spring MVC para construir la respuesta HTTP con los datos o el
    // identificador de la operación.
    return Map.of("id", quotes.crearSolicitud(b).id);
  }

  // Asocia POST para crear o ejecutar una acción con "/quotes/{id}/review"; la interfaz llama a esa
  // URL.
  @PostMapping("/quotes/{id}/review")
  // Spring comprueba esta expresión de permisos antes de entrar al método.
  @PreAuthorize("hasAnyRole('FURGONISTA','ADMIN')")
  public void revisarSolicitud(
    /* identificador único UUID del registro. @PathVariable lo obtiene del segmento {id} de la URL. */ @PathVariable UUID id
  ) {
    quotes.marcarEnRevision(id);
  }

  // Asocia POST para crear o ejecutar una acción con "/quotes/{id}/offer"; la interfaz llama a esa
  // URL.
  @PostMapping("/quotes/{id}/offer")
  // Spring comprueba esta expresión de permisos antes de entrar al método.
  @PreAuthorize("hasAnyRole('FURGONISTA','ADMIN')")
  /** Comprueba estado y propietario. El precio no puede superar la estimación más el margen configurado; avisa al apoderado. */
  public void enviarOferta(
    // identificador único UUID del registro. @PathVariable lo obtiene del segmento {id} de la URL.
    @PathVariable UUID id,
    // datos de entrada del formulario; sus accesores entregan cada campo. @RequestBody lo obtiene
    // del JSON enviado por la interfaz.. @Valid comprueba las restricciones del DTO antes de
    // ejecutar este método.
    @Valid @RequestBody Peticiones.OfertaMensual b
  ) {
    quotes.enviarOferta(id, b);
  }

  // Asocia POST para crear o ejecutar una acción con "/quotes/{id}/accept"; la interfaz llama a esa
  // URL.
  @PostMapping("/quotes/{id}/accept")
  // Spring comprueba esta expresión de permisos antes de entrar al método.
  @PreAuthorize("hasAnyRole('APODERADO','ADMIN')")
  /** Acepta la oferta y crea el contrato en una transacción. Bloquea cotización, perfil y vehículo; vuelve a contar cupos antes de reservar. */
  public Map<String, UUID> aceptarOfertaYReservarCupo(
    /* identificador único UUID del registro. @PathVariable lo obtiene del segmento {id} de la URL. */ @PathVariable UUID id
  ) {
    // Entrega este resultado a Spring MVC para construir la respuesta HTTP con los datos o el
    // identificador de la operación.
    return Map.of("id", quotes.aceptarOfertaYReservarCupo(id).id);
  }

  // Asocia POST para crear o ejecutar una acción con "/quotes/{id}/reject"; la interfaz llama a esa
  // URL.
  @PostMapping("/quotes/{id}/reject")
  // Spring comprueba esta expresión de permisos antes de entrar al método.
  @PreAuthorize("hasAnyRole('APODERADO','FURGONISTA','ADMIN')")
  /** Cierra una cotización abierta. El apoderado cancela si aún no hay oferta; los demás rechazos usan RECHAZADA. */
  public void rechazarOCancelar(
    /* identificador único UUID del registro. @PathVariable lo obtiene del segmento {id} de la URL. */ @PathVariable UUID id
  ) {
    quotes.rechazarOCancelar(id);
  }
}
