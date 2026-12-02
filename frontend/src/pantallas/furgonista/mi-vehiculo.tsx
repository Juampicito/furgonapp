'use client';

/**
 * EDITAR MI VEHÍCULO. Patente, marca, modelo, capacidad y foto. El backend comprueba que la capacidad alcance para los contratos existentes.
 */
import { useState } from 'react';

import { consultarApi, subirImagen } from '@/conexion-con-servidor/cliente-api';
import { useDatosDeSesion } from '@/componentes/sesion/datos-de-mi-sesion';
import { Boton, Campo } from '@/componentes/controles/botones-formularios-y-modales';

import type { Vehicle } from '@/datos/tipos-de-datos';

// Conserva los campos editables del vehículo, sube su foto y envía la capacidad al servidor para
// validarla contra los contratos activos.
export function MiVehiculo({
  vehicle,
  driverId,
  onDone,
}: {
  vehicle: Vehicle | null;
  // driverId: UUID del perfil furgonista, distinto del UUID de su cuenta.
  driverId: string;
  onDone: () => void;
}) {
  // Obtiene data (panel del servidor), run (guardar y recargar) y busy (operación en curso) del
  // contexto compartido de esta pestaña.
  const { run, busy } = useDatosDeSesion();
  // form guarda campos editables antes de guardarlos; setForm lo cambia y hace que React vuelva a
  // mostrar el componente con ese valor.
  const [form, setForm] = useState<Omit<Vehicle, 'id' | 'occupied' | 'available'>>(
    vehicle ?? {
      plate: '',
      brand: '',
      model: '',
      manufactureYear: 2022,
      color: 'Blanco',
      capacity: 20,
      photoId: null,
    },
  );
  // Devuelve el árbol de componentes que React mostrará. Las expresiones entre llaves usan el
  // estado y los datos calculados arriba.
  return (
    <form
      className="panel form-panel"
      onSubmit={async (
        e,
      ) => /* Al enviar el formulario, valida el estado actual y espera la respuesta antes de avanzar o cerrar el diálogo. */ {
        // Evita el envío HTML que recargaría la página; el formulario se resolverá con JavaScript y
        // peticiones a la API.
        e.preventDefault();
        // Solo cierra el diálogo o avanza al siguiente paso cuando run confirma que el servidor
        // guardó la operación.
        if (
          await run(
            () =>
              /* Envía el vehículo y su capacidad; el servidor impide reducirla por debajo de contratos activos. */ consultarApi(
                `/drivers/${driverId}/vehicle`,
                'PUT',
                form,
              ),
            'Vehículo actualizado',
          )
        )
          onDone();
      }}
    >
      <div className="panel-title">
        <h3>Datos de tu vehículo</h3>
        <p>La capacidad determina cuántos contratos puedes mantener activos.</p>
      </div>
      <div className="form-grid">
        {(['plate', 'brand', 'model', 'color'] as const).map((key, i) => (
          <Campo key={key} label={['Patente', 'Marca', 'Modelo', 'Color'][i]}>
            <input
              required
              value={form[key]}
              onChange={(e) =>
                /* Actualiza el estado del formulario conservando sus demás campos con ...form; el guardado en el servidor ocurre después. */ setForm(
                  { ...form, [key]: e.target.value },
                )
              }
            />
          </Campo>
        ))}
        <Campo label="Año">
          <input
            type="number"
            min={1980}
            max={2030}
            required
            value={form.manufactureYear}
            onChange={(e) =>
              /* Actualiza el estado del formulario conservando sus demás campos con ...form; el guardado en el servidor ocurre después. */ setForm(
                { ...form, manufactureYear: Number(e.target.value) },
              )
            }
          />
        </Campo>
        <Campo label="Capacidad total de pasajeros">
          <input
            type="number"
            min={1}
            max={60}
            required
            value={form.capacity}
            onChange={(e) =>
              /* Actualiza el estado del formulario conservando sus demás campos con ...form; el guardado en el servidor ocurre después. */ setForm(
                { ...form, capacity: Number(e.target.value) },
              )
            }
          />
        </Campo>
      </div>
      <div className="photo-upload">
        {form.photoId && (
          <img
            className="vehicle-thumb"
            alt="Fotografía del furgón"
            src={`/api/media/${form.photoId}`}
          />
        )}
        <Campo label="Fotografía del furgón · PNG o JPEG">
          <input
            type="file"
            accept="image/png,image/jpeg"
            disabled={busy}
            onChange={async (
              e,
            ) => /* Actualiza el estado del formulario conservando sus demás campos con ...form; el guardado en el servidor ocurre después. */ {
              // Toma el primer archivo elegido en el input; el encadenamiento opcional evita fallar
              // si se canceló la selección.
              const file = e.target.files?.[0];
              // Solo inicia la subida si el usuario eligió un archivo; cancelar el selector no
              // envía una petición vacía.
              if (file)
                // Ejecuta la operación mediante run, que después recarga el panel y muestra el
                // mensaje de resultado.
                await run(
                  async () => /* Operación que run ejecutará antes de recargar el panel y mostrar el resultado. */ {
                    // Conserva el UUID que devolvió la subida de la imagen; el formulario guardará
                    // esa referencia, no los bytes.
                    const photoId = await subirImagen(file);
                    // Actualiza el estado del formulario conservando sus demás campos con ...form; el
                    // guardado en el servidor ocurre después.
                    setForm((f) => ({ ...f, photoId }));
                  },
                  'Fotografía cargada. Guarda el vehículo para aplicarla.',
                );
            }}
          />
        </Campo>
      </div>
      <p className="soft-note">
        Cambiar los datos del vehículo requiere una nueva revisión del perfil.
      </p>
      <div className="form-footer">
        <Boton disabled={busy}>Guardar vehículo y continuar</Boton>
      </div>
    </form>
  );
}
