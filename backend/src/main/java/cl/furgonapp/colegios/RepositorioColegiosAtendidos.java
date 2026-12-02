package cl.furgonapp.colegios;

import jakarta.persistence.LockModeType;
import java.util.UUID;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

/**
 * CONSULTAS A LA BASE: COLEGIOSATENDIDOS. Spring Data implementa esta interfaz; findBy filtra, countBy cuenta y lockBy bloquea según su consulta.
 */
public interface RepositorioColegiosAtendidos
  extends JpaRepository<ColegioAtendido, UUID>
{
  java.util.List<ColegioAtendido> findByDriverId(UUID id);
  boolean existsByDriverIdAndInstitutionId(UUID driverId, UUID institutionId);
  void deleteByDriverId(UUID id);
}
