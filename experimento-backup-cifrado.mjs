/** Demonstração local, formato experimental binário. Não importa histórico nem escreve armazenamento. */
import {validateImport} from './core.mjs';
import {validMedia} from './media.mjs';
export const MAX_PLAIN=8_000_000,HEADER_SIZE=48,MAX_FILE=HEADER_SIZE+MAX_PLAIN+16,ITERATIONS=600000;
const MAGIC=new TextEncoder().encode('BJJCIFR1'),enc=new TextEncoder(),dec=new TextDecoder('utf-8',{fatal:true});
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
const digest=async b=>hex(await crypto.subtle.digest('SHA-256',b));
function passwordCheck(password){if(typeof password!=='string'||password.length<12||password.length>128||!password.trim())throw Error('Use uma frase de acesso de 12 a 128 caracteres.');}
async function key(password,salt){
 passwordCheck(password);
 const base=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:ITERATIONS},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
function makeHeader(salt,iv,cipherLength){
 const h=new Uint8Array(HEADER_SIZE);h.set(MAGIC);h[8]=1;h[9]=1;h[10]=1;h[11]=0;
 const d=new DataView(h.buffer);d.setUint32(12,ITERATIONS);h.set(salt,16);h.set(iv,32);d.setUint32(44,cipherLength);return h;
}
/** Header validation before body/KDF. Version, cipher, salt/IV size and work factor fixed. */
export async function inspectEnvelope(file){
 if(!file||!Number.isInteger(file.size)||file.size<HEADER_SIZE+16||file.size>MAX_FILE||typeof file.slice!=='function')throw Error('Arquivo fora do limite do laboratório.');
 const h=new Uint8Array(await file.slice(0,HEADER_SIZE).arrayBuffer());
 if(h.length!==HEADER_SIZE||MAGIC.some((x,i)=>h[i]!==x)||h[8]!==1||h[9]!==1||h[10]!==1||h[11]!==0)throw Error('Formato ou versão não suportado.');
 const d=new DataView(h.buffer),length=d.getUint32(44);
 if(d.getUint32(12)!==ITERATIONS||length<16||length>MAX_PLAIN+16||HEADER_SIZE+length!==file.size)throw Error('Parâmetros ou tamanho inválidos.');
 return {header:h,salt:h.slice(16,32),iv:h.slice(32,44),length};
}
/** Validate existing schema + actual image decoder BEFORE presenting a preview. Never restores. */
export async function validatePlain(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.length<2||bytes.length>MAX_PLAIN)throw Error('JSON fora do limite.');
 let data;try{data=JSON.parse(dec.decode(bytes));}catch{throw Error('JSON inválido.');}
 if(!validateImport(data)||!validMedia(data.media)||data.media===undefined||data.workout!=null)throw Error('Backup incompatível ou incompleto no laboratório.');
 const manifest={};let frames=0;
 for(const [k,arr] of Object.entries(data.media)){
  manifest[k]=[];
  for(const u of arr){
   if(u===null){manifest[k].push(null);continue;}
   const response=await fetch(u);if(!response.ok)throw Error('Foto inválida.');
   const blob=await response.blob();if(typeof createImageBitmap!=='function')throw Error('Decodificação de foto indisponível.');
   let bitmap;try{bitmap=await createImageBitmap(blob);if(!bitmap.width||!bitmap.height)throw Error();}catch{throw Error('Foto inválida.');}finally{bitmap?.close();}
   manifest[k].push(await digest(await blob.arrayBuffer()));frames++;
  }
 }
 const {media,...metadata}=data;
 return {data,summary:{history:data.history.length,frames,sha256:await digest(bytes),metadataSha256:await digest(enc.encode(JSON.stringify(metadata))),mediaManifest:manifest}};
}
export async function encryptBackup(data,password,confirmation){
 passwordCheck(password);if(password!==confirmation)throw Error('As frases de acesso não correspondem.');
 const bytes=enc.encode(JSON.stringify(data));const checked=await validatePlain(bytes);
 const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),header=makeHeader(salt,iv,bytes.length+16);
 const k=await key(password,salt);
 const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:header,tagLength:128},k,bytes);
 return {file:new Blob([header,cipher],{type:'application/octet-stream'}),summary:checked.summary};
}
export async function decryptBackup(file,password){
 passwordCheck(password);const {header,salt,iv,length}=await inspectEnvelope(file);
 // After all header bounds pass, derive fixed-cost key and read exactly the validated body.
 const k=await key(password,salt),cipher=await file.slice(HEADER_SIZE,HEADER_SIZE+length).arrayBuffer();
 if(cipher.byteLength!==length)throw Error('Arquivo incompleto.');
 let bytes;try{bytes=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:header,tagLength:128},k,cipher));}catch{throw Error('Senha incorreta ou arquivo alterado.');}
 const checked=await validatePlain(bytes);return {summary:checked.summary}; // plaintext not returned to UI, no restore.
}
