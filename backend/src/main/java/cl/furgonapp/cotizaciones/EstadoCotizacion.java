package cl.furgonapp.cotizaciones;

/**
 * VALORES PERMITIDOS: EstadoCotizacion. Los valores del enum se conservan en la API y, cuando corresponde, en la base de datos.
 */
public enum EstadoCotizacion {
  // El apoderado creó la solicitud y el furgonista aún no envía una oferta.
  SOLICITADA,
  // El furgonista está revisando la solicitud recibida.
  EN_REVISION,
  // Ya hay una mensualidad ofrecida; el apoderado puede aceptarla o rechazarla.
  OFERTA_ENVIADA,
  // La oferta se aceptó y se creó el contrato que ocupa un cupo.
  ACEPTADA,
  // Uno de los participantes rechazó la cotización; ya no admite ofertas ni aceptación.
  RECHAZADA,
  // El apoderado cerró su solicitud antes de recibir una oferta.
  CANCELADA,
}
