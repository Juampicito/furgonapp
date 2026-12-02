package cl.furgonapp.pagos;

import java.math.BigDecimal;
import java.util.UUID;

/**
 * MODELO CONCEPTUAL PARA FUTURO. Este record describe un pago, pero no implementa cobros ni pasarelas de pago.
 */
public record Pago(
  UUID id,
  UUID subscriptionId,
  BigDecimal amount,
  EstadoPago status
) {}
