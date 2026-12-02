'use client';

/**
 * NOTIFICACIONES INTERNAS. Lista avisos y permite marcarlos leídos. No son notificaciones push del teléfono.
 */

import { Bell } from 'lucide-react';
import { useDatosDeSesion } from '@/componentes/sesion/datos-de-mi-sesion';
import { Boton, EstadoVacio } from '@/componentes/controles/botones-formularios-y-modales';
import { consultarApi } from '@/conexion-con-servidor/cliente-api';
import { formatearFecha } from '@/utilidades/formatos-y-colores';

export function MisNotificaciones() {
  const { data, run, busy } = useDatosDeSesion();
  return (
    <>
      {!data.notifications.length ? (
        <EstadoVacio title="No tienes notificaciones">
          Las novedades de tus solicitudes aparecerán aquí.
        </EstadoVacio>
      ) : (
        <div className="notification-list">
          {[...data.notifications]
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
            .map((n) => (
              <article className={`panel notification-card ${!n.read ? 'unread' : ''}`} key={n.id}>
                <span className="small-icon">
                  <Bell size={21} />
                </span>
                <div>
                  <h3>{n.title}</h3>
                  <p>{n.message}</p>
                  <small>{formatearFecha(n.createdAt)}</small>
                </div>
                {!n.read && (
                  <Boton
                    variant="secondary"
                    disabled={busy}
                    onClick={() =>
                      run(() => consultarApi(`/notifications/${n.id}/read`, 'POST'), 'Notificación leída')
                    }
                  >
                    Marcar leída
                  </Boton>
                )}
              </article>
            ))}
        </div>
      )}
    </>
  );
}
