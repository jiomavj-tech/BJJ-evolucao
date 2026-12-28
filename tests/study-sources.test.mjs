import test from 'node:test';
import assert from 'node:assert/strict';
import {TECHNIQUES,aliasesFor,filterTechniques,techniqueSources} from '../techniques.mjs';
const ids=['g-fechada','g-meia','g-borboleta','g-dlr','g-aranha','g-laco','g-x','r-tesoura','r-quadril','r-pendulo','r-borboleta','r-meia-underhook','r-tripe','r-x','p-abertura','p-toreando','p-joelho','p-sobre-baixo','p-pressao','p-leg-drag','p-meia','c-lateral','c-montada','c-joelho-barriga','c-costas','c-norte-sul','c-transicao-montada','f-armlock-guarda','f-armlock-montada','f-triangulo','f-kimura','f-americana','f-mata-leao','f-cruzado','f-ezequiel','f-guilhotina','f-arm-triangle','f-omoplata','f-gola-costas','f-chave-pe','d-upa','d-cotovelo-joelho','d-lateral','d-costas','d-armlock','d-triangulo','d-guilhotina','d-mata-leao','q-puxada','q-baiana','q-single','q-osoto','q-sprawl'];
test('53 IDs estáveis e referências explícitas sem links não HTTPS',()=>{
 assert.deepEqual(TECHNIQUES.map(t=>t.id),ids);
 const urls=new Set();
 for(const t of TECHNIQUES){
  const refs=techniqueSources(t.id);assert.ok(refs.length,t.id);
  for(const ref of refs){assert.equal(new URL(ref.url).protocol,'https:');assert.ok(ref.label&&ref.kind);urls.add(ref.url);}
 }
 assert.equal(urls.size,32);assert.deepEqual(techniqueSources('__proto__'),[]);assert.deepEqual(techniqueSources('desconhecido'),[]);
 assert.equal(TECHNIQUES.filter(t=>aliasesFor(t.id).length).length,49);
 for(const q of ['scissor sweep','hip-bump sweep','butterfly sweep','underhook sweep from half guard','tripod sweep','bullfighter pass','straight foot lock','guillotine escape','guard pull'])assert.ok(filterTechniques({q}).length,q);
 assert.ok(techniqueSources('f-chave-pe').some(s=>s.url==='https://cbjj.com.br/mudancas-de-regras-2027'));
 assert.ok(techniqueSources('q-puxada').some(s=>s.url==='https://cbjj.com.br/mudancas-de-regras-2027'));
});
