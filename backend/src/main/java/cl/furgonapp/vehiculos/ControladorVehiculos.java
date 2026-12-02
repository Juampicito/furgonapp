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
@RestController
@RequestMapping("/api")
public class ControladorVehiculos {

  private final ServicioFurgonistas drivers;

  public ControladorVehiculos(ServicioFurgonistas drivers) {
    this.drivers = drivers;
  }

  @PutMapping("/drivers/{id}/vehicle")
  @PreAuthorize("hasAnyRole('FURGONISTA','ADMIN')")
  /** Bloquea perfil y vehículo. Impide reducir capacidad por debajo de contratos activos y exige nueva revisión si cambian los datos. */
  public void guardarVehiculo(
    @PathVariable UUID id,
    @Valid @RequestBody Peticiones.ActualizarVehiculo b
  ) {
    drivers.guardarVehiculo(id, b);
  }
}
