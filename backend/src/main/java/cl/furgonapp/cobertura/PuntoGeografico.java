package cl.furgonapp.cobertura;

import jakarta.persistence.*;

/**
 * MODELO PERSISTENTE: PuntoGeografico. @Table indica la tabla real; los UUID enlazan este registro con otros módulos.
 */
// Permite incorporar estas coordenadas como parte de otro modelo persistido.
@Embeddable
public class PuntoGeografico {

  // Define cómo se guarda y restringe este campo en la columna SQL.
  @Column(nullable = false)
  public double latitude;

  // Define cómo se guarda y restringe este campo en la columna SQL.
  @Column(nullable = false)
  public double longitude;

  // Constructor vacío requerido por JPA para reconstruir las coordenadas al leerlas desde la base
  // de datos.
  public PuntoGeografico() {}

  // Crea un vértice a partir de latitud y longitud; las reglas de rango y geometría se comprueban
  // al validar el territorio.
  public PuntoGeografico(
    /* latitud, entre -90 y 90 */ double latitude,
    /* longitud, entre -180 y 180 */ double longitude
  ) {
    /* Guarda en latitude el argumento recibido por el constructor; los métodos de esta clase podrán reutilizarlo sin crear otra instancia. */ this.latitude =
      latitude;
    /* Guarda en longitude el argumento recibido por el constructor; los métodos de esta clase podrán reutilizarlo sin crear otra instancia. */ this.longitude =
      longitude;
  }
}
