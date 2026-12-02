package cl.furgonapp.notificaciones;

import jakarta.persistence.LockModeType;
import java.util.UUID;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

/**
 * CONSULTAS A LA BASE: NOTIFICACIONES. Spring Data implementa esta interfaz; findBy filtra, countBy cuenta y lockBy bloquea según su consulta.
 */
public interface RepositorioNotificaciones extends JpaRepository<Notificacion, UUID> {
  // Busca registros filtrando por UUID de la cuenta. Spring Data implementa esta firma, del más
  // reciente al más antiguo.
  java.util.List<Notificacion> findByUserIdOrderByCreatedAtDesc(
    /* identificador único UUID del registro */ UUID id
  );
}
