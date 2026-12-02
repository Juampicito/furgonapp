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
@RestController
@RequestMapping("/api")
public class ControladorCobertura {

  private final ServicioFurgonistas drivers;

  public ControladorCobertura(ServicioFurgonistas drivers) {
    this.drivers = drivers;
  }

  @PutMapping("/drivers/{id}/coverage")
  @PreAuthorize("hasAnyRole('FURGONISTA','ADMIN')")
  /** Valida el polígono y los colegios elegidos; reemplaza las relaciones y la cobertura dentro de la transacción. */
  public void guardarCobertura(
    @PathVariable UUID id,
    @Valid @RequestBody Peticiones.ActualizarCobertura b
  ) {
    drivers.guardarCobertura(id, b);
  }
}
