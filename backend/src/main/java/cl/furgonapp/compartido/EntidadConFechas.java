package cl.furgonapp.compartido;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

/**
 * CAMPOS COMUNES DE PERSISTENCIA. UUID, fecha de creación y fecha de última edición que heredan las entidades JPA.
 */
@MappedSuperclass
public abstract class EntidadConFechas {

  @Id
  /** Identificador UUID de este registro. */
  public UUID id = UUID.randomUUID();

  @Column(nullable = false, updatable = false)
  /** Instante de creación del registro. */
  public Instant createdAt = Instant.now();

  @Column(nullable = false)
  /** Instante de última actualización; JPA lo actualiza antes de guardar cambios. */
  public Instant updatedAt = Instant.now();

  @PreUpdate
  void updateTimestamp() {
    updatedAt = Instant.now();
  }
}
