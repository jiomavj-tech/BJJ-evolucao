import {flashcards,filterCards,updateProgress} from './flashcards.mjs';
import {TECH_CATEGORIES} from './techniques.mjs';
const get=id=>document.getElementById(id),cards=flashcards();
let filtered=cards,index=0,revealed=false,session={schema:1,marks:{}},feedback='';
for(const [k,label] of Object.entries(TECH_CATEGORIES)){const option=document.createElement('option');option.value=k;option.textContent=label;get('category').append(option);}
function progress(){const m=session;get('progress').textContent='Nesta rodada'+': '+Object.keys(m.marks).length+' cartão(ões) marcados. '+feedback;}
function draw(){
 const c=filtered[index];get('empty').hidden=!!c;get('card').hidden=!c;revealed=false;get('answer').hidden=true;get('show').disabled=false;
 if(!c){progress();return;}
 get('position').textContent='Cartão '+(index+1)+' de '+filtered.length;
 get('question').textContent=c.question;get('prompt').textContent=c.prompt;
 get('prev').disabled=index===0;get('next').disabled=index===filtered.length-1;progress();
}
function filters(){filtered=filterCards(cards,{category:get('category').value,direction:get('direction').value,query:get('query').value});index=0;feedback='';draw();}
for(const id of ['category','direction','query'])get(id).addEventListener(id==='query'?'input':'change',filters);
get('show').onclick=()=>{const c=filtered[index];if(!c)return;revealed=true;get('show').disabled=true;
 const ans=get('answers');ans.replaceChildren();for(const value of c.answers){const li=document.createElement('li');li.textContent=value;ans.append(li);}
 get('note').textContent=c.note;const list=get('sources');list.replaceChildren();for(const source of c.sources){const li=document.createElement('li'),a=document.createElement('a');a.href=source.url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=source.label;li.append(a);list.append(li);}
 if(!c.sources.length){const li=document.createElement('li');li.textContent='Sem fonte individual cadastrada.';list.append(li);}
 get('answer').hidden=false;get('answer-title').focus();
};
get('prev').onclick=()=>{if(index>0){index--;feedback='';draw();}};get('next').onclick=()=>{if(index<filtered.length-1){index++;feedback='';draw();}};
function mark(result){const c=filtered[index];if(!revealed||!c)return;session=updateProgress(session,c.id,result,cards);feedback=result==='lembrei'?'Marcado: lembrei.':'Marcado: quero rever.';progress();}
get('remember').onclick=()=>mark('lembrei');get('review').onclick=()=>mark('rever');
draw();
