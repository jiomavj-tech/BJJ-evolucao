/** Fuso do navegador apenas para os links Google Agenda.
 * Não muda datas/horas civis, ICS nem dados do plano. */
export function localCalendarZone(read=()=>Intl.DateTimeFormat().resolvedOptions().timeZone){
 try{
  const zone=read();
  if(typeof zone!=='string'||zone.length>100||!/^[A-Za-z][A-Za-z0-9_+/-]*$/.test(zone))return null;
  // Intl valida o identificador IANA/alias suportado pelo navegador.
  new Intl.DateTimeFormat('en-US',{timeZone:zone}).format(0);
  return zone;
 }catch{return null;}
}
