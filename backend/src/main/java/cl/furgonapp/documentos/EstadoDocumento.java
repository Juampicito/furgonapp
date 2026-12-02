package cl.furgonapp.documentos;

/**
 * VALORES PERMITIDOS: EstadoDocumento. Los valores del enum se conservan en la API y, cuando corresponde, en la base de datos.
 */
public enum EstadoDocumento {
  // El documento aún no tiene una revisión aprobada.
  PENDIENTE,
  // El documento fue aprobado manualmente por administración.
  APROBADO,
  // El documento o la cotización fue rechazado y no permite continuar como aprobado.
  RECHAZADO,
}
