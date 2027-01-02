import test from 'node:test';
import assert from 'node:assert/strict';
import {validPhysicalDraft,validSeries,setSeriesField,timerSnapshot,validCustomRoutine,emptyFinish} from '../physical-draft.mjs';
import {BY_ID,DEFAULT_PROFILE,validActiveWorkout,validateSession,validateImport} from '../core.mjs';
import {makeIntervals,startIntervals,observeIntervals} from '../interval-trainer.mjs';
const w={index:-1,day:{title:'Teste',ids:['prancha'],sets:[3]},completed:{0:2},paused:true,elapsedMs:0};
const clock=t=>({mono:t,wall:t+12345});
const d=()=>({version:1,finish:emptyFinish(),config:{work:'custom',custom:'5',rest:'0',sets:'plan',target:'all'},timer:null,baseline:null,applied:false,series:{}});
test('rascunho válido preserva a configuração e pausa recuperação sem avançar fases',()=>{
 const t=startIntervals(makeIntervals([{id:'0',name:'Prancha',sets:3}],5,0),clock(0));
 const partial=observeIntervals(t,clock(6200)).timer;
 const snapshot=timerSnapshot(partial),draft={...d(),timer:snapshot,baseline:{0:0}};
 assert.equal(snapshot.status,'paused'); assert.equal(snapshot.cursor,1);assert.equal(snapshot.remainingMs,3800);assert.equal(snapshot.last,null);
 assert.ok(validPhysicalDraft(draft,w));assert.ok(validActiveWorkout({...w,draftV1:draft}));
 assert.deepEqual(observeIntervals(snapshot,clock(900000)).timer,snapshot);
 assert.equal(validPhysicalDraft({...draft,timer:{...snapshot,status:'running'}},w),false);
 assert.equal(validPhysicalDraft({...draft,timer:{...snapshot,cursor:500}},w),false);
 assert.equal(validPhysicalDraft({...draft,baseline:null},w),false);
});
test('campos explícitos por série, zero kg permitido e demais ausências omitidas',()=>{
 let r=setSeriesField([],1,'reps','8');r=setSeriesField(r,1,'kg','0');r=setSeriesField(r,2,'seconds','22');assert.deepEqual(r,[{n:1,reps:8,kg:0},{n:2,seconds:22}]);
 assert.ok(validSeries(r,2));assert.equal(validSeries(r,1),false);assert.equal(validSeries([{n:1}],1),false);
 assert.equal(setSeriesField(r,1,'reps','2.5'),null);assert.equal(setSeriesField(r,1,'kg','-1'),null);assert.equal(setSeriesField(r,1,'seconds','NaN'),null);
 r=setSeriesField(r,1,'reps','');assert.deepEqual(r[0],{n:1,kg:0});
 assert.ok(validPhysicalDraft({...d(),series:{0:r}},w));
 assert.equal(validPhysicalDraft({...d(),series:{0:[{n:3,reps:3}]}},w),false);
 assert.ok(validateSession({type:'fisico',duration:5,items:[{done:2,series:r}]}));
 assert.equal(validateSession({type:'fisico',duration:5,items:[{done:1,series:r}]}),false);
});
test('rotina personalizada valida limite, sequência e snapshot sem alterar catálogo',()=>{
 const customRoutine={title:'Teste',rows:[{id:'prancha',sets:3},{id:'respirar',sets:1}]};assert.ok(validCustomRoutine(customRoutine,BY_ID));
 assert.equal(validCustomRoutine({...customRoutine,rows:[{id:'prancha',sets:11}]},BY_ID),false);
 assert.equal(validCustomRoutine({...customRoutine,rows:[{id:'prancha',sets:1},{id:'prancha',sets:2}]},BY_ID),false);
 assert.equal(validActiveWorkout({...w,day:{...w.day,sets:[11]}}),false);
 assert.ok(validateImport({schema:1,profile:DEFAULT_PROFILE,history:[],customRoutine}));
 assert.ok(validateImport({schema:1,profile:DEFAULT_PROFILE,history:[]}));
});
