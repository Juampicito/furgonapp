package cl.furgonapp.cotizaciones;

import jakarta.persistence.LockModeType;
import java.util.UUID;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

/**
 * CONSULTAS A LA BASE: COTIZACIONES. Spring Data implementa esta interfaz; findBy filtra, countBy cuenta y lockBy bloquea según su consulta.
 */
public interface RepositorioCotizaciones extends JpaRepository<Cotizacion, UUID> {
  java.util.List<Cotizacion> findByGuardianId(UUID id);
  java.util.List<Cotizacion> findByDriverId(UUID id);

  @Lock(LockModeType.PESSIMISTIC_WRITE)
  @Query("select q from Cotizacion q where q.id=:id")
  java.util.Optional<Cotizacion> lockById(@Param("id") UUID id);
}
