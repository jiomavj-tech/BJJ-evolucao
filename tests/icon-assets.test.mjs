import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inflateSync} from 'node:zlib';
import {FILES} from '../scripts/generate-worker.mjs';
const read=p=>readFileSync(p);
function decodeRgbPng(bytes){
 assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 let w,h,parts=[],at=8;
 while(at+12<=bytes.length){const n=bytes.readUInt32BE(at),type=bytes.subarray(at+4,at+8).toString(),data=bytes.subarray(at+8,at+8+n);at+=n+12;
  if(type==='IHDR'){w=data.readUInt32BE(0);h=data.readUInt32BE(4);assert.equal(data[8],8);assert.equal(data[9],2,'RGB sem alfa');assert.equal(data[12],0,'sem entrelaçamento');}
  if(type==='IDAT')parts.push(data);if(type==='IEND')break;
 }
 const raw=inflateSync(Buffer.concat(parts)),stride=w*3,out=Buffer.alloc(h*stride);
 assert.equal(raw.length,h*(stride+1));
 const paeth=(a,b,c)=>{const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c;};
 for(let y=0;y<h;y++){const f=raw[y*(stride+1)];assert.ok(f>=0&&f<=4);
  for(let x=0;x<stride;x++){const i=y*stride+x,a=x>=3?out[i-3]:0,b=y?out[i-stride]:0,c=y&&x>=3?out[i-stride-3]:0;
   out[i]=(raw[y*(stride+1)+1+x]+[0,a,b,Math.floor((a+b)/2),paeth(a,b,c)][f])&255;
  }
 }
 return {w,h,pixels:out};
}
const lum=rgb=>rgb.map(x=>x/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
test('ícones B+ RGB, dimensões, contraste e zona protegida de máscara',()=>{
 const ratio=(lum([0xb2,0xec,0x74])+.05)/(lum([0x10,0x1a,0x12])+.05);assert.ok(ratio>=7);
 for(const size of [180,192,512,1024]){
  const {w,h,pixels}=decodeRgbPng(read('assets/icon-'+size+'.png'));assert.equal(w,size);assert.equal(h,size);
  let mark=0,max=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*3;if(pixels[i]===0x10&&pixels[i+1]===0x1a&&pixels[i+2]===0x12){mark++;max=Math.max(max,Math.hypot(x+.5-w/2,y+.5-h/2));}}
  assert.ok(mark>size*size*.02,'marca visível');assert.ok(max<=.4*size,'marca dentro do círculo central de 80%');
  assert.deepEqual([...pixels.subarray(0,3)],[0x0c,0x15,0x13]);
 }
 const manifest=JSON.parse(read('manifest.webmanifest'));for(const size of [192,512]){const i=manifest.icons.find(x=>x.sizes===size+'x'+size);assert.ok(i?.purpose.includes('maskable'));assert.equal(i.src,'./assets/icon-'+size+'.png');}
 assert.ok(FILES.includes('assets/icon-180.png'));assert.ok(!FILES.includes('assets/icon-1024.png'));
 const index=read('index.html').toString();assert.match(index,/rel="apple-touch-icon" href="\.\/assets\/icon-180\.png"/);assert.match(index,/og:image" content="https:\/\/jiomavj-tech\.github\.io\/BJJ-evolucao\/assets\/icon-512\.png"/);assert.match(index,/brand-mark"[^>]*>B<span>\+<\/span>/);
 for(const p of ['privacidade.html','flashcards.html'])assert.match(read(p).toString(),/rel="icon" href="\.\/assets\/icon-192\.png"/);
 console.log('Contraste B+ '+ratio.toFixed(2)+':1; 180/192/512/1024 RGB, marca dentro da máscara.');
});
