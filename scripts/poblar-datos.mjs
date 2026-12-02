/** Carga datos ficticios mediante la API en marcha; funciona con H2 y PostgreSQL. */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';

// Escenario inventado: veinte puntos distintos de Santiago, dentro de un sector de Macul.
// La cuadrícula ocupa aproximadamente 1 x 1,5 km; no son direcciones de colegios reales.
export const COLEGIOS = [
  'Los Arrayanes', 'Nuevo Horizonte', 'El Encuentro', 'Los Canelos', 'La Cordillera',
  'Valle del Sol', 'Los Copihues', 'El Porvenir', 'Las Araucarias', 'Puertas Abiertas',
  'Los Almendros', 'Camino del Saber', 'Villa Esperanza', 'Los Abedules', 'El Mirador',
  'Rinconada Verde', 'Los Robles', 'Senderos del Sur', 'Las Acacias', 'Altos de Macul',
].map((nombre, i) => ({
  clave: `colegio${i + 1}`, nombre,
  address: `Pasaje de Prueba ${i + 1}, Macul, Santiago - FICTICIO`,
  latitude: Number((-33.484 - Math.floor(i / 5) * 0.003).toFixed(6)),
  longitude: Number((-70.607 + (i % 5) * 0.004).toFixed(6)),
}));

export const CUENTAS = [
  ...COLEGIOS.map(c => [c.clave, 'COLEGIO', 'Colegio', c.nombre]),
  ['furgonista1', 'FURGONISTA', 'Carolina', 'Soto'],
  ['furgonista2', 'FURGONISTA', 'Diego', 'Rojas'],
  ['furgonista3', 'FURGONISTA', 'Patricia', 'Vera'],
  ...['Camila', 'Felipe', 'Daniela', 'Andrés', 'Valentina', 'Nicolás', 'Francisca', 'Javier']
    .map((nombre, i) => [`apoderado${i + 1}`, 'APODERADO', nombre, 'Familia de prueba']),
].map(([clave, role, firstName, lastName]) => ({
  clave, role, firstName, lastName, email: `carga.${clave}@furgonapp.test`,
}));

// Imagen PNG válida de un píxel: marcador visual, no fotografía de una persona real.
const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a3ioAAAAASUVORK5CYII=';
const TIPOS = ['LICENCIA', 'ANTECEDENTES', 'HABILITACION_MENORES', 'FOTO_CONDUCTOR', 'FOTO_VEHICULO'];
const TERRITORIO = [
  { latitude: -33.40, longitude: -70.70 },
  { latitude: -33.40, longitude: -70.50 },
  { latitude: -33.60, longitude: -70.50 },
  { latitude: -33.60, longitude: -70.70 },
];

