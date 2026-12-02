package cl.furgonapp.autenticacion;

import cl.furgonapp.compartido.ErrorDeNegocio;
import cl.furgonapp.usuarios.*;
import java.util.UUID;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

/**
 * PERMISOS Y PROPIEDAD. Recupera la cuenta del JWT y comprueba que siga activa antes de autorizar operaciones.
 */
@Component
public class UsuarioAutenticado {

  private final RepositorioUsuarios users;

  public UsuarioAutenticado(RepositorioUsuarios u) {
    users = u;
  }

  /** Resuelve el UUID del JWT y vuelve a consultar la cuenta. Una cuenta desactivada pierde acceso aunque su token aún no venza. */
  public Usuario obtener() {
    var a = SecurityContextHolder.getContext().getAuthentication();
    if (a == null) throw ErrorDeNegocio.forbidden();
    try {
      var u = users
        .findById(UUID.fromString(a.getName()))
        .orElseThrow(ErrorDeNegocio::forbidden);
      if (!u.active) throw ErrorDeNegocio.forbidden();
      return u;
    } catch (IllegalArgumentException e) {
      throw ErrorDeNegocio.forbidden();
    }
  }

  /** Permite continuar solo al dueño del recurso o a ADMIN; se usa antes de leer o modificar información privada. */
  public void exigirPropietario(UUID userId) {
    var u = obtener();
    if (
      u.role != Rol.ADMIN && !u.id.equals(userId)
    ) throw ErrorDeNegocio.forbidden();
  }

  /** Exige el rol solicitado o ADMIN. El rol se toma de la cuenta consultada en la base de datos. */
  public void exigirRol(Rol r) {
    var u = obtener();
    if (u.role != r && u.role != Rol.ADMIN) throw ErrorDeNegocio.forbidden();
  }
}
