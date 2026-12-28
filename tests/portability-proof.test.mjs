// Prova em memória, somente fixture fictícia; não integra PWA, não cria arquivo/conta/rede.
import test from 'node:test';import assert from 'node:assert/strict';
import {webcrypto,createHash} from 'node:crypto';
const {subtle}=webcrypto,enc=new TextEncoder(),dec=new TextDecoder('utf-8',{fatal:true});
const fixture={schema:1,profile:{name:'Nome fictício'},history:[{id:'synthetic',note:'Anotação privada fictícia',date:'2026-12-28',type:'bjj'}],media:{'ex:synthetic':[null,'data:image/png;base64,AAAA']}};
const backup=enc.encode(JSON.stringify(fixture)),pw='frase sintética para o teste apenas';
const bytesHash=b=>createHash('sha256').update(b).digest('hex');
async function key(password,salt){
 const base=await subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveKey']);
 return subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
const header=enc.encode('BJJ-PORTABILITY-PROOF|1|PBKDF2-SHA256-600000|AES-GCM-256');
async function encrypt(password,data){
 const salt=webcrypto.getRandomValues(new Uint8Array(16)),iv=webcrypto.getRandomValues(new Uint8Array(12));
 const k=await key(password,salt);const cipher=new Uint8Array(await subtle.encrypt({name:'AES-GCM',iv,additionalData:header,tagLength:128},k,data));
 return {salt,iv,cipher};
}
async function decrypt(password,envelope,aad=header){
 const k=await key(password,envelope.salt);
 return new Uint8Array(await subtle.decrypt({name:'AES-GCM',iv:envelope.iv,additionalData:aad,tagLength:128},k,envelope.cipher));
}
test('JSON atual é legível; SHA-256 detecta alteração acidental, não autentica nem cifra',()=>{
 assert.match(dec.decode(backup),/Anotação privada fictícia/);
 const same=Uint8Array.from(backup),changed=Uint8Array.from(backup);changed[20]^=1;
 assert.equal(bytesHash(same),bytesHash(backup));assert.notEqual(bytesHash(changed),bytesHash(backup));
});
test('prova local de Web Crypto: segredo incorreto, corrupção e cabeçalho adulterado falham fechados',async()=>{
 const a=await encrypt(pw,backup),b=await encrypt(pw,backup);
 assert.notDeepEqual(a.salt,b.salt);assert.notDeepEqual(a.iv,b.iv);assert.notDeepEqual(a.cipher,b.cipher);
 assert.equal(a.cipher.length,backup.length+16); // tag de autenticação
 const restored=await decrypt(pw,a);assert.equal(bytesHash(restored),bytesHash(backup));assert.deepEqual(JSON.parse(dec.decode(restored)),fixture);
 await assert.rejects(()=>decrypt(pw+'errada',a));
 const corrupted={...a,cipher:Uint8Array.from(a.cipher)};corrupted.cipher[0]^=1;await assert.rejects(()=>decrypt(pw,corrupted));
 await assert.rejects(()=>decrypt(pw,a,enc.encode('version modified')));
 assert.equal(bytesHash(backup),bytesHash(enc.encode(JSON.stringify(fixture))));
});
