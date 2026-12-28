import assert from 'node:assert/strict';import {chromium} from 'playwright';import AxeBuilder from '@axe-core/playwright';
const browser=await chromium.launch({headless:true}),url='http://127.0.0.1:8765/experimentos/flashcards/',KEY='bjj_flashcards_vocab_demo_v1',STATE='calistenia_bjj_v1';
const raw=JSON.stringify({schema:1,history:[{id:'synthetic'}],techniques:{'g-fechada':{status:2,focus:true}},belt:{promotions:[]},workout:{id:'incompleto'}});
try{
 for(const width of [320,390]){
 const c=await browser.newContext({viewport:{width,height:844},reducedMotion:'reduce'}),p=await c.newPage();
 await p.goto(url);await p.waitForFunction(()=>!!navigator.serviceWorker.controller);await p.evaluate(({STATE,raw})=>localStorage.setItem(STATE,raw),{STATE,raw});
 await c.setOffline(true);await p.reload();assert.equal(await p.locator('#persist').isChecked(),false);assert.ok(await p.locator('#answer').isHidden());
 await p.locator('#query').fill('guarda fechada');await p.locator('#direction').selectOption('pt');assert.equal(await p.locator('#prompt').innerText(),'Guarda fechada');
 await p.locator('#show').focus();await p.keyboard.press('Enter');assert.equal(await p.evaluate(()=>document.activeElement.id),'answer-title');
 assert.match(await p.locator('#answers').innerText(),/closed guard/);assert.ok(await p.locator('#sources a').count());assert.match(await p.locator('#sources a').first().getAttribute('href'),/^https:\/\//);
 await p.locator('#remember').click();assert.equal(await p.evaluate(k=>localStorage.getItem(k),KEY),null);assert.match(await p.locator('#progress').innerText(),/Nesta rodada: 1/);
 await p.locator('#persist').check();await p.locator('#review').click();const saved=await p.evaluate(k=>localStorage.getItem(k),KEY);assert.equal(JSON.parse(saved).marks['pt:g-fechada'],'rever');
 await p.reload();assert.equal(await p.locator('#persist').isChecked(),false);await p.locator('#persist').check();assert.match(await p.locator('#progress').innerText(),/Neste aparelho: 1/);
 await p.locator('#direction').selectOption('termo');await p.locator('#query').fill('armbar');
 assert.equal(await p.locator('#prompt').innerText(),'armbar');await p.locator('#show').click();assert.equal(await p.locator('#answers li').count(),2);assert.match(await p.locator('#note').innerText(),/mais de uma/);
 const axe=await new AxeBuilder({page:p}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();assert.equal(axe.violations.length,0);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
 const q=await c.newPage();await q.goto(url);await q.locator('#persist').check();await q.locator('#direction').selectOption('pt');await q.locator('#query').fill('guarda fechada');await q.locator('#show').click();await q.locator('#remember').click();
 await p.waitForFunction(()=>!document.querySelector('#persist').checked&&document.querySelector('#progress').innerText.includes('Outra aba'));assert.equal(JSON.parse(await q.evaluate(k=>localStorage.getItem(k),KEY)).marks['pt:g-fechada'],'lembrei');
 assert.equal(await p.evaluate(k=>localStorage.getItem(k),STATE),raw);assert.equal(await q.evaluate(k=>localStorage.getItem(k),STATE),raw);
 await q.evaluate(k=>localStorage.setItem(k,'{"schema":999,"marks":{}}'),KEY);await q.reload();await q.locator('#persist').check();assert.equal(await q.locator('#persist').isChecked(),false);assert.equal(await q.evaluate(k=>localStorage.getItem(k),KEY),'{"schema":999,"marks":{}}');
 console.log('FLASHCARDS: '+JSON.stringify({width,offline:true,ambiguity:true,keyboard:true,axe:0,localOptional:true,conflictPreserved:true,legacyInvalidPreserved:true,appStateUntouched:true}));await c.close();
 }
}finally{await browser.close();}
