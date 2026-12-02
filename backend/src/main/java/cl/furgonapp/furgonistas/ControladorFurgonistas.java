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
@RestController
@RequestMapping("/api")
public class ControladorFurgonistas {

  private final Repositorios r;
  private final UsuarioAutenticado actor;
  private final ServicioFurgonistas drivers;

  public ControladorFurgonistas(
    Repositorios r,
    UsuarioAutenticado actor,
    ServicioFurgonistas drivers
  ) {
    this.r = r;
    this.actor = actor;
    this.drivers = drivers;
  }

  @PutMapping("/drivers/{id}")
  @PreAuthorize("hasAnyRole('FURGONISTA','ADMIN')")
  /** Guarda biografía y foto del furgonista. Cambiar la foto deja el perfil INCOMPLETO para una nueva revisión. */
  public void actualizarPresentacion(
    @PathVariable UUID id,
    @Valid @RequestBody Peticiones.ActualizarPresentacion b
  ) {
    drivers.actualizarPresentacion(id, b);
  }

  @PostMapping("/drivers/{id}/submit")
  @PreAuthorize("hasAnyRole('FURGONISTA','ADMIN')")
  /** Exige perfil completo y lo pasa a PENDIENTE_VERIFICACION; la aprobación posterior corresponde a administración. */
  public void solicitarRevision(@PathVariable UUID id) {
    drivers.solicitarRevision(id);
  }

  @GetMapping("/search/drivers")
  @PreAuthorize("hasAnyRole('APODERADO','ADMIN')")
  /** Valida las coordenadas y filtra furgonistas con puedeAtenderViaje; devuelve únicamente sus perfiles públicos. */
  public List<Respuestas.DatosFurgonista> buscarDisponibles(
    @RequestParam UUID institutionId,
    @RequestParam String commune,
    @RequestParam(required = false) Double latitude,
    @RequestParam(required = false) Double longitude
  ) {
    return drivers.buscarDisponibles(institutionId, commune, latitude, longitude);
  }

  @GetMapping("/drivers/{id}")
  @Transactional(readOnly = true)
  /** Entrega un perfil aprobado; el dueño y ADMIN pueden consultar también perfiles que aún no están aprobados. */
  public Respuestas.DatosFurgonista consultarPerfil(@PathVariable UUID id) {
    var u = actor.obtener();
    var d = r.drivers().findById(id).orElseThrow(ErrorDeNegocio::missing);
    if (
      u.role != Rol.ADMIN &&
      !u.id.equals(d.userId) &&
      (d.status != EstadoPerfil.APROBADO ||
        !r.users().findById(d.userId).orElseThrow().active)
    ) throw ErrorDeNegocio.missing();
    return drivers.datosPublicos(d);
  }
}
