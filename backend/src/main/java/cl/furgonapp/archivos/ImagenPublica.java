package cl.furgonapp.archivos;

import cl.furgonapp.compartido.EntidadConFechas;
import jakarta.persistence.*;
import java.util.UUID;

/**
 * MODELO PERSISTENTE: ImagenPublica. @Table indica la tabla real; los UUID enlazan este registro con otros módulos.
 */
@Entity
@Table(name = "media_asset")
public class ImagenPublica extends EntidadConFechas {

  @Column(nullable = false)
  /** UUID de la cuenta propietaria. */
  public UUID ownerId;

  @Column(nullable = false)
  /** Tipo MIME detectado a partir de los bytes. */
  public String contentType;

  @org.hibernate.annotations.JdbcTypeCode(org.hibernate.type.SqlTypes.VARBINARY)
  @Column(nullable = false, columnDefinition = "bytea")
  /** Bytes persistidos del archivo; su acceso depende del controlador correspondiente. */
  public byte[] content;
}
