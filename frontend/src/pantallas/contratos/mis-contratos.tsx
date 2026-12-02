'use client';

/**
 * CONTRATOS Y CUPOS RESERVADOS. Muestra los acuerdos creados al aceptar ofertas. Los pagos siguen pendientes de implementación.
 */

import { Check, FileCheck2 } from 'lucide-react';
import { useDatosDeSesion } from '@/componentes/sesion/datos-de-mi-sesion';
import { EtiquetaEstado, EstadoVacio } from '@/componentes/controles/botones-formularios-y-modales';

import { formatearPesos, formatearFecha } from '@/utilidades/formatos-y-colores';

// Muestra los contratos del panel y el asiento que reserva cada uno; esta pantalla no ejecuta
// pagos.
export function MisContratos() {
  // Obtiene data (panel del servidor), run (guardar y recargar) y busy (operación en curso) del
  // contexto compartido de esta pestaña.
  const { data } = useDatosDeSesion();
  // Devuelve el árbol de componentes que React mostrará. Las expresiones entre llaves usan el
  // estado y los datos calculados arriba.
  return (
    <>
      <div className="section-title">
        <div>
          <h2>Contratos activos</h2>
          <p>Un acuerdo claro, un cupo reservado.</p>
        </div>
      </div>
      {/* Dibuja cada contrato visible para esta cuenta y el asiento que mantiene reservado. */}
      {!data.contracts.length ? (
        <EstadoVacio title="Tu próximo viaje está por comenzar">
          Al aceptar una oferta, el contrato aparecerá aquí.
        </EstadoVacio>
      ) : (
        <div className="contract-grid">
          {/* Dibuja cada contrato visible para esta cuenta y el asiento que mantiene reservado. */}
          {data.contracts.map((c) => (
            <article className="panel contract-card" key={c.id}>
              <div className="row-between">
                <FileCheck2 size={27} className="green" />
                <EtiquetaEstado status={c.status} />
              </div>
              <h3>{data.user.role === 'FURGONISTA' ? c.guardianName : c.driverName}</h3>
              <p>{c.institutionName}</p>
              <strong className="contract-price">
                {formatearPesos(c.monthlyPrice)} <small>/ mes</small>
              </strong>
              <div className="contract-foot">
                <span>
                  <Check size={16} /> 1 cupo reservado
                </span>
                <small>Desde {formatearFecha(c.createdAt)}</small>
              </div>
              <p className="payment-note">Pago pendiente de implementación</p>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
