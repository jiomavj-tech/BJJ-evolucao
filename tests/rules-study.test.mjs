import test from 'node:test';import assert from 'node:assert/strict';import {EMPTY_SCORE,SCORE_LIMIT,addScore,undoScore,tallyScore,scoreOrder,QUESTIONS,gradeAnswer,REFERENCES} from '../rules-study.mjs';
test('placar manual, ordem, desfazer e sem alteração do histórico anterior',()=>{
 const zero=EMPTY_SCORE();let a=addScore(zero,'A','points',2);a=addScore(a,'A','points',4);a=addScore(a,'B','points',3);a=addScore(a,'B','points',3);
 assert.deepEqual(zero,[]);assert.deepEqual(scoreOrder(tallyScore(a)),{ahead:null,criterion:null});
 let b=addScore(a,'B','advantage',1);assert.deepEqual(scoreOrder(tallyScore(b)),{ahead:'B',criterion:'advantage'});
 b=addScore(b,'A','advantage',1);b=addScore(b,'B','penalty',1);assert.deepEqual(scoreOrder(tallyScore(b)),{ahead:'A',criterion:'penalty'});
 assert.equal(tallyScore(b).A.points,6);assert.equal(tallyScore(b).B.points,6);assert.deepEqual(scoreOrder(tallyScore(undoScore(b))),{ahead:null,criterion:null});
 assert.equal(a.length,4);
});
test('controla valores, não automatiza punições nem aceita eventos além do limite',()=>{
 let a=EMPTY_SCORE();for(const [side,kind,value] of [['C','points',2],['A','points',5],['A','penalty',2],['A','dq',1]])assert.equal(addScore(a,side,kind,value),a);
 a=addScore(a,'B','penalty',1);assert.deepEqual(tallyScore(a),{A:{points:0,advantage:0,penalty:0},B:{points:0,advantage:0,penalty:1}});
 for(let i=1;i<SCORE_LIMIT;i++)a=addScore(a,'A','points',2);
 assert.equal(a.length,SCORE_LIMIT);assert.equal(addScore(a,'A','points',2),a);assert.equal(undoScore(a).length,SCORE_LIMIT-1);
});
test('12 perguntas originais com gabarito, fontes oficiais e vigência distinta da revisão',()=>{
 assert.equal(QUESTIONS.length,12);assert.equal(new Set(QUESTIONS.map(q=>q.id)).size,12);
 for(const [i,q] of QUESTIONS.entries()){assert.equal(q.options.length,3);assert.equal(gradeAnswer(i,q.correct),true);assert.equal(gradeAnswer(i,(q.correct+1)%3),false);assert.ok(q.why&&q.ref);}
 assert.equal(gradeAnswer(99,0),null);assert.equal(gradeAnswer(0,-1),null);assert.equal(REFERENCES.reviewed,'2026-12-28');assert.equal(REFERENCES.effective,'2027-01-01');assert.ok(REFERENCES.reviewed<REFERENCES.effective);assert.match(REFERENCES.changesPt,/^https:\/\/cbjj\.com\.br\//);assert.match(REFERENCES.changesEn,/^https:\/\/ibjjf\.com\//);
});
