// Windscreen mould, retaining strip, lens carriers, projector bowls,
// concentric bezels and fluted front and rear covers. The physical emitters
// face outwards; a point in front of each housing feeds the shadow projector.
((S)=>{
  const {A,mark,span,sides,band,bend,fastener}=S;
  const {turn,lerp,ease,stream,finish,vec:{interp}}=Built;
  const {cos,sin,abs,PI}=Math;
  const white=finish(0xffedd1,3,.093,.0042,.513);
  const amber=finish(0xffbe61,2,.091,.0032,.473);
  const flash=finish(0xffefd9,4,.024,.018,1.671);
  const red=finish(0xff311a,5,.081,.0042,.612);
  const glow=finish(0xffe9bc,3,0,0,3.11);
  const brow=finish(0xffda93,3,0,0,1.91);
  const stop=finish(0xff2517,4,0,0,2.91);
  function screen(u,v,d=0) {
    const q=2*u-1,edge=abs(q);
    const side=ease(.531,1.,edge);
    const base=.858-.119*edge**1.72-.126*side;
    const top=1.348-.081*edge**2-.232*side;
    const w=.369-.071*v**1.24+.013*sin(PI*v);
    const r=.284*edge**2.13+.132*side;
    // The top wings stand ahead of the grips' full steering envelope. Their
    // lower edge still seats on the side panels behind the latch bosses.
    const front=-.66+.352*v-.046*sin(PI*v);
    // Cold spring-back from the pressing die. The low-frequency twist is
    // in the mould, so the seal, the bezel and both sheets follow it.
    const hoop=.00261*sin(4.73*PI*q+2.137*v)+.00318*sin(9.37*v-2.88*q);
    const z=front+r*(1.043-.875*v)+.007*edge*v+hoop*sin(PI*v);
    return [q*w,lerp(base,top,v),z+d];
  }
  // Quiet-air wings deflect the snow around the grip guards. A separate
  // cold-bent return sits on two swivel blocks at the edge of the tall
  // screen. A lightly metallised outer film rejects glare from the snow.
  // Each side is a solid (including edge faces and a rolled perimeter).
  function returnWing(g,side) {
    const d=.00355;
    const shade=finish(0x8eabab,1.385,.29,d,.71);
    const mould=(u,v,t=0)=>{
      const x=.367-.039*v+u*(.143+.047*sin(PI*v)+.014*v);
      const bottom=.783+.078*u**2.7;
      const top=1.059+.051*sin(PI*(u+.047))-.078*u*u;
      const y=lerp(bottom,top,v);
      const a=x-.355,b=y-.79;
      const turn=.098*a+2.89*a*a+.016*a*b;
      const bow=.219*b+1.113*b*b;
      const z=-.198-turn-bow+.00063*sin(46*a-7.83*b);
      // Offset perpendicular to the midsurface. A simple z shift would
      // leave half the specified edge thickness at the outer corner.
      const nx=side*(.098+5.78*a+.016*b-.02898*cos(46*a-7.83*b));
      const ny=.219+2.226*b+.016*a+.004933*cos(46*a-7.83*b);
      const h=d*t/Math.hypot(nx,ny,1);
      return [side*x+nx*h,y+ny*h,z+h];
    };
    const size=[.195,.289,d];
    for(const k of [0,1]) {
      g.grid('mica',46,54,(u,v)=>mould(u,v,k),shade,
        {size,flip:(side<0)!==(k===0)});
      g.grid('mica',46,2,(u,t)=>mould(u,k,t),shade,
        {size,flip:(side<0)!==(k===1)});
      g.grid('mica',2,54,(t,v)=>mould(k,v,t),shade,
        {size,flip:(side<0)!==(k===1)});
      g.pipe('tyre',span(47,u=>mould(u,k,.41)),k?.0039:.006,A.blackGrip,7);
      g.pipe('nylon',span(57,v=>mould(k,v,.43)),k?.0034:.0068,A.basalt,7);
    }
    for(const [base,wing] of [[.469,.136],[.882,.728]]) {
      const socket=screen(side>0?.998:.002,base,.002);
      const heel=mould(.034,wing,.5);
      const pad=mould(.089,wing,.32);
      const joint=interp(socket,heel,.49);
      const tee=g.shift(...joint);
      tee.pin('bright',[0,-.027,0],[0,.027,0],.0098,A.chrome,12);
      for(const h of [-.013,.013])
        band(tee,'dye-alloy',h-.009,.009,.014,.018,A.blue,14);
      g.bar('cast-alloy',socket,joint,.019,.017,A.dark,.003);
      g.bar('cast-alloy',joint,pad,.017,.017,A.dark,.003);
      for(const p of [socket,pad]) {
        g.ellipsoid('tyre',p,[.012,.015,.013],A.gum,12,8);
        fastener(g,[p[0]+.0081*side,p[1],p[2]+.0071],[side,.28,1],.0059,1);
      }
    }
  }
  function windshield(g) {
    mark(g,15);
    const gauge=.0041;
    const shield=finish(0xbecfcd,1,.24,gauge,.53);
    for(const k of [0,1]) {
      g.grid('mica',73,41,(u,t)=>screen(u,t,gauge*k),shield,
        {size:[.738,.53,gauge],flip:k===0});
      g.grid('mica',73,1,(u,t)=>screen(u,k,gauge*t),shield,{size:[.738,gauge,gauge],flip:k>0});
      g.grid('mica',1,41,(u,t)=>screen(k,t,gauge*u),shield,{size:[gauge,.53,gauge],flip:k>0});
      g.pipe('tyre',span(47,t=>screen(k,t,gauge*.57)),.0049,A.blackGrip,8);
    }
    const edge=span(88,t=>screen(t,1,.0024));
    g.pipe('nylon',edge,.0056,A.basalt,9);
    const bottom=span(82,t=>screen(t,.011,.0015));
    g.pipe('tyre',bottom,.0188,A.gum,11);
    // Sealed black reveal sitting on the same mould-line as the panel.
    const reveal=u=>.147+.133*(2*u-1)**4+.025*cos(4*PI*u);
    for(const k of [0,1]) {
      g.grid('nylon',89,11,(u,t)=>screen(u,t*reveal(u),k?.008:-.004),A.black,
        {size:[.738,.103,.012],flip:k===0});
    }
    const rim=span(104,u=>screen(u,reveal(u)-.009,-.005));
    g.pipe('dye-alloy',rim,.0057,A.blue,9);
    for(const side of sides) {
      const x=side*.211;
      const under=[x,.811,-.308];
      const above=screen(.5+side*.426,.32,.009);
      g.bar('cast-alloy',under,above,.032,.016,A.dark,.0054);
      g.ellipsoid('tyre',above,[.026,.028,.018],A.gum,13,8);
      const anchor=screen(.5+side*.426,.32,-.006);
      fastener(g,anchor,[side,0,-1],.0098,1);
      returnWing(g,side);
    }
    for(let i=-4;i<=4;i++) {
      const p=screen(.5+i*.117,.106,-.009);
      fastener(g,p,[i*.271,.71,-1],.0074,1);
    }
    mark(g,24);
    const r=stream(748733);
    for(let j=0;j<101;j++) {
      const t=r(.014,.984);
      const p=screen(t,j%3?.014:reveal(t)-.005,-.007);
      const x=.0028+.009*r()**2;
      g.ellipsoid('snow',p,[x*1.73,x,x*.931],undefined,10,6,
        (x,y,z)=>1+.138*sin(7*x-4*y+7*z));
    }
  }
  function projector(g,side) {
    const optic=g.shift(.105*side,.677,-1.115).pitch(-PI*.5-.079);
    const ref=finish(0xd9e0e6,2,.253,.521,.13);
    // The inner reflecting shell is an actual paraboloid, opening outwards
    // from a ceramic base. The lamp capsule sits at its focus.
    const focus=.0192,inner=.014,outer=.0729;
    const bowlPoint=(u,t)=>{
      const radius=lerp(inner,outer,t);
      const theta=turn*u;
      const flute=.000871*cos(18*theta)*t;
      return [radius*cos(theta),.0117+radius*radius/(4*focus)+flute,-radius*sin(theta)];
    };
    optic.grid('bright',72,21,bowlPoint,ref,{wrapU:true,size:[.146,.076,.146],flip:true});
    optic.lathe('nylon',[[.002,.048],[.019,.055],[.054,.069],[.086,.08]],A.black,28,false);
    optic.pin('bright',[0,.008,0],[0,.034,0],.015,A.chrome,20);
    optic.ellipsoid('marker',[0,.043,0],[.012,.02,.012],glow,24,16);
    for(const k of sides)
      optic.pin('bright',[k*.0058,.022,0],[k*.0058,.047,0],.0012,A.satin,9);
    for(const y of [.075,.087,.099])
      band(optic,'bright',y,.066,.077,.006,ref,42);
    band(optic,'dye-alloy',.081,.063,.065,.022,A.blue,37);
    band(optic,'nylon',.089,.042,.052,.012,A.blackGrip,36);
    const fresnel=(u,t)=>{
      const a=u*turn;
      const r=.0465*(1-t*.9997);
      const bulge=.0892+.024*Math.sqrt(1-(r/.0483)**2);
      return [r*cos(a),bulge,-r*sin(a)];
    };
    optic.grid('optic',53,19,fresnel,flash,{size:[.093,.023,.093],wrapU:true});
    optic.grid('optic',53,3,(u,t)=>[.0465*(1-t)*cos(turn*u),.084,-.0465*(1-t)*sin(turn*u)],flash,
      {size:[.093,.004,.093],wrapU:true,flip:true});
    for(let j=0;j<24;j++) {
      const tooth=optic.yaw(turn*j/24);
      tooth.box('marker',[.059,.089,0],[.009,.002,.0056],brow,.00072);
    }
  }
  function head(g) {
    mark(g,16);
    const wrap=(u,t,d=0)=>{
      const k=2*u-1,w=2*t-1;
      const x=k*.247;
      const y=.675+.044*k*k+w*(.087-.053*abs(k)**3);
      const z=-1.265+.107*k*k+.024*w*w+.013*w+d;
      return [x,y,z];
    };
    const back=(u,t)=>[.489*(u-.5),.573+.198*t,-1.083+.029*(2*u-1)**2];
    g.grid('nylon',32,11,back,A.blackGrip,{size:[.489,.197,.02]});
    const feet=(u,t)=>{
      // The sloping vibration isolator beds into the crown of the hood.
      const h=abs(2*u-1);
      return [.486*(u-.5),.599-t*(.105+.066*h),-1.079+.028*h*h-.008*t];
    };
    g.grid('tyre',32,6,feet,A.gum,{size:[.486,.15,.011],flip:true});
    for(const side of sides) {
      const flange=g.shift(side*.166,.67,-1.064).yaw(-side*.115);
      flange.box('nylon',[0,.001,0],[.053,.189,.014],A.black,.0056);
      for(const y of [-.071,.074])
        fastener(flange,[0,y,.007],[0,0,1],.0069,1);
      bend(g,'nylon',[[side*.217,.584,-1.051],[side*.211,.706,-1.051],
        [side*.146,.717,-1.067],[side*.049,.705,-1.079]],.0047,A.basalt,.017,9);
      const cheek=S.loft(side,'top');
      // The swept trailing lip seats exactly on the existing crown and
      // bridges the gap to the barrel behind each high-beam optic.
      const cowl=(u,t)=>{
        const p=back(.5+side*.5*u,1);
        const q=cheek.at(-.956-.043*u,.007+.955*u,.002);
        const r=interp(p,q,t);
        r[1]+=.013*sin(PI*t)*(.713+.287*cos(5*PI*u));
        return r;
      };
      g.grid('bonnet',32,17,cowl,A.ruby,{size:[.243,.14,.006],flip:side>0});
      g.pipe('tyre',span(28,u=>cowl(u,.957)),.0072,A.gum,9);
      g.pipe('nylon',span(20,t=>cowl(.995,t)),.0077,A.black,10);
      for(const x of [.264,.616,.881]) fastener(g,cowl(x,.128),[.27*side,1,.32],.0047,1);
    }
    for(const k of [0,1]) {
      g.grid('nylon',28,5,(u,t)=>interp(wrap(u,k),back(u,k),t),A.black,
        {size:[.489,.008,.218],flip:k===1});
      g.grid('nylon',5,18,(u,t)=>interp(wrap(k,t),back(k,t),u),A.black,
        {size:[.018,.183,.208],flip:k===1});
      g.pipe('tyre',span(41,u=>wrap(u,k)),.009,A.gum,9);
      g.pipe('dye-alloy',span(17,t=>wrap(k,t)),.0084,A.blue,9);
      g.grid('optic',64,24,(u,t)=>wrap(u,t,k*.004),white,
        {size:[.494,.176,.004],flip:k===0});
    }
    for(const side of sides) {
      projector(g,side);
      const start=wrap(.5+side*.221,.789,-.004);
      const browLine=[start,wrap(.5+side*.412,.851,-.007),[side*.242,.756,-1.163],
        [side*.288,.714,-1.107],[side*.33,.657,-1.011],[side*.322,.616,-.954]];
      bend(g,'nylon',browLine,.019,A.black,.056,12);
      const filament=browLine.map(([x,y,z])=>[x+side*.0114,y+.004,z-.0123]);
      bend(g,'marker',filament,.0079,brow,.054,12);
      const out=filament.slice(-3).map(([x,y,z])=>[x+side*.0061,y,z]);
      bend(g,'optic',out,.0113,amber,.028,16,9);
    }
    g.pipe('bonnet',span(53,u=>wrap(u,1,.014)),.0137,A.ruby,14);
    return [0,.673,-1.282];
  }
  function tail(g) {
    mark(g,17);
    const body=g.shift(0,.455,1.456);
    body.box('nylon',[0,0,.013],[.368,.132,.097],A.black,.021);
    body.box('cast-alloy',[0,0,.059],[.336,.102,.009],A.dark,.0042);
    for(let j=-5;j<=5;j++) {
      const eye=body.shift(j*.027,.0,.063);
      eye.ellipsoid('marker',[0,0,.003],[.011,.028,.008],stop,12,10);
      eye.box('marker',[0,.021,.007],[.017,.013,.009],stop,.0031);
      eye.box('marker',[0,-.022,.007],[.017,.013,.009],stop,.0031);
    }
    const covering=(u,t,d=0)=>{
      const x=2*u-1,y=2*t-1;
      return [.159*x,.046*y*(1-.136*abs(x)**5),.086-.013*x*x-.007*y*y+d];
    };
    for(const k of [0,1]) {
      body.grid('optic',56,23,(u,t)=>covering(u,t,.004*k),red,{size:[.318,.092,.004],flip:k===0});
      body.pipe('tyre',span(32,u=>covering(u,k)),.0052,A.gum,8);
      body.pipe('tyre',span(13,t=>covering(k,t)),.0052,A.gum,8);
    }
    for(let i=0;i<13;i++) {
      const u=(i+.5)/13;
      body.pipe('optic',span(10,t=>covering(u,t,.0042)),.0036,red,8);
    }
    for(const side of sides) {
      const lamp=body.shift(side*.183,.003,.013).yaw(side*1.295);
      lamp.box('marker',[0,0,0],[.087,.057,.007],stop,.0021);
      lamp.box('optic',[0,0,.006],[.093,.062,.012],red,.0049);
      for(let k=0;k<5;k++) lamp.box('optic',[.0158*(k-2),0,.013],[.005,.052,.005],red,.0018);
    }
    return [0,.455,1.559];
  }
  S.lighting=g=>{
    windshield(g);
    return {nose:head(g),stop:tail(g)};
  };
})(Built.Sled);
