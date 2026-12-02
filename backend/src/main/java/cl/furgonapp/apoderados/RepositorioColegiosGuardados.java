package cl.furgonapp.apoderados;

import jakarta.persistence.LockModeType;
import java.util.UUID;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

/**
 * CONSULTAS A LA BASE: COLEGIOSGUARDADOS. Spring Data implementa esta interfaz; findBy filtra, countBy cuenta y lockBy bloquea según su consulta.
 */
public interface RepositorioColegiosGuardados
  extends JpaRepository<ColegioGuardado, UUID>
{
  java.util.List<ColegioGuardado> findByGuardianId(UUID id);
  boolean existsByGuardianIdAndInstitutionId(
    UUID guardianId,
    UUID institutionId
  );
  void deleteByGuardianIdAndInstitutionId(UUID guardianId, UUID institutionId);
}
