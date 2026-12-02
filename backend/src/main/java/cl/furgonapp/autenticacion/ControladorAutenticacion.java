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
@RestController
@RequestMapping("/api/auth")
public class ControladorAutenticacion {

  private final RepositorioUsuarios users;
  private final JwtEncoder encoder;
  private final PasswordEncoder passwords;
  private final ServicioCuentas accounts;
  private final LimiteIntentosDeAcceso attempts;
  private final String dummyHash;

  public ControladorAutenticacion(
    RepositorioUsuarios u,
    JwtEncoder e,
    PasswordEncoder p,
    ServicioCuentas accounts,
    LimiteIntentosDeAcceso attempts
  ) {
    users = u;
    encoder = e;
    passwords = p;
    this.accounts = accounts;
    this.attempts = attempts;
    // Comparar también contra un hash cuando el correo no existe evita una salida
    // mucho más rápida que delate qué correos están registrados.
    dummyHash = passwords.encode(java.util.UUID.randomUUID().toString());
  }

  public record DatosInicioSesion(
    @Email @NotBlank @Size(max = 254) String email,
    @NotBlank @Size(max = 72) String password
  ) {}

  @GetMapping("/config")
  /** Informa a la interfaz que el registro está habilitado y que no existe acceso demo sin contraseña. */
  public Map<String, Boolean> configuracionDeAcceso() {
    return Map.of("demo", false, "registration", true);
  }

  @PostMapping("/login")
  /** Recibe correo y contraseña, aplica el límite por IP y verifica BCrypt y cuenta activa antes de emitir el JWT. */
  public Map<String, Object> iniciarSesion(
    @Valid @RequestBody DatosInicioSesion body,
    jakarta.servlet.http.HttpServletRequest request
  ) {
    String bucket = "login:" + request.getRemoteAddr();
    attempts.comprobarLimite(bucket, 30);
    var u = users.findByEmailIgnoreCase(body.email().strip()).orElse(null);
    if (
      !passwords.matches(
        body.password(),
        u == null ? dummyHash : u.passwordHash
      ) ||
      u == null ||
      !u.active
    ) {
      attempts.registrarIntento(bucket);
      throw new ErrorDeNegocio(
        org.springframework.http.HttpStatus.UNAUTHORIZED,
        "Correo o contraseña incorrectos, o cuenta desactivada."
      );
    }
    return emitirToken(u);
  }

  @PostMapping("/register")
  @ResponseStatus(org.springframework.http.HttpStatus.CREATED)
  /** Valida la solicitud de registro, cuenta el intento por IP y devuelve la sesión de la cuenta recién creada. */
  public Map<String, Object> registrarCuenta(
    @Valid @RequestBody ServicioCuentas.DatosRegistro body,
    jakarta.servlet.http.HttpServletRequest request
  ) {
    String bucket = "register:" + request.getRemoteAddr();
    attempts.comprobarLimite(bucket, 15);
    attempts.registrarIntento(bucket);
    return emitirToken(accounts.registrarCuentaPublica(body));
  }

  /** Firma un JWT HS256 con el UUID y rol del usuario; vence en ocho horas. Devuelve datos públicos, nunca el hash de contraseña. */
  private Map<String, Object> emitirToken(Usuario u) {
    if (!u.active) throw ErrorDeNegocio.forbidden();
    var now = Instant.now();
    var claims = JwtClaimsSet.builder()
      .issuer("furgonapp")
      .subject(u.id.toString())
      .issuedAt(now)
      .expiresAt(now.plusSeconds(28800)) // 28.800 segundos = 8 horas de vigencia.
      .claim("role", u.role.name())
      .build();
    return Map.of(
      "token",
      encoder
        .encode(
          JwtEncoderParameters.from(
            JwsHeader.with(MacAlgorithm.HS256).build(),
            claims
          )
        )
        .getTokenValue(),
      "user",
      Respuestas.user(u)
    );
  }
}
