'use client';

/**
 * PANEL ADMINISTRADOR. Cambia según section: usuarios, perfiles, vehículos, documentos, cotizaciones, contratos y cupos. Las aprobaciones se envían al backend.
 */
import { useState } from 'react';
import {
  Users,
  BusFront,
  FileCheck2,
  GraduationCap,
  Download,
  Check,
  X,
  Pencil,
} from 'lucide-react';
import { useDatosDeSesion } from '@/componentes/sesion/datos-de-mi-sesion';
import {
  Boton,
  Indicador,
  EtiquetaEstado,
  Modal,
  Campo,
  CuposDelVehiculo,
} from '@/componentes/controles/botones-formularios-y-modales';
import { consultarApi, descargarDocumento } from '@/conexion-con-servidor/cliente-api';
import { labels, formatearFecha } from '@/utilidades/formatos-y-colores';
import type { DriverDocument, User } from '@/datos/tipos-de-datos';
import { MisDatosPersonales } from '@/pantallas/mi-cuenta/mis-datos-personales';
import { MisCotizaciones } from '@/pantallas/cotizaciones/mis-cotizaciones';
import { MisContratos } from '@/pantallas/contratos/mis-contratos';
// Selecciona tablas y revisiones de administración según la sección; las acciones PATCH cambian
// perfiles, documentos o cuentas.
export function PanelAdministrador({ section }: { section: string }) {
  // Obtiene data (panel del servidor), run (guardar y recargar) y busy (operación en curso) del
  // contexto compartido de esta pestaña.
  const { data, run, busy } = useDatosDeSesion();
  // review guarda documento seleccionado para revisar, o null si el diálogo está cerrado; setReview
  // lo cambia y hace que React vuelva a mostrar el componente con ese valor.
  const [review, setReview] = useState<DriverDocument | null>(null);
  // note guarda observación que administración escribirá en la revisión; setNote lo cambia y hace
  // que React vuelva a mostrar el componente con ese valor.
  const [note, setNote] = useState('');
  // edit guarda cuenta que administración quiere editar; setEdit lo cambia y hace que React vuelva
  // a mostrar el componente con ese valor.
  const [edit, setEdit] = useState<User | null>(null);
  // toggle guarda cuenta sobre la que se confirmará activar/desactivar; setToggle lo cambia y hace
  // que React vuelva a mostrar el componente con ese valor.
  const [toggle, setToggle] = useState<User | null>(null);
  // filter guarda UUID del furgonista elegido para filtrar documentos; setFilter lo cambia y hace
  // que React vuelva a mostrar el componente con ese valor.
  const [filter, setFilter] = useState('');
  // Aplica el filtro por UUID de furgonista a los documentos; si falta la lista o no hay filtro,
  // usa el caso indicado.
  const docs = (data.documents ?? []).filter((d) => !filter || d.driverId === filter);
  // Cuenta registros que todavía requieren una acción para mostrar el indicador de pendientes.
  const pending = data.documents?.filter((d) => d.status === 'PENDIENTE').length ?? 0;
  // Selecciona la pantalla que corresponde a esta sección y rol; los demás casos continúan con las
  // alternativas siguientes.
  if (section === 'cotizaciones')
    /* Devuelve el árbol de componentes que React mostrará. Las expresiones entre llaves usan el estado y los datos calculados arriba. */ return (
      <MisCotizaciones />
    );
  // Selecciona la pantalla que corresponde a esta sección y rol; los demás casos continúan con las
  // alternativas siguientes.
  if (section === 'contratos')
    /* Devuelve el árbol de componentes que React mostrará. Las expresiones entre llaves usan el estado y los datos calculados arriba. */ return (
      <MisContratos />
    );
  // Devuelve el árbol de componentes que React mostrará. Las expresiones entre llaves usan el
  // estado y los datos calculados arriba.
  return (
    <>
      {/* Renderiza esta parte solo para las secciones del menú que cumplen la condición. */}
      {section === 'inicio' && (
        <>
          <div className="stats-grid">
            <Indicador
              label="Usuarios"
              value={data.users?.length ?? 0}
              foot="Cuentas en la plataforma"
              icon={<Users size={20} />}
            />
            <Indicador
              label="Furgonistas"
              value={data.drivers.length}
              foot={`${data.drivers.filter((d) => d.status === 'APROBADO').length} perfiles aprobados`}
              icon={<BusFront size={20} />}
            />
            <Indicador
              label="Por revisar"
              value={pending}
              foot="Documentos pendientes"
              icon={<FileCheck2 size={20} />}
            />
            <Indicador
              label="Instituciones"
              value={data.institutions.length}
              foot="Comunidades conectadas"
              icon={<GraduationCap size={20} />}
            />
          </div>
          <div className="soft-note">
            <ShieldText />
            La aprobación de documentos es manual. No se consultan registros gubernamentales.
          </div>
        </>
      )}
      {/* Dibuja una fila o tarjeta por furgonista; key usa su UUID para que React conserve la identidad al actualizar la lista. */}
      {['inicio', 'furgonistas', 'vehiculos', 'cupos'].includes(section) && (
        <>
          <div className="section-title">
            <div>
              <h2>Furgonistas y capacidad</h2>
              <p>Revisa los perfiles y supervisa los cupos de cada vehículo.</p>
            </div>
          </div>
          <div className="table-wrap panel">
            <table>
              <thead>
                <tr>
                  <th>Furgonista</th>
                  <th>Vehículo</th>
                  <th>Estado</th>
                  <th>Cupos</th>
                  <th>Revisión del perfil</th>
                </tr>
              </thead>
              <tbody>
                {/* Dibuja una fila o tarjeta por furgonista; key usa su UUID para que React conserve la identidad al actualizar la lista. */}
                {data.drivers.map((d) => (
                  <tr key={d.id}>
                    <td>
                      <strong>{d.name}</strong>
                      <small>
                        {d.territory?.length
                          ? 'Zona delimitada en el mapa'
                          : d.communes.join(' · ')}
                      </small>
                    </td>
                    <td>
                      {d.vehicle?.brand} {d.vehicle?.model}
                      <small>{d.vehicle?.plate}</small>
                    </td>
                    <td>
                      <EtiquetaEstado status={d.status} />
                    </td>
                    <td>{d.vehicle && <CuposDelVehiculo vehicle={d.vehicle} />}</td>
                    <td>
                      <div className="actions">
                        <Boton
                          variant="secondary"
                          disabled={busy}
                          onClick={() =>
                            // Envía la aprobación o rechazo del perfil; el servidor vuelve a
                            // comprobar los requisitos.
                            run(
                              () =>
                                /* Envía la aprobación o rechazo del perfil; el servidor vuelve a comprobar los requisitos. */ consultarApi(
                                  `/admin/drivers/${d.id}`,
                                  'PATCH',
                                  { status: 'APROBADO' },
                                ),
                              'Perfil aprobado',
                            )
                          }
                        >
                          Aprobar
                        </Boton>
                        <Boton
                          variant="ghost"
                          disabled={busy}
                          onClick={() =>
                            // Envía la aprobación o rechazo del perfil; el servidor vuelve a
                            // comprobar los requisitos.
                            run(
                              () =>
                                // Envía la aprobación o rechazo del perfil; el servidor vuelve a
                                // comprobar los requisitos.
                                consultarApi(`/admin/drivers/${d.id}`, 'PATCH', {
                                  status: 'RECHAZADO',
                                  reason: 'Perfil rechazado en revisión administrativa',
                                }),
                              'Perfil rechazado',
                            )
                          }
                        >
                          Rechazar
                        </Boton>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      {/* Dibuja una fila o tarjeta por furgonista; key usa su UUID para que React conserve la identidad al actualizar la lista. */}
      {['inicio', 'documentos'].includes(section) && (
        <>
          <div className="section-title">
            <div>
              <h2>Revisión documental</h2>
              <p>Los archivos privados solo son visibles para su dueño y administración.</p>
            </div>
            <select
              aria-label="Filtrar documentos por furgonista"
              value={filter}
              onChange={(e) =>
                /* Actualiza UUID del furgonista elegido para filtrar documentos y React vuelve a mostrar el componente con el nuevo valor. */ setFilter(
                  e.target.value,
                )
              }
            >
              <option value="">Todos los furgonistas</option>
              {/* Dibuja una fila o tarjeta por furgonista; key usa su UUID para que React conserve la identidad al actualizar la lista. */}
              {data.drivers.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          <div className="table-wrap panel">
            <table>
              <thead>
                <tr>
                  <th>Documento</th>
                  <th>Furgonista</th>
                  <th>Estado</th>
                  <th>Actualizado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {docs.map((d) => (
                  <tr key={d.id}>
                    <td>
                      <strong>{labels[d.type]}</strong>
                      <small>{d.filename}</small>
                    </td>
                    <td>{data.drivers.find((x) => x.id === d.driverId)?.name}</td>
                    <td>
                      <EtiquetaEstado status={d.status} />
                    </td>
                    <td>{formatearFecha(d.updatedAt)}</td>
                    <td>
                      <div className="actions">
                        <button
                          className="icon-button"
                          title="Descargar documento"
                          aria-label={`Descargar ${d.filename}`}
                          onClick={() =>
                            // Ejecuta esta acción al pulsar el control; sus argumentos indican el
                            // registro seleccionado.
                            run(
                              () =>
                                /* Operación que run ejecutará antes de recargar el panel y mostrar el resultado. */ descargarDocumento(
                                  d.id,
                                  d.filename,
                                ),
                              'Documento descargado',
                            )
                          }
                        >
                          <Download size={17} />
                        </button>
                        <Boton
                          variant="secondary"
                          onClick={() => /* Actualiza documento seleccionado para revisar, o null si el diálogo está cerrado y React vuelve a mostrar el componente con el nuevo valor. */ {
                            // Actualiza documento seleccionado para revisar, o null si el diálogo
                            // está cerrado y React vuelve a mostrar el componente con el nuevo
                            // valor.
                            setReview(d);
                            // Actualiza observación que administración escribirá en la revisión y
                            // React vuelve a mostrar el componente con el nuevo valor.
                            setNote(d.reviewNote ?? '');
                          }}
                        >
                          Revisar
                        </Boton>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      {/* Renderiza esta parte solo para las secciones del menú que cumplen la condición. */}
      {['usuarios', 'apoderados'].includes(section) && (
        <>
          <div className="section-title">
            <h2>
              {/* Renderiza esta parte solo para las secciones del menú que cumplen la condición. */}
              {section === 'apoderados' ? 'Apoderados' : 'Usuarios del sistema'}
            </h2>
          </div>
          <div className="table-wrap panel">
            <table>
              <thead>
                <tr>
                  <th>Nombre</th>
                  <th>Contacto</th>
                  <th>Rol</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {data.users
                  ?.filter((u) => section !== 'apoderados' || u.role === 'APODERADO')
                  .map((u) => (
                    <tr key={u.id}>
                      <td>
                        <strong>
                          {u.firstName} {u.lastName}
                        </strong>
                        <small>{u.rut}</small>
                      </td>
                      <td>
                        {u.email}
                        <small>{u.phone}</small>
                      </td>
                      <td>{u.role}</td>
                      <td>
                        <EtiquetaEstado status={u.active ? 'ACTIVO' : 'RECHAZADO'}>
                          {u.active ? 'Activa' : 'Desactivada'}
                        </EtiquetaEstado>
                      </td>
                      <td>
                        <div className="actions">
                          <button
                            aria-label={`Editar ${u.firstName}`}
                            className="icon-button"
                            onClick={() =>
                              /* Actualiza cuenta que administración quiere editar y React vuelve a mostrar el componente con el nuevo valor. */ setEdit(
                                u,
                              )
                            }
                          >
                            <Pencil size={17} />
                          </button>
                          <Boton
                            variant="secondary"
                            disabled={busy || u.id === data.user.id}
                            onClick={() =>
                              /* Actualiza cuenta sobre la que se confirmará activar/desactivar y React vuelve a mostrar el componente con el nuevo valor. */ setToggle(
                                u,
                              )
                            }
                          >
                            {u.active ? 'Desactivar' : 'Activar'}
                          </Boton>
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      {/* Presenta una entrada por resultado del directorio; las acciones usan el UUID del colegio elegido. */}
      {section === 'colegios' && (
        <>
          <h2 className="subheading">Instituciones</h2>
          <div className="institution-grid">
            {/* Presenta una entrada por resultado del directorio; las acciones usan el UUID del colegio elegido. */}
            {data.institutions.map((i) => (
              <div className="panel institution-card" key={i.id}>
                <h3>{i.name}</h3>
                <p>
                  {i.commune} · {i.address}
                </p>
                <p>{i.email}</p>
                <div className="tags">
                  <span style={{ background: i.primaryColor, width: 35, height: 25 }} />
                  <span style={{ background: i.secondaryColor, width: 35, height: 25 }} />
                </div>
              </div>
            ))}
          </div>
        </>
      )}
      {/* Este bloque solo aparece cuando existe el mensaje o elemento seleccionado; al volver a null se retira de la pantalla. */}
      {review && (
        <Modal
          title="Revisar documento"
          onClose={() =>
            /* Retira el elemento seleccionado para cerrar el diálogo sin enviar otra operación al servidor. */ setReview(
              null,
            )
          }
        >
          <h3>{labels[review.type]}</h3>
          <p>{data.drivers.find((d) => d.id === review.driverId)?.name}</p>
          <Campo label="Observación de la revisión">
            <textarea
              maxLength={255}
              rows={3}
              value={note}
              onChange={(e) =>
                /* Actualiza observación que administración escribirá en la revisión y React vuelve a mostrar el componente con el nuevo valor. */ setNote(
                  e.target.value,
                )
              }
            />
          </Campo>
          <div className="modal-actions">
            {(['RECHAZADO', 'PENDIENTE', 'APROBADO'] as const).map((status) => (
              <Boton
                key={status}
                disabled={busy}
                variant={
                  status === 'APROBADO'
                    ? 'primary'
                    : status === 'RECHAZADO'
                      ? 'danger'
                      : 'secondary'
                }
                onClick={async () => /* Guarda el estado y la observación de la revisión documental mediante PATCH. */ {
                  // Solo cierra el diálogo o avanza al siguiente paso cuando run confirma que el
                  // servidor guardó la operación.
                  if (
                    await run(
                      () =>
                        /* Guarda el estado y la observación de la revisión documental mediante PATCH. */ consultarApi(
                          `/admin/documents/${review.id}`,
                          'PATCH',
                          { status, note },
                        ),
                      'Revisión guardada',
                    )
                  )
                    // Cierra o limpia review: null indica que ya no hay un elemento seleccionado
                    // para ese diálogo o resultado.
                    setReview(null);
                }}
              >
                {status === 'APROBADO' ? (
                  <Check size={16} />
                ) : status === 'RECHAZADO' ? (
                  <X size={16} />
                ) : null}
                {status === 'APROBADO'
                  ? 'Aprobar'
                  : status === 'RECHAZADO'
                    ? 'Rechazar'
                    : 'Pendiente'}
              </Boton>
            ))}
          </div>
        </Modal>
      )}
      {/* Este bloque solo aparece cuando existe el mensaje o elemento seleccionado; al volver a null se retira de la pantalla. */}
      {edit && (
        <Modal
          title="Editar usuario"
          onClose={() =>
            /* Retira el elemento seleccionado para cerrar el diálogo sin enviar otra operación al servidor. */ setEdit(
              null,
            )
          }
        >
          <MisDatosPersonales
            key={edit.id}
            user={edit}
            onDone={() =>
              /* Se ejecuta solo después de guardar correctamente y permite avanzar el flujo o cerrar la edición. */ setEdit(
                null,
              )
            }
          />
        </Modal>
      )}
      {/* Este bloque solo aparece cuando existe el mensaje o elemento seleccionado; al volver a null se retira de la pantalla. */}
      {toggle && (
        <Modal
          title={`${toggle.active ? 'Desactivar' : 'Activar'} cuenta`}
          onClose={() =>
            /* Retira el elemento seleccionado para cerrar el diálogo sin enviar otra operación al servidor. */ setToggle(
              null,
            )
          }
        >
          <p>
            La cuenta de {toggle.firstName} {toggle.lastName}{' '}
            {toggle.active
              ? 'perderá acceso al sistema y, si es furgonista, dejará de aparecer en las búsquedas.'
              : 'recuperará el acceso al sistema.'}
          </p>
          <div className="modal-actions">
            <Boton
              variant="secondary"
              onClick={() =>
                /* Cierra o limpia toggle: null indica que ya no hay un elemento seleccionado para ese diálogo o resultado. */ setToggle(
                  null,
                )
              }
            >
              Volver
            </Boton>
            <Boton
              disabled={busy}
              onClick={async () => /* Cambia la activación de la cuenta tras confirmar la acción administrativa. */ {
                // Solo cierra el diálogo o avanza al siguiente paso cuando run confirma que el
                // servidor guardó la operación.
                if (
                  await run(
                    () =>
                      // Cambia la activación de la cuenta tras confirmar la acción administrativa.
                      consultarApi(`/admin/users/${toggle.id}/active`, 'PATCH', {
                        active: !toggle.active,
                      }),
                    'Estado de la cuenta actualizado',
                  )
                )
                  // Cierra o limpia toggle: null indica que ya no hay un elemento seleccionado para
                  // ese diálogo o resultado.
                  setToggle(null);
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
// Devuelve el icono decorativo que acompaña la explicación de la revisión administrativa.
function ShieldText() {
  // Devuelve el árbol de componentes que React mostrará. Las expresiones entre llaves usan el
  // estado y los datos calculados arriba.
  return <FileCheck2 size={22} />;
}
