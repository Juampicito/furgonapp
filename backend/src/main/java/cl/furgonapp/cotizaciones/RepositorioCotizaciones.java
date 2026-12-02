package cl.furgonapp.cotizaciones;

import jakarta.persistence.LockModeType;
import java.util.UUID;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

/**
 * CONSULTAS A LA BASE: COTIZACIONES. Spring Data implementa esta interfaz; findBy filtra, countBy cuenta y lockBy bloquea según su consulta.
 */
public interface RepositorioCotizaciones extends JpaRepository<Cotizacion, UUID> {
  // Busca registros filtrando por UUID del apoderado. Spring Data implementa esta firma.
  java.util.List<Cotizacion> findByGuardianId(/* identificador único UUID del registro */ UUID id);
  // Busca registros filtrando por UUID del perfil furgonista. Spring Data implementa esta firma.
  java.util.List<Cotizacion> findByDriverId(/* identificador único UUID del registro */ UUID id);

  // Busca y bloquea para escritura por UUID del registro. Spring Data implementa esta firma.
  @Lock(LockModeType.PESSIMISTIC_WRITE)
  // Escribe una consulta explícita en JPQL usando modelos Java; no es una ruta HTTP.
  @Query("select q from Cotizacion q where q.id=:id")
  java.util.Optional<Cotizacion> lockById(
    /* identificador único UUID del registro */ @Param("id") UUID id
  );
}
