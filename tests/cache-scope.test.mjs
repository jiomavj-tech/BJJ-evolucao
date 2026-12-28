import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
test('ativação preserva gerações e caches de outros apps; não intercepta outro app',async()=>{
 const handlers={},deleted=[];
 const self={addEventListener:(k,v)=>handlers[k]=v,clients:{claim:async()=>{}},location:{origin:'https://example.com'},registration:{scope:'https://example.com/BJJ-evolucao/'}};
 const caches={keys:async()=>['bjj-evolucao-static-v11','bjj-evolucao-static-v12','bjj-evolucao-static-v13','bjj-evolucao-static-v14','bjj-evolucao-static-v15','bjj-evolucao-static-v16','giba-financeiro-public-v10','atlas-cache','calistenia-bjj-licensed-images-v03'],delete:async k=>deleted.push(k)};
 vm.runInNewContext(readFileSync(new URL('../sw.js',import.meta.url),'utf8'),{self,caches,URL});
 let p; handlers.activate({waitUntil:x=>p=x});await p;
 assert.deepEqual(deleted,[]);
 handlers.fetch({request:{method:'GET',url:'https://example.com/Giba-financeiro/index.html',mode:'navigate'},respondWith(){assert.fail('fora do escopo')}});
});

test('navegação é restrita às páginas HTML do manifesto e ao alias da raiz',async()=>{
 const handlers={},self={addEventListener:(k,v)=>handlers[k]=v,clients:{claim:async()=>{}},location:{origin:'https://example.com'},registration:{scope:'https://example.com/BJJ-evolucao/'}};
 const caches={keys:async()=>[]};vm.runInNewContext(readFileSync(new URL('../sw.js',import.meta.url),'utf8'),{self,caches,URL,Response});
 const nav=async p=>{let result;handlers.fetch({request:{method:'GET',url:'https://example.com/BJJ-evolucao/'+p,mode:'navigate'},respondWith(v){result=v;}});if(result)await result;return !!result;};
 for(const p of ['','index.html','privacidade.html','flashcards.html','regras.html','regras.html?estudo=1','demonstracao.html'])assert.equal(await nav(p),true,p);
 for(const p of ['desconhecida.html','assets/icon-512.png','rules-study.mjs','regras.html/extra'])assert.equal(await nav(p),false,p);
});
