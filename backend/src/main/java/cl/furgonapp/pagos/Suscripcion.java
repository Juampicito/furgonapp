package cl.furgonapp.pagos;

import java.util.UUID;

/**
 * MODELO CONCEPTUAL PARA FUTURO. No crea tablas, cargos ni renovaciones automáticas.
 */
public record Suscripcion(UUID id, UUID contractId, EstadoPago status) {}
