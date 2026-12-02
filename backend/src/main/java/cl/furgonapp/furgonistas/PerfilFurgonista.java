package cl.furgonapp.furgonistas;

import cl.furgonapp.compartido.EntidadConFechas;
import jakarta.persistence.*;
import java.util.UUID;

/**
 * MODELO PERSISTENTE: PerfilFurgonista. @Table indica la tabla real; los UUID enlazan este registro con otros módulos.
 */
// Esta clase representa un registro persistente gestionado por JPA.
@Entity
// Indica el nombre de la tabla existente; renombrar la clase Java no renombra esa tabla.
@Table(name = "driver_profile")
public class PerfilFurgonista extends EntidadConFechas {

  // Define cómo se guarda y restringe este campo en la columna SQL.
  @Column(nullable = false, unique = true)
  /** UUID de la cuenta de usuario asociada. */
  public UUID userId;

  // Guarda el nombre del estado del enum, en lugar de su posición numérica.
  @Enumerated(EnumType.STRING)
  // Define cómo se guarda y restringe este campo en la columna SQL.
  @Column(nullable = false)
  /** Estado del registro; sus opciones están en el enum declarado como tipo. */
  public EstadoPerfil status = EstadoPerfil.INCOMPLETO;

  /** UUID de la imagen pública; los bytes están en ImagenPublica. */
  public UUID photoId;

  // Define cómo se guarda y restringe este campo en la columna SQL.
  @Column(length = 2000)
  /** Presentación escrita por el furgonista. */
  public String bio;

  /** Motivo informado por administración al revisar el perfil. */
  public String rejectionReason;

  // Persiste una colección de valores que pertenecen al perfil.
  @ElementCollection
  // Nombra la tabla que almacena los valores de la colección.
  @CollectionTable(name = "driver_territory_point", joinColumns = @JoinColumn(name = "driver_id"))
  // Conserva el orden de los vértices; cambiar ese orden cambiaría la forma del polígono.
  @OrderColumn(name = "point_order")
  /** Vértices de la zona de recogida dibujada en el mapa. */
  public java.util.List<cl.furgonapp.cobertura.PuntoGeografico> territory =
    new java.util.ArrayList<>();
}
