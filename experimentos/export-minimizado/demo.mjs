import {FIELDS,selectedExport,selectedCsv,selectedHtml} from '../../experimento-export-minimizado.mjs';
const get=id=>document.getElementById(id),fixture=[{id:'ficticio',date:'2026-12-27',type:'bjj',duration:45,rounds:2,rpe:5,title:'+Título fictício <img onerror="teste">',note:'\t=1+1; telefone fictício 0000-0000\n<em>texto</em>',partners:[{name:'Parceiro Fictício; A'}]},{id:'ficticio2',date:'2026-12-28',type:'fisico',duration:30,note:'Anotação fictícia'}];
let preview=null;
function status(s){get('status').textContent=s;}
function invalidate(){preview=null;get('preview-panel').hidden=true;get('confirm').checked=false;get('csv').disabled=get('html').disabled=true;status('Seleção mudou. Gere outra prévia.');}
for(const [k,f] of Object.entries(FIELDS)){const label=document.createElement('label'),input=document.createElement('input');label.className='check';input.type='checkbox';input.name='field';input.value=k;input.addEventListener('change',invalidate);label.append(input,document.createTextNode(f.label+(f.risk?' (pode revelar dados pessoais)':'')));get('fields').append(label);}
function appendRow(container,values,tag){const tr=document.createElement('tr');for(const v of values){const cell=document.createElement(tag);cell.textContent=v;if(tag==='th')cell.scope='col';tr.append(cell);}container.append(tr);}
get('preview').onclick=()=>{try{
 preview=selectedExport(fixture,[...document.querySelectorAll('input[name=field]:checked')].map(e=>e.value));
 get('head').replaceChildren();get('rows').replaceChildren();appendRow(get('head'),preview.columns,'th');for(const row of preview.rows)appendRow(get('rows'),row,'td');
 get('warning').textContent=preview.risky.length?'Atenção: campos de data/texto livre/nome escolhidos podem revelar informações pessoais. Confira antes de compartilhar.':'Campos livres, nomes e datas exatas não incluídos. Métricas ainda podem ser pessoais.';
 get('preview-panel').hidden=false;get('confirm').checked=false;get('csv').disabled=get('html').disabled=true;get('preview-title').focus();status('Prévia pronta, confirme antes de baixar.');
 }catch(e){invalidate();status(e.message);}};
get('confirm').onchange=()=>{get('csv').disabled=get('html').disabled=!preview||!get('confirm').checked;};
function download(kind){if(!preview||!get('confirm').checked)return;const data=kind==='csv'?selectedCsv(preview):selectedHtml(preview),blob=new Blob([data],{type:kind==='csv'?'text/csv;charset=utf-8':'text/html;charset=utf-8'}),u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download='bjj-copia-selecionada-ficticia.'+kind;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);status('Cópia fictícia baixada. Não é backup; nenhum envio realizado.');}
get('csv').onclick=()=>download('csv');get('html').onclick=()=>download('html');
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
