/** Solicita ao worker apenas uma medição de integridade; nunca reparo. */
export async function offlinePacketStatus(version,{serviceWorker,makeChannel=()=>new MessageChannel(),timeoutMs=12000}={}){
 const unknown={status:'unknown',verified:null,total:null};
 try{
  const current=serviceWorker??navigator.serviceWorker;
  if(!current?.controller||typeof version!=='string'||!/^\d+\.\d+$/.test(version))return unknown;
  const channel=makeChannel();
  return await new Promise(resolve=>{
   let done=false,timer;
   const finish=result=>{if(done)return;done=true;clearTimeout(timer);try{channel.port1.close();}catch{}try{channel.port2.close();}catch{}resolve(result);};
   channel.port1.onmessage=event=>{
    const d=event.data;
    if(!d||typeof d.build!=='string'||!/^v\d+-repair-[a-f0-9]{24}$/.test(d.build)||!d.build.startsWith('v'+version.replace('.','')+'-repair-')||!['verified','not-verified','unknown'].includes(d.status)||!Number.isInteger(d.total)||d.total<1||d.total>100)return finish(unknown);
    if(d.status==='unknown')return finish(unknown);
    if(!Number.isInteger(d.verified)||d.verified<0||d.verified>d.total||(d.status==='verified'&&d.verified!==d.total)||(d.status==='not-verified'&&d.verified>=d.total))return finish(unknown);
    return finish({status:d.status,verified:d.verified,total:d.total});
   };
   timer=setTimeout(()=>finish(unknown),timeoutMs);
   try{current.controller.postMessage({type:'BJJ_OFFLINE_PACKET_STATUS'},[channel.port2]);}catch{finish(unknown);}
  });
 }catch{return unknown;}
}
