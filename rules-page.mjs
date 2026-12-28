import {EMPTY_SCORE,SCORE_LIMIT,addScore,undoScore,tallyScore,scoreOrder,QUESTIONS,gradeAnswer} from './rules-study.mjs';
const el=id=>document.getElementById(id),labels={points:'pontos',advantage:'vantagens',penalty:'menos punições'},eventLabels={points:'ponto(s)',advantage:'vantagem',penalty:'punição'};
let events=EMPTY_SCORE();
function renderScore(){
 const totals=tallyScore(events),order=scoreOrder(totals);
 for(const side of ['A','B'])for(const kind of ['points','advantage','penalty'])el('score-'+side+'-'+kind).textContent=String(totals[side][kind]);
 el('score-status').textContent=order.ahead?'Atleta '+order.ahead+' à frente pelo placar anotado ('+labels[order.criterion]+'). Não é resultado oficial.':'Placar anotado empatado. Nenhum resultado oficial calculado.';
 if(events.length>=SCORE_LIMIT)el('score-status').textContent+=' Limite da simulação; desfaça ou zere para continuar.';
 el('score-undo').disabled=!events.length;el('score-reset').disabled=!events.length;
 for(const b of document.querySelectorAll('button[data-side]'))b.disabled=events.length>=SCORE_LIMIT;
 const list=el('score-events');list.replaceChildren();
 const latest=events.slice(-8).reverse();
 for(const x of latest.length?latest:[null]){const li=document.createElement('li');li.textContent=x?'Atleta '+x.side+' · +'+x.value+' '+eventLabels[x.kind]:'Nenhuma.';list.appendChild(li);}
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-side]');if(!b)return;
 events=addScore(events,b.dataset.side,b.dataset.kind,Number(b.dataset.value));renderScore();
});
el('score-undo').addEventListener('click',()=>{events=undoScore(events);renderScore();});
el('score-reset').addEventListener('click',()=>{if(events.length&&confirm('Zerar somente esta simulação de placar?')){events=EMPTY_SCORE();renderScore();}});
let question=0,correct=0,answered=false;
function renderQuestion(focus=false){
 answered=false;el('quiz-feedback').hidden=true;el('quiz-feedback').textContent='';el('quiz-next').hidden=true;el('quiz-restart').hidden=true;
 const options=el('quiz-options');options.replaceChildren();
 if(question>=QUESTIONS.length){
  el('quiz-progress').textContent='Revisão concluída';el('quiz-question').textContent=correct+' de '+QUESTIONS.length+' respostas corretas';
  el('quiz-feedback').textContent='Este resultado é apenas de estudo. Revise as fontes oficiais e converse com o professor; não é certificação.';el('quiz-feedback').hidden=false;el('quiz-restart').hidden=false;
 }else{
  const q=QUESTIONS[question];el('quiz-progress').textContent='Questão '+(question+1)+' de '+QUESTIONS.length;el('quiz-question').textContent=q.q;
  q.options.forEach((option,i)=>{const b=document.createElement('button');b.type='button';b.textContent=option;b.dataset.answer=String(i);b.setAttribute('aria-pressed','false');b.addEventListener('click',()=>answer(i));options.appendChild(b);});
 }
 if(focus)el('quiz-question').focus();
}
function answer(i){
 if(answered||question>=QUESTIONS.length)return;
 const result=gradeAnswer(question,i);if(result===null)return;
 answered=true;if(result)correct++;
 const q=QUESTIONS[question];for(const b of el('quiz-options').querySelectorAll('button')){b.disabled=true;b.setAttribute('aria-pressed',Number(b.dataset.answer)===i?'true':'false');}
 el('quiz-feedback').textContent=(result?'Correto. ':'Resposta de referência: '+q.options[q.correct]+'. ')+q.why+' Fonte: '+q.ref+'.';el('quiz-feedback').hidden=false;
 el('quiz-next').textContent=question===QUESTIONS.length-1?'Ver resultado':'Próxima questão';el('quiz-next').hidden=false;el('quiz-next').focus();
}
el('quiz-next').addEventListener('click',()=>{if(!answered)return;question++;renderQuestion(true);});
el('quiz-restart').addEventListener('click',()=>{question=0;correct=0;renderQuestion(true);});
renderScore();renderQuestion();
