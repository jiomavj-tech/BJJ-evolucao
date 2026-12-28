import test from 'node:test';import assert from 'node:assert/strict';import {DEMO_HISTORY,DEMO_PLAN,demoSummary} from '../demo-data.mjs';import {readFileSync} from 'node:fs';
test('exemplo fixo e fictício: dados/planos coerentes, medidas ausentes distintas de zero, sem mutação',()=>{
 const raw=JSON.stringify({DEMO_HISTORY,DEMO_PLAN}),{audit,report}=demoSummary();
 assert.equal(report.total,5);assert.equal(report.minutes,215);assert.equal(report.days,5);assert.equal(report.bjj,3);assert.equal(report.physical,2);
 assert.deepEqual(report.measurements.rounds,{n:2,population:3,total:3});assert.deepEqual([audit.confirmed,audit.missed,audit.pending,audit.planned,audit.eligible,audit.registered,audit.unlinked],[2,1,1,1,4,5,3]);
 assert.deepEqual(audit.rows.find(x=>x.status==='pendente').candidateIds,['demo-bjj-3']);assert.equal(JSON.stringify({DEMO_HISTORY,DEMO_PLAN}),raw);
 assert.deepEqual(demoSummary(),{audit,report});
 for(const s of DEMO_HISTORY)assert.ok(s.id.startsWith('demo-'));
});
test('scripts da demonstração não chamam armazenamento, exportação, rede ou integração',()=>{
 for(const path of ['demo-data.mjs','demo-page.mjs']){const s=readFileSync(path,'utf8');assert.doesNotMatch(s,/\blocalStorage\b|\bsessionStorage\b|\bindexedDB\b|\bfetch\s*\(|\bnavigator\.share\b|\bdownload\s*\(/);}
 const html=readFileSync('demonstracao.html','utf8');assert.match(html,/DEMONSTRAÇÃO · DADOS FICTÍCIOS/);assert.match(html,/não lê nem grava/);assert.doesNotMatch(html,/href="(?:javascript:|https?:)/);
});
