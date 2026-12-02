package cl.furgonapp.furgonistas;

import cl.furgonapp.administracion.*;
import cl.furgonapp.autenticacion.*;
import cl.furgonapp.documentos.*;
import cl.furgonapp.furgonistas.*;
import cl.furgonapp.colegios.*;
import cl.furgonapp.archivos.*;
import cl.furgonapp.cotizaciones.*;
import cl.furgonapp.compartido.*;
import cl.furgonapp.usuarios.*;
import jakarta.validation.Valid;
import java.util.*;
import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

/**
 * ENTRADA HTTP DE FURGONISTAS. Las anotaciones Mapping muestran la URL y el verbo; el servicio aplica las reglas del negocio.
 */
// Los métodos Mapping de esta clase responden peticiones HTTP; Spring transforma sus resultados en
// respuestas.
@RestController
// Asocia el prefijo común de las peticiones con "/api"; la interfaz llama a esa URL.
@RequestMapping("/api")
public class ControladorFurgonistas {

  // acceso a las consultas de todos los módulos de la base de datos
  private final Repositorios r;
  // cuenta actual y comprobación de permisos
  private final UsuarioAutenticado actor;
  // reglas del perfil, vehículo, cobertura y disponibilidad
  private final ServicioFurgonistas drivers;

  // Constructor de ControladorFurgonistas: Spring le entrega las dependencias que se conservan para
  // atender las operaciones de esta clase.
  public ControladorFurgonistas(
    // acceso a las consultas de todos los módulos de la base de datos
    Repositorios r,
    // cuenta actual y comprobación de permisos
    UsuarioAutenticado actor,
    // reglas del perfil, vehículo, cobertura y disponibilidad
    ServicioFurgonistas drivers
  ) {
    // Guarda en r el argumento recibido por el constructor; los métodos de esta clase podrán
    // reutilizarlo sin crear otra instancia.
    this.r = r;
    // Guarda en actor el argumento recibido por el constructor; los métodos de esta clase podrán
    // reutilizarlo sin crear otra instancia.
    this.actor = actor;
    // Guarda en drivers el argumento recibido por el constructor; los métodos de esta clase podrán
    // reutilizarlo sin crear otra instancia.
    this.drivers = drivers;
  }

  // Asocia PUT para reemplazar datos con "/drivers/{id}"; la interfaz llama a esa URL.
  @PutMapping("/drivers/{id}")
  // Spring comprueba esta expresión de permisos antes de entrar al método.
  @PreAuthorize("hasAnyRole('FURGONISTA','ADMIN')")
  /** Guarda biografía y foto del furgonista. Cambiar la foto deja el perfil INCOMPLETO para una nueva revisión. */
  public void actualizarPresentacion(
    // identificador único UUID del registro. @PathVariable lo obtiene del segmento {id} de la URL.
    @PathVariable UUID id,
    // datos de entrada del formulario; sus accesores entregan cada campo. @RequestBody lo obtiene
    // del JSON enviado por la interfaz.. @Valid comprueba las restricciones del DTO antes de
    // ejecutar este método.
    @Valid @RequestBody Peticiones.ActualizarPresentacion b
  ) {
    drivers.actualizarPresentacion(id, b);
  }

  // Asocia POST para crear o ejecutar una acción con "/drivers/{id}/submit"; la interfaz llama a
  // esa URL.
  @PostMapping("/drivers/{id}/submit")
  // Spring comprueba esta expresión de permisos antes de entrar al método.
  @PreAuthorize("hasAnyRole('FURGONISTA','ADMIN')")
  /** Exige perfil completo y lo pasa a PENDIENTE_VERIFICACION; la aprobación posterior corresponde a administración. */
  public void solicitarRevision(
    /* identificador único UUID del registro. @PathVariable lo obtiene del segmento {id} de la URL. */ @PathVariable UUID id
  ) {
    drivers.solicitarRevision(id);
  }

  // Asocia GET para consultar con "/search/drivers"; la interfaz llama a esa URL.
  @GetMapping("/search/drivers")
  // Spring comprueba esta expresión de permisos antes de entrar al método.
  @PreAuthorize("hasAnyRole('APODERADO','ADMIN')")
  /** Valida las coordenadas y filtra furgonistas con puedeAtenderViaje; devuelve únicamente sus perfiles públicos. */
  public List<Respuestas.DatosFurgonista> buscarDisponibles(
    // UUID del colegio. @RequestParam lo obtiene del parámetro de consulta o campo multipart con
    // este nombre.
    @RequestParam UUID institutionId,
    // comuna. @RequestParam lo obtiene del parámetro de consulta o campo multipart con este nombre.
    @RequestParam String commune,
    // latitud, entre -90 y 90. @RequestParam lo obtiene del parámetro de consulta o campo multipart
    // con este nombre.
    @RequestParam(required = false) Double latitude,
    // longitud, entre -180 y 180. @RequestParam lo obtiene del parámetro de consulta o campo
    // multipart con este nombre.
    @RequestParam(required = false) Double longitude
  ) {
    // Entrega este resultado a Spring MVC para construir la respuesta HTTP con los datos o el
    // identificador de la operación.
    return drivers.buscarDisponibles(institutionId, commune, latitude, longitude);
  }

  // Asocia GET para consultar con "/drivers/{id}"; la interfaz llama a esa URL.
  @GetMapping("/drivers/{id}")
  // Agrupa las lecturas en una transacción marcada de solo lectura.
  @Transactional(readOnly = true)
  /** Entrega un perfil aprobado; el dueño y ADMIN pueden consultar también perfiles que aún no están aprobados. */
  public Respuestas.DatosFurgonista consultarPerfil(
    /* identificador único UUID del registro. @PathVariable lo obtiene del segmento {id} de la URL. */ @PathVariable UUID id
  ) {
    // Recupera la cuenta autenticada y comprueba que siga activa; no toma la identidad del cuerpo
    // del formulario.
    var u = actor.obtener();
    // Busca el registro por su identificador; si no existe, corta la operación con HTTP 404.
    var d = r.drivers().findById(id).orElseThrow(ErrorDeNegocio::missing);
    // Comprueba la combinación de rol y propiedad para impedir que otra cuenta opere sobre este
    // recurso.
    if (
      u.role != Rol.ADMIN &&
      !u.id.equals(d.userId) &&
      (d.status != EstadoPerfil.APROBADO || !r.users().findById(d.userId).orElseThrow().active)
    ) throw ErrorDeNegocio.missing();
    // Entrega este resultado a Spring MVC para construir la respuesta HTTP con los datos o el
    // identificador de la operación.
    return drivers.datosPublicos(d);
  }
}
