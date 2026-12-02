/** Navegador visible: opera formularios reales, explica cada etapa y conserva evidencia. */
import { chromium, expect as comprobar } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { nuevaEjecucion, Ritmo, htmlInforme, resumenDeResultados } from './soporte.mjs';
import { VistaDemostracion, iniciarVisor, ROLES_VISOR } from './visor.mjs';
const expect = comprobar.configure({timeout:20000});

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2);
const valor = (nombre, defecto) => args.includes(nombre) ? args[args.indexOf(nombre) + 1] : defecto;
if (args.includes('--ayuda')) {
  console.log('node frontend/demostracion/recorrido.mjs --url https://SERVIDOR --pausa 12 [--manual] [--verificar] [--headless]\nUna pestaña de Edge: Todos juntos, Uno por uno o un rol concreto. Empieza pausado y crea un colegio distinto por ejecución.\nCredenciales ADMIN alternativas: FURGONAPP_ADMIN_EMAIL / FURGONAPP_ADMIN_PASSWORD.');
  process.exit(0);
}
const destino = new URL(valor('--url', 'http://127.0.0.1:3000'));
if (!['http:', 'https:'].includes(destino.protocol) || destino.username || destino.password)
  throw new Error('Usa una URL HTTP/HTTPS sin credenciales.');
