package cl.furgonapp.furgonistas;

import jakarta.persistence.LockModeType;
import java.util.UUID;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

/**
 * CONSULTAS A LA BASE: FURGONISTAS. Spring Data implementa esta interfaz; findBy filtra, countBy cuenta y lockBy bloquea según su consulta.
 */
public interface RepositorioFurgonistas extends JpaRepository<PerfilFurgonista, UUID> {
  // Busca registros filtrando por UUID de la cuenta. Spring Data implementa esta firma.
  java.util.Optional<PerfilFurgonista> findByUserId(/* UUID de la cuenta de usuario */ UUID userId);

  // Busca y bloquea para escritura por UUID del registro. Spring Data implementa esta firma.
  @Lock(LockModeType.PESSIMISTIC_WRITE)
  // Escribe una consulta explícita en JPQL usando modelos Java; no es una ruta HTTP.
  @Query("select d from PerfilFurgonista d where d.id=:id")
  java.util.Optional<PerfilFurgonista> lockById(
    /* identificador único UUID del registro */ @Param("id") UUID id
  );
}
