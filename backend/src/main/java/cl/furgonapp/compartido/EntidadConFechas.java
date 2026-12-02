package cl.furgonapp.compartido;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

/**
 * CAMPOS COMUNES DE PERSISTENCIA. UUID, fecha de creación y fecha de última edición que heredan las entidades JPA.
 */
// Sus campos se heredan en las entidades; no crea una tabla propia.
@MappedSuperclass
public abstract class EntidadConFechas {

  // Identifica la clave primaria del registro.
  @Id
  /** Identificador UUID de este registro. */
  public UUID id = UUID.randomUUID();

  // Define cómo se guarda y restringe este campo en la columna SQL.
  @Column(nullable = false, updatable = false)
  /** Instante de creación del registro. */
  public Instant createdAt = Instant.now();

  // Define cómo se guarda y restringe este campo en la columna SQL.
  @Column(nullable = false)
  /** Instante de última actualización; JPA lo actualiza antes de guardar cambios. */
  public Instant updatedAt = Instant.now();

  // JPA llama a este método antes de actualizar el registro para renovar updatedAt.
  @PreUpdate
  void updateTimestamp() {
    // Actualiza la fecha de modificación usando el instante actual; se conserva la fecha original
    // de creación.
    updatedAt = Instant.now();
  }
}
