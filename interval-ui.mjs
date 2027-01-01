import {intervalCount,intervalSlot} from './interval-trainer.mjs';
const esc = value => String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const intervalClock=ms=>{const sec=Math.ceil(Math.max(0,ms)/1000);return String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');};
export function timerInputs(cfg){return {work:Number(cfg.work==='custom'?cfg.custom:cfg.work),rest:Number(cfg.rest),sets:Number(cfg.sets)};}
export function intervalCard(mode,cfg,t,{demo=false}={}){
 const physical=mode==='physical',opts=[15,20,30].map(v=>`<option value="${v}" ${cfg.work===String(v)?'selected':''}>${v} s</option>`).join('')+`<option value="custom" ${cfg.work==='custom'?'selected':''}>Outro tempo</option>`;
 return `<section class="card interval-card" id="interval-card" data-interval-mode="${mode}" aria-label="Cronômetro por tempo">
 <div class="row between"><h2 class="section-title">Séries por tempo</h2><span class="badge gray" id="interval-stage">PRONTO</span></div>
 <div id="interval-config" ${t&&t.status!=='ready'?'hidden':''}>
 <div class="interval-settings"><div class="field"><label for="interval-work">Trabalho por série</label><select id="interval-work">${opts}</select></div>
 <div class="field"><label for="interval-rest">Descanso (s)</label><input id="interval-rest" type="number" min="0" max="300" step="1" inputmode="numeric" value="${esc(cfg.rest)}"></div>
 <div class="field interval-custom" id="interval-custom-field" ${cfg.work==='custom'?'':'hidden'}><label for="interval-custom">Outro tempo (s)</label><input id="interval-custom" type="number" min="5" max="300" step="1" inputmode="numeric" value="${esc(cfg.custom)}"></div>
 <div class="field interval-sets"><label for="interval-sets">${physical?'Séries por exercício':'Quantidade de séries'}</label><select id="interval-sets">${physical?'<option value="plan">Restantes do plano</option>':''}${Array.from({length:physical?10:20},(_,i)=>`<option value="${i+1}" ${cfg.sets===String(i+1)?'selected':''}>${physical?'Até ':''}${i+1}</option>`).join('')}</select></div></div>
 <p class="small muted" id="interval-preview"></p></div>
 <div id="interval-display" ${t?'':'hidden'}><div class="timer-face interval-face" id="interval-face">00:30</div>
 <p class="timer-caption interval-caption" id="interval-exercise" role="status" aria-live="polite"></p><p class="small muted interval-progress" id="interval-progress"></p></div>
 <div class="timer-controls interval-buttons"><button class="btn" id="interval-start" data-action="intervalStart">Iniciar sequência</button><button class="btn secondary" id="interval-pause" data-action="intervalPause" hidden>Pausar</button><button class="btn" id="interval-resume" data-action="intervalResume" hidden>Retomar</button><button class="btn ghost" id="interval-stop" data-action="intervalStop" hidden>Encerrar timer</button><button class="btn secondary" id="interval-configure" data-action="intervalConfigure" hidden>Configurar nova sequência</button></div>
 ${physical?'<button class="btn interval-apply" id="interval-apply" data-action="intervalApply" hidden>Confirmar intervalos realizados</button>':''}
 <p class="note warn small" id="interval-warning" role="status" hidden></p>
 <p class="small muted interval-technique">Movimentos contínuos no seu ritmo, com técnica e controle. Não sacrifique a postura por velocidade; pause se sentir desconforto.</p>
 <details class="interval-help"><summary>Como funciona</summary><p class="small muted">Trabalho → tom grave para descanso → tom agudo para próxima série/exercício. Três tons encerram a sequência; sem descanso após a última série. Os intervalos são tempo cronometrado, não repetições ou execução confirmada. ${physical?(demo?'Neste exemplo, ao final simule a confirmação de uma vez. No treino real, confirme somente as séries executadas ou ajuste o checklist manual.':'Ao final confirme de uma vez somente se realmente executou as séries, ou ajuste o checklist manual.'):'Neste timer livre não se registram treinos; use Meu plano para registrar.'} Ao ocultar a página ou perder o relógio observado, o timer pausa. Recarregar/fechar reinicia o timer; som e vibração dependem do navegador e do volume. Mantenha a tela ativa.</p></details>
 </section>`;
}
export function syncIntervalCard(mode,cfg,t,{plan,pending=false,applied=false,warning:msg=''}){
 const root=document.getElementById('interval-card');if(root?.dataset.intervalMode!==mode)return;
 const running=t?.status==='running',paused=t?.status==='paused',active=running||paused;
 const by=id=>document.getElementById(id);
 const ended=t&&['done','stopped'].includes(t.status);by('interval-config').hidden=active||!!ended;by('interval-custom-field').hidden=cfg.work!=='custom';by('interval-display').hidden=!t;
 by('interval-start').hidden=active||!!ended;by('interval-start').disabled=!!pending;by('interval-configure').hidden=!ended;
 by('interval-pause').hidden=!running;by('interval-resume').hidden=!paused;by('interval-resume').disabled=!!pending;by('interval-stop').hidden=!active;
 const apply=by('interval-apply');if(apply)apply.hidden=!t||active||!intervalCount(t)||applied;
 const phase=by('interval-stage'),label=running?(t.phase==='work'?'TRABALHO':'DESCANSO'):paused?'PAUSADO':t?.status==='done'?'CONCLUÍDO':t?.status==='stopped'?'ENCERRADO':'PRONTO';
 if(phase.textContent!==label)phase.textContent=label;
 if(t){
  const face=by('interval-face');face.textContent=intervalClock(t.remainingMs);face.classList.toggle('rest',t.phase==='rest');
  const slot=intervalSlot(t),caption=t.status==='done'?'Sequência de tempo concluída.':t.status==='stopped'?'Timer encerrado.':(t.phase==='rest'?'Próxima: ':'')+slot.name+' · Série '+slot.series+' de '+slot.sets;
  if(by('interval-exercise').textContent!==caption)by('interval-exercise').textContent=caption;
  by('interval-progress').textContent=intervalCount(t)+' de '+t.slots.length+' intervalos de trabalho cronometrados';
 }
 const input=timerInputs(cfg),total=plan.reduce((n,e)=>n+(Number.isFinite(e.sets)?e.sets:0),0);
 by('interval-preview').textContent=Number.isInteger(total)&&total>0&&Number.isInteger(input.work)&&input.work>=5&&input.work<=300&&Number.isInteger(input.rest)&&input.rest>=0&&input.rest<=300?total+' intervalos · '+intervalClock((total*input.work+(total-1)*input.rest)*1000)+' de sequência':'Confira os tempos e as séries.';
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
