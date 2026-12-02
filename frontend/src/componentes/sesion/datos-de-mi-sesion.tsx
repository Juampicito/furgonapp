'use client';

/**
 * DATOS COMPARTIDOS DE LA SESIÓN. Carga /workspace, corrige el panel según el rol y actualiza datos y mensajes tras una operación.
 */
import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { consultarApi, ErrorApi, cerrarSesion, rutaPorRol } from '@/conexion-con-servidor/cliente-api';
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
const Context = createContext<ContextoDatosDeSesion | null>(null);
/** Permite a las pantallas acceder a data, refresh, run y busy del proveedor de sesión. */
export function useDatosDeSesion() {
  const context = useContext(Context);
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
  const [data, setData] = useState<Workspace | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ text: string; error: boolean } | null>(null);
  const refresh = useCallback(async () => {
    // El rol que devuelve el servidor determina el panel; la URL no otorga permisos.
    const next = await consultarApi<Workspace>('/workspace');
    if (rutaPorRol[next.user.role] !== rolePath) {
      window.location.replace(`/${rutaPorRol[next.user.role]}`);
      return;
    }
    setData(next);
    setError('');
  }, [rolePath]);
  useEffect(() => {
    refresh().catch((e) => {
      if (e instanceof ErrorApi && (e.status === 401 || e.status === 403)) cerrarSesion();
      else setError(e.message);
    });
  }, [refresh]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 7000);
    return () => clearTimeout(timer);
  }, [toast]);
  const run = async (job: () => Promise<unknown>, success = 'Cambios guardados') => {
    if (busy) return false;
    setBusy(true);
    try {
      await job(); // Primero guardar; solo después consultar el nuevo estado del panel.
      await refresh();
      setToast({ text: success, error: false });
      return true;
    } catch (e) {
      setToast({ text: e instanceof Error ? e.message : 'Ocurrió un error.', error: true });
      if (e instanceof ErrorApi && e.status === 401) setError(e.message);
      return false;
    } finally {
      setBusy(false);
    }
  };
  if (error)
    return (
      <main className="connection-state">
        <h1>No pudimos abrir tu espacio</h1>
        <p>{error}</p>
        <p>Comprueba que el backend esté iniciado.</p>
        <button
          className="button primary"
          onClick={() => refresh().catch((e) => setError(e.message))}
        >
          Reintentar
        </button>
        <button className="button secondary" onClick={cerrarSesion}>
          Volver al acceso
        </button>
      </main>
    );
  if (!data)
    return (
      <div className="loading" aria-label="Cargando panel">
        <div className="skeleton" />
        <div className="skeleton" />
        <div className="skeleton" />
        <p>Preparando tu espacio…</p>
      </div>
    );
  return (
    <Context.Provider value={{ data, refresh, run, busy }}>
      {children}
      {toast && (
        <div
          role={toast.error ? 'alert' : 'status'}
          className={`toast ${toast.error ? 'error' : ''}`}
        >
          {toast.text}
          <button aria-label="Cerrar mensaje" onClick={() => setToast(null)}>
            ×
          </button>
        </div>
      )}
    </Context.Provider>
  );
}
