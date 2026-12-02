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
// Spring registra esta clase como servicio e inyecta sus dependencias.
@Service
// Ejecuta el método dentro de una transacción; los errores no comprobados revierten los cambios
// pendientes.
@Transactional
public class ServicioUsuarios {

  // acceso a las consultas de todos los módulos de la base de datos
  private final Repositorios r;
  // cuenta actual y comprobación de permisos
  private final UsuarioAutenticado actor;

  // Constructor de ServicioUsuarios: Spring le entrega las dependencias que se conservan para
  // atender las operaciones de esta clase.
  public ServicioUsuarios(
    /* acceso a las consultas de todos los módulos de la base de datos */ Repositorios r,
    /* cuenta actual y comprobación de permisos */ UsuarioAutenticado a
  ) {
    // Guarda en r el argumento recibido por el constructor; los métodos de esta clase podrán
    // reutilizarlo sin crear otra instancia.
    this.r = r;
    // Guarda en actor el argumento recibido por el constructor; los métodos de esta clase podrán
    // reutilizarlo sin crear otra instancia.
    actor = a;
  }

  /** Actualiza datos del dueño o bajo ADMIN. Cambiar nombre, apellido o RUT del furgonista obliga a revisar nuevamente el perfil. */
  public void actualizarDatosPersonales(
    /* identificador único UUID del registro */ UUID id,
    /* datos de entrada del formulario; sus accesores entregan cada campo */ Peticiones.ActualizarUsuario b
  ) {
    // Comprueba que el recurso pertenezca al usuario autenticado; ADMIN puede operar según la
    // excepción del servicio.
    actor.exigirPropietario(id);
    // Busca el registro por su identificador; si no existe, corta la operación con HTTP 404.
    var u = r.users().findById(id).orElseThrow(ErrorDeNegocio::missing);
    if (
      u.role == Rol.FURGONISTA &&
      (!Objects.equals(u.rut, b.rut()) ||
        !Objects.equals(u.firstName, b.firstName()) ||
        !Objects.equals(u.lastName, b.lastName()))
    ) r.drivers()
      .findByUserId(id)
      .ifPresent(d -> {
        // Obtiene el registro con bloqueo de escritura; otra operación debe esperar hasta que
        // termine esta transacción.
        var locked = r.drivers().lockById(d.id).orElseThrow();
        // Cambia el estado a INCOMPLETO. En un modelo gestionado, JPA detecta esta asignación al
        // confirmar la transacción.
        locked.status = EstadoPerfil.INCOMPLETO;
      });
    // Asigna nombres del usuario al objeto u; el valor se obtiene de los datos o servicios
    // indicados.
    u.firstName = b.firstName();
    // Asigna apellidos del usuario al objeto u; el valor se obtiene de los datos o servicios
    // indicados.
    u.lastName = b.lastName();
    // Asigna RUT declarado al objeto u; el valor se obtiene de los datos o servicios indicados.
    u.rut = b.rut();
    // Asigna teléfono de contacto al objeto u; el valor se obtiene de los datos o servicios
    // indicados.
    u.phone = b.phone();
    // Asigna correo electrónico al objeto u; el valor se obtiene de los datos o servicios
    // indicados.
    u.email = b.email().strip().toLowerCase(java.util.Locale.ROOT);
    // Asigna dirección escrita al objeto u; el valor se obtiene de los datos o servicios indicados.
    u.address = b.address();
  }
}
