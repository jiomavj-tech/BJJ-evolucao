import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
const browser=await (process.env.BROWSER==='webkit'?webkit:chromium).launch({headless:true});
try{
 const c=await browser.newContext({viewport:{width:390,height:844}});
 const d=new Date();d.setDate(d.getDate()-1);const date=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
 const h=[{id:'existing',type:'bjj',date,title:'Registro já existente',duration:50,rounds:2,rpe:5,note:'',kind:'kimono',given:[],taken:[],worked:[],partners:[]}];
 const slots=['a','b','c','d'].map((id,i)=>({id,kind:'bjj',start:'0'+(i+5)+':00',end:'0'+(i+6)+':00',days:[0,1,2,3,4,5,6]}));
 const plan={id:'fixture',name:'Confirmações de teste',start:date,end:date,length:'dia',slots,log:{}};
 const seed={schema:1,profile:{name:'Fixture confirmação',belt:'azul',style:'guarda',goal:'forca',level:'iniciante',equipment:'corpo',days:2,readiness:3,caution:false},history:h,workout:null,plan};
 await c.addInitScript(s=>{if(!localStorage.getItem('calistenia_bjj_v1'))localStorage.setItem('calistenia_bjj_v1',JSON.stringify(s));},seed);
 const p=await c.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:8765/');
 const key=id=>date+'|'+id,raw=pg=>pg.evaluate(()=>JSON.parse(localStorage.getItem('calistenia_bjj_v1')));
 const profile=async(pg,name)=>{await pg.locator('#settings-shortcut').click();await pg.locator('#p-name').fill(name);await pg.locator('#profile-form button[type="submit"]').click();await pg.waitForFunction(n=>JSON.parse(localStorage.getItem('calistenia_bjj_v1')).profile.name===n,name);};
 const home=()=>p.locator('[data-tab="inicio"]').click();
 const open=async id=>{if(await p.locator('#plan-confirm-form[data-key="'+key(id)+'"]').count()===0)await p.locator('[data-action="planDone"][data-key="'+key(id)+'"]').click();await p.locator('#plan-confirm-form').waitFor();};
 const submit=async(value,accept)=>{p.once('dialog',d=>accept?d.accept():d.dismiss());await p.locator('#plan-confirm-form button[value="'+value+'"]').click();};
 const miss=async id=>{await p.locator('[data-action="planMissAsk"][data-key="'+key(id)+'"]').click();await p.locator('[data-action="planMiss"][data-reason="trabalho"]').click();};
 const quota=async on=>p.evaluate(on=>{if(on){window.planAnswerSet=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='calistenia_bjj_v1')throw new DOMException('fixture quota','QuotaExceededError');return window.planAnswerSet.call(this,k,v);};}else{Storage.prototype.setItem=window.planAnswerSet;delete window.planAnswerSet;}},on);
 const exactOld=async()=>{const x=await raw(p);assert.deepEqual(x.history,h);assert.deepEqual(x.plan,plan);};
 await p.locator('[data-action="openPlanCandidates"]').waitFor();await p.locator('[data-action="openPlanCandidates"]').click();await p.locator('#plan-audit').waitFor();await exactOld();await home();
 assert.match(await p.locator('[data-action="planDone"][data-key="'+key('b')+'"]').innerText(),/Registrar outro/);
 await open('b');await p.locator('#pc-dur').fill('47');await submit('save',false);await exactOld();assert.equal(await p.locator('#pc-dur').inputValue(),'47');
 await quota(true);await submit('detail',true);await exactOld();assert.equal(await p.locator('#pc-dur').inputValue(),'47');assert.equal(await p.locator('#bjj-form').count(),0);await quota(false);
 // Another successful save after rollback cannot consolidate the failed new record.
 await profile(p,'Após tentativa sem espaço');await exactOld();await p.reload();await home();await open('b');await p.locator('#pc-dur').fill('47');await submit('save',true);
 let x=await raw(p);assert.equal(x.history.length,2);assert.deepEqual(x.history[0],h[0]);assert.equal(x.history[1].duration,47);assert.equal(x.plan.log[key('b')].id,x.history[1].id);assert.notEqual(x.history[1].id,h[0].id);
 const actual=JSON.parse(JSON.stringify(x.history)),logs=JSON.parse(JSON.stringify(x.plan.log));
 // Missed answer also rolls back in memory on quota and leaves the diary untouched.
 await quota(true);await miss('c');x=await raw(p);assert.deepEqual(x.plan.log,logs);assert.deepEqual(x.history,actual);
 await quota(false);await profile(p,'Após falha de não feito');await p.reload();await home();x=await raw(p);assert.deepEqual(x.plan.log,logs);assert.deepEqual(x.history,actual);
 await miss('c');x=await raw(p);assert.deepEqual(x.plan.log[key('c')],{s:'nao',r:'trabalho'});assert.deepEqual(x.history,actual);
 const afterMiss=JSON.parse(JSON.stringify(x.plan.log));
 // A different tab writes while this confirmation is open. Stale attempt may not overwrite it.
 await open('d');await p.locator('#pc-dur').fill('55');
 const other=await c.newPage();await other.goto('http://127.0.0.1:8765/');await profile(other,'Outra aba salvou primeiro');
 await submit('save',true);x=await raw(p);assert.equal(x.profile.name,'Outra aba salvou primeiro');assert.deepEqual(x.plan.log,afterMiss);assert.deepEqual(x.history,actual);assert.match(await p.locator('#toast').innerText(),/Outra aba/);
 await p.reload();await home();assert.equal(await p.locator('[data-action="planDone"][data-key="'+key('d')+'"]').count(),1);assert.deepEqual((await raw(p)).history,actual);assert.deepEqual(errors,[]);
 console.log('Confirmações: vínculo vs treino adicional, cancelamento, quota dos dois tipos, outro salvamento+reload, aba concorrente e sem duplicação: OK');
 await other.close();await c.close();
}finally{await browser.close();}
