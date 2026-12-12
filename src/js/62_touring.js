// Touring fit-out, entirely three-dimensional. Two-place stepped cushion,
// bar and heated grips, cable loops, one analogue gauge, wraparound guards,
// load rack, can, tow coil, shovel, bungees, snow flap and the hot exhaust.
((S)=>{
  const {A,mark,span,sides,round,bend,tube,band,fastener}=S;
  const {cos,sin,abs,PI,pow}=Math;
  const {turn,stream,lerp,ease,finish,vec:{add,sub,mad,unit,interp}}=Built;
  const redHot=finish(0xff5631,2,0,0,1.52);
  const pilot=finish(0xffbf72,1,0,0,.87);
  const cool=finish(0xf3edda,1,0,0,.472);
  const curve=Land.curve;
  const half=PI*.5;
  const signed=(value,n)=>Math.sign(value)*pow(abs(value),n);
  const cut=[
    // z, base, top, half width, grain compression
    [-.051,.539,.651,.091,.22],[-.029,.513,.702,.141,.58],
    [.036,.466,.708,.167,.83],[.114,.445,.684,.187,.32],
    [.261,.453,.672,.202,.16],[.42,.469,.694,.215,.34],
    [.537,.481,.776,.212,.91],[.604,.486,.809,.213,.76],
    [.742,.49,.814,.22,.43],[.812,.496,.838,.219,.61],
    [.88,.502,.873,.201,.78],[.921,.51,.847,.176,.82],
    [.954,.545,.761,.117,.45],[.967,.599,.698,.074,.61]
  ];
  const saddleAt=(angle,z,lift=0)=>{
    const base=curve(cut,z,1),top=curve(cut,z,2);
    const w=curve(cut,z,3),strain=curve(cut,z,4);
    const c=cos(angle),s=sin(angle);
    const x=signed(c,.554),y=signed(s,.592);
    const crushed=1-ease(.218,.956,abs(y));
    const press=sin(183*z+5.3*y+2.31*sin(12*z))+sin(114*z-2.7*y);
    const wrinkles=.00168*strain*crushed*press;
    const skirt=.019*ease(.76,.999,abs(x))*ease(-.65,-1,y);
    const sag=ease(.74,1,s)*pow(cos(PI*(z-.255)/.57),2);
    const channel=s>0?.0041*pow(.5+.5*cos(41*z+3.71*x*x),3)*ease(.981,.66,abs(x)):0;
    const seat=.5*(top+base)+(.5*(top-base)+lift)*y;
    // Two unequal compression wells in the foam. Between those and the
    // sewn gusset the extra skin has to concertina; the fold crests die
    // in the radiused edge, rather than cutting through the piping.
    const offset=(w*x-.012)/(c<0?.081:.091);
    const transverse=abs(offset)-.788;
    const across=(z-.246-.027*x)/.138;
    const dent=Math.exp(-1.74*transverse*transverse-1.367*across*across)*ease(.438,.981,y);
    const line=z+.062*x*x-.026*x+.007*sin(x*8);
    const gather=ease(.39,.811,abs(x))*ease(1.02,.843,abs(x))*ease(.219,.587,y);
    const buckle=sin(108*line+1.3*sin(18*line))+.367*cos(195*line+.71*x);
    const fold=.0037*gather*buckle*Math.exp(-20*(z-.295)**2);
    return [(w+lift+wrinkles-skirt+fold*.54)*x,seat-.009*sag-channel-.0123*dent+fold,z];
  };
  function thread(g,path,count,radius,colour,space=.321) {
    // Each stitch turns back into the piped seam. A dashed stripe would
    // disappear on the very edge where the reflected moon finds these loops.
    for(let i=0;i<count;i++) {
      const from=(i+space*.5)/count,to=(i+1-space*.5)/count;
      const line=span(4,t=>path(lerp(from,to,t),sin(PI*t)));
      g.pipe('tow',line,radius,colour,5);
    }
  }
  function saddle(g) {
    mark(g,20);
    g.box('nylon',[0,.478,.469],[.421,.078,1.008],A.basalt,.021);
    g.box('tyre',[0,.477,.389],[.432,.032,.831],A.gum,.013);
    const front=-.051,end=.967;
    const station=t=>lerp(front,end,t);
    const seam=.632;
    const top=(u,t)=>saddleAt(lerp(seam,PI-seam,u),station(t));
    const wall=(u,t)=>saddleAt(lerp(PI-seam,turn+seam,u),station(t));
    g.grid('saddle',68,202,top,A.leather,{size:[.351,.151,1.018]});
    g.grid('saddle',79,219,wall,A.bolster,{size:[.439,.268,1.018]});
    for(const z of [front,end]) {
      const points=span(36,t=>saddleAt(turn*t,z));
      g.plate('saddle',points.slice(0,-1),A.bolster,z===front);
    }
    for(const theta of [seam,PI-seam]) {
      const side=cos(theta)>0?1:-1;
      const welt=span(114,t=>saddleAt(theta,station(t),.0011));
      g.pipe('saddle',welt,.0049,A.welt,9);
      for(const row of [-1,1])
        thread(g,(t,s)=>saddleAt(theta+side*row*.123,station(t),.00072+.00117*s),
          111,.00091,row<0?A.sand:A.strap);
      const z=.377;
      const under=g.shift(side*.203,.519,z);
      under.box('nylon',[0,0,0],[.023,.083,.312],A.black,.011);
      for(const off of [-.122,.122])
        fastener(under,[side*.012,.002,off],[side,0,0],.0077,1);
    }
    for(const z of [.121,.431,.614,.842]) {
      const across=t=>lerp(seam,PI-seam,t);
      g.pipe('saddle',span(44,t=>saddleAt(across(t),z,.0016)),.0027,A.pad,7);
      thread(g,(t,s)=>saddleAt(across(t),z+.005,.001+.00147*s),43,.00097,A.sand);
    }
    // Pillion grab band, with the two anchoring tabs visible below the seat.
    const bandAt=(u,t)=>saddleAt(lerp(-.707,PI+.707,u),lerp(.528,.562,t),.0094);
    g.grid('tow',65,4,bandAt,A.strap,{size:[.634,.008,.034]});
    for(const t of [0,1]) g.pipe('tow',span(53,u=>bandAt(u,t)),.0027,A.strap,7);
    for(const side of sides) {
      const p=bandAt(side<0?1:0,.5);
      g.box('cast-alloy',p,[.021,.044,.041],A.rim,.006);
      fastener(g,add(p,[.011*side,0,0]),[side,0,0],.0064,1);
    }
    mark(g,24);
    const r=stream(357293);
    // The driver's place is still warm. Wind has swept a few pieces over
    // the rear seam; large clusters have broken into granular tails.
    for(const [z0,a0,w,n] of [[.605,.808,.037,17],[.677,.902,.062,33],
      [.739,2.253,.041,31],[.792,.93,.016,7],[.851,2.146,.092,11]]) {
      for(let i=0;i<n;i++) {
        const along=r(-1,1);
        const z=z0+along*w+r(-.004,.004),a=a0+r(-.159,.14)+.097*along;
        const s=.0016+.0071*r()**1.41*(1-.807*along*along);
        const phase=r()*turn;
        g.ellipsoid('snow',saddleAt(a,z),[s*r(.71,1.81),s*r(.46,.983),s*r(.86,1.92)],
          undefined,8,5,(x,y,z)=>1+.213*sin(6*x-4*y+3*z+phase)+.11*cos(7*y-8*z));
      }
    }
  }
  function grip(q,side) {
    q.lathe('tyre',[[0,.02],[.003,.025],[.008,.026],[.012,.02],[.093,.0191],
      [.115,.0207],[.126,.0221],[.131,.023],[.135,.021]],A.gum,24);
    for(const h of [.0095,.119,.128])
      band(q,'tyre',h,.0197,.0223,.0028,A.tyre);
    // Moulded rhombs; each rib stands about 1 mm proud of the heated core.
    for(const i of sides) for(let j=0;j<11;j++) {
      const rib=span(34,t=>{
        const angle=turn*(j/11+t*i*.327);
        const r=.02064-.00105*sin(t*PI);
        return [r*cos(angle),.014+t*.103,-r*sin(angle)];
      });
      q.pipe('tyre',rib,.00089,A.lug,5);
    }
    band(q,'dye-alloy',.13,.015,.0238,.0044,A.bronze);
    fastener(q,[0,.135,0],[0,1,0],.0076,1);
    q.box('nylon',[0,-.023,.001],[.061,.049,.064],A.black,.009);
    q.box('nylon',[0,-.022,.002],[.062,.036,.0665],A.basalt,.0081);
    for(const h of [-.032,-.011]) {
      q.box('nylon',[-.019*side,h,.032],[.024,.014,.009],A.blackGrip,.0034);
      q.box('marker',[-.019*side,h,.036],[.013,.002,.002],h<-.027?pilot:cool,.0005);
    }
    q.pin('nylon',[.034*side,-.02,-.002],[.025*side,-.02,-.002],.013,A.basalt,14);
    q.pin('bonnet',[.039*side,-.02,-.002],[.031*side,-.02,-.002],.011,A.ruby,14);
    fastener(q,[.031*side,-.023,.017],[side,0,0],.0041,1);
  }
  function guard(g,side) {
    const support=[[side*.188,1.103,-.107],[side*.236,1.093,-.164],
      [side*.348,1.08,-.167],[side*.433,1.093,-.034],[side*.414,1.123,.021]];
    bend(g,'cast-alloy',support,.0097,A.dark,.038,12);
    const blade=(u,t,h=0)=>{
      const w=2*t-1;
      const x=.193+.241*u-.018*w*w;
      const z=-.177+.126*u**3.21+.034*w*w+.003*cos(PI*u)+h;
      const y=1.115+.017*u+(.039+.029*sin(u*PI))*w;
      return [side*x,y,z];
    };
    for(const i of [0,1])
      g.grid('nylon',24,11,(u,t)=>blade(u,t,i*.006),A.basalt,
        {size:[.24,.117,.006],flip:(side>0)!==!!i});
    for(const k of [0,1]) {
      g.pipe('tyre',span(24,t=>blade(t,k)),.0046,A.gum,8);
      g.pipe('tyre',span(12,t=>blade(k,t)),.0048,A.gum,8);
    }
    g.grid('bonnet',24,8,(u,t)=>blade(u,lerp(.171,.631-.26*u,t),-.0022),A.ruby,
      {size:[.234,.054,.003],flip:side>0});
    g.pipe('bonnet',span(22,u=>blade(u,.688-.266*u,-.003)),.0024,A.white,6);
    for(const u of [.059,.874])
      fastener(g,blade(u,.504,-.004),[0,0,-1],.0067,1);
  }
  // Two lines and a hydraulic hose leave each control housing. The glands are
  // part of the sprung shell; the upper sleeve moves with the grips. Bury
  // the end of the flexible run inside the rubber cores so engine vibration
  // cannot tear open a joint. No hard pipe is tied to both moving frames.
  function harness(g,hand,side,q) {
    const skin=S.loft(side,'top');
    const quarter=side*half;
    const cubic=(a,b,c,d,t)=>{
      const l=interp(a,b,t),m=interp(b,c,t),n=interp(c,d,t);
      return interp(interp(l,m,t),interp(m,n,t),t);
    };
    const runs=[];
    mark(hand,27);
    const yoke=q.shift(.032*side,-.024,.001).roll(-quarter);
    yoke.box('nylon',[0,.002,0],[.029,.018,.064],A.basalt,.0037);
    yoke.box('tyre',[0,.012,0],[.024,.005,.059],A.tyre,.0017);
    for(const k of sides)
      fastener(yoke,[k*.011,.011,k*.027],[0,1,0],.0028,1);
    for(let k=0;k<3;k++) {
      const hydraulic=k===0;
      const r=hydraulic?.0051:.0037;
      const outlet=yoke.shift(0,.008,.02*(1-k));
      mark(hand,27);
      outlet.pin('tyre',[0,-.003,0],[0,.024,0],r+.0037,A.gum,14);
      outlet.lathe('bright',[[.003,r+.0043],[.006,r+.0049],
        [.012,r+.0049],[.014,r+.0043]],hydraulic?A.satin:A.iron,6);
      band(outlet,'bright',.021,r+.0016,r+.0046,.0031,A.tie,14);
      const a=outlet.point([0,.012,0]);
      // Select a point and the actual normal of the enamel, not a target
      // suspended somewhere between the boot and the instrument bracket.
      const z=-.107-.043*k,s=.392+.026*k;
      const p=skin.at(z,s,.0011),n=skin.dir(z,s);
      const gland=g.align(p,add(p,n));
      mark(g,27);
      gland.box('cast-alloy',[0,.0006,0],[.042,.009,.034],A.dark,.003);
      for(const j of sides)
        fastener(gland,[j*.015,.0051,j*.008],[0,1,0],.0031,1);
      gland.lathe('nylon',[[-.006,.0151],[.004,.0151],[.008,.0139],
        [.014,.0139],[.018,.0114]],A.blackGrip,14);
      gland.pin('tyre',[0,-.002,0],[0,.031,0],r+.0052,A.gum,16);
      band(gland,'dye-alloy',.009,.0102,.0147,.0051,hydraulic?A.blue:A.bronze,18);
      gland.lathe('bright',[[.016,r+.0069],[.019,r+.0078],
        [.025,r+.0078],[.026,r+.0067]],A.iron,6);
      for(const h of [.028,.032])band(gland,'tyre',h,r*.93,r+.0059,.0027,A.tyre,15);
      const b=gland.point([0,.016,0]);
      // These are not sine waves drawn between two points. The curves leave
      // both seals axially, turn continuously through the service loop and
      // descend into the fairing along its local normal.
      const elbow=[side*(.156+.032*k),.791+.017*k,.067-.051*k];
      const tangent=[side*.083,0,0];
      const out=outlet.point([0,.174-.014*k,0]);
      const into=mad(b,n,.121+.006*k);
      const line=span(48,t=>t<.5?
        cubic(a,out,add(elbow,tangent),elbow,t*2):
        cubic(elbow,sub(elbow,tangent),into,b,t*2-1));
      runs.push(line);
      mark(hand,18);
      hand.pipe(k===1?'bright':'tyre',line,r,k===1?A.tie:A.gum,11);
      for(const j of [2,42]) {
        const p=line[j],q=line[j+2];
        hand.pin('bright',p,q,r+.0017,A.iron,11);
        const barrel=hand.align(p,q);
        band(barrel,'dye-alloy',.001,r-.0003,r+.0022,.0023,k===1?A.blue:A.bronze,14);
      }
    }
    // An open-sided soft comb holds the three runs in order, without a
    // straight brace connecting them rigidly to the vibrating bulkhead.
    const comb=runs.map(run=>run[11]);
    mark(hand,27);
    for(let i=0;i<3;i++) {
      const c=hand.align(comb[i],runs[i][12]);
      band(c,'tyre',-.0051,.0033,i?.0071:.0083,.0102,A.gum,15);
      if(i)hand.pin('nylon',comb[i-1],comb[i],.0033,A.blackGrip,10);
    }
    mark(g,18);
    mark(hand,18);
  }
  function handControls(g,hand) {
    mark(g,18);
    mark(hand,18);
    const pivot=g.shift(0,.751,-.021).pitch(-.196);
    pivot.lathe('tyre',[[0,.063],[.043,.066],[.089,.061],[.158,.052]],A.gum,22);
    for(let j=0;j<5;j++)
      band(pivot,'tyre',.073+j*.014,.051,.067-.001*j,.0068,A.tyre);
    pivot.lathe('bright',[[.132,.036],[.153,.036],[.195,.026],[.247,.024]],A.iron,18);
    pivot.box('cast-alloy',[0,.219,0],[.133,.039,.067],A.dark,.007);
    const bar=[[-.413,1.124,.021],[-.244,1.112,-.087],[-.153,1.111,-.13],
      [-.071,1.041,-.119],[.071,1.041,-.119],[.153,1.111,-.13],
      [.244,1.112,-.087],[.413,1.124,.021]];
    bend(hand,'bright',bar,.014,A.tie,.048,16,8);
    hand.box('saddle',[0,1.059,-.111],[.215,.111,.094],A.pad,.024);
    for(const side of sides) {
      const riser=[side*.044,.961,-.064],joint=[side*.05,1.039,-.111];
      hand.bar('cast-alloy',riser,joint,.029,.043,A.cast,.005);
      hand.pin('dye-alloy',joint,add(joint,[side*.019,0,0]),.026,A.blue,14);
      fastener(hand,add(riser,[0,.017,.015]),[0,1,0],.0087,1);
      const end=[side*.413,1.124,.021],start=[side*.244,1.112,-.087];
      const dir=unit(sub(end,start));
      const base=mad(end,dir,-.134);
      const q=hand.align(base,end,[0,0,1]);
      grip(q,side);
      guard(hand,side);
      const lever=side<0;
      if(lever) {
        const housing=hand.shift(-.211,1.118,-.103).yaw(-.407);
        housing.box('cast-alloy',[0,0,0],[.069,.057,.078],A.dark,.007);
        housing.box('nylon',[0,.027,0],[.069,.012,.076],A.black,.003);
        for(const s of sides) fastener(housing,[s*.024,.033,0],[0,1,0],.0031,1);
        const leverArm=[[-.222,1.092,-.118],[-.238,1.088,-.128],
          [-.289,1.091,-.138],[-.374,1.094,-.081],[-.398,1.097,-.078]];
        bend(hand,'bright',leverArm,.0078,A.satin,.027,12);
        hand.ellipsoid('bright',leverArm.at(-1),[.0113,.0093,.0092],A.satin,12,8);
        fastener(hand,leverArm[0],[0,1,0],.0081);
      } else {
        // A broad thumb paddle is set behind the right grip; neither grip
        // nor brake is operated while the engine is left idling.
        const p=hand.shift(.248,1.109,-.059).yaw(-.382);
        p.pin('bright',[0,-.021,0],[0,.018,0],.008,A.satin,11);
        p.bar('nylon',[0,-.011,0],[.008,-.038,.064],.036,.013,A.blackGrip,.004);
        p.box('tyre',[.008,-.035,.064],[.048,.033,.022],A.gum,.006);
        for(let i=0;i<5;i++)
          p.box('tyre',[i*.008-.008,-.035,.076],[.0034,.029,.003],A.track,.0007);
      }
      harness(g,hand,side,q);
    }
  }
  function dial(g) {
    mark(g,19);
    const d=g.shift(0,1.014,-.281).pitch(-.582);
    const q=d.pitch(half);
    // Boot, trunnions and a loose instrument cable down into the console.
    const cradle=g.shift(0,.931,-.287);
    cradle.box('nylon',[0,-.012,0],[.196,.061,.107],A.black,.016);
    for(const side of sides) {
      const eye=d.point([side*.079,-.042,-.043]);
      const base=cradle.point([side*.068,-.026,-.012]);
      g.bar('cast-alloy',base,eye,.017,.028,A.dark,.004);
      g.pin('bright',eye,add(eye,[side*.029,0,0]),.0094,A.iron,10);
      fastener(g,add(eye,[side*.029,0,0]),[side,0,0],.0056,1);
    }
    bend(g,'tyre',[d.point([0,0,-.057]),[.069,.926,-.361],
      [.079,.903,-.258],[.114,.838,-.214]],.0071,A.gum,.041,10);
    q.lathe('nylon',[[-.071,.067],[-.036,.101],[-.019,.111],
      [.014,.109],[.023,.101]],A.blackGrip,48);
    q.pin('saddle',[0,.021,0],[0,.024,0],.09,A.leather,52);
    band(q,'dye-alloy',.017,.084,.101,.012,A.blue,56);
    band(q,'bright',.027,.084,.092,.0041,A.satin,57);
    band(q,'tyre',.028,.082,.085,.0038,A.gum,56);
    for(let k=0;k<=44;k++) {
      const t=k/44,angle=lerp(2.31,-2.31,t);
      const hand=d.roll(angle);
      const wide=k%4===0,h=wide?.0125:.0063;
      hand.box('marker',[0,.076-h*.5,.025],[wide?.0028:.0013,h,.0015],
        t>.826?redHot:wide?cool:pilot,.00033);
      if(wide) hand.pin('marker',[0,.057,.024],[0,.057,.0256],.0014,cool,7);
    }
    const needle=d.roll(1.646);
    needle.box('marker',[0,.0221,.028],[.0037,.088,.002],redHot,.0006,
      (p,n,t)=>{p[0]*=1-.442*t[1];return n;});
    // Light pipe polished on the upper facet, with a flared orange prism
    // where the pointer reaches the divisions. Neither crosses the glass.
    needle.box('marker',[0,.0373,.0291],[.00142,.055,.00087],
      finish(0xffbc60,2,0,0,2.31),.00028);
    needle.box('marker',[0,.063,.0291],[.0058,.0083,.00169],
      finish(0xff822f,2,0,0,2.74),.00056,
      (p,n,t)=>{p[0]*=1.-.54*t[1];return n;});
    q.pin('dye-alloy',[0,.027,0],[0,.0315,0],.011,A.bronze,20);
    fastener(d,[0,0,.0315],[0,0,1],.005,1);
    // Low dome with a closed bevel: the engraved ticks sit below the glass.
    d.grid('mica',48,12,(u,t)=>{
      const a=u*turn,r=.0837*(1-.999*t);
      return [r*cos(a),r*sin(a),.0315+.006*(1-(r/.0837)**2)];
    },finish(0xcbd5d4,2,.12,.0023,.34),{size:[.166,.0023,.166],wrapU:true});
    for(const side of sides) {
      const bracket=d.shift(.11*side,0,-.018);
      bracket.box('nylon',[0,0,0],[.043,.091,.036],A.black,.0094);
      for(let i=0;i<3;i++) {
        const y=(i-1)*.023;
        bracket.box('nylon',[0,y,.019],[.028,.018,.006],A.basalt,.0026);
        if(i===1) bracket.pin('marker',[0,y,.021],[0,y,.0231],.0054,side<0?redHot:cool,12);
      }
    }
  }
  function rack(g) {
    mark(g,21);
    const top=S.deck(1.243)+.031;
    for(const side of sides) {
      const x=side*.261;
      const rail=[[x,.562,.781],[x,.64,.834],[x,.669,.931],[x,.687,1.418],
        [x,.629,1.49],[x,top,1.489],[x,top,.884],[x,.55,.825]];
      bend(g,'dye-alloy',rail,.014,A.blue,.066,14,7);
      for(const z of [.858,1.016,1.247,1.442]) {
        const topAt=.662+.047*(z-.959);
        const boss=g.shift(side*.204,S.deck(z),z);
        boss.box('cast-alloy',[0,.011,0],[.044,.036,.057],A.rim,.0041);
        boss.pin('bright',[0,.013,0],[side*.056,.043,0],.0091,A.satin,11);
        fastener(boss,[0,.029,0],[0,1,0],.0063,1);
        g.pin('bright',[x,top,z],[x,topAt,z],.0106,A.iron,10);
        g.pin('dye-alloy',[x,topAt-.016,z],[x,topAt-.003,z],.0147,A.bronze,10);
      }
    }
    for(let j=0;j<7;j++) {
      const z=.91+j*.088;
      g.bar('cast-alloy',[-.264,top,z],[.264,top,z],.031,.017,A.dark,.0052,[0,1,0]);
    }
    const stop=[[-.26,.603,1.477],[-.216,.568,1.509],[0,.568,1.517],
      [.212,.568,1.509],[.26,.603,1.477]];
    bend(g,'bright',stop,.0147,A.tie,.058,13);
    // A curved flexible snow flap, slotted upper strap and a rolled hem.
    const flapAt=(u,t,h=0)=>{
      const z=1.411+.143*t+.067*sin(PI*t)+h;
      const x=(u-.5)*(.436+.012*t-.022*t**6);
      const y=.372-.329*t+.025*(u-.5)**2+.01*t**6*cos(8*u);
      return [x,y,z-.057*x*x];
    };
    for(const side of [0,1])
      g.grid('tyre',23,24,(u,t)=>flapAt(u,t,.007*side),A.gum,
        {size:[.439,.33,.007],flip:side>0});
    for(const t of [.063,.781,.883,.919,.991]) {
      const line=span(24,u=>flapAt(u,t,.008));
      g.pipe('tyre',line,.0042,A.lug,9);
    }
    const foot=g.shift(0,.367,1.418);
    foot.box('cast-alloy',[0,0,0],[.464,.054,.035],A.dark,.006);
    for(let k=-4;k<=4;k++) fastener(foot,[.048*k,0,.017],[0,0,1],.0059,2);
    flapSpray(g,flapAt);
    return top;
  }
  function flapSpray(g,flapAt) {
    // A wet strike spreads along the flexible rubber, then runs down into
    // the next moulded rib. A few rebounding grains stick just uphill of
    // each tail. The depth chart follows both bends of the mudflap.
    const r=stream(324173);
    mark(g,24);
    for(let j=0;j<112;j++) {
      const u=r(.033,.967);
      const hit=r(.394,.945);
      const rib=hit<.734?.781:hit<.86?.883:.919;
      const t=r()<.33?lerp(hit,rib,.776):hit;
      const size=.0038+r()**2*.0157;
      const wide=size*r(.47,1.23);
      const tall=size*r(.71,2.13);
      const lift=Math.min(.016,size*r(.36,.96));
      const sweep=(u-.48)*.69+r(-.331,.284);
      const sag=r(-.144,.243);
      const snow=(x,y,z)=>{
        const v=t+(z+sag*x)/.329;
        const w=u+(x+z*sweep)/.438;
        const support=flapAt(w,v,.0069);
        const pitch=(.143+.067*PI*cos(PI*v))/.329;
        const up=unit([.114*support[0],pitch,1]);
        return mad(support,up,y);
      };
      // Small chips keep a broken outer edge; high-velocity strikes have
      // a long scoured throat that is still glassy under the powder.
      const frozen=j%7===4||j%9===0;
      mark(g,frozen?26:24);
      S.accrete(g,snow,wide,tall,lift,14913+j*173,{
        ice:frozen,sides:11,n:Math.max(10,Math.ceil(tall/.00171)),crumbs:r.int(2,8)
      });
    }
    mark(g,24);
  }
  function canister(g,top) {
    const q=g.shift(.116,top+.006,1.214);
    const red=finish(0xb8321e,1,.641,.074,.883);
    const black=finish(0x262931,2,.774,.013,.492);
    q.box('nylon',[0,.137,.017],[.209,.274,.331],red,.0256);
    for(const y of [.021,.237])
      q.box('nylon',[0,y,.017],[.214,.034,.335],red,.012);
    for(const side of sides) {
      const x=.104*side;
      for(const k of sides) {
        q.bar('nylon',[x,.054,.117*k+.017],[x,.221,-.117*k+.017],.014,.026,red,.0068);
        q.bar('nylon',[.066*k,.057,.017+side*.164],[-.066*k,.216,.017+side*.164],.014,.019,red,.0044);
      }
      bend(q,'nylon',[[.055*side,.25,-.113],[.055*side,.316,-.088],
        [.055*side,.317,.062],[.055*side,.251,.089]],.0141,red,.023,10);
    }
    q.box('nylon',[0,.311,-.027],[.131,.024,.111],red,.009);
    const spout=q.shift(0,.261,.124).pitch(.37);
    spout.lathe('nylon',[[0,.033],[.026,.034],[.041,.027],[.06,.027]],red,21);
    spout.lathe('nylon',[[.048,.033],[.055,.0345],[.074,.036],[.079,.03]],black,24);
    for(let k=0;k<24;k++) {
      const at=spout.yaw(turn*(k/24));
      at.box('nylon',[.0342,.064,0],[.0042,.019,.0037],A.blackGrip,.0011);
    }
    const cable=[[-.123,-.011,.033],[-.116,.261,.033],
      [-.068,.334,.033],[.067,.334,.033],[.115,.27,.033],[.125,-.014,.033]];
    const run=round(cable,.037,7);
    for(const side of sides)
      q.grid('tow',4,run.length-1,(u,t,i,j)=>{
        const p=run[j];
        const v=unit(sub(run[Math.min(j+1,run.length-1)],run[Math.max(0,j-1)]));
        return [p[0]-v[1]*side*.0017,p[1]+v[0]*side*.0017,p[2]+(u-.5)*.038];
      },A.strap,{size:[.038,.891,.0035],flip:side<0});
    for(const side of sides) {
      const end=run.at(side<0?0:-1);
      q.box('cast-alloy',end,[.036,.022,.056],A.dark,.005);
      fastener(q,add(end,[side*.011,.011,0]),[0,1,0],.0061);
      q.pipe('tow',run.map(p=>add(p,[0,0,side*.0172])),.0025,A.strap,7);
      q.box('bright',[side*.027,.342,.034],[.008,.017,.058],A.satin,.0024);
      q.box('bright',[0,.342,.034+side*.024],[.051,.017,.007],A.satin,.0017);
    }
    q.bar('bright',[-.013,.351,.024],[.013,.351,.044],.015,.007,A.iron,.0016);
    q.catenary('tow',[.033,.353,.032],[.126,.231,.052],.059,.0064,A.strap,9,14,.03);
  }
  function rope(g,top) {
    const q=g.shift(-.127,top+.02,1.227);
    const loops=8.48;
    const trace=t=>{
      const angle=t*loops*turn+.774;
      const radius=.091*(1+.027*sin(3*angle)+.035*cos(angle*1.73));
      const x=radius*cos(angle);
      const z=radius*sin(angle)+.038*Math.tanh(sin(angle)*3.084);
      const y=.14*t+.0043*sin(angle+2.618)+.002*sin(angle*2);
      return [x,y,z];
    };
    const path=span(429,trace);
    q.pipe('tow',path,.0083,A.cord,9);
    for(let k=0;k<3;k++) {
      const braid=span(1047,t=>{
        const p=trace(t);
        const a=t*loops*turn+.774,b=t*turn*157+turn*k/3;
        return add(p,[.006*cos(a)*cos(b),.006*sin(b),.006*sin(a)*cos(b)]);
      });
      q.pipe('tow',braid,.0031,k?A.sand:A.cordB,5);
    }
    bend(q,'tow',[path.at(-1),[-.06,.174,-.051],[-.107,.178,.015],
      [-.021,.182,.013],[-.006,.164,-.087],[-.077,.197,-.087],
      [-.111,.153,-.042],[-.054,.153,.042],[.071,.106,.138]],.009,A.cordB,.06,10);
    for(const side of sides) {
      const x=side*.052;
      const line=round([[x,-.006,-.146],[x,.166,-.11],[x,.169,.112],[x,.001,.147]],.035,6);
      q.pipe('tow',line,.0048,A.strap,9);
      for(const i of [0,-1]) q.ellipsoid('bright',line.at(i),[.008,.005,.011],A.satin,10,7);
    }
  }
  function shovel(g) {
    // A dished metal blade, not a blade decal. The D handle is fastened
    // separately so it reads in three-quarter view from behind.
    const q=g.shift(-.307,.629,.91).pitch(-.087).roll(-.129);
    q.pin('dye-alloy',[0,0,-.384],[0,0,.247],.0143,A.gold,16);
    for(const z of [-.356,-.124,.124,.221]) {
      const collar=q.shift(0,0,z).pitch(half);
      band(collar,'tyre',-.013,.013,.0198,.031,A.gum);
      fastener(q,[-.0176,0,z],[-1,0,0],.0039,1);
    }
    bend(q,'nylon',[[0,0,-.367],[0,-.063,-.441],[0,-.057,-.505],
      [0,.057,-.505],[0,.062,-.433],[0,0,-.369]],.0128,A.basalt,.033,12);
    q.pin('tyre',[0,-.057,-.504],[0,.057,-.504],.0164,A.gum,14);
    const blade=(u,t,h=0)=>{
      const a=2*u-1;
      const w=.045+.079*ease(0,.367,t)-.006*t;
      const d=.006+.049*t**1.1;
      const bend=.042*pow(abs(a),2.448);
      const ribs=.004*sin(3.5*PI*u)**8;
      return [.014-d+bend+h+ribs,a*w,.197+.327*t-.014*a*a];
    };
    for(const k of [0,1])
      q.grid('cast-alloy',24,16,(u,t)=>blade(u,t,k*.0054),A.rim,
        {size:[.006,.235,.326],flip:k===0});
    for(const k of [0,1])
      q.pipe('cast-alloy',span(19,t=>blade(k,t)),.0061,A.cast,8);
    for(const u of [.211,.5,.79])
      q.pipe('dye-alloy',span(23,t=>blade(u,t*.781+.046,-.0023)),.0048,A.gold,7);
    q.pipe('bright',span(26,t=>blade(t,1)),.0074,A.satin,9);
    for(const z of [.249,.321])
      fastener(q,[-.013,0,z],[-1,0,0],.006,2);
    // Cam clips hold the shaft off the saddle instead of hanging in space.
    for(const z of [-.024,.146]) {
      const clip=q.shift(0,0,z).pitch(half);
      const boss=q.point([0,0,z]);
      const post=[-.261,.666+.047*(boss[2]-.959),boss[2]];
      g.bar('cast-alloy',boss,post,.016,.019,A.rim,.0039,[0,0,1]);
      band(clip,'tyre',-.011,.0137,.023,.022,A.gum,16);
      band(clip,'bright',-.006,.022,.025,.013,A.iron,19);
      fastener(q,[-.024,0,z],[-1,0,0],.0054,1);
    }
    mark(g,24);
    const r=stream(89332);
    for(const [start,end,depth] of [[.093,.286,.0092],[.391,.834,.0143],[.871,.949,.006]]) {
      const phase=r(0,turn);
      // A tapering cornice bridged over the rolled top edge of the shovel.
      // Its undercut is continuous; small chunks at the lee side break off.
      const pad=(u,t)=>{
        const k=lerp(start,end,t),theta=u*turn;
        const p=blade(1,k);
        const w=.819+.176*sin(phase+43*k)+.112*sin(87*k+3*theta)+.063*cos(178*k+theta);
        const h=depth*w*(.21+.89*sin(PI*t)**.532);
        return [p[0]+h*(1.21*cos(theta)-.276),p[1]+h*(.196+sin(theta)),p[2]];
      };
      q.grid('snow',13,28,pad,undefined,{wrapU:true});
      for(let i=0;i<24;i++) {
        const t=r();
        const p=blade(.839+.153*r()-.112*sin(PI*t),lerp(start,end,t));
        const s=r(.0017,.0064);
        q.ellipsoid('snow',p,[s*.728,s,s*r(.91,2.17)],undefined,7,5,
          (x,y,z)=>1+.198*cos(7*x-6*y+3*z+phase)+.067*sin(13*z+2*x));
      }
    }
  }
  function bungees(g) {
    mark(g,22);
    for(const [z,dir] of [[1.11,1],[1.357,-1]]) {
      const path=[[-.264,.558,z],[-.342,.615,z-.029*dir],[-.319,.687,z-.022*dir],
        [-.195,.739,z],[-.063,.745,z+.028*dir],[.036,.858,z+.077*dir],
        [.212,.856,z+.081*dir],[.268,.691,z+.107*dir],[.262,.566,z+.109*dir]];
      const line=round(path,.032,7);
      g.pipe('tow',line,.0067,dir>0?A.cordB:A.strap,9);
      for(const [k,side] of [[0,-1],[-1,1]]) {
        const p=line.at(k);
        const hook=g.shift(...p);
        bend(hook,'bright',[[0,0,0],[.017*side,-.034,0],
          [-.021*side,-.041,.012],[-.019*side,.009,.014]],.0027,A.chrome,.016,7);
        hook.pin('nylon',[0,-.006,0],[0,.008,0],.0071,A.basalt,8);
      }
    }
  }
  function silencer(g) {
    mark(g,23);
    const q=g.shift(-.238,.391,1.176).pitch(half-.047);
    q.lathe('bright',[[-.419,.031],[-.386,.042],[-.354,.051],
      [.139,.052],[.159,.046],[.182,.034]],A.iron,28);
    for(const y of [-.293,.052]) {
      band(q,'bright',y,.05,.054,.0183,A.chrome,28);
      q.box('cast-alloy',[.017,y,.039],[.074,.024,.031],A.dark,.0051);
      fastener(q,[-.022,y,.036],[-1,0,0],.0064,0);
    }
    tube(q,'bright',[[.172,.032],[.197,.035],[.308,.036],[.314,.035],
      [.314,.03],[.31,.0283],[.196,.028],[.172,.026]],A.hot,38);
    q.pin('nylon',[0,.195,0],[0,.202,0],.0287,A.blackGrip,26);
    for(const t of [.182,.215,.301])
      band(q,'bright',t,.033,.0377,.0051,A.hot,34);
    S.end=q.point([0,.317,0]);
  }
  S.tour=(g,hand)=>{
    saddle(g);
    handControls(g,hand);
    dial(g);
    const height=rack(g);
    mark(g,22);
    canister(g,height);
    rope(g,height);
    shovel(g);
    bungees(g);
    silencer(g);
  };
})(Built.Sled);
