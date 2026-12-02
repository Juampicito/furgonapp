package cl.furgonapp.pagos;

import java.util.UUID;

/**
 * MODELO CONCEPTUAL PARA FUTURO. No crea tablas, cargos ni renovaciones automáticas.
 */
public record Suscripcion(
  /* id: identificador único UUID del registro. */ UUID id,
  UUID contractId,
  /* status: estado actual del registro. */ EstadoPago status
) {}
