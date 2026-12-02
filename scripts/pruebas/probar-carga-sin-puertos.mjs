/** Puente de pruebas: Java atiende cada petición con MockMvc; no toca un servidor real. */
import assert from 'node:assert/strict';
import readline from 'node:readline';
import { cargarDatos } from '../poblar-datos.mjs';

const lineas = readline.createInterface({ input: process.stdin })[Symbol.asyncIterator]();
let interrumpir = true;
async function request(ruta, token = '', metodo = 'GET', datos, archivo) {
  // Simula un corte a mitad de la carga para comprobar la recuperación sin duplicados.
  if (interrumpir && ruta.endsWith('/offer')) {
    interrumpir = false;
    throw new Error('Interrupción simulada');
  }
  process.stdout.write(JSON.stringify({ ruta, token, metodo, datos, archivo }) + '\n');
  const { value } = await lineas.next();
  const respuesta = JSON.parse(value);
  if (respuesta.status >= 400) throw new Error(`${metodo} ${ruta}: ${respuesta.status} ${respuesta.body}`);
  return respuesta.body ? JSON.parse(respuesta.body) : undefined;
}

try {
  const estado = { password: 'CargaPrueba2026!SoloTest', configuradas: {} };
  const opciones = {
    request, estado, admin: { email: 'admin@furgonapp.demo', password: 'FurgonDemo2026!' },
    guardar() {}, log() {},
  };
  await assert.rejects(cargarDatos(opciones), /Interrupción simulada/);
  const resumen = await cargarDatos(opciones);
  assert.deepEqual(resumen, { cuentas: 13, colegios: 2, furgonistas: 3, cotizaciones: 8, contratos: 3 });
  const sesion = await request('/auth/login', '', 'POST', opciones.admin);
  const antes = await request('/workspace', sesion.token);
  await cargarDatos(opciones);
  const despues = await request('/workspace', sesion.token);
  for (const campo of ['users', 'institutions', 'drivers', 'documents', 'quotes', 'contracts', 'notifications'])
    assert.deepEqual(despues[campo], antes[campo], `La segunda carga modificó ${campo}`);
  process.stdout.write(JSON.stringify({ terminado: true }) + '\n');
} catch (error) {
  process.stderr.write(String(error.stack) + '\n');
  process.exitCode = 1;
} finally {
  process.stdin.destroy();
}
