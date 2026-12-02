package cl.furgonapp.autenticacion;

import cl.furgonapp.compartido.*;
import cl.furgonapp.usuarios.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.Instant;
import java.util.Map;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.web.bind.annotation.*;

/**
 * INICIAR SESIÓN Y REGISTRARSE. Recibe /api/auth/login y /api/auth/register. Seguridad de tokens: ConfiguracionSeguridad.
 */
// Los métodos Mapping de esta clase responden peticiones HTTP; Spring transforma sus resultados en
// respuestas.
@RestController
// Asocia el prefijo común de las peticiones con "/api/auth"; la interfaz llama a esa URL.
@RequestMapping("/api/auth")
public class ControladorAutenticacion {

  // Repositorio inyectado: sus métodos consultan y guardan el modelo de este módulo.
  private final RepositorioUsuarios users;
  // componente que firma los JWT
  private final JwtEncoder encoder;
  // codificador BCrypt para guardar y comprobar contraseñas
  private final PasswordEncoder passwords;
  // creación y registro de cuentas
  private final ServicioCuentas accounts;
  // contador temporal de intentos por IP
  private final LimiteIntentosDeAcceso attempts;
  private final String dummyHash;

  // Constructor de ControladorAutenticacion: Spring le entrega las dependencias que se conservan
  // para atender las operaciones de esta clase.
  public ControladorAutenticacion(
    // repositorio que Spring inyecta para consultar el modelo asociado
    RepositorioUsuarios u,
    // componente que firma los JWT
    JwtEncoder e,
    // codificador BCrypt para guardar y comprobar contraseñas
    PasswordEncoder p,
    // creación y registro de cuentas
    ServicioCuentas accounts,
    // contador temporal de intentos por IP
    LimiteIntentosDeAcceso attempts
  ) {
    // Guarda en users el argumento recibido por el constructor; los métodos de esta clase podrán
    // reutilizarlo sin crear otra instancia.
    users = u;
    // Guarda en encoder el argumento recibido por el constructor; los métodos de esta clase podrán
    // reutilizarlo sin crear otra instancia.
    encoder = e;
    // Guarda en passwords el argumento recibido por el constructor; los métodos de esta clase
    // podrán reutilizarlo sin crear otra instancia.
    passwords = p;
    // Guarda en accounts el argumento recibido por el constructor; los métodos de esta clase podrán
    // reutilizarlo sin crear otra instancia.
    this.accounts = accounts;
    // Guarda en attempts el argumento recibido por el constructor; los métodos de esta clase podrán
    // reutilizarlo sin crear otra instancia.
    this.attempts = attempts;
    // Comparar también contra un hash cuando el correo no existe evita una salida
    // mucho más rápida que delate qué correos están registrados.
    // Genera un hash BCrypt de comparación para los correos inexistentes; así el login también
    // realiza el trabajo costoso de verificar una contraseña.
    dummyHash = passwords.encode(java.util.UUID.randomUUID().toString());
  }

  public record DatosInicioSesion(
    // email: correo electrónico. No admite texto vacío ni solo espacios. Valida el formato del
    // correo; no comprueba que la casilla exista. Límite de tamaño: max = 254 caracteres.
    @Email @NotBlank @Size(max = 254) String email,
    // password: contraseña recibida; aún no es un hash. No admite texto vacío ni solo espacios.
    // Límite de tamaño: max = 72 caracteres.
    @NotBlank @Size(max = 72) String password
  ) {}

  // Asocia GET para consultar con "/config"; la interfaz llama a esa URL.
  @GetMapping("/config")
  /** Informa a la interfaz que el registro está habilitado y que no existe acceso demo sin contraseña. */
  public Map<String, Boolean> configuracionDeAcceso() {
    // Devuelve dos banderas JSON: demo=false impide acceso rápido y registration=true informa que
    // se puede crear una cuenta.
    return Map.of("demo", false, "registration", true);
  }

