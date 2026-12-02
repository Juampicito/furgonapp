package cl.furgonapp.usuarios;

import cl.furgonapp.autenticacion.*;
import cl.furgonapp.furgonistas.*;
import cl.furgonapp.compartido.*;
import java.util.Objects;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * REGLAS DEL NEGOCIO: USUARIOS. Coordina permisos y persistencia dentro de las transacciones declaradas.
 */
@Service
@Transactional
public class ServicioUsuarios {

  private final Repositorios r;
  private final UsuarioAutenticado actor;

  public ServicioUsuarios(Repositorios r, UsuarioAutenticado a) {
    this.r = r;
    actor = a;
  }

  /** Actualiza datos del dueño o bajo ADMIN. Cambiar nombre, apellido o RUT del furgonista obliga a revisar nuevamente el perfil. */
  public void actualizarDatosPersonales(UUID id, Peticiones.ActualizarUsuario b) {
    actor.exigirPropietario(id);
    var u = r.users().findById(id).orElseThrow(ErrorDeNegocio::missing);
    if (
      u.role == Rol.FURGONISTA &&
      (!Objects.equals(u.rut, b.rut()) ||
        !Objects.equals(u.firstName, b.firstName()) ||
        !Objects.equals(u.lastName, b.lastName()))
    ) r.drivers()
      .findByUserId(id)
      .ifPresent(d -> {
        var locked = r.drivers().lockById(d.id).orElseThrow();
        locked.status = EstadoPerfil.INCOMPLETO;
      });
    u.firstName = b.firstName();
    u.lastName = b.lastName();
    u.rut = b.rut();
    u.phone = b.phone();
    u.email = b.email().strip().toLowerCase(java.util.Locale.ROOT);
    u.address = b.address();
  }
}
