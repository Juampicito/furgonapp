package cl.furgonapp.apoderados;

import java.util.UUID;

/**
 * MODELO CONCEPTUAL PARA FUTURO. No es una entidad JPA ni un rol de acceso; actualmente los contratos no gestionan estudiantes.
 */
public record Estudiante(
  UUID id,
  UUID guardianId,
  String firstName,
  String lastName
) {}
