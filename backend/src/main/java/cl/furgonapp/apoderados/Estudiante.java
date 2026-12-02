package cl.furgonapp.apoderados;

import java.util.UUID;

/**
 * MODELO CONCEPTUAL PARA FUTURO. No es una entidad JPA ni un rol de acceso; actualmente los contratos no gestionan estudiantes.
 */
public record Estudiante(
  // id: identificador único UUID del registro.
  UUID id,
  // guardianId: UUID de la cuenta del apoderado.
  UUID guardianId,
  // firstName: nombres del usuario.
  String firstName,
  // lastName: apellidos del usuario.
  String lastName
) {}
