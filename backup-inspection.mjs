/** Leitura local de arquivo selecionado. Não acessa armazenamento do app. */
import {validateImport} from './core.mjs';
import {validMedia,verifyBackupMedia} from './media.mjs';
export const MAX_BACKUP_FILE=80_000_000;
export async function readBackupFile(file){
 if(!file||!Number.isSafeInteger(file.size)||file.size<0||typeof file.text!=='function')throw Error('Arquivo de backup indisponível.');
 if(file.size>MAX_BACKUP_FILE)throw Error('Backup muito grande (máximo 80 MB).');
 let raw;try{raw=await file.text();}catch{throw Error('Não foi possível ler o arquivo.');}
 let data;try{data=JSON.parse(raw);}catch{throw Error('Arquivo JSON inválido.');}
 let valid=false;try{valid=validateImport(data);}catch{}if(!valid)throw Error('Backup incompatível ou inválido.');
 let mediaValid=false;try{mediaValid=validMedia(data.media);}catch{}if(!mediaValid)throw Error('As fotos deste backup estão corrompidas.');
 return data;
}
/** Só contagens; o conteúdo fica na memória até concluir a inspeção. */
export async function inspectBackupFile(file){
 const data=await readBackupFile(file);
 let photo;try{photo=await verifyBackupMedia(data.media);}catch{throw Error('Uma ou mais imagens não passaram na validação.');}
 return {bytes:file.size,trainingCount:data.history.length,photoCount:photo.count,photoDecode:photo.decoded};
}
