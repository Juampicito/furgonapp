/** Identidad única, ritmo de exposición e informe de la demostración. */
import crypto from 'node:crypto';

export function nuevaEjecucion(fecha = new Date()) {
  const id = fecha.toISOString().replace(/[^0-9]/g, '').slice(0, 14) + '-' + crypto.randomBytes(3).toString('hex');
  return { id, colegio: `Colegio Camino Nuevo ${id}`, apellido: `Ensayo ${id}`,
    password: crypto.randomBytes(18).toString('base64url'),
    correo: rol => `recorrido.${rol}.${id}@furgonapp.test`,
    patente: 'D' + crypto.randomBytes(4).toString('hex').slice(0, 7).toUpperCase() };
}

/** El reloj solo consume tiempo cuando no está pausado; siguiente libera una etapa. */
export class Ritmo {
  constructor(segundos = 12, manual = false) {
    this.segundos = segundos; this.manual = manual; this.pausado = true;
    this.avances = 0; this.detenido = false;
  }
  controlar(accion, valor) {
    if (accion === 'pausa') this.pausado = !this.pausado;
    if (accion === 'siguiente') this.avances++;
    if (accion === 'manual') this.manual = !this.manual;
    if (accion === 'segundos') this.segundos = Math.max(1, Math.min(120, Number(valor) || 12));
    if (accion === 'detener') this.detenido = true;
  }
  async esperar({ tick = ms => new Promise(r => setTimeout(r, ms)), informar = () => {} } = {}) {
    let transcurrido = 0;
    while (!this.detenido) {
      informar(Math.max(0, Math.ceil(this.segundos - transcurrido / 1000)));
      if (this.avances) { this.avances--; return; }
      if (!this.pausado && !this.manual && transcurrido >= this.segundos * 1000) return;
      await tick(200);
      if (!this.pausado && !this.manual) transcurrido += 200;
    }
    throw new Error('Demostración detenida desde el control.');
  }
}

export function resumenDeResultados(resultados) {
  const contar = estado => resultados.filter(r => r.estado === estado).length;
  const resumen = { aprobadas: contar('APROBADA'), fallidas: contar('FALLIDA'),
    bloqueadas: contar('BLOQUEADA'), pendientes: contar('PENDIENTE'),
    noImplementadas: contar('NO_IMPLEMENTADA') };
  resumen.completo = resumen.aprobadas > 0 && resumen.fallidas === 0 && resumen.bloqueadas === 0 && resumen.pendientes === 0;
  return resumen;
}

