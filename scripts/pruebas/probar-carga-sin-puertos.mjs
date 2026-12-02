/** Puente de pruebas: Java atiende cada petición con MockMvc; no toca un servidor real. */
import assert from 'node:assert/strict';
import readline from 'node:readline';
import { cargarDatos, conEsperaPorLimite, CUENTAS } from '../poblar-datos.mjs';

const lineas = readline.createInterface({ input: process.stdin })[Symbol.asyncIterator]();
let interrumpir = true;
let colegiosCreados = 0;
async function request(ruta, token = '', metodo = 'GET', datos, archivo) {
  // Simula un corte a mitad de la carga para comprobar la recuperación sin duplicados.
  if (interrumpir && ruta === '/institutions' && metodo === 'POST' && ++colegiosCreados === 10) {
    interrumpir = false;
    throw new Error('Interrupción simulada');
  }
  process.stdout.write(JSON.stringify({ ruta, token, metodo, datos, archivo }) + '\n');
  const { value } = await lineas.next();
  const respuesta = JSON.parse(value);
  if (respuesta.status >= 400) {
    const error = new Error(`${metodo} ${ruta}: ${respuesta.status} ${respuesta.body}`);
    error.status = respuesta.status;
    throw error;
  }
  return respuesta.body ? JSON.parse(respuesta.body) : undefined;
}

try {
  let esperas = 0;
  const requestConEspera = conEsperaPorLimite(request, {
    // MockMvc no abre puertos ni espera 15 minutos reales: Java termina la ventana de prueba.
    async esperar() {
      esperas++;
      process.stdout.write(JSON.stringify({ avanzarVentana: true }) + '\n');
      await lineas.next();
    },
    log() {},
  });
  const estado = { password: 'CargaPrueba2026!SoloTest', configuradas: {} };
  const opciones = {
    request: requestConEspera, estado, admin: { email: 'admin@furgonapp.demo', password: 'FurgonDemo2026!' },
    guardar() {}, log() {},
  };
  await assert.rejects(cargarDatos(opciones), /Interrupción simulada/);
  const resumen = await cargarDatos(opciones);
  assert.deepEqual(resumen, { cuentas: 20, colegios: 20, furgonistas: 0, cotizaciones: 0, contratos: 0 });
  assert.equal(esperas, 1, 'Debe respetar y reintentar el límite real de 15 registros');
  const sesion = await request('/auth/login', '', 'POST', opciones.admin);
  const antes = await request('/workspace', sesion.token);
  const emails = new Set(CUENTAS.filter(c => c.role === 'COLEGIO').map(c => c.email));
  const dueños = new Set(antes.users.filter(u => emails.has(u.email)).map(u => u.id));
  const colegios = antes.institutions.filter(c => dueños.has(c.ownerId));
  assert.equal(colegios.length, 20);
  assert.equal(new Set(colegios.map(c => `${c.latitude},${c.longitude}`)).size, 20);
  assert.equal(new Set(colegios.map(c => c.name)).size, 20);
  assert.ok(colegios.every(c => c.commune === 'Macul' && c.address.includes('Santiago')));
  // Haversine mide cada par: ningún colegio del escenario queda a más de 2 km de otro.
  const rad = grados => grados * Math.PI / 180;
  for (const a of colegios) for (const b of colegios) {
    const h = Math.sin(rad(a.latitude - b.latitude) / 2) ** 2 +
      Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(rad(a.longitude - b.longitude) / 2) ** 2;
    assert.ok(6371 * 2 * Math.asin(Math.sqrt(h)) < 2);
  }
  await cargarDatos(opciones);
  const despues = await request('/workspace', sesion.token);
  for (const campo of ['users', 'institutions', 'drivers', 'documents', 'quotes', 'contracts', 'notifications'])
    assert.deepEqual(despues[campo], antes[campo], `La segunda carga modificó ${campo}`);
  // El modo ampliado reutiliza los 20 colegios; no crea otros 20 ni requiere otra clave.
  assert.deepEqual(await cargarDatos({ ...opciones, completo: true }),
    { cuentas: 31, colegios: 20, furgonistas: 3, cotizaciones: 8, contratos: 3 });
  const completo = await request('/workspace', sesion.token);
  await cargarDatos({ ...opciones, completo: true });
  const repetido = await request('/workspace', sesion.token);
  for (const campo of ['users', 'institutions', 'drivers', 'documents', 'quotes', 'contracts', 'notifications'])
    assert.deepEqual(repetido[campo], completo[campo], `Repetir --completo modificó ${campo}`);
  process.stdout.write(JSON.stringify({ terminado: true }) + '\n');
} catch (error) {
  process.stderr.write(String(error.stack) + '\n');
  process.exitCode = 1;
} finally {
  process.stdin.destroy();
}
