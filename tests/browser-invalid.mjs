import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true});
try{
 const c=await browser.newContext({viewport:{width:390,height:844}});
 const seed={schema:1,profile:{name:'Inválido sintético',belt:'azul',style:'guarda',goal:'forca',level:'iniciante',equipment:'corpo',days:2,readiness:3,caution:false},history:[{id:'x',type:'fisico',date:'2026-11-17',duration:45,rpe:5,items:[null]}]};
 await c.addInitScript(s=>{if(!localStorage.getItem('calistenia_bjj_v1'))localStorage.setItem('calistenia_bjj_v1',JSON.stringify(s));},seed);
 const p=await c.newPage();await p.goto('http://127.0.0.1:8765/');
 assert.match(await p.locator('[role="alert"]').innerText(),/Proteção dos dados anteriores/);
 await p.locator('[data-tab="diario"]').click();await p.locator('#bjj-note').fill('não gravar sobre histórico inválido');
 await p.locator('#bjj-form button[type="submit"]').click();
 assert.equal(await p.evaluate(()=>localStorage.getItem('calistenia_bjj_v1')),JSON.stringify(seed));
 assert.match(await p.locator('[role="alert"]').innerText(),/Proteção dos dados anteriores/);
 console.log('Registro antigo inválido fica intacto, sem sobrescrita nem tela quebrada: OK');
 await c.close();
}finally{await browser.close();}
