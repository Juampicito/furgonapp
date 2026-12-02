package cl.furgonapp.cotizaciones;

import cl.furgonapp.compartido.EntidadConFechas;
import jakarta.persistence.*;
import java.util.UUID;

/**
 * MODELO PERSISTENTE: Cotizacion. @Table indica la tabla real; los UUID enlazan este registro con otros módulos.
 */
@Entity
@Table(name = "quote")
public class Cotizacion extends EntidadConFechas {

  @Column(nullable = false)
  /** UUID de la cuenta del apoderado. */
  public UUID guardianId;

  @Column(nullable = false)
  /** UUID del perfil furgonista; no es el UUID de su cuenta. */
  public UUID driverId;

  @Column(nullable = false)
  /** UUID del colegio asociado. */
  public UUID institutionId;

  @Column(nullable = false)
  /** Dirección escrita. */
  public String address;

  @Column(nullable = false)
  /** Comuna declarada; se usa como cobertura alternativa si no hay polígono. */
  public String commune;

  /** Latitud del domicilio conservada para revalidar la cobertura al aceptar. */
  public Double pickupLatitude;
  /** Longitud del domicilio conservada para revalidar la cobertura al aceptar. */
  public Double pickupLongitude;

  @Column(nullable = false, precision = 12, scale = 0)
  /** Estimación mensual fijada por el servidor al crear la solicitud. */
  public java.math.BigDecimal suggestedPrice;

  @Column(precision = 12, scale = 0)
  /** Mensualidad ofrecida por el furgonista; nula antes de la oferta. */
  public java.math.BigDecimal offeredPrice;

  @Enumerated(EnumType.STRING)
  @Column(nullable = false)
  /** Estado del registro; sus opciones están en el enum declarado como tipo. */
  public EstadoCotizacion status = EstadoCotizacion.SOLICITADA;
}
