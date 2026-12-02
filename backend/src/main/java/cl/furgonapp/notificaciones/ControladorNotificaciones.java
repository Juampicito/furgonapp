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
@RestController
@RequestMapping("/api")
public class ControladorNotificaciones {

  private final Repositorios r;
  private final UsuarioAutenticado actor;

  public ControladorNotificaciones(Repositorios r, UsuarioAutenticado actor) {
    this.r = r;
    this.actor = actor;
  }

  @PostMapping("/notifications/{id}/read")
  @Transactional
  /** Comprueba destinatario o ADMIN antes de marcar la notificación interna como leída. */
  public void marcarComoLeida(@PathVariable UUID id) {
    var n = r.notifications().findById(id).orElseThrow(ErrorDeNegocio::missing);
    actor.exigirPropietario(n.userId);
    n.read = true;
  }
}
