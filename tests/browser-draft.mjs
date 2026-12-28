import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true});
try{
 const c=await browser.newContext({viewport:{width:390,height:844}});
 await c.addInitScript(()=>{
   const original=IDBFactory.prototype.open;
   IDBFactory.prototype.open=function(...args){
     const real=original.apply(this,args);
     return {get result(){return real.result;},get error(){return real.error;},
       set onupgradeneeded(fn){real.onupgradeneeded=fn;},
       set onsuccess(fn){real.onsuccess=()=>setTimeout(()=>fn(),1200);},
       set onerror(fn){real.onerror=fn;}};
   };
 });
 const p=await c.newPage();await p.goto('http://127.0.0.1:8765/');
 await p.locator('[data-tab="diario"]').click();
 await p.locator('#bjj-note').fill('Rascunho durante carregamento de fotos');
 await p.locator('#bjj-duration').fill('73');
 await p.locator('#bjj-note').focus();
 // O carregamento atrasado força atualização após digitação.
 await p.waitForTimeout(1800);
 assert.equal(await p.locator('#bjj-note').inputValue(),'Rascunho durante carregamento de fotos');
 assert.equal(await p.locator('#bjj-duration').inputValue(),'73');
 assert.equal(await p.evaluate(()=>document.activeElement.id),'bjj-note');
 console.log('Carregamento tardio de fotos preserva formulário e foco: OK');
 await c.close();
}finally{await browser.close();}
