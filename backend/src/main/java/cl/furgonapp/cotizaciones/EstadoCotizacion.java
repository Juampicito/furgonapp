package cl.furgonapp.cotizaciones;

/**
 * VALORES PERMITIDOS: EstadoCotizacion. Los valores del enum se conservan en la API y, cuando corresponde, en la base de datos.
 */
public enum EstadoCotizacion {
  SOLICITADA,
  EN_REVISION,
  OFERTA_ENVIADA,
  ACEPTADA,
  RECHAZADA,
  CANCELADA,
}
