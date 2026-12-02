package cl.furgonapp.colegios;

import cl.furgonapp.compartido.EntidadConFechas;
import jakarta.persistence.*;
import java.util.UUID;

/**
 * MODELO PERSISTENTE: Colegio. @Table indica la tabla real; los UUID enlazan este registro con otros módulos.
 */
// Esta clase representa un registro persistente gestionado por JPA.
@Entity
// Indica el nombre de la tabla existente; renombrar la clase Java no renombra esa tabla.
@Table(name = "institution")
public class Colegio extends EntidadConFechas {

  // Define cómo se guarda y restringe este campo en la columna SQL.
  @Column(nullable = false, unique = true)
  /** UUID de la cuenta propietaria. */
  public UUID ownerId;

  // Define cómo se guarda y restringe este campo en la columna SQL.
  @Column(nullable = false)
  /** Nombre del colegio. */
  public String name;

  /** Rol Base de Datos del establecimiento. */
  public String rbd;
  /** Dirección escrita. */
  public String address;
  /** Región declarada para la ubicación o cobertura. */
  public String region;
  /** Comuna declarada; se usa como cobertura alternativa si no hay polígono. */
  public String commune;
  /** Identificador del lugar seleccionado en Google Places. */
  public String placeId;
  /** Latitud geográfica. */
  public Double latitude;
  /** Longitud geográfica. */
  public Double longitude;
  /** Teléfono de contacto. */
  public String phone;
  /** Correo de la cuenta o contacto del colegio. */
  public String email;

  // Define cómo se guarda y restringe este campo en la columna SQL.
  @Column(length = 2000)
  /** Descripción pública del colegio. */
  public String description;

  /** UUID del logo público. */
  public UUID logoId;

  // Define cómo se guarda y restringe este campo en la columna SQL.
  @Column(nullable = false)
  /** Color principal de la experiencia institucional. */
  public String primaryColor = "#178A45";

  // Define cómo se guarda y restringe este campo en la columna SQL.
  @Column(nullable = false)
  /** Color secundario institucional. */
  public String secondaryColor = "#FFFFFF";
}
