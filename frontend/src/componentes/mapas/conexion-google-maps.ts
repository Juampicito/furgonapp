/**
 * CARGA DE GOOGLE MAPS Y COMUNA. Comparte una única promesa de carga y extrae la comuna chilena de los componentes de dirección.
 */
let loading: Promise<void> | undefined;

/** Carga el script de Google una sola vez. Si la clave falla o pasan veinte segundos, rechaza la promesa y avisa a los mapas. */
export function cargarGoogleMaps(key: string): Promise<void> {
  if (loading) return loading;
  loading = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    const globals = window as unknown as Record<string, unknown>;
    const timer = window.setTimeout(() => fail(), 20000);
    const fail = () => {
      window.clearTimeout(timer);
      window.dispatchEvent(new Event('furgon-maps-error'));
      reject(
        new Error(
          'No se pudo conectar con Google Maps. Revisa la conexión y la configuración de la clave.',
        ),
      );
    };
    globals.gm_authFailure = fail;
    globals.furgonMapsReady = () => {
      window.clearTimeout(timer);
      resolve();
    };
    script.src = `https://maps.googleapis.com/maps/api/js?${new URLSearchParams({ key, v: 'weekly', language: 'es', region: 'CL', loading: 'async', callback: 'furgonMapsReady' })}`;
    script.async = true;
    script.onerror = fail;
    document.head.append(script);
  });
  return loading;
}

export type DireccionSeleccionada = {
  address: string;
  commune: string;
  region?: string;
  placeId: string;
  lat: number;
  lng: number;
};

/** Busca comuna en administrative_area_level_3; usa alternativas si faltan datos, sin confundir provincia o región. */
export function extraerComunaDeGoogle(components: google.maps.places.AddressComponent[]): string {
  // En Chile la comuna normalmente viene en administrative_area_level_3; no usar provincia ni región.
  for (const type of ['administrative_area_level_3', 'sublocality_level_1', 'locality']) {
    const component = components.find((part) => part.types.includes(type));
    if (component?.longText) return component.longText;
  }
  return '';
}
