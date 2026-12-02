'use client';

/**
 * MI CUENTA. Edita nombre, apellido, RUT, teléfono, correo y dirección mediante PUT /users/{id}.
 */
import { useState } from 'react';
import { consultarApi } from '@/conexion-con-servidor/cliente-api';
import { useDatosDeSesion } from '@/componentes/sesion/datos-de-mi-sesion';
import { Boton, Campo } from '@/componentes/controles/botones-formularios-y-modales';
import type { User } from '@/datos/tipos-de-datos';
export function MisDatosPersonales({ user, onDone }: { user?: User; onDone?: () => void }) {
  const { data, run, busy } = useDatosDeSesion();
  const current = user ?? data.user;
  const [form, setForm] = useState(current);
  const field = (
    key: 'firstName' | 'lastName' | 'rut' | 'phone' | 'email' | 'address',
    label: string,
    type = 'text',
  ) => (
    <Campo label={label}>
      <input
        required={key !== 'address'}
        type={type}
        maxLength={key === 'phone' ? 30 : key === 'rut' ? 20 : 100}
        value={form[key] ?? ''}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
      />
    </Campo>
  );
  return (
    <form
      className="panel form-panel"
      onSubmit={async (e) => {
        e.preventDefault();
        if (
          await run(() => consultarApi(`/users/${current.id}`, 'PUT', form), 'Datos personales actualizados')
        )
          onDone?.();
      }}
    >
      <div className="panel-title">
        <h3>Datos personales</h3>
        <p>Tu información de contacto para coordinar cada viaje.</p>
      </div>
      <div className="form-grid">
        {field('firstName', 'Nombre')}
        {field('lastName', 'Apellido')}
        {field('rut', 'RUT')}
        {field('phone', 'Teléfono', 'tel')}
        {field('email', 'Correo electrónico', 'email')}
        {field('address', 'Dirección')}
      </div>
      <div className="form-footer">
        <Boton disabled={busy} type="submit">
          Guardar datos
        </Boton>
      </div>
    </form>
  );
}
