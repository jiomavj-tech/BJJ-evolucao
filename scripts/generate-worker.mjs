/** Gerador determinístico da versão publicada.
 * Uso em teste: generateWorker(root,templatePath). CLI: node scripts/generate-worker.mjs <root> <output>
 */
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const defaultTemplate=fileURLToPath(new URL('../worker-template.js',import.meta.url));
// Manifesto da PWA: raiz alias de index.html; lista única e ordenada.
export const FILES=Object.freeze(["index.html","privacidade.html","flashcards.html","flashcards.mjs","flashcards-page.mjs","regras.html","rules-study.mjs","rules-page.mjs","demonstracao.html","demo-data.mjs","demo-page.mjs","timers.mjs","interval-trainer.mjs","interval-ui.mjs","diary-draft.mjs","workout-clock.mjs","physical-draft.mjs","styles.css","app.mjs","reports.mjs","core.mjs","home-training.mjs","evolution.mjs","gamification.mjs","visuals.mjs","techniques.mjs","study-paths.mjs","navigation-memory.mjs","bjj.mjs","count-coverage.mjs","positions.mjs","quick.mjs","drawings.mjs","media.mjs","backup-inspection.mjs","raw-recovery-copy.mjs","records-only-copy.mjs","photo-copy.mjs","storage-diagnostics.mjs","offline-packet.mjs","gameplan.mjs","injuries.mjs","schedule.mjs","plan-audit.mjs","history-search.mjs","ics-utils.mjs","calendar-timezone.mjs","charts.mjs","manifest.webmanifest","assets/icon-180.png","assets/icon-192.png","assets/icon-512.png"]);
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
export async function generateWorker(root,template=defaultTemplate){
 const sourceTemplate=await readFile(template,'utf8');
 if(sourceTemplate.split('__BUILD__').length!==2||sourceTemplate.split('__MANIFEST__').length!==2)throw Error('Template sem marcadores únicos');
 const manifest={};for(const f of FILES)manifest[f]=hash(await readFile(join(root,f)));
 const identity=hash(JSON.stringify(manifest)+'\n'+sourceTemplate);
 const app=await readFile(join(root,'app.mjs'),'utf8'),version=/APP_BUILD='(\d+\.\d+)\s/.exec(app)?.[1];
 if(!version)throw Error('APP_BUILD sem versão');
 const build='v'+version.replace('.','')+'-repair-'+identity.slice(0,24);
 const source=sourceTemplate.replace('__BUILD__',build).replace('__MANIFEST__',JSON.stringify(manifest,null,2));
 return {source,manifest,build,identity};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const [, , root,output]=process.argv;if(!root||!output)throw Error('Forneça raiz e destino de geração');
 const {source,build}=await generateWorker(root);await writeFile(output,source);console.log(build);
}
