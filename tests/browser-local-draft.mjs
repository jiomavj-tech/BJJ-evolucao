import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import AxeBuilder from '@axe-core/playwright';
const browser=await chromium.launch({headless:true});
const STATE='calistenia_bjj_v1',DRAFT='bjj_evolucao_rascunho_diario_v1';
const seed={schema:1,profile:{name:'Teste de rascunho',belt:'azul',style:'guarda',goal:'forca',level:'iniciante',equipment:'corpo',days:2,readiness:3,caution:false},history:[{id:'original',type:'bjj',date:'2026-11-17',duration:45,rounds:2,rpe:5,title:'Aula sintética',note:'Original'}],workout:null};
const init=async c=>c.addInitScript(({seed,STATE})=>{if(!localStorage.getItem(STATE))localStorage.setItem(STATE,JSON.stringify(seed));},{seed,STATE});
const current=async(p,k)=>p.evaluate(k=>localStorage.getItem(k),k);
try{
 // Demonstração real da perda na candidata congelada, isolada em outra origem de armazenamento/contexto.
 const baseline=await browser.newContext({viewport:{width:390,height:844}});await init(baseline);
 const old=await baseline.newPage();await old.goto('http://127.0.0.1:8765/draft-proof-original/');
 const originalRaw=await current(old,STATE);
 await old.locator('[data-tab="diario"]').click();await old.locator('#bjj-note').fill('Rascunho perdido no baseline');await old.locator('#bjj-duration').fill('73');
 await old.locator('[data-tab="inicio"]').click();await old.locator('[data-tab="diario"]').click();assert.equal(await old.locator('#bjj-note').inputValue(),'');assert.equal(await old.locator('#bjj-duration').inputValue(),'60');
 await old.reload();await old.locator('[data-tab="diario"]').click();assert.equal(await old.locator('#bjj-note').inputValue(),'');assert.equal(await current(old,STATE),originalRaw);
 await baseline.close();console.log('Prova baseline: navegação/reload perdem texto não gravado, histórico permanece.');
 const c=await browser.newContext({viewport:{width:390,height:844},acceptDownloads:true});await init(c);
 const p=await c.newPage();p.on('dialog',d=>d.accept());const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto('http://127.0.0.1:8765/');await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
 const raw=await current(p,STATE),xp=await p.evaluate(async()=>{const m=await import('/gamification.mjs');const s=JSON.parse(localStorage.getItem('calistenia_bjj_v1'));return m.gamification(s.history,{},2).xp;});
 await p.locator('[data-tab="diario"]').click();await p.locator('#bjj-note').fill('Sem confirmação não guarda');
 await p.locator('[data-tab="inicio"]').click();await p.locator('[data-tab="diario"]').click();assert.equal(await current(p,DRAFT),null);
 await p.locator('#bjj-note').fill('Rascunho sintético opcional');await p.locator('#bjj-duration').fill('73');await p.locator('#bjj-rounds').fill('4');await p.locator('#bjj-rpe').selectOption('6');await p.locator('#bjj-kind').selectOption('nogi');await p.locator('#bjj-submissions').selectOption('1');
 await p.locator('#pick-worked').selectOption('g-fechada');await p.locator('[data-action="pickAdd"][data-picker="worked"]').click();
 await p.locator('input[name="trouble"][value="costas"]').check();
 await p.locator('#pt-name').fill('Parceiro digitado');await p.locator('#pt-belt').selectOption('azul');
 await p.locator('[data-action="saveLocalDraft"]').click();await p.waitForFunction(()=>document.getElementById('toast').innerText.includes('Rascunho guardado'));
 const axe=await new AxeBuilder({page:p}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();assert.equal(axe.violations.length,0);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),true);
 const saved=JSON.parse(await current(p,DRAFT));assert.equal(saved.content.fields.duration,'73');assert.equal(saved.content.fields.submissionsRecorded,'1');assert.equal(saved.content.pending['pt-name'],'Parceiro digitado');assert.deepEqual(saved.content.chips.worked,['g-fechada']);assert.equal(await current(p,STATE),raw);
 assert.equal(await p.evaluate(async()=>{const m=await import('/gamification.mjs');const s=JSON.parse(localStorage.getItem('calistenia_bjj_v1'));return m.gamification(s.history,{},2).xp;}),xp);
 await p.locator('[data-tab="inicio"]').click();await p.locator('[data-tab="diario"]').click();assert.equal(await p.locator('#bjj-note').inputValue(),'');
 await c.setOffline(true);await p.reload();await p.locator('[data-tab="diario"]').click();await p.locator('[data-action="resumeLocalDraft"]').click();
 await p.waitForFunction(()=>document.getElementById('toast').innerText.includes('Rascunho retomado'));
 assert.equal(await p.locator('#bjj-note').inputValue(),'Rascunho sintético opcional');assert.equal(await p.locator('#bjj-duration').inputValue(),'73');assert.equal(await p.locator('#bjj-rounds').inputValue(),'4');assert.equal(await p.locator('#bjj-kind').inputValue(),'nogi');assert.equal(await p.locator('#bjj-submissions').inputValue(),'1');assert.equal(await p.locator('#pt-name').inputValue(),'Parceiro digitado');assert.equal(await p.locator('input[name="trouble"][value="costas"]').isChecked(),true);
 assert.match(await p.locator('#chips-worked').innerText(),/Guarda fechada/);assert.equal(await p.evaluate(()=>document.activeElement.id),'bjj-note');
 // Backup não incorpora o rascunho privado.
 await p.locator('#settings-shortcut').click();const dl=p.waitForEvent('download');await p.getByRole('button',{name:'Baixar backup JSON',exact:true}).click();const file=await dl;const data=JSON.parse(await readFile(await file.path(),'utf8'));
 assert.equal(data.history.length,1);assert.ok(!Object.hasOwn(data.history[0],'submissionsRecorded'));assert.ok(!JSON.stringify(data).includes('Rascunho sintético opcional'));assert.ok(!Object.hasOwn(data,DRAFT));assert.ok(await current(p,DRAFT));assert.equal(await current(p,STATE),raw);
 await p.locator('[data-tab="diario"]').click();await p.locator('[data-action="resumeLocalDraft"]').click();await p.locator('[data-action="partnerAdd"]').click();await p.locator('[data-action="saveLocalDraft"]').click();
 await p.waitForFunction(()=>document.getElementById('toast').innerText.includes('Rascunho guardado'));
 await p.locator('#bjj-form button[type="submit"]').click();await p.waitForFunction(()=>document.getElementById('toast').innerText.includes('Rascunho correspondente encerrado'));
 const after=JSON.parse(await current(p,STATE));assert.equal(after.history.length,2);assert.equal(after.history.at(-1).submissionsRecorded,true);assert.ok(!Object.hasOwn(after.history[0],'submissionsRecorded'));assert.equal(after.history.at(-1).note,'Rascunho sintético opcional');assert.equal(after.history.at(-1).duration,73);assert.equal(after.history.at(-1).partners[0].name,'Parceiro digitado');assert.equal(await current(p,DRAFT),null);
 // Conteúdo diferente do rascunho: preservar a cópia até descarte explícito.
 await p.locator('#bjj-note').fill('Cópia anterior');await p.locator('[data-action="saveLocalDraft"]').click();await p.waitForFunction(()=>document.getElementById('toast').innerText.includes('Rascunho guardado'));
 const previousDraft=await current(p,DRAFT);await p.locator('#bjj-note').fill('Treino confirmado diferente');await p.locator('#bjj-form button[type="submit"]').click();
 assert.equal(await current(p,DRAFT),previousDraft);assert.match(await p.locator('#toast').innerText(),/Rascunho anterior mantido/);
 // Edição existente: não reaplicar silenciosamente se outra aba modificou origem.
 await p.locator('#diary-history-results [data-action="editSession"][data-id="original"]').click();await p.locator('#bjj-note').fill('Edição em rascunho');await p.locator('[data-action="saveLocalDraft"]').click();await p.waitForFunction(()=>document.getElementById('toast').innerText.includes('Rascunho guardado'));
 const editRaw=await current(p,DRAFT),edit=JSON.parse(editRaw);assert.equal(edit.editingId,'original');assert.match(edit.sourceHash,/^[a-f0-9]{64}$/);
 const beforeEditResume=await current(p,STATE);await p.reload();await p.locator('[data-tab="diario"]').click();await p.locator('[data-action="resumeLocalDraft"]').click();await p.waitForFunction(()=>document.getElementById('toast').innerText.includes('Rascunho retomado'));assert.equal(await p.locator('#bjj-note').inputValue(),'Edição em rascunho');assert.ok(await p.getByRole('heading',{name:'Editar treino de BJJ'}).isVisible());assert.equal(await current(p,STATE),beforeEditResume);
 await c.setOffline(false);const p2=await c.newPage();p2.on('dialog',d=>d.accept());await p2.goto('http://127.0.0.1:8765/');await p2.locator('[data-tab="diario"]').click();
 await p2.locator('#diary-history-results [data-action="editSession"][data-id="original"]').click();await p2.locator('#bjj-submissions').selectOption('1');await p2.locator('#bjj-form button[type="submit"]').click();
 const actual=await current(p2,STATE);assert.equal(JSON.parse(actual).history.find(s=>s.id==='original').submissionsRecorded,true);
 await p.reload();await p.locator('[data-tab="diario"]').click();await p.locator('[data-action="resumeLocalDraft"]').click();await p.waitForFunction(()=>document.getElementById('toast').innerText.includes('treino original foi alterado'));
 assert.equal(await current(p,DRAFT),editRaw);assert.equal(await current(p,STATE),actual);
 // Quota afeta apenas chave rascunho, mantém a cópia anterior e os dados.
 await p.evaluate(k=>{window.originalSetItem=Storage.prototype.setItem;Storage.prototype.setItem=function(n,v){if(n===k)throw new DOMException('quota','QuotaExceededError');return window.originalSetItem.call(this,n,v);}},DRAFT);
 await p.locator('#bjj-note').fill('Quota simulada');await p.locator('[data-action="saveLocalDraft"]').click();await p.waitForFunction(()=>document.getElementById('toast').innerText.includes('Rascunho não guardado'));
 assert.equal(await current(p,DRAFT),editRaw);assert.equal(await current(p,STATE),actual);
 await p.evaluate(()=>Storage.prototype.setItem=window.originalSetItem);
 // Outra aba salva novo rascunho, botão anterior não descarta nem retoma.
 await p2.locator('[data-tab="diario"]').click();await p2.locator('#bjj-note').fill('Outra cópia');await p2.locator('[data-action="saveLocalDraft"]').click();await p2.waitForFunction(()=>document.getElementById('toast').innerText.includes('Rascunho guardado'));
 const changed=await current(p2,DRAFT);assert.notEqual(changed,editRaw);
 await p.locator('[data-action="resumeLocalDraft"]').click();await p.waitForFunction(()=>document.getElementById('toast').innerText.includes('rascunho mudou'));
 assert.equal(await current(p,DRAFT),changed);assert.equal(await current(p,STATE),actual);
 await p.locator('[data-action="discardLocalDraft"]').click();assert.equal(await current(p,DRAFT),null);assert.equal(await current(p,STATE),actual);
 // Mesmo se o usuário confirmar o treino e o commit do histórico falhar, a cópia guardada sobrevive.
 await p.locator('#bjj-note').fill('Rascunho antes de falha no treino');await p.locator('[data-action="saveLocalDraft"]').click();await p.waitForFunction(()=>document.getElementById('toast').innerText.includes('Rascunho guardado'));const beforeQuota=await current(p,DRAFT);
 await p.evaluate(k=>{const original=Storage.prototype.setItem;Storage.prototype.setItem=function(n,v){if(n===k)throw new DOMException('quota','QuotaExceededError');return original.call(this,n,v)}},STATE);
 await p.locator('#bjj-form button[type="submit"]').click();await p.waitForFunction(()=>document.getElementById('toast').innerText.includes('Armazenamento indisponível'));
 assert.equal(await current(p,DRAFT),beforeQuota);assert.equal(await current(p,STATE),actual);
 await p.reload();await p.locator('[data-tab="diario"]').click();await p.locator('[data-action="resumeLocalDraft"]').click();await p.waitForFunction(()=>document.getElementById('toast').innerText.includes('Rascunho retomado'));
 assert.equal(await p.locator('#bjj-note').inputValue(),'Rascunho antes de falha no treino');assert.equal(await current(p,STATE),actual);
 // Simula rascunho criado antes de P1: sem chave, deve retomar como desconhecido.
 await p.evaluate(k=>{const d=JSON.parse(localStorage.getItem(k));delete d.content.fields.submissionsRecorded;localStorage.setItem(k,JSON.stringify(d));},DRAFT);
 await p.reload();await p.locator('[data-tab="diario"]').click();await p.locator('[data-action="resumeLocalDraft"]').click();await p.waitForFunction(()=>document.getElementById('toast').innerText.includes('Rascunho retomado'));
 assert.equal(await p.locator('#bjj-submissions').inputValue(),'');assert.equal(await current(p,STATE),actual);
 await p.locator('#bjj-form button[type="submit"]').click();await p.waitForFunction(()=>document.getElementById('toast').innerText.includes('Rascunho correspondente encerrado'));
 const completed=JSON.parse(await current(p,STATE));assert.ok(!Object.hasOwn(completed.history.at(-1),'submissionsRecorded'));assert.equal(await current(p,DRAFT),null);
 await p.locator('#settings-shortcut').click();const d2=p.waitForEvent('download');await p.getByRole('button',{name:'Baixar backup JSON',exact:true}).click();const f2=await d2;const b2=JSON.parse(await readFile(await f2.path(),'utf8'));
 assert.equal(b2.history.find(s=>s.id==='original').submissionsRecorded,true);assert.ok(!Object.hasOwn(b2.history.at(-1),'submissionsRecorded'));assert.ok(!Object.hasOwn(b2,DRAFT));
 assert.deepEqual(errors,[]);console.log('Protótipo: guardar/retomar offline, XP e backup intactos, confirmação fecha só cópia idêntica, edição stale/quota/aba concorrente preservados: OK');
 await c.close();
}finally{await browser.close();}
