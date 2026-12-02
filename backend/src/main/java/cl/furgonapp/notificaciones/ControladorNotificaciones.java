package cl.furgonapp.notificaciones;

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
 * ENTRADA HTTP DE NOTIFICACIONES. Las anotaciones Mapping muestran la URL y el verbo; el servicio aplica las reglas del negocio.
 */
// Los métodos Mapping de esta clase responden peticiones HTTP; Spring transforma sus resultados en
// respuestas.
@RestController
// Asocia el prefijo común de las peticiones con "/api"; la interfaz llama a esa URL.
@RequestMapping("/api")
public class ControladorNotificaciones {

  // acceso a las consultas de todos los módulos de la base de datos
  private final Repositorios r;
  // cuenta actual y comprobación de permisos
  private final UsuarioAutenticado actor;

  // Constructor de ControladorNotificaciones: Spring le entrega las dependencias que se conservan
  // para atender las operaciones de esta clase.
  public ControladorNotificaciones(
    /* acceso a las consultas de todos los módulos de la base de datos */ Repositorios r,
    /* cuenta actual y comprobación de permisos */ UsuarioAutenticado actor
  ) {
    // Guarda en r el argumento recibido por el constructor; los métodos de esta clase podrán
    // reutilizarlo sin crear otra instancia.
    this.r = r;
    // Guarda en actor el argumento recibido por el constructor; los métodos de esta clase podrán
    // reutilizarlo sin crear otra instancia.
    this.actor = actor;
  }

  // Asocia POST para crear o ejecutar una acción con "/notifications/{id}/read"; la interfaz llama
  // a esa URL.
  @PostMapping("/notifications/{id}/read")
  // Ejecuta el método dentro de una transacción; los errores no comprobados revierten los cambios
  // pendientes.
  @Transactional
  /** Comprueba destinatario o ADMIN antes de marcar la notificación interna como leída. */
  public void marcarComoLeida(
    /* identificador único UUID del registro. @PathVariable lo obtiene del segmento {id} de la URL. */ @PathVariable UUID id
  ) {
    // Busca el registro por su identificador; si no existe, corta la operación con HTTP 404.
    var n = r.notifications().findById(id).orElseThrow(ErrorDeNegocio::missing);
    // Comprueba que el recurso pertenezca al usuario autenticado; ADMIN puede operar según la
    // excepción del servicio.
    actor.exigirPropietario(n.userId);
    // Asigna indicador de aviso leído al objeto n; la línea de la derecha indica de qué registro se
    // obtiene.
    n.read = true;
  }
}
