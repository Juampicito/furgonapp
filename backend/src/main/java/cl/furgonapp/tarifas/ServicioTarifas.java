package cl.furgonapp.tarifas;

import java.math.BigDecimal;
import java.util.UUID;

/**
 * CONTRATO PARA ESTIMAR PRECIOS. Hoy lo implementa TarifaSimulada; permite cambiar el proveedor sin cambiar cotizaciones.
 */
public interface ServicioTarifas {
  /** Obtiene el precio sugerido mediante ServicioTarifas. La implementación actual devuelve una mensualidad simulada de $75.000. */
  BigDecimal estimarMensualidad(
    /* comuna */ String commune,
    /* UUID del colegio */ UUID institutionId
  );
}
