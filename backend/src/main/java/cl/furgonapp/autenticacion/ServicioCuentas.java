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
// Spring registra esta clase como servicio e inyecta sus dependencias.
@Service
// Ejecuta el método dentro de una transacción; los errores no comprobados revierten los cambios
// pendientes.
@Transactional
public class ServicioCuentas {

  // acceso a las consultas de todos los módulos de la base de datos
  private final Repositorios r;
  // codificador BCrypt para guardar y comprobar contraseñas
  private final PasswordEncoder passwords;

  // Constructor de ServicioCuentas: Spring le entrega las dependencias que se conservan para
  // atender las operaciones de esta clase.
  public ServicioCuentas(
    /* acceso a las consultas de todos los módulos de la base de datos */ Repositorios r,
    /* codificador BCrypt para guardar y comprobar contraseñas */ PasswordEncoder passwords
  ) {
    // Guarda en r el argumento recibido por el constructor; los métodos de esta clase podrán
    // reutilizarlo sin crear otra instancia.
    this.r = r;
    // Guarda en passwords el argumento recibido por el constructor; los métodos de esta clase
    // podrán reutilizarlo sin crear otra instancia.
    this.passwords = passwords;
  }

  public record DatosRegistro(
    // email: correo electrónico. No admite texto vacío ni solo espacios. Valida el formato del
    // correo; no comprueba que la casilla exista. Límite de tamaño: max = 254 caracteres.
    @NotBlank @Email @Size(max = 254) String email,
    // password: contraseña recibida; aún no es un hash. No admite texto vacío ni solo espacios.
    // Límite de tamaño: min = 12, max = 72 caracteres.
    @NotBlank @Size(min = 12, max = 72) String password,
    // firstName: nombres del usuario. No admite texto vacío ni solo espacios. Límite de tamaño: max
    // = 100 caracteres.
    @NotBlank @Size(max = 100) String firstName,
    // lastName: apellidos del usuario. No admite texto vacío ni solo espacios. Límite de tamaño:
    // max = 100 caracteres.
    @NotBlank @Size(max = 100) String lastName,
    // role: rol de acceso. Es obligatorio: no admite null.
    @NotNull Rol role
  ) {}

  /** Crea una cuenta desde el registro público. Rechaza ADMIN; ese rol se crea por configuración privada. */
  public Usuario registrarCuentaPublica(
    /* cuerpo de la solicitud con los campos del formulario */ DatosRegistro body
  ) {
    // Comprueba la combinación de rol y propiedad para impedir que otra cuenta opere sobre este
    // recurso.
    if (body.role() == Rol.ADMIN) throw ErrorDeNegocio.forbidden();
    return crearCuenta(body);
  }

  /** Normaliza el correo, comprueba duplicados y guarda la contraseña con BCrypt. Si es furgonista, crea su perfil vacío. */
  public Usuario crearCuenta(
    /* cuerpo de la solicitud con los campos del formulario */ DatosRegistro body
  ) {
    // Detiene esta operación si se cumple la condición: La contraseña debe tener al menos 12
    // caracteres y no superar 72 bytes.
    if (
      // BCrypt admite como máximo 72 bytes: una letra acentuada puede ocupar más de un byte, por
      // eso no basta con contar caracteres.
      body.password().getBytes(StandardCharsets.UTF_8).length > 72 ||
      body.password().length() < 12
    ) throw ErrorDeNegocio.bad(
      "La contraseña debe tener al menos 12 caracteres y no superar 72 bytes."
    );
    // Quita espacios de los extremos y convierte el correo a minúsculas con una configuración
    // regional estable.
    var email = body.email().strip().toLowerCase(Locale.ROOT);
    // Detiene esta operación si se cumple la condición: Ya existe una cuenta con ese correo. Inicia
    // sesión.
    if (r.users().findByEmailIgnoreCase(email).isPresent()) throw ErrorDeNegocio.conflict(
      "Ya existe una cuenta con ese correo. Inicia sesión."
    );
    // Construye Usuario en memoria. Todavía no se ha insertado en la base: eso ocurre al llamar
    // save o saveAndFlush.
    var user = new Usuario();
    // Asigna correo electrónico al objeto user; la línea de la derecha indica de qué registro se
    // obtiene.
    user.email = email;
    // Asigna nombres del usuario al objeto user; el valor se obtiene de los datos o servicios
    // indicados.
    user.firstName = body.firstName().strip();
    // Asigna apellidos del usuario al objeto user; el valor se obtiene de los datos o servicios
    // indicados.
    user.lastName = body.lastName().strip();
    // Asigna rol de acceso al objeto user; el valor se obtiene de los datos o servicios indicados.
    user.role = body.role();
    // BCrypt genera el hash con una sal propia. En el login, matches comprueba una contraseña
    // contra este hash sin descifrarlo.
    user.passwordHash = passwords.encode(body.password());
    // Guarda y envía los cambios a SQL ahora para detectar restricciones antes de continuar; el
    // commit sigue dependiendo de la transacción.
    r.users().saveAndFlush(user);
    if (user.role == Rol.FURGONISTA) {
      // Construye PerfilFurgonista en memoria. Todavía no se ha insertado en la base: eso ocurre al
      // llamar save o saveAndFlush.
      var driver = new PerfilFurgonista();
      // Asigna UUID de la cuenta de usuario al objeto driver; la línea de la derecha indica de qué
      // registro se obtiene.
      driver.userId = user.id;
      // Entrega el modelo al repositorio para persistirlo. Los cambios se confirman al finalizar
      // correctamente la transacción.
      r.drivers().save(driver);
    }
    // El colegio completa su institución después, cuando entrega sus datos reales en el panel.
    return user;
  }
}
