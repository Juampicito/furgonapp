package cl.furgonapp.colegios;

import cl.furgonapp.autenticacion.*;
import cl.furgonapp.furgonistas.ServicioFurgonistas;
import cl.furgonapp.apoderados.ColegioGuardado;
import cl.furgonapp.compartido.*;
import cl.furgonapp.usuarios.*;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * REGLAS DEL NEGOCIO: COLEGIOS. Coordina permisos y persistencia dentro de las transacciones declaradas.
 */
// Spring registra esta clase como servicio e inyecta sus dependencias.
@Service
// Ejecuta el método dentro de una transacción; los errores no comprobados revierten los cambios
// pendientes.
@Transactional
public class ServicioColegios {

  // acceso a las consultas de todos los módulos de la base de datos
  private final Repositorios r;
  // cuenta actual y comprobación de permisos
  private final UsuarioAutenticado actor;
  // reglas del perfil, vehículo, cobertura y disponibilidad
  private final ServicioFurgonistas drivers;

  // Constructor de ServicioColegios: Spring le entrega las dependencias que se conservan para
  // atender las operaciones de esta clase.
  public ServicioColegios(
    /* acceso a las consultas de todos los módulos de la base de datos */ Repositorios r,
    /* cuenta actual y comprobación de permisos */ UsuarioAutenticado a,
    /* reglas del perfil, vehículo, cobertura y disponibilidad */ ServicioFurgonistas d
  ) {
    // Guarda en r el argumento recibido por el constructor; los métodos de esta clase podrán
    // reutilizarlo sin crear otra instancia.
    this.r = r;
    // Guarda en actor el argumento recibido por el constructor; los métodos de esta clase podrán
    // reutilizarlo sin crear otra instancia.
    actor = a;
    // Guarda en drivers el argumento recibido por el constructor; los métodos de esta clase podrán
    // reutilizarlo sin crear otra instancia.
    drivers = d;
  }

  /** Crea o actualiza el colegio del usuario autorizado, con ubicación, contacto, logo y colores. Comprueba el dueño de la imagen. */
  public Colegio guardarColegio(
    /* identificador único UUID del registro */ UUID id,
    /* datos de entrada del formulario; sus accesores entregan cada campo */ Peticiones.ActualizarColegio b
  ) {
    // Exige el rol de esta operación o ADMIN antes de consultar o modificar datos privados.
    actor.exigirRol(Rol.COLEGIO);
    // Busca el registro por su identificador; si no existe, corta la operación con HTTP 404.
    var i =
      id == null
        ? new Colegio()
        : r.institutions().findById(id).orElseThrow(ErrorDeNegocio::missing);
    // Un UUID nulo identifica la creación de un colegio nuevo; en ese caso el propietario es la
    // cuenta actual.
    if (
      id == null
    ) /* Asigna UUID de la cuenta propietaria al objeto i; el valor se obtiene de los datos o servicios indicados. */ i.ownerId =
      actor.obtener().id;
    // Comprueba que el recurso pertenezca al usuario autenticado; ADMIN puede operar según la
    // excepción del servicio.
    actor.exigirPropietario(i.ownerId);
    // Impide asociar a este perfil una imagen que fue subida por una cuenta distinta.
    drivers.exigirImagenDelPropietario(b.logoId(), i.ownerId);
    // Asigna nombre del establecimiento al objeto i; el valor se obtiene de los datos o servicios
    // indicados.
    i.name = b.name();
    // Asigna RBD del colegio al objeto i; el valor se obtiene de los datos o servicios indicados.
    i.rbd = b.rbd();
    // Asigna dirección escrita al objeto i; el valor se obtiene de los datos o servicios indicados.
    i.address = b.address();
    // Asigna región al objeto i; el valor se obtiene de los datos o servicios indicados.
    i.region = b.region();
    // Asigna comuna al objeto i; el valor se obtiene de los datos o servicios indicados.
    i.commune = b.commune();
    // Detiene esta operación si se cumple la condición: Selecciona una ubicación válida en Google
    // Maps.
    if (!Double.isFinite(b.latitude()) || !Double.isFinite(b.longitude())) throw ErrorDeNegocio.bad(
      "Selecciona una ubicación válida en Google Maps."
    );
    // Asigna identificador del lugar confirmado en Google Places al objeto i; el valor se obtiene
    // de los datos o servicios indicados.
    i.placeId = b.placeId();
    // Asigna latitud, entre -90 y 90 al objeto i; el valor se obtiene de los datos o servicios
    // indicados.
    i.latitude = b.latitude();
    // Asigna longitud, entre -180 y 180 al objeto i; el valor se obtiene de los datos o servicios
    // indicados.
    i.longitude = b.longitude();
    // Asigna teléfono de contacto al objeto i; el valor se obtiene de los datos o servicios
    // indicados.
    i.phone = b.phone();
    // Asigna correo electrónico al objeto i; el valor se obtiene de los datos o servicios
    // indicados.
    i.email = b.email();
    // Asigna descripción pública del colegio al objeto i; el valor se obtiene de los datos o
    // servicios indicados.
    i.description = b.description();
    // Asigna UUID del logo público al objeto i; el valor se obtiene de los datos o servicios
    // indicados.
    i.logoId = b.logoId();
    // Asigna color principal institucional al objeto i; el valor se obtiene de los datos o
    // servicios indicados.
    i.primaryColor = b.primaryColor();
    // Asigna color secundario institucional al objeto i; el valor se obtiene de los datos o
    // servicios indicados.
    i.secondaryColor = b.secondaryColor();
    // Guarda el objeto mediante su repositorio y devuelve el resultado para la respuesta de la
    // operación.
    return r.institutions().save(i);
  }

