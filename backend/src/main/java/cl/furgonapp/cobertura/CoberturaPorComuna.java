package cl.furgonapp.cobertura;

import cl.furgonapp.compartido.EntidadConFechas;
import jakarta.persistence.*;
import java.util.UUID;

/**
 * MODELO PERSISTENTE: CoberturaPorComuna. @Table indica la tabla real; los UUID enlazan este registro con otros módulos.
 */
@Entity
@Table(name = "coverage_area")
public class CoberturaPorComuna extends EntidadConFechas {

  @Column(nullable = false)
  /** UUID del perfil furgonista; no es el UUID de su cuenta. */
  public UUID driverId;

  @Column(nullable = false)
  /** Región declarada para la ubicación o cobertura. */
  public String region;

  @Column(nullable = false)
  /** Comuna declarada; se usa como cobertura alternativa si no hay polígono. */
  public String commune;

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
