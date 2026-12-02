package cl.furgonapp.documentos;

import cl.furgonapp.furgonistas.*;
import cl.furgonapp.compartido.*;
import org.springframework.stereotype.Service;

/**
 * APROBACIÓN ADMINISTRATIVA. Verifica perfil completo y cinco tipos de documentos aprobados; no realiza verificación gubernamental.
 */
@Service
public class ValidacionManualDocumentos
  implements ValidacionDocumentos
{

  private final ServicioFurgonistas drivers;
  private final RepositorioDocumentos documents;

  public ValidacionManualDocumentos(
    ServicioFurgonistas d,
    RepositorioDocumentos r
  ) {
    drivers = d;
    documents = r;
  }

  /** Exige perfil completo y cada tipo de documento APROBADO antes de habilitar el perfil furgonista. */
  public void aprobarPerfilConDocumentos(PerfilFurgonista d) {
    drivers.exigirPerfilCompleto(d);
    if (
      documents
        .findByDriverId(d.id)
        .stream()
        .anyMatch(x -> x.status != EstadoDocumento.APROBADO)
    ) throw ErrorDeNegocio.bad("Aprueba primero los cinco documentos.");
    d.status = EstadoPerfil.APROBADO;
    d.rejectionReason = null;
  }
}
