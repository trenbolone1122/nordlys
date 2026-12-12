// All gaps in a timber wall are modelled, even a 4 mm tongue. Openings trim
// the individual work pieces before the frame is installed. Boards cut under a
// gable rake end at the slope rather than forming a staircase through the snow.
Object.assign(Built, (() => {
  const {stream,keyToSeed,vec:{unit}}=Built;
  function panels(length,nominal,seed) {
    const rng=stream(seed),count=Math.max(1,Math.round(length/nominal));
    const raw=Array.from({length:count},()=>rng(.877,1.121));
    const factor=length/raw.reduce((a,b)=>a+b,0);
    let p=-.5*length;
    const result=[p];
    for(const item of raw) result.push(p+=item*factor);
    return result;
  }
  function apertures(W) {
    const list=[];
    for(const room of W.rooms) {
      const {x,w,sill,h}=room;
      list.push({x0:x-w*.5-.008,x1:x+w*.5+.008,
        y0:room.type==='door'?-.5:sill-.009,y1:sill+h+.008,
        heat:room.type==='window'?room.heat:.67});
    }
    if(W.bay) list.push({x0:-.399,x1:2.603,y0:-.3,y1:2.987,heat:.7});
    return list;
  }
  // Clip a strip against exact rectangular rough openings. Cuts in the same
  // run can have different lintel heights; the residual pieces never overlap.
  function cutStrip(lo,hi,start,finish,holes,horizontal,emit) {
    const a=horizontal?'y0':'x0',b=horizontal?'y1':'x1';
    const c=horizontal?'x0':'y0',d=horizontal?'x1':'y1';
    const hits=[];
    const cuts=[lo,hi];
    for(const hole of holes) {
      if(hole[b]<=lo||hole[a]>=hi) continue;
      hits.push(hole);
      if(hole[a]>lo) cuts.push(hole[a]);
      if(hole[b]<hi) cuts.push(hole[b]);
    }
    cuts.sort((x,y)=>x-y);
    hits.sort((x,y)=>x[c]-y[c]);
    for(let i=0;i<cuts.length-1;i++) {
      const u=cuts[i],v=cuts[i+1],sample=.5*(u+v);
      if(v-u<.00062) continue;
      let p=start,prev=null;
      for(const hole of hits) {
        if(sample<hole[a]||sample>hole[b]) continue;
        const end=Math.min(finish,hole[c]);
        if(end>p+.0013) emit(u,v,p,end,prev,hole);
        p=Math.max(p,hole[d]);
        prev=hole;
      }
      if(finish>p+.0013) emit(u,v,p,finish,prev,null);
    }
  }
  function vertical(f,h,W,holes) {
    const pitch=h.kind==='cabin'?.192:h.id==='lantern'?.156:.174;
    const cuts=panels(W.length,pitch,h.seed*913+W.i);
    const low=h.base-.086, rng=stream(h.seed*217+W.i);
    const peak=W.gable?h.rise:0, slope=peak/(W.length*.5);
    const top=x=>h.eave+.043+peak-slope*Math.abs(x);
    const fullEnd=top(0);
    const trimW=h.kind==='cabin'?.056:h.id==='lantern'?.038:.044;
    const tier=h.tier;
    function strip(lo,hi,item,z,thickness,bevel) {
      const run=(u,v,y0,y1,prev,next)=>{
        const x=(u+v)*.5;
        const toRoof=Math.abs(y1-fullEnd)<.00025;
        const end=toRoof?top(x):y1;
        if(end<y0+.002) return;
        const coat={...item};
        if(next&&next.heat>0) coat.gain=1.67+next.heat;
        else if(prev&&prev.heat>.1&&end-y0<.47) coat.gain=-.45*prev.heat;
        const profile=toRoof&&peak>0?(p,n,q)=>{
          if(q[1]>.21) {
            p[1]+=top(p[0])-end;
            if(n[1]>.2) return unit([slope*Math.sign(p[0]),1,0]);
          }
          return n;
        }:null;
        f.box('wood',[x,(y0+end)*.5,z],[v-u,end-y0,thickness],coat,bevel,profile);
      };
      cutStrip(lo,hi,low,fullEnd,holes,false,run);
    }
    for(let j=0;j<cuts.length-1;j++) {
      const l=cuts[j],r=cuts[j+1],gap=rng(.003,.0075);
      const id=(W.i+1)*1019+j*7;
      const coat={...h.P.coat,seed:keyToSeed(h.seed,id),
        wear:h.P.coat.wear*rng(.84,1.18)};
      const thick=rng(.0219,.0298);
      strip(l+gap*.49,r-gap*.51,coat,thick*.5-.005,thick,tier===0?.00291:0);
      if(j===0) continue;
      // A recessed spline keeps light out behind the gap between boards. The
      // fascia boards of the dark cabins have no applied half-round beads.
      const tongue={...h.P.reveal,seed:keyToSeed(h.seed,id+3)};
      strip(l-.013,l+.013,tongue,-.0115,.015,0);
      if(h.kind==='cabin'&&j%2===0) continue;
      const w=trimW*rng(.89,1.16);
      const bead={...h.P.fillet,seed:keyToSeed(h.seed,id+5),
        wear:h.P.fillet.wear*rng(.9,1.21)};
      strip(l-w*.5,l+w*.5,bead,.0297,.026+rng(-.0025,.003),
        tier===0?.0038:0);
    }
  }
  function lap(f,h,W,holes) {
    const bottom=h.base-.084,top=h.eave+.057;
    const pitch=h.kind==='cabin'?.227:.14;
    const levels=panels(top-bottom,pitch,h.seed*97+W.i);
    const half=W.length/2,rng=stream(h.seed*948-W.i);
    for(let j=0;j<levels.length-1;j++) {
      const lo=levels[j]+.5*(bottom+top),hi=levels[j+1]+.5*(bottom+top);
      const thick=rng(.029,.036);
      const bevel=h.tier>0?0:.0038;
      const id=keyToSeed(h.seed,307*W.i+5*j);
      const color={...h.P.coat,wear:h.P.coat.wear*rng(.89,1.24),seed:id};
      const run=(a,b,x0,x1)=>{
        const dh=b-a;
        const weather=(p,n,q)=>{
          p[2]+=.013*(hi-p[1])/(hi-lo);
          if(n[2]>.8) return unit([0,.013/(hi-lo),1]);
          return n;
        };
        f.box('wood',[(x1+x0)*.5,(b+a)*.5,.009],[x1-x0,dh+.0023,thick],
          color,bevel,weather);
      };
      cutStrip(lo,hi,-half,half,holes,true,run);
    }
  }
  function sides(f,h,W) {
    const x=W.length*.5,bot=h.base-.077,top=h.eave+.083;
    const trim=h.P.trim;
    for(const sign of [-1,1]) {
      const w=sign>0?.138:.123;
      const stock={...trim,seed:keyToSeed(h.seed,550+sign+W.i*13)};
      const g=f.shift((x-w*.5+.028)*sign,(top+bot)*.5,.046);
      g.box('wood',[0,0,0],[w,top-bot,.05],stock,h.tier>0?0:.0036);
      if(h.tier===0) {
        g.box('wood',[-sign*(w*.5-.011),0,.025],[.011,top-bot-.019,.009],stock,.0026);
      }
    }
    let openings=[[-x,x]];
    if(W.entry) openings=[[-x,W.doorPos-.61],[W.doorPos+.61,x]];
    if(W.bay) openings=[[-x,-.46],[2.64,x]];
    for(const [u,v] of openings) {
      if(v-u<.25) continue;
      f.box('wood',[(u+v)*.5,h.base-.059,.041],[v-u,.067,.072],h.P.trim,.004);
      if(h.tier<2)
        f.box('iron',[(u+v)*.5,h.base-.018,.058],[v-u,.017,.069],h.P.iron,.0019);
    }
  }
  function wall(f,h,W) {
    if(__STAGE__) f.shop.section='wall:1';
    const cuts=apertures(W);
    const horizontal=!W.gable&&!W.isBay&&(h.kind==='cabin'||h.id==='garnet'||h.id==='quay');
    if(horizontal) lap(f,h,W,cuts);
    else vertical(f,h,W,cuts);
    if(__STAGE__) f.shop.section='wall:2';
    sides(f,h,W);
  }
  // Three joined faces of the bay form a half-hexagonal projection, with
  // window openings, suspended lintels, a tapered eave and a deeper base.
  function bay(f,h) {
    const g=f.shift(1.105,0,0);
    const edge=[[-1.536,0],[-.796,1.187],[.796,1.187],[1.536,0]];
    const hBay={...h,seed:h.seed+741,eave:2.962,rise:0,base:h.base,kind:'bay'};
    for(let k=0;k<3;k++) {
      const [x0,z0]=edge[k],[x1,z1]=edge[k+1];
      const length=Math.hypot(x1-x0,z1-z0);
      const face=g.shift(.5*(x0+x1),0,.5*(z0+z1)).yaw(Math.atan2(z0-z1,x1-x0));
      const room={type:'window',x:0,sill:h.base+.771,w:k===1?.992:.818,h:1.351,
        level:0,channel:k,seed:h.seed*13+k+8,heat:k===0?1.075:k===1?.904:.715};
      if(k===0) room.dressing='muslin';
      const W={i:k,gable:false,length,setback:0,entry:false,bay:false,isBay:true,rooms:[room]};
      wall(face,hBay,W);
      Built.windowUnit(face,hBay,room);
      if(__STAGE__) f.shop.section='roof:6';
      face.box('wood',[0,2.872,.072],[length+.058,.134,.119],h.P.soffit,.009);
      face.box('iron',[0,2.996,.183],[length+.139,.045,.183],h.P.iron,.004);
      Built.rubbleCourse(face,hBay,length,0,hBay.base);
      const salts=[
        [[-.167,.739,.296,8,1,.81],[.371,.149,.134,2,0,.32]],
        [[.471,.367,.203,5,3,.674]],
        [[.092,.311,.237,4,2,.53]]
      ];
      Built.iceLine(face.shift(0,3.007,.237),length,43+k,true,.783,null,salts[k]);
    }
    const plane=g.pitch(-Math.PI/2);
    const cover=edge.map(([x,z])=>[x*1.098,-z*1.141]);
    if(__STAGE__) f.shop.section='roof:1';
    plane.prism('roof',cover,3.06,.132,h.P.roof);
    Built.roofPillow(g.shift(0,3.12,.648),3.57,1.76,.294,h.seed+721,{bay:true});
  }
  return {wall,bay};
})());
