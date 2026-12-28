/** Cópia individual da foto própria exibida. Nunca obtém uma URL de rede. */
import {validKey} from './media.mjs';
const EXT=Object.freeze({'image/jpeg':'jpg','image/png':'png','image/webp':'webp'});
export function ownPhotoFilename(key,index,mime){
 if(!validKey(key)||![0,1].includes(index)||!Object.hasOwn(EXT,mime))throw Error('Foto ou nome inválido');
 return 'bjj-foto-'+key.replace(':','-')+'-'+(index+1)+'.'+EXT[mime];
}
export async function readDisplayedPhoto(url,{fetcher=(u)=>fetch(u),decode=typeof globalThis.createImageBitmap==='function'?b=>globalThis.createImageBitmap(b):null}={}){
 if(typeof url!=='string'||!url.startsWith('blob:'))throw Error('Somente foto própria exibida');
 const response=await fetcher(url);
 if(!response?.ok)throw Error('URL da foto indisponível');
 const blob=await response.blob();
 if(!(blob instanceof Blob)||!Number.isSafeInteger(blob.size)||blob.size<=0||!Object.hasOwn(EXT,blob.type))throw Error('Blob de foto inválido');
 if(decode){const image=await decode(blob);image?.close?.();}
 return blob;
}

/** Captura a URL escolhida e confirma que continua associada após a leitura. */
export async function copySelectedPhoto(key,index,getURL,read=readDisplayedPhoto){
 if(!validKey(key)||![0,1].includes(index)||typeof getURL!=='function')throw Error('Foto inválida');
 const url=getURL();
 if(typeof url!=='string'||!url.startsWith('blob:'))throw Error('Foto não disponível');
 const blob=await read(url);
 if(!(blob instanceof Blob)||blob.size<=0||!Object.hasOwn(EXT,blob.type))throw Error('Blob de foto inválido');
 if(getURL()!==url)throw Error('Foto mudou durante a leitura');
 return {blob,name:ownPhotoFilename(key,index,blob.type)};
}
