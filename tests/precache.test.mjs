import test from 'node:test';
import assert from 'node:assert/strict';
import {FILES,generateWorker} from '../scripts/generate-worker.mjs';
import {readFileSync,existsSync,statSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {EXERCISES} from '../core.mjs';
import {remoteImages} from '../visuals.mjs';
test('todos os módulos e fotos offline existem no pacote cacheado; tamanho cabe no orçamento',async()=>{
 const generated=await generateWorker('.');
 assert.equal(readFileSync('sw.js','utf8'),generated.source,'sw.js gerado e rastreável deve corresponder a todos bytes da release');
 const list=Array.from(FILES,p=>'./'+p);
 assert.equal(new Set(list).size,list.length,'sem pré-cache duplicado');
 for(const p of list)assert.ok(existsSync(p),'ausente: '+p);
 for(const p of list.filter(p=>p.endsWith('.mjs'))){
  const source=readFileSync(p,'utf8');
  for(const m of source.matchAll(/(?:from\s*|import\s*)['"](\.\/[^'"]+\.mjs)['"]/g))assert.ok(list.includes(m[1]),p+' depende de '+m[1]+' fora do cache');
 }
 for(const ex of EXERCISES){
  const ref=remoteImages(ex);
  if(ref?.offline&&ref.photos)for(const p of ref.photos)assert.ok(list.includes(p),'foto fora do cache: '+p);
 }
 const manifest=JSON.parse(readFileSync('manifest.webmanifest','utf8'));
 for(const icon of manifest.icons){const path=icon.src.startsWith('./')?icon.src:'./'+icon.src;assert.ok(list.includes(path),'ícone fora do cache');}
 const bytes=list.filter(p=>p!=='./').reduce((n,p)=>n+statSync(p).size,0);
 assert.ok(bytes<=2*1024*1024,'pré-cache acima de 2 MiB: '+bytes);
 console.log('BJJ precache: '+list.length+' entradas, '+bytes+' bytes; app.mjs gzip '+gzipSync(readFileSync('app.mjs')).length+' bytes');
});
