package cl.furgonapp.vehiculos;

import jakarta.persistence.LockModeType;
import java.util.UUID;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

/**
 * CONSULTAS A LA BASE: VEHICULOS. Spring Data implementa esta interfaz; findBy filtra, countBy cuenta y lockBy bloquea según su consulta.
 */
public interface RepositorioVehiculos extends JpaRepository<Vehiculo, UUID> {
  // Busca registros filtrando por UUID del perfil furgonista. Spring Data implementa esta firma.
  java.util.Optional<Vehiculo> findByDriverId(
    /* UUID del perfil furgonista, distinto del UUID de su cuenta */ UUID driverId
  );

  // Busca y bloquea para escritura por UUID del perfil furgonista. Spring Data implementa esta
  // firma.
  @Lock(LockModeType.PESSIMISTIC_WRITE)
  // Escribe una consulta explícita en JPQL usando modelos Java; no es una ruta HTTP.
  @Query("select v from Vehiculo v where v.driverId=:id")
  java.util.Optional<Vehiculo> lockByDriverId(
    /* identificador único UUID del registro */ @Param("id") UUID id
  );
}
