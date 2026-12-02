package cl.furgonapp.contratos;

import jakarta.persistence.LockModeType;
import java.util.UUID;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

/**
 * CONSULTAS A LA BASE: CONTRATOS. Spring Data implementa esta interfaz; findBy filtra, countBy cuenta y lockBy bloquea según su consulta.
 */
public interface RepositorioContratos extends JpaRepository<Contrato, UUID> {
  // Cuenta registros filtrando por UUID del vehículo y estado. Spring Data implementa esta firma.
  long countByVehicleIdAndStatus(
    /* identificador único UUID del registro */ UUID id,
    /* estado actual del registro */ EstadoContrato status
  );
  // Comprueba si existe un registro con UUID de la cotización. Spring Data implementa esta firma.
  boolean existsByQuoteId(/* identificador único UUID del registro */ UUID id);
  // Busca registros filtrando por UUID del apoderado. Spring Data implementa esta firma.
  java.util.List<Contrato> findByGuardianId(/* identificador único UUID del registro */ UUID id);
  // Busca registros filtrando por UUID del perfil furgonista. Spring Data implementa esta firma.
  java.util.List<Contrato> findByDriverId(/* identificador único UUID del registro */ UUID id);
}
