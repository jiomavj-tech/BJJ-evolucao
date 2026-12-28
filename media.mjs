/** Fotos do próprio usuário (exercícios, posições e técnicas), guardadas só no celular (IndexedDB).
 * Chaves: "ex:<id>", "pos:<posição>", "tec:<id>". Cada chave tem 1 ou 2 quadros (início/fim). */

const DB = 'bjj-evolucao-midia', STORE = 'fotos', MAX_SIDE = 900;
const JOURNAL_KEY='__bjj_restore_pending__';
const MAX_DATA_URL=4_000_000,MAX_BACKUP_MEDIA=80_000_000;
const restoreFlag=()=>{try{return typeof localStorage!=='undefined'&&!!localStorage.getItem('bjj_evolucao_restauracao_pendente');}catch{return false;}};
const KEY_RE = /^(ex|pos|tec):[a-z0-9_-]{1,40}$/;
export const validKey = k => typeof k === 'string' && KEY_RE.test(k);

let dbp = null;
function db() {
  if (!dbp) {
    const opening = new Promise((res, rej) => {
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(STORE);
      r.onsuccess = () => {const d=r.result; d.onversionchange=()=>{d.close();if(dbp===opening)dbp=null;};res(d);};
      r.onerror = () => rej(r.error);
    });
    dbp=opening;
    opening.catch(()=>{if(dbp===opening)dbp=null;});
  }
  return dbp;
}
async function readRecords() {
  const d = await db();
  return new Promise((resolve,reject)=>{
    const t=d.transaction(STORE,'readonly'),st=t.objectStore(STORE);
    const values=st.getAll(),keys=st.getAllKeys();
    t.oncomplete=()=>resolve(keys.result.map((k,i)=>[k,values.result[i]]));
    t.onerror=t.onabort=()=>reject(t.error||new Error('Falha na leitura das fotos'));
  });
}
/** Metadados agregados dos blobs. Não abre imagens, não lista chaves nem converte em backup. */
export function measureMediaFootprint(records){
 if(!Array.isArray(records))return {status:'unknown'};
 if(records.some(r=>Array.isArray(r)&&r[0]===JOURNAL_KEY))return {status:'pending'};
 let photos=0,bytes=0,base64Bytes=0;
 for(const entry of records){
  if(!Array.isArray(entry)||entry.length!==2)return {status:'invalid'};
  const [key,value]=entry;
  if(!validKey(key)||!Array.isArray(value?.frames)||value.frames.length<1||value.frames.length>2||!value.frames.some(Boolean))return {status:'invalid'};
  for(const blob of value.frames){
   if(blob===null||blob===undefined)continue;
   if(!(blob instanceof Blob)||!Number.isSafeInteger(blob.size)||blob.size<=0||!/^image\/(jpeg|png|webp)$/.test(blob.type))return {status:'invalid'};
   photos++;bytes+=blob.size;base64Bytes+=Math.ceil(blob.size/3)*4+('data:'+blob.type+';base64,').length;
   if(!Number.isSafeInteger(bytes)||!Number.isSafeInteger(base64Bytes))return {status:'invalid'};
  }
 }
 return {status:'ok',photos,bytes,base64Bytes};
}
export async function inspectLocalMediaFootprint(){
 if(restoreFlag())return {status:'pending'};
 try{return measureMediaFootprint(await readRecords());}catch{return {status:'unknown'};}
}
// Read-modify-write na mesma transação, evitando concorrência entre quadros.
async function changeFrames(key, change) {
  const d=await db();
  return new Promise((resolve,reject)=>{
    const t=d.transaction(STORE,'readwrite'),st=t.objectStore(STORE);
    t.oncomplete=resolve;
    t.onerror=t.onabort=()=>reject(t.error||new Error('Operação cancelada'));
    const guard=st.get(JOURNAL_KEY);
    guard.onsuccess=()=>{if(guard.result||restoreFlag()){try{t.abort();}catch{}reject(Error('Restauração pendente'));return;}
    const req=st.get(key);
    req.onsuccess=()=>{
      try{
        if(restoreFlag())throw Error('Restauração pendente');const next=change(req.result);
        if(next===null)st.delete(key);
        else if(next!==undefined)st.put(next,key);
      } catch(err){try{t.abort();}catch{}reject(err);}
    };};
  });
}

