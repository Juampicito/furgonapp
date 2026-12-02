package cl.furgonapp.usuarios;

import jakarta.persistence.LockModeType;
import java.util.UUID;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

/**
 * CONSULTAS A LA BASE: USUARIOS. Spring Data implementa esta interfaz; findBy filtra, countBy cuenta y lockBy bloquea según su consulta.
 */
public interface RepositorioUsuarios extends JpaRepository<Usuario, UUID> {
  java.util.Optional<Usuario> findByEmailIgnoreCase(String email);
  java.util.List<Usuario> findByRole(Rol role);
}
