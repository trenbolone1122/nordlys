import fs from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import http from 'node:http';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright-core';
export const root=fileURLToPath(new URL('..',import.meta.url));
export function args(argv=process.argv.slice(2)) {
  const a={};
  for(let i=0;i<argv.length;i++) {
    if(!argv[i].startsWith('--')) throw Error('Option expected before '+argv[i]);
    const k=argv[i].slice(2);
    a[k]=argv[i+1]&&!argv[i+1].startsWith('--')?argv[++i]:'1';
  }
  return a;
}
export const keyTimes=[.5,4,7.5,10,14,17,19.5,21,22.5,26.5,29.5,32.5,35,37.5,40,42.8,46.5,50,54,59.5,52];
export const keyId=i=>i===20?'S1':'K'+String(i+1).padStart(2,'0');
export const frameId=t=>'t'+t.toFixed(4);
export function onDisk(p) { return path.resolve(root,p); }
export function config(a) {
  const [w,h]=(a.size||'1920x1080').toLowerCase().split('x').map(Number);
  const spp=Number(a.spp||1),ss=Number(a.ss||1);
  if(!w||!h||!(spp>=1)||ss<=0) throw Error('Invalid --size, --spp or --ss');
  return {w,h,spp,ss,q:a.q||''};
}
export const clock=()=>Number(process.hrtime.bigint())*1e-9;
export async function open(settings,onFrame,html=onDisk('nordlys.html')) {
  const {w,h,spp,ss,q}=settings;
  const content=await fs.readFile(html);
  const server=http.createServer(async(req,res)=>{
    try {
      const url=new URL(req.url,'http://127.0.0.1');
      if(req.method==='GET'&&url.pathname==='/'){
        res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});
        res.end(content);return;
      }
      if(req.method==='POST'&&url.pathname==='/readback') {
        const chunks=[];
        for await (const chunk of req) chunks.push(chunk);
        await onFrame(Buffer.concat(chunks),url.searchParams);
        res.writeHead(204); res.end(); return;
      }
      res.writeHead(url.pathname==='/favicon.ico'?204:404); res.end();
    } catch(e) { console.error(e); res.writeHead(500); res.end(); }
  });
  await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
  const query=new URLSearchParams(q);
  for(const [k,v] of Object.entries({w,h,spp,ss})) query.set(k,v);
  const url='http://127.0.0.1:'+server.address().port+'/?'+query;
  const errors=[];
  let browser;
  const start=clock();
  try {
    browser=await chromium.launch({channel:'chrome',headless:true,
      args:['--no-sandbox','--disable-dev-shm-usage','--disable-background-timer-throttling',
        '--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows',
        '--enable-unsafe-webgpu','--enable-features=Vulkan,WebGPU','--use-angle=vulkan',
        '--use-vulkan','--disable-vulkan-surface','--ignore-gpu-blocklist',
        '--enable-gpu-rasterization','--disable-gpu-compositing',
        '--disable-gpu-watchdog','--disable-gpu-process-crash-limit',
        '--js-flags=--max-old-space-size=12288','--enable-logging=stderr']});
    const page=await browser.newPage({viewport:{width:w,height:h},deviceScaleFactor:1});
    page.setDefaultTimeout(300000);
    page.on('pageerror',e=>{console.error('PAGE ERROR',e.message,e.stack?.slice(-900));errors.push(e.message);});
    page.on('crash',()=>{console.error('RENDERER CRASH'); errors.push('Renderer crashed');});
    page.on('console',m=>{
      const msg=m.text();
      if(m.type()==='error') errors.push(msg);
      if(m.type()!=='debug'&&(!msg.includes('GPU stall')||errors.length))
        console.log(m.type(),msg.slice(0,4000));
    });
    await page.goto(url,{waitUntil:'load'});
    const info=await page.evaluate(async()=>{
      if(!window.ready) throw Error('Page bootstrap failed');
      await window.ready;
      return window.gpuInfo;
    });
    const detected=spawnSync('nvidia-smi',['--query-gpu=name','--format=csv,noheader'],{encoding:'utf8'}).stdout?.trim().split('\n')[0];
    const normal=x=>x.toLowerCase().replace(/[^a-z0-9]/g,'');
    if(!detected || !/NVIDIA/i.test(info) || /(swiftshader|llvmpipe|lavapipe|software)/i.test(info)
        || !normal(info).includes(normal(detected).replace(/^nvidia/,'')))
      throw Error('Hardware check rejected WebGL: '+info+' / expected '+detected);
    console.log('GPU',info,'ready after',(clock()-start).toFixed(2),'s');
    const check=()=>{if(errors.length) throw Error(errors[0].slice(0,2000));};
    check();
    return {page,info,check,close:async()=>{await browser.close(); server.close();}};
  } catch(e) {
    server.close(); await browser?.close(); throw e;
  }
}
// Direct framebuffer readback, not an OS screenshot. One loopback upload may
// overlap drawing the next frame. The server acknowledges after pipe backpressure.
export async function raw(ctx,index) {
  ctx.check();
  // Chrome's backing store for immutable uploads has a limit independent of
  // the JS heap. Collect released blobs before their charge accumulates to it.
  if(index%18===0) await ctx.page.requestGC();
  await ctx.page.evaluate(async i=>{
    window.renderAt(i/60);
    const canvas=document.getElementById('film');
    const gl=canvas.getContext('webgl2');
    if(gl.isContextLost()) throw Error('GL context lost');
    const bytes=window.captureBuffer ||= new Uint8Array(canvas.width*canvas.height*4);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
    await window.lastReadback;
    // A Blob is an immutable snapshot of the pixels. Chromium sends this as a
    // stream; no copy of the full upload is reflected into the inspection API.
    const frame=new Blob([bytes],{type:'application/octet-stream'});
    window.lastReadback=fetch('/readback?i='+i,{method:'POST',body:frame})
      .then(r=>{if(!r.ok) throw Error('Local raw frame transfer failed: '+i);});
  },index);
  ctx.check();
}
export async function flush(ctx) {
  await ctx.page.evaluate(async()=>{await window.lastReadback;window.lastReadback=null;});
  ctx.check();
}
export async function png(ctx,t,id) {
  ctx.check();
  // Native PNG readbacks use a different Blob per frame. A bench with
  // hundreds of omitted and accumulated exposures must also release them,
  // even when the JS allocator is already satisfied by the current heap.
  ctx.stillCount=(ctx.stillCount||0)+1;
  if(ctx.stillCount%18===0)await ctx.page.requestGC();
  const time=await ctx.page.evaluate(async({t,id})=>{
    const canvas=document.getElementById('film');
    const gl=canvas.getContext('webgl2');
    const start=performance.now();
    window.renderAt(t);
    const p=new Uint8Array(4);
    gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,p);
    const seconds=(performance.now()-start)*.001;
    if(gl.isContextLost()) throw Error('Context lost: '+t);
    const blob=await new Promise(ok=>canvas.toBlob(ok,'image/png'));
    if(!blob) throw Error('No frame: '+t);
    const res=await fetch('/readback?id='+encodeURIComponent(id),{method:'POST',body:blob});
    if(!res.ok) throw Error('Write failed '+id);
    return {seconds,stats:window.frameStats};
  },{t,id});
  ctx.check();
  return time;
}
