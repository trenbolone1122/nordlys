// A touring sled left warm in the snow. Local +Z runs from the nose to the
// load; local X is transverse, the camera passes the negative X side. This is
// one permanent object. Indices on the development bench:
//  1 Rubber belt with open drive windows.  2 Alternating lugs and clips.
//  3 Slides and axle.  4 Sprockets and idlers.  5 Swing arms and rear damper.
//  6 Skis, keels, runners and handles.  7 Wishbones, spindles and tie rods.
//  8 Loaded front springs.  9 Folded tunnel and rivets. 10 Punched boards.
// 11 Undertray, skid plate and bumper. 12 Enamel cowling. 13 Fairing halves.
// 14 Vent meshes, louvres and latches. 15 Thermoformed windscreen.
// 16 Reflectors, lamp projectors, bulb and cover. 17 Ribbed stop lamp.
// 18 Steering, guards and slack hoses. 19 Instrument. 20 Quilted saddle.
// 21 Carrier and flexible flap. 22 Tied load, shovel and coiled rope.
// 23 Exhaust. 24 Trapped powder. 25 Thaw drops. 26 Ice and pendant fringe.
// 27 Control ferrules, backing shoes and weatherproof bulkhead feed-throughs.
// Surface and optical studies: 63_finishes + 64_optics. Heat, light transport
// in the air, and the cut in the terrain are separate world systems.
Built.Sled=(()=>{
  const {Workshop,finish,vec:{add,mul,mad,unit,sub,len},turn,clamp}=Built;
  const {cos,sin,PI}=Math;
  const A={
    // role, abrasion, heat and exposure to airborne rime.
    iron:finish(0x7a8587,0,.71,.08,.64),
    satin:finish(0xc8cecc,1,.57,.09,.78),
    chrome:finish(0xe6edf0,2,.34,.04,.56),
    hot:finish(0xc9c6ba,3,.61,.88,.18),
    tie:finish(0x222931,4,.39,.2,.47),
    bore:finish(0x131920,5,.64,.1,.26),
    gold:finish(0xd9a05a,0,.46,.14,.78),
    bronze:finish(0x88553b,1,.77,.41,.52),
    blue:finish(0x335d70,0,.51,.1,.75),
    dial:finish(0x18222b,1,.21,.14,.41),
    cast:finish(0x9ea8a9,0,.71,.08,.86),
    dark:finish(0x3e484f,1,.69,.1,.75),
    rim:finish(0x566068,2,.5,.14,.65),
    white:finish(0xd7dcca,3,.41,.46,.53),
    red:finish(0xc43526,0,.53,.95,.23),
    ruby:finish(0x9d291e,1,.7,.39,.62),
    fire:finish(0xd65727,1,.41,.08,.77),
    ink:finish(0x1f3941,2,.73,.45,.43),
    black:finish(0x191e22,0,.54,.12,.69),
    basalt:finish(0x31383d,1,.78,.24,.56),
    blackGrip:finish(0x12191b,2,.47,.24,.52),
    ski:finish(0x20252a,3,.95,.02,.87),
    fibre:finish(0x292f33,4,.57,.37,.27),
    track:finish(0x181c1f,1,.77,.04,.91),
    lug:finish(0x1e2325,2,.95,.04,.92),
    gum:finish(0x202326,3,.51,.23,.64),
    tyre:finish(0x14191b,4,.53,.06,.74),
    pad:finish(0x292c2f,0,.39,.28,.44),
    leather:finish(0x222529,1,.51,.15,.57),
    bolster:finish(0x333638,2,.41,.18,.63),
    welt:finish(0xb13d22,3,.47,.08,.76),
    sand:finish(0xdfbc83,1,.66,.1,.73),
    strap:finish(0x242932,2,.71,.09,.58),
    cord:finish(0xc69345,3,.72,.08,.71),
    cordB:finish(0x315c62,3,.75,.07,.78)
  };
  const mark=(g,i)=>{if(__STAGE__) g.shop.section='sled:'+i;};
  const span=(n,fn)=>Array.from({length:n+1},(_,k)=>fn(k/n,k));
  const sides=[-1,1];
  const circle=(r,along=0,n=28,a0=0,a1=turn)=>span(n,t=>{
    const a=a0+(a1-a0)*t;
    return [r*cos(a),along,-r*sin(a)];
  });
  // Non-uniform centre curves; a tight corner must not force the next tube
  // through the fairing. Each fillet is cut from its two actual edge lengths.
  function round(points,r=.022,subdiv=5) {
    const out=[points[0]];
    for(let i=1;i<points.length-1;i++) {
      const a=points[i-1],p=points[i],b=points[i+1];
      const from=sub(a,p),to=sub(b,p);
      const d=Math.min(.467*len(from),.467*len(to),Array.isArray(r)?r[i-1]:r);
      const left=mad(p,unit(from),d),right=mad(p,unit(to),d);
      for(let j=0;j<=subdiv;j++) {
        const f=j/subdiv;
        out.push(add(mul(left,(1-f)**2),mad(mul(p,2*(1-f)*f),right,f*f)));
      }
    }
    out.push(points.at(-1));
    return out;
  }
  function bend(g,kind,points,r,item,cut=.024,n=10,subdiv=5) {
    g.pipe(kind,round(points,cut,subdiv),r,item,n);
  }
  function tube(g,kind,profile,finish,n=32) {
    // A hollow turning. Unlike a capped cylinder it can be threaded over an
    // axle, or used to model the inside of a rolled stainless exhaust pipe.
    const rings=profile.concat([profile[0]]);
    const ys=profile.map(q=>q[0]),rs=profile.map(q=>q[1]);
    const diameter=2*Math.max(...rs),height=Math.max(...ys)-Math.min(...ys);
    g.grid(kind,n,rings.length-1,(u,t,i,j)=>{
      const a=u*turn,[h,r]=rings[j];
      return [cos(a)*r,h,-sin(a)*r];
    },finish,{wrapU:true,wrapV:true,size:[diameter,height,diameter]});
  }
  function band(g,kind,y,inner,outer,w,item,n=32) {
    const m=Math.min(.0019,.25*(outer-inner),w*.166);
    tube(g,kind,[[y,outer-m],[y+m,outer],[y+w-m,outer],[y+w,outer-m],
      [y+w,inner+m],[y+w-m,inner],[y+m,inner],[y,inner+m]],item,n);
  }
  function fastener(g,p,axis,r=.0061,type=0,paint=A.satin) {
    const q=g.align(p,add(p,axis));
    const h=type===2?.41:.73;
    if(type!==2) q.lathe('bright',[[-.24*r,1.45*r],[.11*r,1.39*r],[.19*r,1.24*r]],A.iron,12);
    if(type===2) {
      q.lathe('bright',[[-.21*r,r],[.07*r,r],[.33*r,.72*r],[h*r,.41*r]],paint,9);
      q.pin('bright',[0,h*r-.0004,0],[0,h*r+.00018,0],.22*r,A.bore,7);
    } else {
      q.lathe('bright',[[.113*r,r],[h*r,r],[(h+.12)*r,.84*r]],paint,type?10:6);
      if(type===1) q.pin('bright',[0,h*r,0],[0,(h+.14)*r,0],.44*r,A.bore,6);
    }
  }
  // Eye of a loaded damper. The elastomer bush is separate from the keeper.
  function bearing(g,x,y,z,d,w,material=A.cast) {
    const axis=g.shift(x,y,z).roll(-PI*.5);
    band(axis,'cast-alloy',-w*.5,d*.52,d,w,material,20);
    axis.pin('tyre',[0,-w*.53,0],[0,w*.53,0],d*.57,A.gum,16);
    axis.pin('bright',[0,-w*.578,0],[0,w*.578,0],d*.34,A.satin,14);
    for(const side of sides) fastener(g,[x+side*w*.578,y,z],[side,0,0],d*.333,0);
  }
  function spring(g,a,b,coils,wire,radius,colour=A.fire) {
    const n=Math.ceil(coils*33);
    // The end turn beds flat against its seat. Interior pitch is solved from
    // the compressed eye-to-eye distance rather than scaling the wire itself.
    const length=b-a;
    const seats=wire*2*coils/length;
    const phase=t=>t-(1-clamp(seats))*sin(turn*t)/turn*.93;
    const points=span(n,t=>{
      const angle=t*turn*coils;
      return [radius*cos(angle),a+length*phase(t),-radius*sin(angle)];
    });
    g.pipe('bonnet',points,wire,colour,10);
  }
  function strut(g,a,b,r,coils,winding) {
    const L=len(sub(b,a)), f=g.align(a,b,[1,0,0]);
    for(const [x,y,z] of [a,b]) bearing(g,x,y,z,r*.57,r*1.04,A.dark);
    const stop=L*.22;
    f.lathe('bright',[[.009,r*.22],[.034,r*.239],[L*.773,r*.239]],A.chrome,22);
    f.lathe('tyre',[[.039,r*.4],[.043,r*.441],[.063,r*.417],[.066,r*.31]],A.gum,18);
    const can=f.shift(0,L*.491,0);
    can.lathe('dye-alloy',[[0,r*.44],[.006,r*.583],[L*.403,r*.592],
      [L*.44,r*.51],[L*.49,r*.39]],A.gold,28);
    for(let k=0;k<6;k++) band(can,'bright',.008+k*.0031,r*.564,r*.622,.00183,A.iron,18);
    const high=L-.056;
    for(const y of [stop,high]) {
      band(f,'dye-alloy',y-.007,r*.22,r*1.16,.012,A.bronze);
      band(f,'bright',y+.002,r*.219,r*1.173,.0039,A.satin);
    }
    spring(f,stop+.009,high-.009,coils,.141*r,r,winding);
    band(f,'tyre',L*.796,r*.551,r*.69,.021,A.gum);
    return f;
  }
  // Snow tamped onto a receiving face. The contact chart is supplied by
  // the part itself; on a runner it curves with the shovel and on a cleat
  // it follows the mould draft. x is transverse, z is measured down the
  // seam. Both ends, the undercut and the necks between the lobes enter
  // the stock. Even the loose grains are centred *on* this new surface.
  function accrete(g,field,width,depth,lift,seed,opts={}) {
    const r=Built.stream(seed);
    const drops=opts.ice?'plug':'snow';
    const knots=r.int(2,6);
    const theta=r(0,turn),start=r(.17,.68);
    const slip=r(-.238,.279),lean=r(-.17,.14),curl=r(-.21,.213);
    const dense=opts.ice?.47:.72;
    const bite=Math.min(.0039,.27*lift);
    function profile(u,v) {
      const a=u*turn;
      const z=v*2-1;
      const s=sin(a),c=cos(a);
      const wave=cos(v*turn*knots+theta);
      const torn=.174*sin(3*a+13*v+theta)+.109*cos(5*a-21*v)
        +.073*cos(23*v+2*a+4*start)+.057*sin(7*a+37*v);
      const foot=sin(PI*v);
      // Blunt windward head, scoured tail and a succession of arches at
      // the compression front. No plane of identical circular cuts.
      const neck=Math.pow(foot,.39+.42*v)*(.807+.173*wave+.112*sin(8*v+theta));
      const h=neck*(1+torn);
      const x=width*(h*c+(.137*wave+slip*z+.139*sin(11*v))*foot);
      const exposed=s>0?s*lift*(.864+lean*z):s*lift*dense;
      const y=exposed*h-bite*(1-.48*h)+.11*lift*foot*wave;
      const along=depth*(z+curl*x/width+.037*h*sin(3*a+theta));
      return field(x,y,along);
    }
    const n=opts.n||Math.min(79,Math.max(17,Math.ceil(depth/.0023)));
    const shell={wrapU:true,flip:!!opts.flip,size:[width*2,lift*1.6,2*depth]};
    if(opts.ice) {
      // Tangent to the path *through* the deposit. The crease of the toe
      // rail and the curved lip of a punched hole need different normals at
      // exit. Neither one is a vertical pendant. Use the stock channel to
      // carry the spine in vehicle space, one direction per closed ring.
      const centre=v=>{
        const z=v*2-1,foot=sin(PI*v),wave=cos(v*turn*knots+theta);
        const x=width*(.137*wave+slip*z+.139*sin(11*v))*foot;
        return field(x,-bite+.11*lift*foot*wave,depth*(z+curl*x/width));
      };
      const path=span(n,centre);
      const spine=path.map((p,i)=>{
        const tangent=sub(path[i+1]||p,path[i-1]||p);
        return len(tangent)>.000001?unit(g.vector(tangent)):g.z;
      });
      shell.cut=(u,v)=>spine[Math.round(v*n)];
    }
    g.grid(drops,opts.sides||15,n,profile,undefined,shell);
    for(let i=0;i<(opts.crumbs??8);i++) {
      const p=profile(r(.017,.485),r(.127,.886));
      const t=r(.103,.284)*Math.min(width,lift,depth);
      const phase=r(0,turn);
      const thick=r(.847,1.331);
      g.ellipsoid(r()<.09?'ice':'snow',p,[t*thick,t,t*r(.931,1.74)],undefined,8,5,
        (x,y,z)=>1+.19*sin(4*x-6*y+5*z+phase)+.073*cos(6*z+3*y-5*x));
    }
    return profile;
  }
  const S={A,mark,span,sides,circle,round,bend,band,tube,fastener,bearing,spring,strut,accrete};
  let body,controls;
  function idle(t) {
    if(!body) return;
    // Only flexible mounts displace. The runners, track, axle and snow
    // contacts do not move even at sub-frame samples.
    const cycle=turn*16.43*t+.071*sin(t*6.073)+.095*sin(t*1.71);
    const piston=sin(cycle)+.18*sin(2*cycle+.532);
    const rocking=cos(cycle-.38)+.19*cos(.5*cycle+1.43);
    const load=.873+.127*cos(2.46*t);
    body.position.set(.000136*rocking,.000324*piston*load,.000122*sin(cycle+.5));
    body.rotation.set(.000238*piston,.000164*rocking,.000307*rocking);
    controls.position.set(.00021*sin(cycle-.6),.000328*rocking,0);
    controls.rotation.set(.000423*rocking,.000254*piston,.000217*piston);
  }
  function assemble(scene) {
    const {x,z,yaw}=N.sled;
    const y=Land.grade(x,z)-.055;
    const root=new THREE.Group();
    root.name='Parked touring sled';
    root.position.set(x,y,z);
    root.rotation.y=yaw;
    const mechanical=new Workshop('Loaded tracks',635189);
    const sprung=new Workshop('Suspended bodywork',593137);
    const handle=new Workshop('Steering column',638871);
    const g=mechanical.frame(), frame=sprung.frame(), hand=handle.frame();
    const global=mechanical.frame([x,y,z],yaw);
    S.finishes();
    S.optics();
    S.undercarriage(g);
    S.tunnel(g);
    S.bonnet(frame);
    S.tour(frame,hand);
    const lamps=S.lighting(frame);
    N.light({kind:'head',p:global.xyz(...lamps.nose),dir:global.normal(0,-.151,-1),
      color:0xffecd1,power:14.8,range:26.2,width:.286,height:.098});
    N.light({kind:'tail',p:global.xyz(...lamps.stop),dir:global.normal(0,-.21,1),
      color:0xff2912,power:.71,range:4.7,width:.193,height:.066});
    N.sledFx({hood:S.vents.map(p=>global.xyz(...p)),exhaust:global.xyz(...S.end)});
    mechanical.join(root);
    body=sprung.join(root);
    controls=handle.join(body);
    if(__STAGE__) {
      root.userData.built=true;
      S.study={root,global};
    }
    scene.add(root);
    idle(0);
  }
  if(!(__STAGE__&&N.q.has('noSled'))) {
    Built.sled=assemble;
    Built.sledPose=idle;
  }
  return S;
})();
