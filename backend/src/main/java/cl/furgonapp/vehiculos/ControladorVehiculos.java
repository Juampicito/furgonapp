package cl.furgonapp.vehiculos;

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
 * ENTRADA HTTP DE VEHICULOS. Las anotaciones Mapping muestran la URL y el verbo; el servicio aplica las reglas del negocio.
 */
// Los métodos Mapping de esta clase responden peticiones HTTP; Spring transforma sus resultados en
// respuestas.
@RestController
// Asocia el prefijo común de las peticiones con "/api"; la interfaz llama a esa URL.
@RequestMapping("/api")
public class ControladorVehiculos {

  // reglas del perfil, vehículo, cobertura y disponibilidad
  private final ServicioFurgonistas drivers;

  // Constructor de ControladorVehiculos: Spring le entrega las dependencias que se conservan para
  // atender las operaciones de esta clase.
  public ControladorVehiculos(
    /* reglas del perfil, vehículo, cobertura y disponibilidad */ ServicioFurgonistas drivers
  ) {
    // Guarda en drivers el argumento recibido por el constructor; los métodos de esta clase podrán
    // reutilizarlo sin crear otra instancia.
    this.drivers = drivers;
  }

  // Asocia PUT para reemplazar datos con "/drivers/{id}/vehicle"; la interfaz llama a esa URL.
  @PutMapping("/drivers/{id}/vehicle")
  // Spring comprueba esta expresión de permisos antes de entrar al método.
  @PreAuthorize("hasAnyRole('FURGONISTA','ADMIN')")
  /** Bloquea perfil y vehículo. Impide reducir capacidad por debajo de contratos activos y exige nueva revisión si cambian los datos. */
  public void guardarVehiculo(
    // identificador único UUID del registro. @PathVariable lo obtiene del segmento {id} de la URL.
    @PathVariable UUID id,
    // datos de entrada del formulario; sus accesores entregan cada campo. @RequestBody lo obtiene
    // del JSON enviado por la interfaz.. @Valid comprueba las restricciones del DTO antes de
    // ejecutar este método.
    @Valid @RequestBody Peticiones.ActualizarVehiculo b
  ) {
    drivers.guardarVehiculo(id, b);
  }
}
