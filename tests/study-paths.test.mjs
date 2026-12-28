import test from 'node:test';import assert from 'node:assert/strict';import {STUDY_PATHS,studyPathTechniques} from '../study-paths.mjs';
test('roteiros têm IDs distintos, fichas existentes e perguntas próprias',()=>{
 assert.equal(STUDY_PATHS.length,7);assert.equal(new Set(STUDY_PATHS.map(p=>p.id)).size,7);
 let total=0,questions=0;
 for(const p of STUDY_PATHS){assert.match(p.id,/^[a-z]+$/);assert.equal(p.ids.length,5);assert.equal(new Set(p.ids).size,5);assert.equal(p.questions.length,2);assert.equal(studyPathTechniques(p).length,5);assert.ok(p.intro.length>40);total+=p.ids.length;questions+=p.questions.length;}
 assert.equal(total,35);assert.equal(questions,14);
});
