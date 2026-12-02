package cl.furgonapp.colegios;

import jakarta.persistence.LockModeType;
import java.util.UUID;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

/**
 * CONSULTAS A LA BASE: COLEGIOSATENDIDOS. Spring Data implementa esta interfaz; findBy filtra, countBy cuenta y lockBy bloquea según su consulta.
 */
public interface RepositorioColegiosAtendidos extends JpaRepository<ColegioAtendido, UUID> {
  // Busca registros filtrando por UUID del perfil furgonista. Spring Data implementa esta firma.
  java.util.List<ColegioAtendido> findByDriverId(
    /* identificador único UUID del registro */ UUID id
  );
  // Comprueba si existe un registro con UUID del perfil furgonista y UUID del colegio. Spring Data
  // implementa esta firma.
  boolean existsByDriverIdAndInstitutionId(
    /* UUID del perfil furgonista, distinto del UUID de su cuenta */ UUID driverId,
    /* UUID del colegio */ UUID institutionId
  );
  // Elimina registros filtrando por UUID del perfil furgonista. Spring Data implementa esta firma.
  void deleteByDriverId(/* identificador único UUID del registro */ UUID id);
}
