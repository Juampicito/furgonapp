package cl.furgonapp.documentos;

import jakarta.persistence.LockModeType;
import java.util.UUID;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

/**
 * CONSULTAS A LA BASE: DOCUMENTOS. Spring Data implementa esta interfaz; findBy filtra, countBy cuenta y lockBy bloquea según su consulta.
 */
public interface RepositorioDocumentos extends JpaRepository<DocumentoFurgonista, UUID> {
  // Escribe una consulta explícita en JPQL usando modelos Java; no es una ruta HTTP.
  @Query("select d.driverId from DocumentoFurgonista d where d.id=:id")
  java.util.Optional<UUID> findDriverIdById(
    /* identificador único UUID del registro */ @Param("id") UUID id
  );

  // Busca registros filtrando por UUID del perfil furgonista. Spring Data implementa esta firma.
  java.util.List<DocumentoFurgonista> findByDriverId(
    /* identificador único UUID del registro */ UUID id
  );
  // Busca registros filtrando por UUID del perfil furgonista y tipo documental. Spring Data
  // implementa esta firma.
  java.util.Optional<DocumentoFurgonista> findByDriverIdAndType(
    // identificador único UUID del registro
    UUID id,
    // tipo de requisito documental
    TipoDocumento type
  );
}
