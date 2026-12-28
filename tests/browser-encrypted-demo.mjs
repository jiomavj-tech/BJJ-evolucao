import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {chromium} from 'playwright';import AxeBuilder from '@axe-core/playwright';
const browser=await chromium.launch({headless:true});const url='http://127.0.0.1:8765/experimentos/backup-cifrado/',STATE='calistenia_bjj_v1',BACK='bjj_evolucao_ultimo_backup',raw=JSON.stringify({schema:1,history:[{id:'sintetico'}],workout:{id:'incompleto'}}),pass='frase ficticia longa 2026';
try{
 const c=await browser.newContext({viewport:{width:390,height:844},acceptDownloads:true});
 const p=await c.newPage(),downloads=[];p.on('download',d=>downloads.push(d));
 await p.goto(url);await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
 await p.evaluate(({STATE,BACK,raw})=>{localStorage.setItem(STATE,raw);localStorage.setItem(BACK,'2026-11-17');},{STATE,BACK,raw});
 await c.setOffline(true);await p.reload();
 await p.locator('#export').click();await p.waitForFunction(()=>document.querySelector('#status').innerText.includes('12 a 128'));assert.equal(downloads.length,0);assert.ok(await p.locator('#summary').isHidden());
 await p.locator('#pass').fill(pass);await p.locator('#confirm').fill('frase diferente longa');await p.locator('#export').click();await p.waitForFunction(()=>document.querySelector('#status').innerText.includes('não correspondem'));assert.equal(downloads.length,0);
 await p.locator('#pass').fill(pass);await p.locator('#confirm').fill(pass);
 const event=p.waitForEvent('download');await p.locator('#export').click();const d=await event;const bytes=await readFile(await d.path());assert.match(d.suggestedFilename(),/\.bjjc$/);
 await p.waitForFunction(()=>document.querySelector('#status').innerText.includes('cifrado fictício gerado'));const before=JSON.parse(await p.locator('#summary').innerText());assert.equal(before.history,1);assert.equal(before.frames,2);assert.equal(before.mediaManifest['ex:flexao'][0],null);
 assert.ok(!bytes.includes(Buffer.from('Pessoa fictícia')));assert.ok(!bytes.includes(Buffer.from(pass)));assert.equal(await p.locator('#pass').inputValue(),'');assert.equal(await p.locator('#confirm').inputValue(),'');
 const load=async(buf,pw)=>{await p.locator('#file').setInputFiles({name:'fixture.bjjc',mimeType:'application/octet-stream',buffer:buf});await p.locator('#unlock').fill(pw);await p.locator('#import').click();await p.waitForFunction(()=>!document.querySelector('#import').disabled);};
 await load(bytes,'senha errada longa');assert.match(await p.locator('#status').innerText(),/Senha incorreta/);assert.ok(await p.locator('#summary').isHidden());
 const bad=Buffer.from(bytes);bad[bad.length-1]^=1;await load(bad,pass);assert.match(await p.locator('#status').innerText(),/arquivo alterado/);assert.ok(await p.locator('#summary').isHidden());
 const salt=Buffer.from(bytes);salt[16]^=1;await load(salt,pass);assert.match(await p.locator('#status').innerText(),/arquivo alterado/);
 const factor=Buffer.from(bytes);factor.writeUInt32BE(0xffffffff,12);await load(factor,pass);assert.match(await p.locator('#status').innerText(),/Parâmetros/);
 await load(bytes.subarray(0,bytes.length-1),pass);assert.match(await p.locator('#status').innerText(),/Parâmetros/);
 await load(bytes,pass);assert.match(await p.locator('#status').innerText(),/autenticado e validado/);const after=JSON.parse(await p.locator('#summary').innerText());assert.deepEqual(after,before);
 assert.equal(await p.locator('#unlock').inputValue(),'');assert.equal(await p.locator('#file').inputValue(),'');
 assert.equal(await p.evaluate(k=>localStorage.getItem(k),STATE),raw);assert.equal(await p.evaluate(k=>localStorage.getItem(k),BACK),'2026-11-17');
 assert.deepEqual(await p.evaluate(()=>Object.keys(localStorage).sort()),[BACK,STATE].sort());
 const a=await new AxeBuilder({page:p}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();assert.equal(a.violations.length,0);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
 console.log('ENCRYPTED-DEMO: '+JSON.stringify({bytes:bytes.length,history:after.history,frames:after.frames,sha256:after.sha256,metadataSha256:after.metadataSha256,mediaManifest:after.mediaManifest,offline:true,wrongPasswordRejected:true,tamperingRejected:true,limitsRejected:true,noEmptyPasswordExport:true,appAndBackupUntouched:true,axe:0}));
 await c.close();
}finally{await browser.close();}
