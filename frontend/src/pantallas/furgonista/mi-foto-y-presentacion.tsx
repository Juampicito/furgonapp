'use client';

/**
 * FOTO Y BIOGRAFÍA DEL FURGONISTA. Primero sube la imagen pública y luego guarda su UUID junto con la presentación.
 */
import { useState } from 'react';

import { consultarApi, subirImagen } from '@/conexion-con-servidor/cliente-api';
import { useDatosDeSesion } from '@/componentes/sesion/datos-de-mi-sesion';
import { Boton, Campo, Avatar } from '@/componentes/controles/botones-formularios-y-modales';

// Sube una foto pública y guarda su UUID junto a la biografía. Cambiar la foto obliga a revisar el
// perfil en el backend.
export function FotoYPresentacion() {
  // Obtiene data (panel del servidor), run (guardar y recargar) y busy (operación en curso) del
  // contexto compartido de esta pestaña.
  const { data, run, busy } = useDatosDeSesion();
  // Toma el perfil furgonista que el servidor incluyó en este panel; su UUID es distinto del UUID
  // de la cuenta.
  const driver = data.drivers[0];
  // bio guarda presentación escrita por el furgonista; setBio lo cambia y hace que React vuelva a
  // mostrar el componente con ese valor.
  const [bio, setBio] = useState(driver.bio ?? '');
  // Devuelve el árbol de componentes que React mostrará. Las expresiones entre llaves usan el
  // estado y los datos calculados arriba.
  return (
    <div className="panel form-panel">
      <h3>Tu presentación</h3>
      <div className="photo-upload">
        <Avatar photoId={driver.photoId} initials={driver.initials} large />
        <Campo label="Foto de perfil · PNG o JPEG">
          <input
            type="file"
            accept="image/png,image/jpeg"
            disabled={busy}
            onChange={async (
              e,
            ) => /* Cuando cambia este control, copia su valor al estado local; editar el campo todavía no lo persiste en la base. */ {
              // Toma el primer archivo elegido en el input; el encadenamiento opcional evita fallar
              // si se canceló la selección.
              const file = e.target.files?.[0];
              // Solo inicia la subida si el usuario eligió un archivo; cancelar el selector no
              // envía una petición vacía.
              if (file)
                // Guarda la presentación y la referencia a la fotografía del furgonista.
                await run(
                  async () => /* Guarda la presentación y la referencia a la fotografía del furgonista. */ {
                    // Conserva el UUID que devolvió la subida de la imagen; el formulario guardará
                    // esa referencia, no los bytes.
                    const photoId = await subirImagen(file);
                    await consultarApi(`/drivers/${driver.id}`, 'PUT', { bio, photoId });
                  },
                  'Fotografía de perfil actualizada',
                );
            }}
          />
        </Campo>
      </div>
      <Campo label="Acerca de tu servicio">
        <textarea
          maxLength={2000}
          rows={3}
          value={bio}
          onChange={(e) =>
            /* Actualiza presentación escrita por el furgonista y React vuelve a mostrar el componente con el nuevo valor. */ setBio(
              e.target.value,
            )
          }
        />
      </Campo>
      <Boton
        disabled={busy}
        onClick={() =>
          // Guarda la presentación y la referencia a la fotografía del furgonista.
          run(() =>
            /* Guarda la presentación y la referencia a la fotografía del furgonista. */ consultarApi(
              `/drivers/${driver.id}`,
              'PUT',
              { bio, photoId: driver.photoId },
            ),
          )
        }
      >
        Guardar presentación
      </Boton>
    </div>
  );
}
