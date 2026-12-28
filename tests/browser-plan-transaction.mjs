import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
const browser=await (process.env.BROWSER==='webkit'?webkit:chromium).launch({headless:true});
try{
 const c=await browser.newContext({viewport:{width:390,height:844}});
 const day=n=>{const d=new Date();d.setDate(d.getDate()+n);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');};
 const old={id:'old',name:'Plano anterior',start:day(-2),end:day(-2),length:'dia',slots:[{id:'morning',kind:'bjj',start:'07:00',end:'08:00',days:[0,1,2,3,4,5,6]}],log:{[day(-2)+'|morning']:{s:'feito',id:'session'}}};
 const history=[{id:'session',type:'bjj',date:day(-2),title:'Treino anterior',duration:45,rounds:1,rpe:5,kind:'kimono',note:'',given:[],taken:[],worked:[],partners:[]}];
 const planHistory=[{name:'Arquivo legado',start:day(-12),end:day(-10),done:1,past:2}];
 const seed={schema:1,profile:{name:'Plano sintético',belt:'azul',style:'guarda',goal:'forca',level:'iniciante',equipment:'corpo',days:2,readiness:3,caution:false},history,workout:null,plan:old,planHistory};
 await c.addInitScript(s=>{if(!localStorage.getItem('calistenia_bjj_v1'))localStorage.setItem('calistenia_bjj_v1',JSON.stringify(s));},seed);
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:8765/');
 const raw=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('calistenia_bjj_v1')));
 const click=action=>p.locator('[data-action="'+action+'"]').first().click();
 const planTab=()=>p.locator('[data-tab="plano"]').click();
 const unchanged=async()=>{const x=await raw();assert.deepEqual(x.plan,old);assert.deepEqual(x.planHistory,planHistory);assert.deepEqual(x.history,history);};
 const profileSave=async name=>{await p.locator('#settings-shortcut').click();await p.locator('#p-name').fill(name);await p.locator('#profile-form button[type="submit"]').click();await p.waitForFunction(n=>JSON.parse(localStorage.getItem('calistenia_bjj_v1')).profile.name===n,name);};
 const draft=async()=>{await click('planNew');await p.locator('#plan-name').fill('Novo plano sintético');await p.locator('[data-action="planLen"][data-len="dia"]').click();await click('planSlotAdd');await p.locator('[data-action="planSave"]').waitFor();};
 const quota=async on=>p.evaluate(on=>{if(on){window.planSetItem=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='calistenia_bjj_v1')throw new DOMException('fixture quota','QuotaExceededError');return window.planSetItem.call(this,k,v);};}else{Storage.prototype.setItem=window.planSetItem;delete window.planSetItem;}},on);
 await planTab();await click('planNew');await click('planCancel');await unchanged();await profileSave('Salvou outro ajuste');await unchanged();
 await p.reload();await planTab();assert.match(await p.locator('#plan-card').innerText(),/Plano anterior/);
 // A dismissed replacement confirmation retains prior draft and old plan.
 await draft();p.once('dialog',d=>d.dismiss());await click('planSave');await unchanged();await click('planCancel');await profileSave('Após cancelar troca');await unchanged();
 // A failed storage write must roll back both the plan and archive even in memory.
 await draft();await quota(true);p.once('dialog',d=>d.accept());await click('planSave');await unchanged();assert.equal(await p.locator('#plan-name').count(),1);
 await quota(false);await click('planCancel');assert.match(await p.locator('#plan-card').innerText(),/Plano anterior/);
 await profileSave('Após falha quota');await unchanged();await p.reload();await planTab();
 assert.match(await p.locator('#plan-card').innerText(),/Plano anterior/);
 // Successful retry archives exactly once, original workout and legacy summary untouched.
 await draft();p.once('dialog',d=>d.accept());await click('planSave');
 let x=await raw();assert.equal(x.plan.name,'Novo plano sintético');assert.equal(x.planHistory.length,2);assert.deepEqual(x.planHistory[0],planHistory[0]);assert.equal(x.planHistory[1].name,old.name);assert.deepEqual(x.history,history);
 const active=JSON.parse(JSON.stringify(x.plan)),archive=JSON.parse(JSON.stringify(x.planHistory));
 await quota(true);p.once('dialog',d=>d.accept());await click('planFinish');x=await raw();assert.deepEqual(x.plan,active);assert.deepEqual(x.planHistory,archive);await quota(false);
 await profileSave('Após falha encerrar');await p.reload();await planTab();x=await raw();assert.deepEqual(x.plan,active);assert.deepEqual(x.planHistory,archive);
 p.once('dialog',d=>d.dismiss());await click('planFinish');x=await raw();assert.deepEqual(x.plan,active);assert.deepEqual(x.planHistory,archive);
 p.once('dialog',d=>d.accept());await click('planFinish');x=await raw();assert.equal(x.plan,null);assert.equal(x.planHistory.length,3);assert.deepEqual(x.planHistory.slice(0,2),archive);assert.deepEqual(x.history,history);
 assert.deepEqual(errors,[]);console.log('Plano: abrir/cancelar, cancelar confirmação, quota na substituição/encerramento, outra gravação + reload, resumo único e diário intacto: OK');
 await c.close();
}finally{await browser.close();}
