package cl.furgonapp.notificaciones;

import cl.furgonapp.compartido.EntidadConFechas;
import jakarta.persistence.*;
import java.util.UUID;

/**
 * MODELO PERSISTENTE: Notificacion. @Table indica la tabla real; los UUID enlazan este registro con otros módulos.
 */
@Entity
@Table(name = "notification")
public class Notificacion extends EntidadConFechas {

  @Column(nullable = false)
  /** UUID de la cuenta de usuario asociada. */
  public UUID userId;

  @Column(nullable = false)
  /** Título del aviso interno. */
  public String title;

  @Column(nullable = false, length = 2000)
  /** Texto del aviso interno. */
  public String message;

  /** UUID de la cotización que originó el contrato o aviso. */
  public UUID quoteId;

  @Column(nullable = false)
  /** Indica si el destinatario ya marcó el aviso como leído. */
  public boolean read = false;
}
