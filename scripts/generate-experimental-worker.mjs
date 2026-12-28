/** Gerador local experimental. Não altera sw.js nem app.mjs.
 * Uso em teste: generateWorker(root,templatePath). CLI: node scripts/generate-experimental-worker.mjs <root> <output>
 */
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const defaultTemplate=fileURLToPath(new URL('../experimento-sw-reparavel.js',import.meta.url));
// Manifesto da revisão v1.2: raiz alias de index.html; lista única e ordenada.
export const FILES=Object.freeze(["index.html","styles.css","app.mjs","reports.mjs","core.mjs","evolution.mjs","gamification.mjs","visuals.mjs","techniques.mjs","bjj.mjs","positions.mjs","quick.mjs","drawings.mjs","media.mjs","gameplan.mjs","injuries.mjs","schedule.mjs","ics-utils.mjs","charts.mjs","manifest.webmanifest","assets/icon-192.png","assets/icon-512.png"]);
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
export async function generateWorker(root,template=defaultTemplate){
 const sourceTemplate=await readFile(template,'utf8');
 if(sourceTemplate.split('__BUILD__').length!==2||sourceTemplate.split('__MANIFEST__').length!==2)throw Error('Template sem marcadores únicos');
 const manifest={};for(const f of FILES)manifest[f]=hash(await readFile(join(root,f)));
 const identity=hash(JSON.stringify(manifest)+'\n'+sourceTemplate);
 const build='v12-repair-'+identity.slice(0,24);
 const source=sourceTemplate.replace('__BUILD__',build).replace('__MANIFEST__',JSON.stringify(manifest,null,2));
 return {source,manifest,build,identity};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const [, , root,output]=process.argv;if(!root||!output)throw Error('Forneça raiz e destino experimental');
 const {source,build}=await generateWorker(root);await writeFile(output,source);console.log(build);
}
