package cl.furgonapp.furgonistas;

import cl.furgonapp.compartido.EntidadConFechas;
import jakarta.persistence.*;
import java.util.UUID;

/**
 * MODELO PERSISTENTE: PerfilFurgonista. @Table indica la tabla real; los UUID enlazan este registro con otros módulos.
 */
@Entity
@Table(name = "driver_profile")
public class PerfilFurgonista extends EntidadConFechas {

  @Column(nullable = false, unique = true)
  /** UUID de la cuenta de usuario asociada. */
  public UUID userId;

  @Enumerated(EnumType.STRING)
  @Column(nullable = false)
  /** Estado del registro; sus opciones están en el enum declarado como tipo. */
  public EstadoPerfil status = EstadoPerfil.INCOMPLETO;

  /** UUID de la imagen pública; los bytes están en ImagenPublica. */
  public UUID photoId;

  @Column(length = 2000)
  /** Presentación escrita por el furgonista. */
  public String bio;

  /** Motivo informado por administración al revisar el perfil. */
  public String rejectionReason;

  @ElementCollection
  @CollectionTable(name = "driver_territory_point", joinColumns = @JoinColumn(name = "driver_id"))
  @OrderColumn(name = "point_order")
  /** Vértices de la zona de recogida dibujada en el mapa. */
  public java.util.List<cl.furgonapp.cobertura.PuntoGeografico> territory = new java.util.ArrayList<>();
}
