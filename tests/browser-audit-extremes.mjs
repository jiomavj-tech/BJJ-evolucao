import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true});
try{
 const c=await browser.newContext({viewport:{width:390,height:844}});
 const today=new Date(),date=[today.getFullYear(),String(today.getMonth()+1).padStart(2,'0'),String(today.getDate()).padStart(2,'0')].join('-');
 const unknown='<img src=x onerror="window.bad=1">';
 const profile={name:'Audit synthetic',belt:'azul',style:'guarda',goal:'forca',level:'iniciante',equipment:'corpo',days:2,readiness:3,caution:false};
 const history=Array.from({length:180},(_,i)=>({id:'audit'+i,type:'bjj',date,duration:60,rounds:2,rpe:5,given:[unknown],taken:['constructor'],worked:['__proto__'],partners:[{name:'__proto__',belt:'azul',out:'fin'}],title:'Audit '+i}));
 await c.addInitScript(({profile,history})=>{if(!localStorage.getItem('calistenia_bjj_v1'))localStorage.setItem('calistenia_bjj_v1',JSON.stringify({schema:1,profile,history}));},{profile,history});
 const p=await c.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:8765/');
 await p.locator('[data-tab="evolucao"]').click();
 await p.locator('[data-action="chartPeriod"][data-period="6m"]').click();
 await p.locator('[data-action="chartPick"][data-chart="tecnica"]').last().click();
 assert.equal(await p.locator('.bucket-row').count(),24);
 assert.equal(await p.locator('.bucket-row img').count(),0);
 assert.ok((await p.locator('.bucket-row').first().innerText()).includes(unknown));
 await p.locator('[data-action="chartDetailPage"][data-step="1"]').click();
 assert.equal(await p.locator('.bucket-row').count(),24);
 assert.match(await p.locator('.bucket').innerText(),/25–48 de 180/);
 for(let i=0;i<6;i++)await p.locator('[data-action="chartDetailPage"][data-step="1"]').click();
 assert.equal(await p.locator('.bucket-row').count(),12);
 assert.equal(await p.locator('[data-action="chartDetailPage"][data-step="1"]').isDisabled(),true);
 assert.equal(await p.evaluate(()=>Boolean(window.bad)||Object.hasOwn(Object.prototype,'rolls')),false);
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('calistenia_bjj_v1')).history.length),180);
 assert.deepEqual(errors,[]); console.log('Histórico detalhado paginado, IDs escapados e chaves de parceiro preservadas: OK');
 await c.close();
}finally{await browser.close();}
