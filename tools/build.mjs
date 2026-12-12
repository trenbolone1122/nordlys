// Strictly local bundling. The generated page does not fetch a library, font or asset.
import {build} from 'esbuild';
import {readFile,writeFile,readdir,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import crypto from 'node:crypto';
const root=fileURLToPath(new URL('..',import.meta.url));
const src=path.join(root,'src/js');
const names=(await readdir(src)).filter(f=>/^\d\d_.*\.js$/.test(f)).sort();
const stage=!process.argv.includes('--ship');
// During or after capture a second page can be built from the exact same
// modules for stationary camera / joint omission tests. Never overwrite
// the deliverable, its source counts, or the page copied into a capture.
const audit=process.argv.includes('--audit');
if(audit&&!stage)throw Error('The audit page needs the diagnostic entry points.');
const output=audit?path.join(root,'work/optics'):root;
const modules=await Promise.all(names.map(async name=>({name,code:await readFile(path.join(src,name),'utf8')})));
// Catch future-reserved words before a 20 s driver build.
// This is not a substitute for compiling the final GLSL on the GPU.
const banned=/\b(?:vec[234]|[ubdi]vec[234]|float|int|uint|bool|void|mat[234](?:x[234])?)\s+(active|asm|atomic_uint|attribute|cast|class|common|default|enum|extern|external|filter|fixed|flat|half|input|interface|long|namespace|noinline|noperspective|output|partition|patch|public|resource|sample|short|smooth|static|subroutine|superp|template|this|typedef|union|unsigned|varying|volatile)\b/g;
for(const {name,code} of modules) for(const block of code.matchAll(/\/\*\s*glsl\s*\*\/\s*`([\s\S]*?)`/gi)) {
  const str=block[1].replace(/\/\/[^\n]*/g,'');
  for(const hit of str.matchAll(banned)) {
    const line=code.slice(0,block.index).split('\n').length+str.slice(0,hit.index).split('\n').length-1;
    throw Error(name+':'+line+' GLSL reserved identifier: '+hit[1]);
  }
}
const code=modules.map(m=>'// module '+m.name+'\n'+m.code).join('\n');
const revision=crypto.createHash('sha256').update(code).digest('hex').slice(0,14);
// N is a mutable object shared across the module closures. The minifier can
// fold the initialiser of block, but not later reads of that property. In
// production it is unconditionally false: let the optimiser remove the
// grey-box geometry and all its test-only grid sizes, too. Keep the source
// digest independent of the compilation mode; the page itself has its own
// SHA-256 in the capture manifest.
if(!stage&&(/\bN\.block\s*=(?!=)/.test(code)||
           !/const block\s*=\s*__STAGE__\s*&&/.test(code)))
  throw Error('Blockout mode is not a fixed diagnostic constant.');
const program=stage?code:code.replace(/\bN\.block\b/g,'false');
const template=await readFile(path.join(root,'src/index.html'),'utf8');
if(!template.includes('/* NORDLYS_FILM */')) throw Error('No script slot.');
const library=JSON.parse(await readFile(new URL(import.meta.resolve('three').replace(/build\/three\.module\.js$/,'package.json')),'utf8'));
if(library.version!=='0.180.0') throw Error('Wrong three revision: '+library.version);
const packed=await build({
  stdin:{contents:"import * as THREE from 'three';\n"+program,resolveDir:root,sourcefile:'nordlys.js'},
  platform:'browser',format:'esm',target:'chrome130',treeShaking:true,bundle:true,write:false,
  define:{__STAGE__:String(stage),__BUILD__:JSON.stringify(revision)},
  minify:true,keepNames:false,legalComments:'inline'
});
const str=packed.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
const html=template.replace('/* NORDLYS_FILM */',()=>str);
await mkdir(output,{recursive:true});
await writeFile(path.join(output,audit?'audit.html':'nordlys.html'),html);
const stats=modules.map(({name,code})=>{
  const blocks=[...code.matchAll(/\/\*\s*glsl\s*\*\/\s*`([\s\S]*?)`/gi)];
  const glsl=blocks.reduce((n,x)=>n+x[1].split('\n').filter(l=>l.trim()&&!l.trim().startsWith('//')).length,0);
  return {name,source:code.trimEnd().split('\n').length,glsl};
});
const total=stats.reduce((a,b)=>({source:a.source+b.source,glsl:a.glsl+b.glsl}),{source:0,glsl:0});
const tables=audit?output:path.join(root,'work');
await mkdir(tables,{recursive:true});
await writeFile(path.join(tables,'lines.json'),JSON.stringify({revision,stage,modules:stats,total},null,2));
console.log(stage?'STAGE':'FILM',revision,modules.length,'modules',total.source,'lines',total.glsl,'marked GLSL; page',Math.round(html.length/1024),'KiB');
