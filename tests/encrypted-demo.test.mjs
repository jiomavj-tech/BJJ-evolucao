import test from 'node:test';import assert from 'node:assert/strict';
import {inspectEnvelope,encryptBackup,decryptBackup,MAX_FILE,HEADER_SIZE} from '../experimento-backup-cifrado.mjs';
const fixture={schema:1,profile:{name:'Fictício',belt:'azul',style:'guarda',goal:'forca',level:'iniciante',equipment:'corpo',days:2,readiness:3,caution:false},history:[],workout:null,media:{}},pw='frase ficticia longa';
test('limite do envelope rejeita antes de qualquer leitura',async()=>{
 let reads=0;await assert.rejects(()=>inspectEnvelope({size:MAX_FILE+1,slice(){reads++;throw Error('não ler');}}),/limite/);assert.equal(reads,0);
 await assert.rejects(()=>inspectEnvelope({size:10,slice(){reads++;throw Error('não ler');}}),/limite/);assert.equal(reads,0);
});
test('sem senha, incompatível ou treino ativo, não gera arquivo',async()=>{
 await assert.rejects(()=>encryptBackup(fixture,'',''),/frase/);
 await assert.rejects(()=>encryptBackup(fixture,pw,'frase diferente longa'),/correspondem/);
 await assert.rejects(()=>encryptBackup({...fixture,schema:999},pw,pw),/incompatível/);
 await assert.rejects(()=>encryptBackup({...fixture,workout:{id:'incompleto'}},pw,pw),/incompatível/);
});
test('envelope roundtrip, parâmetros fixos antes de ler payload, preview sem conteúdo bruto',async()=>{
 const {file,summary}=await encryptBackup(fixture,pw,pw);const opened=await decryptBackup(file,pw);assert.deepEqual(opened.summary,summary);assert.equal(opened.data,undefined);
 const bytes=new Uint8Array(await file.arrayBuffer());new DataView(bytes.buffer).setUint32(12,0xffffffff);
 let reads=[];const fake={size:bytes.length,slice(a,b){reads.push([a,b]);return new Blob([bytes.slice(a,b)]);}};
 await assert.rejects(()=>decryptBackup(fake,pw),/Parâmetros/);assert.deepEqual(reads,[[0,HEADER_SIZE]]);
});
