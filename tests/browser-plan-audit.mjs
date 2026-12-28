import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
import {AxeBuilder} from '@axe-core/playwright';
const browser=await (process.env.BROWSER==='webkit'?webkit:chromium).launch({headless:true});
try{
 const c=await browser.newContext({viewport:{width:390,height:844}});
 const d=new Date();d.setDate(d.getDate()-1);const date=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
 const h=[{id:'correct',type:'bjj',date,title:'Treino sintético',duration:45,rounds:1,rpe:5,kind:'kimono',note:'',given:[],taken:[],worked:[],partners:[]}];
 const log={[date+'|bad']:{s:'feito',id:'missing'},[date+'|orphan']:{s:'nao',r:'trabalho'}},sl=(id,start,end)=>({id,kind:'bjj',start,end,days:[0,1,2,3,4,5,6]});
 const base={schema:1,profile:{name:'Auditoria plano',belt:'azul',style:'guarda',goal:'forca',level:'iniciante',equipment:'corpo',days:2,readiness:3,caution:false},history:h,workout:null,plan:{id:'p',name:'Plano sintético',start:date,end:date,length:'dia',slots:[sl('a','07:00','08:00'),sl('b','10:00','11:00'),sl('bad','13:00','14:00')],log}};
 await c.addInitScript(s=>{if(!localStorage.getItem('calistenia_bjj_v1'))localStorage.setItem('calistenia_bjj_v1',JSON.stringify(s));},base);
 const p=await c.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:8765/');
 const raw=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('calistenia_bjj_v1')));
 await p.locator('[data-action="openPlanAudit"]').waitFor();await p.locator('[data-action="openPlanAudit"]').click();
 const audit=p.locator('#plan-audit');await audit.waitFor();assert.match(await audit.innerText(),/0 de 3 horários/);
 assert.equal(await audit.locator('[data-action="linkPlanExisting"]').count(),2);
 const b=audit.locator('.audit-row').filter({has:p.locator('[data-action="linkPlanExisting"][data-key="'+date+'|b"]')});await b.locator('select').selectOption('correct');p.once('dialog',d=>d.dismiss());await b.locator('button').click();assert.deepEqual((await raw()).plan.log,log);
 p.once('dialog',d=>d.accept());await b.locator('button').click();await p.waitForFunction(()=>JSON.parse(localStorage.getItem('calistenia_bjj_v1')).plan.log[Object.keys(JSON.parse(localStorage.getItem('calistenia_bjj_v1')).plan.log).find(k=>k.endsWith('|b'))]?.id==='correct');
 assert.match(await audit.innerText(),/1 de 3 horários/);assert.deepEqual((await raw()).history,h);assert.equal(await audit.locator('[data-action="linkPlanExisting"]').count(),0);assert.deepEqual((await raw()).plan.log[date+'|bad'],log[date+'|bad']);
 const bad=audit.locator('[data-action="unlinkPlanInvalid"][data-key="'+date+'|bad"]');p.once('dialog',d=>d.accept());await bad.click();assert.equal((await raw()).plan.log[date+'|bad'],undefined);assert.deepEqual((await raw()).plan.log[date+'|orphan'],log[date+'|orphan']);assert.deepEqual((await raw()).history,h);
 await p.reload();await p.locator('[data-tab="plano"]').click();await audit.waitFor();assert.match(await audit.innerText(),/1 de 3 horários/);assert.deepEqual((await raw()).history,h);
 const result=await new AxeBuilder({page:p}).include('#plan-audit').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();assert.deepEqual(result.violations.map(v=>v.id),[]);
 assert.deepEqual(errors,[]);console.log('Plano: vínculo explícito, cancelamento, revisão de órfão/ausente, histórico íntegro, reload e axe: OK');
 await c.close();
}finally{await browser.close();}