export function htmlInforme(informe) {
  const escapar = t => String(t ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const resumen = resumenDeResultados(informe.resultados);
  return `<!doctype html><html lang="es"><meta charset="utf-8"><title>Resultado del recorrido FurgonApp</title>
  <style>body{font:17px system-ui;background:#f5f7f2;color:#183a2d;margin:40px auto;max-width:1100px;padding:24px}h1{font-size:36px}table{border-collapse:collapse;width:100%;background:white}td,th{text-align:left;padding:13px;border-bottom:1px solid #ddd;vertical-align:top}small{color:#59675e}.APROBADA{color:#11723a}.FALLIDA,.BLOQUEADA{color:#b32424}.PENDIENTE,.NO_IMPLEMENTADA{color:#80621d}a{color:#145cad}</style>
  <h1>Recorrido de FurgonApp</h1><p>${escapar(informe.colegio)}</p><p>${escapar(informe.url)}</p>
  <p><b>${resumen.aprobadas} aprobadas · ${resumen.fallidas} fallidas · ${resumen.bloqueadas} bloqueadas · ${resumen.pendientes} pendientes</b></p>
  <p>Este informe acredita únicamente los pasos ejecutados y sus comprobaciones. No certifica que todo el sistema esté libre de errores. Los pasos bloqueados o pendientes no se consideran aprobados.</p>
  <table><thead><tr><th>Función</th><th>Resultado</th><th>Evidencia / explicación</th></tr></thead><tbody>
  ${informe.resultados.map(r => `<tr><td>${escapar(r.titulo)}</td><td class="${escapar(r.estado)}">${escapar(r.estado)}</td><td>${escapar(r.detalle)}${r.captura ? `<br><a href="${escapar(r.captura)}">Ver captura</a>` : ''}</td></tr>`).join('')}
  </tbody></table><h2>Alcance</h2><p>Los registros son ficticios. Se usan formularios, mapas y respuestas reales del servidor. No se simulan aprobaciones ni Google Maps. Las comprobaciones de API se identifican como tales.</p>
  <p><small>Ejecución ${escapar(informe.id)} · ${escapar(informe.fin ?? informe.inicio)}</small></p></html>`;
}

/** Panel de exposición: se inserta solo en el navegador de prueba, no cambia la aplicación. */
export function instalarControl() {
  const montar = () => {
    if (document.getElementById('furgon-demo-control')) return;
    const host = document.createElement('div'); host.id = 'furgon-demo-control';
    host.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:2147483647;width:390px;max-width:92vw;';
    const shadow = host.attachShadow({mode:'open'});
    shadow.innerHTML = `<style>*{box-sizing:border-box}section{font:14px system-ui;background:#132e25;color:#fff;padding:18px;border-radius:16px;box-shadow:0 8px 40px #0005}header{display:flex;justify-content:space-between;color:#b9d6c1}h2{font-size:18px;margin:10px 0}p{line-height:1.5;margin:8px 0}button{border:0;border-radius:8px;padding:9px 11px;cursor:pointer;background:#ebedcf;color:#142f25;font-weight:650}nav{display:flex;gap:6px;flex-wrap:wrap}small{display:block;color:#bdd3c3;margin:8px 0}input{width:55px;padding:5px}label{font-size:12px}#estado{color:#f8d97c}#cerrar{background:none;color:white;padding:0}details summary{cursor:pointer}details[open] p{max-height:180px;overflow:auto}</style>
      <section><header><b>FurgonApp · demostración</b><button id="cerrar" title="Minimizar explicación">−</button></header>
      <div id="cuerpo"><small id="etapa">Preparando recorrido</small><h2 id="titulo">Listo para comenzar</h2><p id="texto">Pulsa Continuar para avanzar automáticamente, o Siguiente para hacerlo a tu ritmo.</p><p id="estado">Pausado</p>
      <nav><button id="pausa">Continuar</button><button id="siguiente">Siguiente →</button><button id="manual">Modo manual</button><button id="detener">Detener</button></nav>
      <small><label>Segundos por etapa <input id="segundos" type="number" min="1" max="120" value="12"></label></small></div></section>`;
    document.documentElement.append(host);
    const enviar = (accion, valor) => Promise.resolve(window.__furgonDemoControl?.({accion, valor})).catch(() => {});
    for (const accion of ['pausa','siguiente','manual','detener']) shadow.getElementById(accion).onclick = () => enviar(accion);
    shadow.getElementById('segundos').onchange = e => enviar('segundos', e.target.value);
    shadow.getElementById('cerrar').onclick = () => { const cuerpo = shadow.getElementById('cuerpo'); cuerpo.hidden = !cuerpo.hidden; };
    // El estado se conserva en Node; cada navegación vuelve a pedir la etapa vigente.
    window.__furgonDemoActualizar = data => {
      shadow.getElementById('etapa').textContent = data.etapa ?? '';
      shadow.getElementById('titulo').textContent = data.titulo ?? '';
      shadow.getElementById('texto').textContent = data.texto ?? '';
      shadow.getElementById('estado').textContent = data.estado ?? '';
      shadow.getElementById('pausa').textContent = data.pausado ? 'Continuar' : 'Pausar';
      shadow.getElementById('manual').textContent = data.manual ? 'Modo automático' : 'Modo manual';
      shadow.getElementById('segundos').value = data.segundos ?? 12;
    };
    enviar('estado');
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montar, {once:true}); else montar();
}
