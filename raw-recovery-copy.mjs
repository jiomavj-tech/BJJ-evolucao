/** Cópia bruta de texto local inválido; nunca reserializa JSON. */
export function rawRecoveryBytes(raw,maxBytes=80_000_000){
 if(typeof raw!=='string')throw Error('Texto bruto indisponível.');
 const bytes=new TextEncoder().encode(raw);
 if(bytes.length>maxBytes)throw Error('Texto bruto acima do limite de cópia.');
 // TextEncoder troca surrogate isolado; falhar em vez de criar cópia alterada.
 if(new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes)!==raw)throw Error('Não foi possível representar o texto sem perda.');
 return bytes;
}
