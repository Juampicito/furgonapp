/** Una pestaña visible reúne las sesiones independientes que trabajan en segundo plano. */
import http from 'node:http';
import crypto from 'node:crypto';

export const ROLES_VISOR = { admin:'Administrador', colegio:'Colegio', furgonista:'Furgonista', apoderado:'Apoderado' };

export class VistaDemostracion {
  constructor(ritmo) { this.ritmo=ritmo; this.modo='todos'; this.activo='admin'; }
  elegir(modo) {
    if (!['todos','uno',...Object.keys(ROLES_VISOR)].includes(modo)) throw new Error('Vista desconocida.');
    this.modo=modo;
    // Cambiar la vista no navega, no crea cuentas y no reemplaza las sesiones de cada rol.
    if (ROLES_VISOR[modo]) { this.ritmo.pausado=true; this.ritmo.avances=0; }
  }
  get fija() { return Boolean(ROLES_VISOR[this.modo]); }
  get visibles() { return this.modo==='todos' ? Object.keys(ROLES_VISOR) : [this.modo==='uno' ? this.activo : this.modo]; }
}

export function htmlVisor() {
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>FurgonApp · demostración en una pestaña</title>
  <style>
  *{box-sizing:border-box}body{margin:0;background:#ecf1eb;color:#16392b;font:14px system-ui}header{height:58px;padding:12px 22px;background:#153e2d;color:#fff;display:flex;align-items:center;justify-content:space-between;gap:14px}header strong{font-size:19px}header small{opacity:.8;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}main{height:calc(100dvh - 265px);min-height:250px;padding:12px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:repeat(2,minmax(0,1fr));gap:10px}main.uno{grid-template-columns:1fr;grid-template-rows:1fr}article{min-width:0;min-height:0;background:#fff;border:2px solid #cbd6ca;border-radius:10px;overflow:hidden;display:flex;flex-direction:column}article.activo{border-color:#21865b}article[hidden]{display:none}article h2{font-size:13px;margin:0;padding:5px 10px;background:#e0e9dd;display:flex;align-items:center;justify-content:space-between}article h2 button{padding:2px 9px;font-size:11px}img{width:100%;height:100%;min-height:0;object-fit:contain;background:#f7f8f4;outline:none}img:focus{box-shadow:inset 0 0 0 3px #bf9540}footer{height:207px;overflow:auto;padding:10px 20px;background:#fff;border-top:1px solid #cad5c8}h1{font-size:17px;margin:3px 0}p{margin:4px 0;line-height:1.35}nav{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}button{border:1px solid #b6c7b7;background:#eff4e9;color:#16392b;border-radius:7px;padding:7px 12px;cursor:pointer;font-weight:650}button.seleccionado{background:#17694a;color:#fff;border-color:#17694a}button:disabled{opacity:.45;cursor:default}small{font-size:12px}#estado{color:#7b5b11}#texto{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}label{margin-left:8px;font-size:12px}input{width:52px;padding:5px}#informe{padding:18px;max-height:calc(100dvh - 265px);overflow:auto}#informe[hidden]{display:none}table{border-collapse:collapse;width:100%;background:#fff}td,th{padding:9px;text-align:left;border-bottom:1px solid #ddd;vertical-align:top}.APROBADA{color:#11723a}.FALLIDA,.BLOQUEADA{color:#b32424}.PENDIENTE{color:#80621d}@media(max-width:700px){header small{display:none}footer{height:270px;padding:8px}main{height:calc(100dvh - 328px);padding:5px;gap:5px}button{padding:6px 8px;font-size:11px}#texto{white-space:normal;font-size:12px}}
  </style></head><body><header><strong>FurgonApp · navegador de demostración</strong><small id="servidor"></small></header>
  <main id="vistas">${Object.entries(ROLES_VISOR).map(([rol,nombre])=>`<article id="tarjeta-${rol}" data-rol="${rol}"><h2>${nombre}<button data-vista="${rol}">Ampliar</button></h2><img id="imagen-${rol}" alt="Vista en vivo de ${nombre}" tabindex="0"></article>`).join('')}</main>
  <section id="informe" hidden><h2>Resultados de la ejecución</h2><p id="resumen"></p><table><thead><tr><th>Función</th><th>Resultado</th><th>Detalle</th></tr></thead><tbody id="resultados"></tbody></table></section>
  <footer><small id="etapa">Preparando recorrido</small><h1 id="titulo">Una sola pestaña, cuatro roles</h1><p id="texto">Pulsa Continuar para empezar o elige una vista para revisarla.</p><p id="estado">Pausado</p>
  <nav aria-label="Vistas de la demostración"><button data-vista="todos">Todos juntos</button><button data-vista="uno">Uno por uno</button>${Object.entries(ROLES_VISOR).map(([rol,nombre])=>`<button data-vista="${rol}">${nombre}</button>`).join('')}<button id="ver-informe">Ver informe</button></nav>
  <nav aria-label="Ritmo de la demostración"><button data-accion="pausa" id="pausa">Continuar</button><button data-accion="siguiente" id="siguiente">Siguiente →</button><button data-accion="manual" id="manual">Modo manual</button><button data-accion="detener">Detener recorrido</button><label>Segundos <input id="segundos" type="number" min="1" max="120" value="12"></label></nav>
  <small id="ayuda">Todos juntos muestra los cuatro roles; Uno por uno sigue el rol activo. Elegir un rol pausa el recorrido para revisarlo.</small></footer>
  <script>
  const secreto=decodeURIComponent(location.hash.slice(1)); history.replaceState(null,'',location.pathname);
  const roles=${JSON.stringify(ROLES_VISOR)}; let estado,mostrandoInforme=false; const objetos={};
  async function api(ruta,body){const r=await fetch(ruta,{headers:{'X-Demo-Token':secreto,...(body?{'Content-Type':'application/json'}:{})},method:body?'POST':'GET',body:body?JSON.stringify(body):undefined});if(!r.ok)throw new Error((await r.json()).error||'No se pudo actualizar la vista.');return r;}
  function fallo(e){document.getElementById('estado').textContent=e.message;}
  async function control(accion,valor){try{await api('/control',{accion,valor});await refrescarEstado();}catch(e){fallo(e);}}
  document.querySelectorAll('[data-vista]').forEach(b=>b.onclick=()=>{mostrandoInforme=false;control('vista',b.dataset.vista);});
  document.querySelectorAll('[data-accion]').forEach(b=>b.onclick=()=>control(b.dataset.accion));
  document.getElementById('segundos').onchange=e=>control('segundos',e.target.value);
  document.getElementById('ver-informe').onclick=()=>{mostrandoInforme=!mostrandoInforme;pintar();};
  function pintar(){if(!estado)return;const f=estado.fija;document.getElementById('servidor').textContent=estado.url;document.getElementById('etapa').textContent=estado.mensaje.etapa||'Preparando recorrido';document.getElementById('titulo').textContent=estado.mensaje.titulo||'Listo para comenzar';document.getElementById('texto').textContent=estado.mensaje.texto||'';document.getElementById('texto').title=estado.mensaje.texto||'';
    document.getElementById('estado').textContent=f?'Revisión de '+roles[estado.modo]+' · recorrido pausado'+(estado.ocupado?' al terminar esta etapa.':'.'):estado.terminado?'Recorrido terminado. Puedes revisar los roles y abrir el informe.':estado.mensaje.estado||'Pausado';
    document.getElementById('pausa').textContent=estado.pausado?'Continuar':'Pausar';document.getElementById('manual').textContent=estado.manual?'Modo automático':'Modo manual';
    for(const id of ['pausa','siguiente','manual'])document.getElementById(id).disabled=f||estado.terminado;
    if(document.activeElement!==document.getElementById('segundos'))document.getElementById('segundos').value=estado.segundos;
    document.querySelectorAll('[data-vista]').forEach(b=>{b.classList.toggle('seleccionado',b.dataset.vista===estado.modo);b.setAttribute('aria-pressed',String(b.dataset.vista===estado.modo));});
    const main=document.getElementById('vistas');main.hidden=mostrandoInforme;main.style.display=mostrandoInforme?'none':'grid';main.classList.toggle('uno',estado.modo!=='todos');document.getElementById('informe').hidden=!mostrandoInforme;
    for(const rol of Object.keys(roles)){const card=document.getElementById('tarjeta-'+rol);card.hidden=!estado.visibles.includes(rol);card.classList.toggle('activo',rol===estado.activo);}
    if(mostrandoInforme){const body=document.getElementById('resultados');body.replaceChildren();for(const r of estado.resultados){const tr=document.createElement('tr');for(const campo of ['titulo','estado','detalle']){const td=document.createElement('td');td.textContent=r[campo]||'';if(campo==='estado')td.className=r.estado;tr.append(td);}body.append(tr);}document.getElementById('resumen').textContent='Los pasos pendientes o bloqueados no se consideran aprobados.';}
  }
  async function refrescarEstado(){estado=await(await api('/estado')).json();pintar();}
  async function refrescarImagenes(){if(!estado||mostrandoInforme)return;await Promise.all(estado.visibles.map(async rol=>{try{const r=await api('/imagen/'+rol);const blob=await r.blob();const url=URL.createObjectURL(blob);document.getElementById('imagen-'+rol).src=url;if(objetos[rol])URL.revokeObjectURL(objetos[rol]);objetos[rol]=url;}catch{}}));}
  function posicion(img,e){const r=img.getBoundingClientRect(),escala=Math.min(r.width/img.naturalWidth,r.height/img.naturalHeight);if(!escala)return;const x=(e.clientX-r.left-(r.width-img.naturalWidth*escala)/2)/escala,y=(e.clientY-r.top-(r.height-img.naturalHeight*escala)/2)/escala;if(x<0||y<0||x>img.naturalWidth||y>img.naturalHeight)return;return{x,y};}
  for(const rol of Object.keys(roles)){const img=document.getElementById('imagen-'+rol);img.onclick=async e=>{if(!estado.fija){control('vista',rol);return;}const p=posicion(img,e);if(!p)return;try{await api('/interaccion',{rol,tipo:'clic',...p});}catch(e){fallo(e);}};
    img.onwheel=async e=>{if(!estado?.fija)return;e.preventDefault();const p=posicion(img,e);if(!p)return;try{await api('/interaccion',{rol,tipo:'rueda',...p,deltaY:e.deltaY});}catch(e){fallo(e);}};
    img.onkeydown=async e=>{if(!estado?.fija)return;e.preventDefault();try{await api('/interaccion',{rol,tipo:'tecla',tecla:e.key,ctrl:e.ctrlKey,alt:e.altKey,shift:e.shiftKey,meta:e.metaKey});}catch(e){fallo(e);}};
  }
  (async()=>{for(;;){try{await refrescarEstado();await refrescarImagenes();}catch(e){fallo(e);}await new Promise(r=>setTimeout(r,600));}})();
  </script></body></html>`;
}

/** HTTP solo en loopback y con token por ejecución; no publica las sesiones en la red. */
export async function iniciarVisor({ estado, controlar, interactuar }) {
  const secreto=crypto.randomBytes(24).toString('base64url');
  const imagenes=new Map();
  const servidor=http.createServer(async(req,res)=>{
    const responder=(codigo,tipo,cuerpo)=>{res.writeHead(codigo,{'Content-Type':tipo,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY'});res.end(cuerpo);};
    const json=(codigo,obj)=>responder(codigo,'application/json; charset=utf-8',JSON.stringify(obj));
    const ruta=new URL(req.url,'http://127.0.0.1').pathname;
    if(req.method==='GET'&&ruta==='/'){responder(200,'text/html; charset=utf-8',htmlVisor());return;}
    if(req.headers['x-demo-token']!==secreto){json(403,{error:'Acceso no autorizado al visor.'});return;}
    if(req.method==='GET'&&ruta==='/estado'){json(200,estado());return;}
    if(req.method==='GET'&&ruta.startsWith('/imagen/')){const imagen=imagenes.get(ruta.slice(8));if(!imagen){json(503,{error:'Preparando vista.'});return;}responder(200,'image/jpeg',imagen);return;}
    if(req.method!=='POST'||!['/control','/interaccion'].includes(ruta)){json(404,{error:'Ruta no disponible.'});return;}
    try{
      let body='';for await(const parte of req){body+=parte.toString();if(body.length>8192)throw new Error('Solicitud demasiado grande.');}
      const datos=JSON.parse(body);
      if(ruta==='/control')await controlar(datos);else await interactuar(datos);
      json(200,{ok:true});
    }catch(error){json(400,{error:error.message});}
  });
  await new Promise((resolve,reject)=>{servidor.once('error',reject);servidor.listen(0,'127.0.0.1',resolve);});
  const url=`http://127.0.0.1:${servidor.address().port}/#${secreto}`;
  return {url,imagen:(rol,bytes)=>imagenes.set(rol,bytes),cerrar:()=>new Promise(resolve=>{servidor.close(resolve);servidor.closeAllConnections();})};
}
