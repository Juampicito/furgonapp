package cl.furgonapp;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * ARRANQUE DEL SERVIDOR. Spring Boot descubre componentes, configura la base y publica la API desde este paquete.
 */
// Habilita la configuración automática y el descubrimiento de componentes desde el paquete
// principal de la aplicación.
@SpringBootApplication
public class FurgonApp {

  // Punto de entrada: entrega a Spring Boot la clase principal y los argumentos de ejecución.
  public static void main(
    /* argumentos que entrega Java al iniciar la aplicación */ String[] args
  ) {
    // Arranca Spring Boot: crea los componentes, configura la base de datos y prepara el servidor
    // HTTP.
    SpringApplication.run(FurgonApp.class, args);
  }
}
