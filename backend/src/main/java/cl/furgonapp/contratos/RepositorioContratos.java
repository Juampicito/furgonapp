package cl.furgonapp.contratos;

import jakarta.persistence.LockModeType;
import java.util.UUID;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

/**
 * CONSULTAS A LA BASE: CONTRATOS. Spring Data implementa esta interfaz; findBy filtra, countBy cuenta y lockBy bloquea según su consulta.
 */
public interface RepositorioContratos extends JpaRepository<Contrato, UUID> {
  long countByVehicleIdAndStatus(UUID id, EstadoContrato status);
  boolean existsByQuoteId(UUID id);
  java.util.List<Contrato> findByGuardianId(UUID id);
  java.util.List<Contrato> findByDriverId(UUID id);
}
