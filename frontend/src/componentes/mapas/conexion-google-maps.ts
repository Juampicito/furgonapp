/**
 * CARGA DE GOOGLE MAPS Y COMUNA. Comparte una única promesa de carga y extrae la comuna chilena de los componentes de dirección.
 */
// Conserva una única promesa entre llamadas. Una promesa rechazada también se reutiliza mientras no
// se recargue el módulo.
let loading: Promise<void> | undefined;

/** Carga el script de Google una sola vez. Si la clave falla o pasan veinte segundos, rechaza la promesa y avisa a los mapas. */
export function cargarGoogleMaps(key: string): Promise<void> {
  // Si Google ya está cargándose, reutiliza la misma promesa para no insertar scripts duplicados.
  if (loading)
    /* Devuelve la promesa compartida, que termina cuando Google ejecuta el callback o comunica un fallo. */ return loading;
  // Crea y conserva la promesa de carga compartida; resolve la completará al cargar Google y reject
  // la rechazará si falla.
  loading = new Promise<void>((resolve, reject) => {
    // Crea la etiqueta del script en memoria; la descarga empieza cuando se añade al documento.
    const script = document.createElement('script');
    // La doble conversión de tipos permite registrar nombres de callback en window; no modifica ni
    // valida el objeto en ejecución.
    const globals = window as unknown as Record<string, unknown>;
    // Programa el fallo si Google no responde en 20.000 ms. fail puede declararse después porque el
    // callback se ejecuta más tarde.
    const timer = window.setTimeout(
      () => /* Acción diferida del temporizador; su tiempo se expresa en milisegundos. */ fail(),
      20000,
    );
    // Informa un fallo de carga o autorización de Google e impide tratar el mapa como disponible.
    const fail = () => {
      // Cancela el tiempo de espera porque la carga ya terminó o falló de forma explícita.
      window.clearTimeout(timer);
      window.dispatchEvent(new Event('furgon-maps-error'));
      reject(
        new Error(
          'No se pudo conectar con Google Maps. Revisa la conexión y la configuración de la clave.',
        ),
      );
    };
    // Google llama a este callback global si falla la autorización de la clave; todas las pantallas
    // del mapa reciben el evento de error.
    globals.gm_authFailure = fail;
    // Define el callback de carga correcta. Su nombre coincide con callback=furgonMapsReady en la
    // URL del script.
    globals.furgonMapsReady = () => {
      // Cancela el tiempo de espera porque la carga ya terminó o falló de forma explícita.
      window.clearTimeout(timer);
      resolve();
    };
    // Construye la URL de Google con clave de navegador, idioma español, región Chile y nombre del
    // callback de carga.
    script.src = `https://maps.googleapis.com/maps/api/js?${new URLSearchParams({ key, v: 'weekly', language: 'es', region: 'CL', loading: 'async', callback: 'furgonMapsReady' })}`;
    // Permite que el navegador descargue el script sin bloquear el análisis del resto de la página.
    script.async = true;
    // Un error de red al descargar el script también rechaza la misma promesa y avisa a las
    // pantallas.
    script.onerror = fail;
    // Inserta el script de Google en el documento; sus callbacks resolverán o rechazarán la promesa
    // compartida.
    document.head.append(script);
  });
  // Devuelve la promesa compartida, que termina cuando Google ejecuta el callback o comunica un
  // fallo.
  return loading;
}

export type DireccionSeleccionada = {
  // address: dirección escrita.
  address: string;
  // commune: comuna.
  commune: string;
  // region: región.
  region?: string;
  // placeId: identificador del lugar confirmado en Google Places.
  placeId: string;
  lat: number;
  lng: number;
};

/** Busca comuna en administrative_area_level_3; usa alternativas si faltan datos, sin confundir provincia o región. */
export function extraerComunaDeGoogle(components: google.maps.places.AddressComponent[]): string {
  // En Chile la comuna normalmente viene en administrative_area_level_3; no usar provincia ni
  // región.
  // Busca primero la comuna administrativa, luego sublocalidad y localidad si falta ese dato. No
  // toma provincia ni región como comuna.
  for (const type of ['administrative_area_level_3', 'sublocality_level_1', 'locality']) {
    const component = components.find((part) => part.types.includes(type));
    if (component?.longText) return component.longText;
  }
  // Si Google no entregó ninguno de esos componentes, devuelve texto vacío para que no se confirme
  // una dirección incompleta.
  return '';
}
