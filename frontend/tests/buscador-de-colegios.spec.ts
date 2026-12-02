import { test, expect } from '@playwright/test';
import { buscarColegiosPorNombre } from '@/componentes/mapas/buscar-colegios-por-nombre';
import type { Institution } from '@/datos/tipos-de-datos';

const schools = [
  { id: 'aromos', name: 'Colegio Los Aromos · Presentación' },
  { id: 'agustin', name: 'Colegio San Agustín · Prueba' },
  { id: 'boston', name: 'Boston College Alto Macul · Prueba' },
] as Institution[];

test('school search tolerates typos, accents, partial names and repeated words without unrelated results', () => {
  for (const query of ['los aromos', 'comegio los aromos', 'los aromos mas el colegio los aromos', 'arom', 'colegio los armos']) {
    expect(buscarColegiosPorNombre(schools, query).map(i => i.id)).toEqual(['aromos']);
  }
  expect(buscarColegiosPorNombre(schools, 'comegio').map(i => i.id).sort()).toEqual(['agustin', 'aromos']);
  expect(buscarColegiosPorNombre(schools, 'san agus')).toEqual([schools[1]]);
  expect(buscarColegiosPorNombre(schools, 'institución inexistente xyz')).toEqual([]);
  expect(buscarColegiosPorNombre(schools, '')).toEqual(schools);
});
