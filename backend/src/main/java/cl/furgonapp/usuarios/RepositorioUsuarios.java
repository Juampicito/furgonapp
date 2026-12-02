package cl.furgonapp.usuarios;

import jakarta.persistence.LockModeType;
import java.util.UUID;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

/**
 * CONSULTAS A LA BASE: USUARIOS. Spring Data implementa esta interfaz; findBy filtra, countBy cuenta y lockBy bloquea según su consulta.
 */
public interface RepositorioUsuarios extends JpaRepository<Usuario, UUID> {
  // Busca registros filtrando por correo. Spring Data implementa esta firma sin distinguir
  // mayúsculas del correo.
  java.util.Optional<Usuario> findByEmailIgnoreCase(/* correo electrónico */ String email);
  // Busca registros filtrando por rol. Spring Data implementa esta firma.
  java.util.List<Usuario> findByRole(/* rol de acceso */ Rol role);
}
