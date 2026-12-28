import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true});
try{
 const c=await browser.newContext({viewport:{width:390,height:844}});
 const now=new Date();const day=n=>{const d=new Date(now);d.setDate(d.getDate()+n);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');};
 const base={schema:1,profile:{name:'Teste plano',belt:'azul',style:'guarda',goal:'forca',level:'iniciante',equipment:'corpo',days:2,readiness:3,caution:false},history:[],workout:null,plan:{id:'p',name:'Plano sintético',start:day(-25),end:day(5),length:'mes',slots:[{id:'d',kind:'bjj',start:'07:00',end:'08:00',days:[0,1,2,3,4,5,6]}],log:{}}};
 await c.addInitScript(s=>localStorage.setItem('calistenia_bjj_v1',JSON.stringify(s)),base);
 const p=await c.newPage();await p.goto('http://127.0.0.1:8765/');
 await p.locator('#pending [data-action="planMissAsk"]').first().waitFor();
 assert.equal(await p.locator('#pending [data-action="planMissAsk"]').count(),6);
 while(await p.locator('[data-action="pendingMore"]').count())await p.locator('[data-action="pendingMore"]').click();
 assert.ok(await p.locator('#pending [data-action="planMissAsk"]').count()>=25);
 const key=await p.locator('#pending [data-action="planMissAsk"]').last().getAttribute('data-key');
 assert.equal(key,base.plan.start+'|d');
 await p.locator('#pending [data-action="planMissAsk"]').last().click();
 await p.locator('[data-action="planMiss"][data-reason="trabalho"]').click();
 const s=await p.evaluate(()=>JSON.parse(localStorage.getItem('calistenia_bjj_v1')));
 assert.deepEqual(s.plan.log[key],{s:'nao',r:'trabalho'});
 assert.equal(s.history.length,0);
 console.log('Pendências antigas acessíveis e confirmação explícita, sem treino inventado: OK');
 await c.close();
}finally{await browser.close();}