  // Asocia POST para crear o ejecutar una acción con "/login"; la interfaz llama a esa URL.
  @PostMapping("/login")
  /** Recibe correo y contraseña, aplica el límite por IP y verifica BCrypt y cuenta activa antes de emitir el JWT. */
  public Map<String, Object> iniciarSesion(
    // cuerpo de la solicitud con los campos del formulario. @RequestBody lo obtiene del JSON
    // enviado por la interfaz.. @Valid comprueba las restricciones del DTO antes de ejecutar este
    // método.
    @Valid @RequestBody DatosInicioSesion body,
    // petición HTTP; se usa su dirección remota para contar intentos
    jakarta.servlet.http.HttpServletRequest request
  ) {
    // Forma la clave del contador con el tipo de operación y la IP real de la petición; login y
    // registro tienen límites separados.
    String bucket = "login:" + request.getRemoteAddr();
    // Revisa la ventana de quince minutos y rechaza con 429 si esta IP ya alcanzó el máximo
    // permitido.
    attempts.comprobarLimite(bucket, 30);
    // Busca el registro y usa null si no existe; la condición siguiente decide cómo resolver ese
    // caso.
    var u = users.findByEmailIgnoreCase(body.email().strip()).orElse(null);
    // Rechaza el acceso si BCrypt no coincide, la cuenta no existe o está desactivada. || significa
    // que cualquiera de esos fallos basta; el mensaje no revela cuál fue.
    if (
      !passwords.matches(body.password(), u == null ? dummyHash : u.passwordHash) ||
      u == null ||
      !u.active
    ) {
      // Anota el intento en el contador de esta IP; un login lo hace al fallar y el registro cuenta
      // cada solicitud.
      attempts.registrarIntento(bucket);
      throw new ErrorDeNegocio(
        org.springframework.http.HttpStatus.UNAUTHORIZED,
        "Correo o contraseña incorrectos, o cuenta desactivada."
      );
    }
    // Entrega este resultado a Spring MVC para construir la respuesta HTTP con los datos o el
    // identificador de la operación.
    return emitirToken(u);
  }

  // Asocia POST para crear o ejecutar una acción con "/register"; la interfaz llama a esa URL.
  @PostMapping("/register")
  // Fija el estado HTTP que devuelve la operación cuando termina correctamente.
  @ResponseStatus(org.springframework.http.HttpStatus.CREATED)
  /** Valida la solicitud de registro, cuenta el intento por IP y devuelve la sesión de la cuenta recién creada. */
  public Map<String, Object> registrarCuenta(
    // cuerpo de la solicitud con los campos del formulario. @RequestBody lo obtiene del JSON
    // enviado por la interfaz.. @Valid comprueba las restricciones del DTO antes de ejecutar este
    // método.
    @Valid @RequestBody ServicioCuentas.DatosRegistro body,
    // petición HTTP; se usa su dirección remota para contar intentos
    jakarta.servlet.http.HttpServletRequest request
  ) {
    // Forma la clave del contador con el tipo de operación y la IP real de la petición; login y
    // registro tienen límites separados.
    String bucket = "register:" + request.getRemoteAddr();
    // Revisa la ventana de quince minutos y rechaza con 429 si esta IP ya alcanzó el máximo
    // permitido.
    attempts.comprobarLimite(bucket, 15);
    // Anota el intento en el contador de esta IP; un login lo hace al fallar y el registro cuenta
    // cada solicitud.
    attempts.registrarIntento(bucket);
    // Entrega este resultado a Spring MVC para construir la respuesta HTTP con los datos o el
    // identificador de la operación.
    return emitirToken(accounts.registrarCuentaPublica(body));
  }

  /** Firma un JWT HS256 con el UUID y rol del usuario; vence en ocho horas. Devuelve datos públicos, nunca el hash de contraseña. */
  private Map<String, Object> emitirToken(
    /* cuenta de usuario sobre la que se está operando */ Usuario u
  ) {
    // Impide continuar con un perfil sin aprobar o una cuenta que ya no está habilitada.
    if (!u.active) throw ErrorDeNegocio.forbidden();
    // Captura la hora actual para calcular la emisión y el vencimiento del token.
    var now = Instant.now();
    // Construye el contenido del JWT: emisor, UUID del usuario, fechas de emisión/vencimiento y
    // rol.
    var claims = JwtClaimsSet.builder()
      // Identifica al emisor del token; el verificador exigirá este mismo valor.
      .issuer("furgonapp")
      // Usa el UUID de la cuenta como identidad del token, sin depender de un correo que pueda
      // cambiar.
      .subject(u.id.toString())
      // Registra cuándo se creó el token.
      .issuedAt(now)
      // Fija el vencimiento a ocho horas desde la emisión; el backend rechaza tokens caducados.
      .expiresAt(now.plusSeconds(28800)) // 28.800 segundos = 8 horas de vigencia.
      // Agrega el rol que Spring convertirá después a autoridades para autorizar operaciones.
      .claim("role", u.role.name())
      .build();
    // Entrega este resultado a Spring MVC para construir la respuesta HTTP con los datos o el
    // identificador de la operación.
    return Map.of(
      "token",
      encoder
        .encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims))
        .getTokenValue(),
      "user",
      Respuestas.user(u)
    );
  }
}
