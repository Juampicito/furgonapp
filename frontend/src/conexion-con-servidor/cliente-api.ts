/**
 * CONEXIÓN HTTP Y TOKEN. Todas las llamadas comunes a Spring pasan por consultarApi. Aquí se guarda el JWT por pestaña y se transforma el error del servidor.
 */
import type { AuthResponse, Role } from '@/datos/tipos-de-datos';
export const rutaPorRol: Record<Role, string> = {
  ADMIN: 'admin',
  FURGONISTA: 'furgonista',
  APODERADO: 'apoderado',
  COLEGIO: 'colegio',
};
export class ErrorApi extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}
/** Envía /api + path con el JWT de esta pestaña. Distingue JSON de FormData y convierte respuestas fallidas en ErrorApi. */
export async function consultarApi<T = void>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const token = typeof window !== 'undefined' ? sessionStorage.getItem('furgon-token') : null;
  const isForm = body instanceof FormData;
  const response = await fetch(`/api${path}`, {
    method,
    headers: {
      ...(token && !path.startsWith('/auth/') ? { Authorization: `Bearer ${token}` } : {}),
      ...(!isForm && body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    cache: 'no-store',
  });
  if (!response.ok) {
    const error: { message?: string; errors?: string[] } = await response.json().catch(() => ({}));
    throw new ErrorApi(
      error.errors?.join(' · ') ||
        error.message ||
        (response.status === 401
          ? 'Tu sesión expiró. Vuelve a ingresar.'
          : 'No se pudo completar la operación.'),
      response.status,
    );
  }
  const text = await response.text();
  return text ? (JSON.parse(text) as T) : (undefined as T);
}
/** Intercambia correo y contraseña por un JWT y devuelve la ruta correspondiente al rol; la pantalla hace la redirección. */
export async function iniciarSesion(email: string, password: string) {
  const data = await consultarApi<AuthResponse>('/auth/login', 'POST', { email: email.trim(), password });
  sessionStorage.setItem('furgon-token', data.token);
  return rutaPorRol[data.user.role];
}
/** Registra la cuenta, conserva su JWT por pestaña y devuelve el panel de su rol. */
export async function registrarCuenta(body: {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role: Exclude<Role, 'ADMIN'>;
}) {
  const data = await consultarApi<AuthResponse>('/auth/register', 'POST', {
    ...body,
    email: body.email.trim(),
  });
  sessionStorage.setItem('furgon-token', data.token);
  return rutaPorRol[data.user.role];
}
/** Borra el token de esta pestaña y vuelve al acceso; no revoca copias del token en otros lugares. */
export function cerrarSesion() {
  sessionStorage.removeItem('furgon-token');
  window.location.href = '/';
}
/** Envía una fotografía o logo público y devuelve su UUID para asociarlo al formulario. */
export async function subirImagen(file: File) {
  const data = new FormData();
  data.append('file', file);
  return (await consultarApi<{ id: string }>('/media', 'POST', data)).id;
}
/** Pide el archivo con autenticación y genera una descarga temporal; libera después la URL del blob. */
export async function descargarDocumento(id: string, filename: string) {
  const response = await fetch(`/api/documents/${id}/content`, {
    headers: { Authorization: `Bearer ${sessionStorage.getItem('furgon-token')}` },
  });
  if (!response.ok) throw new Error('No se pudo descargar el documento.');
  const url = URL.createObjectURL(await response.blob());
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
