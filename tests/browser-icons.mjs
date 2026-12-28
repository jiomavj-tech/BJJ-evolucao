import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
const browser=await (process.env.BROWSER==='webkit'?webkit:chromium).launch({headless:true});
try{
 const c=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:3});
 const p=await c.newPage();await p.goto('http://127.0.0.1:8765/');
 await p.locator('.brand-mark').waitFor();assert.equal(await p.locator('.brand-mark').textContent(),'B+');
 const info=await p.evaluate(async()=>{
  const manifest=await (await fetch(document.querySelector('link[rel="manifest"]').href)).json();
  const sizes=[];for(const src of ['assets/icon-180.png','assets/icon-192.png','assets/icon-512.png']){const im=new Image();im.src=src;await im.decode();sizes.push([im.naturalWidth,im.naturalHeight]);}
  return {sizes,manifest,apple:document.querySelector('link[rel="apple-touch-icon"]').getAttribute('href'),og:document.querySelector('meta[property="og:image"]').content};
 });
 assert.deepEqual(info.sizes,[[180,180],[192,192],[512,512]]);assert.equal(info.apple,'./assets/icon-180.png');assert.match(info.og,/assets\/icon-512\.png$/);assert.equal(info.manifest.id,'./');assert.equal(info.manifest.scope,'./');
 await p.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:25000});
 await c.setOffline(true);await p.reload();await p.locator('.brand-mark').waitFor();
 const offline=await p.evaluate(async()=>{const sizes=[];for(const src of ['assets/icon-180.png','assets/icon-192.png','assets/icon-512.png']){const im=new Image();im.src=src;await im.decode();sizes.push(im.naturalWidth);}return sizes;});assert.deepEqual(offline,[180,192,512]);
 console.log('Identidade B+, manifesto/Apple/OG e ícones 180/192/512 carregados offline em navegador móvel simulado: OK');
 await c.close();
}finally{await browser.close();}
