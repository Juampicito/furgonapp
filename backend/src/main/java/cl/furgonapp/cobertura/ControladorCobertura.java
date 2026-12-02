package cl.furgonapp.cobertura;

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
 * ENTRADA HTTP DE COBERTURA. Las anotaciones Mapping muestran la URL y el verbo; el servicio aplica las reglas del negocio.
 */
// Los métodos Mapping de esta clase responden peticiones HTTP; Spring transforma sus resultados en
// respuestas.
@RestController
// Asocia el prefijo común de las peticiones con "/api"; la interfaz llama a esa URL.
@RequestMapping("/api")
public class ControladorCobertura {

  // reglas del perfil, vehículo, cobertura y disponibilidad
  private final ServicioFurgonistas drivers;

  // Constructor de ControladorCobertura: Spring le entrega las dependencias que se conservan para
  // atender las operaciones de esta clase.
  public ControladorCobertura(
    /* reglas del perfil, vehículo, cobertura y disponibilidad */ ServicioFurgonistas drivers
  ) {
    // Guarda en drivers el argumento recibido por el constructor; los métodos de esta clase podrán
    // reutilizarlo sin crear otra instancia.
    this.drivers = drivers;
  }

  // Asocia PUT para reemplazar datos con "/drivers/{id}/coverage"; la interfaz llama a esa URL.
  @PutMapping("/drivers/{id}/coverage")
  // Spring comprueba esta expresión de permisos antes de entrar al método.
  @PreAuthorize("hasAnyRole('FURGONISTA','ADMIN')")
  /** Valida el polígono y los colegios elegidos; reemplaza las relaciones y la cobertura dentro de la transacción. */
  public void guardarCobertura(
    // identificador único UUID del registro. @PathVariable lo obtiene del segmento {id} de la URL.
    @PathVariable UUID id,
    // datos de entrada del formulario; sus accesores entregan cada campo. @RequestBody lo obtiene
    // del JSON enviado por la interfaz.. @Valid comprueba las restricciones del DTO antes de
    // ejecutar este método.
    @Valid @RequestBody Peticiones.ActualizarCobertura b
  ) {
    drivers.guardarCobertura(id, b);
  }
}
