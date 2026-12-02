'use client';

/**
 * DATOS COMPARTIDOS DE LA SESIÓN. Carga /workspace, corrige el panel según el rol y actualiza datos y mensajes tras una operación.
 */
import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import {
  consultarApi,
  ErrorApi,
  cerrarSesion,
  rutaPorRol,
} from '@/conexion-con-servidor/cliente-api';
import type { Workspace } from '@/datos/tipos-de-datos';
interface ContextoDatosDeSesion {
  /** Datos del panel ya filtrados por el servidor para esta cuenta. */
  data: Workspace;
  /** Vuelve a consultar GET /api/workspace. */
  refresh: () => Promise<void>;
  /** Ejecuta una petición, recarga datos y muestra el resultado; false indica un error. */
  run: (job: () => Promise<unknown>, success?: string) => Promise<boolean>;
  /** Deshabilita acciones mientras se está guardando. */
  busy: boolean;
}
// Crea el contexto compartido; null permite detectar un hook usado fuera de su proveedor.
const Context = createContext<ContextoDatosDeSesion | null>(null);
/** Permite a las pantallas acceder a data, refresh, run y busy del proveedor de sesión. */
export function useDatosDeSesion() {
  // Lee la instancia más cercana del proveedor de sesión mediante useContext.
  const context = useContext(Context);
  // Detecta una pantalla montada sin el proveedor requerido y falla con un mensaje de programación
  // claro.
  if (!context) throw new Error('Workspace requerido');
  return context;
}
/** Carga datos del rol y coordina operaciones, actualización del panel y avisos de éxito/error. */
export function ProveedorDatosDeSesion({
  rolePath,
  children,
}: {
  rolePath: string;
  children: ReactNode;
}) {
  // data guarda datos del panel que devolvió el servidor; setData lo cambia y hace que React vuelva
  // a mostrar el componente con ese valor.
  const [data, setData] = useState<Workspace | null>(null);
  // error guarda mensaje de error que se mostrará en pantalla; setError lo cambia y hace que React
  // vuelva a mostrar el componente con ese valor.
  const [error, setError] = useState('');
  // busy guarda si hay una operación en curso, para deshabilitar acciones; setBusy lo cambia y hace
  // que React vuelva a mostrar el componente con ese valor.
  const [busy, setBusy] = useState(false);
  // toast guarda mensaje temporal de éxito o error; setToast lo cambia y hace que React vuelva a
  // mostrar el componente con ese valor.
  const [toast, setToast] = useState<{ text: string; error: boolean } | null>(null);
  // Conserva la identidad de esta función mientras no cambien sus dependencias, para no repetir
  // efectos innecesariamente.
  const refresh = useCallback(async () => {
    // El rol que devuelve el servidor determina el panel; la URL no otorga permisos.
    // Solicita todos los datos visibles para el rol de esta cuenta mediante GET /api/workspace.
    const next = await consultarApi<Workspace>('/workspace');
    // Si la URL no corresponde al rol autenticado, redirige al panel correcto antes de guardar sus
    // datos en el contexto.
    if (rutaPorRol[next.user.role] !== rolePath) {
      // Navega a la pantalla de destino. replace sustituye la entrada del historial; assign/href
      // permiten volver atrás.
      window.location.replace(`/${rutaPorRol[next.user.role]}`);
      return;
    }
    // Actualiza datos del panel que devolvió el servidor y React vuelve a mostrar el componente con
    // el nuevo valor.
    setData(next);
    // Limpia el error anterior antes de probar nuevamente.
    setError('');
  }, [rolePath]);
  // Al montar o cambiar la función refresh, carga el panel. Un 401/403 inicial vuelve al acceso;
  // otros errores se muestran con opción de reintentar.
  useEffect(() => {
    refresh().catch(
      (
        e,
      ) => /* Captura el rechazo de la promesa y ejecuta la alternativa indicada para comunicar o conservar el error. */ {
        if (e instanceof ErrorApi && (e.status === 401 || e.status === 403)) cerrarSesion();
        else
          /* Conserva el mensaje de error para mostrarlo en el aviso de la pantalla. */ setError(
            e.message,
          );
      },
    );
  }, [refresh]);
  // Cada mensaje temporal crea un temporizador de siete segundos; la limpieza cancela el anterior
  // al cambiar el mensaje o desmontar.
  useEffect(() => {
    // Sin mensaje temporal no hace falta crear un temporizador para ocultarlo.
    if (!toast) return;
    const timer = setTimeout(
      () =>
        /* Acción diferida del temporizador; su tiempo se expresa en milisegundos. */ setToast(
          null,
        ),
      7000,
    );
    // Esta función es la limpieza del efecto: cancela recursos o eventos antes de desmontar o
    // ejecutar de nuevo el efecto.
    return () => clearTimeout(timer);
  }, [toast]);
  // Ejecuta job, recarga /workspace y comunica éxito. Si falla, muestra error y devuelve false;
  // finally libera busy en ambos casos.
  const run = async (job: () => Promise<unknown>, success = 'Cambios guardados') => {
    // Evita iniciar otra operación desde run mientras el componente ya está ocupado.
    if (busy) return false;
    // Bloquea temporalmente las acciones para no enviar otra petición mientras esta sigue en curso.
    setBusy(true);
    try {
      // job es la función recibida de la pantalla. await espera a que termine la petición antes de
      // recargar los datos; no congela el navegador.
      await job(); // Primero guardar; solo después consultar el nuevo estado del panel.
      // Vuelve a consultar el servidor después del guardado para que cupos, estados, listas y
      // mensajes reflejen el resultado real de la operación.
      await refresh();
      // Actualiza mensaje temporal de éxito o error y React vuelve a mostrar el componente con el
      // nuevo valor.
      setToast({ text: success, error: false });
      return true;
    } catch (e) {
      // Actualiza mensaje temporal de éxito o error y React vuelve a mostrar el componente con el
      // nuevo valor.
      setToast({ text: e instanceof Error ? e.message : 'Ocurrió un error.', error: true });
      if (e instanceof ErrorApi && e.status === 401)
        /* Conserva el mensaje de error para mostrarlo en el aviso de la pantalla. */ setError(
          e.message,
        );
      return false;
      // finally se ejecuta tanto con éxito como con error; aquí garantiza que busy vuelva a false y
      // no queden los controles bloqueados.
    } finally {
      // Vuelve a habilitar las acciones al terminar o fallar la operación.
      setBusy(false);
    }
  };
  // Muestra el estado de error de conexión o sesión en lugar del panel normal.
  if (error)
    // Devuelve el árbol de componentes que React mostrará. Las expresiones entre llaves usan el
    // estado y los datos calculados arriba.
    return (
      <main className="connection-state">
        <h1>No pudimos abrir tu espacio</h1>
        <p>{error}</p>
        <p>Comprueba que el backend esté iniciado.</p>
        <button
          className="button primary"
          onClick={() =>
            /* Conserva el mensaje de error para mostrarlo en el aviso de la pantalla. */ refresh().catch(
              (e) =>
                /* Captura el rechazo de la promesa y ejecuta la alternativa indicada para comunicar o conservar el error. */ setError(
                  e.message,
                ),
            )
          }
        >
          Reintentar
        </button>
        <button className="button secondary" onClick={cerrarSesion}>
          Volver al acceso
        </button>
      </main>
    );
  // Mientras no llega el panel, devuelve los indicadores de carga y evita leer campos de un valor
  // nulo.
  if (!data)
    // Devuelve el árbol de componentes que React mostrará. Las expresiones entre llaves usan el
    // estado y los datos calculados arriba.
    return (
      <div className="loading" aria-label="Cargando panel">
        <div className="skeleton" />
        <div className="skeleton" />
        <div className="skeleton" />
        <p>Preparando tu espacio…</p>
      </div>
    );
  // Devuelve el árbol de componentes que React mostrará. Las expresiones entre llaves usan el
  // estado y los datos calculados arriba.
  return (
    <Context.Provider value={{ data, refresh, run, busy }}>
      {children}
      {/* Este bloque solo aparece cuando existe el mensaje o elemento seleccionado; al volver a null se retira de la pantalla. */}
      {toast && (
        <div
          role={toast.error ? 'alert' : 'status'}
          className={`toast ${toast.error ? 'error' : ''}`}
        >
          {toast.text}
          <button
            aria-label="Cerrar mensaje"
            onClick={() =>
              /* Cierra o limpia toast: null indica que ya no hay un elemento seleccionado para ese diálogo o resultado. */ setToast(
                null,
              )
            }
          >
            ×
          </button>
        </div>
      )}
    </Context.Provider>
  );
}
