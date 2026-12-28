import test from 'node:test';import assert from 'node:assert/strict';
import {readDisplayedPhoto,copySelectedPhoto,ownPhotoFilename} from '../photo-copy.mjs';
const blob=new Blob([new Uint8Array([1,2,3,4])],{type:'image/png'});
test('somente URL blob, tipo real e bytes exatos; nome seguro',async()=>{
 let calls=0,closed=0;
 const got=await readDisplayedPhoto('blob:synthetic',{fetcher:async u=>{calls++;assert.equal(u,'blob:synthetic');return {ok:true,blob:async()=>blob};},decode:async()=>({close(){closed++;}})});
 assert.equal(got,blob);assert.deepEqual(new Uint8Array(await got.arrayBuffer()),new Uint8Array([1,2,3,4]));assert.equal(closed,1);
 await assert.rejects(readDisplayedPhoto('https://exercise-dataset.com/images/example.webp',{fetcher:async()=>{calls++;}}));assert.equal(calls,1);
 assert.equal(ownPhotoFilename('ex:flexao',0,'image/png'),'bjj-foto-ex-flexao-1.png');assert.equal(ownPhotoFilename('tec:f-kimura',1,'image/webp'),'bjj-foto-tec-f-kimura-2.webp');
 assert.throws(()=>ownPhotoFilename('../x',0,'image/png'));assert.throws(()=>ownPhotoFilename('ex:flexao',2,'image/png'));assert.throws(()=>ownPhotoFilename('ex:flexao',0,'text/html'));
 await assert.rejects(readDisplayedPhoto('blob:synthetic',{fetcher:async()=>({ok:true,blob:async()=>new Blob(['text'],{type:'text/html'})}),decode:null}));
});
test('faltante, URL revogada e concorrência falham sem fallback ou novo acesso',async()=>{
 let current=null,calls=0;await assert.rejects(copySelectedPhoto('ex:flexao',0,()=>current,async()=>{calls++;return blob;}));assert.equal(calls,0);
 current='blob:old';let release;const pending=copySelectedPhoto('ex:flexao',0,()=>current,()=>new Promise(r=>{calls++;release=r;}));current='blob:new';release(blob);await assert.rejects(pending,/Foto mudou/);assert.equal(calls,1);
 const url=URL.createObjectURL(blob);URL.revokeObjectURL(url);await assert.rejects(readDisplayedPhoto(url));
 const result=await copySelectedPhoto('ex:flexao',0,()=>current,async()=>blob);assert.equal(result.blob,blob);assert.equal(result.name,'bjj-foto-ex-flexao-1.png');
});