const origin = destino.origin;
const verificar = args.includes('--verificar');
if(args.includes('--headless')&&!verificar)throw new Error('--headless requiere --verificar para no dejar el recorrido esperando sin controles.');
const pausa = Number(valor('--pausa', '12'));
if (!Number.isFinite(pausa) || pausa < 1 || pausa > 120) throw new Error('--pausa debe estar entre 1 y 120 segundos.');
const ritmo = new Ritmo(pausa, args.includes('--manual'));
const vista = new VistaDemostracion(ritmo);
if (verificar) { ritmo.pausado = false; ritmo.segundos = 0; }
const identidad = nuevaEjecucion();
const directorio = path.join(root, '.tools', 'demostraciones', identidad.id);
fs.mkdirSync(path.join(directorio, 'evidencias'), {recursive:true});
const admin = {
  email: process.env.FURGONAPP_ADMIN_EMAIL ?? 'administrador@presentacion.local',
  password: process.env.FURGONAPP_ADMIN_PASSWORD ?? 'administrador',
};
const cuentas = Object.fromEntries(['colegio','furgonista','apoderado'].map(rol => [rol, {
  email: identidad.correo(rol), password: identidad.password,
  firstName: {colegio:'Comunidad',furgonista:'Conductor',apoderado:'Familia'}[rol], lastName: identidad.apellido,
}]));
// Nunca incluye contraseñas ni JWT en el informe público de resultados.
fs.writeFileSync(path.join(directorio, 'cuentas-privadas.json'), JSON.stringify(cuentas, null, 2), {mode:0o600});
const informe = {id:identidad.id, colegio:identidad.colegio, url:origin, inicio:new Date().toISOString(), resultados:[]};
const paginas = {}, datos = {}, pasos = [];
let actual = null, mensaje = {}, panelActual = {}, browser, visor, navegadorVisor;
let capturando = true, ocupado = false, terminado = false;
const limpiar = texto => String(texto).replaceAll(identidad.password, '[clave oculta]')
  .replaceAll(admin.password, '[clave oculta]').replace(/Bearer\s+[\w.-]+/g, 'Bearer [oculto]')
  .replace(/([?&](?:key|token|password)=)[^\s&"']+/gi, '$1[oculto]').slice(0, 1600);
function guardarInforme() {
  fs.writeFileSync(path.join(directorio, 'resultado.json'), JSON.stringify(informe, null, 2));
  fs.writeFileSync(path.join(directorio, 'resultado.html'), htmlInforme(informe));
}
class Bloqueo extends Error {}
function paso(id, rol, titulo, texto, ejecutar, requiere = []) {
  const resultado = {id, rol, titulo, texto, estado:'PENDIENTE', detalle:'Todavía no ejecutado.'};
  informe.resultados.push(resultado); pasos.push({resultado, ejecutar, requiere});
}
function aprobado(id) { return informe.resultados.find(r => r.id === id)?.estado === 'APROBADA'; }
async function actualizarPanel() {
  // El panel vive en la pestaña del visor; las cuatro aplicaciones mantienen sus formularios.
  panelActual={...mensaje};
}
async function mostrar(rol) {
  vista.activo=rol; actual = paginas[rol]; await actual.bringToFront(); await actualizarPanel(); return actual;
}
async function explicar(titulo, texto) {
  mensaje = {...mensaje, titulo, texto}; await actualizarPanel();
  await ritmo.esperar({informar:seg => {
    mensaje.estado = ritmo.pausado ? 'Pausado · puedes explicar con calma' : ritmo.manual ? 'Modo manual · pulsa Siguiente' : `Próximo paso en ${seg} s`;
    void actualizarPanel();
  }});
}
async function resaltar(locator) {
  await locator.scrollIntoViewIfNeeded();
  await locator.evaluate(el => { el.style.outline = '4px solid #e5b643'; el.style.outlineOffset = '4px'; });
}
async function pulsar(locator) { await resaltar(locator); await locator.click(); }
async function escribir(page, label, texto) {
  const campo = page.getByLabel(label, {exact:true});
  await resaltar(campo); await campo.fill(''); await campo.pressSequentially(String(texto), {delay:verificar ? 0 : 35});
}
async function elegirColor(page, label, color) {
  const campo=page.getByLabel(label); await resaltar(campo);
  // El selector de color nativo no siempre emite el cambio que React espera con fill().
  // Cambia el control HTML y emite sus eventos; el guardado sigue usando el formulario real.
  await campo.evaluate((input,valor)=>{
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,valor);
    input.dispatchEvent(new Event('input',{bubbles:true}));
    input.dispatchEvent(new Event('change',{bubbles:true}));
  },color);
}
async function toast(page, texto) { await expect(page.locator('.toast')).toContainText(texto, {timeout:20000}); }
async function peticionDeBoton(page, ruta, metodo, accion, esperado = 200) {
  const respuesta = page.waitForResponse(r => new URL(r.url()).pathname === '/api' + ruta && r.request().method() === metodo, {timeout:25000});
  await accion(); const response = await respuesta;
  expect(response.status(), `${metodo} ${ruta}`).toBe(esperado);
  const texto = await response.text(); return texto ? JSON.parse(texto) : undefined;
}
async function consultar(rol, ruta, estado = 200, metodo = 'GET', body) {
  const d = datos[rol];
  if (!d?.token) throw new Bloqueo(`No hay sesión de ${rol}.`);
  const response = await paginas[rol].request.fetch(origin + '/api' + ruta, {
    method:metodo, headers:{Authorization:`Bearer ${d.token}`}, data:body,
  });
  expect(response.status(), `API ${rol}: ${metodo} ${ruta}`).toBe(estado);
  const texto = await response.text(); return texto ? JSON.parse(texto) : undefined;
}
async function panel(rol) { return consultar(rol, '/workspace'); }
async function menu(rol, nombre) {
  const page = await mostrar(rol);
  await pulsar(page.locator('nav').getByRole('link', {name:nombre, exact:true}));
  await expect(page.locator('main h1')).toBeVisible(); return page;
}
async function login(rol, credenciales) {
  const page = await mostrar(rol); await page.goto(origin);
  await escribir(page, 'Correo electrónico', credenciales.email);
  await page.getByLabel('Contraseña', {exact:true}).fill(credenciales.password);
  const sesion = await peticionDeBoton(page, '/auth/login', 'POST', () => pulsar(page.getByRole('button', {name:'Ingresar',exact:true})));
  datos[rol] = sesion; await expect(page.locator('main h1')).toBeVisible();
}
async function registrar(rol) {
  const page = await mostrar(rol); await page.goto(origin);
  await pulsar(page.getByRole('button', {name:'Crear cuenta',exact:true}));
  await page.getByLabel('Tipo de cuenta').selectOption(rol.toUpperCase());
  const c = cuentas[rol];
  for (const [label,key] of [['Nombre','firstName'],['Apellido','lastName'],['Correo electrónico','email']]) await escribir(page,label,c[key]);
  await page.getByLabel('Contraseña',{exact:true}).fill(c.password);
  await page.getByLabel('Confirmar contraseña',{exact:true}).fill(c.password);
  datos[rol] = await peticionDeBoton(page, '/auth/register', 'POST', () => pulsar(page.getByRole('button',{name:'Registrarme',exact:true})), 201);
  await expect(page.locator('main h1')).toBeVisible();
}
async function datosPersonales(rol) {
  const page = await mostrar(rol);
  await escribir(page,'RUT','12.345.678-5'); await escribir(page,'Teléfono','+56 9 0000 0000');
  await escribir(page,'Dirección','Avenida Macul 3000, Macul - ENSAYO FICTICIO');
  await pulsar(page.getByRole('button',{name:'Guardar datos',exact:true}));
  await toast(page,'Datos personales actualizados');
  const w = await panel(rol); expect(w.user.phone).toBe('+56 9 0000 0000');
}
async function imagen(page, texto) {
  // Archivo ilustrativo generado para este ensayo; no usa fotos ni documentos personales.
  const base64 = await page.evaluate(texto => {
    const canvas = document.createElement('canvas'); canvas.width=640; canvas.height=400;
    const ctx = canvas.getContext('2d'); ctx.fillStyle='#17694a'; ctx.fillRect(0,0,640,400);
    ctx.fillStyle='#f5de91'; ctx.font='bold 38px Arial'; ctx.textAlign='center';
    ctx.fillText('FURGONAPP',320,120); ctx.font='28px Arial'; ctx.fillText(texto,320,210);
    ctx.font='19px Arial'; ctx.fillText('EJEMPLO FICTICIO · SIN VALIDEZ OFICIAL',320,300);
    return canvas.toDataURL('image/png').split(',')[1];
  },texto);
  return {name:'ensayo-sin-validez.png',mimeType:'image/png',buffer:Buffer.from(base64,'base64')};
}
async function seleccionarDireccion(page, query) {
  const host = page.locator('gmp-place-autocomplete'); await expect(host).toBeVisible({timeout:30000});
  await host.scrollIntoViewIfNeeded(); const caja = await host.boundingBox();
  // Google usa shadow DOM cerrado. Clic y teclado reales, sin inyectar una ubicación ficticia.
  await page.mouse.click(caja.x + Math.min(160,caja.width/2), caja.y + caja.height/2);
  await page.keyboard.press('ControlOrMeta+A'); await page.keyboard.type(query,{delay:verificar ? 20 : 65});
  await page.waitForTimeout(1800); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter');
  try { await expect(page.locator('.pickup-confirmed')).toBeVisible({timeout:15000}); }
  catch {
    if (verificar) throw new Bloqueo('Google Places no confirmó la dirección real; no se simuló su respuesta.');
    ritmo.pausado = true;
    // Aquí el automatizador espera: permite usar la vista ampliada para elegir la sugerencia.
    ocupado = false;
    try {
      await explicar('Selecciona la dirección de Google', 'Amplía este rol y elige una sugerencia visible. Después vuelve a Todos juntos o Uno por uno y pulsa Siguiente. No basta con escribir la dirección.');
    } finally { ocupado = true; }
    await expect(page.locator('.pickup-confirmed')).toBeVisible({timeout:15000});
  }
  await expect(page.locator('.pickup-confirmed')).toContainText(/Macul/i);
}

// El plan cubre operaciones y validaciones, además de visitar cada opción real del menú.
paso('acceso-admin','admin','Administrador: entrar al sistema','La sesión permite revisar documentos, cuentas y capacidad. Aquí comienza la supervisión.',async()=>{
  await login('admin',admin);
});
paso('login-incorrecto','apoderado','Rechazo de una contraseña incorrecta','Un intento con una cuenta ficticia inexistente debe mostrar un error y conservar el formulario.',async()=>{
  const p=await mostrar('apoderado'); await p.goto(origin);
  await escribir(p,'Correo electrónico',cuentas.apoderado.email); await p.getByLabel('Contraseña',{exact:true}).fill('ClaveIncorrectaDeEnsayo');
  await peticionDeBoton(p,'/auth/login','POST',()=>pulsar(p.getByRole('button',{name:'Ingresar',exact:true})),401);
  await expect(p.getByRole('alert').filter({hasText:/incorrect|desactivad/i})).toBeVisible();
});
paso('registro-colegio','colegio','Crear una cuenta de colegio nueva','Cada ejecución utiliza un correo y un nombre distintos. Los registros del ensayo anterior se conservan.',()=>registrar('colegio'),['acceso-admin']);
paso('formulario-colegio','colegio','Identidad del nuevo colegio','Completa nombre, contacto, descripción, colores y logo. La vista previa permite explicar su identidad institucional.',async()=>{
  const p=await mostrar('colegio');
  await escribir(p,'Nombre del establecimiento',identidad.colegio); await escribir(p,'RBD (opcional)','ENSAYO');
  await escribir(p,'Teléfono','+56 2 0000 0000'); await escribir(p,'Descripción','Comunidad ficticia de Macul para la demostración '+identidad.id);
  await elegirColor(p,/^Color principal/,'#17694a'); await elegirColor(p,/^Color secundario/,'#f5de91');
  await p.getByLabel(/Logo institucional/).setInputFiles(await imagen(p,'COLEGIO DE DEMOSTRACIÓN')); await toast(p,'Logo cargado');
  await expect(p.getByRole('button',{name:'Guardar institución',exact:true})).toBeDisabled();
},['registro-colegio']);
paso('direccion-colegio','colegio','Confirmar la ubicación con Google','Se consulta Google Places de verdad. La institución solo se puede guardar después de seleccionar una sugerencia.',async()=>{
  await seleccionarDireccion(await mostrar('colegio'),'Avenida Macul 3000, Macul, Santiago, Chile');
},['formulario-colegio']);
paso('guardar-colegio','colegio','Guardar el colegio y comprobar persistencia','El servidor debe devolver una institución nueva con nombre, logo y coordenadas. Actualizar la página conserva los datos.',async()=>{
  const p=await mostrar('colegio'); const c=await peticionDeBoton(p,'/institutions','POST',()=>pulsar(p.getByRole('button',{name:'Guardar institución',exact:true})),200);
  datos.colegio.institutionId=c.id; expect(c.name).toBe(identidad.colegio); expect(c.latitude).toEqual(expect.any(Number));
  await p.reload(); await expect(p.getByLabel('Nombre del establecimiento')).toHaveValue(identidad.colegio);
},['direccion-colegio']);
paso('editar-colegio','colegio','Editar la institución creada','Comprueba la actualización del colegio, separada de su creación inicial.',async()=>{
  const p=await mostrar('colegio'); await escribir(p,'Descripción','Descripción editada en el ensayo '+identidad.id);
  await peticionDeBoton(p,`/institutions/${datos.colegio.institutionId}`,'PUT',()=>pulsar(p.getByRole('button',{name:'Guardar institución',exact:true})));
  await toast(p,'Institución y tema guardados');
},['guardar-colegio']);
paso('cuenta-colegio','colegio','Datos personales del colegio','La cuenta que administra el establecimiento también conserva su información de contacto.',async()=>{
  await menu('colegio','Mi cuenta'); await datosPersonales('colegio');
},['guardar-colegio']);
paso('registro-furgonista','furgonista','Registrar al furgonista del ensayo','El nuevo conductor parte sin aprobar. Crear una cuenta no lo habilita para recibir solicitudes.',()=>registrar('furgonista'),['guardar-colegio']);
paso('perfil-incompleto','furgonista','Validar un perfil incompleto','Solicitar revisión sin datos ni documentos debe ser rechazado por el servidor.',async()=>{
  const p=await menu('furgonista','Mi perfil y vehículo'); const w=await panel('furgonista'); datos.furgonista.driverId=w.drivers[0].id;
  await peticionDeBoton(p,`/drivers/${datos.furgonista.driverId}/submit`,'POST',()=>pulsar(p.getByRole('button',{name:'Solicitar revisión',exact:true})),400);
  await expect(p.locator('.toast[role="alert"]')).toBeVisible();
},['registro-furgonista']);
paso('datos-furgonista','furgonista','Completar los datos del conductor','Guarda RUT y contacto ficticios; luego prepara una presentación y una imagen ilustrativa.',async()=>{
  const p=await menu('furgonista','Mi perfil y vehículo'); await datosPersonales('furgonista');
  await pulsar(p.getByRole('button',{name:'1 Datos personales',exact:true}));
  await escribir(p,'Acerca de tu servicio','Transporte escolar ficticio de la demostración '+identidad.id);
  await p.getByLabel(/Foto de perfil/).setInputFiles(await imagen(p,'CONDUCTOR FICTICIO')); await toast(p,'Fotografía de perfil actualizada');
  await pulsar(p.getByRole('button',{name:'Guardar presentación',exact:true}));
  datos.furgonista.name=(await panel('furgonista')).drivers[0].name;
},['perfil-incompleto']);
paso('vehiculo','furgonista','Registrar vehículo y capacidad','La patente es nueva en cada ensayo. Se configura un asiento para comprobar luego la reserva del último cupo.',async()=>{
  const p=await mostrar('furgonista'); await pulsar(p.getByRole('button',{name:'2 Mi vehículo',exact:true}));
  for(const [label,value] of [['Patente',identidad.patente],['Marca','Hyundai'],['Modelo','H1'],['Color','Amarillo'],['Año',2022],['Capacidad total de pasajeros',1]]) await escribir(p,label,value);
  await p.getByLabel(/Fotografía del furgón/).setInputFiles(await imagen(p,'VEHÍCULO FICTICIO')); await toast(p,'Fotografía cargada');
  await pulsar(p.getByRole('button',{name:'Guardar vehículo y continuar',exact:true})); await toast(p,'Vehículo actualizado');
},['datos-furgonista']);
const docLabels=['Licencia de conducir','Certificado de antecedentes','Habilitación para trabajar con menores','Fotografía del conductor','Fotografía del vehículo'];
paso('documentos','furgonista','Subir los cinco documentos de ejemplo','Los archivos llevan la indicación de ensayo sin validez oficial. Quedan pendientes de revisión administrativa.',async()=>{
  const p=await mostrar('furgonista');
  for(const label of docLabels) {
    const archivo=await imagen(p,label);
    await peticionDeBoton(p,`/drivers/${datos.furgonista.driverId}/documents`,'POST',()=>p.getByLabel('Subir '+label,{exact:true}).setInputFiles(archivo));
    await toast(p,'Documento recibido'); await expect(p.getByLabel('Subir '+label,{exact:true})).toBeEnabled();
  }
  const w=await panel('furgonista'); expect(w.documents).toHaveLength(5); datos.furgonista.documentId=w.documents[0].id;
},['vehiculo']);
paso('descargar-documento','furgonista','Descargar un documento privado','El dueño puede descargar sus propios documentos; más adelante se prueba que el apoderado no tenga ese permiso.',async()=>{
  const p=await mostrar('furgonista'); const descarga=p.waitForEvent('download');
  await pulsar(p.getByRole('button',{name:'Descargar Licencia de conducir',exact:true}));
  const archivo=await descarga; expect(await archivo.failure()).toBeNull();
  await archivo.saveAs(path.join(directorio,'documento-de-ejemplo.png'));
},['documentos']);
paso('cobertura','furgonista','Dibujar cobertura de seis puntos y asociar el nuevo colegio','Dibuja una zona azul de seis vértices en Google Maps. Prueba deshacer y volver a dibujar, termina el contorno y selecciona la institución del ensayo.',async()=>{
  const p=await menu('furgonista','Área de cobertura');
  const zona=p.getByLabel('Mapa para dibujar zona de trabajo',{exact:true}); await expect(zona.locator('.gm-style')).toBeVisible({timeout:30000});
  const vertices=[[.32,.20],[.68,.20],[.82,.50],[.68,.80],[.32,.80],[.18,.50]];
  const dibujarSeis=async()=>{
    for(let i=0;i<vertices.length;i++) {
      // Los botones pueden desplazar la página: obtiene la posición vigente antes de cada clic.
      await zona.scrollIntoViewIfNeeded(); const caja=await zona.boundingBox(); const [x,y]=vertices[i];
      await p.mouse.click(caja.x+caja.width*x,caja.y+caja.height*y);
      await expect(p.locator('.territory-editor [role="status"]')).toContainText(`${i+1} puntos`);
    }
  };
  await dibujarSeis();
  await pulsar(p.getByRole('button',{name:'Deshacer último punto',exact:true}));
  await expect(p.locator('.territory-editor [role="status"]')).toContainText('5 puntos');
  await pulsar(p.getByRole('button',{name:'Borrar zona y dibujar otra',exact:true}));
  await dibujarSeis();
  await expect(p.locator('.territory-editor [role="status"]')).toContainText('6 puntos');
  await pulsar(p.getByRole('button',{name:'Terminar dibujo',exact:true}));
  await p.getByRole('combobox',{name:'Buscar institución por nombre'}).fill(identidad.colegio);
  const fila=p.locator('.school-result').filter({hasText:identidad.colegio});
  await pulsar(fila.getByRole('button',{name:'Seleccionar institución',exact:true}));
  await pulsar(p.getByRole('button',{name:'Guardar cobertura',exact:true})); await toast(p,'Cobertura actualizada');
  const w=await panel('furgonista'); expect(w.drivers[0].territory).toHaveLength(6); expect(w.drivers[0].institutionIds).toContain(datos.colegio.institutionId);
},['documentos']);
paso('tutorial','furgonista','Reproducir y cerrar la ayuda para dibujar la zona','El tutorial se reproduce en silencio para que puedas explicar. Cerrar la ayuda debe pausar el video.',async()=>{
  const p=await mostrar('furgonista'); const ayuda=p.locator('.territory-tutorial summary'); await pulsar(ayuda);
  const video=p.getByLabel('Video: cómo delimitar tu zona de trabajo'); await expect(video).toBeVisible();
  await video.evaluate(v=>{v.muted=true; return v.play();});
  await expect.poll(()=>video.evaluate(v=>v.currentTime)).toBeGreaterThan(0);
  await pulsar(ayuda); await expect.poll(()=>video.evaluate(v=>v.paused)).toBe(true);
},['cobertura']);
paso('enviar-revision','furgonista','Solicitar la revisión del perfil completo','Ahora que existen datos, fotos, vehículo, documentos y cobertura, el estado debe pasar a pendiente de verificación.',async()=>{
  const p=await menu('furgonista','Mi perfil y vehículo'); await pulsar(p.getByRole('button',{name:'Solicitar revisión',exact:true})); await toast(p,'Perfil enviado a revisión');
  expect((await panel('furgonista')).drivers[0].status).toBe('PENDIENTE_VERIFICACION');
},['cobertura']);
paso('revision-documentos','admin','Revisar los cinco documentos','El administrador filtra al conductor del ensayo y aprueba uno a uno sus documentos de ejemplo.',async()=>{
  const p=await menu('admin','Documentación'); await p.getByLabel('Filtrar documentos por furgonista').selectOption({label:datos.furgonista.name});
  for(const label of docLabels) {
    const fila=p.getByRole('row').filter({hasText:label}).filter({hasText:datos.furgonista.name});
    await pulsar(fila.getByRole('button',{name:'Revisar',exact:true}));
    await escribir(p,'Observación de la revisión','Revisión de ejemplo, sin validez oficial. Ensayo '+identidad.id);
    if(label===docLabels[0]) {
      await pulsar(p.getByRole('dialog').getByRole('button',{name:'Rechazar',exact:true})); await expect(p.getByRole('dialog')).toBeHidden();
      await expect(fila).toContainText('Rechazado'); await pulsar(fila.getByRole('button',{name:'Revisar',exact:true}));
      await pulsar(p.getByRole('dialog').getByRole('button',{name:'Pendiente',exact:true})); await expect(p.getByRole('dialog')).toBeHidden();
      await expect(fila).toContainText('Pendiente'); await pulsar(fila.getByRole('button',{name:'Revisar',exact:true}));
    }
    await pulsar(p.getByRole('dialog').getByRole('button',{name:'Aprobar',exact:true})); await expect(p.getByRole('dialog')).toBeHidden();
  }
  expect((await panel('admin')).documents.filter(d=>d.driverId===datos.furgonista.driverId).every(d=>d.status==='APROBADO')).toBe(true);
},['enviar-revision','acceso-admin']);
paso('aprobar-perfil','admin','Aprobar al conductor del ensayo','La aprobación habilita al conductor para aparecer en la búsqueda de transporte. No se aprueban perfiles ajenos.',async()=>{
  const p=await menu('admin','Furgonistas'); const fila=p.getByRole('row').filter({hasText:datos.furgonista.name});
  await pulsar(fila.getByRole('button',{name:'Rechazar',exact:true})); await expect(fila).toContainText('Rechazado');
  await pulsar(fila.getByRole('button',{name:'Aprobar',exact:true})); await expect(fila).toContainText('Aprobado');
  expect((await panel('admin')).drivers.find(d=>d.id===datos.furgonista.driverId).status).toBe('APROBADO');
},['revision-documentos']);
paso('registro-apoderado','apoderado','Registrar a la familia del ensayo','El apoderado tendrá una sesión propia, independiente del colegio y del conductor.',()=>registrar('apoderado'),['guardar-colegio']);
paso('datos-apoderado','apoderado','Completar el perfil del apoderado','Guarda información ficticia de contacto y comprueba que el servidor la conserve.',async()=>{
  await menu('apoderado','Mi perfil'); await datosPersonales('apoderado');
},['registro-apoderado']);
paso('favoritos','apoderado','Buscar y guardar el colegio nuevo','Prueba una búsqueda sin resultados y después encuentra la institución del ensayo por su nombre.',async()=>{
  const p=await menu('apoderado','Mis instituciones'); const buscar=p.getByRole('combobox',{name:'Buscar institución por nombre'});
  await escribir(p,'Buscar institución por nombre','NoExiste'+identidad.id); await expect(p.locator('.school-result')).toHaveCount(0);
  await buscar.fill(identidad.colegio); const fila=p.locator('.school-result').filter({hasText:identidad.colegio});
  await pulsar(fila.getByRole('button',{name:'Guardar institución',exact:true}));
  await expect(p.locator('.institution-card').filter({hasText:identidad.colegio})).toHaveCount(1);
},['datos-apoderado','guardar-colegio']);
paso('quitar-favorito','apoderado','Quitar y volver a guardar una institución','Solo se elimina el favorito de la familia del ensayo; el colegio sigue existiendo para el resto del sistema.',async()=>{
  const p=await mostrar('apoderado'); await pulsar(p.getByRole('button',{name:'Quitar '+identidad.colegio,exact:true}));
  await pulsar(p.getByRole('dialog').getByRole('button',{name:'Quitar institución',exact:true})); await expect(p.getByRole('dialog')).toBeHidden();
  expect((await panel('apoderado')).savedInstitutionIds).not.toContain(datos.colegio.institutionId);
  await pulsar(p.locator('.school-result').filter({hasText:identidad.colegio}).getByRole('button',{name:'Guardar institución',exact:true}));
},['favoritos']);
paso('buscar-transporte','apoderado','Seleccionar recogida y buscar furgonistas','Comprueba el punto real de recogida y que el conductor aprobado tenga cupos, colegio y cobertura compatibles.',async()=>{
  const p=await mostrar('apoderado'); await pulsar(p.locator('.institution-card').filter({hasText:identidad.colegio}).getByRole('button',{name:'Entrar al colegio',exact:true}));
  await expect(p.locator('.institution-hero')).toHaveCSS('background-color','rgb(23, 105, 74)');
  await seleccionarDireccion(p,'Avenida Macul 3200, Macul, Santiago, Chile');
  await pulsar(p.getByRole('button',{name:'Buscar furgonistas',exact:true}));
  await expect(p.locator('.driver-card').filter({hasText:datos.furgonista.name})).toBeVisible();
},['quitar-favorito','aprobar-perfil']);
paso('solicitudes','apoderado','Consultar perfil y solicitar cotizaciones','Revisa el vehículo, los documentos verificados y el cupo disponible. Se crean tres solicitudes propias para aceptar, cancelar y rechazar.',async()=>{
  const p=await mostrar('apoderado'); datos.apoderado.quoteIds=[];
  for(let i=0;i<3;i++) {
    await pulsar(p.locator('.driver-card').filter({hasText:datos.furgonista.name}).getByRole('button',{name:'Ver perfil y cotizar',exact:true}));
    await expect(p.getByRole('dialog')).toContainText('Furgón aprobado por el sistema');
    const q=await peticionDeBoton(p,'/quotes','POST',()=>pulsar(p.getByRole('dialog').getByRole('button',{name:'Solicitar cotización'})),201);
    datos.apoderado.quoteIds.push(q.id); await expect(p.getByRole('dialog')).toBeHidden();
  }
},['buscar-transporte']);
paso('cancelar-solicitud','apoderado','Cancelar una solicitud antes de la oferta','La familia puede cancelar una solicitud pendiente. La solicitud cancelada no reserva asientos.',async()=>{
  const p=await menu('apoderado','Mis cotizaciones'); const fila=p.locator('.quote-card').filter({hasText:identidad.colegio}).first();
  await pulsar(fila.getByRole('button',{name:'Cancelar solicitud',exact:true}));
  await pulsar(p.getByRole('dialog').getByRole('button',{name:'Confirmar',exact:true})); await expect(p.getByRole('dialog')).toBeHidden();
  const w=await panel('apoderado'); expect(w.quotes.filter(q=>q.status==='CANCELADA')).toHaveLength(1);
},['solicitudes']);
paso('revision-oferta','furgonista','Revisar y preparar la oferta mensual','El furgonista ve la solicitud y los datos de la familia. El estado en revisión permite explicar el proceso antes de ofertar.',async()=>{
  const p=await menu('furgonista','Cotizaciones');
  const revisar=p.locator('.quote-card').filter({hasText:identidad.colegio}).getByRole('button',{name:'Revisar',exact:true});
  await expect(revisar.first()).toBeVisible(); await pulsar(revisar.first()); await toast(p,'Solicitud en revisión');
  const w=await panel('furgonista'); expect(w.quotes.some(q=>q.status==='EN_REVISION')).toBe(true);
},['cancelar-solicitud']);
async function ofertar(invalida=false) {
  const p=await mostrar('furgonista');
  const fila=p.locator('.quote-card').filter({hasText:identidad.colegio}).filter({has:p.getByRole('button',{name:'Enviar oferta',exact:true})}).first();
  await pulsar(fila.getByRole('button',{name:'Enviar oferta',exact:true}));
  await escribir(p,'Tu oferta mensual (CLP)',invalida?'999999999':'75000');
  await pulsar(p.getByRole('dialog').getByRole('button',{name:'Enviar oferta',exact:true}));
  if(invalida) { await expect(p.locator('.toast[role="alert"]')).toContainText(/excede|rango/i); await pulsar(p.getByRole('dialog').getByRole('button',{name:'Volver',exact:true})); }
  else await expect(p.getByRole('dialog')).toBeHidden();
}
paso('precio-invalido','furgonista','Rechazar una oferta fuera de rango','Una oferta exagerada debe ser rechazada por el servidor; el formulario permanece abierto para corregirla.',()=>ofertar(true),['revision-oferta']);
paso('ofertas-validas','furgonista','Enviar ofertas válidas a la familia','Se envían dos ofertas a precio de referencia. Una será aceptada y otra rechazada.',async()=>{ await ofertar(); await ofertar(); },['precio-invalido']);
paso('rechazar-oferta','apoderado','Rechazar una oferta','Rechazar cierra la cotización y tampoco consume asientos.',async()=>{
  const p=await menu('apoderado','Mis cotizaciones'); const fila=p.locator('.quote-card').filter({has:p.getByRole('button',{name:'Aceptar oferta',exact:true})}).first();
  await pulsar(fila.getByRole('button',{name:'Rechazar',exact:true}));
  await pulsar(p.getByRole('dialog').getByRole('button',{name:'Confirmar',exact:true})); await expect(p.getByRole('dialog')).toBeHidden();
  expect((await panel('apoderado')).quotes.filter(q=>q.status==='RECHAZADA')).toHaveLength(1);
},['ofertas-validas']);
paso('aceptar-oferta','apoderado','Aceptar oferta y reservar el último cupo','La confirmación crea un contrato y consume el único asiento del vehículo en una transacción.',async()=>{
  const p=await mostrar('apoderado'); await pulsar(p.getByRole('button',{name:'Aceptar oferta',exact:true}));
  await pulsar(p.getByRole('dialog').getByRole('button',{name:'Confirmar aceptacion',exact:true}).or(p.getByRole('dialog').getByRole('button',{name:'Confirmar aceptación',exact:true})));
  await expect(p.getByRole('dialog')).toBeHidden(); await toast(p,'Contrato activo y cupo reservado');
  const w=await panel('apoderado'); expect(w.contracts).toHaveLength(1); datos.apoderado.acceptedId=w.contracts[0].quoteId;
},['rechazar-oferta']);
paso('contrato-apoderado','apoderado','Mostrar el contrato de la familia','Comprueba colegio, mensualidad, estado y cupo reservado. El contrato es un registro del sistema; no ejecuta un pago.',async()=>{
  const p=await menu('apoderado','Mis contratos'); const contrato=p.locator('.contract-card').filter({hasText:identidad.colegio});
  await expect(contrato).toContainText('1 cupo reservado'); await expect(contrato).toContainText('$75.000');
},['aceptar-oferta']);
paso('cupos','furgonista','Comprobar ocupación y contrato del conductor','El vehículo pasa de un cupo libre a cero disponibles y el contrato aparece también para el conductor.',async()=>{
  await menu('furgonista','Vista general'); const w=await panel('furgonista'); expect(w.drivers[0].vehicle.available).toBe(0); expect(w.drivers[0].vehicle.occupied).toBe(1);
  const p=await menu('furgonista','Contratos'); await expect(p.locator('.contract-card').filter({hasText:identidad.colegio})).toBeVisible();
},['contrato-apoderado']);
paso('doble-aceptacion','apoderado','API: impedir una segunda aceptación','Comprueba directamente que repetir la aceptación de la misma oferta devuelve conflicto y no crea otro contrato.',async()=>{
  await mostrar('apoderado'); await consultar('apoderado',`/quotes/${datos.apoderado.acceptedId}/accept`,409,'POST'); expect((await panel('apoderado')).contracts).toHaveLength(1);
},['aceptar-oferta']);
paso('buscar-sin-cupos','apoderado','API: excluir al vehículo sin asientos libres','El conductor que consumió su último asiento deja de aparecer como disponible para otra búsqueda.',async()=>{
  await mostrar('apoderado');
  const resultados=await consultar('apoderado',`/search/drivers?institutionId=${datos.colegio.institutionId}&commune=Macul&latitude=-33.49&longitude=-70.60`);
  expect(resultados.some(d=>d.id===datos.furgonista.driverId)).toBe(false);
},['cupos']);
paso('documento-protegido','apoderado','API: proteger los documentos del conductor','El apoderado no puede descargar documentos privados aunque conozca su identificador.',async()=>{
  await mostrar('apoderado'); await consultar('apoderado',`/documents/${datos.furgonista.documentId}/content`,403);
},['documentos','registro-apoderado']);
paso('ruta-protegida','apoderado','Redirigir una URL de otro rol','Escribir /admin en una sesión de apoderado debe devolver al panel del apoderado.',async()=>{
  const p=await mostrar('apoderado'); await p.goto(origin+'/admin'); await expect(p).toHaveURL(origin+'/apoderado');
},['registro-apoderado']);
paso('notificaciones','apoderado','Leer las notificaciones de la familia','Las solicitudes, ofertas y contratos producen avisos internos. Marcar uno como leído debe cambiar su estado.',async()=>{
  const p=await menu('apoderado','Notificaciones'); const antes=await panel('apoderado'); expect(antes.notifications.some(n=>!n.read)).toBe(true);
  await pulsar(p.getByRole('button',{name:'Marcar leída',exact:true}).first()); await toast(p,'Notificación leída');
  expect((await panel('apoderado')).notifications.filter(n=>n.read).length).toBeGreaterThan(antes.notifications.filter(n=>n.read).length);
},['aceptar-oferta']);
paso('desactivar-reactivar','admin','Desactivar y reactivar únicamente la cuenta del ensayo','Administración puede retirar acceso. Se comprueba que el token del apoderado deje de operar y luego se reactiva su cuenta.',async()=>{
  const p=await menu('admin','Usuarios');
  const fila=p.getByRole('row').filter({hasText:cuentas.apoderado.email});
  await pulsar(fila.getByRole('button',{name:'Desactivar',exact:true})); await pulsar(p.getByRole('dialog').getByRole('button',{name:'Confirmar',exact:true})); await expect(p.getByRole('dialog')).toBeHidden();
  try { await consultar('apoderado','/workspace',403); }
  finally {
    await pulsar(fila.getByRole('button',{name:'Activar',exact:true})); await pulsar(p.getByRole('dialog').getByRole('button',{name:'Confirmar',exact:true})); await expect(p.getByRole('dialog')).toBeHidden();
  }
  await consultar('apoderado','/workspace');
},['registro-apoderado','acceso-admin']);
paso('editar-usuario-admin','admin','Editar los datos de la familia desde administración','El administrador modifica únicamente el contacto ficticio de la familia creada en esta ejecución.',async()=>{
  const p=await menu('admin','Usuarios'); const fila=p.getByRole('row').filter({hasText:cuentas.apoderado.email});
  await pulsar(fila.getByRole('button',{name:'Editar '+cuentas.apoderado.firstName,exact:true}));
  await p.getByRole('dialog').getByLabel('Dirección',{exact:true}).fill('Avenida Macul 3200, Macul - EDITADO EN ENSAYO');
  await pulsar(p.getByRole('dialog').getByRole('button',{name:'Guardar datos',exact:true})); await expect(p.getByRole('dialog')).toBeHidden();
  expect((await panel('apoderado')).user.address).toContain('EDITADO EN ENSAYO');
},['datos-apoderado','desactivar-reactivar']);
paso('comunidad-colegio','colegio','Mostrar el furgonista asociado al colegio','El colegio ve el transportista de su comunidad. Su panel no debe incluir contratos ni cotizaciones privadas de la familia.',async()=>{
  const p=await menu('colegio','Mi institución'); const w=await panel('colegio'); expect(w.drivers.some(d=>d.id===datos.furgonista.driverId)).toBe(true);
  expect(w.quotes).toHaveLength(0); expect(w.contracts).toHaveLength(0); await expect(p.locator('.driver-card').filter({hasText:datos.furgonista.name})).toBeVisible();
},['cupos']);
paso('menu-completo','admin','Recorrer todos los menús de los cuatro roles','Visita cada entrada publicada y comprueba su contenido. Abrir una pantalla se distingue de probar las operaciones que contiene.',async()=>{
  let fallos=0;
  for(const rol of ['admin','colegio','furgonista','apoderado']) {
    if(!datos[rol]?.token) { informe.resultados.push({id:'menu-'+rol,titulo:'Menú de '+rol,estado:'BLOQUEADA',detalle:'No se pudo iniciar la sesión de este rol.'}); continue; }
    const p=await mostrar(rol); const enlaces=await p.locator('nav a').evaluateAll(links=>links.map(a=>({nombre:a.textContent.trim(),href:a.getAttribute('href')})));
    for(const enlace of enlaces) {
      const resultado={id:'menu-'+rol+'-'+enlace.href.split('/').pop(),titulo:rol+' · '+enlace.nombre,estado:'PENDIENTE',detalle:''};
      informe.resultados.push(resultado);
      try {
        mensaje.texto=`Sección: ${rol} / ${enlace.nombre}. Comprueba sus datos y explica su propósito.`; await actualizarPanel();
        await pulsar(p.locator(`nav a[href="${enlace.href}"]`)); await expect(p.locator('main h1')).toBeVisible();
        const texto=await p.locator('main').innerText(); expect(texto.length).toBeGreaterThan(40);
        expect(texto).not.toMatch(/Esta sección no existe|Página no encontrada/i);
        resultado.estado=/pago|liquidaci/i.test(enlace.nombre)?'PENDIENTE':'APROBADA';
        resultado.detalle=resultado.estado==='PENDIENTE'?'Se abrió la pantalla publicada. La operación financiera requiere una prueba separada: no se ejecutó ningún cobro ni transferencia.':'Se comprobó la apertura y el contenido de la sección. Las operaciones tienen sus etapas propias.';
        if(!verificar) await explicar(rol+' · '+enlace.nombre,'Revisa esta sección antes de continuar. El informe distingue navegación de operaciones verificadas.');
      } catch(error) { fallos++; resultado.estado='FALLIDA'; resultado.detalle=limpiar(error.message); }
      guardarInforme();
    }
  }
  if(fallos) throw new Error(`${fallos} secciones del menú no pasaron su comprobación.`);
},['acceso-admin']);
paso('movil','apoderado','Comprobar el menú y el ancho en un teléfono','Reduce el navegador a 390 px, abre el menú móvil y verifica que no exista desbordamiento horizontal.',async()=>{
  const p=await mostrar('apoderado'); await p.goto(origin+'/apoderado'); await p.setViewportSize({width:390,height:844});
  try { await pulsar(p.getByRole('button',{name:'Abrir menú',exact:true})); await expect(p.getByRole('button',{name:'Cerrar sesión',exact:true})).toBeVisible();
    await p.getByRole('button',{name:'Cerrar menú',exact:true}).click({position:{x:370,y:80}});
    expect(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  } finally { await p.setViewportSize({width:1440,height:1000}); }
},['registro-apoderado']);
paso('cerrar-sesiones','apoderado','Comprobar el cierre de sesión y dejar los roles disponibles','Prueba salir y volver a entrar. Las cuentas quedan listas para que puedas revisarlas desde los botones del visor.',async()=>{
  for(const rol of ['colegio','furgonista','apoderado','admin']) if(datos[rol]?.token) {
    const p=await mostrar(rol); await p.goto(origin+'/'+(rol==='admin'?'admin':rol));
    await pulsar(p.getByRole('button',{name:'Cerrar sesión',exact:true})); await expect(p.getByRole('button',{name:'Ingresar',exact:true})).toBeVisible();
    await login(rol,rol==='admin'?admin:cuentas[rol]);
    if(['apoderado','furgonista'].includes(rol))await menu(rol,rol==='apoderado'?'Mis contratos':'Contratos');
  }
},['acceso-admin']);
for(const [titulo,detalle] of [
  ['Pagos y liquidaciones','La versión publicada puede incluir Webpay. Este recorrido no inicia cobros ni transferencias y no acredita la integración financiera.'],
  ['GPS en vivo, correo y WhatsApp','No se comprobaron estas integraciones. Los avisos ejercitados por el recorrido son internos.'],
  ['Recuperación de contraseña y MFA','No se ejercitaron estas funciones en el recorrido.'],
]) informe.resultados.push({id:titulo,titulo,estado:'PENDIENTE',detalle});

async function principal() {
  guardarInforme();
  console.log(`Demostración ${identidad.id}\nColegio nuevo: ${identidad.colegio}\nServidor: ${origin}\nControles: Continuar / Pausar / Siguiente / Modo manual / Detener\nInforme: ${path.join(directorio,'resultado.html')}`);
  // Las sesiones independientes trabajan sin ventanas. Solo el visor abre una pestaña visible.
  browser=await chromium.launch({channel:'msedge',headless:true,chromiumSandbox:true,slowMo:verificar?0:180});
  browser.on('disconnected',()=>{ritmo.detenido=true;});
  visor=await iniciarVisor({
    estado:()=>({mensaje:panelActual,url:origin,modo:vista.modo,activo:vista.activo,visibles:vista.visibles,
      fija:vista.fija,pausado:ritmo.pausado,manual:ritmo.manual,segundos:ritmo.segundos,ocupado,terminado,
      resultados:informe.resultados.map(({titulo,estado,detalle})=>({titulo,estado,detalle}))}),
    controlar:async({accion,valor})=>{
      if(accion==='vista'){vista.elegir(valor);return;}
      if(!['pausa','siguiente','manual','segundos','detener'].includes(accion))throw new Error('Control desconocido.');
      if((vista.fija||terminado)&&['pausa','siguiente','manual'].includes(accion))throw new Error('Elige Todos juntos o Uno por uno para seguir el recorrido.');
      ritmo.controlar(accion,valor);
    },
    interactuar:async({rol,tipo,x,y,deltaY,tecla,ctrl,alt,shift,meta})=>{
      if(!ROLES_VISOR[rol])throw new Error('Rol no válido.');
      if(!vista.fija||vista.modo!==rol||ocupado||(!ritmo.pausado&&!terminado))throw new Error('Elige un rol y espera a que termine la etapa en curso para revisarlo.');
      const p=paginas[rol];if(!p||p.isClosed())throw new Error('Esta vista todavía se está preparando.');
      if(tipo==='tecla'){
        if(typeof tecla!=='string'||tecla.length>30)throw new Error('Tecla no válida.');
        const modificadores=[ctrl?'Control':null,alt?'Alt':null,shift?'Shift':null,meta?'Meta':null].filter(Boolean);
        if(tecla.length===1&&!modificadores.length)await p.keyboard.type(tecla);
        else await p.keyboard.press([...modificadores,tecla===' '?'Space':tecla].join('+'));
        return;
      }
      const tamaño=p.viewportSize();
      if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||y<0||x>tamaño.width||y>tamaño.height)throw new Error('Posición fuera de la vista.');
      if(tipo==='clic')await p.mouse.click(x,y);
      else if(tipo==='rueda'){
        if(!Number.isFinite(deltaY))throw new Error('Desplazamiento no válido.');
        await p.mouse.move(x,y);await p.mouse.wheel(0,Math.max(-2000,Math.min(2000,deltaY)));
      }else throw new Error('Interacción no válida.');
    },
  });
  let esperarCierre;
  if(!args.includes('--headless')){
    navegadorVisor=await chromium.launch({channel:'msedge',headless:false,chromiumSandbox:true});
    esperarCierre=new Promise(resolve=>navegadorVisor.once('disconnected',()=>{ritmo.detenido=true;capturando=false;void browser.close().catch(()=>{});resolve();}));
    const pestaña=await navegadorVisor.newPage({viewport:{width:1440,height:1000},locale:'es-CL'});
    pestaña.once('close',()=>{ritmo.detenido=true;capturando=false;void navegadorVisor.close().catch(()=>{});void browser.close().catch(()=>{});});
    await pestaña.goto(visor.url);
  }
  // Imágenes reales de las sesiones: cambiar la vista no cierra, recarga ni repite un registro.
  const capturasEnVivo=(async()=>{
    while(capturando&&browser.isConnected()){
      for(const rol of vista.visibles){
        const p=paginas[rol];if(!p||p.isClosed())continue;
        try{visor.imagen(rol,await p.screenshot({type:'jpeg',quality:65,timeout:2500}));}catch{}
      }
      await new Promise(resolve=>setTimeout(resolve,350));
    }
  })();
  for(const rol of ['colegio','furgonista','apoderado','admin']) {
    const context=await browser.newContext({viewport:{width:1440,height:1000},locale:'es-CL',acceptDownloads:true});
    const page=await context.newPage(); paginas[rol]=page; await page.goto(origin,{waitUntil:'domcontentloaded'});
    page.on('pageerror',error=>{ informe.resultados.push({id:'error-js-'+Date.now(),titulo:`Error de JavaScript (${rol})`,estado:'FALLIDA',detalle:limpiar(error.message)}); guardarInforme(); });
  }
  for(let i=0;i<pasos.length;i++) {
    const {resultado,ejecutar,requiere}=pasos[i];
    if(ritmo.detenido) break;
    const faltan=requiere.filter(id=>!aprobado(id));
    if(faltan.length) { resultado.estado='BLOQUEADA'; resultado.detalle='Depende de etapas no aprobadas: '+faltan.join(', '); guardarInforme(); continue; }
    mensaje={etapa:`Etapa ${i+1} de ${pasos.length} · ${resultado.rol}`,titulo:resultado.titulo,texto:resultado.texto};
    await mostrar(resultado.rol);
    try {
      await explicar(resultado.titulo,resultado.texto);
      ocupado=true; mensaje.estado='Ejecutando y comprobando…'; await actualizarPanel();
      await ejecutar(); resultado.estado='APROBADA'; resultado.detalle='La operación y sus comprobaciones terminaron correctamente. '+resultado.texto;
    } catch(error) {
      resultado.estado=ritmo.detenido?'PENDIENTE':error instanceof Bloqueo?'BLOQUEADA':'FALLIDA'; resultado.detalle=limpiar(error.message);
      console.error(`${resultado.estado}: ${resultado.titulo}\n${resultado.detalle}`);
    } finally { ocupado=false; }
    const captura=`evidencias/${resultado.id}.png`;
    if(actual&&!actual.isClosed()) try {await actual.screenshot({path:path.join(directorio,captura),fullPage:true,mask:[actual.locator('input[type="password"]')]});resultado.captura=captura;} catch {}
    guardarInforme();
    console.log(`${resultado.estado}: ${resultado.titulo}`);
  }
  informe.fin=new Date().toISOString(); guardarInforme();
  const resumen=resumenDeResultados(informe.resultados);
  console.log(JSON.stringify(resumen)); console.log('Informe: '+path.join(directorio,'resultado.html'));
  terminado=true;ritmo.pausado=true;mensaje.estado='Recorrido terminado. Abre Ver informe o elige un rol.';await actualizarPanel();
  if(!resumen.completo) process.exitCode=1;
  if(!verificar&&esperarCierre)await esperarCierre;
  capturando=false;await browser.close().catch(()=>{});if(navegadorVisor)await navegadorVisor.close().catch(()=>{});
  await capturasEnVivo;await visor.cerrar();
}
principal().catch(async error=>{
  informe.resultados.push({id:'inicio',titulo:'Ejecución del navegador',estado:'BLOQUEADA',detalle:limpiar(error.message)});
  informe.fin=new Date().toISOString();guardarInforme();console.error('No se pudo completar: '+limpiar(error.message));
  console.error('Informe guardado: '+path.join(directorio,'resultado.html')); process.exitCode=1;
  capturando=false;if(browser) await browser.close().catch(()=>{});
  if(navegadorVisor)await navegadorVisor.close().catch(()=>{});if(visor)await visor.cerrar();
});
