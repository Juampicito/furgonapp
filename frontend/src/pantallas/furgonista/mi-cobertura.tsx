'use client';

/**
 * GUARDAR MI ZONA Y COLEGIOS. Conecta el dibujo del polígono y la selección de instituciones con PUT /drivers/{id}/coverage.
 */
import { useState } from 'react';

import { consultarApi } from '@/conexion-con-servidor/cliente-api';
import { useDatosDeSesion } from '@/componentes/sesion/datos-de-mi-sesion';
import { Boton, Campo } from '@/componentes/controles/botones-formularios-y-modales';

import { DibujarZonaDeCobertura } from '@/componentes/mapas/dibujar-zona-de-cobertura';
import { MapaDeColegios } from '@/componentes/mapas/mapa-de-colegios';

// Conecta los vértices del mapa y los colegios seleccionados; solo deja enviar una zona terminada
// con al menos una institución.
export function MiCobertura() {
  // Obtiene data (panel del servidor), run (guardar y recargar) y busy (operación en curso) del
  // contexto compartido de esta pestaña.
  const { data, run, busy } = useDatosDeSesion();
  // Toma el perfil furgonista que el servidor incluyó en este panel; su UUID es distinto del UUID
  // de la cuenta.
  const driver = data.drivers[0];
  // territory guarda vértices actuales del territorio dibujado; setTerritory lo cambia y hace que
  // React vuelva a mostrar el componente con ese valor.
  const [territory, setTerritory] = useState(driver.territory || []);
  // territoryReady guarda si el mapa está listo y el dibujo puede enviarse; setTerritoryReady lo
  // cambia y hace que React vuelva a mostrar el componente con ese valor.
  const [territoryReady, setTerritoryReady] = useState(false);
  // schools guarda UUID de colegios elegidos por el furgonista; setSchools lo cambia y hace que
  // React vuelva a mostrar el componente con ese valor.
  const [schools, setSchools] = useState(driver.institutionIds);
  // region guarda región escrita para la cobertura; setRegion lo cambia y hace que React vuelva a
  // mostrar el componente con ese valor.
  const [region, setRegion] = useState('Región Metropolitana');
  // Devuelve el árbol de componentes que React mostrará. Las expresiones entre llaves usan el
  // estado y los datos calculados arriba.
  return (
    <form
      className="panel form-panel"
      onSubmit={async (
        e,
      ) => /* Al enviar el formulario, valida el estado actual y espera la respuesta antes de avanzar o cerrar el diálogo. */ {
        // Evita el envío HTML que recargaría la página; el formulario se resolverá con JavaScript y
        // peticiones a la API.
        e.preventDefault();
        // El formulario necesita un dibujo terminado y al menos un colegio seleccionado.
        // El servidor vuelve a validar la geometría; este bloqueo solo ayuda a la interfaz.
        // No envía la cobertura mientras falte terminar el dibujo o elegir al menos un colegio.
        if (!territoryReady || !schools.length) return;
        // Envía el polígono y los colegios elegidos; el servidor valida los bordes y reemplaza las
        // relaciones.
        await run(
          () =>
            // Envía el polígono y los colegios elegidos; el servidor valida los bordes y reemplaza
            // las relaciones.
            consultarApi(`/drivers/${driver.id}/coverage`, 'PUT', {
              region,
              communes: [],
              territory,
              institutionIds: schools,
            }),
          'Cobertura actualizada',
        );
      }}
    >
      <div className="panel-title">
        <h3>Área de cobertura</h3>
        <p>
          Dibuja en azul el territorio donde recoges estudiantes y selecciona los colegios que
          atiendes.
        </p>
      </div>
      <Campo label="Región">
        <input
          required
          value={region}
          onChange={(e) =>
            /* Actualiza región escrita para la cobertura y React vuelve a mostrar el componente con el nuevo valor. */ setRegion(
              e.target.value,
            )
          }
        />
      </Campo>
      <h4>Zona de recogida</h4>
      {!driver.territory?.length && (
        <p className="muted">
          Tu cobertura anterior usa comunas. Dibuja y guarda tu zona para reemplazarla por un
          territorio preciso.
        </p>
      )}
      <DibujarZonaDeCobertura
        value={territory}
        onChange={setTerritory}
        onReady={setTerritoryReady}
        disabled={busy}
      />
      <h4>Instituciones atendidas</h4>
      <MapaDeColegios
        institutions={data.institutions}
        selectedIds={schools}
        busy={busy}
        actionLabel="Seleccionar institución"
        selectedActionLabel="Quitar selección"
        onChoose={(institution) =>
          /* Recibe el colegio elegido en el mapa y aplica la selección o acción de favorito definida por esta pantalla. */ setSchools(
            (current) =>
              current.includes(institution.id)
                ? current.filter((id) => id !== institution.id)
                : [...current, institution.id],
          )
        }
      />
      <div className="form-footer">
        <Boton disabled={busy || !territoryReady || !schools.length}>Guardar cobertura</Boton>
      </div>
    </form>
  );
}
