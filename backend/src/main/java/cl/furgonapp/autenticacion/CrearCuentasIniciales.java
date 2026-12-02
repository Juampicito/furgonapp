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
@Component
@ConditionalOnProperty(name = "app.bootstrap.enabled", havingValue = "true")
public class CrearCuentasIniciales implements CommandLineRunner {

  private final ServicioCuentas accounts;
  private final RepositorioUsuarios users;
  private final Environment environment;

  public CrearCuentasIniciales(
    ServicioCuentas accounts,
    RepositorioUsuarios users,
    Environment environment
  ) {
    this.accounts = accounts;
    this.users = users;
    this.environment = environment;
  }

  @Override
  @Transactional
  public void run(String... args) {
    // Crear cuentas solo si la instalación está vacía; conservar siempre las cuentas existentes.
    if (users.count() != 0) return;
    for (Rol role : Rol.values()) {
      String name = role.name().toLowerCase(java.util.Locale.ROOT);
      String password = environment.getRequiredProperty(
        "app.bootstrap." + name + "-password"
      );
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
