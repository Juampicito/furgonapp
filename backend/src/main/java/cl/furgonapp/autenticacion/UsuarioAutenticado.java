package cl.furgonapp.autenticacion;

import cl.furgonapp.compartido.ErrorDeNegocio;
import cl.furgonapp.usuarios.*;
import java.util.UUID;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

/**
 * PERMISOS Y PROPIEDAD. Recupera la cuenta del JWT y comprueba que siga activa antes de autorizar operaciones.
 */
// Spring crea y administra una instancia de este componente.
@Component
public class UsuarioAutenticado {

  // Repositorio inyectado: sus métodos consultan y guardan el modelo de este módulo.
  private final RepositorioUsuarios users;

  // Constructor de UsuarioAutenticado: Spring le entrega las dependencias que se conservan para
  // atender las operaciones de esta clase.
  public UsuarioAutenticado(
    /* repositorio que Spring inyecta para consultar el modelo asociado */ RepositorioUsuarios u
  ) {
    // Guarda en users el argumento recibido por el constructor; los métodos de esta clase podrán
    // reutilizarlo sin crear otra instancia.
    users = u;
  }

  /** Resuelve el UUID del JWT y vuelve a consultar la cuenta. Una cuenta desactivada pierde acceso aunque su token aún no venza. */
  public Usuario obtener() {
    // Lee la autenticación que Spring Security construyó al verificar el JWT de esta petición.
    var a = SecurityContextHolder.getContext().getAuthentication();
    // Resuelve el caso en que el dato o registro está ausente antes de utilizarlo en las líneas
    // siguientes.
    if (a == null) throw ErrorDeNegocio.forbidden();
    try {
      // Consulta el repositorio con los filtros indicados y conserva el resultado para las
      // comprobaciones siguientes.
      var u = users
        .findById(UUID.fromString(a.getName()))
        // Si el Optional está vacío, lanza la excepción indicada en vez de continuar sin un
        // registro válido.
        .orElseThrow(ErrorDeNegocio::forbidden);
      // Impide continuar con un perfil sin aprobar o una cuenta que ya no está habilitada.
      if (!u.active) throw ErrorDeNegocio.forbidden();
      return u;
    } /* Un identificador de autenticación inválido se trata como acceso sin permiso. */ catch (
      IllegalArgumentException e
    ) {
      throw ErrorDeNegocio.forbidden();
    }
  }

  /** Permite continuar solo al dueño del recurso o a ADMIN; se usa antes de leer o modificar información privada. */
  public void exigirPropietario(/* UUID de la cuenta de usuario */ UUID userId) {
    // Recupera la cuenta autenticada y comprueba que siga activa; no toma la identidad del cuerpo
    // del formulario.
    var u = obtener();
    // Comprueba la combinación de rol y propiedad para impedir que otra cuenta opere sobre este
    // recurso.
    if (u.role != Rol.ADMIN && !u.id.equals(userId)) throw ErrorDeNegocio.forbidden();
  }

  /** Exige el rol solicitado o ADMIN. El rol se toma de la cuenta consultada en la base de datos. */
  public void exigirRol(Rol r) {
    // Recupera la cuenta autenticada y comprueba que siga activa; no toma la identidad del cuerpo
    // del formulario.
    var u = obtener();
    // Comprueba la combinación de rol y propiedad para impedir que otra cuenta opere sobre este
    // recurso.
    if (u.role != r && u.role != Rol.ADMIN) throw ErrorDeNegocio.forbidden();
  }
}
