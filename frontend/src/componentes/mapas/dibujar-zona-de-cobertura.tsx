'use client';

/**
 * DIBUJAR LA ZONA AZUL. Escucha clics del mapa y edición del polígono; notifica los vértices al formulario MiCobertura para guardarlos.
 */
import { useEffect, useRef, useState } from 'react';
import { cargarGoogleMaps } from '@/componentes/mapas/conexion-google-maps';
import { Boton } from '@/componentes/controles/botones-formularios-y-modales';
import type { TerritoryPoint } from '@/datos/tipos-de-datos';

export function DibujarZonaDeCobertura({ value, onChange, onReady, disabled = false }: {
  value: TerritoryPoint[]; onChange: (points: TerritoryPoint[]) => void; onReady: (ready: boolean) => void; disabled?: boolean;
}) {
  // Referencia persistente a elemento HTML donde se monta el mapa; modificar current no vuelve a dibujar React por sí solo.
  const host = useRef<HTMLDivElement>(null);
  // Referencia persistente a polígono de Google que se dibuja sobre el mapa; modificar current no vuelve a dibujar React por sí solo.
  const polygon = useRef<google.maps.Polygon | null>(null);
  // Referencia persistente a última función onChange recibida, para que los eventos no conserven una versión antigua; modificar current no vuelve a dibujar React por sí solo.
  const change = useRef(onChange); change.current = onChange;
  // Referencia persistente a última lista de vértices, accesible desde los eventos del mapa sin volver a registrarlos; modificar current no vuelve a dibujar React por sí solo.
  const points = useRef(value); points.current = value;
  // map guarda instancia de Google Maps, o null mientras no esté disponible; setMap lo cambia y hace que React vuelva a mostrar el componente con ese valor.
  const [map, setMap] = useState<google.maps.Map | null>(null);
  // drawing guarda si el mapa está agregando vértices o permite editar una zona terminada; setDrawing lo cambia y hace que React vuelva a mostrar el componente con ese valor.
  const [drawing, setDrawing] = useState(value.length < 3);
  // error guarda mensaje de error que se mostrará en pantalla; setError lo cambia y hace que React vuelva a mostrar el componente con ese valor.
  const [error, setError] = useState('');
  // Referencia persistente a bandera que distingue cambios externos de eventos del mapa y evita ciclos de actualización; modificar current no vuelve a dibujar React por sí solo.
  const syncing = useRef(false);
  // Referencia persistente a video HTML que se pausa al cerrar la explicación; modificar current no vuelve a dibujar React por sí solo.
  const tutorial = useRef<HTMLVideoElement>(null);
  // Notifica al formulario si el mapa cargó, no hay error, el dibujo terminó y hay de 3 a 100 vértices.
  useEffect(() => { onReady(!!map && !error && !drawing && value.length >= 3 && value.length <= 100); }, [map, error, drawing, value.length, onReady]);

  // Carga configuración y librería de Google al montar. Al desmontar marca disposed y retira el evento global de error.
  useEffect(() => {
    // Marca si el componente ya se desmontó; las respuestas asíncronas comprueban esta bandera antes de cambiar su estado.
    let disposed = false;
    // Informa un fallo de carga o autorización de Google e impide tratar el mapa como disponible.
    const fail = () => setError('No se pudo cargar Google Maps. Revisa la conexión para dibujar tu zona.');
    // Registra la reacción al evento indicado; el efecto deberá retirarla al desmontarse para evitar suscripciones sobrantes.
    window.addEventListener('furgon-maps-error', fail);
    // Guarda la instancia de Google Maps en React para que los efectos de marcadores o polígono puedan utilizarla.
    void (async () => {
      try {
        // Espera la respuesta HTTP; recibirla no implica éxito, por eso luego se comprueba response.ok.
        const response = await fetch('/maps-config');
        // Un HTTP fuera de 200–299 se trata como error antes de intentar usar la respuesta como si hubiera sido exitosa.
        if (!response.ok) throw new Error('No se pudo cargar la configuración del mapa.');
        const { key } = await response.json();
        // Sin clave pública configurada no intenta crear el mapa; deja una explicación y la selección queda pendiente.
        if (!key) throw new Error('Falta configurar Google Maps para dibujar tu zona.');
        await cargarGoogleMaps(key);
        const { Map } = await google.maps.importLibrary('maps') as google.maps.MapsLibrary;
        // Ignora esta respuesta si llegó después de cambiar la dirección o de desmontar el componente.
        if (!disposed && host.current) /* Actualiza instancia de Google Maps, o null mientras no esté disponible y React vuelve a mostrar el componente con el nuevo valor. */ setMap(new Map(host.current, { center: { lat: -33.49, lng: -70.60 }, zoom: 13,
          // Los clics delimitan la zona; no abren fichas de negocios que tapen el dibujo.
          clickableIcons: false,
          streetViewControl: false, mapTypeControl: false, gestureHandling: 'cooperative', disableDoubleClickZoom: true }));
      } catch (failure) { /* Ignora esta respuesta si llegó después de cambiar la dirección o de desmontar el componente. */ if (!disposed) /* Conserva el mensaje de error para mostrarlo en el aviso de la pantalla. */ setError(failure instanceof Error ? failure.message : 'No se pudo cargar el mapa.'); }
    })();
    // Esta función es la limpieza del efecto: cancela recursos o eventos antes de desmontar o ejecutar de nuevo el efecto.
    return () => { disposed = true; /* Retira la reacción registrada para este evento y evita que siga ejecutándose tras desmontar el componente. */ window.removeEventListener('furgon-maps-error', fail); };
  }, []);

  // Cuando existe el mapa, crea el polígono y escucha inserción, movimiento y borrado de vértices. La limpieza quita listeners y figura.
  useEffect(() => {
    // Espera a que exista la instancia del mapa o polígono antes de registrar eventos o modificarla.
    if (!map) return;
    // Obtiene la colección de vértices que Google modifica al insertar, mover o borrar puntos.
    const path = new google.maps.MVCArray(points.current.map(p => new google.maps.LatLng(p.latitude, p.longitude)));
    // Crea la figura azul con borde y relleno sobre el mapa; todavía necesita recibir su lista de vértices.
    const shape = new google.maps.Polygon({ map,
      fillColor: '#2563eb', fillOpacity: 0.25, strokeColor: '#2563eb', strokeWeight: 3 });
    // Asocia al polígono la colección editable de vértices; cambiar ese path actualiza la figura.
    shape.setPath(path);
    polygon.current = shape;
    if (points.current.length) {
      // Acumula límites geográficos para ajustar el mapa y mostrar todos los puntos relevantes.
      const bounds = new google.maps.LatLngBounds();
      points.current.forEach(p => bounds.extend({ lat: p.latitude, lng: p.longitude }));
      // Ajusta centro y zoom para que todos los puntos acumulados en bounds sean visibles con un margen.
      map.fitBounds(bounds, 45);
    }
    // Lee el path de Google y lo convierte a objetos latitude/longitude para informar al formulario, salvo que esté sincronizando un cambio externo.
    const update = () => {
      if (!syncing.current) /* Notifica al formulario padre el valor nuevo usando la versión más reciente de onChange conservada en el ref. */ change.current(path.getArray().map(p => ({ latitude: p.lat(), longitude: p.lng() })));
    };
    // Guarda las suscripciones de eventos para poder retirarlas en la limpieza del efecto.
    const listeners = ['insert_at', 'set_at', 'remove_at'].map(event => path.addListener(event, update));
    return () => { listeners.forEach(l => l.remove()); shape.setMap(null); polygon.current = null; };
  }, [map]);

  // Sincroniza la figura con el valor de React y cambia entre dibujar y editar; syncing evita que la sincronización dispare un ciclo de onChange.
  useEffect(() => {
    // Crea la figura azul con borde y relleno sobre el mapa; todavía necesita recibir su lista de vértices.
    const shape = polygon.current;
    // Espera a que exista la instancia del mapa o polígono antes de registrar eventos o modificarla.
    if (!shape) return;
    // Obtiene la colección de vértices que Google modifica al insertar, mover o borrar puntos.
    const path = shape.getPath();
    const current = path.getArray().map(p => ({ latitude: p.lat(), longitude: p.lng() }));
    if (JSON.stringify(current) !== JSON.stringify(value)) {
      syncing.current = true;
      // Reemplaza los vértices de Google por los que recibió el componente desde React.
      path.clear(); value.forEach(p => path.push(new google.maps.LatLng(p.latitude, p.longitude)));
      syncing.current = false;
    }
    // Permite mover o editar el polígono solo cuando terminó el dibujo y el formulario no está bloqueado.
    shape.setOptions({ editable: !drawing && !disabled, clickable: !drawing, draggable: !drawing && !disabled });
    map?.setOptions({ draggableCursor: drawing ? 'crosshair' : null });
  }, [map, value, drawing, disabled]);

  // Mientras está activo el dibujo, cada clic válido agrega un vértice. La limpieza retira el listener al cambiar de modo o desmontar.
  useEffect(() => {
    // Espera a que exista la instancia del mapa o polígono antes de registrar eventos o modificarla.
    if (!map || !drawing || disabled) return;
    const listener = map.addListener('click', (event: google.maps.MapMouseEvent) => /* Reacción al evento del mapa o del navegador; usa los valores vigentes y se retira al limpiar el efecto. */ {
      if (!event.latLng || points.current.length >= 100) return;
      // Notifica al formulario padre el valor nuevo usando la versión más reciente de onChange conservada en el ref.
      change.current([...points.current, { latitude: event.latLng.lat(), longitude: event.latLng.lng() }]);
    });
    // Esta función es la limpieza del efecto: cancela recursos o eventos antes de desmontar o ejecutar de nuevo el efecto.
    return () => listener.remove();
  }, [map, drawing, disabled]);

  // Devuelve el árbol de componentes que React mostrará. Las expresiones entre llaves usan el estado y los datos calculados arriba.
  return <section className="territory-editor" aria-label="Delimitar zona de trabajo">
    <details className="territory-tutorial" onToggle={e => /* Al cerrar la explicación, pausa el video para que no siga reproduciendo audio oculto. */ { if (!e.currentTarget.open) tutorial.current?.pause(); }}>
      <summary>¿No sabes cómo hacerlo? Mira este video</summary>
      <p>Escucha el tutorial paso a paso para marcar los bordes, ajustar la zona azul, seleccionar colegios y guardar tu cobertura.</p>
      <video ref={tutorial} controls playsInline preload="none" poster="/tutoriales/zona-de-trabajo.png" aria-label="Video: cómo delimitar tu zona de trabajo">
        <source src="/tutoriales/zona-de-trabajo.webm" type="video/webm" />
        Tu navegador no puede reproducir el video. <a href="/tutoriales/zona-de-trabajo.webm">Descargar el tutorial</a>
      </video>
      <p className="muted">Paso a paso: marca al menos 3 puntos → Terminar dibujo → ajusta los bordes → selecciona colegios → Guardar cobertura.</p>
    </details>
    <p>{drawing ? 'Toca el mapa para marcar los bordes de tu zona. Agrega al menos 3 puntos y pulsa Terminar dibujo.' : 'Arrastra los puntos blancos para ajustar el borde. Puedes mover toda el área azul o agregar puntos en los bordes.'}</p>
    <div className="territory-controls">
      {drawing ? <Boton type="button" disabled={disabled || value.length < 3} onClick={() => /* Actualiza si el mapa está agregando vértices o permite editar una zona terminada y React vuelve a mostrar el componente con el nuevo valor. */ setDrawing(false)}>Terminar dibujo</Boton>
        : <Boton type="button" disabled={disabled || !map || !!error} onClick={() => /* Actualiza si el mapa está agregando vértices o permite editar una zona terminada y React vuelve a mostrar el componente con el nuevo valor. */ setDrawing(true)}>Agregar puntos</Boton>}
      <Boton type="button" variant="ghost" disabled={disabled || !value.length} onClick={() => /* Ejecuta esta acción al pulsar el control; sus argumentos indican el registro seleccionado. */ onChange(value.slice(0, -1))}>Deshacer último punto</Boton>
      <Boton type="button" variant="ghost" disabled={disabled || !value.length} onClick={() => /* Actualiza si el mapa está agregando vértices o permite editar una zona terminada y React vuelve a mostrar el componente con el nuevo valor. */ { onChange([]); /* Actualiza si el mapa está agregando vértices o permite editar una zona terminada y React vuelve a mostrar el componente con el nuevo valor. */ setDrawing(true); }}>Borrar zona y dibujar otra</Boton>
    </div>
    <div className="territory-map" ref={host} aria-label="Mapa para dibujar zona de trabajo" />
    {/* Este bloque solo aparece cuando existe el mensaje o elemento seleccionado; al volver a null se retira de la pantalla. */}
    {error && <p role="alert">{error}</p>}
    <p role="status">{value.length} puntos · {value.length > 100 ? 'Reduce la zona a un máximo de 100 puntos' : value.length < 3 ? 'Zona pendiente de delimitar' : drawing ? 'Termina el dibujo antes de guardar' : 'Zona azul lista para guardar'}</p>
  </section>;
}
