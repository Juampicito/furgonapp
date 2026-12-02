package cl.furgonapp.autenticacion;

import com.nimbusds.jose.jwk.source.ImmutableSecret;
import java.nio.charset.StandardCharsets;
import java.util.List;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.*;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.security.oauth2.server.resource.authentication.*;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.*;

/**
 * SEGURIDAD HTTP Y JWT. Define firma, validación, BCrypt, CORS, rutas públicas y sesión sin estado en el servidor.
 */
// Declara una clase que fabrica componentes de configuración para Spring.
@Configuration
// Activa los permisos declarados en métodos, como @PreAuthorize.
@EnableMethodSecurity
public class ConfiguracionSeguridad {

  // Convierte el secreto configurado a bytes UTF-8 y construye la clave compartida de firma HS256.
  @Bean
  SecretKeySpec secret(
    /* valor recibido desde la configuración. @Value toma su valor de las propiedades de configuración de Spring. */ @Value(
      "${app.jwt-secret}"
    ) String value
  ) {
    // Detiene esta operación si se cumple la condición: JWT_SECRET debe contener al menos 32
    // caracteres aleatorios.
    if (value.length() < 32) throw new IllegalStateException(
      "JWT_SECRET debe contener al menos 32 caracteres aleatorios."
    );
    // Devuelve el componente configurado para que Spring pueda inyectarlo donde se necesite.
    return /* Los bytes UTF-8 del secreto forman la clave HMAC. HS256 usa esta misma clave para firmar y verificar el token; no es una contraseña de usuario. */ new SecretKeySpec(
      value.getBytes(StandardCharsets.UTF_8),
      "HmacSHA256"
    );
  }

  // Crea el firmador JWT usando la clave compartida que recibió de Spring.
  @Bean
  JwtEncoder encoder(
    /* clave de firma o identificador de contador, según el tipo declarado */ SecretKeySpec key
  ) {
    // Devuelve el componente configurado para que Spring pueda inyectarlo donde se necesite.
    return new NimbusJwtEncoder(new ImmutableSecret<>(key));
  }

  // Crea el verificador HS256 y exige además caducidad válida y emisor furgonapp.
  @Bean
  JwtDecoder decoder(
    /* clave de firma o identificador de contador, según el tipo declarado */ SecretKeySpec key
  ) {
    var d = NimbusJwtDecoder.withSecretKey(key).macAlgorithm(MacAlgorithm.HS256).build();
    // Además de la firma, obliga a validar tiempos del JWT y que el emisor declarado sea furgonapp.
    d.setJwtValidator(JwtValidators.createDefaultWithIssuer("furgonapp"));
    // Devuelve el componente configurado para que Spring pueda inyectarlo donde se necesite.
    return d;
  }

  // Entrega el codificador BCrypt que usarán el registro y el inicio de sesión.
  @Bean
  PasswordEncoder passwords() {
    // Devuelve el componente configurado para que Spring pueda inyectarlo donde se necesite.
    return new BCryptPasswordEncoder();
  }

  // Configura rutas públicas, autenticación JWT, permisos y ausencia de sesión HTTP en el servidor.
  @Bean
  SecurityFilterChain security(
    /* constructor de la cadena de filtros de Spring Security */ HttpSecurity http
  ) throws Exception {
    var roles = new JwtGrantedAuthoritiesConverter();
    // Indica que el rol debe leerse desde el campo role del JWT.
    roles.setAuthoritiesClaimName("role");
    // Convierte ADMIN en ROLE_ADMIN, el formato que espera hasRole en Spring Security.
    roles.setAuthorityPrefix("ROLE_");
    var converter = new JwtAuthenticationConverter();
    // Conecta la lectura del campo role con los permisos que Spring usará para autorizar cada
    // petición.
    converter.setJwtGrantedAuthoritiesConverter(roles);
    // Construye la cadena de filtros; autenticación y permisos se revisarán en cada solicitud.
    return http
      // Esta API usa JWT enviado explícitamente por cabecera y no una cookie de sesión; aquí se
      // desactiva el filtro CSRF de Spring.
      .csrf(c -> c.disable())
      // Activa la configuración CORS declarada más abajo para las peticiones desde el navegador.
      .cors(c -> {})
      // STATELESS evita crear sesión HTTP en el servidor; cada petición debe traer su propio JWT.
      .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
      // Declara primero las rutas públicas; las solicitudes restantes exigen autenticación.
      .authorizeHttpRequests(a ->
        a
          .requestMatchers("/api/auth/**", "/api/health", "/api/media/*")
          // Estas rutas no exigen JWT; eso no elimina las comprobaciones de permisos que pueda
          // ejecutar el servicio al procesar una petición.
          .permitAll()
          // Las rutas que no coincidieron con las excepciones anteriores pasan a la regla
          // autenticada de abajo.
          .anyRequest()
          // Exige un JWT válido para las demás rutas. Los controles de propietario y rol se
          // realizan además dentro de los servicios.
          .authenticated()
      )
      // Activa la lectura y verificación del token Bearer y su conversión a permisos.
      .oauth2ResourceServer(o -> o.jwt(j -> j.jwtAuthenticationConverter(converter)))
      .build();
  }

  // Permite solicitudes web desde los orígenes declarados, con los métodos y cabeceras necesarios.
  @Bean
  CorsConfigurationSource cors(
    /* origen web autorizado por CORS. @Value toma su valor de las propiedades de configuración de Spring. */ @Value(
      "${app.cors-origin}"
    ) String origin
  ) {
    var c = new CorsConfiguration();
    // Declara qué orígenes web pueden llamar directamente a la API desde el navegador.
    c.setAllowedOrigins(List.of(origin, "http://127.0.0.1:3000"));
    // Autoriza los verbos HTTP que utilizan los formularios y consultas de la interfaz.
    c.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "PATCH"));
    // Admite la cabecera del JWT y el tipo de contenido que acompañan las peticiones de la
    // interfaz.
    c.setAllowedHeaders(List.of("Authorization", "Content-Type"));
    var source = new UrlBasedCorsConfigurationSource();
    // Aplica esta configuración CORS a todas las rutas atendidas por el servidor.
    source.registerCorsConfiguration("/**", c);
    // Devuelve el componente configurado para que Spring pueda inyectarlo donde se necesite.
    return source;
  }
}
