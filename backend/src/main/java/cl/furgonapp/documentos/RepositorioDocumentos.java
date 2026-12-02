package cl.furgonapp.documentos;

import jakarta.persistence.LockModeType;
import java.util.UUID;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

/**
 * CONSULTAS A LA BASE: DOCUMENTOS. Spring Data implementa esta interfaz; findBy filtra, countBy cuenta y lockBy bloquea según su consulta.
 */
public interface RepositorioDocumentos
  extends JpaRepository<DocumentoFurgonista, UUID>
{
  @Query("select d.driverId from DocumentoFurgonista d where d.id=:id")
  java.util.Optional<UUID> findDriverIdById(@Param("id") UUID id);

  java.util.List<DocumentoFurgonista> findByDriverId(UUID id);
  java.util.Optional<DocumentoFurgonista> findByDriverIdAndType(
    UUID id,
    TipoDocumento type
  );
}
