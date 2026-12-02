package cl.furgonapp.tarifas;

import java.math.BigDecimal;
import java.util.UUID;
import org.springframework.stereotype.Service;

/**
 * PRECIO DE DEMOSTRACIÓN. Devuelve $75.000 CLP fijos; no calcula recorridos reales ni cobra al usuario.
 */
// Spring registra esta clase como servicio e inyecta sus dependencias.
@Service
public class TarifaSimulada implements ServicioTarifas {

  /** Obtiene el precio sugerido mediante ServicioTarifas. La implementación actual devuelve una mensualidad simulada de $75.000. */
  public BigDecimal estimarMensualidad(
    /* comuna */ String commune,
    /* UUID del colegio */ UUID institutionId
  ) {
    // Devuelve $75.000 CLP fijos como estimación simulada; todavía no calcula distancia ni ejecuta
    // cobros.
    return new BigDecimal("75000");
  }
}
