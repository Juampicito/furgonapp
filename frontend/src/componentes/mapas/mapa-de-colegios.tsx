'use client';

/**
 * ENCONTRAR Y SELECCIONAR COLEGIOS. Combina mapa, marcadores, buscador tolerante a errores y lista accesible.
 */
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { buscarColegiosPorNombre } from '@/componentes/mapas/buscar-colegios-por-nombre';
import { GraduationCap, MapPin, Search } from 'lucide-react';
import { cargarGoogleMaps } from '@/componentes/mapas/conexion-google-maps';
import type { Institution } from '@/datos/tipos-de-datos';
import { Boton } from '@/componentes/controles/botones-formularios-y-modales';

/** Solo admite marcadores con Place ID y dos coordenadas numéricas finitas. */
export function tieneUbicacionConfirmada(i: Institution) {
  return (
    !!i.placeId &&
    typeof i.latitude === 'number' &&
    Number.isFinite(i.latitude) &&
    typeof i.longitude === 'number' &&
    Number.isFinite(i.longitude)
  );
}

export function MapaDeColegios({
  institutions,
  selectedIds,
  onChoose,
  actionLabel,
  selectedActionLabel,
  busy = false,
}: {
  institutions: Institution[];
  selectedIds: string[];
  onChoose: (institution: Institution) => void;
  actionLabel: string;
  selectedActionLabel: string;
  busy?: boolean;
}) {
  // Referencia persistente a elemento HTML donde se monta el mapa; modificar current no vuelve a
  // dibujar React por sí solo.
  const host = useRef<HTMLDivElement>(null);
  // map guarda instancia de Google Maps, o null mientras no esté disponible; setMap lo cambia y
  // hace que React vuelva a mostrar el componente con ese valor.
  const [map, setMap] = useState<google.maps.Map | null>(null);
  // error guarda mensaje de error que se mostrará en pantalla; setError lo cambia y hace que React
  // vuelva a mostrar el componente con ese valor.
  const [error, setError] = useState('');
  // query guarda texto escrito para buscar colegios; setQuery lo cambia y hace que React vuelva a
  // mostrar el componente con ese valor.
  const [query, setQuery] = useState('');
  // suggesting guarda si el cuadro de sugerencias está abierto; setSuggesting lo cambia y hace que
  // React vuelva a mostrar el componente con ese valor.
  const [suggesting, setSuggesting] = useState(false);
  // activeSuggestion guarda índice de la sugerencia recorrida con el teclado; setActiveSuggestion
  // lo cambia y hace que React vuelva a mostrar el componente con ese valor.
  const [activeSuggestion, setActiveSuggestion] = useState(-1);
  // Genera un identificador estable para asociar controles, etiquetas o sugerencias sin chocar con
  // otra instancia del componente.
  const suggestionsId = useId();
  // focusedId guarda UUID del colegio enfocado en el mapa; setFocusedId lo cambia y hace que React
  // vuelva a mostrar el componente con ese valor.
  const [focusedId, setFocusedId] = useState<string | null>(null);
  // Referencia persistente a diccionario de marcadores de Google, indexados por UUID de colegio;
  // modificar current no vuelve a dibujar React por sí solo.
  const markers = useRef(new Map<string, google.maps.marker.AdvancedMarkerElement>());
  // markersReady guarda versión de marcadores para actualizar el enfoque tras crearlos;
  // setMarkersReady lo cambia y hace que React vuelva a mostrar el componente con ese valor.
  const [markersReady, setMarkersReady] = useState(0);
  // Recalcula este resultado solo cuando cambian las dependencias del arreglo final, en vez de
  // repetir el trabajo en cada render.
  const results = useMemo(
    () => buscarColegiosPorNombre(institutions, query),
    [institutions, query],
  );
  // Limita la lista visible a ocho coincidencias para que el autocompletado sea manejable.
  const suggestions = results.slice(0, 8);
  // Solo muestra sugerencias cuando el usuario está interactuando y escribió texto no vacío.
  const suggestionsOpen = suggesting && !!query.trim();
  // Conserva el colegio elegido, actualiza el texto buscado y cierra las sugerencias para enfocar
  // su marcador.
  function focusInstitution(institution: Institution) {
    // Actualiza texto escrito para buscar colegios y React vuelve a mostrar el componente con el
    // nuevo valor.
    setQuery(institution.name);
    // Actualiza UUID del colegio enfocado en el mapa y React vuelve a mostrar el componente con el
    // nuevo valor.
    setFocusedId(institution.id);
    // Actualiza si el cuadro de sugerencias está abierto y React vuelve a mostrar el componente con
    // el nuevo valor.
    setSuggesting(false);
    // Actualiza índice de la sugerencia recorrida con el teclado y React vuelve a mostrar el
    // componente con el nuevo valor.
    setActiveSuggestion(-1);
  }
  // Recalcula este resultado solo cuando cambian las dependencias del arreglo final, en vez de
  // repetir el trabajo en cada render.
  const located = useMemo(() => institutions.filter(tieneUbicacionConfirmada), [institutions]);
  // Encuentra en el directorio el colegio cuyo UUID está enfocado actualmente.
  const focused = institutions.find((i) => i.id === focusedId);

  // Carga la librería y crea el mapa al montar; disposed evita escribir estado si la pantalla ya
  // fue retirada.
  useEffect(() => {
    // Marca si el componente ya se desmontó; las respuestas asíncronas comprueban esta bandera
    // antes de cambiar su estado.
    let disposed = false;
    // Informa un fallo de carga o autorización de Google e impide tratar el mapa como disponible.
    const fail = () =>
      setError('Google Maps no está disponible. Revisa la conexión o inténtalo de nuevo.');
    // Registra la reacción al evento indicado; el efecto deberá retirarla al desmontarse para
    // evitar suscripciones sobrantes.
    window.addEventListener('furgon-maps-error', fail);
    // Carga Google Maps y crea el directorio sobre el contenedor HTML si la pantalla sigue montada.
    async function setup() {
      try {
        // Espera la respuesta HTTP; recibirla no implica éxito, por eso luego se comprueba
        // response.ok.
        const response = await fetch('/maps-config');
        // Un HTTP fuera de 200–299 se trata como error antes de intentar usar la respuesta como si
        // hubiera sido exitosa.
        if (!response.ok) throw new Error('No se pudo cargar la configuración del mapa.');
        const { key } = await response.json();
        // Sin clave pública configurada no intenta crear el mapa; deja una explicación y la
        // selección queda pendiente.
        if (!key)
          throw new Error(
            'Google Maps pendiente de activación. Falta configurar la clave del servicio.',
          );
        await cargarGoogleMaps(key);
        const { Map } = (await google.maps.importLibrary('maps')) as google.maps.MapsLibrary;
        // Ignora esta respuesta si llegó después de cambiar la dirección o de desmontar el
        // componente.
        if (!disposed && host.current)
          /* Actualiza instancia de Google Maps, o null mientras no esté disponible y React vuelve a mostrar el componente con el nuevo valor. */ setMap(
            new Map(host.current, {
              center: { lat: -33.4489, lng: -70.6693 },
              zoom: 10,
              mapId: 'DEMO_MAP_ID',
              streetViewControl: false,
              mapTypeControl: false,
              gestureHandling: 'cooperative',
            }),
          );
      } catch (failure) {
        // Ignora esta respuesta si llegó después de cambiar la dirección o de desmontar el
        // componente.
        if (!disposed)
          /* Conserva el mensaje de error para mostrarlo en el aviso de la pantalla. */ setError(
            failure instanceof Error ? failure.message : 'No se pudo cargar el mapa.',
          );
      }
    }
    // Actualiza up y React vuelve a mostrar el componente con el nuevo valor.
    void setup();
    // Esta función es la limpieza del efecto: cancela recursos o eventos antes de desmontar o
    // ejecutar de nuevo el efecto.
    return () => {
      disposed = true;
      /* Retira la reacción registrada para este evento y evita que siga ejecutándose tras desmontar el componente. */ window.removeEventListener(
        'furgon-maps-error',
        fail,
      );
    };
  }, []);

  // Crea marcadores para colegios con ubicación y registra sus eventos. Al limpiar cierra la ficha,
  // quita listeners y retira los marcadores.
  useEffect(() => {
    // Espera a que exista la instancia del mapa o polígono antes de registrar eventos o
    // modificarla.
    if (!map) return;
    // Marca si el componente ya se desmontó; las respuestas asíncronas comprueban esta bandera
    // antes de cambiar su estado.
    let disposed = false;
    // Conserva los marcadores creados en este efecto para quitarlos todos al desmontarlo.
    const created: google.maps.marker.AdvancedMarkerElement[] = [];
    // Guarda las suscripciones de eventos para poder retirarlas en la limpieza del efecto.
    const listeners: google.maps.MapsEventListener[] = [];
    // Conserva funciones que desregistran los eventos DOM de cada botón marcador.
    const cleanups: (() => void)[] = [];
    // Crea la ventana informativa que mostrará nombre y dirección del colegio al enfocar su
    // marcador.
    const info = new google.maps.InfoWindow();
    // Crea un marcador accesible por colegio ubicado y registra mostrar/ocultar ficha y
    // seleccionar; conserva las suscripciones para limpiarlas.
    async function populate() {
      const { AdvancedMarkerElement } = (await google.maps.importLibrary(
        'marker',
      )) as google.maps.MarkerLibrary;
      // Ignora esta respuesta si llegó después de cambiar la dirección o de desmontar el
      // componente.
      if (disposed) return;
      for (const i of located) {
        const pin = document.createElement('button');
        pin.type = 'button';
        pin.className = 'institution-pin';
        pin.setAttribute('aria-label', `Ubicar ${i.name}`);
        pin.title = i.name;
        pin.textContent = '🎓';
        // Referencia al marcador de Google; se mueve al confirmar otra dirección y se retira al
        // invalidarla.
        const marker = new AdvancedMarkerElement({
          map,
          position: { lat: i.latitude!, lng: i.longitude! },
          title: i.name,
          content: pin,
        });
        markers.current.set(i.id, marker);
        created.push(marker);
        // Construye la ficha del marcador con nodos DOM y textContent, para presentar nombre y
        // dirección sin insertar HTML del colegio.
        const show = () => {
          const content = document.createElement('div');
          // Normaliza el nombre del colegio para compararlo con las palabras de la consulta.
          const name = document.createElement('strong');
          name.textContent = i.name;
          const address = document.createElement('p');
          address.textContent = i.address;
          content.append(name, address);
          info.setContent(content);
          info.open({ map, anchor: marker, shouldFocus: false });
        };
        // Cierra la ventana informativa del marcador sin modificar el colegio ni su selección.
        const hide = () => info.close();
        // Marca el UUID del colegio como enfocado y abre su ficha informativa en el mapa.
        const select = () => {
          /* Actualiza UUID del colegio enfocado en el mapa y React vuelve a mostrar el componente con el nuevo valor. */ setFocusedId(
            i.id,
          );
          show();
        };
        // Registra la reacción al evento indicado; el efecto deberá retirarla al desmontarse para
        // evitar suscripciones sobrantes.
        pin.addEventListener('mouseenter', show);
        // Registra la reacción al evento indicado; el efecto deberá retirarla al desmontarse para
        // evitar suscripciones sobrantes.
        pin.addEventListener('mouseleave', hide);
        // Registra la reacción al evento indicado; el efecto deberá retirarla al desmontarse para
        // evitar suscripciones sobrantes.
        pin.addEventListener('focus', show);
        // Registra la reacción al evento indicado; el efecto deberá retirarla al desmontarse para
        // evitar suscripciones sobrantes.
        pin.addEventListener('blur', hide);
        // Registra la reacción al evento indicado; el efecto deberá retirarla al desmontarse para
        // evitar suscripciones sobrantes.
        pin.addEventListener('click', select);
        cleanups.push(() => {
          // Retira la reacción registrada para este evento y evita que siga ejecutándose tras
          // desmontar el componente.
          pin.removeEventListener('mouseenter', show);
          /* Retira la reacción registrada para este evento y evita que siga ejecutándose tras desmontar el componente. */ pin.removeEventListener(
            'mouseleave',
            hide,
          );
          // Retira la reacción registrada para este evento y evita que siga ejecutándose tras
          // desmontar el componente.
          pin.removeEventListener('focus', show);
          /* Retira la reacción registrada para este evento y evita que siga ejecutándose tras desmontar el componente. */ pin.removeEventListener(
            'blur',
            hide,
          );
          /* Retira la reacción registrada para este evento y evita que siga ejecutándose tras desmontar el componente. */ pin.removeEventListener(
            'click',
            select,
          );
        });
        listeners.push(marker.addListener('click', select));
      }
      // Actualiza versión de marcadores para actualizar el enfoque tras crearlos y React vuelve a
      // mostrar el componente con el nuevo valor.
      setMarkersReady((version) => version + 1);
    }
    void populate().catch(
      () => /* Captura el rechazo de la promesa y ejecuta la alternativa indicada para comunicar o conservar el error. */ {
        /* Ignora esta respuesta si llegó después de cambiar la dirección o de desmontar el componente. */ if (
          !disposed
        )
          /* Conserva el mensaje de error para mostrarlo en el aviso de la pantalla. */ setError(
            'No se pudieron cargar los marcadores. Puedes seleccionar una institución en la lista.',
          );
      },
    );
    // Esta función es la limpieza del efecto: cancela recursos o eventos antes de desmontar o
    // ejecutar de nuevo el efecto.
    return () => {
      disposed = true;
      info.close();
      listeners.forEach((l) => l.remove());
      cleanups.forEach((clean) => clean());
      created.forEach((m) => {
        m.map = null;
      });
      markers.current.clear();
    };
  }, [map, located]);

  // Actualiza marcadores seleccionados y resultados atenuados; enfoca un colegio o ajusta los
  // límites para mostrar varios.
  useEffect(() => {
    // Espera a que exista la instancia del mapa o polígono antes de registrar eventos o
    // modificarla.
    if (!map || !markersReady) return;
    // Selecciona los colegios con ubicación que el mapa debe enfocar: el elegido o el conjunto de
    // resultados.
    const targets = focused
      ? [focused].filter(tieneUbicacionConfirmada)
      : results.filter(tieneUbicacionConfirmada);
    for (const i of located) {
      const pin = markers.current.get(i.id)?.content as HTMLButtonElement | undefined;
      if (pin) {
        pin.classList.toggle('selected', selectedIds.includes(i.id));
        pin.classList.toggle('dimmed', !!query && !results.some((r) => r.id === i.id));
      }
    }
    if (targets.length === 1) {
      // Centra el mapa en las coordenadas que acaba de confirmar o seleccionar el usuario.
      map.setCenter({ lat: targets[0].latitude!, lng: targets[0].longitude! });
      // Ajusta el nivel de acercamiento del mapa para mostrar el punto seleccionado.
      map.setZoom(16);
    } else if (targets.length > 1) {
      // Acumula límites geográficos para ajustar el mapa y mostrar todos los puntos relevantes.
      const bounds = new google.maps.LatLngBounds();
      targets.forEach((i) => bounds.extend({ lat: i.latitude!, lng: i.longitude! }));
      // Ajusta centro y zoom para que todos los puntos acumulados en bounds sean visibles con un
      // margen.
      map.fitBounds(bounds, 55);
    }
  }, [map, markersReady, results, focused, query, selectedIds, located]);

  // Devuelve el árbol de componentes que React mostrará. Las expresiones entre llaves usan el
  // estado y los datos calculados arriba.
  return (
    <div className="institution-directory">
      <div
        className="institution-search"
        onBlur={(
          e,
        ) => /* Cierra las sugerencias cuando el foco sale del buscador completo, sin cerrarlas al pasar a uno de sus botones. */ {
          if (!e.currentTarget.contains(e.relatedTarget))
            /* Actualiza si el cuadro de sugerencias está abierto y React vuelve a mostrar el componente con el nuevo valor. */ setSuggesting(
              false,
            );
        }}
      >
        <div className="search-input">
          <Search size={19} />
          <input
            role="combobox"
            aria-label="Buscar institución por nombre"
            aria-autocomplete="list"
            aria-expanded={suggestionsOpen}
            aria-controls={suggestionsId}
            aria-activedescendant={
              suggestionsOpen && activeSuggestion >= 0
                ? `${suggestionsId}-${activeSuggestion}`
                : undefined
            }
            autoComplete="off"
            placeholder="Escribe el nombre de tu institución…"
            value={query}
            onFocus={() => setSuggesting(true)}
            onChange={(
              e,
            ) => /* Actualiza texto escrito para buscar colegios y React vuelve a mostrar el componente con el nuevo valor. */ {
              /* Actualiza texto escrito para buscar colegios y React vuelve a mostrar el componente con el nuevo valor. */ setQuery(
                e.target.value,
              );
              /* Cierra o limpia focusedId: null indica que ya no hay un elemento seleccionado para ese diálogo o resultado. */ setFocusedId(
                null,
              );
              /* Actualiza si el cuadro de sugerencias está abierto y React vuelve a mostrar el componente con el nuevo valor. */ setSuggesting(
                true,
              );
              /* Actualiza índice de la sugerencia recorrida con el teclado y React vuelve a mostrar el componente con el nuevo valor. */ setActiveSuggestion(
                -1,
              );
            }}
            onKeyDown={(
              e,
            ) => /* Resuelve Escape, flechas y Enter para poder usar las sugerencias sin mouse. */ {
              // Resuelve la interacción de teclado del buscador: cerrar, recorrer sugerencias o
              // confirmar la opción activa.
              if (e.key === 'Escape') {
                /* Actualiza si el cuadro de sugerencias está abierto y React vuelve a mostrar el componente con el nuevo valor. */ setSuggesting(
                  false,
                );
                /* Actualiza índice de la sugerencia recorrida con el teclado y React vuelve a mostrar el componente con el nuevo valor. */ setActiveSuggestion(
                  -1,
                );
              }
              // Resuelve la interacción de teclado del buscador: cerrar, recorrer sugerencias o
              // confirmar la opción activa.
              if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                // Evita el envío HTML que recargaría la página; el formulario se resolverá con
                // JavaScript y peticiones a la API.
                e.preventDefault();
                /* Actualiza si el cuadro de sugerencias está abierto y React vuelve a mostrar el componente con el nuevo valor. */ setSuggesting(
                  true,
                );
                // Actualiza índice de la sugerencia recorrida con el teclado y React vuelve a mostrar
                // el componente con el nuevo valor.
                setActiveSuggestion((index) =>
                  suggestions.length
                    ? (index + (e.key === 'ArrowDown' ? 1 : -1) + suggestions.length) %
                      suggestions.length
                    : -1,
                );
              }
              // Resuelve la interacción de teclado del buscador: cerrar, recorrer sugerencias o
              // confirmar la opción activa.
              if (e.key === 'Enter' && suggestionsOpen && suggestions.length) {
                /* Evita el envío HTML que recargaría la página; el formulario se resolverá con JavaScript y peticiones a la API. */ e.preventDefault();
                focusInstitution(suggestions[Math.max(0, activeSuggestion)]);
              }
            }}
          />
        </div>
        {suggestionsOpen && (
          <div
            id={suggestionsId}
            role="listbox"
            aria-label="Colegios sugeridos"
            className="institution-suggestions"
          >
            {suggestions.map((i, index) => (
              <button
                type="button"
                role="option"
                id={`${suggestionsId}-${index}`}
                aria-selected={index === activeSuggestion}
                key={i.id}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() =>
                  /* Ejecuta esta acción al pulsar el control; sus argumentos indican el registro seleccionado. */ focusInstitution(
                    i,
                  )
                }
              >
                <strong>{i.name}</strong>
                <small>
                  {i.commune} · {i.address}
                </small>
              </button>
            ))}
            {!suggestions.length && (
              <p role="status">No encontramos ese colegio. Prueba con una parte de su nombre.</p>
            )}
          </div>
        )}
      </div>
      <div className="institution-directory-map">
        <div
          ref={host}
          aria-label="Mapa de instituciones inscritas"
          style={{ height: '100%', width: '100%' }}
        />
        {(!map || error) && (
          <div className="map-placeholder">
            <MapPin size={30} />
            <p role={error ? 'alert' : 'status'}>
              {error || 'Cargando instituciones en Google Maps…'}
            </p>
          </div>
        )}
      </div>
      <p className="muted">
        Busca por nombre para enfocar el mapa. Pasa el mouse sobre un marcador para ver la
        institución, o tócalo para seleccionarla.
      </p>
      <p role="status" className="muted">
        {results.length} instituciones encontradas · {located.length} ubicadas en el mapa.
      </p>
      {focused && (
        <div className="institution-focused">
          <strong>{focused.name}</strong>
          <p>{focused.address}</p>
          <Boton
            type="button"
            disabled={busy}
            onClick={() =>
              /* Ejecuta esta acción al pulsar el control; sus argumentos indican el registro seleccionado. */ onChoose(
                focused,
              )
            }
          >
            {selectedIds.includes(focused.id) ? selectedActionLabel : actionLabel}
          </Boton>
        </div>
      )}
      <div className="school-results institution-directory-results">
        {/* Presenta una entrada por resultado del directorio; las acciones usan el UUID del colegio elegido. */}
        {results.map((i) => (
          <div className="school-result" key={i.id}>
            <GraduationCap size={24} aria-hidden="true" />
            <div>
              <h4>{i.name}</h4>
              <small>
                {i.commune} · {i.address}
              </small>
              {!tieneUbicacionConfirmada(i) && (
                <p className="muted">
                  El colegio debe confirmar su ubicación para aparecer en el mapa.
                </p>
              )}
              {selectedIds.includes(i.id) && <small className="success-label">Seleccionada</small>}
            </div>
            <div className="institution-result-actions">
              {tieneUbicacionConfirmada(i) && (
                <Boton
                  type="button"
                  variant="ghost"
                  onClick={() =>
                    /* Actualiza UUID del colegio enfocado en el mapa y React vuelve a mostrar el componente con el nuevo valor. */ setFocusedId(
                      i.id,
                    )
                  }
                >
                  Ver en mapa
                </Boton>
              )}
              <Boton
                type="button"
                variant="secondary"
                disabled={busy}
                onClick={() =>
                  /* Ejecuta esta acción al pulsar el control; sus argumentos indican el registro seleccionado. */ onChoose(
                    i,
                  )
                }
              >
                {selectedIds.includes(i.id) ? selectedActionLabel : actionLabel}
              </Boton>
            </div>
          </div>
        ))}
        {!results.length && (
          <p className="muted">
            No hay instituciones con ese nombre. Prueba con otra parte del nombre.
          </p>
        )}
      </div>
    </div>
  );
}
