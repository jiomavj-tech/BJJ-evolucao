import {encryptBackup,decryptBackup} from '../../experimento-backup-cifrado.mjs';
const get=id=>document.getElementById(id),status=s=>get('status').textContent=s;
let busy=false,cancelled=false;
async function fixture(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=40;const ctx=canvas.getContext('2d');
 ctx.fillStyle='#226688';ctx.fillRect(0,0,40,40);const a=canvas.toDataURL('image/png');ctx.fillStyle='#aa4422';ctx.fillRect(0,0,40,40);const b=canvas.toDataURL('image/png');
 return {schema:1,profile:{name:'Pessoa fictícia',belt:'azul',style:'guarda',goal:'forca',level:'iniciante',equipment:'corpo',days:2,readiness:3,caution:false},history:[{id:'fixture-bjj',type:'bjj',date:'2026-11-17',duration:45,rounds:2,rpe:5,note:'Ficha fictícia'}],workout:null,media:{'ex:flexao':[null,a],'pos:montada':[b]}};
}
function summary(s){get('summary').hidden=false;get('summary').textContent=JSON.stringify(s,null,2);}
function lock(){if(busy)return false;busy=true;cancelled=false;get('cancel').hidden=false;get('cancel').disabled=false;get('export').disabled=get('import').disabled=true;get('summary').hidden=true;get('summary').textContent='';return true;}
function unlock(){busy=false;get('cancel').hidden=true;get('export').disabled=get('import').disabled=false;if(cancelled)status('Operação cancelada. Nenhum arquivo ou resumo gerado.');}
get('cancel').onclick=()=>{if(!busy)return;cancelled=true;get('cancel').disabled=true;get('pass').value=get('confirm').value=get('unlock').value='';get('file').value='';get('summary').hidden=true;get('summary').textContent='';status('Cancelamento solicitado. Aguarde a operação local encerrar; nada será entregue.');};
get('export').onclick=async()=>{if(!lock())return;try{
 const pass=get('pass').value,confirm=get('confirm').value;get('pass').value=get('confirm').value='';
 const {file,summary:s}=await encryptBackup(await fixture(),pass,confirm);if(cancelled)return;
 const u=URL.createObjectURL(file),a=document.createElement('a');a.href=u;a.download='backup-bjj-ficticio.bjjc';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);
 summary(s);status('Arquivo cifrado fictício gerado. Guarde a frase separadamente.');
 }catch(e){if(!cancelled)status(e.message);}finally{get('pass').value=get('confirm').value='';unlock();}};
get('import').onclick=async()=>{if(!lock())return;try{
 const pass=get('unlock').value;get('unlock').value='';const file=get('file').files[0];if(!file)throw Error('Escolha um arquivo.');
 const {summary:s}=await decryptBackup(file,pass);if(cancelled)return;summary(s);status('Arquivo autenticado e validado. Nenhum dado restaurado.');
 }catch(e){if(!cancelled)status(e.message);}finally{get('unlock').value='';get('file').value='';unlock();}};
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
