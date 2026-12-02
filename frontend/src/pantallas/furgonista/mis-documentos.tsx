'use client';

/**
 * SUBIR Y DESCARGAR MIS DOCUMENTOS. Los cinco requisitos se envían como multipart; son privados y quedan pendientes de revisión.
 */

import { FileCheck2, Upload, Download } from 'lucide-react';

import { consultarApi, descargarDocumento } from '@/conexion-con-servidor/cliente-api';
import { useDatosDeSesion } from '@/componentes/sesion/datos-de-mi-sesion';
import { EtiquetaEstado } from '@/componentes/controles/botones-formularios-y-modales';
import { labels } from '@/utilidades/formatos-y-colores';
import type { DocumentType } from '@/datos/tipos-de-datos';

const documentTypes: DocumentType[] = [
  'LICENCIA',
  'ANTECEDENTES',
  'HABILITACION_MENORES',
  'FOTO_CONDUCTOR',
  'FOTO_VEHICULO',
];

export function MisDocumentos() {
  const { data, run, busy } = useDatosDeSesion();
  const driver = data.drivers[0];
  return (
    <div className="panel form-panel">
      <div className="panel-title">
        <h3>Documentación</h3>
        <p>
          Archivos privados, disponibles solo para ti y el administrador. Máximo 5 MB por archivo.
        </p>
      </div>
      <div className="document-list">
        {documentTypes.map((type) => {
          const doc = data.documents?.find((d) => d.type === type);
          return (
            <div className="document-row" key={type}>
              <span className="small-icon">
                <FileCheck2 size={23} />
              </span>
              <div className="document-name">
                <h4>{labels[type]}</h4>
                <small>{doc?.filename ?? 'Aún no has subido este documento'}</small>
                {doc?.reviewNote && <p className="review-note">Revisión: {doc.reviewNote}</p>}
              </div>
              {doc && <EtiquetaEstado status={doc.status} />}
              {doc && (
                <button
                  className="icon-button"
                  aria-label={`Descargar ${labels[type]}`}
                  onClick={() =>
                    run(() => descargarDocumento(doc.id, doc.filename), 'Documento descargado')
                  }
                >
                  <Download size={19} />
                </button>
              )}
              <label className={`button secondary upload-button ${busy ? 'disabled' : ''}`}>
                <Upload size={16} /> {doc ? 'Reemplazar' : 'Subir'}
                <input
                  type="file"
                  disabled={busy}
                  aria-label={`Subir ${labels[type]}`}
                  accept={
                    type.startsWith('FOTO_') ? 'image/png,image/jpeg' : '.pdf,image/png,image/jpeg'
                  }
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const form = new FormData();
                      form.append('file', file);
                      form.append('type', type);
                      await run(
                        () => consultarApi(`/drivers/${driver.id}/documents`, 'POST', form),
                        'Documento recibido. Pendiente de revisión.',
                      );
                      e.target.value = '';
                    }
                  }}
                />
              </label>
            </div>
          );
        })}
      </div>
    </div>
  );
}
