import test from 'node:test';
import assert from 'node:assert/strict';
import {importMedia} from '../media.mjs';

test('substituição de fotos usa uma transação e mantém o acervo em erro',async()=>{
 const old=new Blob(['velha'],{type:'image/jpeg'});
 let contents=new Map([['ex:flexao',{frames:[old],updated:'2026-01-01'}]]);
 let fail=false,transactions=0;
 const database={transaction(){
   transactions++;
   const staged=new Map(contents);
   const tx={objectStore(){return {clear(){staged.clear()},put(v,k){if(fail)throw Error('quota');staged.set(k,v)}}},abort(){aborted=true;queueMicrotask(()=>tx.onabort?.())}};
   let aborted=false;
   queueMicrotask(()=>{if(!aborted){contents=staged;tx.oncomplete?.()}});
   return tx;
 }};
 globalThis.indexedDB={open(){const req={result:database};queueMicrotask(()=>req.onsuccess());return req}};
 const data='data:image/jpeg;base64,/9j/4AAQSkZJRg==';
 await assert.rejects(importMedia({'x:y':[data]},'2026-12-28'));
 assert.equal(transactions,0);
 fail=true;
 await assert.rejects(importMedia({'pos:montada':[data]},'2026-12-28'));
 assert.equal(contents.get('ex:flexao').frames[0],old);
 assert.equal(contents.has('pos:montada'),false);
 fail=false;
 assert.equal(await importMedia({'pos:montada':[data], 'ex:barra':[data,null]},'2026-12-28'),2);
 assert.equal(transactions,2);
 assert.deepEqual([...contents.keys()],['pos:montada','ex:barra']);
});
