package cl.furgonapp;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * ARRANQUE DEL SERVIDOR. Spring Boot descubre componentes, configura la base y publica la API desde este paquete.
 */
@SpringBootApplication
public class FurgonApp {

  public static void main(String[] args) {
    SpringApplication.run(FurgonApp.class, args);
  }
}
