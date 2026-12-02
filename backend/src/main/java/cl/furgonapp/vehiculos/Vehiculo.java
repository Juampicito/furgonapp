package cl.furgonapp.vehiculos;

import cl.furgonapp.compartido.EntidadConFechas;
import jakarta.persistence.*;
import java.util.UUID;

/**
 * MODELO PERSISTENTE: Vehiculo. @Table indica la tabla real; los UUID enlazan este registro con otros módulos.
 */
@Entity
@Table(name = "vehicle")
public class Vehiculo extends EntidadConFechas {

  @Column(nullable = false, unique = true)
  /** UUID del perfil furgonista; no es el UUID de su cuenta. */
  public UUID driverId;

  @Column(nullable = false, unique = true)
  /** Patente del vehículo, guardada en mayúsculas. */
  public String plate;

  @Column(nullable = false)
  /** Marca del vehículo. */
  public String brand;

  @Column(nullable = false)
  /** Modelo del vehículo. */
  public String model;

  @Column(nullable = false)
  /** Año de fabricación. */
  public int manufactureYear;

  @Column(nullable = false)
  /** Color del vehículo. */
  public String color;

  @Column(nullable = false)
  /** Total de asientos; los disponibles se calculan restando contratos activos. */
  public int capacity;

  /** UUID de la imagen pública; los bytes están en ImagenPublica. */
  public UUID photoId;
}