/** Reduz a foto para no máximo 900 px e converte para JPEG (economiza espaço). */
export async function shrink(file) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close?.();
  return new Promise((res, rej) => c.toBlob(b => b ? res(b) : rej(new Error('Falha ao converter a foto')), 'image/jpeg', 0.8));
}

/** Carrega tudo como URLs de objeto: { chave: { urls:[...], updated } }. */
export async function loadAllMedia() {
  const out = {};
  for(const [k,v] of await readRecords()) {
    if (validKey(k) && v && Array.isArray(v.frames)) out[k] = { urls: v.frames.map(b => b ? URL.createObjectURL(b) : null), updated: v.updated };
  }
  return out;
}

export async function saveFrame(key, index, file, today) {
  if (!validKey(key) || ![0, 1].includes(index)) throw new Error('Chave inválida');
  if(restoreFlag())throw Error('Restauração pendente');
  const blob = await shrink(file);
  await changeFrames(key,cur=>{const frames=[...(cur?.frames||[])];frames[index]=blob;return {frames,updated:today};});
  try { await navigator.storage?.persist?.(); } catch {}
  return blob;
}

export async function removeFrame(key, index) {
  if (!validKey(key) || ![0,1].includes(index)) throw new Error('Chave inválida');
  await changeFrames(key,cur=>{if(!cur)return undefined;const frames=[...cur.frames];frames[index]=null;return frames.every(f=>!f)?null:{...cur,frames};});
}

const toDataUrl = b => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(b); });
async function verifyPhotoBlob(blob){if(!(blob instanceof Blob)||!blob.size||!/^image\/(jpeg|png|webp)$/.test(blob.type)||Math.ceil(blob.size/3)*4+('data:'+blob.type+';base64,').length>MAX_DATA_URL)throw Error('Foto inválida');if(typeof createImageBitmap==='function'){const image=await createImageBitmap(blob);image.close?.();}return blob;}
async function fromDataUrl(u) { const response=await fetch(u);if(!response.ok)throw Error('Foto inválida');return verifyPhotoBlob(await response.blob()); }

/** Para o backup: { chave: [dataURL|null, dataURL|null] }. */
export async function exportMedia() {
  const out = {};let total=0;
  const records = await readRecords();
  for (const [key, value] of records) {
    if (!validKey(key) || !Array.isArray(value?.frames)||value.frames.length<1||value.frames.length>2||!value.frames.some(Boolean)) throw new Error('Registro de foto inválido');
    for(const b of value.frames)if(b!==null&&b!==undefined){if(!(b instanceof Blob))throw Error('Foto inválida');total+=Math.ceil(b.size/3)*4+('data:'+b.type+';base64,').length;if(total>MAX_BACKUP_MEDIA)throw Error('Fotos acima do limite de backup');await verifyPhotoBlob(b);}
    out[key] = await Promise.all(Array.from(value.frames,b=>b?toDataUrl(b):null));
  }
  if (!validMedia(out)) throw new Error('Backup de fotos inválido');
  return out;
}

/** Validação do campo "media" de um backup (sem tocar no banco). */
export function validMedia(m) {
  if (m === undefined) return true;
  if (!m || typeof m !== 'object' || Array.isArray(m)) return false;
  const entries = Object.entries(m);
  if (entries.length > 300) return false;
  let total=0;
  return entries.every(([k, v]) => validKey(k) && Array.isArray(v) && v.length >= 1 && v.length <= 2 &&
    v.some(Boolean) && v.every(u=>{if(u===null)return true;if(typeof u!=='string'||u.length>MAX_DATA_URL)return false;total+=u.length;if(total>MAX_BACKUP_MEDIA)return false;const match=/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(u);if(!match)return false;const data=match[2];return data.length%4!==1&&(!data.endsWith('=')||data.length%4===0);}));
}

