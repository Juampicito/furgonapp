package cl.furgonapp.furgonistas;

import jakarta.persistence.LockModeType;
import java.util.UUID;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

/**
 * CONSULTAS A LA BASE: FURGONISTAS. Spring Data implementa esta interfaz; findBy filtra, countBy cuenta y lockBy bloquea según su consulta.
 */
public interface RepositorioFurgonistas
  extends JpaRepository<PerfilFurgonista, UUID>
{
  java.util.Optional<PerfilFurgonista> findByUserId(UUID userId);

  @Lock(LockModeType.PESSIMISTIC_WRITE)
  @Query("select d from PerfilFurgonista d where d.id=:id")
  java.util.Optional<PerfilFurgonista> lockById(@Param("id") UUID id);
}
