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

export function MiCobertura() {
  const { data, run, busy } = useDatosDeSesion();
  const driver = data.drivers[0];
  const [territory, setTerritory] = useState(driver.territory || []);
  const [territoryReady, setTerritoryReady] = useState(false);
  const [schools, setSchools] = useState(driver.institutionIds);
  const [region, setRegion] = useState('Región Metropolitana');
  return (
    <form
      className="panel form-panel"
      onSubmit={async (e) => {
        e.preventDefault();
        // El formulario necesita un dibujo terminado y al menos un colegio seleccionado.
        // El servidor vuelve a validar la geometría; este bloqueo solo ayuda a la interfaz.
        if (!territoryReady || !schools.length) return;
        await run(
          () =>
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
        <p>Dibuja en azul el territorio donde recoges estudiantes y selecciona los colegios que atiendes.</p>
      </div>
      <Campo label="Región">
        <input required value={region} onChange={(e) => setRegion(e.target.value)} />
      </Campo>
      <h4>Zona de recogida</h4>
      {!driver.territory?.length && <p className="muted">Tu cobertura anterior usa comunas. Dibuja y guarda tu zona para reemplazarla por un territorio preciso.</p>}
      <DibujarZonaDeCobertura value={territory} onChange={setTerritory} onReady={setTerritoryReady} disabled={busy} />
      <h4>Instituciones atendidas</h4>
      <MapaDeColegios institutions={data.institutions} selectedIds={schools} busy={busy}
        actionLabel="Seleccionar institución" selectedActionLabel="Quitar selección"
        onChoose={(institution) => setSchools(current => current.includes(institution.id)
          ? current.filter(id => id !== institution.id) : [...current, institution.id])} />
      <div className="form-footer">
        <Boton disabled={busy || !territoryReady || !schools.length}>Guardar cobertura</Boton>
      </div>
    </form>
  );
}
