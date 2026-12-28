/** Cópia parcial explícita de registros; nunca abre o banco de fotos. */
import {validateImport} from './core.mjs';
import {MAX_BACKUP_FILE} from './backup-inspection.mjs';
export function recordsOnlyCopy(state,maxBytes=MAX_BACKUP_FILE){
 if(!state||typeof state!=='object'||Array.isArray(state))throw Error('Registros indisponíveis.');
 // Não inclua media:{}: ausência preserva fotos locais na restauração existente.
 const {media,...records}=state;
 let json,snapshot;
 try{json=JSON.stringify({...records,workout:null});snapshot=JSON.parse(json);}catch{throw Error('Não foi possível preparar os registros.');}
 if(!validateImport(snapshot))throw Error('Registros incompatíveis com restauração.');
 const bytes=new Blob([json]).size;
 if(bytes>maxBytes)throw Error('A cópia de registros excede o limite de restauração de 80 MB.');
 return {json,bytes,trainingCount:snapshot.history.length};
}
