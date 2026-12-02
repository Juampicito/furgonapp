package cl.furgonapp.notificaciones;

import java.util.UUID;
import org.springframework.stereotype.Service;

/**
 * REGLAS DEL NEGOCIO: NOTIFICACIONES. Coordina permisos y persistencia dentro de las transacciones declaradas.
 */
@Service
public class ServicioNotificaciones {

  private final RepositorioNotificaciones repo;

  public ServicioNotificaciones(RepositorioNotificaciones r) {
    repo = r;
  }

  /** Persiste un aviso interno para un destinatario; no envía correo, WhatsApp ni notificaciones push. */
  public void crearNotificacion(UUID userId, String title, String message, UUID quoteId) {
    var n = new Notificacion();
    n.userId = userId;
    n.title = title;
    n.message = message;
    n.quoteId = quoteId;
    repo.save(n);
  }
}
