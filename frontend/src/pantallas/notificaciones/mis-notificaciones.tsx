'use client';

/**
 * NOTIFICACIONES INTERNAS. Lista avisos y permite marcarlos leídos. No son notificaciones push del teléfono.
 */

import { Bell } from 'lucide-react';
import { useDatosDeSesion } from '@/componentes/sesion/datos-de-mi-sesion';
import { Boton, EstadoVacio } from '@/componentes/controles/botones-formularios-y-modales';
import { consultarApi } from '@/conexion-con-servidor/cliente-api';
import { formatearFecha } from '@/utilidades/formatos-y-colores';

// Muestra los avisos internos ordenados y permite marcarlos leídos mediante el endpoint del
// destinatario.
export function MisNotificaciones() {
  // Obtiene data (panel del servidor), run (guardar y recargar) y busy (operación en curso) del
  // contexto compartido de esta pestaña.
  const { data, run, busy } = useDatosDeSesion();
  // Devuelve el árbol de componentes que React mostrará. Las expresiones entre llaves usan el
  // estado y los datos calculados arriba.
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
                      // Marca el aviso como leído; el servidor comprueba que la cuenta sea
                      // destinataria o ADMIN.
                      run(
                        () =>
                          /* Marca el aviso como leído; el servidor comprueba que la cuenta sea destinataria o ADMIN. */ consultarApi(
                            `/notifications/${n.id}/read`,
                            'POST',
                          ),
                        'Notificación leída',
                      )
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
