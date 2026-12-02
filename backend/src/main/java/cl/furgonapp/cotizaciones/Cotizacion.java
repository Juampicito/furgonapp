package cl.furgonapp.cotizaciones;

import cl.furgonapp.compartido.EntidadConFechas;
import jakarta.persistence.*;
import java.util.UUID;

/**
 * MODELO PERSISTENTE: Cotizacion. @Table indica la tabla real; los UUID enlazan este registro con otros módulos.
 */
// Esta clase representa un registro persistente gestionado por JPA.
@Entity
// Indica el nombre de la tabla existente; renombrar la clase Java no renombra esa tabla.
@Table(name = "quote")
public class Cotizacion extends EntidadConFechas {

  // Define cómo se guarda y restringe este campo en la columna SQL.
  @Column(nullable = false)
  /** UUID de la cuenta del apoderado. */
  public UUID guardianId;

  // Define cómo se guarda y restringe este campo en la columna SQL.
  @Column(nullable = false)
  /** UUID del perfil furgonista; no es el UUID de su cuenta. */
  public UUID driverId;

  // Define cómo se guarda y restringe este campo en la columna SQL.
  @Column(nullable = false)
  /** UUID del colegio asociado. */
  public UUID institutionId;

  // Define cómo se guarda y restringe este campo en la columna SQL.
  @Column(nullable = false)
  /** Dirección escrita. */
  public String address;

  // Define cómo se guarda y restringe este campo en la columna SQL.
  @Column(nullable = false)
  /** Comuna declarada; se usa como cobertura alternativa si no hay polígono. */
  public String commune;

  /** Latitud del domicilio conservada para revalidar la cobertura al aceptar. */
  public Double pickupLatitude;
  /** Longitud del domicilio conservada para revalidar la cobertura al aceptar. */
  public Double pickupLongitude;

  // Define cómo se guarda y restringe este campo en la columna SQL.
  @Column(nullable = false, precision = 12, scale = 0)
  /** Estimación mensual fijada por el servidor al crear la solicitud. */
  public java.math.BigDecimal suggestedPrice;

  // Define cómo se guarda y restringe este campo en la columna SQL.
  @Column(precision = 12, scale = 0)
  /** Mensualidad ofrecida por el furgonista; nula antes de la oferta. */
  public java.math.BigDecimal offeredPrice;

  // Guarda el nombre del estado del enum, en lugar de su posición numérica.
  @Enumerated(EnumType.STRING)
  // Define cómo se guarda y restringe este campo en la columna SQL.
  @Column(nullable = false)
  /** Estado del registro; sus opciones están en el enum declarado como tipo. */
  public EstadoCotizacion status = EstadoCotizacion.SOLICITADA;
}
