'use client';

/**
 * SELECCIONAR DOMICILIO EN GOOGLE PLACES. Devuelve dirección, comuna, Place ID y coordenadas; escribir sin elegir una sugerencia no confirma la ubicación.
 */
import { useEffect, useRef, useState } from 'react';
import { MapPin } from 'lucide-react';
import {
  extraerComunaDeGoogle,
  cargarGoogleMaps,
  type DireccionSeleccionada,
} from '@/componentes/mapas/conexion-google-maps';

export function SeleccionarDireccionEnMapa({
  onChange,
  label = 'Dirección de recogida',
  initialLocation = null,
}: {
  onChange: (location: DireccionSeleccionada | null) => void;
  label?: string;
  initialLocation?: DireccionSeleccionada | null;
}) {
  // Referencia persistente a copia de la ubicación inicial que se usa al montar el mapa; modificar
  // current no vuelve a dibujar React por sí solo.
  const initial = useRef(initialLocation);
  // Referencia persistente a contenedor HTML del autocompletado de Google; modificar current no
  // vuelve a dibujar React por sí solo.
  const inputHost = useRef<HTMLDivElement>(null);
  // Referencia persistente a contenedor HTML del mapa de dirección; modificar current no vuelve a
  // dibujar React por sí solo.
  const mapHost = useRef<HTMLDivElement>(null);
  // Referencia persistente a última función onChange recibida, para que los eventos no conserven
  // una versión antigua; modificar current no vuelve a dibujar React por sí solo.
  const change = useRef(onChange);
  change.current = onChange;
  // status guarda mensaje del progreso de la selección de dirección; setStatus lo cambia y hace que
  // React vuelva a mostrar el componente con ese valor.
  const [status, setStatus] = useState('Cargando Google Maps…');
  // ready guarda si se creó correctamente el buscador y mapa de Google; setReady lo cambia y hace
  // que React vuelva a mostrar el componente con ese valor.
  const [ready, setReady] = useState(false);
  // location guarda dirección y coordenadas confirmadas en Google; setLocation lo cambia y hace que
  // React vuelva a mostrar el componente con ese valor.
  const [location, setLocation] = useState<DireccionSeleccionada | null>(initialLocation);
  // error guarda mensaje de error que se mostrará en pantalla; setError lo cambia y hace que React
  // vuelva a mostrar el componente con ese valor.
  const [error, setError] = useState('');

  // Monta autocompletado, mapa y marcador. La limpieza invalida respuestas pendientes y quita el
  // widget y sus referencias al desmontar.
  useEffect(() => {
    // Marca si el componente ya se desmontó; las respuestas asíncronas comprueban esta bandera
    // antes de cambiar su estado.
    let disposed = false;
    // Identifica esta operación asíncrona; permite descartar una respuesta si entretanto cambió la
    // dirección o se desmontó el componente.
    let sequence = 0;
    let widget: google.maps.places.PlaceAutocompleteElement | undefined;
    let marker: google.maps.marker.AdvancedMarkerElement | undefined;
    // Invalida la dirección confirmada, oculta su marcador e incrementa la secuencia para descartar
    // respuestas antiguas de Google.
    const invalidate = () => {
      // Invalida las respuestas pendientes: una búsqueda iniciada con la versión anterior ya no
      // puede sustituir los resultados actuales.
      sequence++;
      // Cierra o limpia location: null indica que ya no hay un elemento seleccionado para ese
      // diálogo o resultado.
      setLocation(null);
      // Notifica al formulario padre el valor nuevo usando la versión más reciente de onChange
      // conservada en el ref.
      change.current(null);
      if (marker)
        /* Retira el marcador del mapa para no conservar una dirección que dejó de ser válida. */ marker.map =
          null;
    };
    // Invalida la dirección seleccionada y muestra un error si Google rechaza la clave o la carga
    // del servicio.
    const authFailure = () => {
      invalidate();
      // Conserva el mensaje de error para mostrarlo en el aviso de la pantalla.
      setError(
        'Google Maps no está disponible. Revisa la conexión, la clave y las APIs habilitadas.',
      );
    };
    // Registra la reacción al evento indicado; el efecto deberá retirarla al desmontarse para
    // evitar suscripciones sobrantes.
    window.addEventListener('furgon-maps-error', authFailure);
    // Carga las librerías de Google, construye el mapa y conecta la selección de una sugerencia con
    // dirección, comuna y coordenadas.
    async function setup() {
      try {
        // Espera la respuesta HTTP; recibirla no implica éxito, por eso luego se comprueba
        // response.ok.
        const response = await fetch('/maps-config');
        // Un HTTP fuera de 200–299 se trata como error antes de intentar usar la respuesta como si
        // hubiera sido exitosa.
        if (!response.ok) throw new Error('No se pudo cargar la configuración del mapa.');
        const { key } = await response.json();
        // Ignora esta respuesta si llegó después de cambiar la dirección o de desmontar el
        // componente.
        if (disposed) return;
        // Sin clave pública configurada no intenta crear el mapa; deja una explicación y la
        // selección queda pendiente.
        if (!key) {
          // Actualiza mensaje del progreso de la selección de dirección y React vuelve a mostrar el
          // componente con el nuevo valor.
          setStatus('Google Maps pendiente de activación. Falta configurar la clave del servicio.');
          return;
        }
        await cargarGoogleMaps(key);
        const [{ Map }, { PlaceAutocompleteElement }, { AdvancedMarkerElement }] =
          await Promise.all([
            google.maps.importLibrary('maps') as Promise<google.maps.MapsLibrary>,
            google.maps.importLibrary('places') as Promise<google.maps.PlacesLibrary>,
            google.maps.importLibrary('marker') as Promise<google.maps.MarkerLibrary>,
          ]);
        // Ignora esta respuesta si llegó después de cambiar la dirección o de desmontar el
        // componente.
        if (disposed || !mapHost.current || !inputHost.current) return;
        // Crea el mapa de Google sobre el contenedor HTML y configura centro, zoom y controles.
        const map = new Map(mapHost.current, {
          center: initial.current ?? { lat: -33.4489, lng: -70.6693 },
          zoom: initial.current ? 17 : 11,
          mapId: 'DEMO_MAP_ID',
          mapTypeControl: false,
          streetViewControl: false,
          gestureHandling: 'cooperative',
        });
        marker = new AdvancedMarkerElement({ title: label });
        if (initial.current) {
          marker.position = initial.current;
          marker.map = map;
        }
        widget = new PlaceAutocompleteElement({ includedRegionCodes: ['cl'] });
        widget.placeholder = 'Escribe calle, número y comuna';
        widget.setAttribute('aria-label', label);
        // Registra la reacción al evento indicado; el efecto deberá retirarla al desmontarse para
        // evitar suscripciones sobrantes.
        widget.addEventListener('input', invalidate);
        // Registra la reacción al evento indicado; el efecto deberá retirarla al desmontarse para
        // evitar suscripciones sobrantes.
        widget.addEventListener(
          'gmp-error',
          () => /* Reacción al evento del mapa o del navegador; usa los valores vigentes y se retira al limpiar el efecto. */ {
            invalidate();
            // Conserva el mensaje de error para mostrarlo en el aviso de la pantalla.
            setError(
              'Google no pudo buscar la dirección. Revisa la conexión o inténtalo de nuevo.',
            );
          },
        );
        // Registra la reacción al evento indicado; el efecto deberá retirarla al desmontarse para
        // evitar suscripciones sobrantes.
        widget.addEventListener(
          'gmp-select',
          async (
            event,
          ) => /* Reacción al evento del mapa o del navegador; usa los valores vigentes y se retira al limpiar el efecto. */ {
            invalidate();
            // Identifica esta operación asíncrona; permite descartar una respuesta si entretanto
            // cambió la dirección o se desmontó el componente.
            const request = sequence;
            // Limpia el error anterior antes de probar nuevamente.
            setError('');
            // Actualiza mensaje del progreso de la selección de dirección y React vuelve a mostrar el
            // componente con el nuevo valor.
            setStatus('Buscando la dirección seleccionada…');
            try {
              const place = (
                event as google.maps.places.PlacePredictionSelectEvent
              ).placePrediction.toPlace();
              await place.fetchFields({
                fields: ['formattedAddress', 'location', 'addressComponents'],
              });
              // Ignora esta respuesta si llegó después de cambiar la dirección o de desmontar el
              // componente.
              if (disposed || request !== sequence) return;
              const commune = extraerComunaDeGoogle(place.addressComponents || []);
              if (!place.location || !place.formattedAddress || !commune)
                throw new Error(
                  'Selecciona una dirección más completa, con calle, número y comuna.',
                );
              const pickup = {
                address: place.formattedAddress,
                commune,
                region:
                  place.addressComponents?.find((part) =>
                    part.types.includes('administrative_area_level_1'),
                  )?.longText || undefined,
                placeId: place.id,
                ...place.location.toJSON(),
              };
              marker!.position = place.location;
              marker!.map = map;
              // Centra el mapa en las coordenadas que acaba de confirmar o seleccionar el usuario.
              map.setCenter(place.location);
              // Ajusta el nivel de acercamiento del mapa para mostrar el punto seleccionado.
              map.setZoom(17);
              // Actualiza dirección y coordenadas confirmadas en Google y React vuelve a mostrar el
              // componente con el nuevo valor.
              setLocation(pickup);
              // Notifica al formulario padre el valor nuevo usando la versión más reciente de
              // onChange conservada en el ref.
              change.current(pickup);
              // Actualiza mensaje del progreso de la selección de dirección y React vuelve a mostrar
              // el componente con el nuevo valor.
              setStatus('Dirección seleccionada en Google Maps');
            } catch (failure) {
              // Ignora esta respuesta si llegó después de cambiar la dirección o de desmontar el
              // componente.
              if (!disposed && request === sequence)
                // Conserva el mensaje de error para mostrarlo en el aviso de la pantalla.
                setError(
                  failure instanceof Error ? failure.message : 'No se pudo obtener la dirección.',
                );
            }
          },
        );
        // Monta el elemento de autocompletado creado por Google en el contenedor que React reservó
        // para él.
        inputHost.current.replaceChildren(widget);
        // Actualiza si se creó correctamente el buscador y mapa de Google y React vuelve a mostrar
        // el componente con el nuevo valor.
        setReady(true);
        // Actualiza mensaje del progreso de la selección de dirección y React vuelve a mostrar el
        // componente con el nuevo valor.
        setStatus(
          initial.current
            ? 'Ubicación guardada. Selecciona otra dirección para cambiarla.'
            : 'Selecciona una sugerencia de Google para confirmar la ubicación.',
        );
      } catch (failure) {
        // Ignora esta respuesta si llegó después de cambiar la dirección o de desmontar el
        // componente.
        if (!disposed)
          // Conserva el mensaje de error para mostrarlo en el aviso de la pantalla.
          setError(failure instanceof Error ? failure.message : 'No se pudo cargar Google Maps.');
      }
    }
    // Actualiza up y React vuelve a mostrar el componente con el nuevo valor.
    void setup();
    // Esta función es la limpieza del efecto: cancela recursos o eventos antes de desmontar o
    // ejecutar de nuevo el efecto.
    return () => {
      // Retira la reacción registrada para este evento y evita que siga ejecutándose tras desmontar
      // el componente.
      window.removeEventListener('furgon-maps-error', authFailure);
      disposed = true;
      // Invalida las respuestas pendientes: una búsqueda iniciada con la versión anterior ya no
      // puede sustituir los resultados actuales.
      sequence++;
      widget?.remove();
      if (marker)
        /* Retira el marcador del mapa para no conservar una dirección que dejó de ser válida. */ marker.map =
          null;
    };
  }, []);

  // Devuelve el árbol de componentes que React mostrará. Las expresiones entre llaves usan el
  // estado y los datos calculados arriba.
  return (
    <div className="pickup-search">
      <div className="field">
        <span>{label}</span>
        <div ref={inputHost} />
      </div>
      <div className="pickup-map" style={{ position: 'relative' }}>
        <div
          ref={mapHost}
          aria-label={`Mapa: ${label}`}
          style={{ height: '100%', width: '100%' }}
        />
        {!ready && (
          <div className="map-placeholder" style={{ position: 'absolute', inset: 0 }}>
            <MapPin size={36} />
            <p>{error || status}</p>
          </div>
        )}
      </div>
      {ready && (
        <p className="muted" role="status">
          {status}
        </p>
      )}
      {/* Este bloque solo aparece cuando existe el mensaje o elemento seleccionado; al volver a null se retira de la pantalla. */}
      {error && <p role="alert">{error}</p>}
      {location && (
        <div className="pickup-confirmed">
          <MapPin size={20} />
          <div>
            <strong>{location.address}</strong>
            <p>Comuna: {location.commune}</p>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${location.lat},${location.lng}&query_place_id=${encodeURIComponent(location.placeId)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Ver en Google Maps ↗
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
