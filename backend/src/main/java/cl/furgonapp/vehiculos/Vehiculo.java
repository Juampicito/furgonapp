package cl.furgonapp.vehiculos;

import cl.furgonapp.compartido.EntidadConFechas;
import jakarta.persistence.*;
import java.util.UUID;

/**
 * MODELO PERSISTENTE: Vehiculo. @Table indica la tabla real; los UUID enlazan este registro con otros módulos.
 */
// Esta clase representa un registro persistente gestionado por JPA.
@Entity
// Indica el nombre de la tabla existente; renombrar la clase Java no renombra esa tabla.
@Table(name = "vehicle")
public class Vehiculo extends EntidadConFechas {

  // Define cómo se guarda y restringe este campo en la columna SQL.
  @Column(nullable = false, unique = true)
  /** UUID del perfil furgonista; no es el UUID de su cuenta. */
  public UUID driverId;

  // Define cómo se guarda y restringe este campo en la columna SQL.
  @Column(nullable = false, unique = true)
  /** Patente del vehículo, guardada en mayúsculas. */
  public String plate;

  // Define cómo se guarda y restringe este campo en la columna SQL.
  @Column(nullable = false)
  /** Marca del vehículo. */
  public String brand;

  // Define cómo se guarda y restringe este campo en la columna SQL.
  @Column(nullable = false)
  /** Modelo del vehículo. */
  public String model;

  // Define cómo se guarda y restringe este campo en la columna SQL.
  @Column(nullable = false)
  /** Año de fabricación. */
  public int manufactureYear;

  // Define cómo se guarda y restringe este campo en la columna SQL.
  @Column(nullable = false)
  /** Color del vehículo. */
  public String color;

  // Define cómo se guarda y restringe este campo en la columna SQL.
  @Column(nullable = false)
  /** Total de asientos; los disponibles se calculan restando contratos activos. */
  public int capacity;

  /** UUID de la imagen pública; los bytes están en ImagenPublica. */
  public UUID photoId;
}
