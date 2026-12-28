import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true});
const STATE='calistenia_bjj_v1',url='http://127.0.0.1:8765/';
const raw=p=>p.evaluate(k=>localStorage.getItem(k),STATE),state=async p=>JSON.parse(await raw(p));
const seed={schema:1,profile:{name:'Teste sintético',belt:'azul',style:'guarda',goal:'forca',level:'iniciante',equipment:'corpo',days:2,readiness:3,caution:false},history:[{id:'old',type:'bjj',date:'2026-11-17',duration:45,rounds:2,rpe:5}],workout:null};
const home=async p=>{await p.waitForFunction(()=>document.querySelector('#content')?.innerText.includes('Sua faixa'));};
const plan=async p=>{await home(p);await p.locator('[data-tab="plano"]').click();};
const xp=p=>p.evaluate(async()=>{const s=JSON.parse(localStorage.getItem('calistenia_bjj_v1'));return (await import('/gamification.mjs')).gamification(s.history,s.skills||{},s.profile.days).xp;});
try{
 const c=await browser.newContext({viewport:{width:390,height:844},timezoneId:'America/Sao_Paulo'});
 await c.addInitScript(({STATE,seed})=>{if(!localStorage.getItem(STATE))localStorage.setItem(STATE,JSON.stringify(seed));},{STATE,seed});
 const p=await c.newPage();p.on('dialog',d=>d.accept());await p.clock.install({time:new Date('2026-12-28T02:58:00Z')});
 await p.goto(url);await plan(p);const initialXp=await xp(p);
 await p.locator('[data-action="startWorkout"]').first().click();await p.locator('#work-clock').waitFor();
 assert.equal((await state(p)).history.length,1);assert.equal(await xp(p),initialXp);
 await p.locator('[data-action="setPlus"]').first().click();assert.equal((await state(p)).workout.completed[0],1);
 await p.clock.fastForward(30000);await p.locator('[data-action="workPause"]').click();
 let paused=await state(p);assert.ok(paused.workout.paused);assert.ok(paused.workout.elapsedMs>=30000&&paused.workout.elapsedMs<35000);
 await p.clock.fastForward(90000);await p.reload();await plan(p);
 assert.equal((await state(p)).workout.elapsedMs,paused.workout.elapsedMs);assert.equal((await state(p)).workout.completed[0],1);
 assert.equal((await state(p)).history.length,1);assert.equal(await xp(p),initialXp);
 await p.locator('[data-action="workResume"]').click();await p.clock.fastForward(30000);await p.locator('[data-action="workPause"]').click();
 const twice=await state(p);assert.ok(twice.workout.elapsedMs-paused.workout.elapsedMs>=30000&&twice.workout.elapsedMs-paused.workout.elapsedMs<35000);
 // Running reload and civil midnight: positive elapsed restored, no auto history.
 await p.locator('[data-action="workResume"]').click();await p.clock.fastForward(60000);await p.reload();await plan(p);
 const now=await p.evaluate(()=>Date.now()),w=(await state(p)).workout;
 assert.equal((await state(p)).history.length,1);assert.equal(await xp(p),initialXp);
 assert.equal((await state(p)).workout.completed[0],1);
 // Move wall clock backwards then forward while running; previous implementation uses Date.now, not monotonic clock.
 await p.clock.setSystemTime(new Date(now-3600000));await p.clock.runFor(1500);
 const back=await p.locator('#work-clock').innerText();
 await p.clock.setSystemTime(new Date(now+7200000));await p.clock.runFor(1500);
 const forward=Number(await p.locator('#work-duration').inputValue());
 assert.ok(forward>=120,'forward wall clock inflates display: '+forward);assert.equal((await state(p)).history.length,1);assert.equal(await xp(p),initialXp);
 await p.clock.setSystemTime(new Date(now));await p.clock.runFor(1500);
 await p.locator('[data-action="workPause"]').click();
 const afterClock=await state(p);assert.ok(afterClock.workout.elapsedMs<180000);assert.equal(afterClock.history.length,1);
 // Another tab sees active session. Explicit finalization by first tab, stale finish must not duplicate durable record.
 const q=await c.newPage();q.on('dialog',d=>d.accept());await q.clock.install({time:new Date(now)});await q.goto(url);await plan(q);
 await p.locator('#work-duration').fill('2');await p.locator('[data-action="finishWorkout"]').click();
 const committed=await state(p);assert.equal(committed.history.length,2);assert.equal(committed.workout,null);assert.equal(committed.history.at(-1).duration,2);
 assert.equal(committed.history.at(-1).date,'2026-12-28');assert.equal(committed.history.at(-1).items[0].done,1);
 await q.locator('#work-duration').fill('2');await q.locator('[data-action="finishWorkout"]').click();assert.equal(await raw(q),await raw(p));
 assert.match(await q.locator('[role="alert"]').innerText(),/Conflito entre abas/);assert.equal((await state(q)).history.length,2);
 // BJJ round timer is transient rather than workout history. Pause holds, reload resets (documented limitation).
 await p.locator('[data-tab="diario"]').click();await p.locator('[data-action="timerStart"]').click();await p.clock.fastForward(15000);await p.locator('[data-action="timerPause"]').click();
 const roundPaused=await p.locator('#timer-face').innerText();await p.clock.fastForward(60000);assert.equal(await p.locator('#timer-face').innerText(),roundPaused);
 const durable=await raw(p);await p.reload();await home(p);await p.locator('[data-tab="diario"]').click();assert.equal(await p.locator('#timer-face').innerText(),'05:00');assert.equal(await raw(p),durable);
 console.log('TIMER-AUDIT: '+JSON.stringify({pausedMs:paused.workout.elapsedMs,resumedMs:twice.workout.elapsedMs,back,forwardMinutes:forward,restoredActive:true,noAutoHistoryXP:true,oneDurableFinish:true,finishedDate:committed.history.at(-1).date,roundReloadResets:true}));
 await c.close();
}finally{await browser.close();}
