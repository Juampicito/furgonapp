package cl.furgonapp.cobertura;

import cl.furgonapp.compartido.EntidadConFechas;
import jakarta.persistence.*;
import java.util.UUID;

/**
 * MODELO PERSISTENTE: CoberturaPorComuna. @Table indica la tabla real; los UUID enlazan este registro con otros módulos.
 */
// Esta clase representa un registro persistente gestionado por JPA.
@Entity
// Indica el nombre de la tabla existente; renombrar la clase Java no renombra esa tabla.
@Table(name = "coverage_area")
public class CoberturaPorComuna extends EntidadConFechas {

  // Define cómo se guarda y restringe este campo en la columna SQL.
  @Column(nullable = false)
  /** UUID del perfil furgonista; no es el UUID de su cuenta. */
  public UUID driverId;

  // Define cómo se guarda y restringe este campo en la columna SQL.
  @Column(nullable = false)
  /** Región declarada para la ubicación o cobertura. */
  public String region;

  // Define cómo se guarda y restringe este campo en la columna SQL.
  @Column(nullable = false)
  /** Comuna declarada; se usa como cobertura alternativa si no hay polígono. */
  public String commune;

  // Define cómo se guarda y restringe este campo en la columna SQL.
  @Column(length = 10000)
  /** Campo reservado de geometría; la zona operativa actual está en PerfilFurgonista.territory. */
  public String geometryGeoJson;

  /** Latitud geográfica. */
  public Double latitude;
  /** Longitud geográfica. */
  public Double longitude;
  /** Campo reservado para cobertura por radio. */
  public Double radiusMeters;
}
