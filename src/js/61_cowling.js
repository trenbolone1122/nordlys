// Folded aluminium tunnel, punched boards, belly pan and fairings.
// One dimensioned loft controls the meeting lines. Each coloured panel has
// a return flange, its own free edge and a real gap. Mesh openings are cut
// out of the loft before the louvres, woven radiator nets and gaskets go in.
((S)=>{
  const {A,mark,span,sides,bend,fastener}=S;
  const {sin,cos,PI,abs}=Math;
  const {turn,lerp,clamp,stream,ease,vec:{add,mul,mad,cross,unit,sub,interp}}=Built;
  const curve=Land.curve;
  const deck=z=>.44+.048*z;
  const waist=z=>.223+.019*clamp((.53-z)/.51)-.018*clamp((z-.947)/.451);
  const bottom=z=>.189+.121*ease(.181,1.397,z)+.017*cos(z*5.43);
  function panels(g) {
    mark(g,9);
    const inner=z=>waist(z)-.0145;
    // A pressed shelf with stiff beads, the rear rails and the two returns
    // taking load from the saddle. Its underside is open above the belt.
    g.grid('cast-alloy',13,31,(u,t)=>{
      const z=lerp(-.191,1.456,t);
      return [inner(z)*(2*u-1),deck(z),z];
    },A.cast,{size:[.45,.013,1.647],flip:true});
    g.grid('cast-alloy',13,31,(u,t)=>{
      const z=lerp(-.191,1.456,t);
      return [inner(z)*(2*u-1),deck(z)-.014,z];
    },A.dark,{size:[.45,.013,1.647]});
    const rear=deck(1.448);
    g.box('cast-alloy',[0,rear-.037,1.446],[.411,.072,.019],A.cast,.0036);
    g.box('nylon',[0,rear-.019,1.448],[.459,.047,.031],A.black,.006);
    for(const x of [-.143,-.072,.072,.143]) {
      const y=deck(.066);
      g.bar('cast-alloy',[x,y,.066],[x,deck(1.414),1.414],.008,.009,A.cast,.002,[0,1,0]);
    }
    for(const side of sides) {
      const line=(z,t,layer=0)=>{
        const x=waist(z);
        const points=[[0,x-.027,deck(z)-.002],[.127,x-.009,deck(z)-.007],
          [.351,x,deck(z)-.025],[.77,x,lerp(deck(z),bottom(z),.836)],
          [.956,x-.003,bottom(z)],[1,x-.017,bottom(z)-.006]];
        return [side*(curve(points,t,1)-layer),curve(points,t,2),z];
      };
      for(const k of [0,1])
        g.grid('cast-alloy',44,18,(u,t)=>line(lerp(-.188,1.449,u),t,.0053*k),k?A.dark:A.cast,
          {flip:(side<0)!==!!k,size:[.024,.258,1.637]});
      for(const u of [.141,.663,.736,.94]) {
        const v=span(28,t=>line(lerp(-.104,1.442,t),u,-.001));
        g.pipe(u<.68?'bright':'cast-alloy',v,.0048,u<.68?A.satin:A.dark,8);
      }
      for(const row of [.427,.897]) {
        for(let k=0;k<21;k++) {
          const z=-.075+k*.0723;
          const p=line(z,row,-.002);
          fastener(g,p,[side,0,0],.0051,2);
        }
      }
      for(const z of [.288,.834,1.273,1.392]) {
        const p=line(z,.605,-.0006);
        g.shift(...p).pitch(-.141).box('cast-alloy',[0,0,0],[.0073,.12,.047],A.rim,.0027);
        for(const dy of [-.044,.044])
          fastener(g,add(p,[side*.004,dy,0]),[side,0,0],.0077,0);
      }
      const r=stream(91839+side*473);
      mark(g,26);
      // Dirty refrozen chunks accreted on the inside return, not an opaque
      // snow skirt that conceals the slide rails.
      for(let i=0;i<51;i++) {
        const z=r(.102,1.398),s=r(.872,.992);
        const h=r(.007,.029);
        const inner=r()<.522;
        const contact=(x,y,t)=>{
          const v=s+x/Math.max(.11,deck(z)-bottom(z));
          const fold=Math.max(0,v-1);
          const p=line(z+t,Math.min(v,1),inner?.0043+y:.0011-y);
          p[1]-=fold*.102;
          return p;
        };
        S.accrete(g,contact,h,.012+r()*.029,h*r(.58,1.29),13912+i+side*217,
          {flip:(side<0)!==inner,ice:i%5!==0,crumbs:4});
      }
      mark(g,9);
    }
  }
  function punch(f,w,d,r,detail) {
    // Turn the edge of a round hole up into a grip tooth. The other edge is
    // a rectangle shared with adjacent punches; there is no opaque floor.
    const unitHole=(u,v)=>{
      const a=u*turn;
      const x=cos(a),z=sin(a);
      const reach=.5/Math.max(abs(x)/w,abs(z)/d);
      const tooth=detail?.0049*Math.pow(.5+.5*cos(8*a),3):0;
      const sections=[[reach,-.006],[r+.004,-.006],[r,-.0011],[r,.0054+tooth],
                      [r+.0029,.0067+tooth],[r+.0047,.0011],[reach,.0002]];
      const [radius,y]=sections[Math.round(v*(sections.length-1))];
      return [radius*x,y,radius*z];
    };
    f.grid('cast-alloy',32,6,unitHole,A.cast,{wrapU:true,size:[w,.022,d]});
  }
  // The replaceable boot-edge insert sits just inboard of the outer tube.
  // Leave room around the socket screws at each punched division. A folded
  // tooth has two distinct bends: the stock rolls up and its top turns back
  // in to catch a boot. The stamped tip therefore shows a narrow highlight.
  function gripEdge(f,side,boat,z0,stride,count) {
    const x=boat-side*.0081;
    for(let j=0;j<count;j++) {
      const rear=z0+j*stride;
      const gap=f.shift(x,.0121,rear+stride*.5);
      gap.box('bright',[0,0,0],[.0061,.0079,.053],A.iron,.0017);
      for(const i of [-1,0,1]) {
        const tooth=gap.shift(0,.0037,i*.0147);
        const rise=.0068+(j%3===1&&i===0?.0017:0);
        tooth.box('bright',[0,rise*.5,0],[.0046,rise,.0117],A.satin,.00091,
          (p,n,t)=>{
            p[0]+=side*.00093*t[1];
            p[2]*=1-.271*t[1];
            return n;
          });
        tooth.box('bright',[-side*.0011,rise,0],[.0069,.0026,.0076],A.satin,.00073);
      }
      if(j%4===1) {
        // Short folded rib below the rail. Its inboard end shares the
        // nearest web between two punches, not the centre of a hole.
        const rib=f.shift(boat,-.0111,rear);
        rib.bar('cast-alloy',[0,0,0],[-side*.103,0,0],.0137,.0129,A.cast,.002);
        rib.bar('cast-alloy',[0,-.0117,0],[-side*.056,.0013,0],.0082,.0061,A.rim,.0014);
        fastener(rib,[0,-.0059,0],[0,-1,0],.0054,2);
      }
    }
  }
  function loadedRail(f,side,boat,z0,end) {
    // Slush flung out through a perforation wraps the lower quadrant of the
    // extrusion. Ice grows in discontinuous ridges downstream. The front
    // under the warm fairing is scoured; more of it lasts at the heel.
    const r=stream(96147+931*side);
    let tail=z0+r(.036,.133),i=0;
    while(tail<end-.045) {
      const span=Math.min(end-.011-tail,r(.052,.157));
      const centre=tail+.5*span;
      const cover=.71+.29*ease(-.12,.52,centre);
      const base=r(1.56,2.43),phase=r(0,turn);
      const lift=cover*r(.0146,.038);
      const seed=9987+side*173+17*i;
      // x is arclength transverse to the run. Contract the exposed side
      // less than the packed foot, with gravity pulling the lobe down.
      const fromRail=(x,y,t)=>{
        const bend=.139*sin(89*t+phase)+.112*cos(171*t-phase);
        const a=base+x/.0184+bend;
        const shell=.0143+y*.706;
        return [boat+side*shell*sin(a),shell*cos(a)-.367*Math.max(0,y),centre+t];
      };
      const ice=r()<.58;
      mark(f,ice?26:24);
      const patch=S.accrete(f,fromRail,r(.012,.0216),.53*span,lift,
        seed,{ice,flip:side<0,crumbs:r.int(8,21),sides:17});
      if(ice||r()<.42) {
        mark(f,26);
        // Anchor to a point on this specific plug, not a projected
        // centreline. Remove the rail rake so the growth is plumb.
        const count=span>.093&&r()<.7?2:1;
        for(let j=0;j<count;j++) {
          const pin=patch(r(.109,.211),.286+.425*j+r(-.067,.091));
          const q=f.shift(pin[0],pin[1]+.0017,pin[2]).pitch(.037);
          const height=cover*r(.018,.059)*(j?.63:1);
          Built.pendant(q,height,r(.0038,.0079),seed+j+5,.113);
        }
      }
      tail+=span+r(.007,.086);
      i++;
    }
    mark(f,10);
  }
  function runningBoard(g,side) {
    mark(g,10);
    const z0=-.145,count=17,stride=.063;
    const width=.057,inner=.226;
    const r=stream(34997+side*757);
    const b=g.shift(0,.227,0).pitch(-.037);
    const end=z0+count*stride;
    for(let j=0;j<count;j++) {
      for(let i=0;i<3;i++) {
        const x=side*(inner+width*(i+.5)),z=z0+stride*(j+.5);
        const q=b.shift(x,0,z);
        const aperture=(i+j)%2?.0181:.0152;
        punch(q,width,stride,aperture,i>0);
        if(r()<.396) {
          mark(q,26);
          const reach=r(.009,.035),ice=r()<.264;
          const root=r(-1.09,1.84)+(side<0?PI:0);
          const stem=aperture+.0024;
          const field=(x,y,t)=>{
            const a=root+t/stem;
            const tooth=i>0?.0037*Math.pow(.5+.5*cos(8*a),3):0;
            const lip=stem+x;
            const pressed=.38+.51*ease(.009,0,Math.abs(x));
            return [lip*cos(a),(.0053+tooth)*pressed+y,lip*sin(a)];
          };
          S.accrete(q,field,r(.006,.015),reach,r(.005,.018),
            4712+i+3*j+side*97,{ice,n:26,crumbs:r.int(4,15)});
          // An occasional arch bridges adjacent perforations. The last
          // grains key to bare metal between two teeth, not to open air.
          if(r()<.52) {
            const fillet=(x,y,t)=>[side*.026+x,y+.0001,t];
            S.accrete(q,fillet,r(.0043,.009),r(.014,.035),r(.0032,.0087),
              5767+j+side*137+i*21,{ice:r()<.13,n:24,crumbs:6});
          }
          mark(q,10);
        }
      }
    }
    const boat=side*(inner+3*width);
    b.pin('cast-alloy',[boat,0,z0-.036],[boat,0,end+.016],.0146,A.dark,16);
    b.pin('dye-alloy',[boat,.011,z0],[boat,.011,end],.0073,A.bronze,12);
    b.bar('cast-alloy',[side*inner,0,z0],[side*inner,0,end],.013,.021,A.dark,.0044,[0,1,0]);
    gripEdge(b,side,boat,z0,stride,count);
    loadedRail(b,side,boat,z0,end);
    for(let j=0;j<=count;j++) {
      const z=z0+stride*j;
      const v=b.shift(boat,.011,z);
      v.box('cast-alloy',[0,.001,0],[.0295,.0117,.017],A.rim,.0026);
      fastener(v,[0,.008,0],[0,1,0],.0049,1);
      if(j%4===0||j===count) {
        b.bar('bright',[side*inner,-.009,z],[boat,-.009,z],.021,.019,A.satin,.004,[0,1,0]);
        b.bar('dye-alloy',[side*(inner-.039),.128,z-.141],[boat,-.009,z],
          .015,.025,A.blue,.0035,[0,1,0]);
      }
    }
    bend(b,'cast-alloy',[[boat,0,end],[boat,.043,end+.069],
      [side*.332,.101,end+.106],[side*.227,.16,end+.163]],.0139,A.rim,.054,14);
    bend(b,'nylon',[[boat,0,z0],[boat,.026,z0-.069],[side*.358,.119,z0-.113],
      [side*.299,.154,z0-.117],[side*.221,.221,z0-.109]],.0143,A.basalt,.043,14);
  }
  const drawing=[
    // z, half beam, keel, chine, shoulder, spine
    [-1.293,.116,.317,.426,.49,.521],
    [-1.258,.169,.256,.421,.532,.551],
    [-1.216,.237,.214,.398,.556,.577],
    [-1.078,.322,.178,.404,.608,.67],
    [-.912,.384,.151,.428,.681,.747],
    [-.757,.406,.166,.451,.711,.838],
    [-.624,.42,.159,.414,.734,.876],
    [-.49,.418,.159,.377,.729,.923],
    [-.348,.397,.177,.337,.732,.954],
    [-.19,.365,.198,.298,.696,.911],
    [-.06,.311,.208,.311,.617,.789],
    [.069,.235,.228,.342,.526,.677],
    [.147,.192,.283,.399,.476,.537]
  ];
  const edge=(q,p,w)=>{
    const x=clamp(q);
    return .5+.5*((abs(x-p)-abs(x-p-w))/w);
  };
  function loft(side,part) {
    const raw=(z,t)=>{
      const w=curve(drawing,z,1),keel=curve(drawing,z,2),waist=curve(drawing,z,3);
      const arc=curve(drawing,z,4),ridge=curve(drawing,z,5);
      const nose=ease(-.657,-1.3,z),boot=ease(-.29,.126,z);
      if(part==='top') {
        const crown=lerp(ridge,arc,.193*t+.807*t**1.783);
        const fin=(.069-.021*nose)*ease(.583,.762,t)*ease(.871,.738,t);
        const seam=.014*ease(.147,.035,t);
        const groove=.019*ease(.32,.48,t)*ease(.667,.453,t);
        const camber=.644*sin(PI*clamp((z+1.29)/1.44))+.36;
        return [side*w*.744*t,crown+camber*(fin+seam-groove),z];
      }
      if(part==='side') {
        const shoulder=.753+.039*t;
        const facet=.122*edge(t,0,.269)+.109*edge(t,.284,.569);
        const notch=ease(.493,.553,t)*ease(.608,.567,t);
        const x=shoulder+facet-.006*t*t-.091*edge(t,.839,.16)-.024*notch;
        const y=lerp(arc,waist,t)+.02*t*(1-t)*(1-boot)-.011*notch;
        return [side*w*x,y,z];
      }
      const recess=ease(-1.09,-.878,z)*ease(-.442,-.743,z);
      const x=lerp(.918,.021,t)+.139*sin(t*PI)-.158*recess*sin(t*PI);
      const rounded=ease(.722,.061,t)*.177;
      const y=lerp(keel,waist,(1-t)**2.194+rounded*t);
      return [side*w*x,y,z];
    };
    const dir=(z,t)=>{
      const a=raw(z+.00017,t),b=raw(z-.00017,t);
      const above=raw(z,clamp(t+.00017)),below=raw(z,clamp(t-.00017));
      return mul(unit(cross(sub(a,b),sub(above,below))),side);
    };
    const at=(z,t,h=0)=>h===0?raw(z,t):mad(raw(z,t),dir(z,t),h);
    return {raw,dir,at,side};
  }
  function shell(g,skin,bounds,nu,nv,kind,item,d=.007,edgeKind='nylon') {
    const [a,b,c,e]=bounds;
    const {at,side}=skin;
    const p=(u,v,h)=>at(lerp(a,b,u),lerp(c,e,v),h);
    const size=[b-a,.34*(e-c),d];
    g.grid(kind,nu,nv,(u,v)=>p(u,v,0),item,{size,flip:side<0});
    g.grid('nylon',nu,nv,(u,v)=>p(u,v,-d),A.black,{size,flip:side>0});
    for(const k of [0,1]) {
      g.grid(edgeKind,nu,1,(u,v)=>p(u,k,-d*v),A.black,
        {size,flip:(side<0)===(k===0)});
      g.grid(edgeKind,1,nv,(u,v)=>p(k,v,-d*u),A.black,
        {size,flip:(side<0)===(k===0)});
    }
  }
  function inset(g,skin,limits,hole,nu,nv,kind,item,markIndex) {
    const [a,b,c,d]=limits,[e,f,l,m]=hole;
    const cut=(x,y,u,v,scale)=>{
      shell(g,skin,[x,y,u,v],Math.max(3,Math.round((y-x)/(b-a)*nu)),
        Math.max(3,Math.round((v-u)/(d-c)*nv)),kind,item,scale);
    };
    // Pixel-wide panel gaps come from the dark inner wrap, not lines painted
    // on one closed body. Suppress the inaccessible backs at the vent cavity.
    mark(g,markIndex);
    cut(a,b,c,l,.006);
    cut(a,b,m,d,.006);
    cut(a,e,l,m,.007);
    cut(f,b,l,m,.007);
  }
  function stripe(g,skin,a,b,lo,hi,item,h=.0014,kind='bonnet') {
    const shape=(x,t)=>typeof x==='number'?x:x(t);
    g.grid(kind,42,6,(u,v)=>{
      const t=lerp(shape(lo,u),shape(hi,u),v);
      return skin.at(lerp(a,b,u),t,h);
    },item,{size:[b-a,.072,.001],flip:skin.side<0});
  }
  function gasket(g,skin,hole,z,y,r,kind='tyre',item=A.gum) {
    const [a,b,c,d]=hole;
    for(const q of [c,d]) g.pipe(kind,span(18,t=>skin.at(lerp(a-z,b+z,t),q,y)),r,item,8);
    for(const p of [a,b]) g.pipe(kind,span(10,t=>skin.at(p,lerp(c,d,t),y)),r,item,8);
  }
  function radiator(g,skin,hole,vanes,top) {
    mark(g,14);
    const [a,b,c,d]=hole;
    const {at,side}=skin;
    const point=(u,t,h)=>at(lerp(a,b,u),lerp(c,d,t),h);
    const size=[.119,.042,b-a];
    g.grid('nylon',23,9,(u,t)=>point(u,t,-.036),A.blackGrip,{flip:side<0,size});
    for(const sign of [0,1]) {
      g.grid('nylon',23,2,(u,t)=>point(u,sign,-.035*t),A.basalt,{flip:(side>0)!==!!sign,size});
      g.grid('nylon',2,9,(u,t)=>point(sign,t,-.035*u),A.black,{flip:(side>0)!==!!sign,size});
    }
    gasket(g,skin,hole,.002,.001,.0042);
    // Interwoven expanded metal under the slats. Each oblique wire is clipped
    // against all four edges in parameter space before it follows the loft.
    const ratio=top?.446:.564;
    const width=top?.00078:.00097;
    for(const k of sides) {
      const steps=Math.ceil((b-a)/.014);
      const slope=k*ratio;
      for(let i=-steps;i<2*steps;i++) {
        const x=i/steps;
        const u=clamp(-x/slope),v=clamp((1-x)/slope);
        if(abs(u-v)<.016) continue;
        const list=span(11,t=>{
          const w=lerp(u,v,t);
          const z=x+w*slope;
          return point(z,w,-.012+.00074*cos(turn*steps*z)*k);
        });
        g.pipe('bright',list,width,A.tie,6);
      }
    }
    for(let j=0;j<vanes;j++) {
      const centre=(j+.68)/vanes;
      const v=top?.311:.42;
      const atBlade=(u,t)=>point(centre+(u-.5)*v/vanes,t,-.009+.023*u);
      for(const flip of [false,true])
        g.grid('nylon',3,11,(u,t)=>add(atBlade(u,t),[0,0,flip?.0016:0]),A.fibre,
          {size:[.013,.018,.096],flip:(side<0)!==flip});
      g.pipe('dye-alloy',span(12,t=>atBlade(1,t)),.0023,top?A.blue:A.bronze,7);
    }
    if(!top) for(const z of [a,b]) for(const t of [c,d])
      fastener(g,skin.at(z,t,.004),skin.dir(z,t),.0059,1);
  }
  function undertray(g) {
    mark(g,11);
    for(const side of sides) {
      const skin=loft(side,'base');
      shell(g,skin,[-1.291,.146,.014,1],63,17,'nylon',A.basalt,.008);
      stripe(g,skin,-1.196,.027,.132,.211,A.black,.002,'nylon');
      for(const t of [.05,.33,.472]) {
        const path=span(44,q=>skin.at(lerp(-1.217,.114,q),t,.001));
        g.pipe('nylon',path,t<.11?.008:.006,A.black,9);
      }
      for(const z of [-1.165,-.887,-.561,-.34,-.211,.037]) {
        fastener(g,skin.at(z,.073,.005),skin.dir(z,.073),.0079,1);
      }
      const vent=loft(side,'side');
      g.grid('nylon',62,5,(u,t)=>{
        const z=lerp(-1.297,.136,u);
        return interp(vent.at(z,.879,-.0184),skin.at(z,.109,-.011),t);
      },A.black,{size:[.08,.019,1.433],flip:side<0});
    }
    g.box('nylon',[0,.333,-.018],[.417,.217,.35],A.black,.026);
    g.box('nylon',[0,.39,-1.259],[.224,.166,.071],A.basalt,.017);
    g.box('nylon',[0,.463,-1.282],[.229,.116,.027],A.black,.013);
    for(let i=0;i<6;i++)
      g.box('cast-alloy',[0,.429+i*.014,-1.299],[.181,.0063,.014],A.dark,.0018);
    const hoop=[
      [-.319,.377,-.738],[-.366,.344,-.941],[-.316,.286,-1.194],
      [-.159,.302,-1.328],[.159,.302,-1.328],[.316,.286,-1.194],
      [.366,.344,-.941],[.319,.377,-.738]
    ];
    bend(g,'dye-alloy',hoop,.019,A.blue,.106,17,8);
    bend(g,'cast-alloy',[[-.168,.204,-.524],[-.211,.144,-.997],
      [-.14,.183,-1.289],[.14,.183,-1.289],[.211,.144,-.997],[.168,.204,-.524]],
      .012,A.cast,.11,12);
    for(const side of sides) {
      const v=side*.114;
      g.bar('cast-alloy',[v,.189,-1.289],[v,.34,-1.307],.039,.02,A.dark,.004);
      for(const dy of [.213,.321])
        fastener(g,[v,dy,-1.319],[0,0,-1],.0078,1);
    }
    mark(g,26);
    const r=stream(61294);
    for(let i=0;i<19;i++) {
      const x=r(-.219,.218),y=abs(x)>.139?.278:.289;
      const z=-1.327+.77*Math.max(0,abs(x)-.144)+r(-.009,.008);
      Built.pendant(g.shift(x,y,z),r(.019,.087),r(.0039,.0087),61295+i);
    }
    for(const side of sides) for(let j=0;j<5;j++) {
      const z=-1.17+j*.043;
      const x=side*(.317+(z+1.17)*.202);
      Built.pendant(g.shift(x,.282+(z+1.17)*.217,z),r(.021,.103),r(.0036,.0076),81682+j+side*79);
    }
  }
  function thaw(g,skin,seed,hole) {
    mark(g,25);
    const r=stream(seed),[a,b,c,d]=hole;
    for(let i=0;i<386;i++) {
      const z=r(-1.07,-.295),t=r(.041,.968);
      if(z>a-.009&&z<b+.009&&t>c-.025&&t<d+.025) continue;
      const drop=.00084+.00303*r()**2.048;
      const p=skin.at(z,t,drop*.046),n=skin.dir(z,t);
      const patch=g.align(p,add(p,n));
      patch.ellipsoid('bead',[0,0,0],[drop,drop*r(.491,.774),drop*r(1.06,1.75)],
        A.chrome,8,5,(x,y,z)=>1+.083*cos(3*x+4*z)-.073*z);
      if(drop>.00314&&r()<.482) {
        // Keep the runnel in loft coordinates; droplets do not float when
        // the cowling vibrates at the engine's idle frequency.
        const trail=span(6,(_,j)=>skin.at(z+j*.0027,t+j*.0012,.00017));
        g.pipe('bead',trail,f=>drop*(.41-.324*f),A.chrome,6);
      }
    }
  }
  function cowling(g) {
    undertray(g);
    S.vents=[];
    for(const side of sides) {
      const crown=loft(side,'top'),panel=loft(side,'side');
      const top=[-.874,-.676,.206,.419];
      const cheek=[-.83,-.493,.32,.721];
      inset(g,crown,[-1.29,.141,.0047,.995],top,72,32,'bonnet',A.red,12);
      stripe(g,crown,-1.21,.104,.012,.077,A.ink);
      stripe(g,crown,-1.177,-.29,t=>.428+.32*t,t=>.447+.32*t,A.white,.0013);
      stripe(g,crown,-1.142,-.377,t=>.458+.303*t,t=>.463+.304*t,A.gold,.0017,'dye-alloy');
      stripe(g,crown,-1.177,-.119,t=>.683+.188*t,t=>.716+.221*t,A.ruby,.0016);
      mark(g,13);
      g.pipe('tyre',span(51,u=>crown.at(lerp(-1.29,.132,u),.995,-.005)),.0073,A.gum,10);
      inset(g,panel,[-1.289,.136,.008,.991],cheek,72,26,'bonnet',A.ink,13);
      // Unlettered paint bands. The exposed colour wedges taper along the
      // rider's shin rather than ending square at the door of the belt cover.
      stripe(g,panel,-1.226,.087,t=>.038+.054*t,t=>.265-.097*t,A.red);
      stripe(g,panel,-1.163,-.047,t=>.301-.082*t,t=>.319-.084*t,A.white);
      stripe(g,panel,-1.171,.034,t=>.747+.02*t,t=>.865+.098*t,A.ruby);
      stripe(g,panel,-.352,.083,t=>.415+.245*t,t=>.681+.091*t,A.red);
      stripe(g,panel,-.231,.071,t=>.351+.246*t,t=>.387+.251*t,A.white);
      radiator(g,crown,top,5,true);
      radiator(g,panel,cheek,7,false);
      S.vents.push(crown.at(-.766,.308,.017));
      for(const [z,t] of [[-1.215,.291],[-1.097,.713],[-.874,.858],[-.334,.762],
        [-.116,.174],[-.076,.836],[.036,.323],[.107,.791]]) {
        const p=panel.at(z,t,.0015),n=panel.dir(z,t);
        fastener(g,p,n,.0072,1);
      }
      for(const z of [-1.024,-.327,-.146]) {
        const p=panel.at(z,.051,.003),n=panel.dir(z,.051);
        const catchBody=g.align(p,add(p,n));
        catchBody.box('nylon',[0,0,0],[.072,.019,.042],A.basalt,.0067);
        catchBody.box('tyre',[0,.01,0],[.052,.016,.032],A.gum,.0041);
        catchBody.pin('bright',[-.028,.016,-.02],[-.028,.016,.02],.0037,A.chrome,8);
        fastener(catchBody,[.023,.017,0],[0,1,0],.0048,1);
      }
      thaw(g,crown,42895+side*371,top);
    }
  }
  S.tunnel=g=>{
    panels(g);
    for(const side of sides) runningBoard(g,side);
  };
  S.deck=deck;
  S.loft=loft;
  S.bonnet=cowling;
})(Built.Sled);
