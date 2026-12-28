import test from 'node:test';import assert from 'node:assert/strict';import {offlinePacketStatus} from '../offline-packet.mjs';
const response=(data)=>({controller:{postMessage(message,ports){assert.deepEqual(message,{type:'BJJ_OFFLINE_PACKET_STATUS'});ports[0].postMessage(data);ports[0].close();}}});
const ready={status:'verified',build:'v37-repair-0123456789abcdef01234567',total:43,verified:43};
test('resposta íntegra, incompleta e incompatível',async()=>{
 assert.deepEqual(await offlinePacketStatus('3.7',{serviceWorker:response(ready)}),{status:'verified',total:43,verified:43});
 assert.deepEqual(await offlinePacketStatus('3.7',{serviceWorker:response({...ready,status:'not-verified',verified:42})}),{status:'not-verified',total:43,verified:42});
 for(const d of [{...ready,build:'v36-repair-0123456789abcdef01234567'},{...ready,verified:42},{...ready,total:0},{...ready,status:'not-verified'},null])assert.equal((await offlinePacketStatus('3.7',{serviceWorker:response(d)})).status,'unknown');
});
test('controller ausente, erro ou sem resposta ficam desconhecidos',async()=>{
 assert.equal((await offlinePacketStatus('3.7',{serviceWorker:{}})).status,'unknown');
 assert.equal((await offlinePacketStatus('3.7',{serviceWorker:{controller:{postMessage(){throw Error('falha');}}}})).status,'unknown');
 assert.equal((await offlinePacketStatus('3.7',{serviceWorker:{controller:{postMessage(_m,ports){ports[0].close();}}},timeoutMs:15})).status,'unknown');
});
