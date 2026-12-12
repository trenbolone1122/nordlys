// 24 independently restartable segments. Each .mp4 is published only after a
// successful encoder exit and a decode count. Never mix page revisions or lenses.
import fs from 'node:fs/promises';
import path from 'node:path';
import {once} from 'node:events';
import {spawn,execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {args,config,onDisk,open,raw,flush,clock} from './runtime.mjs';
const a=args(), start=clock();
const cfg=config({spp:32,ss:1.5,...a,size:'1920x1080'});
const out=onDisk(a.out||'nordlys.mp4');
const dir=onDisk(a.dir||'work/final');
const frames=3600, span=150, count=frames/span;
const file=i=>path.join(dir,'part'+String(i).padStart(2,'0')+'.mp4');
const partFile=i=>file(i).replace('.mp4','.unfinished.mp4');
const budget=Number(a.budget||Infinity);
const preset=a.preset||'fast', crf=Math.min(14,Math.max(1,Number(a.crf||14)));
const threads=Number(a.threads||6);
await fs.mkdir(dir,{recursive:true});
await fs.mkdir(path.dirname(out),{recursive:true});
function probe(file,expected) {
  const report=JSON.parse(execFileSync('ffprobe',['-v','error','-count_frames',
    '-show_entries','stream=codec_type,codec_name,profile,width,height,pix_fmt,r_frame_rate,avg_frame_rate,nb_frames,nb_read_frames,color_space,color_transfer,color_primaries,duration:format=duration,size',
    '-of','json',file],{encoding:'utf8'}));
  const v=report.streams[0];
  const check={codec_type:'video',codec_name:'h264',profile:'High',width:1920,height:1080,
    pix_fmt:'yuv420p',r_frame_rate:'60/1',avg_frame_rate:'60/1',
    nb_frames:String(expected),nb_read_frames:String(expected),
    color_space:'bt709',color_transfer:'bt709',color_primaries:'bt709'};
  if (report.streams.length!==1 || Math.abs(+report.format.duration-expected/60)>1e-5)
    throw Error('Unexpected streams/duration: '+JSON.stringify(report));
  for (const [k,ref] of Object.entries(check))
    if(v[k]!==ref) throw Error(file+' : '+k+' = '+v[k]+' expected '+ref);
  return report;
}
async function exists(p) {try {await fs.access(p);return true;} catch {return false;}}
async function mux() {
  const index=path.join(dir,'concat.ffconcat');
  await fs.writeFile(index,'ffconcat version 1.0\n'+Array.from({length:count},(_,i)=>
    "file '"+path.basename(file(i))+"'\nduration 2.500000\n").join(''));
  const tmp=out.replace(/\.mp4$/,'.unfinished.mp4');
  execFileSync('ffmpeg',['-v','error','-y','-f','concat','-safe','0','-i',index,
    '-map','0:v:0','-an','-c:v','copy','-video_track_timescale','60000',
    '-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-color_range','tv',
    '-movflags','+faststart+write_colr',tmp],{stdio:'inherit'});
  const report=probe(tmp,frames);
  await fs.rename(tmp,out);
  await fs.writeFile(out.replace(/\.mp4$/,'.probe.json'),JSON.stringify(report,null,2));
  console.log('VERIFIED',out,JSON.stringify(report));
}
if(a.mux) {await mux();process.exit(0);}
const source=a.html?onDisk(a.html):onDisk('nordlys.html');
const code=await fs.readFile(source);
const hash=createHash('sha256').update(code).digest('hex');
const manifest=JSON.stringify({settings:cfg,preset,crf,hash,span,count},null,2);
const manifestPath=path.join(dir,'manifest.json');
if(await exists(manifestPath)) {
  if((await fs.readFile(manifestPath,'utf8'))!==manifest)
    throw Error('Cannot resume different frame recipe; choose another --dir.');
} else {
  await fs.writeFile(manifestPath,manifest);
  await fs.writeFile(path.join(dir,'film.html'),code);
}
const ids=(a.only?a.only.split(',').map(Number):Array.from({length:count},(_,k)=>k));
const queue=[];
for (const id of ids) {
  if (!(Number.isInteger(id)&&id>=0&&id<count)) throw Error('Bad segment '+id);
  if(!await exists(file(id)) || a.replace) queue.push(id);
}
if(a.start!==undefined) queue.splice(0,queue.length,...queue.filter(k=>k>=Number(a.start)));
if(a.limit) queue.splice(Number(a.limit));
let encoder,inFlight,pixels;
async function ingest(bytes,q) {
  if(bytes.length!==cfg.w*cfg.h*4 || +q.get('i')!==inFlight || !encoder || encoder.exitCode!==null)
    throw Error('Frame integrity check failed at '+inFlight);
  // Hash the ordered raw bytes, not a browser screenshot or the compressed
  // bitstream. A second process can later revisit any time out of order.
  pixels.push(createHash('sha256').update(bytes).digest('hex'));
  inFlight++;
  if(!encoder.stdin.write(bytes)) await once(encoder.stdin,'drain');
}
const seen=[];
if (queue.length) {
  const ctx=await open(cfg,ingest,path.join(dir,'film.html'));
  try {
    for (const k of queue) {
      const predicted=seen.length?Math.max(...seen.slice(-2))*1.15:0;
      if(clock()-start+predicted>budget || await exists(path.join(dir,'pause'))) break;
      const t0=clock();
      inFlight=k*span;
      pixels=[];
      encoder=spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-s:v','1920x1080',
        '-pix_fmt','rgba','-framerate','60','-i','pipe:0','-an',
        '-vf','vflip,scale=1920:1080:in_range=pc:out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int,format=yuv420p,setparams=range=limited:color_primaries=bt709:color_trc=bt709:colorspace=bt709',
        '-c:v','libx264','-threads',String(threads),'-preset',preset,'-profile:v','high',
        '-crf',String(crf),'-g','120','-pix_fmt','yuv420p','-x264-params','colorprim=bt709:transfer=bt709:colormatrix=bt709:range=tv','-colorspace','bt709',
        '-color_primaries','bt709','-color_trc','bt709','-color_range','tv','-video_track_timescale','60000',
        '-movflags','+write_colr',partFile(k)],{stdio:['pipe','inherit','inherit']});
      const close=once(encoder,'close');
      for(let j=0;j<span;j++) {
        await raw(ctx,k*span+j);
        if ((j+1)%30===0) console.log('frames',k*span+j+1,'segment',k,'mean',
          ((clock()-t0)/(j+1)).toFixed(3),'s/frame; job elapsed',Math.round(clock()-start));
      }
      await flush(ctx);
      if(inFlight!==(k+1)*span || pixels.length!==span) throw Error('Missing frames');
      encoder.stdin.end();
      const [rc]=await close;
      if(rc) throw Error('Encoder exited '+rc);
      encoder=null;
      probe(partFile(k),span);
      const segment=createHash('sha256').update(await fs.readFile(partFile(k))).digest('hex');
      const notes=file(k).replace('.mp4','.pixels.json');
      const ledger={source:hash,segment,gpu:ctx.info,frame:k*span,
        format:'bottom-up RGBA8; SHA-256 before encoding',pixels};
      await fs.writeFile(notes+'.tmp',JSON.stringify(ledger,null,2));
      await fs.rename(notes+'.tmp',notes);
      await fs.rename(partFile(k),file(k));
      const elapsed=clock()-t0;
      seen.push(elapsed);
      console.log('SEGMENT OK',k,(elapsed/span).toFixed(3),'s/frame',Math.round(clock()-start),'s job');
      await fs.appendFile(path.join(dir,'rate.ndjson'),JSON.stringify({k,elapsed,mean:elapsed/span})+'\n');
    }
  } finally {
    if(encoder) encoder.stdin.end();
    await ctx.close();
  }
}
const todo=[];
for (let k=0;k<count;k++) if(!await exists(file(k))) todo.push(k);
if(!todo.length) await mux(); else console.log('REMAINING',todo.join(','));
