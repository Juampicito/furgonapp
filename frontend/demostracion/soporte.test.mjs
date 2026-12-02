import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nuevaEjecucion, Ritmo, htmlInforme, resumenDeResultados } from './soporte.mjs';

test('cada ejecución crea colegios, correos, claves y patentes diferentes incluso en el mismo segundo', () => {
  const instante=new Date('2026-12-02T04:00:00Z');
  const casos=Array.from({length:100},()=>nuevaEjecucion(instante));
  for(const key of ['id','colegio','password','patente']) assert.equal(new Set(casos.map(c=>c[key])).size,100);
  assert.equal(new Set(casos.map(c=>c.correo('colegio'))).size,100);
  assert.ok(casos.every(c=>c.password.length>=12 && /^[A-Z0-9-]{5,10}$/.test(c.patente)));
});
test('pausar conserva el tiempo y Siguiente permite avanzar en modo manual', async () => {
  const ritmo=new Ritmo(1,true); let ticks=0;
  await ritmo.esperar({tick:async()=>{ ticks++; if(ticks===10) ritmo.controlar('siguiente'); }});
  assert.equal(ticks,10); assert.equal(ritmo.pausado,true);
  ritmo.controlar('manual'); ritmo.controlar('pausa'); ticks=0;
  await ritmo.esperar({tick:async()=>{ticks++;}}); assert.equal(ticks,5);
});
test('Detener interrumpe una espera y los resultados no ejecutados siguen pendientes', async () => {
  const ritmo=new Ritmo(); ritmo.controlar('detener'); await assert.rejects(ritmo.esperar(),/detenida/);
  assert.equal(resumenDeResultados([{estado:'APROBADA'},{estado:'BLOQUEADA'},{estado:'PENDIENTE'}]).completo,false);
  assert.equal(resumenDeResultados([]).completo,false);
});
test('el informe distingue límites y escapa contenido del servidor',()=>{
  const informe={id:'prueba',colegio:'<script>peligro</script>',url:'https://ejemplo.test',resultados:[
    {titulo:'Guardar',estado:'APROBADA',detalle:'correcto'},
    {titulo:'Google',estado:'BLOQUEADA',detalle:'sin respuesta'},
    {titulo:'Pagos',estado:'NO_IMPLEMENTADA',detalle:'sin integración'},
  ]};
  const html=htmlInforme(informe);
  assert.ok(html.includes('&lt;script&gt;')); assert.ok(!html.includes('<script>'));
  assert.ok(html.includes('1 aprobadas · 0 fallidas · 1 bloqueadas'));
  assert.ok(html.includes('No certifica'));
});
