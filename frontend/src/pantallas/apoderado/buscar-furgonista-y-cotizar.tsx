'use client';

/**
 * BUSCAR TRANSPORTE Y PEDIR COTIZACIÓN. Dirección → búsqueda con cupos y cobertura → ficha del furgonista → solicitud. No reserva un cupo todavía.
 */
import { useRef, useState, type CSSProperties } from 'react';
import { Search, GraduationCap, ArrowRight, MapPin, ShieldCheck, Check } from 'lucide-react';
import { useDatosDeSesion } from '@/componentes/sesion/datos-de-mi-sesion';
import {
  Boton,
  EstadoVacio,
  Modal,
  TarjetaFurgonista,
  Avatar,
  CuposDelVehiculo,
} from '@/componentes/controles/botones-formularios-y-modales';
import { consultarApi } from '@/conexion-con-servidor/cliente-api';
import { colorDeTextoLegible, labels, formatearPesos } from '@/utilidades/formatos-y-colores';
import { SeleccionarDireccionEnMapa } from '@/componentes/mapas/seleccionar-direccion';

import type { DireccionSeleccionada } from '@/componentes/mapas/conexion-google-maps';
import type { Driver, Institution } from '@/datos/tipos-de-datos';

// Confirma dirección con Google, busca furgonistas compatibles y crea una solicitud. El cupo se
// reserva después, al aceptar una oferta.
export function BuscarFurgonistaYSolicitarCotizacion({
  institution,
  onBack,
}: {
  institution: Institution;
  onBack: () => void;
}) {
  // Obtiene data (panel del servidor), run (guardar y recargar) y busy (operación en curso) del
  // contexto compartido de esta pestaña.
  const { run, busy } = useDatosDeSesion();
  // pickup guarda domicilio confirmado de recogida; null significa que no puede buscarse aún;
  // setPickup lo cambia y hace que React vuelva a mostrar el componente con ese valor.
  const [pickup, setPickup] = useState<DireccionSeleccionada | null>(null);
  // Referencia persistente a contador de versión de dirección; evita aplicar una búsqueda que llegó
  // después de cambiar el domicilio; modificar current no vuelve a dibujar React por sí solo.
  const pickupVersion = useRef(0);
  // results guarda resultado de la búsqueda; null significa que todavía no se buscó; setResults lo
  // cambia y hace que React vuelva a mostrar el componente con ese valor.
  const [results, setResults] = useState<Driver[] | null>(null);
  // suggestedPrice guarda precio sugerido que devolvió el servidor; setSuggestedPrice lo cambia y
  // hace que React vuelva a mostrar el componente con ese valor.
  const [suggestedPrice, setSuggestedPrice] = useState<number | undefined>();
  // selected guarda elemento seleccionado para abrir su ficha o diálogo; setSelected lo cambia y
  // hace que React vuelva a mostrar el componente con ese valor.
  const [selected, setSelected] = useState<Driver | null>(null);
  // searched guarda copia de la dirección usada en la última búsqueda válida; setSearched lo cambia
  // y hace que React vuelva a mostrar el componente con ese valor.
  const [searched, setSearched] = useState({ address: '', commune: '', latitude: 0, longitude: 0 });
  // Construye variables CSS del colegio para la vista previa y calcula un texto legible sobre cada
  // color.
  const theme = {
    '--institution-primary': institution.primaryColor,
    '--institution-secondary': institution.secondaryColor,
    '--on-primary': colorDeTextoLegible(institution.primaryColor),
    '--on-secondary': colorDeTextoLegible(institution.secondaryColor),
  } as CSSProperties;
  // Devuelve el árbol de componentes que React mostrará. Las expresiones entre llaves usan el
  // estado y los datos calculados arriba.
  return (
    <section style={theme} className="institution-space">
      <button className="back-link" onClick={onBack}>
        ← Mis instituciones
      </button>
      <div className="institution-hero">
        <div>
          {institution.logoId ? (
            <img src={`/api/media/${institution.logoId}`} alt="Logo del colegio" />
          ) : (
            <GraduationCap size={50} />
          )}
          <span className="eyebrow">TU COMUNIDAD, TU CAMINO</span>
          <h2>{institution.name}</h2>
          <p>Un viaje seguro empieza con una buena conexión.</p>
        </div>
        <span className="institution-chip">
          <MapPin size={15} />
          {institution.commune}
        </span>
      </div>
      <form
        className="panel trip-search"
        onSubmit={async (
          e,
        ) => /* Al enviar el formulario, valida el estado actual y espera la respuesta antes de avanzar o cerrar el diálogo. */ {
          // Evita el envío HTML que recargaría la página; el formulario se resolverá con JavaScript
          // y peticiones a la API.
          e.preventDefault();
          // Sin una dirección confirmada en Google, no envía una búsqueda o guardado con
          // coordenadas inciertas.
          if (!pickup) return;
          const { address, commune } = pickup;
          // Si se cambia la dirección mientras llega la respuesta, ignorar la búsqueda vieja.
          // Identifica esta operación asíncrona; permite descartar una respuesta si entretanto
          // cambió la dirección o se desmontó el componente.
          const version = pickupVersion.current;
          // Busca furgonistas con cupos, colegio compatible y cobertura en el punto de recogida.
          await run(
            async () => /* Busca furgonistas con cupos, colegio compatible y cobertura en el punto de recogida. */ {
              const query = `institutionId=${institution.id}&commune=${encodeURIComponent(commune)}&latitude=${pickup.lat}&longitude=${pickup.lng}`;
              const [found, estimate] = await Promise.all([
                consultarApi<Driver[]>(`/search/drivers?${query}`),
                consultarApi<{
                  /* suggestedPrice: mensualidad sugerida por el servidor. */ suggestedPrice: number;
                }>(`/pricing/estimate?${query}`),
              ]);
              // Ignora esta respuesta si llegó después de cambiar la dirección o de desmontar el
              // componente.
              if (version !== pickupVersion.current) return;
              // Actualiza resultado de la búsqueda; null significa que todavía no se buscó y React
              // vuelve a mostrar el componente con el nuevo valor.
              setResults(found);
              // Actualiza precio sugerido que devolvió el servidor y React vuelve a mostrar el
              // componente con el nuevo valor.
              setSuggestedPrice(estimate.suggestedPrice);
              // Actualiza copia de la dirección usada en la última búsqueda válida y React vuelve a
              // mostrar el componente con el nuevo valor.
              setSearched({ address, commune, latitude: pickup.lat, longitude: pickup.lng });
            },
            'Búsqueda actualizada',
          );
        }}
      >
        <div className="panel-title">
          <h3>¿Desde dónde viajará el estudiante?</h3>
          <p>
            Busca tu dirección en Google Maps y revisa el punto de recogida. Buscaremos furgonistas
            que cubran ese punto de recogida.
          </p>
        </div>
        <SeleccionarDireccionEnMapa
          onChange={(
            location,
          ) => /* Actualiza domicilio confirmado de recogida; null significa que no puede buscarse aún y React vuelve a mostrar el componente con el nuevo valor. */ {
            // Invalida las respuestas pendientes: una búsqueda iniciada con la versión anterior ya
            // no puede sustituir los resultados actuales.
            pickupVersion.current++;
            // Actualiza domicilio confirmado de recogida; null significa que no puede buscarse aún
            // y React vuelve a mostrar el componente con el nuevo valor.
            setPickup(location);
            // Cierra o limpia results: null indica que ya no hay un elemento seleccionado para ese
            // diálogo o resultado.
            setResults(null);
            // Cierra o limpia selected: null indica que ya no hay un elemento seleccionado para ese
            // diálogo o resultado.
            setSelected(null);
          }}
        />
        <div className="pickup-actions">
          <Boton disabled={busy || !pickup}>
            <Search size={18} /> Buscar furgonistas
          </Boton>
        </div>
      </form>
      {/* Presenta una entrada por resultado del directorio; las acciones usan el UUID del colegio elegido. */}
      {results === null ? (
        <EstadoVacio title="Busquemos tu próximo viaje">
          Selecciona una dirección de Google Maps para ver furgonistas compatibles.
        </EstadoVacio>
      ) : (
        <>
          <div className="section-title">
            <div>
              <h2>Furgonistas para tu familia</h2>
              <p>Aprobados, con cupos y cobertura en tu punto de recogida.</p>
            </div>
            <span className="count-pill">{results.length} disponibles</span>
          </div>
          {/* Presenta una entrada por resultado del directorio; las acciones usan el UUID del colegio elegido. */}
          {results.length ? (
            <div className="driver-grid">
              {/* Presenta una entrada por resultado del directorio; las acciones usan el UUID del colegio elegido. */}
              {results.map((d) => (
                <TarjetaFurgonista
                  key={d.id}
                  driver={d}
                  suggestedPrice={suggestedPrice}
                  onSelect={() => setSelected(d)}
                />
              ))}
            </div>
          ) : (
            <EstadoVacio title="No encontramos furgonistas disponibles">
              Prueba otra comuna o vuelve más adelante.
            </EstadoVacio>
          )}
        </>
      )}
      {/* Este bloque solo aparece cuando existe el mensaje o elemento seleccionado; al volver a null se retira de la pantalla. */}
      {selected && (
        <Modal
          title="Conoce a tu furgonista"
          onClose={() =>
            /* Retira el elemento seleccionado para cerrar el diálogo sin enviar otra operación al servidor. */ setSelected(
              null,
            )
          }
        >
          <div className="public-profile">
            <div className="driver-head">
              <Avatar photoId={selected.photoId} initials={selected.initials} large />
              <div>
                <h2>{selected.name}</h2>
                <p className="success-label">
                  <ShieldCheck size={17} /> Furgón aprobado por el sistema
                </p>
              </div>
            </div>
            <p>{selected.bio}</p>
            {suggestedPrice !== undefined && (
              <div className="estimate">
                <small>Valor sugerido FurgonApp · estimación simulada</small>
                <strong>{formatearPesos(suggestedPrice)} / mes</strong>
              </div>
            )}
            {selected.vehicle && (
              <>
                <div className="public-vehicle">
                  {selected.vehicle.photoId && (
                    <img alt="Vehículo escolar" src={`/api/media/${selected.vehicle.photoId}`} />
                  )}
                  <div>
                    <h3>
                      {selected.vehicle.brand} {selected.vehicle.model}
                    </h3>
                    <p>
                      {selected.vehicle.color} · {selected.vehicle.manufactureYear}
                    </p>
                    <p>Patente {selected.vehicle.plate}</p>
                  </div>
                </div>
                <CuposDelVehiculo vehicle={selected.vehicle} />
              </>
            )}
            <h4>Trabaja en</h4>
            <div className="tags">
              {selected.territory?.length > 0 && (
                <span>Tu punto de recogida está dentro de su zona de trabajo</span>
              )}
              {selected.communes.map((c) => (
                <span key={c}>{c}</span>
              ))}
            </div>
            <h4>Verificaciones del sistema</h4>
            <div className="verified-list">
              {selected.verifiedDocuments.map((t) => (
                <p key={t}>
                  <Check size={16} /> {labels[t]} verificada
                </p>
              ))}
            </div>
            <p className="muted">
              Documentos revisados manualmente por administración. Los documentos completos son
              privados.
            </p>
            <div className="soft-note">
              Al solicitar una cotización verás el valor sugerido por FurgonApp. El furgonista podrá
              responder con una oferta mensual.
            </div>
            <Boton
              disabled={busy}
              onClick={async () => /* Crea una solicitud con la dirección de la búsqueda confirmada; todavía no reserva un asiento. */ {
                // Solo cierra el diálogo o avanza al siguiente paso cuando run confirma que el
                // servidor guardó la operación.
                if (
                  await run(
                    () =>
                      // Crea una solicitud con la dirección de la búsqueda confirmada; todavía no
                      // reserva un asiento.
                      consultarApi('/quotes', 'POST', {
                        driverId: selected.id,
                        institutionId: institution.id,
                        address: searched.address,
                        commune: searched.commune,
                        latitude: searched.latitude,
                        longitude: searched.longitude,
                      }),
                    'Cotización solicitada. Revisa el valor sugerido en Mis cotizaciones.',
                  )
                )
                  // Cierra o limpia selected: null indica que ya no hay un elemento seleccionado
                  // para ese diálogo o resultado.
                  setSelected(null);
              }}
            >
              Solicitar cotización <ArrowRight size={17} />
            </Boton>
          </div>
        </Modal>
      )}
    </section>
  );
}
