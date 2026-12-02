package cl.furgonapp.colegios;

import jakarta.persistence.LockModeType;
import java.util.UUID;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

/**
 * CONSULTAS A LA BASE: COLEGIOS. Spring Data implementa esta interfaz; findBy filtra, countBy cuenta y lockBy bloquea según su consulta.
 */
public interface RepositorioColegios extends JpaRepository<Colegio, UUID> {
  // Busca registros filtrando por UUID del propietario. Spring Data implementa esta firma.
  java.util.Optional<Colegio> findByOwnerId(/* identificador único UUID del registro */ UUID id);
}
