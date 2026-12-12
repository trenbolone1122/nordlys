// Two framed pitches and a loaded ridge. Components: 1 individual slates or
// standing seams over a timber deck; 2–5 cornice in 49; 6 eave, bargeboards,
// purlin tails and fascia; 7 folded gutter, spout, wall collars; 8 pendants;
// 9 avalanche rail, stanchions and stops; 10 four-sided stepped flashing.
Object.assign(Built, (() => {
  const {stream,lerp,clamp,keyToSeed,vec:{unit}}=Built;
  function slates(g,h,span,width,seed) {
    const r=stream(seed);
    const n=Math.ceil(span/.265),stride=span/n;
    const across=Math.ceil(width/.337),step=width/across;
    const dark=h.P.roof;
    for(let i=0;i<n;i++) {
      const x=(i+.5)*stride;
      const slope=.021/stride;
      const shingle=g.shift(x,.066,0).roll(-slope);
      const bias=i%2?-.5:0;
      for(let j=0;j<across+(i%2);j++) {
        const start=clamp((j+bias)/across)*width-width*.5;
        const end=clamp((j+1+bias)/across)*width-width*.5;
        const item={...dark,seed:keyToSeed(seed,113*i+j),wear:dark.wear*r(.76,1.32)};
        const depth=end-start-r(.0014,.0041);
        const at=shingle.shift(r(-.009,.006),r(-.004,.005),.5*(start+end));
        const size=[stride+r(.037,.077),r(.018,.028),depth];
        const chip=r(.014,.051),a=r(-.009,.007);
        at.box('roof',[0,0,0],size,item,h.tier===0?.0031:0,(p,n,t)=>{
          if(t[0]>.251&&t[2]>.13) p[0]-=chip;
          else if(t[2]<-.13) p[0]+=a;
          return n;
        });
      }
    }
  }
  function lockSeam(g,h,span,width,seed) {
    const n=Math.ceil(width/.529),pitch=width/n;
    const r=stream(seed);
    for(let i=0;i<n;i++) {
      const z=(i+.5)*pitch-width*.5;
      const item={...h.P.roof,seed:keyToSeed(seed,473+i)};
      const run=g.shift(span*.5,.061+r(-.002,.002),z);
      const high=(p,n,q)=>{
        // A low buckle remains where the pan meets the folded edge.
        const lift=.0024*q[2]*q[0];
        p[1]+=lift;
        return n;
      };
      run.box('roof',[0,0,0],[span+.061,.009,pitch+.001],item,.0018,high);
      const seam=run.shift(0,.013,-pitch*.5);
      seam.box('roof',[0,.0,.0],[span+.041,.026,.007],item,.0017);
      seam.box('roof',[0,.009,-.006],[span+.034,.009,.018],item,.0021);
      if(h.tier===0) {
        seam.box('roof',[0,.006,-.012],[span+.026,.011,.004],item,.0012);
        const tail=run.shift(span*.5,0,0).roll(-1.317);
        tail.box('roof',[.014,0,0],[.042,.009,pitch],item,.0016);
      }
    }
  }
  function covering(g,h,span,d,seed) {
    if(__STAGE__) g.shop.section='roof:1';
    g.box('wood',[span*.5,.016,0],[span+.047,.067,d-.021],h.P.soffit,.004);
    if(h.P.roof.role===1) slates(g,h,span,d,seed);
    else lockSeam(g,h,span,d,seed);
    // A joint flashing covers the last upper courses on both pitches.
    g.box('iron',[.068,.089,0],[.237,.014,d+.034],h.P.iron,.002);
    for(const side of [-1,1])
      g.box('iron',[span*.5,.052,side*d*.5],[span+.013,.048,.033],h.P.iron,.004);
  }
  function barge(g,h,span,d,seed) {
    if(__STAGE__) g.shop.section='roof:6';
    const {trim,soffit}=h.P;
    const straightPurlin={...soffit,seed:keyToSeed(seed,5417)};
    const r=stream(seed+9011);
    const nr=Math.ceil(d/.673);
    const n=Math.ceil(span/.148);
    const length=span/n;
    for(let j=0;j<n;j++) {
      const x=(j+.5)*length;
      const finish={...soffit,seed:keyToSeed(seed,913+j)};
      g.box('wood',[x,-.031,0],[length-r(.0019,.0044),.037,d-.039],finish,h.tier?0:.0028);
    }
    for(let i=0;i<=nr;i++) {
      const z=(i/nr-.5)*(d-.318);
      const batten={...soffit,seed:keyToSeed(seed,558+i)};
      const spar=g.shift(span-.525,-.095,z);
      spar.box('wood',[0,0,0],[.967,.109,.078],batten,h.tier?0:.0057);
      if(h.tier<2) {
        spar.box('wood',[.444,-.053,0],[.094,.072,.092],trim,.006);
        g.box('iron',[span-.098,-.041,z],[.073,.019,.105],h.P.iron,.0016);
      }
    }
    for(const side of [-1,1]) {
      const face=g.shift(0,0,side*d*.5);
      const wood={...trim,seed:keyToSeed(seed,341+side)};
      face.box('wood',[span*.5,-.052,0],[span+.104,.193,.071],wood,.006);
      face.box('wood',[span*.5,.023,side*.039],[span+.136,.072,.043],trim,.0049);
      face.box('wood',[span*.5,-.114,side*.043],[span+.055,.039,.028],wood,.0057);
      if(h.tier===0) {
        const beaded=face.shift(0,-.086,side*.034);
        beaded.pin('wood',[.009,0,0],[span+.023,0,0],.0082,wood,7);
        for(let i=0;i<=n;i+=4) Built.bolt(face,i/n*span,-.058,side*.035,side,.008);
      }
      const count=Math.floor(span/1.27);
      for(let i=0;i<count;i++) {
        const x=(i+.5)*span/count,z=-side*.271;
        face.box('wood',[x,-.117,z],[.128,.165,.473],straightPurlin,.006);
        if(h.tier<2)
          face.box('wood',[x,-.163,z*.21],[.153,.089,.041],wood,.005);
      }
    }
    const fascia=g.shift(span,0,0);
    fascia.box('wood',[-.021,-.061,0],[.05,.208,d+.071],trim,.0052);
    fascia.box('wood',[.006,-.098,0],[.031,.095,d+.101],trim,.0053);
    fascia.box('iron',[.018,.015,0],[.038,.065,d+.086],h.P.iron,.003);
  }
  function trough(f,h,span,side,seed) {
    if(__STAGE__) f.shop.section='roof:7';
    const stock=h.P.iron;
    const zinc={...stock,role:3,ink:0x665f5a};
    const r=stream(seed+381);
    const radius=r(.064,.081);
    const lip=.013;
    // f is upright at the eave, x along the eave and Z outside the house.
    const sagX=r(-.24,.29)*span;
    const flex=x=>-.017*sq((x-sagX)/span)-.008*Math.sin(x*4.28+seed);
    const sq=x=>x*x;
    const arc=(a,t,sign)=>{
      const x=(t-.5)*span;
      const rho=radius-.006*sign;
      return [x,flex(x)-rho*Math.sin(a),rho*Math.cos(a)];
    };
    const wall=f.shift(0,-.046,.011);
    const n=Math.max(7,Math.round(span/.237));
    for(const sign of [-1,1]) {
      wall.grid('iron',n,h.tier?6:12,(u,v)=>arc(Math.PI*v,u,sign),stock,
        {size:[span,radius,2*radius],flip:sign===1});
      const line=Array.from({length:n+1},(_,i)=>arc(sign>0?0:Math.PI,i/n,0));
      wall.pipe('iron',line,.0085,zinc,7);
    }
    for(const sign of [-1,1]) {
      const x=span*.5*sign;
      const plate=wall.shift(x,flex(x),0).yaw(sign*Math.PI*.5);
      const outline=Array.from({length:13},(_,j)=>[-radius*Math.cos(Math.PI*j/12),
        -radius*Math.sin(Math.PI*j/12)]);
      plate.prism('iron',outline,0,lip,stock);
    }
    const hangers=Math.floor(span/.566);
    for(let i=0;i<=hangers;i++) {
      const x=(i/hangers-.5)*(span-.239);
      const strap=wall.shift(x,flex(x),0);
      const outline=[[0,.062,-.092],[0,-.023,-.087]];
      for(let j=1;j<=8;j++) {
        const b=Math.PI*(1-j*.12);
        outline.push([0,-(radius+.006)*Math.sin(b),(radius+.006)*Math.cos(b)]);
      }
      strap.pipe('iron',outline,.0082,zinc,h.tier?5:7,{axis:[1,0,0]});
      if(h.tier===0) Built.bolt(strap,0,.031,-.086,1,.0061);
    }
    wall.cap([0,-.032,0],span-.057,.128,.069,{nu:n,nv:4,slump:.156});
    const end=side>0?1:-1;
    const x=end*(h.d*.5-.244),height=wall.o[1]-h.y;
    const p=wall.shift(x,flex(x),0);
    const reach=.463;
    const line=[[0,-.056,0],[0,-.123,0],[0,-.183,-.012],
      [0,-.227,-.047],[0,-.493,-reach+.071],[0,-.554,-reach+.019],
      [0,-.613,-reach],[0,-height+.481,-reach],[0,-height+.36,-reach],
      [0,-height+.31,-reach+.013],[0,-height+.277,-reach+.049],
      [0,-height+.24,-reach+.161],[0,-height+.201,-reach+.228]];
    p.pipe('iron',line,.0473,stock,h.tier?8:13,{axis:[1,0,0],caps:false});
    p.pin('iron',[0,-.109,0],[0,-.059,0],.052,stock,11,.069);
    const brackets=Math.max(1,Math.round((height-1.)/1.46));
    for(let i=0;i<=brackets;i++) {
      const y=-.771-(height-1.33)*i/brackets;
      p.pin('iron',[0,y-.026,-reach],[0,y+.026,-reach],.0529,zinc,11);
      p.box('iron',[0,y,-reach-.061],[.034,.041,.102],stock,.0046);
      if(!h.tier) Built.bolt(p,0,y,-reach+.051,1,.0088);
    }
    const mouth=length=>line[line.length-length];
    const a=mouth(2),b=mouth(1);
    const cuff=p.align(a,b,[1,0,0]);
    cuff.lathe('iron',[[.058,.048],[.061,.053],[.076,.053],[.079,.046]],zinc,11,false);
    const pour=p.shift(...b);
    if(h.tier===0) {
      const top=p.point(b);
      const gap=top[1]-Land.height(top[0],top[2]);
      if(gap>.064) {
        Built.pendant(pour.shift(0,-.012,.021),Math.min(.168,gap+.007),.014,seed+11);
        pour.cap([.01,-gap-.007,.02],.173,.224,.071,{nu:6,nv:5});
      }
    }
    // Meltwater bleeds through the rolled seam of the trough. Roots sit
    // slightly INSIDE the channel, following its sag even at the high end.
    // The hanging axes stay vertical rather than following the roof normal.
    const drip=(x,z,y)=>{
      const a=clamp(.66-6.1*z,.21,1.25);
      const fill=radius-.011-y*.19;
      return wall.shift(x,flex(x)-fill*Math.sin(a),fill*Math.cos(a));
    };
    const dense=h.kind==='grey'||h.kind==='cream'||h.kind==='long';
    const wide=h.id==='lantern'&&side===1;
    // The seam over the return has parted along a complete bracket bay.
    // The second section is over the bay roof: its fall is limited by the
    // warm air escaping the lead apron. The centre of the gutter stays dry.
    // [station, length of leak, maximum fall, stems, dominant, coalescence].
    const breaches=wide?[
      [-4.213,1.113,1.03,8,1,.976],
      [-3.511,.169,.285,2,1,.55],
      [.329,.627,.503,5,2,.846],
      [1.027,.283,.318,3,0,.441],
      [3.937,.359,.298,4,2,.572]
    ]:null;
    Built.iceLine(wall,span-.064,seed+539,dense,h.id==='low'?.578:1,drip,breaches);
  }
  function guard(g,h,span,d,seed) {
    if(__STAGE__) g.shop.section='roof:9';
    const r=stream(seed);
    const x=span-r(.416,.612);
    const guard=g.shift(x,.076,0);
    const len=d-.403;
    const n=Math.floor(len/r(.72,1.12));
    const iron=h.P.iron;
    const count=h.kind==='long'?1:2;
    for(let k=0;k<count;k++) {
      const y=.16+.12*k;
      const a=[0,y,-len*.5],b=[0,y,len*.5];
      guard.pin('iron',a,b,.0197,iron,h.tier?6:10);
      guard.cap([0,y+.012,0],.059,len+.041,.034,{nu:4,nv:n*3,slump:.13});
    }
    for(let i=0;i<=n;i++) {
      const end=guard.shift(0,0,(i/n-.5)*(len-.209));
      const height=.169+(count-1)*.12;
      end.box('iron',[0,height*.5,0],[.037,height+.041,.029],iron,.004);
      end.box('iron',[.003,.008,0],[.197,.016,.075],iron,.0035);
      end.bar('iron',[.089,.003,0],[.0,.144,0],.018,.029,iron,.003);
      if(h.tier===0)
        end.pin('iron',[-.078,.009,0],[-.078,.031,0],.013,iron,6);
    }
    // The cornice is measured on the same slates at local y = .088.
    // Give the slab the actual rail surface, not just the roof span.
    return {x,len,crown:.076+.16+.12*(count-1)+.0197-.088};
  }
  function flashing(f,h,slope) {
    if(__STAGE__) f.shop.section='roof:10';
    const {x,z,w,d}=h.stack;
    const pitch=Math.tan(slope);
    const ridge=h.eave+h.rise;
    const stock={...h.P.iron,role:3,ink:0x626366};
    const height=x=>ridge-pitch*Math.abs(x)+.091;
    // Step flashing dies into the pitch instead of continuing straight
    // through it. The overlapping vertical pieces follow the brick joints.
    for(const side of [-1,1]) {
      const X=x+side*w*.5;
      const apron=f.shift(X,height(X),z);
      apron.box('iron',[0,.198,0],[.031,.457,d+.057],stock,.0042);
      apron.box('iron',[side*.011,.405,0],[.034,.031,d+.066],stock,.0031);
      const angle=-Math.sign(X)*slope;
      apron.roll(angle).box('iron',[side*.117,0,0],[.259,.019,d+.164],stock,.002);
      const n=Math.ceil(w/.14);
      for(let i=0;i<n;i++) {
        const x0=x+(i/n-.5)*w,x1=x0+w/n;
        const z0=z+side*(d*.5+.012);
        const low=Math.min(height(x0),height(x1))-.018;
        const high=Math.ceil((Math.max(height(x0),height(x1))+.361)/.082)*.082;
        const plate=f.shift((x0+x1)*.5,low,z0+side*.00123*i);
        const delta=high-low;
        plate.box('iron',[0,delta*.5,0],[w/n+.013,delta,.014],stock,.0016);
        plate.box('iron',[0,delta-.008,side*.007],[w/n+.026,.029,.02],stock,.0024);
        const angle=-Math.sign(x0+x1)*slope;
        plate.roll(angle).box('iron',[0,.046,.077*side],[w/n*1.32,.016,.181],stock,.0032);
        if(h.tier===0) Built.bolt(plate,0,delta-.064,.008*side,side,.0064);
      }
    }
  }
  function roof(f,h) {
    const half=h.w*.5;
    const slope=Math.atan2(h.rise,half);
    const span=(half+.457)/Math.cos(slope);
    const width=h.d+.837;
    for(const side of [-1,1]) {
      const seed=h.seed*973+side*41;
      const g=f.shift(0,h.eave+h.rise,0).yaw(side>0?0:Math.PI).roll(-slope);
      covering(g,h,span,width,seed+17);
      barge(g,h,span,width,seed+2);
      const stop=guard(g,h,span,width,seed+9);
      const widthSnow=span+.115;
      Built.roofPillow(g.shift(widthSnow*.5,.088,0),widthSnow,width+.163,h.pack,seed+49,
        {side,ridge:h.seed,stack:h.stack,stop,release:h.id==='low'?.095:h.id==='lantern'?.41:1,
          sheet:h.P.roof.role===2?{width,end:span-widthSnow*.5,iron:h.P.iron}:null});
      const gutter=g.shift(span,0,0).roll(slope).yaw(Math.PI*.5).shift(0,0,.104);
      trough(gutter,h,width+.121,side,seed);
    }
    flashing(f,h,slope);
    Built.chimney(f,h);
  }
  function house(f,h) {
    Built.foundation(f,h);
    for(const W of h.walls) {
      const face=f.yaw(W.i*Math.PI*.5).shift(0,0,W.setback);
      Built.wall(face,h,W);
      for(const room of W.rooms) {
        if(room.type==='window') Built.windowUnit(face,h,room);
        else Built.doorUnit(face,h,room);
      }
      if(W.entry) Built.porch(face,h,W);
      if(W.bay) Built.bay(face,h);
    }
    roof(f,h);
  }
  return {house,roof};
})());
