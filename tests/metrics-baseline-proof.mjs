import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {beltStats,bjjStats,monthSessions} from '../bjj.mjs';
import {monthReport} from '../reports.mjs';
const base='46b63a4437cafd2d8f1c394d6fd2f4a35ad61908',dir=await mkdtemp(join(tmpdir(),'bjj-metrics-proof-'));
try{
 for(const name of ['techniques.mjs','bjj.mjs','reports.mjs'])await writeFile(join(dir,name),execFileSync('git',['show',base+':'+name]));
 const old=await import(pathToFileURL(join(dir,'bjj.mjs')).href),oldReport=await import(pathToFileURL(join(dir,'reports.mjs')).href);
 const now=new Date(2026,11,28,8),h=[{type:'bjj',date:'2026-12-27',duration:60,rounds:5,given:[],taken:[]},{type:'bjj',date:'2026-12-28',duration:60,rounds:3,given:['f-kimura'],taken:[]},{type:'bjj',date:'2026-12-29',duration:60,rounds:2,given:[],taken:[]}],raw=JSON.stringify(h);
 const before={month:old.monthSessions(h,now),since:old.beltStats({promotions:[]},h,'azul',now).sessionsSinceDegree,sample:old.bjjStats(h,30,now).roundsTracked,report:oldReport.monthReport(h,'2026-12').total};
 const after={month:monthSessions(h,now),since:beltStats({promotions:[]},h,'azul',now).sessionsSinceDegree,sample:bjjStats(h,30,now).roundsTracked,report:monthReport(h,'2026-12',now).total};
 assert.deepEqual(before,{month:3,since:3,sample:8,report:3});
 assert.deepEqual(after,{month:2,since:null,sample:0,report:2});
 assert.equal(JSON.stringify(h),raw);console.log('Prova antes/depois (sintética): '+JSON.stringify({before,after}));
}finally{await rm(dir,{recursive:true,force:true});}
