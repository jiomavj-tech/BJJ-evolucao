import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import {flashcards} from '../flashcards.mjs';
assert.equal(flashcards().length,115);
const browser=await chromium.launch({headless:true});
try{for(const width of [320,390]){
 const c=await browser.newContext({viewport:{width,height:844}}),p=await c.newPage();await p.goto('http://127.0.0.1:8765/');await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
 const prior=await p.evaluate(()=>JSON.stringify({...localStorage}));await p.locator('[data-tab="exercicios"]').click();await c.setOffline(true);
 await p.getByRole('link',{name:/Cartões de vocabulário/}).click();await p.getByRole('heading',{name:'Cartões de vocabulário'}).waitFor();await p.waitForFunction(()=>document.querySelector('#position')?.textContent.includes('de 115'));
 assert.match(await p.locator('#position').innerText(),/de 115/);await p.locator('#query').fill('armbar');await p.locator('#direction').selectOption('termo');assert.match(await p.locator('#position').innerText(),/1 de 3/);for(let i=0;i<3&&(await p.locator('#prompt').innerText()).toLowerCase()!=='armbar';i++)await p.locator('#next').click();assert.equal((await p.locator('#prompt').innerText()).toLowerCase(),'armbar');
 await p.locator('#show').click();assert.equal(await p.locator('#answers li').count(),2);assert.equal(await p.evaluate(()=>document.activeElement.id),'answer-title');
 await p.locator('#review').click();assert.match(await p.locator('#progress').innerText(),/1 cartão/);assert.equal(await p.evaluate(()=>JSON.stringify({...localStorage})),prior);
 const audit=await new AxeBuilder({page:p}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();assert.deepEqual(audit.violations.map(x=>x.id),[]);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
 await p.reload();await p.waitForFunction(()=>document.querySelector('#progress')?.textContent.includes('0 cartão'));assert.match(await p.locator('#progress').innerText(),/0 cartão/);assert.equal(await p.evaluate(()=>JSON.stringify({...localStorage})),prior);
 await p.getByRole('link',{name:'Voltar ao aplicativo'}).click();await p.waitForFunction(()=>document.querySelector('#content')?.innerText.includes('Sua faixa'));await c.close();
 console.log('115 cartões offline, memória descartável, filtro ambíguo, foco e axe: '+width+'px OK');
 }}finally{await browser.close();}
