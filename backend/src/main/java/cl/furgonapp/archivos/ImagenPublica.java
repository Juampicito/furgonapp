package cl.furgonapp.archivos;

import cl.furgonapp.compartido.EntidadConFechas;
import jakarta.persistence.*;
import java.util.UUID;

/**
 * MODELO PERSISTENTE: ImagenPublica. @Table indica la tabla real; los UUID enlazan este registro con otros módulos.
 */
// Esta clase representa un registro persistente gestionado por JPA.
@Entity
// Indica el nombre de la tabla existente; renombrar la clase Java no renombra esa tabla.
@Table(name = "media_asset")
public class ImagenPublica extends EntidadConFechas {

  // Define cómo se guarda y restringe este campo en la columna SQL.
  @Column(nullable = false)
  /** UUID de la cuenta propietaria. */
  public UUID ownerId;

  // Define cómo se guarda y restringe este campo en la columna SQL.
  @Column(nullable = false)
  /** Tipo MIME detectado a partir de los bytes. */
  public String contentType;

  // Define explícitamente el tipo JDBC con el que Hibernate debe almacenar este campo.
  @org.hibernate.annotations.JdbcTypeCode(org.hibernate.type.SqlTypes.VARBINARY)
  // Define cómo se guarda y restringe este campo en la columna SQL.
  @Column(nullable = false, columnDefinition = "bytea")
  /** Bytes persistidos del archivo; su acceso depende del controlador correspondiente. */
  public byte[] content;
}
