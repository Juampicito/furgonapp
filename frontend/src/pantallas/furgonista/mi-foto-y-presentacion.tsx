'use client';

/**
 * FOTO Y BIOGRAFÍA DEL FURGONISTA. Primero sube la imagen pública y luego guarda su UUID junto con la presentación.
 */
import { useState } from 'react';

import { consultarApi, subirImagen } from '@/conexion-con-servidor/cliente-api';
import { useDatosDeSesion } from '@/componentes/sesion/datos-de-mi-sesion';
import { Boton, Campo, Avatar } from '@/componentes/controles/botones-formularios-y-modales';

export function FotoYPresentacion() {
  const { data, run, busy } = useDatosDeSesion();
  const driver = data.drivers[0];
  const [bio, setBio] = useState(driver.bio ?? '');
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
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (file)
                await run(async () => {
                  const photoId = await subirImagen(file);
                  await consultarApi(`/drivers/${driver.id}`, 'PUT', { bio, photoId });
                }, 'Fotografía de perfil actualizada');
            }}
          />
        </Campo>
      </div>
      <Campo label="Acerca de tu servicio">
        <textarea maxLength={2000} rows={3} value={bio} onChange={(e) => setBio(e.target.value)} />
      </Campo>
      <Boton
        disabled={busy}
        onClick={() =>
          run(() => consultarApi(`/drivers/${driver.id}`, 'PUT', { bio, photoId: driver.photoId }))
        }
      >
        Guardar presentación
      </Boton>
    </div>
  );
}
