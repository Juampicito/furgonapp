package cl.furgonapp.furgonistas;

/**
 * VALORES PERMITIDOS: EstadoPerfil. Los valores del enum se conservan en la API y, cuando corresponde, en la base de datos.
 */
public enum EstadoPerfil {
  // El perfil aún debe completar o volver a revisar requisitos antes de ofrecer transporte.
  INCOMPLETO,
  // El furgonista solicitó revisión; administración todavía debe resolverla.
  PENDIENTE_VERIFICACION,
  // El perfil pasó los requisitos de la revisión y puede aparecer en búsquedas si además tiene
  // cupos y cobertura.
  APROBADO,
  // La revisión del perfil se rechazó; debe corregirse antes de volver a aprobarlo.
  RECHAZADO,
}
