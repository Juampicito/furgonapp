package cl.furgonapp.documentos;

import cl.furgonapp.furgonistas.PerfilFurgonista;

/**
 * CONTRATO DE REVISIÓN DOCUMENTAL. La implementación actual es manual y no consulta organismos externos.
 */
public interface ValidacionDocumentos {
  /** Exige perfil completo y cada tipo de documento APROBADO antes de habilitar el perfil furgonista. */
  void aprobarPerfilConDocumentos(
    /* perfil del furgonista, con su estado y cobertura */ PerfilFurgonista driver
  );
}
