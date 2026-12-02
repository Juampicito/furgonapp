'use client';

/**
 * INICIO DEL FURGONISTA. Muestra cupos, solicitudes, contratos y resumen del vehículo. Los números vienen del servidor.
 */

import {
  BusFront,
  Users,
  FileCheck2,
  Clock3,
  Check,
  MapPin,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';
import Link from 'next/link';

import { useDatosDeSesion } from '@/componentes/sesion/datos-de-mi-sesion';
import {
  Indicador,
  EtiquetaEstado,
  CuposDelVehiculo,
} from '@/componentes/controles/botones-formularios-y-modales';

import { MisCotizaciones } from '@/pantallas/cotizaciones/mis-cotizaciones';

// Muestra el resumen de vehículo, cupos, contratos y solicitudes usando los datos que devuelve el
// servidor.
export function InicioFurgonista() {
  // Obtiene data (panel del servidor), run (guardar y recargar) y busy (operación en curso) del
  // contexto compartido de esta pestaña.
  const { data } = useDatosDeSesion();
  // Toma el perfil furgonista que el servidor incluyó en este panel; su UUID es distinto del UUID
  // de la cuenta.
  const driver = data.drivers[0];
  // Sin perfil furgonista no se renderiza este formulario; evita leer vehículo o documentos de un
  // perfil ausente.
  if (!driver) return null;
  // Obtiene el vehículo asociado al perfil; puede faltar mientras el furgonista aún no lo registra.
  const vehicle = driver.vehicle;
  // Cuenta registros que todavía requieren una acción para mostrar el indicador de pendientes.
  const pending = data.quotes.filter((q) =>
    ['SOLICITADA', 'EN_REVISION'].includes(q.status),
  ).length;
  // Devuelve el árbol de componentes que React mostrará. Las expresiones entre llaves usan el
  // estado y los datos calculados arriba.
  return (
    <>
      <div className="overview-banner">
        <div>
          <span className="eyebrow">CADA VIAJE CUENTA</span>
          <h2>Tu comunidad se mueve contigo.</h2>
          <p>Todo lo que necesitas para acompañar a tus familias.</p>
          <Link className="text-link" href="/furgonista/perfil">
            Administrar mi perfil <ArrowRight size={17} />
          </Link>
        </div>
        <div className="banner-art">
          <BusFront size={105} strokeWidth={1.1} />
          <span className="art-orbit" />
        </div>
      </div>
      <div className="stats-grid">
        <Indicador
          label="Cupos disponibles"
          value={vehicle?.available ?? 0}
          foot={`De ${vehicle?.capacity ?? 0} asientos totales`}
          icon={<Users size={20} />}
        />
        <Indicador
          label="Solicitudes pendientes"
          value={pending}
          foot="Familias esperando tu respuesta"
          icon={<Clock3 size={20} />}
        />
        <Indicador
          label="Contratos activos"
          value={data.contracts.length}
          foot="Un lugar reservado para cada viaje"
          icon={<FileCheck2 size={20} />}
        />
        <Indicador
          label="Ofertas aceptadas"
          value={data.quotes.filter((q) => q.status === 'ACEPTADA').length}
          foot="Acuerdos confirmados"
          icon={<Check size={20} />}
        />
      </div>
      <div className="driver-overview-grid">
        <article className="panel my-vehicle">
          <div className="panel-title row-between">
            <h3>Mi furgón</h3>
            <Link href="/furgonista/perfil">Editar</Link>
          </div>
          <div className="my-vehicle-body">
            {vehicle?.photoId && (
              <img src={`/api/media/${vehicle.photoId}`} alt="Mi vehículo escolar" />
            )}
            <div>
              <h2>
                {vehicle?.brand} {vehicle?.model}
              </h2>
              <p>
                {vehicle?.color} · {vehicle?.manufactureYear}
              </p>
              <span className="plate">{vehicle?.plate ?? 'Sin vehículo'}</span>
              {driver.status === 'APROBADO' ? (
                <p className="success-label">
                  <ShieldCheck size={17} /> Furgón aprobado por el sistema
                </p>
              ) : (
                <EtiquetaEstado status={driver.status} />
              )}
              {vehicle && <CuposDelVehiculo vehicle={vehicle} />}
            </div>
          </div>
        </article>
        <article className="panel coverage-summary">
          <span className="small-icon">
            <MapPin size={22} />
          </span>
          <h3>Mi área de cobertura</h3>
          <p>Región Metropolitana</p>
          {driver.territory?.length > 0 && (
            <p>Zona delimitada en el mapa · {driver.territory.length} puntos</p>
          )}
          <div className="tags">
            {driver.communes.map((c) => (
              <span key={c}>{c}</span>
            ))}
          </div>
          <Link className="text-link" href="/furgonista/cobertura">
            Administrar cobertura <ArrowRight size={15} />
          </Link>
        </article>
      </div>
      <MisCotizaciones compact />
    </>
  );
}
