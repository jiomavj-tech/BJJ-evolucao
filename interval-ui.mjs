import {intervalCount,intervalSlot,intervalReviewRows} from './interval-trainer.mjs';
const esc = value => String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const intervalClock=ms=>{const sec=Math.ceil(Math.max(0,ms)/1000);return String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');};
export function timerInputs(cfg){return {work:Number(cfg.work==='custom'?cfg.custom:cfg.work),rest:Number(cfg.rest),sets:Number(cfg.sets)};}
export function intervalCard(mode,cfg,t,{demo=false}={}){
 const physical=mode==='physical',opts=[15,20,30].map(v=>`<option value="${v}" ${cfg.work===String(v)?'selected':''}>${v} s</option>`).join('')+`<option value="custom" ${cfg.work==='custom'?'selected':''}>Outro (s)</option>`;
 return `<section class="card interval-card" id="interval-card" data-interval-mode="${mode}" aria-label="Cronômetro por tempo">
 <div class="row between"><h2 class="section-title">Séries por tempo</h2><span class="badge gray" id="interval-stage">PRONTO</span></div>
 <div id="interval-config" ${t&&t.status!=='ready'?'hidden':''}>
 <div class="interval-settings"><div class="field"><label for="interval-work">Trabalho por série</label><select id="interval-work">${opts}</select></div>
 <div class="field"><label for="interval-rest">Descanso (s)</label><input id="interval-rest" type="number" min="0" max="300" step="1" inputmode="numeric" value="${esc(cfg.rest)}"></div>
 <div class="field interval-custom" id="interval-custom-field" ${cfg.work==='custom'?'':'hidden'}><label for="interval-custom">Outro tempo (s)</label><input id="interval-custom" type="number" min="5" max="300" step="1" inputmode="numeric" value="${esc(cfg.custom)}"></div>
 <div class="field interval-sets"><label for="interval-sets">${physical?'Séries por exercício':'Quantidade de séries'}</label><select id="interval-sets">${physical?'<option value="plan">Restantes do plano</option>':''}${Array.from({length:physical?10:20},(_,i)=>`<option value="${i+1}" ${cfg.sets===String(i+1)?'selected':''}>${physical?'Até ':''}${i+1}</option>`).join('')}</select></div>
 ${physical?'<div class="field interval-target"><label for="interval-target">O que cronometrar</label><select id="interval-target"><option value="all">Todos os exercícios elegíveis</option></select></div>':''}</div>
 <p class="small muted" id="interval-preview"></p><p class="small muted" id="interval-exclusion" role="status" hidden></p></div>
 <div id="interval-display" ${t?'':'hidden'}><div class="timer-face interval-face" id="interval-face">00:30</div>
 <p class="timer-caption interval-caption" id="interval-exercise" role="status" aria-live="polite"></p><p class="small muted interval-progress" id="interval-progress"></p></div>
 <div class="timer-controls interval-buttons"><button class="btn" id="interval-start" data-action="intervalStart">Iniciar sequência</button><button class="btn secondary" id="interval-pause" data-action="intervalPause" hidden>Pausar</button><button class="btn" id="interval-resume" data-action="intervalResume" hidden>Retomar</button><button class="btn ghost" id="interval-stop" data-action="intervalStop" hidden>Encerrar timer</button><button class="btn secondary" id="interval-configure" data-action="intervalConfigure" hidden>Configurar nova sequência</button></div>
 ${physical?`<button class="btn interval-apply" id="interval-apply" data-action="intervalApply" hidden>Confirmar todos os intervalos</button><details class="interval-help" id="interval-review" hidden><summary>Conferir e confirmar somente parte</summary><p class="small muted">Marque apenas as séries que realmente fez. Todos os campos começam em zero. As demais continuam não confirmadas.</p><div class="interval-review-rows" id="interval-review-rows"></div><button class="btn secondary interval-apply" data-action="intervalApplyPartial" id="interval-apply-partial">Confirmar séries selecionadas</button></details>`:''}
 <p class="note warn small" id="interval-warning" role="status" hidden></p>
 <p class="small muted interval-technique">Tempo de trabalho é uma janela, não uma meta de repetições. Mantenha técnica, pausas e controle; em movimentos por lado, distribua o tempo sem apressar. Pause se sentir desconforto.</p>
 <details class="interval-help"><summary>Como funciona</summary><p class="small muted">Trabalho → tom grave para descanso → tom agudo para próxima série/exercício. Três tons encerram a sequência; sem descanso após a última série. Os intervalos são tempo cronometrado, não repetições ou execução confirmada. ${physical?(demo?'Neste exemplo, ao final simule a confirmação de uma vez. No treino real, confirme somente as séries executadas ou ajuste o checklist manual.':'Ao final confirme as séries realmente executadas em um toque ou selecione apenas parte delas; o checklist manual permanece disponível.'):'Neste timer livre não se registram treinos; use Meu plano para registrar.'} Ao ocultar a página ou perder o relógio observado, o timer pausa. Recarregar/fechar reinicia o timer; som e vibração dependem do navegador e do volume. Mantenha a tela ativa.</p></details>
 </section>`;
}
export function syncIntervalCard(mode,cfg,t,{plan,candidates=plan,blocked=[],pending=false,applied=false,warning:msg=''}){
 const root=document.getElementById('interval-card');if(root?.dataset.intervalMode!==mode)return;
 const running=t?.status==='running',paused=t?.status==='paused',active=running||paused;
 const by=id=>document.getElementById(id);
 const ended=t&&['done','stopped'].includes(t.status);root.classList.toggle('interval-ended',!!ended);by('interval-config').hidden=active||!!ended;by('interval-custom-field').hidden=cfg.work!=='custom';by('interval-display').hidden=!t;
 by('interval-start').hidden=active||!!ended;by('interval-start').disabled=!!pending;by('interval-configure').hidden=!ended;
 by('interval-pause').hidden=!running;by('interval-resume').hidden=!paused;by('interval-resume').disabled=!!pending;by('interval-stop').hidden=!active;
 const apply=by('interval-apply'),review=by('interval-review'),target=by('interval-target');
 if(target){
  const choices=[{id:'all',name:'Todos os exercícios elegíveis'},...candidates.map(x=>({id:'ex:'+x.id,name:x.name}))];if(cfg.target&&cfg.target!=='all'&&!choices.some(x=>x.id===cfg.target))choices.push({id:cfg.target,name:'Seleção anterior sem séries restantes',disabled:true});const sig=JSON.stringify(choices);
  if(target.dataset.signature!==sig){target.replaceChildren(...choices.map(x=>{const o=document.createElement('option');o.value=x.id;o.textContent=x.name;o.disabled=!!x.disabled;return o}));target.dataset.signature=sig;}
  target.value=cfg.target||'all';if(!target.value)target.value='all';
 }
 const excl=by('interval-exclusion');excl.hidden=!blocked.length;if(blocked.length)excl.textContent='Fora do timer: '+blocked.map(x=>x.name+' ('+x.reason+')').join('; ')+'. Não execute se não for adequado.';
 if(apply){
  apply.hidden=!t||active||!intervalCount(t)||applied;review.hidden=apply.hidden;
  const holder=by('interval-review-rows'),rs=intervalReviewRows(t),sig=JSON.stringify(rs);
  if(holder.dataset.signature!==sig){
   holder.dataset.signature=sig;holder.replaceChildren(...rs.map((r,i)=>{const field=document.createElement('div'),label=document.createElement('label'),sel=document.createElement('select');field.className='field';sel.id='interval-review-'+i;sel.dataset.intervalReview=r.id;label.htmlFor=sel.id;label.textContent=r.name+' · até '+r.count;for(let n=0;n<=r.count;n++){const o=document.createElement('option');o.value=String(n);o.textContent=String(n)+' realizada(s)';sel.append(o);}field.append(label,sel);return field;}));review.open=false;
  }
 }

 const phase=by('interval-stage'),label=running?(t.phase==='work'?'TRABALHO':'DESCANSO'):paused?'PAUSADO':t?.status==='done'?'CONCLUÍDO':t?.status==='stopped'?'ENCERRADO':'PRONTO';
 if(phase.textContent!==label)phase.textContent=label;
 if(t){
  const face=by('interval-face');face.textContent=intervalClock(t.remainingMs);face.classList.toggle('rest',t.phase==='rest');
  const slot=intervalSlot(t),caption=t.status==='done'?'Sequência de tempo concluída.':t.status==='stopped'?'Timer encerrado.':(t.phase==='rest'?'Próxima: ':'')+slot.name+' · Série '+slot.series+' de '+slot.sets;
  if(by('interval-exercise').textContent!==caption)by('interval-exercise').textContent=caption;
  by('interval-progress').textContent=intervalCount(t)+' de '+t.slots.length+' intervalos de trabalho cronometrados';
 }
 const input=timerInputs(cfg),total=plan.reduce((n,e)=>n+(Number.isFinite(e.sets)?e.sets:0),0);
 by('interval-preview').textContent=Number.isInteger(total)&&total>0&&Number.isInteger(input.work)&&input.work>=5&&input.work<=300&&Number.isInteger(input.rest)&&input.rest>=0&&input.rest<=300?total+' intervalos · '+intervalClock((total*input.work+(total-1)*input.rest)*1000)+' de sequência':(total===0?'Nenhuma série elegível restante. Confira a seleção ou o checklist.':'Confira os tempos e as séries.');
 by('interval-start').disabled=!!pending||total===0;
 const warning=by('interval-warning');warning.hidden=!msg;if(warning.textContent!==msg)warning.textContent=msg;
}
// Cues are short, distinct functional tones scheduled in one gesture-unlocked
// WebAudio timeline. Never enqueue audio in a suspended AudioContext.
export function createIntervalCue(getAudio){
let intervalAudioNodes=[];
function cancelIntervalAudio(){for(const node of intervalAudioNodes){try{node.stop()}catch{}}intervalAudioNodes=[];try{navigator.vibrate?.(0);}catch{}}
function intervalSound(signal){
 const audioCtx=getAudio();
 if(document.hidden||!['work','rest','done'].includes(signal))return;
 cancelIntervalAudio();
 const pattern=signal==='rest'?[[440,.20,0]]:signal==='work'?[[900,.20,0]]:[[900,.12,0],[660,.12,.19],[900,.18,.38]];
 if(audioCtx?.state==='running'){
  try{const at=audioCtx.currentTime;for(const [hz,duration,offset] of pattern){
   const tone=audioCtx.createOscillator(),gain=audioCtx.createGain();tone.type='sine';tone.frequency.value=hz;gain.gain.value=.05;
   tone.connect(gain);gain.connect(audioCtx.destination);intervalAudioNodes.push(tone);
   tone.onended=()=>{intervalAudioNodes=intervalAudioNodes.filter(n=>n!==tone);try{tone.disconnect?.();gain.disconnect?.()}catch{}};
   tone.start(at+offset);tone.stop(at+offset+duration);
  }}catch{cancelIntervalAudio()}
 }
 try{navigator.vibrate?.(signal==='rest'?80:signal==='work'?[80,70,80]:[80,70,80,70,80]);}catch{}
}
return {intervalSound,cancelIntervalAudio};
}

export function intervalReviewSelection(){return Object.fromEntries([...document.querySelectorAll('#interval-review-rows [data-interval-review]')].map(e=>[e.dataset.intervalReview,Number(e.value)]));}