// PDF pequeño pero completo, con texto explícito y tabla de posiciones para poder descargarlo.
function documentoPDF() {
  const texto = 'BT /F1 16 Tf 40 740 Td (FURGONAPP - EJEMPLO SIN VALIDEZ OFICIAL) Tj ET';
  const objetos = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${texto.length} >>\nstream\n${texto}\nendstream`,
  ];
  let pdf = '%PDF-1.4\n';
  const posiciones = [0];
  objetos.forEach((objeto, i) => {
    posiciones.push(Buffer.byteLength(pdf));
    pdf += `${i + 1} 0 obj\n${objeto}\nendobj\n`;
  });
  const inicio = Buffer.byteLength(pdf);
  pdf += `xref\n0 6\n0000000000 65535 f \n`;
  pdf += posiciones.slice(1).map(p => `${String(p).padStart(10, '0')} 00000 n \n`).join('');
  pdf += `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${inicio}\n%%EOF\n`;
  return Buffer.from(pdf).toString('base64');
}

/** request abstrae HTTP para probar la carga completa contra MockMvc sin abrir puertos. */
export async function cargarDatos({ request, admin, estado, guardar, log = console.log, completo = false }) {
  const cuentas = completo ? CUENTAS : CUENTAS.filter(c => c.role === 'COLEGIO');
  const sesionAdmin = await request('/auth/login', '', 'POST', admin);
  if (sesionAdmin.user.role !== 'ADMIN') throw new Error('La cuenta debe ser administradora.');
  const tokenAdmin = sesionAdmin.token;
  const panel = await request('/workspace', tokenAdmin);
  const sesiones = {};
  // Prevalida todas las cuentas existentes antes de modificar perfiles o crear registros nuevos.
  for (const cuenta of cuentas) {
    if (panel.users.some(u => u.email === cuenta.email)) {
      const sesion = await request('/auth/login', '', 'POST', { email: cuenta.email, password: estado.password });
      if (sesion.user.role !== cuenta.role) throw new Error(`Rol inesperado: ${cuenta.email}`);
      sesiones[cuenta.clave] = sesion;
    }
  }
  async function prepararCuenta(cuenta) {
    const sesion = sesiones[cuenta.clave] ?? await request('/auth/register', '', 'POST', {
      email: cuenta.email, password: estado.password,
      firstName: cuenta.firstName, lastName: cuenta.lastName, role: cuenta.role,
    });
    sesiones[cuenta.clave] = sesion;
    if (!estado.configuradas[cuenta.clave]) {
      await request(`/users/${sesion.user.id}`, sesion.token, 'PUT', {
        firstName: cuenta.firstName, lastName: cuenta.lastName, email: cuenta.email,
        rut: '12.345.678-5', phone: '+56 9 0000 0000', address: 'Avenida Macul 3000 - DATOS FICTICIOS',
      });
      // Colegios y furgonistas se marcan completos después de preparar sus relaciones.
      if (cuenta.role === 'APODERADO') {
        estado.configuradas[cuenta.clave] = true;
        guardar();
      }
    }
    log(`Cuenta disponible: ${cuenta.email}`);
    return sesion;
  }

  const subir = (token, tipo) => request('/media', token, 'POST', undefined, {
    data: PNG, mime: 'image/png', nombre: `${tipo}-FICTICIO.png`,
  });
  const colegios = [];
  for (let i = 1; i <= COLEGIOS.length; i++) {
    const ejemplo = COLEGIOS[i - 1];
    const clave = ejemplo.clave;
    const sesion = await prepararCuenta(cuentas.find(c => c.clave === clave));
    const datos = await request('/workspace', sesion.token);
    let colegio = datos.institutions.find(c => c.ownerId === sesion.user.id);
    // Si ya existe, se conserva su identidad y cualquier edición posterior del usuario.
    if (!colegio) {
      const logo = await subir(sesion.token, clave);
      colegio = await request('/institutions', sesion.token, 'POST', {
        name: `Colegio ${ejemplo.nombre} - PRUEBA`, address: ejemplo.address,
        region: 'Región Metropolitana', commune: 'Macul',
        placeId: `furgonapp-ficticio-${clave}`, latitude: ejemplo.latitude, longitude: ejemplo.longitude,
        phone: '+56 2 0000 0000', email: sesion.user.email, rbd: `PRUEBA-${i}`,
        description: 'Colegio ficticio en Santiago, sector Macul. Ubicación ilustrativa para probar búsquedas cercanas.',
        logoId: logo.id, primaryColor: i % 2 === 1 ? '#178A45' : '#2458A6', secondaryColor: '#FFFFFF',
      });
    }
    colegios.push(colegio);
    estado.configuradas[clave] = true;
    guardar();
    log(`Colegios listos: ${i}/${COLEGIOS.length} - ${colegio.name}`);
  }

  // La carga rápida termina aquí. El escenario con familias y viajes es opcional.
  if (!completo) return resumirCarga(await request('/workspace', tokenAdmin), sesiones, log);
  for (const cuenta of cuentas.filter(c => c.role !== 'COLEGIO')) await prepararCuenta(cuenta);
  const furgonistas = [];
  for (let i = 1; i <= 3; i++) {
    const clave = `furgonista${i}`;
    const sesion = sesiones[clave];
    const datos = await request('/workspace', sesion.token);
    const conductor = datos.drivers.find(d => d.userId === sesion.user.id);
    if (!estado.configuradas[clave]) {
      const foto = conductor.photoId ? { id: conductor.photoId } : await subir(sesion.token, clave);
      await request(`/drivers/${conductor.id}`, sesion.token, 'PUT', {
        bio: 'Transporte escolar FICTICIO para pruebas del sistema.', photoId: foto.id,
      });
      await request(`/drivers/${conductor.id}/vehicle`, sesion.token, 'PUT', {
        plate: `TEST-0${i}`, brand: ['Hyundai', 'Mercedes-Benz', 'Peugeot'][i - 1],
        model: ['H1', 'Sprinter', 'Boxer'][i - 1], manufactureYear: 2022,
        color: 'Amarillo', capacity: 16, photoId: foto.id,
      });
      await request(`/drivers/${conductor.id}/coverage`, sesion.token, 'PUT', {
        region: 'Región Metropolitana', communes: ['Macul', 'Ñuñoa', 'La Florida'],
        institutionIds: colegios.map(c => c.id), territory: TERRITORIO,
      });
      for (const tipo of TIPOS) {
        const fotoDocumento = tipo.startsWith('FOTO_');
        let documento = datos.documents.find(d => d.driverId === conductor.id && d.type === tipo);
        if (!documento) documento = await request(`/drivers/${conductor.id}/documents`, sesion.token, 'POST', undefined, {
          data: fotoDocumento ? PNG : documentoPDF(), mime: fotoDocumento ? 'image/png' : 'application/pdf',
          nombre: `${tipo}-EJEMPLO-SIN-VALIDEZ.${fotoDocumento ? 'png' : 'pdf'}`, type: tipo,
        });
        await request(`/admin/documents/${documento.id}`, tokenAdmin, 'PATCH', {
          status: 'APROBADO', note: 'DATOS FICTICIOS - documento de ejemplo sin validez oficial.',
        });
      }
      await request(`/drivers/${conductor.id}/submit`, sesion.token, 'POST');
      await request(`/admin/drivers/${conductor.id}`, tokenAdmin, 'PATCH', { status: 'APROBADO' });
      estado.configuradas[clave] = true;
      guardar();
    }
    furgonistas.push({ ...conductor, token: sesion.token });
  }

  // Una cotización por familia. Busca en el servidor antes de crear: repetir no duplica cupos.
  for (let i = 1; i <= 8; i++) {
    const sesion = sesiones[`apoderado${i}`];
    // Conserva las asociaciones de la primera versión de la carga, que usaba dos colegios.
    const colegio = colegios[(i - 1) % 2];
    const conductor = furgonistas[(i - 1) % furgonistas.length];
    const direccion = `Avenida Macul ${4000 + i} - CARGA FICTICIA ${i}`;
    let datos = await request('/workspace', sesion.token);
    if (!datos.savedInstitutionIds.includes(colegio.id))
      await request(`/guardians/me/institutions/${colegio.id}`, sesion.token, 'POST');
    let cotizacion = datos.quotes.find(q => q.address === direccion && q.driverId === conductor.id && q.institutionId === colegio.id);
    // Una cotización ya existente puede haber sido utilizada en un ensayo: se respeta su avance.
    if (cotizacion && !estado.cotizacionesPendientes?.includes(cotizacion.id)) continue;
    if (!cotizacion) {
      const creada = await request('/quotes', sesion.token, 'POST', {
        driverId: conductor.id, institutionId: colegio.id, address: direccion, commune: 'Macul',
        latitude: -33.50, longitude: -70.60,
      });
      estado.cotizacionesPendientes ??= [];
      estado.cotizacionesPendientes.push(creada.id);
      guardar();
      datos = await request('/workspace', sesion.token);
      cotizacion = datos.quotes.find(q => q.id === creada.id);
    }
    // Escenario: 2 solicitudes, 2 ofertas, 3 contratos y 1 rechazo, con avisos de la API.
    if (i > 2 && ['SOLICITADA', 'EN_REVISION'].includes(cotizacion.status)) {
      await request(`/quotes/${cotizacion.id}/offer`, conductor.token, 'POST', { monthlyPrice: cotizacion.suggestedPrice });
      cotizacion.status = 'OFERTA_ENVIADA';
    }
    if (i >= 5 && i <= 7 && cotizacion.status === 'OFERTA_ENVIADA')
      await request(`/quotes/${cotizacion.id}/accept`, sesion.token, 'POST');
    if (i === 8 && cotizacion.status === 'OFERTA_ENVIADA')
      await request(`/quotes/${cotizacion.id}/reject`, sesion.token, 'POST');
    estado.cotizacionesPendientes = estado.cotizacionesPendientes.filter(id => id !== cotizacion.id);
    guardar();
  }
  return resumirCarga(await request('/workspace', tokenAdmin), sesiones, log);
}

function resumirCarga(final, sesiones, log) {
  const ids = new Set(Object.values(sesiones).map(s => s.user.id));
  const resumen = {
    cuentas: final.users.filter(u => ids.has(u.id)).length,
    colegios: final.institutions.filter(c => ids.has(c.ownerId)).length,
    furgonistas: final.drivers.filter(d => ids.has(d.userId)).length,
    cotizaciones: final.quotes.filter(q => ids.has(q.guardianId)).length,
    contratos: final.contracts.filter(c => final.quotes.some(q => q.id === c.quoteId && ids.has(q.guardianId))).length,
  };
  log(`Carga terminada: ${JSON.stringify(resumen)}`);
  return resumen;
}

/** Respeta la ventana de registro del servidor; guarda el progreso antes de esperar. */
export function conEsperaPorLimite(request, { esperar, log = console.log } = {}) {
  esperar ??= async () => {
    for (let minutos = 15; minutos > 0; minutos--) {
      log(`Límite de registro: continúa automáticamente en unos ${minutos} min. Mantén esta terminal abierta.`);
      await new Promise(resolve => setTimeout(resolve, 60001));
    }
  };
  return async (...args) => {
    for (;;) {
      try { return await request(...args); }
      catch (error) {
        if (args[0] !== '/auth/register' || error.status !== 429) throw error;
        await esperar();
      }
    }
  };
}

/** Adaptador HTTP: no sigue redirecciones para no reenviar credenciales a otro destino. */
export function clienteHTTP(base) {
  return async (ruta, token = '', metodo = 'GET', datos, archivo) => {
    let body = datos === undefined ? undefined : JSON.stringify(datos);
    if (archivo) {
      body = new FormData();
      body.set('file', new Blob([Buffer.from(archivo.data, 'base64')], { type: archivo.mime }), archivo.nombre);
      if (archivo.type) body.set('type', archivo.type);
    }
    let respuesta;
    try {
      respuesta = await fetch(base + ruta, {
        method: metodo, redirect: 'error', signal: AbortSignal.timeout(30000),
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(!archivo && datos !== undefined ? { 'Content-Type': 'application/json' } : {}) }, body,
      });
    } catch {
      throw new Error(`No se pudo conectar a ${base}. Mantén FurgonApp encendido y ejecuta esto en su servidor.`);
    }
    const texto = await respuesta.text();
    if (!respuesta.ok) {
      const error = new Error(`${metodo} ${ruta}: HTTP ${respuesta.status}. ${respuesta.status === 429 ? 'Espera 15 minutos antes de repetir: límite de registros o accesos.' : 'La API rechazó la operación; revisa el log del backend.'}`);
      error.status = respuesta.status;
      throw error;
    }
    return texto ? JSON.parse(texto) : undefined;
  };
}

async function principal() {
  if (process.argv.includes('--ayuda')) {
    console.log('Desde la raíz del proyecto, con el servidor encendido:\n  node scripts/poblar-datos.mjs\nCarga 20 colegios ficticios cercanos en Santiago (Macul).\nOpcional: --completo agrega 3 furgonistas, 8 familias, 8 cotizaciones y 3 contratos.\nOpcional: --api http://127.0.0.1:3000/api\nSi alcanza el límite de registro, espera 15 min y continúa automáticamente.\nAdministrador alternativo: FURGONAPP_ADMIN_EMAIL y FURGONAPP_ADMIN_PASSWORD.');
    return;
  }
  const completo = process.argv.includes('--completo');
  const args = process.argv.slice(2).filter(arg => arg !== '--completo');
  if (args.length && !(args.length === 2 && args[0] === '--api')) throw new Error('Usa --ayuda para ver los argumentos.');
  const url = new URL(args[1] ?? 'http://127.0.0.1:8080/api');
  if (url.protocol !== 'http:' || !['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) || url.username || url.password || url.search || url.hash || url.pathname !== '/api')
    throw new Error('--api debe apuntar a http://127.0.0.1:PUERTO/api en el computador del servidor.');
  const root = process.cwd();
  if (!fs.existsSync(path.join(root, 'backend/pom.xml'))) throw new Error('Ejecuta el comando desde la carpeta raíz de FurgonApp.');
  const tools = path.join(root, '.tools');
  fs.mkdirSync(tools, { recursive: true });
  const archivo = path.join(tools, 'carga-datos-local.json');
  const estado = fs.existsSync(archivo) ? JSON.parse(fs.readFileSync(archivo, 'utf8')) : {
    version: 1, api: url.href, password: crypto.randomBytes(18).toString('base64url'), configuradas: {},
  };
  if (estado.api !== url.href) throw new Error('La carga guardada pertenece a otra dirección de API. Usa la dirección original.');
  const guardar = () => {
    fs.writeFileSync(archivo + '.tmp', JSON.stringify(estado, null, 2) + '\n', { mode: 0o600 });
    fs.renameSync(archivo + '.tmp', archivo);
  };
  // Guarda la clave ANTES del primer registro para poder recuperar una carga interrumpida.
  guardar();
  const request = conEsperaPorLimite(clienteHTTP(url.href));
  let admin;
  if (process.env.FURGONAPP_ADMIN_EMAIL || process.env.FURGONAPP_ADMIN_PASSWORD) {
    if (!process.env.FURGONAPP_ADMIN_EMAIL || !process.env.FURGONAPP_ADMIN_PASSWORD) throw new Error('Configura ambas variables del administrador.');
    admin = { email: process.env.FURGONAPP_ADMIN_EMAIL, password: process.env.FURGONAPP_ADMIN_PASSWORD };
  } else {
    const config = path.join(tools, 'local.properties');
    const clave = fs.existsSync(config) ? fs.readFileSync(config, 'utf8').match(/^app\.bootstrap\.admin-password=(.+)$/m)?.[1].trim() : undefined;
    const candidatas = [
      ...(clave ? [{ email: 'admin@furgonapp.local', password: clave }] : []),
      { email: 'administrador@presentacion.local', password: 'administrador' },
    ];
    for (const candidata of candidatas) {
      try { await request('/auth/login', '', 'POST', candidata); admin = candidata; break; }
      catch (error) { if (error.status !== 401) throw error; }
    }
    if (!admin) throw new Error('No se encontró el administrador. Configura FURGONAPP_ADMIN_EMAIL y FURGONAPP_ADMIN_PASSWORD con la cuenta del servidor.');
  }
  await cargarDatos({ request, admin, estado, guardar, completo });
  const cuentasArchivo = path.join(tools, 'CUENTAS-CARGA.md');
  fs.writeFileSync(cuentasArchivo, '# Cuentas ficticias de la carga\n\nContraseña común generada para esta instalación: `' + estado.password + '`\n\n' +
    CUENTAS.filter(c => estado.configuradas[c.clave]).map(c => `- ${c.role}: ${c.email}`).join('\n') + '\n', { mode: 0o600 });
  console.log('Correos y contraseña: .tools/CUENTAS-CARGA.md (privado; no subir a Git).\nActualiza la página para ver los datos.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href)
  principal().catch(error => { console.error(error.message); process.exitCode = 1; });
