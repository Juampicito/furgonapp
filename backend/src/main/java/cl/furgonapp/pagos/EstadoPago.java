package cl.furgonapp.pagos;

/**
 * ESTADOS CONCEPTUALES DE PAGO. Su existencia no significa que haya pagos integrados.
 */
public enum EstadoPago {
  // Estado informativo actual: todavía no existe una integración de cobros.
  PENDIENTE_IMPLEMENTACION,
  // Estado conceptual reservado para un cobro pendiente en la integración futura.
  PENDIENTE,
  // Estado conceptual reservado para un pago confirmado; actualmente no hay pasarela que lo genere.
  PAGADO,
  // Estado conceptual reservado para un intento de cobro fallido en la integración futura.
  FALLIDO,
}
