package cl.furgonapp.furgonistas;

/**
 * VALORES PERMITIDOS: EstadoPerfil. Los valores del enum se conservan en la API y, cuando corresponde, en la base de datos.
 */
public enum EstadoPerfil {
  INCOMPLETO,
  PENDIENTE_VERIFICACION,
  APROBADO,
  RECHAZADO,
}
