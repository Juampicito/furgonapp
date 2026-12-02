package cl.furgonapp.cobertura;

import jakarta.persistence.LockModeType;
import java.util.UUID;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

/**
 * CONSULTAS A LA BASE: COBERTURAS. Spring Data implementa esta interfaz; findBy filtra, countBy cuenta y lockBy bloquea según su consulta.
 */
public interface RepositorioCoberturas
  extends JpaRepository<CoberturaPorComuna, UUID>
{
  java.util.List<CoberturaPorComuna> findByDriverId(UUID id);
  void deleteByDriverId(UUID id);
}
