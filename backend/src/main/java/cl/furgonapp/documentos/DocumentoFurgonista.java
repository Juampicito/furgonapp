package cl.furgonapp.documentos;

import cl.furgonapp.compartido.EntidadConFechas;
import jakarta.persistence.*;
import java.util.UUID;

/**
 * MODELO PERSISTENTE: DocumentoFurgonista. @Table indica la tabla real; los UUID enlazan este registro con otros módulos.
 */
@Entity
@Table(name = "driver_document")
public class DocumentoFurgonista extends EntidadConFechas {

  @Column(nullable = false)
  /** UUID del perfil furgonista; no es el UUID de su cuenta. */
  public UUID driverId;

  @Enumerated(EnumType.STRING)
  @Column(nullable = false)
  /** Tipo documental que identifica qué requisito se está entregando. */
  public TipoDocumento type;

  @Enumerated(EnumType.STRING)
  @Column(nullable = false)
  /** Estado del registro; sus opciones están en el enum declarado como tipo. */
  public EstadoDocumento status = EstadoDocumento.PENDIENTE;

  @Column(nullable = false)
  /** Nombre seguro de descarga del archivo. */
  public String filename;

  @Column(nullable = false)
  /** Tipo MIME detectado a partir de los bytes. */
  public String contentType;

  @org.hibernate.annotations.JdbcTypeCode(org.hibernate.type.SqlTypes.VARBINARY)
  @Column(nullable = false, columnDefinition = "bytea")
  /** Bytes persistidos del archivo; su acceso depende del controlador correspondiente. */
  public byte[] content;

  /** Observación administrativa sobre el documento. */
  public String reviewNote;
}
