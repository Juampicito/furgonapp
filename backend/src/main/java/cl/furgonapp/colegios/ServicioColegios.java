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
@Service
@Transactional
public class ServicioColegios {

  private final Repositorios r;
  private final UsuarioAutenticado actor;
  private final ServicioFurgonistas drivers;

  public ServicioColegios(Repositorios r, UsuarioAutenticado a, ServicioFurgonistas d) {
    this.r = r;
    actor = a;
    drivers = d;
  }

  /** Crea o actualiza el colegio del usuario autorizado, con ubicación, contacto, logo y colores. Comprueba el dueño de la imagen. */
  public Colegio guardarColegio(UUID id, Peticiones.ActualizarColegio b) {
    actor.exigirRol(Rol.COLEGIO);
    var i =
      id == null
        ? new Colegio()
        : r.institutions().findById(id).orElseThrow(ErrorDeNegocio::missing);
    if (id == null) i.ownerId = actor.obtener().id;
    actor.exigirPropietario(i.ownerId);
    drivers.exigirImagenDelPropietario(b.logoId(), i.ownerId);
    i.name = b.name();
    i.rbd = b.rbd();
    i.address = b.address();
    i.region = b.region();
    i.commune = b.commune();
    if (!Double.isFinite(b.latitude()) || !Double.isFinite(b.longitude()))
      throw ErrorDeNegocio.bad("Selecciona una ubicación válida en Google Maps.");
    i.placeId = b.placeId();
    i.latitude = b.latitude();
    i.longitude = b.longitude();
    i.phone = b.phone();
    i.email = b.email();
    i.description = b.description();
    i.logoId = b.logoId();
    i.primaryColor = b.primaryColor();
    i.secondaryColor = b.secondaryColor();
    return r.institutions().save(i);
  }

  /** Asocia el colegio existente al apoderado autenticado; evita duplicar una relación que ya está guardada. */
  public void guardarEnFavoritos(UUID id) {
    actor.exigirRol(Rol.APODERADO);
    var u = actor.obtener();
    if (!r.institutions().existsById(id)) throw ErrorDeNegocio.missing();
    if (!r.savedInstitutions().existsByGuardianIdAndInstitutionId(u.id, id)) {
      var link = new ColegioGuardado();
      link.guardianId = u.id;
      link.institutionId = id;
      r.savedInstitutions().save(link);
    }
  }

  /** Elimina solo la relación del apoderado actual con el colegio; conserva el colegio, cotizaciones y contratos. */
  public void quitarDeFavoritos(UUID id) {
    actor.exigirRol(Rol.APODERADO);
    r.savedInstitutions().deleteByGuardianIdAndInstitutionId(
      actor.obtener().id,
      id
    );
  }
}
