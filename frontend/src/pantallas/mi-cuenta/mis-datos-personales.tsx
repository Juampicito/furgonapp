'use client';

/**
 * MI CUENTA. Edita nombre, apellido, RUT, teléfono, correo y dirección mediante PUT /users/{id}.
 */
import { useState } from 'react';
import { consultarApi } from '@/conexion-con-servidor/cliente-api';
import { useDatosDeSesion } from '@/componentes/sesion/datos-de-mi-sesion';
import { Boton, Campo } from '@/componentes/controles/botones-formularios-y-modales';
import type { User } from '@/datos/tipos-de-datos';
// Edita los campos de la cuenta propia o de la cuenta que administración está revisando y guarda
// por su UUID.
export function MisDatosPersonales({ user, onDone }: { user?: User; onDone?: () => void }) {
  // Obtiene data (panel del servidor), run (guardar y recargar) y busy (operación en curso) del
  // contexto compartido de esta pestaña.
  const { data, run, busy } = useDatosDeSesion();
  const current = user ?? data.user;
  // form guarda campos editables antes de guardarlos; setForm lo cambia y hace que React vuelva a
  // mostrar el componente con ese valor.
  const [form, setForm] = useState(current);
  // Construye un campo controlado reutilizable; la clave indica qué propiedad del formulario debe
  // actualizar onChange.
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
        onChange={(e) =>
          /* Actualiza el estado del formulario conservando sus demás campos con ...form; el guardado en el servidor ocurre después. */ setForm(
            { ...form, [key]: e.target.value },
          )
        }
      />
    </Campo>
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
              /* Guarda los datos personales de la cuenta autorizada por su UUID. */ consultarApi(
                `/users/${current.id}`,
                'PUT',
                form,
              ),
            'Datos personales actualizados',
          )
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
