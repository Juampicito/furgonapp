package cl.furgonapp.colegios;

import cl.furgonapp.compartido.EntidadConFechas;
import jakarta.persistence.*;
import java.util.UUID;

/**
 * MODELO PERSISTENTE: ColegioAtendido. @Table indica la tabla real; los UUID enlazan este registro con otros módulos.
 */
@Entity
@Table(name = "driver_institution")
public class ColegioAtendido extends EntidadConFechas {

  @Column(nullable = false)
  /** UUID del perfil furgonista; no es el UUID de su cuenta. */
  public UUID driverId;

  @Column(nullable = false)
  /** UUID del colegio asociado. */
  public UUID institutionId;
}
