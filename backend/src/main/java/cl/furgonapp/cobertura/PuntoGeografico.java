package cl.furgonapp.cobertura;

import jakarta.persistence.*;

/**
 * MODELO PERSISTENTE: PuntoGeografico. @Table indica la tabla real; los UUID enlazan este registro con otros módulos.
 */
@Embeddable
public class PuntoGeografico {
  @Column(nullable = false) public double latitude;
  @Column(nullable = false) public double longitude;
  public PuntoGeografico() {}
  public PuntoGeografico(double latitude, double longitude) { this.latitude = latitude; this.longitude = longitude; }
}
