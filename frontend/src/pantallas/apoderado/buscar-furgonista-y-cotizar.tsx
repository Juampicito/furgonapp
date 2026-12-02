'use client';

/**
 * BUSCAR TRANSPORTE Y PEDIR COTIZACIÓN. Dirección → búsqueda con cupos y cobertura → ficha del furgonista → solicitud. No reserva un cupo todavía.
 */
import { useRef, useState, type CSSProperties } from 'react';
import { Search, GraduationCap, ArrowRight, MapPin, ShieldCheck, Check } from 'lucide-react';
import { useDatosDeSesion } from '@/componentes/sesion/datos-de-mi-sesion';
import { Boton, EstadoVacio, Modal, TarjetaFurgonista, Avatar, CuposDelVehiculo } from '@/componentes/controles/botones-formularios-y-modales';
import { consultarApi } from '@/conexion-con-servidor/cliente-api';
import { colorDeTextoLegible, labels, formatearPesos } from '@/utilidades/formatos-y-colores';
import { SeleccionarDireccionEnMapa } from '@/componentes/mapas/seleccionar-direccion';

import type { DireccionSeleccionada } from '@/componentes/mapas/conexion-google-maps';
import type { Driver, Institution } from '@/datos/tipos-de-datos';

export function BuscarFurgonistaYSolicitarCotizacion({
  institution,
  onBack,
}: {
  institution: Institution;
  onBack: () => void;
}) {
  const { run, busy } = useDatosDeSesion();
  const [pickup, setPickup] = useState<DireccionSeleccionada | null>(null);
  const pickupVersion = useRef(0);
  const [results, setResults] = useState<Driver[] | null>(null);
  const [suggestedPrice, setSuggestedPrice] = useState<number | undefined>();
  const [selected, setSelected] = useState<Driver | null>(null);
  const [searched, setSearched] = useState({ address: '', commune: '', latitude: 0, longitude: 0 });
  const theme = {
    '--institution-primary': institution.primaryColor,
    '--institution-secondary': institution.secondaryColor,
    '--on-primary': colorDeTextoLegible(institution.primaryColor),
    '--on-secondary': colorDeTextoLegible(institution.secondaryColor),
  } as CSSProperties;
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
        onSubmit={async (e) => {
          e.preventDefault();
          if (!pickup) return;
          const { address, commune } = pickup;
          // Si se cambia la dirección mientras llega la respuesta, ignorar la búsqueda vieja.
          const version = pickupVersion.current;
          await run(async () => {
            const query = `institutionId=${institution.id}&commune=${encodeURIComponent(commune)}&latitude=${pickup.lat}&longitude=${pickup.lng}`;
            const [found, estimate] = await Promise.all([
              consultarApi<Driver[]>(`/search/drivers?${query}`),
              consultarApi<{ suggestedPrice: number }>(`/pricing/estimate?${query}`),
            ]);
            if (version !== pickupVersion.current) return;
            setResults(found);
            setSuggestedPrice(estimate.suggestedPrice);
            setSearched({ address, commune, latitude: pickup.lat, longitude: pickup.lng });
          }, 'Búsqueda actualizada');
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
          onChange={(location) => {
            pickupVersion.current++;
            setPickup(location);
            setResults(null);
            setSelected(null);
          }}
        />
        <div className="pickup-actions">
          <Boton disabled={busy || !pickup}>
            <Search size={18} /> Buscar furgonistas
          </Boton>
        </div>
      </form>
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
          {results.length ? (
            <div className="driver-grid">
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
      {selected && (
        <Modal title="Conoce a tu furgonista" onClose={() => setSelected(null)}>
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
              {selected.territory?.length > 0 && <span>Tu punto de recogida está dentro de su zona de trabajo</span>}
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
              onClick={async () => {
                if (
                  await run(
                    () =>
                      consultarApi('/quotes', 'POST', {
                        driverId: selected.id,
                        institutionId: institution.id,
                        address: searched.address,
                        commune: searched.commune,
                        latitude: searched.latitude, longitude: searched.longitude,
                      }),
                    'Cotización solicitada. Revisa el valor sugerido en Mis cotizaciones.',
                  )
                )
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
