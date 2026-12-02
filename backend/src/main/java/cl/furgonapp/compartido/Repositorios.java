package cl.furgonapp.compartido;

import cl.furgonapp.contratos.*;
import cl.furgonapp.cobertura.*;
import cl.furgonapp.documentos.*;
import cl.furgonapp.furgonistas.*;
import cl.furgonapp.apoderados.*;
import cl.furgonapp.colegios.*;
import cl.furgonapp.archivos.*;
import cl.furgonapp.notificaciones.*;
import cl.furgonapp.cotizaciones.*;
import cl.furgonapp.usuarios.*;
import cl.furgonapp.vehiculos.*;
import org.springframework.stereotype.Component;

/**
 * ACCESO TIPADO A LA BASE. Agrupa los repositorios usados por los servicios; cada accesor apunta al repositorio de su dominio.
 */
// Spring crea y administra una instancia de este componente.
@Component
public record Repositorios(
  /** Cuentas de usuario. */
  RepositorioUsuarios users,
  /** Perfiles de furgonistas. */
  RepositorioFurgonistas drivers,
  /** Vehículos y capacidad. */
  RepositorioVehiculos vehicles,
  /** Coberturas por comuna. */
  RepositorioCoberturas coverage,
  /** Colegios inscritos. */
  RepositorioColegios institutions,
  /** Colegios atendidos por cada furgonista. */
  RepositorioColegiosAtendidos driverInstitutions,
  /** Colegios favoritos de los apoderados. */
  RepositorioColegiosGuardados savedInstitutions,
  /** Documentación privada del furgonista. */
  RepositorioDocumentos documents,
  /** Solicitudes y ofertas de transporte. */
  RepositorioCotizaciones quotes,
  /** Contratos que reservan cupos. */
  RepositorioContratos contracts,
  /** Avisos internos. */
  RepositorioNotificaciones notifications,
  /** Fotografías y logos públicos. */
  RepositorioImagenes media
) {}
