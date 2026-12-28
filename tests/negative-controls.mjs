import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
function negative(name,path,mutate,args,expected){
 const original=readFileSync(path,'utf8'),changed=mutate(original);assert.notEqual(changed,original,'controle não modificado: '+name);
 try{
  writeFileSync(path,changed);
  const r=spawnSync(process.execPath,args,{encoding:'utf8',timeout:120000,maxBuffer:4*1024*1024});
  const output=(r.stdout||'')+(r.stderr||'');
  assert.ok(r.status!==0&&r.status!==null,'controle negativo passou ou expirou: '+name+' '+output.slice(-1000));
  assert.match(output,expected,'falha não relacionada: '+name);
  console.log('CONTROLE NEGATIVO detectado: '+name);
 }finally{writeFileSync(path,original);}
}
negative('pendência antiga ocultada','schedule.mjs',s=>s.replace('const from = maxDays == null ? plan.start : addDays(iso(now), -maxDays);','const from = addDays(iso(now), -(maxDays??14));'),['--test','tests/v10.test.mjs'],/not ok .*revisão completa permite confirmar/);
negative('IDs duplicados aceitos','core.mjs',s=>s.replace('if(new Set(ids).size!==ids.length)return false;',''),['--test','tests/import-validation.test.mjs'],/not ok .*import protege datas/);
negative('fila inclui técnicas jamais estudadas','techniques.mjs',s=>s.replace('(v.focus||v.status>0||v.practiced)&&','true&&'),['--test','tests/technique-review.test.mjs'],/not ok .*fila apenas técnicas conhecidas/);
negative('gravação stale de segunda aba','app.mjs',s=>s.replace('if(storageConflict||localStorage.getItem(STORAGE_KEY)!==lastRaw)','if(false)'),['tests/browser-tabs.mjs'],/AssertionError/);
negative('foto corrompida aceita antes de gravação','media.mjs',s=>s.replace("if(typeof createImageBitmap==='function'){const image=await createImageBitmap(blob);image.close?.();}",""),['tests/browser-recovery.mjs'],/AssertionError/);
