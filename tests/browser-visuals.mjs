import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true});
try{
 await mkdir('visual-audit',{recursive:true});
 const c=await browser.newContext({viewport:{width:1200,height:850}});
 const p=await c.newPage();await p.goto('http://127.0.0.1:8765/');
 const records=await p.evaluate(async()=>{
  const {EXERCISES}=await import('/core.mjs'),{remoteImages}=await import('/visuals.mjs');
  return EXERCISES.map(ex=>({id:ex.id,name:ex.name,ref:remoteImages(ex)}));
 });
 assert.equal(records.length,74);assert.ok(records.every(r=>r.ref.offline&&r.ref.svg&&!r.ref.photos));
 const neutral=records.filter(r=>r.ref.neutral).length;console.log('Visual local: '+(records.length-neutral)+' esquemas próprios; '+neutral+' cartões neutros.');
 for(let i=0;i<records.length;i+=8){
  await p.evaluate(rows=>{
   const esc=s=>s.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
   document.body.innerHTML='<style>body{margin:20px;background:#0c1513;color:#e7f0e3;font:16px sans-serif}.audit{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}article{padding:10px;background:#14231c;border-radius:12px}h2{font-size:18px;margin:0 0 8px}.frames{display:flex;gap:8px}.frame{width:50%}.frame svg{width:100%;height:auto}.frame .fr{opacity:1!important;animation:none!important}.one .f1,.two .f0{display:none!important}.neutral{color:#ffc78a}</style><main class="audit">'+rows.map(r=>'<article><h2>'+esc(r.name)+'</h2><p class="'+(r.ref.neutral?'neutral':'')+'">'+(r.ref.neutral?'Cartão sem demonstração':'Esquema próprio')+'</p><div class="frames"><div class="frame one">'+r.ref.svg+'</div>'+(r.ref.neutral||r.ref.static?'':'<div class="frame two">'+r.ref.svg+'</div>')+'</div></article>').join('')+'</main>';
  },records.slice(i,i+8));
  await p.screenshot({path:'visual-audit/grupo-'+(1+i/8)+'.png',fullPage:true,animations:'disabled'});
 }
 await c.close();
}finally{await browser.close();}
