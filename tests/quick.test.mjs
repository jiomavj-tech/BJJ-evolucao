import test from 'node:test';
import assert from 'node:assert/strict';
import { buildQuick, totalMinutes, workSeconds, swapOptions, restFor } from '../quick.mjs';
import { BY_ID, DEFAULT_PROFILE, EXERCISES } from '../core.mjs';
import { TECHNIQUES } from '../techniques.mjs';
import { positionFor, positionSvg, POSITION_KEYS } from '../positions.mjs';
import { remoteImages } from '../visuals.mjs';
import { existsSync } from 'node:fs';

const gym = { ...DEFAULT_PROFILE, level: 'intermediario', equipment: 'academia', readiness: 3 };

test('treino por tempo cabe no tempo escolhido e não repete exercícios', () => {
  for (const p of [DEFAULT_PROFILE, gym]) for (const m of [15, 20, 30, 45, 60]) {
    const ids = buildQuick(p, m, 60, 0);
    assert.ok(ids.length >= 2, `${m} min`);
    assert.equal(new Set(ids).size, ids.length);
    assert.ok(totalMinutes(ids, 60) <= m + 1, `${m} min → ${totalMinutes(ids, 60)}`);
  }
});

test('energia baixa monta só mobilidade e recuperação', () => {
  const ids = buildQuick({ ...gym, readiness: 2 }, 30, 60, 0);
  assert.ok(ids.every(id => ['aquecimento', 'mobilidade', 'recuperacao'].includes(BY_ID[id].category)), ids.join());
});

test('estimativa de tempo e descanso', () => {
  assert.equal(workSeconds(BY_ID['flexao']), 36);
  assert.equal(workSeconds(BY_ID['lateral']), 50);
  assert.equal(workSeconds(BY_ID['marcha']), 240);
  assert.equal(restFor(BY_ID['gato-vaca'], 90), 15);
  assert.equal(restFor(BY_ID['flexao'], 90), 90);
  const alt = swapOptions(gym, 'flexao', ['flexao']);
  assert.ok(alt.length && alt.every(e => e.category === 'forca' && e.id !== 'flexao'));
});

test('toda técnica tem desenho de posição e todo desenho é válido', () => {
  for (const t of TECHNIQUES) assert.ok(positionFor(t.id), t.id);
  for (const k of POSITION_KEYS) assert.match(positionSvg(k, 'a'), /^<svg[\s\S]*<\/svg>$/);
});

test('acervo principal local: animação própria ou ilustração RepDB guardada no app', async () => {
  const { ILLU } = await import('../illu-data.mjs');
  const { matText } = await import('../visuals.mjs');
  let animadas=0,repdb=0;
  for(const ex of EXERCISES){
   const m=remoteImages(ex);assert.ok(m?.offline,'visual principal local: '+ex.id);assert.ok(!m.neutral,'sem cartão neutro: '+ex.id);
   if(m.svg){animadas++;assert.ok(ILLU[ex.id]);}else{repdb++;for(const p of m.photos)assert.match(p,/^\.\/assets\/repdb\/[a-z0-9-]+\.webp$/);}
   assert.ok(matText(ex).length>20,'o que melhora no jiu-jitsu: '+ex.id);
  }
  assert.equal(animadas+repdb,EXERCISES.length);
  assert.ok(animadas>=30,'animações próprias: '+animadas);
  for(const [id,il] of Object.entries(ILLU)){assert.ok(EXERCISES.some(e=>e.id===id),'animação sem exercício: '+id);assert.ok(il.keys.length>=2,id);for(const k of il.keys)assert.ok(k.label&&k.pose,id);}
  assert.equal(existsSync(new URL('../assets/ex/',import.meta.url)),false,'JPGs de origem incerta fora da árvore');
});

test('motor das animações: membros não mudam de tamanho e alvo é alcançado', async () => {
  const { solve, blend, jointOf } = await import('../illu-engine.mjs');
  const { ILLU } = await import('../illu-data.mjs');
  const d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  for(const il of Object.values(ILLU))for(let i=0;i<il.keys.length;i++){
   const k0=il.keys[i].pose,k1=il.keys[(i+1)%il.keys.length].pose;
   for(const t of [0,.5,1]){const p=solve(blend(k0,k1,t));
    assert.ok(Math.abs(d(p.H,p.S)-54)<.5);
    for(const L of ['A','B'])assert.ok(Math.abs(d(p[L].r,p[L].e)-30)<.5&&Math.abs(d(p[L].e,p[L].w)-27)<.5);
    for(const L of ['P','Q'])assert.ok(Math.abs(d(p[L].r,p[L].k)-42)<.5&&Math.abs(d(p[L].k,p[L].a)-40)<.5);
   }
  }
  const p=solve({x:150,y:155,t:-18,f:1,A:{to:[205,198],bend:-1},B:[90,90],P:[90,180],Q:[90,180]});
  assert.ok(d(jointOf(p,'handA'),[205,198])<8,'mão chega ao apoio');
});

test('todo exercício tem imagem: foto, desenho ou guia de drill', async () => {
  const { bjjDiagram } = await import('../visuals.mjs');
  const missing = EXERCISES.filter(ex => !remoteImages(ex) && !bjjDiagram(ex)).map(ex => ex.id);
  assert.deepEqual(missing, []);
  const remote = EXERCISES.filter(ex => remoteImages(ex) && !remoteImages(ex).offline).map(ex => ex.id);
  assert.deepEqual(remote, [], 'todas as imagens principais devem funcionar offline');
});
