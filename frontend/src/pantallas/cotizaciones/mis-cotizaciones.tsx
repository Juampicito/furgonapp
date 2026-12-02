'use client';

/**
 * REVISAR, OFERTAR, ACEPTAR O RECHAZAR. Aquí están los botones y diálogos; la reserva real del cupo ocurre en ServicioCotizaciones.aceptarOfertaYReservarCupo.
 */
import { useState } from 'react';
import { Check, FileCheck2, ArrowUpRight, MessageSquare, Phone, Mail } from 'lucide-react';
import { useDatosDeSesion } from '@/componentes/sesion/datos-de-mi-sesion';
import { Boton, EtiquetaEstado, EstadoVacio, Modal, Campo } from '@/componentes/controles/botones-formularios-y-modales';
import { consultarApi } from '@/conexion-con-servidor/cliente-api';
import { formatearPesos, formatearFecha } from '@/utilidades/formatos-y-colores';
import type { Quote } from '@/datos/tipos-de-datos';

export function MisCotizaciones({ compact = false }: { compact?: boolean }) {
  const { data, run, busy } = useDatosDeSesion();
  const [selected, setSelected] = useState<Quote | null>(null);
  const [price, setPrice] = useState(78000);
  const [accept, setAccept] = useState<Quote | null>(null);
  const [reject, setReject] = useState<Quote | null>(null);
  const isDriver = data.user.role === 'FURGONISTA';
  const isGuardian = data.user.role === 'APODERADO';
  const pending = data.quotes.filter((q) =>
    ['SOLICITADA', 'EN_REVISION', 'OFERTA_ENVIADA'].includes(q.status),
  );
  const quotes = compact ? pending.slice(0, 4) : data.quotes;
  return (
    <>
      <div className="section-title">
        <div>
          <h2>{compact ? 'Solicitudes recientes' : 'Mis cotizaciones'}</h2>
          <p>
            {isDriver
              ? 'Cada solicitud, una nueva familia en tu camino.'
              : 'Sigue tus solicitudes y elige el mejor viaje.'}
          </p>
        </div>
        <span className="count-pill">{pending.length} pendientes</span>
      </div>
      {quotes.length === 0 ? (
        <EstadoVacio title="Todo al día">
          {isDriver
            ? 'Las nuevas solicitudes de las familias aparecerán aquí.'
            : 'Tus cotizaciones aparecerán aquí cuando contactes a un furgonista.'}
        </EstadoVacio>
      ) : (
        <div className="quote-list">
          {quotes.map((q) => (
            <article className="panel quote-card" key={q.id}>
              <div className="quote-heading">
                <span className="quote-icon">
                  <MessageSquare size={22} />
                </span>
                <div>
                  <h3>{isDriver ? q.guardianName : q.driverName}</h3>
                  <p>
                    {q.institutionName} · {q.commune}
                  </p>
                </div>
                <EtiquetaEstado status={q.status} />
              </div>
              <div className="quote-details">
                <div>
                  <small>Origen del viaje</small>
                  <strong>{q.address}</strong>
                </div>
                <div>
                  <small>Estimado FurgonApp · simulado</small>
                  <strong>
                    {formatearPesos(q.suggestedPrice)} <span>/ mes</span>
                  </strong>
                </div>
                <div>
                  <small>Oferta del furgonista</small>
                  <strong>
                    {q.offeredPrice ? formatearPesos(q.offeredPrice) : 'Por confirmar'}{' '}
                    {q.offeredPrice ? <span>/ mes</span> : null}
                  </strong>
                </div>
              </div>
              {isDriver && (
                <div className="contact-row">
                  <a href={`tel:${q.guardianPhone}`}>
                    <Phone size={14} />
                    {q.guardianPhone}
                  </a>
                  <a href={`mailto:${q.guardianEmail}`}>
                    <Mail size={14} />
                    {q.guardianEmail}
                  </a>
                </div>
              )}
              <div className="quote-footer">
                <span className="muted">Solicitada el {formatearFecha(q.createdAt)}</span>
                <div className="actions">
                  {['SOLICITADA', 'EN_REVISION', 'OFERTA_ENVIADA'].includes(q.status) &&
                    (isDriver || isGuardian) && (
                      <Boton variant="ghost" disabled={busy} onClick={() => setReject(q)}>
                        {isGuardian && q.status !== 'OFERTA_ENVIADA'
                          ? 'Cancelar solicitud'
                          : 'Rechazar'}
                      </Boton>
                    )}
                  {isDriver && q.status === 'SOLICITADA' && (
                    <Boton
                      variant="secondary"
                      disabled={busy}
                      onClick={() =>
                        run(() => consultarApi(`/quotes/${q.id}/review`, 'POST'), 'Solicitud en revisión')
                      }
                    >
                      Revisar
                    </Boton>
                  )}
                  {isDriver && ['SOLICITADA', 'EN_REVISION'].includes(q.status) && (
                    <Boton
                      disabled={busy}
                      onClick={() => {
                        setSelected(q);
                        setPrice(q.suggestedPrice);
                      }}
                    >
                      Enviar oferta <ArrowUpRight size={16} />
                    </Boton>
                  )}
                  {isGuardian && q.status === 'OFERTA_ENVIADA' && (
                    <Boton disabled={busy} onClick={() => setAccept(q)}>
                      <Check size={17} /> Aceptar oferta
                    </Boton>
                  )}
                  {q.status === 'ACEPTADA' && (
                    <span className="success-label">
                      <FileCheck2 size={16} /> Contrato activo · cupo reservado
                    </span>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
      {selected && (
        <Modal title="Enviar una oferta" onClose={() => setSelected(null)}>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (
                await run(
                  () => consultarApi(`/quotes/${selected.id}/offer`, 'POST', { monthlyPrice: price }),
                  'Oferta enviada al apoderado',
                )
              )
                setSelected(null);
            }}
          >
            <p>
              Para {selected.guardianName} · {selected.institutionName}
            </p>
            <div className="estimate">
              <small>Valor sugerido FurgonApp</small>
              <strong>{formatearPesos(selected.suggestedPrice)} / mes</strong>
            </div>
            <Campo label="Tu oferta mensual (CLP)">
              <input
                type="number"
                required
                min={1}
                step={1}
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
              />
            </Campo>
            <p className="muted">
              Máximo permitido:{' '}
              {formatearPesos(selected.suggestedPrice * (1 + data.maxPriceDeviationPercentage / 100))} (
              {data.maxPriceDeviationPercentage}% sobre el valor sugerido).
            </p>
            <div className="modal-actions">
              <Boton variant="secondary" type="button" onClick={() => setSelected(null)}>
                Volver
              </Boton>
              <Boton disabled={busy}>Enviar oferta</Boton>
            </div>
          </form>
        </Modal>
      )}
      {accept && (
        <Modal title="Confirma tu próximo viaje" onClose={() => setAccept(null)}>
          <p>
            Al aceptar la oferta de <strong>{accept.driverName}</strong>, reservaremos un cupo y
            crearemos tu contrato.
          </p>
          <div className="estimate">
            <small>Valor mensual acordado</small>
            <strong>{formatearPesos(accept.offeredPrice ?? 0)}</strong>
          </div>
          <p className="muted">
            No se realizará ningún cobro. El sistema de pagos está pendiente de implementación.
          </p>
          <div className="modal-actions">
            <Boton variant="secondary" onClick={() => setAccept(null)}>
              Volver
            </Boton>
            <Boton
              disabled={busy}
              onClick={async () => {
                if (
                  await run(
                    () => consultarApi(`/quotes/${accept.id}/accept`, 'POST'),
                    'Oferta aceptada. Contrato activo y cupo reservado.',
                  )
                )
                  setAccept(null);
              }}
            >
              <Check size={17} /> Confirmar aceptación
            </Boton>
          </div>
        </Modal>
      )}
      {reject && (
        <Modal title="¿Cerrar esta cotización?" onClose={() => setReject(null)}>
          <p>La solicitud quedará cerrada. Si lo necesitas, podrás iniciar una nueva cotización.</p>
          <div className="modal-actions">
            <Boton variant="secondary" onClick={() => setReject(null)}>
              Volver
            </Boton>
            <Boton
              variant="danger"
              disabled={busy}
              onClick={async () => {
                if (
                  await run(() => consultarApi(`/quotes/${reject.id}/reject`, 'POST'), 'Cotización cerrada')
                )
                  setReject(null);
              }}
            >
              Confirmar
            </Boton>
          </div>
        </Modal>
      )}
    </>
  );
}
