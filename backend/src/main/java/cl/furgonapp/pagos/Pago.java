package cl.furgonapp.pagos;

import java.math.BigDecimal;
import java.util.UUID;

/**
 * MODELO CONCEPTUAL PARA FUTURO. Este record describe un pago, pero no implementa cobros ni pasarelas de pago.
 */
public record Pago(
  // id: identificador único UUID del registro.
  UUID id,
  UUID subscriptionId,
  BigDecimal amount,
  // status: estado actual del registro.
  EstadoPago status
) {}
