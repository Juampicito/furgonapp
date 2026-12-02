package cl.furgonapp.contratos;

import cl.furgonapp.compartido.EntidadConFechas;
import jakarta.persistence.*;
import java.util.UUID;

/**
 * MODELO PERSISTENTE: Contrato. @Table indica la tabla real; los UUID enlazan este registro con otros módulos.
 */
@Entity
@Table(name = "transport_contract")
public class Contrato extends EntidadConFechas {

  @Column(nullable = false, unique = true)
  /** UUID de la cotización que originó el contrato o aviso. */
  public UUID quoteId;

  @Column(nullable = false)
  /** UUID de la cuenta del apoderado. */
  public UUID guardianId;

  @Column(nullable = false)
  /** UUID del perfil furgonista; no es el UUID de su cuenta. */
  public UUID driverId;

  @Column(nullable = false)
  /** UUID del vehículo cuyo cupo ocupa el contrato. */
  public UUID vehicleId;

  @Column(nullable = false)
  /** UUID del colegio asociado. */
  public UUID institutionId;

  /** Campo reservado para una ampliación futura; puede ser nulo. */
  public UUID studentId;

  @Column(nullable = false, precision = 12, scale = 0)
  /** Mensualidad acordada en el contrato; no ejecuta un cobro. */
  public java.math.BigDecimal monthlyPrice;

  @Enumerated(EnumType.STRING)
  @Column(nullable = false)
  /** Estado del registro; sus opciones están en el enum declarado como tipo. */
  public EstadoContrato status = EstadoContrato.ACTIVO;
}
