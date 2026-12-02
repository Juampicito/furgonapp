package cl.furgonapp.vehiculos;

import jakarta.persistence.LockModeType;
import java.util.UUID;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

/**
 * CONSULTAS A LA BASE: VEHICULOS. Spring Data implementa esta interfaz; findBy filtra, countBy cuenta y lockBy bloquea según su consulta.
 */
public interface RepositorioVehiculos extends JpaRepository<Vehiculo, UUID> {
  java.util.Optional<Vehiculo> findByDriverId(UUID driverId);

  @Lock(LockModeType.PESSIMISTIC_WRITE)
  @Query("select v from Vehiculo v where v.driverId=:id")
  java.util.Optional<Vehiculo> lockByDriverId(@Param("id") UUID id);
}
