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
@RestController
@RequestMapping("/api")
public class ControladorPanel {

  private final DatosDelPanel workspace;

  public ControladorPanel(DatosDelPanel workspace) {
    this.workspace = workspace;
  }

  @GetMapping("/health")
  /** Endpoint público de salud del proceso; no comprueba por sí solo todos los servicios externos. */
  public Map<String, String> estadoDelServidor() {
    return Map.of("status", "UP");
  }

  @GetMapping("/workspace")
  /** Devuelve los datos del espacio de trabajo autenticado mediante DatosDelPanel.cargarSegunRol. */
  public Map<String, Object> cargarPanel() {
    return workspace.cargarSegunRol();
  }
}
