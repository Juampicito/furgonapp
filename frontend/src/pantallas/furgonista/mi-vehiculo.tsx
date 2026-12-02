'use client';

/**
 * EDITAR MI VEHÍCULO. Patente, marca, modelo, capacidad y foto. El backend comprueba que la capacidad alcance para los contratos existentes.
 */
import { useState } from 'react';

import { consultarApi, subirImagen } from '@/conexion-con-servidor/cliente-api';
import { useDatosDeSesion } from '@/componentes/sesion/datos-de-mi-sesion';
import { Boton, Campo } from '@/componentes/controles/botones-formularios-y-modales';

import type { Vehicle } from '@/datos/tipos-de-datos';

export function MiVehiculo({
  vehicle,
  driverId,
  onDone,
}: {
  vehicle: Vehicle | null;
  driverId: string;
  onDone: () => void;
}) {
  const { run, busy } = useDatosDeSesion();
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
  return (
    <form
      className="panel form-panel"
      onSubmit={async (e) => {
        e.preventDefault();
        if (
          await run(() => consultarApi(`/drivers/${driverId}/vehicle`, 'PUT', form), 'Vehículo actualizado')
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
              onChange={(e) => setForm({ ...form, [key]: e.target.value })}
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
            onChange={(e) => setForm({ ...form, manufactureYear: Number(e.target.value) })}
          />
        </Campo>
        <Campo label="Capacidad total de pasajeros">
          <input
            type="number"
            min={1}
            max={60}
            required
            value={form.capacity}
            onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })}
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
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (file)
                await run(async () => {
                  const photoId = await subirImagen(file);
                  setForm((f) => ({ ...f, photoId }));
                }, 'Fotografía cargada. Guarda el vehículo para aplicarla.');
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
