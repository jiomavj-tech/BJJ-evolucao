/** Memória de retorno, somente nesta sessão de DOM. Não usa storage ou histórico do navegador. */
const keyOf=e=>JSON.stringify(Object.keys(e.dataset||{}).sort().map(k=>[k,e.dataset[k]]));
function openListDetails(root){
 return [...root.querySelectorAll('details[open]')].flatMap(e=>e.id&&['tech-study','tech-glossary','tech-paths','tech-extra-filters','progress-more'].includes(e.id)?[{id:e.id}]:
 e.dataset.glossaryCategory?[{field:'glossaryCategory',value:e.dataset.glossaryCategory}]:
 e.dataset.studyPathId?[{field:'studyPathId',value:e.dataset.studyPathId}]:
 e.dataset.photoItemKey?[{field:'photoItemKey',value:e.dataset.photoItemKey}]:[]);
}
export function rememberDetailOrigin(root,button,location){
 const nearest=button.parentElement?.closest('[id]'),scope=nearest&&root.contains(nearest)?nearest:root;
 const key=keyOf(button),matches=[...scope.querySelectorAll('[data-action]')].filter(e=>keyOf(e)===key);
 return {...location,scroll:Number.isFinite(location.scroll)?Math.max(0,location.scroll):0,scopeId:scope.id||root.id,key,index:matches.indexOf(button),details:openListDetails(root)};
}
export function restoreDetailOpener(root,origin){
 if(!origin)return null;
 for(const e of root.querySelectorAll('details'))if(origin.details?.some(d=>d.id?e.id===d.id:e.dataset[d.field]===d.value))e.open=true;
 const scope=origin.scopeId===root.id?root:[...root.querySelectorAll('[id]')].find(e=>e.id===origin.scopeId);
 if(!scope)return null;
 const matches=[...scope.querySelectorAll('[data-action]')].filter(e=>keyOf(e)===origin.key);
 const target=origin.index>=0?matches[origin.index]:null;
 return target&&target.getClientRects().length&&!target.disabled?target:null;
}
