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

// Recorre los cinco tipos requeridos, muestra su revisión y permite subir, reemplazar o descargar
// cada archivo privado.
export function MisDocumentos() {
  // Obtiene data (panel del servidor), run (guardar y recargar) y busy (operación en curso) del
  // contexto compartido de esta pestaña.
  const { data, run, busy } = useDatosDeSesion();
  // Toma el perfil furgonista que el servidor incluyó en este panel; su UUID es distinto del UUID
  // de la cuenta.
  const driver = data.drivers[0];
  // Devuelve el árbol de componentes que React mostrará. Las expresiones entre llaves usan el
  // estado y los datos calculados arriba.
  return (
    <div className="panel form-panel">
      <div className="panel-title">
        <h3>Documentación</h3>
        <p>
          Archivos privados, disponibles solo para ti y el administrador. Máximo 5 MB por archivo.
        </p>
      </div>
      <div className="document-list">
        {/* Dibuja un requisito por cada tipo documental y busca si el usuario ya subió su archivo. */}
        {documentTypes.map((type) => {
          const doc = data.documents?.find((d) => d.type === type);
          // Devuelve el árbol de componentes que React mostrará. Las expresiones entre llaves usan
          // el estado y los datos calculados arriba.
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
                    // Ejecuta esta acción al pulsar el control; sus argumentos indican el registro
                    // seleccionado.
                    run(
                      () =>
                        /* Operación que run ejecutará antes de recargar el panel y mostrar el resultado. */ descargarDocumento(
                          doc.id,
                          doc.filename,
                        ),
                      'Documento descargado',
                    )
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
                  onChange={async (
                    e,
                  ) => /* Cuando cambia este control, copia su valor al estado local; editar el campo todavía no lo persiste en la base. */ {
                    // Toma el primer archivo elegido en el input; el encadenamiento opcional evita
                    // fallar si se canceló la selección.
                    const file = e.target.files?.[0];
                    // Solo inicia la subida si el usuario eligió un archivo; cancelar el selector
                    // no envía una petición vacía.
                    if (file) {
                      const form = new FormData();
                      // Añade el archivo al campo multipart file, el nombre que espera el endpoint
                      // de subida.
                      form.append('file', file);
                      // Añade el tipo de requisito para que el backend sepa cuál documento crear o
                      // reemplazar.
                      form.append('type', type);
                      // Sube el archivo privado con su tipo documental; la revisión queda
                      // pendiente.
                      await run(
                        () =>
                          /* Sube el archivo privado con su tipo documental; la revisión queda pendiente. */ consultarApi(
                            `/drivers/${driver.id}/documents`,
                            'POST',
                            form,
                          ),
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
