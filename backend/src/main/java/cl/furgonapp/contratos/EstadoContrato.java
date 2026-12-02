package cl.furgonapp.contratos;

/**
 * VALORES PERMITIDOS: EstadoContrato. Los valores del enum se conservan en la API y, cuando corresponde, en la base de datos.
 */
public enum EstadoContrato {
  // El contrato mantiene un asiento ocupado en el vehículo.
  ACTIVO,
  // El contrato no cuenta entre los activos al calcular asientos ocupados.
  CANCELADO,
}
