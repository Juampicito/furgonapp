package cl.furgonapp.documentos;

import cl.furgonapp.compartido.EntidadConFechas;
import jakarta.persistence.*;
import java.util.UUID;

/**
 * MODELO PERSISTENTE: DocumentoFurgonista. @Table indica la tabla real; los UUID enlazan este registro con otros módulos.
 */
// Esta clase representa un registro persistente gestionado por JPA.
@Entity
// Indica el nombre de la tabla existente; renombrar la clase Java no renombra esa tabla.
@Table(name = "driver_document")
public class DocumentoFurgonista extends EntidadConFechas {

  // Define cómo se guarda y restringe este campo en la columna SQL.
  @Column(nullable = false)
  /** UUID del perfil furgonista; no es el UUID de su cuenta. */
  public UUID driverId;

  // Guarda el nombre del estado del enum, en lugar de su posición numérica.
  @Enumerated(EnumType.STRING)
  // Define cómo se guarda y restringe este campo en la columna SQL.
  @Column(nullable = false)
  /** Tipo documental que identifica qué requisito se está entregando. */
  public TipoDocumento type;

  // Guarda el nombre del estado del enum, en lugar de su posición numérica.
  @Enumerated(EnumType.STRING)
  // Define cómo se guarda y restringe este campo en la columna SQL.
  @Column(nullable = false)
  /** Estado del registro; sus opciones están en el enum declarado como tipo. */
  public EstadoDocumento status = EstadoDocumento.PENDIENTE;

  // Define cómo se guarda y restringe este campo en la columna SQL.
  @Column(nullable = false)
  /** Nombre seguro de descarga del archivo. */
  public String filename;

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

  /** Observación administrativa sobre el documento. */
  public String reviewNote;
}
