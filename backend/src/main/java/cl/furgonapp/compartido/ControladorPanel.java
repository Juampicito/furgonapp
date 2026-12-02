package cl.furgonapp.compartido;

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
 * ENTRADA HTTP DE PANEL. Las anotaciones Mapping muestran la URL y el verbo; el servicio aplica las reglas del negocio.
 */
// Los métodos Mapping de esta clase responden peticiones HTTP; Spring transforma sus resultados en
// respuestas.
@RestController
// Asocia el prefijo común de las peticiones con "/api"; la interfaz llama a esa URL.
@RequestMapping("/api")
public class ControladorPanel {

  // construcción del panel filtrado por rol
  private final DatosDelPanel workspace;

  // Constructor de ControladorPanel: Spring le entrega las dependencias que se conservan para
  // atender las operaciones de esta clase.
  public ControladorPanel(/* construcción del panel filtrado por rol */ DatosDelPanel workspace) {
    // Guarda en workspace el argumento recibido por el constructor; los métodos de esta clase
    // podrán reutilizarlo sin crear otra instancia.
    this.workspace = workspace;
  }

  // Asocia GET para consultar con "/health"; la interfaz llama a esa URL.
  @GetMapping("/health")
  /** Endpoint público de salud del proceso; no comprueba por sí solo todos los servicios externos. */
  public Map<String, String> estadoDelServidor() {
    // Devuelve el estado del proceso en JSON; es una comprobación de salud básica y no una prueba
    // de todos los servicios externos.
    return Map.of("status", "UP");
  }

  // Asocia GET para consultar con "/workspace"; la interfaz llama a esa URL.
  @GetMapping("/workspace")
  /** Devuelve los datos del espacio de trabajo autenticado mediante DatosDelPanel.cargarSegunRol. */
  public Map<String, Object> cargarPanel() {
    // Entrega este resultado a Spring MVC para construir la respuesta HTTP con los datos o el
    // identificador de la operación.
    return workspace.cargarSegunRol();
  }
}
