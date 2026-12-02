package cl.furgonapp.tarifas;

import cl.furgonapp.autenticacion.UsuarioAutenticado;
import cl.furgonapp.colegios.RepositorioColegios;
import cl.furgonapp.compartido.ErrorDeNegocio;
import java.math.BigDecimal;
import java.util.Map;
import java.util.UUID;
import org.springframework.web.bind.annotation.*;

/**
 * ENTRADA HTTP DE TARIFAS. Las anotaciones Mapping muestran la URL y el verbo; el servicio aplica las reglas del negocio.
 */
@RestController
@RequestMapping("/api/pricing")
public class ControladorTarifas {

  private final ServicioTarifas pricing;
  private final RepositorioColegios institutions;
  private final UsuarioAutenticado actor;

  public ControladorTarifas(
    ServicioTarifas pricing,
    RepositorioColegios institutions,
    UsuarioAutenticado actor
  ) {
    this.pricing = pricing;
    this.institutions = institutions;
    this.actor = actor;
  }

  @GetMapping("/estimate")
  /** Obtiene el precio sugerido mediante ServicioTarifas. La implementación actual devuelve una mensualidad simulada de $75.000. */
  public Map<String, BigDecimal> estimarMensualidad(
    @RequestParam UUID institutionId,
    @RequestParam String commune
  ) {
    actor.obtener();
    if (!institutions.existsById(institutionId)) throw ErrorDeNegocio.missing();
    if (commune.isBlank()) throw ErrorDeNegocio.bad("Indica una comuna.");
    return Map.of("suggestedPrice", pricing.estimarMensualidad(commune, institutionId));
  }
}
