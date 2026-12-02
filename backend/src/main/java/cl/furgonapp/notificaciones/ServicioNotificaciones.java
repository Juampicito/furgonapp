package cl.furgonapp.notificaciones;

import java.util.UUID;
import org.springframework.stereotype.Service;

/**
 * REGLAS DEL NEGOCIO: NOTIFICACIONES. Coordina permisos y persistencia dentro de las transacciones declaradas.
 */
// Spring registra esta clase como servicio e inyecta sus dependencias.
@Service
public class ServicioNotificaciones {

  // Repositorio inyectado: sus métodos consultan y guardan el modelo de este módulo.
  private final RepositorioNotificaciones repo;

  // Constructor de ServicioNotificaciones: Spring le entrega las dependencias que se conservan para
  // atender las operaciones de esta clase.
  public ServicioNotificaciones(
    /* repositorio que Spring inyecta para consultar el modelo asociado */ RepositorioNotificaciones r
  ) {
    // Guarda en repo el argumento recibido por el constructor; los métodos de esta clase podrán
    // reutilizarlo sin crear otra instancia.
    repo = r;
  }

  /** Persiste un aviso interno para un destinatario; no envía correo, WhatsApp ni notificaciones push. */
  public void crearNotificacion(
    /* UUID de la cuenta de usuario */ UUID userId,
    /* título visible del aviso o componente */ String title,
    /* mensaje legible del aviso o error */ String message,
    /* UUID de la cotización de origen */ UUID quoteId
  ) {
    // Construye Notificacion en memoria. Todavía no se ha insertado en la base: eso ocurre al
    // llamar save o saveAndFlush.
    var n = new Notificacion();
    // Asigna UUID de la cuenta de usuario al objeto n; la línea de la derecha indica de qué
    // registro se obtiene.
    n.userId = userId;
    // Asigna título visible del aviso o componente al objeto n; la línea de la derecha indica de
    // qué registro se obtiene.
    n.title = title;
    // Asigna mensaje legible del aviso o error al objeto n; la línea de la derecha indica de qué
    // registro se obtiene.
    n.message = message;
    // Asigna UUID de la cotización de origen al objeto n; la línea de la derecha indica de qué
    // registro se obtiene.
    n.quoteId = quoteId;
    // Entrega el modelo al repositorio para persistirlo. Los cambios se confirman al finalizar
    // correctamente la transacción.
    repo.save(n);
  }
}
