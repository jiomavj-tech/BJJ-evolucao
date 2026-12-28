import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true}),url='http://127.0.0.1:8765/',STATE='calistenia_bjj_v1';
const profile='Pessoa Fictícia "A"',partner='Parceiro Fictício; A',phone='0000-0000',note='\t=1+1; nota "fictícia" '+phone+'\n<em>texto</em>',title='+Título fictício <img onerror="teste">';
const planName='Plano fictício '+phone+'; áé',slotLabel='Rótulo fictício\nBEGIN:VEVENT';
const seed={schema:1,profile:{name:profile,belt:'azul',style:'guarda',goal:'forca',level:'iniciante',equipment:'corpo',days:2,readiness:3,caution:false},history:[{id:'synthetic-id',type:'bjj',date:'2026-12-27',duration:45,rounds:2,rpe:5,title,note,kind:'kimono',worked:['g-fechada'],partners:[{name:partner,belt:'azul',out:'emp'}]}],workout:null,plan:{id:'plan-synthetic',name:planName,start:'2026-12-28',end:'2027-01-03',length:'semana',slots:[{id:'slot-synthetic',kind:'bjj',start:'19:00',end:'20:00',days:[1],label:slotLabel}],log:{}}};
const download=async(p,action)=>{const event=p.waitForEvent('download');await p.locator('[data-action="'+action+'"]').click();const d=await event;return {name:d.suggestedFilename(),text:await readFile(await d.path(),'utf8')};};
// Parser estrito de CSV delimitado por ;, aspas duplas e quebra dentro de campo.
function parseCsv(text){let rows=[],r=[],cell='',quoted=false;for(let i=0;i<text.length;i++){const ch=text[i];if(quoted){if(ch==='"'&&text[i+1]==='"'){cell+='"';i++;}else if(ch==='"')quoted=false;else cell+=ch;}else if(ch==='"')quoted=true;else if(ch===';'){r.push(cell);cell='';}else if(ch==='\r'&&text[i+1]==='\n'){r.push(cell);rows.push(r);r=[];cell='';i++;}else cell+=ch;}r.push(cell);rows.push(r);return rows;}
try{
 const c=await browser.newContext({viewport:{width:390,height:844},acceptDownloads:true,timezoneId:'America/Sao_Paulo'});await c.addInitScript(({STATE,seed})=>{if(!localStorage.getItem(STATE))localStorage.setItem(STATE,JSON.stringify(seed));},{STATE,seed});
 const p=await c.newPage();await p.clock.install({time:new Date('2026-12-28T12:00:00Z')});await p.goto(url);await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
 await p.evaluate(async()=>{const x=document.createElement('canvas');x.width=x.height=20;x.getContext('2d').fillRect(0,0,20,20);await (await import('/media.mjs')).saveFrame('ex:flexao',1,await new Promise(r=>x.toBlob(r,'image/jpeg')),'2026-12-28');});
 const original=await p.evaluate(k=>localStorage.getItem(k),STATE);
 await c.setOffline(true);await p.locator('#settings-shortcut').click();
 const settings=await p.locator('#settings-data').innerText();assert.match(settings,/não é criptografado/);assert.match(settings,/Enviar backup/);assert.match(settings,/Exportar histórico CSV/);
 const json=await download(p,'export'),obj=JSON.parse(json.text);assert.equal(obj.profile.name,profile);assert.equal(obj.history[0].note,note);assert.equal(obj.history[0].partners[0].name,partner);assert.equal(obj.plan.name,planName);assert.equal(obj.media['ex:flexao'][0],null);assert.match(obj.media['ex:flexao'][1],/^data:image\/jpeg;base64,/);
 const csv=await download(p,'csv'),rows=parseCsv(csv.text);assert.equal(rows.length,2);assert.equal(rows[0].length,15);assert.equal(rows[1].length,15);
 assert.equal(rows[1][2],"'"+title);assert.equal(rows[1][6],"'"+note);assert.match(rows[1][14],/Parceiro Fictício; A/);assert.ok(!csv.text.includes(profile));assert.ok(!csv.text.includes('synthetic-id'));assert.ok(!csv.text.includes('data:image'));assert.ok(csv.text.includes(phone));
 await p.locator('[data-tab="evolucao"]').click();await p.locator('#report-month').fill('2026-12');const html=await download(p,'downloadMonthReport');
 for(const privateValue of [profile,partner,phone,'synthetic-id','Título fictício','<em>texto</em>','data:image',planName])assert.ok(!html.text.includes(privateValue),'HTML leaked '+privateValue);
 assert.match(html.text,/Guarda fechada/);assert.match(html.text,/12\/2026/);assert.match(html.text,/sem nomes, notas ou parceiros/);assert.ok(!html.text.includes('<script'));
 await p.locator('[data-tab="plano"]').click();const agenda=await download(p,'planIcs'),unfold=agenda.text.replace(/\r\n /g,'');
 assert.ok(unfold.includes('Plano '+planName.replace(';','\\;')));assert.ok(unfold.includes('Rótulo fictício\\nBEGIN:VEVENT'));
 assert.equal(unfold.match(/^BEGIN:VEVENT$/gm)?.length,1);assert.ok(unfold.includes('DTSTART:20261228T190000'));assert.ok(unfold.includes('DTEND:20261228T200000'));
 for(const v of [profile,partner,'Título fictício','synthetic-id','data:image'])assert.ok(!agenda.text.includes(v));assert.ok(unfold.includes(phone));
 assert.ok(agenda.text.split('\r\n').every(l=>Buffer.byteLength(l,'utf8')<=75));
 assert.equal(await p.evaluate(k=>localStorage.getItem(k),STATE),original);
 console.log('EXPORT-PRIVACY: '+JSON.stringify({json:{profile:true,notes:true,partners:true,photos:true,plan:true,phone:true},csv:{columns:15,title:true,notes:true,partners:true,phone:true,formulaPrefixEscaped:true,quotedRoundtrip:true,profile:false,photos:false,ids:false},html:{aggregates:true,month:true,techniques:true,privateFields:false,script:false},ics:{planName:true,exactTime:true,phoneInPlan:true,notes:false,partners:false,newlineEscaped:true,fold75:true},appStateUntouched:true,offline:true}));
 await c.close();
}finally{await browser.close();}
