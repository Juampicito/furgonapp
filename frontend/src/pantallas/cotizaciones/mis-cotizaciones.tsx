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

// Presenta solicitudes y ofertas con las acciones habilitadas para cada participante; los diálogos piden confirmación antes de resolverlas.
export function MisCotizaciones({ compact = false }: { compact?: boolean }) {
  // Obtiene data (panel del servidor), run (guardar y recargar) y busy (operación en curso) del contexto compartido de esta pestaña.
  const { data, run, busy } = useDatosDeSesion();
  // selected guarda elemento seleccionado para abrir su ficha o diálogo; setSelected lo cambia y hace que React vuelva a mostrar el componente con ese valor.
  const [selected, setSelected] = useState<Quote | null>(null);
  // price guarda mensualidad que se escribirá en la oferta; setPrice lo cambia y hace que React vuelva a mostrar el componente con ese valor.
  const [price, setPrice] = useState(78000);
  // accept guarda oferta pendiente de confirmar su aceptación; setAccept lo cambia y hace que React vuelva a mostrar el componente con ese valor.
  const [accept, setAccept] = useState<Quote | null>(null);
  // reject guarda cotización pendiente de confirmar su cierre; setReject lo cambia y hace que React vuelva a mostrar el componente con ese valor.
  const [reject, setReject] = useState<Quote | null>(null);
  // Determina qué acciones mostrar a este participante; el servidor comprueba de nuevo los permisos al recibirlas.
  const isDriver = data.user.role === 'FURGONISTA';
  // Determina qué acciones mostrar a este participante; el servidor comprueba de nuevo los permisos al recibirlas.
  const isGuardian = data.user.role === 'APODERADO';
  // Cuenta registros que todavía requieren una acción para mostrar el indicador de pendientes.
  const pending = data.quotes.filter((q) =>
    ['SOLICITADA', 'EN_REVISION', 'OFERTA_ENVIADA'].includes(q.status),
  );
  // En modo compacto muestra hasta cuatro pendientes; en el panel completo utiliza todas las cotizaciones permitidas.
  const quotes = compact ? pending.slice(0, 4) : data.quotes;
  // Devuelve el árbol de componentes que React mostrará. Las expresiones entre llaves usan el estado y los datos calculados arriba.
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
      {/* Dibuja cada cotización con los datos de sus participantes y las acciones permitidas para su estado. */}
      {quotes.length === 0 ? (
        <EstadoVacio title="Todo al día">
          {isDriver
            ? 'Las nuevas solicitudes de las familias aparecerán aquí.'
            : 'Tus cotizaciones aparecerán aquí cuando contactes a un furgonista.'}
        </EstadoVacio>
      ) : (
        <div className="quote-list">
          {/* Dibuja cada cotización con los datos de sus participantes y las acciones permitidas para su estado. */}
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
                      <Boton variant="ghost" disabled={busy} onClick={() => /* Actualiza cotización pendiente de confirmar su cierre y React vuelve a mostrar el componente con el nuevo valor. */ setReject(q)}>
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
                        // Marca la solicitud en revisión para que el furgonista continúe preparando una oferta.
                        run(() => /* Marca la solicitud en revisión para que el furgonista continúe preparando una oferta. */ consultarApi(`/quotes/${q.id}/review`, 'POST'), 'Solicitud en revisión')
                      }
                    >
                      Revisar
                    </Boton>
                  )}
                  {isDriver && ['SOLICITADA', 'EN_REVISION'].includes(q.status) && (
                    <Boton
                      disabled={busy}
                      onClick={() => /* Actualiza elemento seleccionado para abrir su ficha o diálogo y React vuelve a mostrar el componente con el nuevo valor. */ {
                        // Actualiza elemento seleccionado para abrir su ficha o diálogo y React vuelve a mostrar el componente con el nuevo valor.
                        setSelected(q);
                        // Actualiza mensualidad que se escribirá en la oferta y React vuelve a mostrar el componente con el nuevo valor.
                        setPrice(q.suggestedPrice);
                      }}
                    >
                      Enviar oferta <ArrowUpRight size={16} />
                    </Boton>
                  )}
                  {isGuardian && q.status === 'OFERTA_ENVIADA' && (
                    <Boton disabled={busy} onClick={() => /* Actualiza oferta pendiente de confirmar su aceptación y React vuelve a mostrar el componente con el nuevo valor. */ setAccept(q)}>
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
      {/* Este bloque solo aparece cuando existe el mensaje o elemento seleccionado; al volver a null se retira de la pantalla. */}
      {selected && (
        <Modal title="Enviar una oferta" onClose={() => /* Retira el elemento seleccionado para cerrar el diálogo sin enviar otra operación al servidor. */ setSelected(null)}>
          <form
            onSubmit={async (e) => /* Al enviar el formulario, valida el estado actual y espera la respuesta antes de avanzar o cerrar el diálogo. */ {
              // Evita el envío HTML que recargaría la página; el formulario se resolverá con JavaScript y peticiones a la API.
              e.preventDefault();
              // Solo cierra el diálogo o avanza al siguiente paso cuando run confirma que el servidor guardó la operación.
              if (
                await run(
                  () => /* Envía la mensualidad ofrecida; el servidor comprueba estado, dueño y margen máximo. */ consultarApi(`/quotes/${selected.id}/offer`, 'POST', { monthlyPrice: price }),
                  'Oferta enviada al apoderado',
                )
              )
                // Cierra o limpia selected: null indica que ya no hay un elemento seleccionado para ese diálogo o resultado.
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
                onChange={(e) => /* Actualiza mensualidad que se escribirá en la oferta y React vuelve a mostrar el componente con el nuevo valor. */ setPrice(Number(e.target.value))}
              />
            </Campo>
            <p className="muted">
              Máximo permitido:{' '}
              {formatearPesos(selected.suggestedPrice * (1 + data.maxPriceDeviationPercentage / 100))} (
              {data.maxPriceDeviationPercentage}% sobre el valor sugerido).
            </p>
            <div className="modal-actions">
              <Boton variant="secondary" type="button" onClick={() => /* Cierra o limpia selected: null indica que ya no hay un elemento seleccionado para ese diálogo o resultado. */ setSelected(null)}>
                Volver
              </Boton>
              <Boton disabled={busy}>Enviar oferta</Boton>
            </div>
          </form>
        </Modal>
      )}
      {/* Este bloque solo aparece cuando existe el mensaje o elemento seleccionado; al volver a null se retira de la pantalla. */}
      {accept && (
        <Modal title="Confirma tu próximo viaje" onClose={() => /* Retira el elemento seleccionado para cerrar el diálogo sin enviar otra operación al servidor. */ setAccept(null)}>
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
            <Boton variant="secondary" onClick={() => /* Cierra o limpia accept: null indica que ya no hay un elemento seleccionado para ese diálogo o resultado. */ setAccept(null)}>
              Volver
            </Boton>
            <Boton
              disabled={busy}
              onClick={async () => /* Pide aceptar la oferta y reservar el cupo; el servidor ejecuta contrato y validaciones dentro de una transacción. */ {
                // Solo cierra el diálogo o avanza al siguiente paso cuando run confirma que el servidor guardó la operación.
                if (
                  await run(
                    () => /* Pide aceptar la oferta y reservar el cupo; el servidor ejecuta contrato y validaciones dentro de una transacción. */ consultarApi(`/quotes/${accept.id}/accept`, 'POST'),
                    'Oferta aceptada. Contrato activo y cupo reservado.',
                  )
                )
                  // Cierra o limpia accept: null indica que ya no hay un elemento seleccionado para ese diálogo o resultado.
                  setAccept(null);
              }}
            >
              <Check size={17} /> Confirmar aceptación
            </Boton>
          </div>
        </Modal>
      )}
      {/* Este bloque solo aparece cuando existe el mensaje o elemento seleccionado; al volver a null se retira de la pantalla. */}
      {reject && (
        <Modal title="¿Cerrar esta cotización?" onClose={() => /* Retira el elemento seleccionado para cerrar el diálogo sin enviar otra operación al servidor. */ setReject(null)}>
          <p>La solicitud quedará cerrada. Si lo necesitas, podrás iniciar una nueva cotización.</p>
          <div className="modal-actions">
            <Boton variant="secondary" onClick={() => /* Cierra o limpia reject: null indica que ya no hay un elemento seleccionado para ese diálogo o resultado. */ setReject(null)}>
              Volver
            </Boton>
            <Boton
              variant="danger"
              disabled={busy}
              onClick={async () => /* Pide rechazar o cancelar la cotización según su estado y el participante autenticado. */ {
                // Solo cierra el diálogo o avanza al siguiente paso cuando run confirma que el servidor guardó la operación.
                if (
                  await run(() => /* Pide rechazar o cancelar la cotización según su estado y el participante autenticado. */ consultarApi(`/quotes/${reject.id}/reject`, 'POST'), 'Cotización cerrada')
                )
                  // Cierra o limpia reject: null indica que ya no hay un elemento seleccionado para ese diálogo o resultado.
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
