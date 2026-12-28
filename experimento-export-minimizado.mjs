/** Cópia selecionada, não backup. Somente campos explicitamente escolhidos, nenhuma mutação. */
export const FIELDS=Object.freeze({type:{label:'Modalidade'},duration:{label:'Duração (min)'},rounds:{label:'Rolas registradas'},rpe:{label:'Esforço registrado (1–10)'},date:{label:'Data exata',risk:true},title:{label:'Título livre',risk:true},note:{label:'Anotações livres',risk:true},partners:{label:'Nomes dos parceiros',risk:true}});
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const csv=v=>'"'+String(v??'').replace(/^[\s]*[=+@-]/,"'$&").replace(/"/g,'""')+'"';
export function selectedExport(history,keys){
 if(!Array.isArray(keys)||!keys.length||new Set(keys).size!==keys.length||keys.some(k=>!Object.hasOwn(FIELDS,k)))throw Error('Escolha campos válidos.');
 const selected=Object.keys(FIELDS).filter(k=>keys.includes(k));
 const rows=history.map(s=>selected.map(k=>{
  if(k==='partners')return (s.partners||[]).map(p=>String(p.name??'')).join('; ');
  return s[k]===undefined||s[k]===null?'':String(s[k]);
 }));
 return {columns:selected.map(k=>FIELDS[k].label),fields:selected,rows,risky:selected.filter(k=>FIELDS[k].risk)};
}
export function selectedCsv(preview){return [preview.columns,...preview.rows].map(row=>row.map(csv).join(';')).join('\r\n');}
export function selectedHtml(preview){return '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Cópia selecionada BJJ</title><style>body{font:16px system-ui;padding:12px}table{border-collapse:collapse}th,td{border:1px solid #abc;padding:8px;text-align:left;white-space:pre-wrap}main{overflow:auto}</style><main><h1>Cópia selecionada de registros</h1><p>Não é backup restaurável. Somente campos escolhidos.</p><table><thead><tr>'+preview.columns.map(c=>'<th scope="col">'+esc(c)+'</th>').join('')+'</tr></thead><tbody>'+preview.rows.map(r=>'<tr>'+r.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></main></html>';}
