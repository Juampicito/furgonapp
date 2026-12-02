package cl.furgonapp.apoderados;

import cl.furgonapp.compartido.EntidadConFechas;
import jakarta.persistence.*;
import java.util.UUID;

/**
 * MODELO PERSISTENTE: ColegioGuardado. @Table indica la tabla real; los UUID enlazan este registro con otros módulos.
 */
@Entity
@Table(name = "guardian_institution")
public class ColegioGuardado extends EntidadConFechas {

  @Column(nullable = false)
  /** UUID de la cuenta del apoderado. */
  public UUID guardianId;

  @Column(nullable = false)
  /** UUID del colegio asociado. */
  public UUID institutionId;
}