  /** Asocia el colegio existente al apoderado autenticado; evita duplicar una relación que ya está guardada. */
  public void guardarEnFavoritos(/* identificador único UUID del registro */ UUID id) {
    // Exige el rol de esta operación o ADMIN antes de consultar o modificar datos privados.
    actor.exigirRol(Rol.APODERADO);
    // Recupera la cuenta autenticada y comprueba que siga activa; no toma la identidad del cuerpo
    // del formulario.
    var u = actor.obtener();
    // Comprueba la existencia de la relación antes de actuar; así no duplica asociaciones ni usa
    // recursos inexistentes.
    if (!r.institutions().existsById(id)) throw ErrorDeNegocio.missing();
    // Comprueba la existencia de la relación antes de actuar; así no duplica asociaciones ni usa
    // recursos inexistentes.
    if (!r.savedInstitutions().existsByGuardianIdAndInstitutionId(u.id, id)) {
      // Construye ColegioGuardado en memoria. Todavía no se ha insertado en la base: eso ocurre al
      // llamar save o saveAndFlush.
      var link = new ColegioGuardado();
      // Asigna UUID de la cuenta del apoderado al objeto link; la línea de la derecha indica de qué
      // registro se obtiene.
      link.guardianId = u.id;
      // Asigna UUID del colegio al objeto link; la línea de la derecha indica de qué registro se
      // obtiene.
      link.institutionId = id;
      // Entrega el modelo al repositorio para persistirlo. Los cambios se confirman al finalizar
      // correctamente la transacción.
      r.savedInstitutions().save(link);
    }
  }

  /** Elimina solo la relación del apoderado actual con el colegio; conserva el colegio, cotizaciones y contratos. */
  public void quitarDeFavoritos(/* identificador único UUID del registro */ UUID id) {
    // Exige el rol de esta operación o ADMIN antes de consultar o modificar datos privados.
    actor.exigirRol(Rol.APODERADO);
    // Elimina únicamente el favorito de esta cuenta y este colegio; conserva instituciones,
    // cotizaciones y contratos.
    r.savedInstitutions().deleteByGuardianIdAndInstitutionId(actor.obtener().id, id);
  }
}
