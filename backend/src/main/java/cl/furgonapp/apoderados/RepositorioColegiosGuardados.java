package cl.furgonapp.apoderados;

import jakarta.persistence.LockModeType;
import java.util.UUID;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

/**
 * CONSULTAS A LA BASE: COLEGIOSGUARDADOS. Spring Data implementa esta interfaz; findBy filtra, countBy cuenta y lockBy bloquea según su consulta.
 */
public interface RepositorioColegiosGuardados extends JpaRepository<ColegioGuardado, UUID> {
  // Busca registros filtrando por UUID del apoderado. Spring Data implementa esta firma.
  java.util.List<ColegioGuardado> findByGuardianId(
    /* identificador único UUID del registro */ UUID id
  );
  // Comprueba si existe un registro con UUID del apoderado y UUID del colegio. Spring Data
  // implementa esta firma.
  boolean existsByGuardianIdAndInstitutionId(
    // UUID de la cuenta del apoderado
    UUID guardianId,
    // UUID del colegio
    UUID institutionId
  );
  // Elimina registros filtrando por UUID del apoderado y UUID del colegio. Spring Data implementa
  // esta firma.
  void deleteByGuardianIdAndInstitutionId(
    /* UUID de la cuenta del apoderado */ UUID guardianId,
    /* UUID del colegio */ UUID institutionId
  );
}
