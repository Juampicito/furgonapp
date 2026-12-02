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
    // Reutiliza el comportamiento de Error para almacenar el mensaje. La propiedad status conserva
    // además el código HTTP recibido.
    super(message);
  }
}
/** Envía /api + path con el JWT de esta pestaña. Distingue JSON de FormData y convierte respuestas fallidas en ErrorApi. */
// T describe para TypeScript la respuesta esperada y Promise<T> el resultado pendiente. Es tipado
// del cliente: no valida por sí mismo el JSON recibido en ejecución.
export async function consultarApi<T = void>(
  path: string,
  method = 'GET',
  body?: unknown,
): Promise<T> {
  // Busca el JWT guardado en esta pestaña; en renderizado del servidor no existe window ni
  // sessionStorage.
  const token = typeof window !== 'undefined' ? sessionStorage.getItem('furgon-token') : null;
  // Distingue FormData de JSON: con archivos el navegador debe calcular el Content-Type y su
  // boundary.
  const isForm = body instanceof FormData;
  // Espera la respuesta HTTP; recibirla no implica éxito, por eso luego se comprueba response.ok.
  const response = await fetch(`/api${path}`, {
    method,
    headers: {
      // El operador ... agrega Authorization solo si hay token y la ruta no es de autenticación.
      // Los tres puntos copian las propiedades del objeto elegido.
      ...(token && !path.startsWith('/auth/') ? { Authorization: `Bearer ${token}` } : {}),
      // Agrega Content-Type: application/json solo al enviar un cuerpo JSON. En multipart, el
      // navegador agrega su propio separador boundary.
      ...(!isForm && body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    // Sin body no envía contenido; FormData se transmite directamente; cualquier otro cuerpo se
    // serializa a JSON con JSON.stringify.
    body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    // Pide una respuesta sin reutilizar caché HTTP para no mostrar datos antiguos del panel o de
    // una operación.
    cache: 'no-store',
  });
  // Un HTTP fuera de 200–299 se trata como error antes de intentar usar la respuesta como si
  // hubiera sido exitosa.
  if (!response.ok) {
    // Intenta leer el detalle de error JSON; si el cuerpo no es JSON usa un objeto vacío como
    // alternativa.
    const error: {
      /* message: mensaje legible del aviso o error. */ message?: string;
      errors?: string[];
    } = await response
      .json()
      .catch(
        () => /* Si el cuerpo de error no puede leerse como JSON, usa un objeto vacío para construir después un mensaje alternativo. */ ({}),
      );
    throw new ErrorApi(
      // ?. evita acceder a una lista ausente. || elige el primer texto disponible: errores por
      // campo, mensaje del servidor o explicación alternativa.
      error.errors?.join(' · ') ||
        error.message ||
        (response.status === 401
          ? 'Tu sesión expiró. Vuelve a ingresar.'
          : 'No se pudo completar la operación.'),
      response.status,
    );
  }
  // Lee el cuerpo como texto primero para admitir también respuestas exitosas sin contenido.
  const text = await response.text();
  // Si hay cuerpo JSON lo convierte al tipo esperado; una respuesta vacía se representa como
  // undefined.
  return text ? (JSON.parse(text) as T) : (undefined as T);
}
/** Intercambia correo y contraseña por un JWT y devuelve la ruta correspondiente al rol; la pantalla hace la redirección. */
export async function iniciarSesion(email: string, password: string) {
  // Comprueba el correo y contraseña contra el servidor y obtiene la sesión de la cuenta.
  const data = await consultarApi<AuthResponse>('/auth/login', 'POST', {
    email: email.trim(),
    password,
  });
  // Guarda el JWT solo en esta pestaña; las siguientes peticiones lo enviarán en la cabecera
  // Authorization.
  sessionStorage.setItem('furgon-token', data.token);
  // Devuelve la ruta del rol de la cuenta; la pantalla de acceso usará ese texto para navegar al
  // panel.
  return rutaPorRol[data.user.role];
}
/** Registra la cuenta, conserva su JWT por pestaña y devuelve el panel de su rol. */
export async function registrarCuenta(body: {
  // email: correo electrónico.
  email: string;
  // password: contraseña recibida; aún no es un hash.
  password: string;
  // firstName: nombres del usuario.
  firstName: string;
  // lastName: apellidos del usuario.
  lastName: string;
  // role: rol de acceso.
  role: Exclude<Role, 'ADMIN'>;
}) {
  // Envía el registro al servidor; allí se comprueban el rol, la contraseña y el correo único.
  const data = await consultarApi<AuthResponse>('/auth/register', 'POST', {
    ...body,
    email: body.email.trim(),
  });
  // Guarda el JWT solo en esta pestaña; las siguientes peticiones lo enviarán en la cabecera
  // Authorization.
  sessionStorage.setItem('furgon-token', data.token);
  // Devuelve la ruta del rol de la cuenta; la pantalla de acceso usará ese texto para navegar al
  // panel.
  return rutaPorRol[data.user.role];
}
/** Borra el token de esta pestaña y vuelve al acceso; no revoca copias del token en otros lugares. */
export function cerrarSesion() {
  // Elimina el JWT de esta pestaña; no revoca por sí solo otras copias del mismo token.
  sessionStorage.removeItem('furgon-token');
  // Navega a la pantalla de destino. replace sustituye la entrada del historial; assign/href
  // permiten volver atrás.
  window.location.href = '/';
}
/** Envía una fotografía o logo público y devuelve su UUID para asociarlo al formulario. */
export async function subirImagen(file: File) {
  // Prepara el contenedor multipart que transporta el archivo con su nombre de campo.
  const data = new FormData();
  // Añade el archivo al campo multipart file, el nombre que espera el endpoint de subida.
  data.append('file', file);
  return (
    await consultarApi<{ /* id: identificador único UUID del registro. */ id: string }>(
      '/media',
      'POST',
      data,
    )
  ).id;
}
/** Pide el archivo con autenticación y genera una descarga temporal; libera después la URL del blob. */
export async function descargarDocumento(id: string, filename: string) {
  // Descarga el documento enviando el JWT; el endpoint comprueba quién puede leer sus bytes.
  const response = await fetch(`/api/documents/${id}/content`, {
    headers: { Authorization: `Bearer ${sessionStorage.getItem('furgon-token')}` },
  });
  // Un HTTP fuera de 200–299 se trata como error antes de intentar usar la respuesta como si
  // hubiera sido exitosa.
  if (!response.ok) throw new Error('No se pudo descargar el documento.');
  // Crea una URL temporal en memoria para descargar el blob; luego debe revocarse para liberar
  // recursos.
  const url = URL.createObjectURL(await response.blob());
  // Crea un enlace de descarga temporal, sin tener que navegar fuera de la aplicación.
  const a = document.createElement('a');
  // Apunta el enlace a la URL temporal del contenido descargado.
  a.href = url;
  // Define el nombre de archivo que sugerirá la descarga en el navegador.
  a.download = filename;
  // Simula el clic del enlace para iniciar la descarga con el nombre indicado en download.
  a.click();
  // Actualiza timeout y React vuelve a mostrar el componente con el nuevo valor.
  setTimeout(
    () =>
      /* Acción diferida del temporizador; su tiempo se expresa en milisegundos. */ URL.revokeObjectURL(
        url,
      ),
    1000,
  );
}
