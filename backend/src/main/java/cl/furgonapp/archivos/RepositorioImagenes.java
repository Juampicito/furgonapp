package cl.furgonapp.archivos;

import jakarta.persistence.LockModeType;
import java.util.UUID;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

/**
 * CONSULTAS A LA BASE: IMAGENES. Spring Data implementa esta interfaz; findBy filtra, countBy cuenta y lockBy bloquea según su consulta.
 */
public interface RepositorioImagenes extends JpaRepository<ImagenPublica, UUID> {}
