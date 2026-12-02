package cl.furgonapp.tarifas;

import cl.furgonapp.autenticacion.UsuarioAutenticado;
import cl.furgonapp.colegios.RepositorioColegios;
import cl.furgonapp.compartido.ErrorDeNegocio;
import java.math.BigDecimal;
import java.util.Map;
import java.util.UUID;
import org.springframework.web.bind.annotation.*;

/**
 * ENTRADA HTTP DE TARIFAS. Las anotaciones Mapping muestran la URL y el verbo; el servicio aplica las reglas del negocio.
 */
// Los métodos Mapping de esta clase responden peticiones HTTP; Spring transforma sus resultados en
// respuestas.
@RestController
// Asocia el prefijo común de las peticiones con "/api/pricing"; la interfaz llama a esa URL.
@RequestMapping("/api/pricing")
public class ControladorTarifas {

  // proveedor de la mensualidad sugerida
  private final ServicioTarifas pricing;
  // Repositorio inyectado: sus métodos consultan y guardan el modelo de este módulo.
  private final RepositorioColegios institutions;
  // cuenta actual y comprobación de permisos
  private final UsuarioAutenticado actor;

  // Constructor de ControladorTarifas: Spring le entrega las dependencias que se conservan para
  // atender las operaciones de esta clase.
  public ControladorTarifas(
    // proveedor de la mensualidad sugerida
    ServicioTarifas pricing,
    // repositorio que Spring inyecta para consultar el modelo asociado
    RepositorioColegios institutions,
    // cuenta actual y comprobación de permisos
    UsuarioAutenticado actor
  ) {
    // Guarda en pricing el argumento recibido por el constructor; los métodos de esta clase podrán
    // reutilizarlo sin crear otra instancia.
    this.pricing = pricing;
    // Guarda en institutions el argumento recibido por el constructor; los métodos de esta clase
    // podrán reutilizarlo sin crear otra instancia.
    this.institutions = institutions;
    // Guarda en actor el argumento recibido por el constructor; los métodos de esta clase podrán
    // reutilizarlo sin crear otra instancia.
    this.actor = actor;
  }

  // Asocia GET para consultar con "/estimate"; la interfaz llama a esa URL.
  @GetMapping("/estimate")
  /** Obtiene el precio sugerido mediante ServicioTarifas. La implementación actual devuelve una mensualidad simulada de $75.000. */
  public Map<String, BigDecimal> estimarMensualidad(
    // UUID del colegio. @RequestParam lo obtiene del parámetro de consulta o campo multipart con
    // este nombre.
    @RequestParam UUID institutionId,
    // comuna. @RequestParam lo obtiene del parámetro de consulta o campo multipart con este nombre.
    @RequestParam String commune
  ) {
    actor.obtener();
    // Comprueba la existencia de la relación antes de actuar; así no duplica asociaciones ni usa
    // recursos inexistentes.
    if (!institutions.existsById(institutionId)) throw ErrorDeNegocio.missing();
    // Detiene esta operación si se cumple la condición: Indica una comuna.
    if (commune.isBlank()) throw ErrorDeNegocio.bad("Indica una comuna.");
    // Entrega este resultado a Spring MVC para construir la respuesta HTTP con los datos o el
    // identificador de la operación.
    return Map.of("suggestedPrice", pricing.estimarMensualidad(commune, institutionId));
  }
}
