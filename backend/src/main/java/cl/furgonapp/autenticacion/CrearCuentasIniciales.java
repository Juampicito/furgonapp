package cl.furgonapp.autenticacion;

import cl.furgonapp.usuarios.*;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * CUENTAS DE UNA INSTALACIÓN VACÍA. Se ejecuta solo con app.bootstrap.enabled=true y no sobrescribe cuentas existentes.
 */
// Spring crea y administra una instancia de este componente.
@Component
// Activa este componente solo cuando la propiedad tiene el valor esperado.
@ConditionalOnProperty(name = "app.bootstrap.enabled", havingValue = "true")
public class CrearCuentasIniciales implements CommandLineRunner {

  // creación y registro de cuentas
  private final ServicioCuentas accounts;
  // Repositorio inyectado: sus métodos consultan y guardan el modelo de este módulo.
  private final RepositorioUsuarios users;
  // lectura de propiedades de la instalación
  private final Environment environment;

  // Constructor de CrearCuentasIniciales: Spring le entrega las dependencias que se conservan para
  // atender las operaciones de esta clase.
  public CrearCuentasIniciales(
    // creación y registro de cuentas
    ServicioCuentas accounts,
    // repositorio que Spring inyecta para consultar el modelo asociado
    RepositorioUsuarios users,
    // lectura de propiedades de la instalación
    Environment environment
  ) {
    // Guarda en accounts el argumento recibido por el constructor; los métodos de esta clase podrán
    // reutilizarlo sin crear otra instancia.
    this.accounts = accounts;
    // Guarda en users el argumento recibido por el constructor; los métodos de esta clase podrán
    // reutilizarlo sin crear otra instancia.
    this.users = users;
    // Guarda en environment el argumento recibido por el constructor; los métodos de esta clase
    // podrán reutilizarlo sin crear otra instancia.
    this.environment = environment;
  }

  // Se ejecuta al arrancar si el bootstrap está habilitado; solo crea cuentas cuando la base está
  // vacía.
  @Override
  // Ejecuta el método dentro de una transacción; los errores no comprobados revierten los cambios
  // pendientes.
  @Transactional
  public void run(/* argumentos que entrega Java al iniciar la aplicación */ String... args) {
    // Crear cuentas solo si la instalación está vacía; conservar siempre las cuentas existentes.
    // Si la instalación ya tiene cuentas, termina sin recrearlas ni cambiar sus contraseñas.
    if (users.count() != 0) return;
    // Recorre los cuatro roles y prepara una cuenta inicial de cada uno.
    for (Rol role : Rol.values()) {
      String name = role.name().toLowerCase(java.util.Locale.ROOT);
      // Lee una propiedad obligatoria de la instalación; si falta, el arranque se detiene en lugar
      // de inventar una contraseña.
      String password = environment.getRequiredProperty("app.bootstrap." + name + "-password");
      accounts.crearCuenta(
        new ServicioCuentas.DatosRegistro(
          name + "@furgonapp.local",
          password,
          name.substring(0, 1).toUpperCase() + name.substring(1),
          "Inicial",
          role
        )
      );
    }
  }
}
