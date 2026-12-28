import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const url='http://127.0.0.1:8765/',canonical='https://jiomavj-tech.github.io/BJJ-evolucao/';
const browser=await chromium.launch({headless:true});
try{for(const mode of ['native','cancel','copy','manual']){
 const c=await browser.newContext({viewport:{width:320,height:844}});
 await c.addInitScript(mode=>{window.shareCalls=[];window.copyCalls=[];Object.defineProperty(navigator,'share',{configurable:true,value:['native','cancel'].includes(mode)?async body=>{window.shareCalls.push(body);if(mode==='cancel')throw new DOMException('Cancelled','AbortError');}:undefined});Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async v=>{window.copyCalls.push(v);if(mode==='manual')throw Error('Clipboard blocked');}}});},mode);
 const p=await c.newPage();await p.goto(url);await p.waitForFunction(()=>document.querySelector('#content')?.innerText.includes('Sua faixa'));
 const before=await p.evaluate(()=>JSON.stringify({...localStorage}));assert.deepEqual(await p.evaluate(()=>[shareCalls,copyCalls]),[[],[]]);await p.locator('[data-action="sharePublicApp"]').click();
 if(mode==='native'||mode==='cancel'){await p.waitForFunction(()=>shareCalls.length===1);assert.deepEqual(await p.evaluate(()=>shareCalls),[{title:'BJJ Evolução',url:canonical}]);assert.deepEqual(await p.evaluate(()=>copyCalls),[]);assert.equal(await p.locator('#public-share-link').isVisible(),false);}
 else{await p.waitForFunction(()=>copyCalls.length===1);assert.deepEqual(await p.evaluate(()=>copyCalls),[canonical]);if(mode==='manual'){assert.ok(await p.locator('#public-share-url').isVisible());assert.equal(await p.locator('#public-share-url').inputValue(),canonical);assert.equal(await p.evaluate(()=>document.activeElement.id),'public-share-url');}}
 assert.equal(await p.evaluate(()=>JSON.stringify({...localStorage})),before);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
 assert.equal(await p.locator('meta[property="og:url"]').getAttribute('content'),canonical);assert.equal(await p.locator('meta[property="og:image"]').getAttribute('content'),canonical+'assets/icon-512.png');
 await c.close();
 console.log('Share '+mode+': somente URL pública, nenhuma escrita em registros, 320px OK');
 }}finally{await browser.close();}
