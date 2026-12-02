package cl.furgonapp.documentos;

import cl.furgonapp.furgonistas.*;
import cl.furgonapp.compartido.*;
import org.springframework.stereotype.Service;

/**
 * APROBACIÓN ADMINISTRATIVA. Verifica perfil completo y cinco tipos de documentos aprobados; no realiza verificación gubernamental.
 */
// Spring registra esta clase como servicio e inyecta sus dependencias.
@Service
public class ValidacionManualDocumentos implements ValidacionDocumentos {

  // reglas del perfil, vehículo, cobertura y disponibilidad
  private final ServicioFurgonistas drivers;
  // Repositorio inyectado: sus métodos consultan y guardan el modelo de este módulo.
  private final RepositorioDocumentos documents;

  // Constructor de ValidacionManualDocumentos: Spring le entrega las dependencias que se conservan
  // para atender las operaciones de esta clase.
  public ValidacionManualDocumentos(
    // reglas del perfil, vehículo, cobertura y disponibilidad
    ServicioFurgonistas d,
    // repositorio que Spring inyecta para consultar el modelo asociado
    RepositorioDocumentos r
  ) {
    // Guarda en drivers el argumento recibido por el constructor; los métodos de esta clase podrán
    // reutilizarlo sin crear otra instancia.
    drivers = d;
    // Guarda en documents el argumento recibido por el constructor; los métodos de esta clase
    // podrán reutilizarlo sin crear otra instancia.
    documents = r;
  }

  /** Exige perfil completo y cada tipo de documento APROBADO antes de habilitar el perfil furgonista. */
  public void aprobarPerfilConDocumentos(
    /* perfil del furgonista, con su estado y cobertura */ PerfilFurgonista d
  ) {
    // Comprueba los datos y requisitos mínimos del furgonista antes de permitir que avance a
    // revisión.
    drivers.exigirPerfilCompleto(d);
    // Detiene esta operación si se cumple la condición: Aprueba primero los cinco documentos.
    if (
      documents
        .findByDriverId(d.id)
        // Abre un recorrido declarativo de la colección; las operaciones posteriores describen qué
        // filtrar o transformar.
        .stream()
        .anyMatch(x -> x.status != EstadoDocumento.APROBADO)
    ) throw ErrorDeNegocio.bad("Aprueba primero los cinco documentos.");
    // Cambia el estado a APROBADO. En un modelo gestionado, JPA detecta esta asignación al
    // confirmar la transacción.
    d.status = EstadoPerfil.APROBADO;
    // Asigna motivo del rechazo administrativo al objeto d; la línea de la derecha indica de qué
    // registro se obtiene.
    d.rejectionReason = null;
  }
}
