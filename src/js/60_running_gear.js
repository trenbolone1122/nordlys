// Ground contact, in the machine's frame. Rubber neutral axis follows two
// equal pitch circles and two straight loaded runs. Close the belt with an
// integer number of 73 mm pitches: the last link is not a fractional lug.
// At rest the lower run falls another 23 mm onto the loaded rear bogie.
((S)=>{
  const {A,mark,span,sides,bend,band,tube,fastener,bearing,strut}=S;
  const {sin,cos,PI}=Math;
  const {stream,clamp,lerp,turn,ease,vec:{sub,add,interp}}=Built;
  const pitch=.073,links=45,length=links*pitch;
  const spanZ=1.17,drop=.023,run=Math.hypot(spanZ,drop);
  const radius=(length-2*run)/turn;
  const axleZ=.104,axleY=radius-.061;
  const theta=Math.atan2(drop,spanZ);
  const toothSide=.171;
  function chassis(g) {
    return g.shift(0,axleY,axleZ).pitch(theta);
  }
  function field(s) {
    s-=Math.floor(s/length)*length;
    if(s<run) return [-radius,s,0];
    s-=run;
    if(s<PI*radius) {
      const a=s/radius;
      return [-radius*cos(a),run+radius*sin(a),a];
    }
    s-=PI*radius;
    if(s<run) return [radius,run-s,PI];
    s-=run;
    const a=PI+s/radius;
    return [-radius*cos(a),radius*sin(a),a];
  }
  function mount(g,s) {
    const [y,z,a]=field(s);
    return g.shift(0,y,z).pitch(-a);
  }
  function ring(g,c,w) {
    const n=links*7;
    const point=(x,h,s)=>{
      const [y,z,a]=field(s*length);
      return [x,y+h*cos(a),z-h*sin(a)];
    };
    for(const k of sides) {
      // Indexed closed strips and their edge walls leave two unobstructed
      // drive paths. A filled cylinder would block the openings at low angles.
      g.grid('tyre',2,n,(u,t)=>point(c+w*(u-.5),k*.0065,t),A.track,
        {wrapV:true,flip:k>0,size:[w,.013,length]});
      g.grid('tyre',1,n,(u,t)=>point(c+k*w*.5,.013*(u-.5),t),A.track,
        {wrapV:true,flip:k<0,size:[w,.013,length]});
    }
  }
  function windowStrap(f,side,clip) {
    const x=side*.086;
    f.box('tyre',[x,0,0],[.035,.0134,.035],A.track,.0013);
    if(!clip) return;
    mark(f,2);
    const u=f.shift(x,.0009,0);
    u.box('bright',[0,.0059,0],[.036,.0036,.032],A.satin,.0008);
    for(const k of sides) {
      u.box('bright',[0,-.0007,k*.0169],[.033,.015,.0033],A.iron,.0009);
      u.box('bright',[0,-.008,k*.012],[.031,.0036,.0094],A.satin,.0007);
    }
    const catchAt=u.shift(-side*.016,.012,0).roll(side*.219);
    catchAt.box('bright',[0,0,0],[.0032,.017,.028],A.satin,.0009);
    mark(f,1);
  }
  function cleat(g,side,sign,lo,hi,depth,shift,extra=0) {
    const x=.5*(lo+hi)*side,d=hi-lo;
    const h=.024+extra;
    const k=.014*sign*side;
    const z=-.171*Math.abs(x)-k+shift;
    const f=g.shift(x,-.0055-h*.5,z);
    f.box('tyre',[0,0,0],[d,h,depth],A.lug,.0024,(p,n,t)=>{
      // The mould opens towards the ground. Taper both ends of a chevron
      // independently and burr the leading edge of the through-thickness lug.
      const crop=.47*(1-t[1]);
      p[2]*=1-.28*crop;
      p[0]*=1-.124*crop;
      p[2]-=side*toothSide*p[0];
      return [n[0]+n[2]*toothSide*side,n[1]-.082*Math.abs(n[2]),n[2]];
    });
    const tooth=f.pitch(-.213);
    if(d>.053) for(const edge of sides) {
      const q=edge*d*.27;
      tooth.box('tyre',[q,.003,-depth*.56-q*side*toothSide],[.0067,h*.83,.0072],A.lug,.0013);
    }
  }
  function bellyTrack(g) {
    const f=chassis(g);
    mark(f,1);
    ring(f,0,.14);
    for(const side of sides) ring(f,side*.146,.088);
    const r=stream(581267);
    for(let i=0;i<links;i++) {
      const sign=i%2?-1:1;
      const off=i*pitch-axleZ;
      const clip=mount(f,off-.016);
      const foot=mount(f,off);
      for(const side of sides) {
        mark(clip,1);
        windowStrap(clip,side,i%2===0||side!==sign);
        mark(foot,2);
        foot.box('tyre',[side*.131,.0175,-.021],[.0169,.024,.026],
          A.track,.0031,(p,n,q)=>{p[2]+=.0041*q[1];return n;});
        if(side===sign) {
          cleat(foot,side,sign,.012,.050,.021,0,.005);
          cleat(foot,side,sign,.099,.187,.021,0,.0042);
        } else {
          cleat(foot,side,sign,.015,.069,.021,0,.0043);
          cleat(foot,side,sign,.103,.19,.022,0,.0057);
        }
        cleat(foot,side,sign,.147,.189,.011,.028,-.0093);
        // Ice at the compression zones is wedged between, not riding on, lugs.
        mark(foot,24);
        const centre=.146+r(-.014,.019);
        const z=.014*sign*side;
        const packed=r(.007,.024)*(.718+.263*cos(i*1.07+side));
        const scuff=r(.0,1.);
        const offset=scuff<.36?.018:.043;
        const pocket=(x,y,t)=>{
          const w=side*centre+x;
          return [w,-.0062-y,offset-.171*Math.abs(w)-z+t];
        };
        S.accrete(foot,pocket,r(.024,.052),r(.0095,.0245),packed,
          8197+13*i+side,{flip:true,ice:scuff<.23,crumbs:6});
        if(scuff>.357) {
          // Residual ice in the re-entrant corner behind the short land.
          const inside=(x,y,t)=>[x+side*.154,-.0064-y,.016-.171*Math.abs(x+side*.154)-z+t];
          S.accrete(foot,inside,r(.016,.038),.0087,r(.003,.011),631+i+side*53,
            {flip:true,ice:r()<.32,n:13,crumbs:4});
        }
      }
    }
  }
  function axle(f,y,z,r,w) {
    f.pin('bright',[-w*.5,y,z],[w*.5,y,z],r,A.chrome,20);
    for(const side of sides) {
      const face=f.shift(side*w*.5,y,z).roll(-side*PI*.5);
      face.lathe('dye-alloy',[[-.017,r*1.29],[-.004,r*1.33],[.004,r*1.18]],A.bronze,16);
      fastener(face,[0,.003,0],[0,1,0],r*.76,0);
    }
  }
  function slideFrame(g) {
    const f=chassis(g);
    mark(f,3);
    const y=-radius+.013;
    for(const side of sides) {
      const bar=f.shift(side*.097,0,0);
      const way=[
        [0,y+.103,-.072],[0,y+.052,-.033],[0,y+.012,.042],
        [0,y,.121],[0,y,run-.108],[0,y+.012,run-.052],[0,-.058,run+.043]
      ];
      for(let k=0;k<way.length-1;k++) {
        const a=way[k],b=way[k+1];
        bar.bar('tyre',a,b,.015,.012,A.gum,.0018,[0,1,0]);
        bar.bar('cast-alloy',add(a,[0,.021,0]),add(b,[0,.021,0]),
          .014,.036,A.cast,.0027,[0,1,0]);
        bar.bar('cast-alloy',add(a,[0,.039,0]),add(b,[0,.039,0]),
          .023,.0051,A.rim,.0019,[0,1,0]);
      }
      const tensioner=bar.shift(0,-.031,run);
      tensioner.box('cast-alloy',[0,0,0],[.026,.117,.13],A.dark,.008);
      tensioner.box('bright',[side*.016,.032,0],[.005,.044,.103],A.satin,.004);
      tensioner.pin('bright',[0,-.019,-.124],[0,-.019,-.046],.0067,A.chrome);
      for(let j=0;j<2;j++) tensioner.pin('bright',[0,-.019,-.098+j*.013],
        [0,-.019,-.09+j*.013],.0111,A.satin,6);
      for(let k=0;k<9;k++)
        fastener(bar,[.008*side,y+.024,.12+k*.112],[side,0,0],.0051,1);
    }
    axle(f,0,0,.021,.437);
    axle(f,0,run,.017,.385);
    for(const z of [.143,.38,.635,.889,run-.128]) axle(f,y+.064,z,.011,.346);
    for(const z of [.296,.825]) axle(f,radius-.065,z,.012,.342);
  }
  function wheel(g,r,width,spokes,driven=false) {
    const inner=.813*r;
    if(!driven) {
      tube(g,'tyre',[[-width*.5,r*.91],[-width*.35,r*.982],[-width*.28,r],
        [width*.28,r],[width*.35,r*.977],[width*.5,r*.902],[width*.5,inner],
        [-width*.5,inner]],A.tyre,32);
      for(const side of sides)
        band(g,'tyre',side*width*.246-.0009,.953*r,1.007*r,.002,A.gum);
    }
    band(g,'cast-alloy',-.427*width,.682*r,(driven?.981:.868)*r,.847*width,A.rim);
    band(g,'dye-alloy',-.512*width,.723*r,(driven?.811:.828)*r,.059*width,A.blue);
    band(g,'dye-alloy',.452*width,.729*r,(driven?.814:.83)*r,.061*width,A.bronze);
    for(let i=0;i<spokes;i++) {
      const u=g.yaw(turn*i/spokes+.187);
      u.bar('cast-alloy',[.221*r,0,-.125*r],[.711*r,0,.021*r],r*.164,width*.741,A.cast,.0034,[0,1,0]);
      if(driven) {
        fastener(u,[.682*r,width*.424,.019*r],[0,1,0],.0039,1);
        u.box('tyre',[r*.911,0,.012],[r*.291,width*.742,.024],A.gum,.0035);
      }
    }
    band(g,'cast-alloy',-.56*width,r*.154,.314*r,width*1.12,A.dark,22);
    g.pin('bright',[0,-width*.591,0],[0,width*.591,0],r*.222,A.satin,16);
    g.pin('tyre',[0,width*.53,0],[0,width*.663,0],r*.189,A.bore,14);
    fastener(g,[0,width*.646,0],[0,1,0],.089*r);
  }
  function bogies(g) {
    const f=chassis(g);
    mark(g,4);
    for(const side of sides) {
      const hub=(x,y,z)=>f.shift(x*side,y,z).roll(-side*PI*.5);
      wheel(hub(.086,0,0),radius-.01,.029,13,true);
      wheel(hub(.144,0,run),radius-.008,.047,11);
      wheel(hub(.048,0,run),radius-.008,.021,8);
      for(const z of [.143,.38,.635,.889,run-.128])
        wheel(hub(.141,-radius+.077,z),.068,.032,7);
      for(const z of [.296,.825]) wheel(hub(.142,radius-.065,z),.057,.03,6);
    }
    mark(f,5);
    for(const side of sides) {
      // Folded swing arms run outside the belt, not through its loaded face.
      const x=side*.203;
      for(const z of [.373,.941]) {
        const pivot=[x,.224,z-.235];
        const shoe=[x,-.063,z+.014];
        f.bar('cast-alloy',pivot,shoe,.027,.037,A.dark,.006);
        f.bar('bright',add(pivot,[.012*side,0,0]),add(shoe,[.012*side,0,0]),
          .013,.009,A.satin,.002);
        bearing(f,...shoe,.032,.064);
        bearing(f,...pivot,.028,.043);
        f.pin('dye-alloy',[x*1.08,shoe[1],shoe[2]],
          [side*.106,shoe[1],shoe[2]],.015,A.blue,14);
      }
      const pivot=[side*.041,.067,.361],shoe=[side*.041,-.071,.844];
      strut(f,pivot,shoe,.034,11.5,A.ruby);
    }
    axle(f,.067,.361,.014,.351);
    axle(f,-.071,.844,.014,.337);
    mark(g,24);
    const r=stream(309582);
    // The return run laps the top rollers. Loose powder is flung out;
    // only a broken corrugation *inside* its two side strips hangs on.
    for(let k=0;k<38;k++) {
      const side=k%2===0?-1:1;
      const z=.053+.055*(k>>1)+r(-.019,.017);
      const ox=side*r(.139,.177),half=r(.012,.034);
      const bed=(x,y,t)=>[ox+x,radius-.0063-y,z+t];
      S.accrete(f,bed,r(.009,.026),half,r(.009,.022),35861+k,
        {flip:true,ice:r()<.24,crumbs:r.int(3,9)});
    }
  }
  function ski(g,side) {
    mark(g,6);
    const x=side*.535;
    // Bed heights from the two actual stopped runner cuts in 13_trench.
    const low=-.024+.009*side;
    const f=g.shift(x,low,0);
    // z, half width, shovel rise, section thickness. Hermite interpolation
    // across the upturn keeps it continuous even at the chamfered corners.
    const drawing=[[-1.497,.018,.212,.019],[-1.479,.041,.169,.024],
      [-1.442,.057,.112,.026],[-1.358,.073,.051,.03],[-1.247,.079,.009,.027],
      [-1.071,.08,0,.024],[-.764,.078,.0005,.024],[-.534,.077,.003,.022],
      [-.444,.072,.013,.027],[-.397,.058,.039,.023],[-.38,.036,.056,.018]];
    const sample=(u,t,layer)=>{
      const z=lerp(-1.497,-.38,t);
      const a=Land.curve(drawing,z,1),h=Land.curve(drawing,z,2);
      const thick=Land.curve(drawing,z,3);
      const xx=u*2-1;
      const curl=.014*Math.pow(xx,4)+.003*xx*xx;
      return [xx*a,h+curl+layer*thick,z];
    };
    for(const k of [0,1])
      f.grid('nylon',12,94,(u,t)=>sample(u,t,k),A.ski,{size:[.16,.026,1.117],flip:k>0});
    for(const k of [0,1]) {
      f.grid('nylon',4,94,(u,t)=>sample(k,t,u),A.ski,{size:[.16,.026,1.117],flip:k===0});
      f.grid('nylon',12,4,(u,t)=>sample(u,k,t),A.ski,{size:[.16,.026,1.117],flip:k===0});
      f.pipe('nylon',span(56,t=>sample(k,t,1)),.0053,A.basalt,8);
      f.pipe('bonnet',span(42,t=>sample(k?.922:.078,t*.64+.013,.996)),.0037,A.fire,7);
    }
    const profile=t=>{
      const p=sample(.5,t,0);
      p[1]-=.008;
      return p;
    };
    const keel=span(54,t=>profile(.083+.817*t));
    f.pipe('nylon',keel,.0167,A.ski,10);
    const steel=keel.slice(3,-1).map(p=>sub(p,[0,.015,0]));
    f.pipe('bright',steel,.0069,A.satin,9);
    f.pipe('bright',steel.slice(3,-2).map(p=>sub(p,[0,.0057,0])),.0032,A.iron,7);
    const shackle=[
      [0,.196,-1.478],[0,.238,-1.512],[0,.269,-1.505],
      [0,.258,-1.406],[0,.198,-1.293],[0,.037,-1.146]
    ];
    bend(f,'nylon',shackle,.016,A.basalt,.071,14,9);
    for(const s of sides) {
      const rib=shackle.slice(1).map(([x,y,z])=>[s*.013,y-.003,z]);
      bend(f,'bonnet',rib,.0047,A.ruby,.071,8);
      const wall=f.shift(s*.033,.025,-.858);
      wall.box('nylon',[0,.025,0],[.0149,.061,.273],A.basalt,.0056,
        (p,n,q)=>{if(q[1]>.11) p[2]*=.65;return n;});
      fastener(wall,[.009*s,.034,-.005],[s,0,0],.0097);
    }
    f.pin('dye-alloy',[0,.023,-1.157],[0,.063,-1.157],.027,A.blue,12,.019);
    for(const z of [-1.42,-1.123,-1.031,-.911,-.699,-.521]) {
      const p=sample(.5,(z+1.497)/1.117,1);
      fastener(f,p,[0,1,0],.0068,1);
    }
    const r=stream(18473+side*41);
    mark(f,24);
    for(const k of [0,1]) {
      // A short wake of snow curls up against the moulded lip of each
      // shovel. Integrate over its changing width, not a fixed offset, so
      // the long pads follow the kicked-up nose and settle in the grooves.
      const edge=k?.831:.169;
      let t=r(.078,.112);
      let j=0;
      while(t<.968) {
        const reach=r(.039,.113);
        const span=Math.min(reach,.988-t);
        const here=t+.5*span;
        const d=edge+r(-.074,.071);
        const phase=r(0,turn);
        const contact=(x,y,z)=>{
          const v=clamp(here+z/1.117);
          const a=Land.curve(drawing,lerp(-1.497,-.38,v),1);
          const u=clamp(d+x/(a*2)+.037*sin(66*v+phase),.009,.991);
          const p=sample(u,v,1.);
          return [p[0],p[1]+y,p[2]];
        };
        const lift=r(.0049,.0187)*(here<.29?.677:1);
        const seed=8321+k*53+side*772+j++;
        S.accrete(f,contact,r(.0079,.0247),.568*span,lift,seed,
          {ice:r()<.167,crumbs:r.int(9,17)});
        t+=span+r(-.019,.042);
      }
    }
    return {x,foot:low+.059};
  }
  // Upset flanges and a grease head over each of the two ball joints.
  // Measured from the centre of the spherical dust seal; the small end of
  // the nipple is turned inward to stay behind the ski's outside edge.
  function keeper(g,p,side,upper) {
    const axis=[side,.197,upper?-.149:.142];
    const f=g.align(p,add(p,axis));
    const height=upper?.0358:.0412;
    const base=upper?.0192:.0217;
    f.lathe('cast-alloy',[[.004,base*.983],[.017,base*1.163],
      [height-.008,base],[height-.005,base*.93],[height,base*.84]],A.cast,19);
    band(f,'tyre',height-.006,base*.882,base*.969,.0028,A.gum,19);
    const face=f.shift(0,height,0);
    face.lathe('bright',[[-.0008,.014],[.0023,.014],[.0032,.0124]],A.satin,20);
    face.lathe('bright',[[.0026,.0101],[.0095,.0101],[.0107,.0089]],A.bronze,6);
    const o=[0,.0097,0];
    const grease=face.align(o,[0,.028,.0054]);
    grease.lathe('bright',[[0,.0044],[.0012,.0045],[.005,.0029],[.0066,.0037],
      [.0073,.0036],[.0085,.0021]],A.chrome,12);
    grease.ellipsoid('bright',[0,.0084,0],[.0014,.0008,.0014],A.iron,10,6);
    // Spring-wire lock through the hex. The two legs bend in opposite
    // directions behind it; one is clipped short to clear the spindle.
    const reach=upper?.0127:.0142;
    bend(face,'bright',[[.001,.0028,.011],[0,.006,.0097],[0,.006,-reach],
      [.001,.009,-reach-.0011],[.002,.007,-reach+.0009],[.001,.007,.011],
      [.003,.0028,.013],[.004,.0019,.011]],.00072,A.satin,.0013,6);
  }
  function steeringBoot(g,link,rack) {
    const f=g.align(link,rack,[0,0,1]);
    const L=Math.hypot(...sub(rack,link));
    // Jam nut, adjusting link and the pleated bellows at the rack end.
    f.lathe('bright',[[.017,.012],[.022,.0172],[.051,.0172],
      [.054,.014],[.061,.0132]],A.iron,16);
    f.lathe('bright',[[.061,.0128],[.062,.0163],[.073,.0163],
      [.074,.0149]],A.satin,6);
    const long=L-.107;
    const rings=[[long-.017,.0114],[long-.012,.0142],[long,.0142]];
    for(let i=0;i<6;i++) {
      const start=long+i*.0144;
      const r=.0211+.0012*i;
      rings.push([start+.004,r],[start+.0061,r+.0018],
        [start+.0086,r+.0019],[start+.0108,r],[start+.0144,r-.0059]);
    }
    rings.push([L-.017,.026],[L+.002,.0261],[L+.004,.0218]);
    f.lathe('tyre',rings,A.gum,17);
    band(f,'bright',long-.008,.013,.0159,.005,A.satin,19);
    band(f,'bright',L-.014,.024,.0276,.007,A.satin,22);
  }
  function spindleSnow(f,side,h) {
    const r=stream(11789+side*127);
    for(const end of [0,1]) {
      const length=r(.031,.054);
      const root=end?h-.057:.088;
      const kick=r(.0028,.0194)*(end?-1:1);
      // The forged upright sweeps aft from the pivot. Its broad face has
      // both taper and rake from the cut coordinates of the stock box.
      const outboard=(x,y,t)=>{
        const a=2*(root+t)/h-1;
        const depth=.0235*(1+.16*a);
        const z=x+kick+.0131*a;
        const shoulder=.63*Math.max(0,Math.abs(z-.0131*a)-.026);
        return [side*(depth+y-shoulder),root+t,z];
      };
      mark(f,24);
      S.accrete(f,outboard,r(.0137,.0246),length,r(.0123,.0218),
        9838+side*17+end,{flip:side<0,crumbs:r.int(7,19)});
      // A wet leading edge has a denser, partly transparent veneer. Its
      // centre falls into the fillet where the metal changes thickness.
      const lip=(x,y,t)=>{
        const u=root+t-.008;
        const a=2*u/h-1;
        const across=side*.008+x;
        const arc=.54*Math.max(0,Math.abs(across)-.013);
        return [across,u,-.0356+.0131*a-y+arc];
      };
      mark(f,26);
      S.accrete(f,lip,r(.0101,.0191),length*.74,r(.0109,.0215),
        8348+side*13+end,{ice:true,crumbs:6});
    }
    mark(f,7);
  }
  function front(g) {
    for(const side of sides) {
      const {x,foot}=ski(g,side);
      mark(g,7);
      const king=[x,foot,-.863],bottom=[x*.977,.133,-.86],upper=[x*.933,.336,-.821];
      bearing(g,...king,.0329,.111,A.dark);
      const upright=g.align(king,upper,[0,0,1]);
      const h=Math.hypot(...sub(upper,king));
      upright.box('cast-alloy',[0,h*.5,0],[.047,h,.072],A.cast,.0097,
        (p,n,t)=>{p[2]+=.0131*t[1];p[0]*=1+.16*t[1];return n;});
      upright.bar('bright',[side*.015,.038,-.019],[side*.019,h*.96,-.018],
        .014,.027,A.satin,.004);
      spindleSnow(upright,side,h);
      for(const [n,q] of [bottom,upper].entries()) {
        const r=n?.015:.018;
        g.ellipsoid('tyre',q,[.034,.033,.037],A.gum,14,10);
        g.pin('bright',sub(q,[0,.028,0]),add(q,[0,.033,0]),.019,A.satin,10);
        fastener(g,add(q,[0,.032,0]),[0,1,0],.0112);
        keeper(g,q,side,n===1);
        const base=side*(n?.24:.129);
        const near=[base,n?.389:.202,-1.079],far=[base,n?.377:.192,n?-.604:-.538];
        const joint=interp(q,near,.077);
        bend(g,'cast-alloy',[near,interp(joint,near,.18),q,interp(joint,far,.18),far],
          r,n?A.cast:A.dark,.032,12);
        g.pin('bright',interp(q,near,.58),interp(q,far,.57),r*.749,A.iron,9);
        for(const end of [near,far]) {
          const p=sub(end,[0,0,.026]),b=add(end,[0,0,.026]);
          g.pin('cast-alloy',p,b,r*1.38,A.dark,12);
          fastener(g,p,[0,0,-1],r*.578,0);
        }
      }
      const link=[x*.889,.176,-.735];
      g.bar('cast-alloy',bottom,link,.031,.026,A.cast,.004);
      const rack=[side*.146,.206,-.688];
      g.pin('bright',link,rack,.0097,A.chrome,10);
      steeringBoot(g,link,rack);
      g.ellipsoid('tyre',link,[.022,.024,.024],A.gum,13,8);
      fastener(g,add(link,[0,.018,0]),[0,1,0],.0098);
      mark(g,8);
      const anchor=[side*.438,.157,-.828],tower=[side*.279,.542,-.804];
      const spring=strut(g,anchor,tower,.0478,8.5,A.fire);
      g.pin('cast-alloy',tower,[side*.173,.493,-.812],.027,A.dark,13);
      const reservoir=g.align(anchor,tower,[1,0,0]).shift(0,.225,.069);
      reservoir.lathe('dye-alloy',[[0,.016],[.011,.022],[.086,.022],[.091,.016]],A.blue,18);
      for(const y of [.016,.069]) {
        band(reservoir,'bright',y,.021,.023,.0067,A.iron);
        reservoir.pin('bright',[0,y,0],[0,y,-.069],.006,A.iron,10);
      }
      mark(g,24);
      const r=stream(22873+side*217);
      const perch=Math.hypot(...sub(tower,anchor))*.22;
      // A lower spring cup retains half a turn of slush in the lee. Sweep
      // it on the machined seat, leaving the orange winding free above it.
      for(const back of [false,true]) {
        const heading=back?r(1.657,2.48):r(3.761,4.888);
        const seat=(x,y,t)=>{
          const a=heading+t/.047;
          const R=.0485+x;
          return [R*cos(a),perch+.0047+y,-R*sin(a)];
        };
        S.accrete(spring,seat,.0132,r(.022,.043),r(.0147,.0271),
          25361+side*61+Number(back),{flip:true,crumbs:13});
      }
      for(const z of [-.538,-1.079]) {
        const near=[side*.129,z<-.85?.202:.192,z];
        const forward=[side*.129,.202,-1.079];
        const knuckle=interp(bottom,forward,.077);
        const start=interp(knuckle,near,.18);
        const parent=g.align(start,near,[0,1,0]);
        const length=Math.hypot(...sub(near,start));
        for(let j=0;j<3;j++) {
          const seat=length*(.196+.276*j+r(-.047,.041));
          const phase=r(-.44,.74);
          // Inner face on the actual 18 mm radius A-arm, wrapped down
          // either side. Its last centimetre falls into the ball joint.
          const chart=(x,y,t)=>{
            const arc=x/.018+phase+.16*sin(t*87);
            return [(.0177+y)*sin(arc),seat+t,(.0177+y)*cos(arc)];
          };
          S.accrete(parent,chart,r(.013,.025),r(.037,.064),r(.009,.024),
            1321+97*side+(z<-.85?31:0)+j,{flip:true,n:39,crumbs:19});
        }
      }
    }
  }
  S.undercarriage=g=>{
    bellyTrack(g);
    slideFrame(g);
    bogies(g);
    front(g);
  };
})(Built.Sled);
