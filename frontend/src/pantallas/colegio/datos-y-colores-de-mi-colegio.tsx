'use client';

/**
 * PANEL COLEGIO. Datos, ubicación en Google, logo, colores y transportistas asociados. Los estilos se previsualizan antes de guardar.
 */
import { useState, type CSSProperties } from 'react';
import { GraduationCap, Palette, Users, MapPin } from 'lucide-react';
import { consultarApi, subirImagen } from '@/conexion-con-servidor/cliente-api';
import { colorDeTextoLegible } from '@/utilidades/formatos-y-colores';
import type { Institution } from '@/datos/tipos-de-datos';
import { useDatosDeSesion } from '@/componentes/sesion/datos-de-mi-sesion';
import {
  Boton,
  Campo,
  Indicador,
  TarjetaFurgonista,
} from '@/componentes/controles/botones-formularios-y-modales';
import { SeleccionarDireccionEnMapa } from '@/componentes/mapas/seleccionar-direccion';
import { tieneUbicacionConfirmada } from '@/componentes/mapas/mapa-de-colegios';
import type { DireccionSeleccionada } from '@/componentes/mapas/conexion-google-maps';
// Edita institución, ubicación y colores con una vista previa local; guardar envía el conjunto de
// datos al servidor.
export function MiColegio() {
  // Obtiene data (panel del servidor), run (guardar y recargar) y busy (operación en curso) del
  // contexto compartido de esta pestaña.
  const { data, run, busy } = useDatosDeSesion();
  // Busca la institución cuyo ownerId coincide con el UUID de la cuenta del colegio autenticado.
  const institution = data.institutions.find((i) => i.ownerId === data.user.id);
  // location guarda dirección y coordenadas confirmadas en Google; setLocation lo cambia y hace que
  // React vuelva a mostrar el componente con ese valor.
  const [location, setLocation] = useState<DireccionSeleccionada | null>(
    institution && tieneUbicacionConfirmada(institution)
      ? {
          address: institution.address,
          commune: institution.commune,
          region: institution.region,
          placeId: institution.placeId!,
          lat: institution.latitude!,
          lng: institution.longitude!,
        }
      : null,
  );
  // form guarda campos editables antes de guardarlos; setForm lo cambia y hace que React vuelva a
  // mostrar el componente con ese valor.
  const [form, setForm] = useState<Omit<Institution, 'id' | 'ownerId'>>(
    institution ?? {
      name: '',
      rbd: '',
      address: '',
      region: 'Región Metropolitana',
      commune: 'Macul',
      phone: '',
      email: data.user.email,
      description: '',
      logoId: null,
      primaryColor: '#178A45',
      secondaryColor: '#FFFFFF',
    },
  );
  // Construye un campo controlado reutilizable; la clave indica qué propiedad del formulario debe
  // actualizar onChange.
  const field = (
    key: 'name' | 'rbd' | 'address' | 'region' | 'commune' | 'phone' | 'email',
    label: string,
  ) => (
    <Campo label={label}>
      <input
        required={key !== 'rbd'}
        type={key === 'email' ? 'email' : 'text'}
        value={form[key] ?? ''}
        onChange={(e) =>
          /* Actualiza el estado del formulario conservando sus demás campos con ...form; el guardado en el servidor ocurre después. */ setForm(
            { ...form, [key]: e.target.value },
          )
        }
      />
    </Campo>
  );
  // Construye variables CSS del colegio para la vista previa y calcula un texto legible sobre cada
  // color.
  const theme = {
    '--institution-primary': form.primaryColor,
    '--institution-secondary': form.secondaryColor,
    '--on-primary': colorDeTextoLegible(form.primaryColor),
    '--on-secondary': colorDeTextoLegible(form.secondaryColor),
  } as CSSProperties;
  // Devuelve el árbol de componentes que React mostrará. Las expresiones entre llaves usan el
  // estado y los datos calculados arriba.
  return (
    <>
      <div className="stats-grid three">
        <Indicador
          label="Tu comunidad"
          value={data.drivers.length}
          foot="Furgonistas asociados"
          icon={<Users size={20} />}
        />
        <Indicador
          label="Establecimiento"
          value={form.commune || '—'}
          foot="Región Metropolitana"
          icon={<MapPin size={20} />}
        />
        <Indicador
          label="Identidad institucional"
          value="Tu estilo"
          foot="Una experiencia compartida"
          icon={<Palette size={20} />}
        />
      </div>
      <div className="school-layout">
        <form
          className="panel form-panel"
          onSubmit={async (
            e,
          ) => /* Al enviar el formulario, valida el estado actual y espera la respuesta antes de avanzar o cerrar el diálogo. */ {
            // Evita el envío HTML que recargaría la página; el formulario se resolverá con
            // JavaScript y peticiones a la API.
            e.preventDefault();
            // Sin una dirección confirmada en Google, no envía una búsqueda o guardado con
            // coordenadas inciertas.
            if (!location) return;
            // Crea o actualiza el colegio con su dirección confirmada, datos y colores.
            await run(
              () =>
                // Crea o actualiza el colegio con su dirección confirmada, datos y colores.
                consultarApi(
                  institution ? `/institutions/${institution.id}` : '/institutions',
                  institution ? 'PUT' : 'POST',
                  {
                    ...form,
                    address: location.address,
                    commune: location.commune,
                    region: location.region || form.region,
                    placeId: location.placeId,
                    latitude: location.lat,
                    longitude: location.lng,
                  },
                ),
              'Institución y tema guardados',
            );
          }}
        >
          <div className="panel-title">
            <h3>Información de la institución</h3>
            <p>Así te encontrarán las familias de tu comunidad.</p>
          </div>
          <div className="form-grid">
            {field('name', 'Nombre del establecimiento')}
            {field('rbd', 'RBD (opcional)')}
            {field('phone', 'Teléfono')}
            {field('email', 'Correo electrónico')}
          </div>
          <SeleccionarDireccionEnMapa
            label="Dirección del establecimiento"
            initialLocation={location}
            onChange={setLocation}
          />
          {!location && (
            <p className="soft-note">
              Selecciona una dirección de Google Maps para guardar el colegio y mostrarlo en el mapa
              de instituciones.
            </p>
          )}
          <Campo label="Descripción">
            <textarea
              rows={3}
              maxLength={2000}
              value={form.description ?? ''}
              onChange={(e) =>
                /* Actualiza el estado del formulario conservando sus demás campos con ...form; el guardado en el servidor ocurre después. */ setForm(
                  { ...form, description: e.target.value },
                )
              }
            />
          </Campo>
          <h3 className="subheading">Identidad visual</h3>
          <div className="form-grid">
            <Campo label="Color principal">
              <div className="color-input">
                <input
                  type="color"
                  value={form.primaryColor}
                  onChange={(e) =>
                    /* Actualiza el estado del formulario conservando sus demás campos con ...form; el guardado en el servidor ocurre después. */ setForm(
                      { ...form, primaryColor: e.target.value },
                    )
                  }
                />
                <code>{form.primaryColor}</code>
              </div>
            </Campo>
            <Campo label="Color secundario">
              <div className="color-input">
                <input
                  type="color"
                  value={form.secondaryColor}
                  onChange={(e) =>
                    /* Actualiza el estado del formulario conservando sus demás campos con ...form; el guardado en el servidor ocurre después. */ setForm(
                      { ...form, secondaryColor: e.target.value },
                    )
                  }
                />
                <code>{form.secondaryColor}</code>
              </div>
            </Campo>
          </div>
          <Campo label="Logo institucional · PNG o JPEG">
            <input
              type="file"
              accept="image/png,image/jpeg"
              disabled={busy}
              onChange={async (
                e,
              ) => /* Actualiza el estado del formulario conservando sus demás campos con ...form; el guardado en el servidor ocurre después. */ {
                // Toma el primer archivo elegido en el input; el encadenamiento opcional evita
                // fallar si se canceló la selección.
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
                      const logoId = await subirImagen(file);
                      // Actualiza el estado del formulario conservando sus demás campos con ...form;
                      // el guardado en el servidor ocurre después.
                      setForm((f) => ({ ...f, logoId }));
                    },
                    'Logo cargado. Guarda la institución para aplicarlo.',
                  );
              }}
            />
          </Campo>
          <div className="form-footer">
            <Boton type="submit" disabled={busy || !location}>
              Guardar institución
            </Boton>
          </div>
        </form>
        <aside>
          <div className="panel theme-preview" style={theme}>
            <div className="preview-label">
              <Palette size={16} /> VISTA PREVIA EN VIVO
            </div>
            <div className="school-banner">
              {form.logoId ? (
                <img src={`/api/media/${form.logoId}`} alt="Logo institucional" />
              ) : (
                <GraduationCap size={45} />
              )}
              <h2>{form.name || 'Tu institución'}</h2>
              <p>El camino a tu colegio empieza aquí.</p>
            </div>
            <div className="preview-body">
              <h3>Hola, familia 👋</h3>
              <p>Encuentra transporte para tu comunidad.</p>
              <span className="institution-chip">Tu institución seleccionada</span>
              <Boton>Buscar transporte</Boton>
            </div>
          </div>
          <div className="soft-note">
            <ShieldNote />
            Los colores se aplican a la experiencia del apoderado. El texto ajusta su contraste
            automáticamente.
          </div>
        </aside>
      </div>
      <div className="section-title">
        <div>
          <h2>Furgonistas de tu comunidad</h2>
          <p>Transportistas asociados a tu establecimiento.</p>
        </div>
        <span className="count-pill">{data.drivers.length} furgonistas</span>
      </div>
      <div className="driver-grid">
        {/* Dibuja una fila o tarjeta por furgonista; key usa su UUID para que React conserve la identidad al actualizar la lista. */}
        {data.drivers.map((d) => (
          <TarjetaFurgonista key={d.id} driver={d} />
        ))}
      </div>
    </>
  );
}
// Devuelve el icono decorativo de la vista previa de colores institucionales.
function ShieldNote() {
  // Devuelve el árbol de componentes que React mostrará. Las expresiones entre llaves usan el
  // estado y los datos calculados arriba.
  return <Palette size={23} />;
}
