import assert from 'node:assert/strict';import {chromium} from 'playwright';import AxeBuilder from '@axe-core/playwright';
const browser=await chromium.launch({headless:true}),KEY='bjj_timer_demo_v1',REAL='calistenia_bjj_v1',BACK='bjj_evolucao_ultimo_backup',url='http://127.0.0.1:8765/experimentos/cronometro/';
const original=JSON.stringify({schema:1,history:[{id:'ficticio'}],workout:{id:'incompleto'}}),backup='2026-11-17';
const read=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),KEY);
try{
const c=await browser.newContext({viewport:{width:390,height:844}});
const p=await c.newPage();await p.clock.install({time:new Date('2026-12-28T02:00:00Z')});await p.goto(url);await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
await p.evaluate(({REAL,BACK,original,backup})=>{localStorage.setItem(REAL,original);localStorage.setItem(BACK,backup);},{REAL,BACK,original,backup});
await p.locator('#start').click();await p.clock.fastForward(10000);await p.locator('#pause').click();let known=(await read(p)).clock.elapsedMs;assert.ok(known>=10000&&known<13000);
await p.clock.fastForward(30000);assert.equal((await read(p)).clock.elapsedMs,known);
await p.locator('#resume').click();const wall=await p.evaluate(()=>Date.now());await p.clock.setSystemTime(new Date(wall+7200000));await p.clock.runFor(1500);assert.ok(await p.locator('#review').isVisible());assert.ok((await read(p)).clock.elapsedMs<known+5000);
await p.locator('#pause').click();await p.locator('#ack').click();await p.locator('#resume').click();await p.clock.fastForward(5000);
const checkpoint=(await read(p)).clock.elapsedMs;await p.clock.setSystemTime(new Date(wall+7300000));await c.setOffline(true);await p.reload();assert.ok(await p.locator('#gap').isVisible());assert.equal((await read(p)).clock.elapsedMs,checkpoint);assert.equal((await read(p)).result,null);
await p.locator('#seconds').fill('0');await p.locator('#resolve').click();assert.equal((await read(p)).clock.elapsedMs,checkpoint);
const ax=await new AxeBuilder({page:p}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();assert.equal(ax.violations.length,0);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
await p.locator('#series').fill('1');await p.locator('#finish').click();assert.equal((await read(p)).result,null);
const q=await c.newPage();await q.clock.install({time:new Date(await p.evaluate(()=>Date.now()))});await q.goto(url);await q.locator('#resume').click();await q.clock.fastForward(2000);await q.locator('#pause').click();
await p.locator('#conflict').waitFor();const committed=await read(q);assert.equal(committed.result,null);assert.ok(await p.locator('#finish').isHidden());
await q.locator('#series').fill('1');await q.locator('#confirm').check();await q.locator('#finish').click();assert.ok((await read(q)).result);assert.equal(await q.evaluate(k=>localStorage.getItem(k),REAL),original);assert.equal(await q.evaluate(k=>localStorage.getItem(k),BACK),backup);
console.log('TIMER-DEMO: '+JSON.stringify({pauseKnown:known,reloadKnown:checkpoint,discrepancy:true,offline:true,manualZero:true,staleTabBlocked:true,explicitFinish:true,appStateAndBackupUntouched:true,axe:0}));await c.close();
}finally{await browser.close();}
