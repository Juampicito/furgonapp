import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Ritmo} from './soporte.mjs';
import {VistaDemostracion,htmlVisor,iniciarVisor} from './visor.mjs';

test('Todos juntos conserva cuatro vistas y Uno por uno sigue el rol activo',()=>{
  const ritmo=new Ritmo(),vista=new VistaDemostracion(ritmo);
  assert.deepEqual(vista.visibles,['admin','colegio','furgonista','apoderado']);
  vista.elegir('uno');vista.activo='colegio';assert.deepEqual(vista.visibles,['colegio']);
  vista.activo='furgonista';assert.deepEqual(vista.visibles,['furgonista']);
  vista.elegir('todos');assert.equal(vista.visibles.length,4);
});
test('Revisar un rol pausa el recorrido sin consumir un avance ni seguir el cambio de rol activo',()=>{
  const ritmo=new Ritmo(),vista=new VistaDemostracion(ritmo);
  ritmo.pausado=false;ritmo.avances=1;vista.elegir('apoderado');vista.activo='admin';
  assert.equal(ritmo.pausado,true);assert.equal(ritmo.avances,0);
  assert.equal(vista.fija,true);assert.deepEqual(vista.visibles,['apoderado']);
  vista.elegir('todos');assert.equal(vista.fija,false);assert.equal(ritmo.pausado,true);
  assert.throws(()=>vista.elegir('rol-inexistente'),/desconocida/);
});
test('El visor reúne los cuatro roles y el informe sin enlaces a nuevas pestañas',()=>{
  const html=htmlVisor();
  for(const vista of ['todos','uno','admin','colegio','furgonista','apoderado'])assert.ok(html.includes(`data-vista="${vista}"`));
  assert.equal((html.match(/<article /g)||[]).length,4);
  assert.equal((html.match(/<iframe/g)||[]).length,0);
  assert.ok(!html.includes('window.open'));assert.ok(!html.includes('target="_blank"'));
  assert.ok(html.includes('id="informe"'));
  // Comprueba el JavaScript que ejecutará la pestaña, además de la sintaxis del módulo Node.
  const script=html.match(/<script>([\s\S]*)<\/script>/)[1];assert.doesNotThrow(()=>new Function(script));
});
test('El servidor solo entrega las vistas y los controles con el token de su ejecución',async t=>{
  const controles=[],interacciones=[];let visor;
  try { visor=await iniciarVisor({estado:()=>({modo:'todos'}),controlar:async x=>controles.push(x),interactuar:async x=>interacciones.push(x)}); }
  catch(error) { if(['EACCES','EPERM'].includes(error.code)){t.skip('El entorno no permite sockets locales.');return;}throw error; }
  try{
    const url=new URL(visor.url),base=url.origin,token=url.hash.slice(1);
    assert.equal(url.hostname,'127.0.0.1');
    assert.equal((await fetch(base+'/estado')).status,403);
    assert.equal((await fetch(base+'/imagen/admin')).status,403);
    const headers={'X-Demo-Token':token};
    assert.deepEqual(await(await fetch(base+'/estado',{headers})).json(),{modo:'todos'});
    visor.imagen('admin',Buffer.from('imagen-de-prueba'));
    assert.equal(await(await fetch(base+'/imagen/admin',{headers})).text(),'imagen-de-prueba');
    assert.equal((await fetch(base+'/imagen/colegio',{headers})).status,503);
    for(const [ruta,body] of [['/control',{accion:'vista',valor:'colegio'}],['/interaccion',{rol:'colegio',tipo:'clic',x:20,y:20}]]){
      const r=await fetch(base+ruta,{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify(body)});assert.equal(r.status,200);
    }
    assert.equal(controles[0].valor,'colegio');assert.equal(interacciones[0].rol,'colegio');
    assert.equal((await fetch(base+'/control',{method:'POST',headers,body:'JSON inválido'})).status,400);
    assert.equal((await fetch(base+'/ruta-no-existente',{headers})).status,404);
  } finally { await visor.cerrar(); }
});
