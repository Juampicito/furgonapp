package cl.furgonapp.autenticacion;

import cl.furgonapp.furgonistas.PerfilFurgonista;
import cl.furgonapp.compartido.*;
import cl.furgonapp.usuarios.*;
import jakarta.validation.constraints.*;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * REGISTRO Y CONTRASEÑAS. Aquí se crean cuentas, se normaliza el correo y se aplica BCrypt; el login HTTP está en ControladorAutenticacion.
 */
@Service
@Transactional
public class ServicioCuentas {

  private final Repositorios r;
  private final PasswordEncoder passwords;

  public ServicioCuentas(Repositorios r, PasswordEncoder passwords) {
    this.r = r;
    this.passwords = passwords;
  }

  public record DatosRegistro(
    @NotBlank @Email @Size(max = 254) String email,
    @NotBlank @Size(min = 12, max = 72) String password,
    @NotBlank @Size(max = 100) String firstName,
    @NotBlank @Size(max = 100) String lastName,
    @NotNull Rol role
  ) {}

  /** Crea una cuenta desde el registro público. Rechaza ADMIN; ese rol se crea por configuración privada. */
  public Usuario registrarCuentaPublica(DatosRegistro body) {
    if (body.role() == Rol.ADMIN) throw ErrorDeNegocio.forbidden();
    return crearCuenta(body);
  }

  /** Normaliza el correo, comprueba duplicados y guarda la contraseña con BCrypt. Si es furgonista, crea su perfil vacío. */
  public Usuario crearCuenta(DatosRegistro body) {
    if (
      body.password().getBytes(StandardCharsets.UTF_8).length > 72 ||
      body.password().length() < 12
    ) throw ErrorDeNegocio.bad(
      "La contraseña debe tener al menos 12 caracteres y no superar 72 bytes."
    );
    var email = body.email().strip().toLowerCase(Locale.ROOT);
    if (
      r.users().findByEmailIgnoreCase(email).isPresent()
    ) throw ErrorDeNegocio.conflict(
      "Ya existe una cuenta con ese correo. Inicia sesión."
    );
    var user = new Usuario();
    user.email = email;
    user.firstName = body.firstName().strip();
    user.lastName = body.lastName().strip();
    user.role = body.role();
    user.passwordHash = passwords.encode(body.password());
    r.users().saveAndFlush(user);
    if (user.role == Rol.FURGONISTA) {
      var driver = new PerfilFurgonista();
      driver.userId = user.id;
      r.drivers().save(driver);
    }
    // El colegio completa su institución después, cuando entrega sus datos reales en el panel.
    return user;
  }
}