async function prepareMedia(m,today) {
  if (!validMedia(m) || m === undefined) throw new Error('Fotos inválidas');
  // Converta todos os arquivos antes de tocar o banco. Uma única transação
  // substitui as fotos; qualquer falha aborta e preserva os registros anteriores.
  const prepared = [];
  for (const [key, urls] of Object.entries(m)) {
    const frames = await Promise.all(urls.map(u => u ? fromDataUrl(u) : null));
    prepared.push([key, { frames, updated: today }]);
  }
  return prepared;
}
export async function importMedia(m,today) {
  const prepared=await prepareMedia(m,today);
  const d = await db();
  await new Promise((resolve, reject) => {
    const t = d.transaction(STORE, 'readwrite'), st = t.objectStore(STORE);
    t.oncomplete = resolve;
    t.onerror = t.onabort = () => reject(t.error || new Error('Importação cancelada'));
    try {
      st.clear();
      for (const [key, value] of prepared) st.put(value, key);
    } catch (err) {
      try { t.abort(); } catch {}
      reject(err);
    }
  });
  return prepared.length;
}

/** Diário temporário no mesmo IndexedDB; fotos antigas permanecem até commit. */
export async function stageRestore(id,m,today,previousRaw,targetRaw){
  const prepared=await prepareMedia(m,today), d=await db();
  await new Promise((resolve,reject)=>{
    const t=d.transaction(STORE,'readwrite'),st=t.objectStore(STORE);
    t.oncomplete=resolve;t.onerror=t.onabort=()=>reject(t.error||new Error('Restauração não preparada'));
    const q=st.get(JOURNAL_KEY);
    q.onsuccess=()=>{try{if(q.result)throw Error('Já existe restauração pendente');st.put({id,previousRaw,targetRaw,prepared},JOURNAL_KEY);}catch(e){try{t.abort();}catch{}reject(e);}};
  });
}
export async function stagedRestore(id){
  const d=await db();
  return new Promise((resolve,reject)=>{
    const t=d.transaction(STORE,'readonly'),q=t.objectStore(STORE).get(JOURNAL_KEY);
    t.oncomplete=()=>{if(q.result&&q.result.id!==id)reject(Error('Restauração pendente diferente'));else resolve(q.result||null);};
    t.onerror=t.onabort=()=>reject(t.error||Error('Falha ao consultar restauração'));
  });
}
export async function settleRestore(id,apply){
  const d=await db();
  return new Promise((resolve,reject)=>{
    const t=d.transaction(STORE,'readwrite'),st=t.objectStore(STORE);let n=0;
    t.oncomplete=()=>resolve(n);t.onerror=t.onabort=()=>reject(t.error||Error('Falha ao concluir restauração'));
    const q=st.get(JOURNAL_KEY);
    q.onsuccess=()=>{try{const j=q.result;if(!j||j.id!==id)throw Error('Restauração não encontrada');if(apply){st.clear();for(const [k,v] of j.prepared)st.put(v,k);n=j.prepared.length;}else st.delete(JOURNAL_KEY);}catch(e){try{t.abort();}catch{}reject(e);}};
  });
}

/** Verificação de leitura idêntica à preparação de restauração, sem abrir IDB.
 * Uma imagem por vez, não materializa todos os Blobs simultaneamente. */
export async function verifyBackupMedia(media){
 if(!validMedia(media))throw Error('Fotos inválidas');
 if(media===undefined)return {count:null,decoded:null};
 let count=0;
 const decodeAvailable=typeof createImageBitmap==='function';
 for(const frames of Object.values(media))for(const url of frames)if(url){await fromDataUrl(url);count++;}
 return {count,decoded:count?decodeAvailable:null};
}
