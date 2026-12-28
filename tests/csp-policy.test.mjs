import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
test('política CSP antecede recursos e não permite scripts externos ou inline',async()=>{
 for(const name of ['index.html','privacidade.html','flashcards.html','regras.html','demonstracao.html']){
  const s=await readFile(new URL('../'+name,import.meta.url),'utf8');
  const match=/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/.exec(s);assert.ok(match,name);
  const policy=Object.fromEntries(match[1].split(';').map(p=>p.trim().split(/\s+/)).map(([k,...v])=>[k,v]));
  assert.deepEqual(policy['script-src'],["'self'"]);assert.deepEqual(policy['object-src'],["'none'"]);assert.deepEqual(policy['base-uri'],["'none'"]);assert.deepEqual(policy['worker-src'],["'self'"]);
  assert.deepEqual(policy['connect-src'],name==='index.html'?["'self'",'blob:','data:']:["'self'",'blob:']);
  assert.deepEqual(policy['img-src'],name==='index.html'?["'self'",'data:','blob:','https://exercise-dataset.com']:["'self'",'data:','blob:']);
  assert.ok(match.index<s.indexOf('<link')||s.indexOf('<link')===-1);
  assert.ok(!/\bon\w+="[^"]+"/.test(s));assert.ok([...s.matchAll(/<script([^>]*)>/g)].every(m=>/src="\.\/[\w.-]+\.mjs"/.test(m[1])));
 }
 const app=await readFile(new URL('../app.mjs',import.meta.url),'utf8');assert.ok(!/\bon\w+="[^"]+"/.test(app));assert.match(app,/data-hide-on-error/);
});
