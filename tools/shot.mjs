// GPU stills / deterministic benchmarks. Use --keys to include the twenty
// matched views plus S1, or --t 0.5,19.5,46.5 for arbitrary times in seconds.
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {args,config,open,keyTimes,keyId,frameId,onDisk,png,clock} from './runtime.mjs';
const a=args(),settings=config(a);
const out=onDisk(a.out||'work/shots');
await fs.mkdir(out,{recursive:true});
const jobs=a.keys?keyTimes.map((t,i)=>({t,name:keyId(i)})):
  (a.t||'0').split(',').map((s,i)=>{
    const k=s==='S1'?20:s.startsWith('K')?Number(s.slice(1))-1:-1;
    const t=k>=0?keyTimes[k]:Number(s);
    return {t,name:k>=0?keyId(k):frameId(t)};
  });
if(a.only) {
  const filter=a.only.split(',');
  for (let i=jobs.length-1;i>=0;i--) if(!filter.includes(jobs[i].name)) jobs.splice(i,1);
}
const ctx=await open(settings,(data,q)=>fs.writeFile(path.join(out,path.basename(q.get('id'))+'.png'),data),
  a.html?onDisk(a.html):undefined);
const timings=[];
try {
  console.log('settings',JSON.stringify(settings),'jobs',jobs.length);
  async function save(t,id) {
    if(typeof id!=='string'||path.basename(id)!==id||!Number.isFinite(t)) throw Error('Invalid stage job');
    const before=clock();
    const {seconds,stats}=await png(ctx,t,id);
    const wall=clock()-before;
    timings.push({id,t,seconds,wall,...stats});
    console.log(id,'t='+t.toFixed(4),seconds.toFixed(3)+' s/frame',wall.toFixed(3)+' s + PNG',
      JSON.stringify(stats||{}));
    return timings[timings.length-1];
  }
  if(a.stage) {
    const mod=await import(pathToFileURL(onDisk(a.stage)).href);
    await mod.run({page:ctx.page,settings,save,jobs,args:a,out});
  } else for(let r=0;r<Number(a.repeat||1);r++) for(const {t,name} of jobs) {
    await save(t,r?name+'_rep'+r:name);
  }
} finally {
  await fs.writeFile(path.join(out,'timings.json'),JSON.stringify({settings,gpu:ctx.info,timings},null,2));
  await ctx.close();
}
