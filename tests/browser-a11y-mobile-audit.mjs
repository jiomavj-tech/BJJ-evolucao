import assert from 'node:assert/strict';import {mkdir,writeFile} from 'node:fs/promises';import {chromium} from 'playwright';import AxeBuilder from '@axe-core/playwright';
const browser=await chromium.launch({headless:true}),dir='a11y-mobile-audit';
await mkdir(dir,{recursive:true});
const seed={schema:1,profile:{name:'Pessoa fictícia',belt:'azul',style:'guarda',goal:'forca',level:'iniciante',equipment:'corpo',days:2,readiness:3,caution:false},history:Array.from({length:12},(_,i)=>({id:'fixture-'+i,type:'bjj',date:'2026-11-'+String(10+i),duration:45,rounds:2,rpe:5,title:'Título de treino sintético com palavras longas',note:'Nota fictícia'})),workout:null,belt:{promotions:[{id:'belt1',date:'2026-01-01',belt:'azul',degrees:0}],goals:[],monthlyGoal:8}};
const url='http://127.0.0.1:8765/',report=[];
const clear=page=>page.evaluate(()=>{for(const [e,f,l] of window.auditScale||[]){e.style.fontSize=f;e.style.lineHeight=l;}window.auditScale=[];});
const scale=page=>page.evaluate(()=>{const nodes=[...document.querySelectorAll('body,body *')].filter(e=>e instanceof HTMLElement&&e.getClientRects().length);const measurements=nodes.map(e=>{const c=getComputedStyle(e);return [e,e.style.fontSize,e.style.lineHeight,parseFloat(c.fontSize),parseFloat(c.lineHeight)];});window.auditScale=measurements;for(const [e,,,f,l] of measurements){if(Number.isFinite(f))e.style.fontSize=(f*2)+'px';if(Number.isFinite(l))e.style.lineHeight=(l*2)+'px';}return Number.parseFloat(getComputedStyle(document.body).fontSize);});
const measure=page=>page.evaluate(()=>{
 const viewport=innerWidth,vis=e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'&&getComputedStyle(e).display!=='none';
 const label=e=>({tag:e.tagName.toLowerCase(),id:e.id||undefined,cls:typeof e.className==='string'?e.className.slice(0,70):undefined,text:(e.getAttribute('aria-label')||e.innerText||'').trim().replace(/\s+/g,' ').slice(0,75)});
 const elements=[...document.querySelectorAll('body *')].filter(e=>e instanceof HTMLElement&&vis(e));
 const beyond=elements.map(e=>{const r=e.getBoundingClientRect();return {e,right:r.right,left:r.left,over:Math.max(r.right-viewport,-r.left,0)};}).filter(x=>x.over>2).sort((a,b)=>b.over-a.over);
 const controls=elements.filter(e=>e.matches('button,a[href],input:not([type=hidden]),select,textarea,summary')&&!e.disabled);
 const clip=controls.filter(e=>{const c=getComputedStyle(e);return (e.scrollWidth>e.clientWidth+3&&['hidden','clip'].includes(c.overflowX))||(e.scrollHeight>e.clientHeight+3&&['hidden','clip'].includes(c.overflowY));});
 const small=controls.filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&(r.width<24||r.height<24);});
 return {width:viewport,docWidth:document.documentElement.scrollWidth,bodyWidth:document.body.scrollWidth,overflow:Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)-viewport,offenders:beyond.slice(0,8).map(x=>({...label(x.e),over:Math.round(x.over)})),clippedControls:clip.slice(0,8).map(label),smallControls:small.length,smallExamples:small.slice(0,5).map(label)};
});
const keyboard=async page=>{
 await page.evaluate(()=>{document.body.tabIndex=-1;document.body.focus();window.scrollTo(0,0);});
 const results=[],seen=new Set();
 for(let i=0;i<35;i++){await page.keyboard.press('Tab');await page.waitForTimeout(50);const info=await page.evaluate(()=>{
   const e=document.activeElement,r=e.getBoundingClientRect(),s=getComputedStyle(e),x=r.left+r.width/2,y=r.top+r.height/2,inside=x>=0&&x<innerWidth&&y>=0&&y<innerHeight,hit=inside?document.elementFromPoint(x,y):null;
   return {tag:e.tagName,id:e.id||'',label:(e.getAttribute('aria-label')||e.innerText||e.getAttribute('name')||'').trim().slice(0,75),inside,covered:inside&&!!hit&&!e.contains(hit)&&!hit.contains(e),outline:s.outlineStyle,outlineWidth:s.outlineWidth,rect:[Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)]};
 });const k=JSON.stringify([info.tag,info.id,info.label,info.rect]);if(seen.has(k))break;seen.add(k);results.push(info);}
 return {visited:results.length,offscreen:results.filter(x=>!x.inside).slice(0,6),covered:results.filter(x=>x.covered).slice(0,6),noOutline:results.filter(x=>x.outline==='none'||x.outlineWidth==='0px').slice(0,6)};
};
try{
 for(const [width,zoom] of [[320,1],[390,1],[1280,1],[320,2],[390,2],[1280,2]]){
  const c=await browser.newContext({viewport:{width,height:844},reducedMotion:'reduce'});
  await c.addInitScript(s=>{if(!localStorage.getItem('calistenia_bjj_v1'))localStorage.setItem('calistenia_bjj_v1',JSON.stringify(s));},seed);
  const p=await c.newPage();await p.goto(url);await p.waitForFunction(()=>document.querySelector('#content')?.innerText.includes('Sua faixa'));
  const original=await p.evaluate(()=>localStorage.getItem('calistenia_bjj_v1'));
  for(const screen of ['inicio','plano','exercicios','diario','evolucao','ajustes']){
   await clear(p);await p.locator(screen==='ajustes'?'#settings-shortcut':'[data-tab="'+screen+'"]').click();await p.evaluate(()=>window.scrollTo(0,0));
   const font=zoom===2?await scale(p):await p.evaluate(()=>parseFloat(getComputedStyle(document.body).fontSize));assert.equal(font,16*zoom);
   const info=await measure(p);
   const axe=await new AxeBuilder({page:p}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
   const kb=(width===320||width===390)&&['diario','ajustes'].includes(screen)?await keyboard(p):null;
   report.push({screen,width,zoom,font,...info,axe:axe.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})),keyboard:kb});
   if((width===320||width===390)&&['diario','ajustes','exercicios'].includes(screen)){await p.evaluate(()=>window.scrollTo(0,0));await p.screenshot({path:dir+'/'+width+'-font'+zoom+'-'+screen+'.png'});}
   assert.equal(await p.evaluate(()=>localStorage.getItem('calistenia_bjj_v1')),original);
  }
  await clear(p);
  // Real keyboard activation of existing settings and jump backup control, not just click.
  await p.locator('#settings-shortcut').focus();await p.keyboard.press('Enter');await p.locator('[data-action="jumpBackup"]').focus();await p.keyboard.press('Enter');assert.equal(await p.evaluate(()=>document.activeElement.id),'settings-data');
  if(width===390&&zoom===1){
   const cdp=await c.newCDPSession(p);await cdp.send('Emulation.setPageScaleFactor',{pageScaleFactor:2});const pinch=await p.evaluate(()=>({visualScale:visualViewport.scale,layoutWidth:innerWidth,visualWidth:visualViewport.width,viewport:document.querySelector('meta[name=viewport]').content}));await cdp.send('Emulation.setPageScaleFactor',{pageScaleFactor:1});
   await p.locator('[data-tab="exercicios"]').click();await p.locator('#tech-list [data-action="techView"]').first().click();
   const reduced=await p.evaluate(()=>({pref:matchMedia('(prefers-reduced-motion: reduce)').matches,scroll:getComputedStyle(document.documentElement).scrollBehavior,animations:[...document.querySelectorAll('.draw-svg .fr, .anim.two img')].map(e=>getComputedStyle(e).animationName)}));
   await p.locator('[data-action="techBack"]').click();await p.locator('[data-action="libMode"][data-mode="mapa"]').click();
   await p.evaluate(()=>{window.scrollCalls=[];const old=Element.prototype.scrollIntoView;Element.prototype.scrollIntoView=function(options){window.scrollCalls.push(options);return old.call(this,options);};});
   await p.locator('[data-action="mapGo"]').first().click();const scrollCalls=await p.evaluate(()=>window.scrollCalls);
   report.push({pinch,reduced,scrollCalls});
  }
  await c.close();
 }
 await writeFile(dir+'/report.json',JSON.stringify(report,null,2));
 console.log('MOBILE-A11Y: '+JSON.stringify(report));
 const all=report.filter(x=>x.screen);assert.ok(all.every(x=>x.axe.length===0),'axe regression');
 const narrowScaled=all.filter(x=>x.width<=390&&x.zoom===2);assert.ok(narrowScaled.every(x=>x.overflow<=2),'horizontal document overflow: '+JSON.stringify(narrowScaled.filter(x=>x.overflow>2).map(x=>[x.width,x.screen,x.overflow])));
 const focused=all.filter(x=>x.keyboard);assert.ok(focused.every(x=>x.keyboard.covered.length===0),'keyboard focus center obscured: '+JSON.stringify(focused.filter(x=>x.keyboard.covered.length).map(x=>[x.width,x.zoom,x.screen,x.keyboard.covered])));
 assert.equal(report.find(x=>x.scrollCalls).scrollCalls.at(-1).behavior,'instant');
}finally{await browser.close();}
