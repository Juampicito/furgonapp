package cl.furgonapp.usuarios;

/**
 * VALORES PERMITIDOS: Rol. Los valores del enum se conservan en la API y, cuando corresponde, en la base de datos.
 */
public enum Rol {
  // Cuenta administrativa: supervisa usuarios, documentos, perfiles y operaciones.
  ADMIN,
  // Cuenta del prestador de transporte: administra perfil, vehículo, cobertura y ofertas.
  FURGONISTA,
  // Cuenta de la familia: guarda colegios, solicita transporte y acepta ofertas.
  APODERADO,
  // Cuenta institucional: administra sus datos y consulta furgonistas asociados.
  COLEGIO,
}
