import test from 'node:test';import assert from 'node:assert/strict';import {readBackupFile,inspectBackupFile,MAX_BACKUP_FILE} from '../backup-inspection.mjs';
const fixture={schema:1,profile:{name:'Fixture local',belt:'azul',style:'guarda',goal:'forca',level:'iniciante',equipment:'corpo',days:2,readiness:3,caution:false},history:[],workout:null};
const file=v=>new Blob([typeof v==='string'?v:JSON.stringify(v)],{type:'application/json'});
test('limite antes de ler, falha de leitura, JSON e schema',async()=>{
 let calls=0;await assert.rejects(readBackupFile({size:MAX_BACKUP_FILE+1,text(){calls++;return '';}}),/80 MB/);assert.equal(calls,0);
 await assert.rejects(readBackupFile({size:10,text(){throw Error('falha');}}),/Não foi possível ler/);
 await assert.rejects(readBackupFile(file('{')),/JSON inválido/);await assert.rejects(readBackupFile(file({schema:2})),/incompatível/);
 await assert.rejects(readBackupFile(file({...fixture,media:{'ex:flexao':['https://example.invalid/photo']}})),/corrompidas/);
});
test('verificação distingue ausência/zero, retorna somente contagens',async()=>{
 const legacy=await inspectBackupFile(file(fixture));assert.equal(legacy.photoCount,null);assert.equal(legacy.trainingCount,0);assert.equal(legacy.photoDecode,null);
 const empty=await inspectBackupFile(file({...fixture,media:{}}));assert.equal(empty.photoCount,0);assert.equal(empty.photoDecode,null);
 assert.deepEqual(Object.keys(empty).sort(),['bytes','photoCount','photoDecode','trainingCount']);
 const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+c7uoAAAAASUVORK5CYII=';
 const result=await inspectBackupFile(file({...fixture,media:{'ex:flexao':[png,null]}}));assert.equal(result.photoCount,1);assert.equal(result.photoDecode,typeof createImageBitmap==='function');
});
