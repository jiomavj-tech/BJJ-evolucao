/** Utilitários iCalendar (RFC 5545, seção 3.1 e 3.3.11). */
export const icsText=t=>String(t).replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\r\n|\r|\n/g,'\\n');
const encoder=new TextEncoder();
/** Dobra linhas em 75 bytes UTF-8, incluindo espaço de continuação. */
export function foldIcs(line){
 let out='',part='',bytes=0;
 for(const ch of String(line)){
  const n=encoder.encode(ch).length;
  if(bytes+n>75){out+=part+'\r\n';part=' ';bytes=1;}
  part+=ch;bytes+=n;
 }
 return out+part;
}
export const formatIcs=lines=>lines.map(foldIcs).join('\r\n')+'\r\n';
