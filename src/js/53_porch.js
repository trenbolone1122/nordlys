// Covered stoops and timber galleries. Stiles through lantern are 52 layers
// 1–5. Here: 6 turned columns, 7 carved knee brackets, 8 rails and balusters,
// 9 pegged deck over posts with joists and a stone plinth, 10 the tread pack,
// 11 braced canopy, 12 household bench and its snow.
Object.assign(Built, (() => {
  const {stream,keyToSeed,clamp,lerp,vec:{sub,len,mid}}=Built;
  function dimensions(h,W) {
    const full=h.porch==='gallery'||h.porch==='loggia';
    const steps=h.id==='steps';
    const x=steps?-.281:full?0:W.doorPos;
    const d=h.id==='steps'?1.91:h.kind==='cabin'?1.43:
      full?1.86:h.porch==='gable'?1.29:h.id==='lantern'?.97:1.17;
    const w=steps?W.length-1.34:full?W.length-.39:h.porch==='square'?2.48:h.porch==='gable'?2.39:2.02;
    const door=W.doorPos-x;
    const gap=h.id==='garnet'?.894:steps?1.071:full?.969:h.porch==='gable'?.994:.849;
    const post=w*.5-.131, axis=d-.154;
    const up=h.porch==='gable'?2.194:h.kind==='cabin'?2.136:2.165;
    const turned=full||h.kind==='red'||h.id==='lantern';
    // The gallery above the deep plinth has a small exposed terrace. It
    // serves the side return, so the stair is clear of the door swing and
    // both gallery posts remain directly above the foundation.
    const terrace=h.id==='garnet'?2.971:0;
    const entry=terrace?post+gap:door;
    return {x,w,d,up,door,gap,post,axis,full,turned,entry,terrace,threshold:h.base};
  }
  function column(f,h,p,height,tag) {
    if(__STAGE__) f.shop.section='porch:6';
    const stock={...h.P.strut,seed:keyToSeed(h.seed,tag)};
    const radius=h.kind==='cabin'?.075:h.porch==='gallery'?.059:.049;
    const r=radius;
    const bevel=h.tier===0?.006:0;
    const ringCount=[14,9,7][h.tier];
    const socket=height*.28;
    const head=height*.83;
    f.box('wood',[0,(socket-.019)*.5,0],[r*2,socket+.042,r*2],stock,bevel);
    f.box('wood',[0,(height+head)*.5,0],[r*2,height-head+.021,r*2],stock,bevel);
    const turn=p.turned&&h.kind!=='cabin';
    if(turn) {
      const spindle=[[socket-.019,1],[socket+.029,.984],[socket+.045,1.19],
        [socket+.069,1.16],[socket+.082,.93],[socket+.094,.93],
        [socket+.106,1.02],[socket+.138,.793],[socket+.222,.706],
        [height*.5,.753],[height*.64,.77],[head-.22,.741],[head-.182,.78],
        [head-.14,.954],[head-.123,.926],[head-.105,.784],[head-.087,.814],
        [head-.054,1.118],[head-.019,1.12],[head+.012,.93]];
      f.lathe('wood',spindle.map(([y,x])=>[y,x*r]),stock,ringCount);
    } else if(h.kind==='cabin') {
      const peeled=[[socket-.023,r*1.07],[socket+.05,r],[height*.5,r*1.032],
        [head-.032,r*.957],[head+.02,r]];
      f.lathe('wood',peeled,stock,ringCount);
    } else {
      f.box('wood',[0,(head+socket)*.5,0],[1.86*r,head-socket+.019,1.86*r],stock,bevel);
    }
    f.box('wood',[0,.069,0],[2.241*r,.127,r*2.241],h.P.trim,bevel);
    f.box('wood',[0,.143,0],[2.47*r,.031,r*2.47],h.P.strut,bevel);
    f.box('wood',[0,height-.043,0],[r*2.39,.069,r*2.39],h.P.trim,bevel);
    f.box('wood',[0,height-.013,0],[r*2.77,.031,r*2.77],h.P.trim,bevel);
    const base=h.P.iron;
    f.box('iron',[0,.009,0],[.167,.043,.167],base,.004);
    if(h.tier===0) {
      f.box('iron',[0,.065,.067],[.074,.116,.015],base,.003);
      Built.bolt(f,0,.065,.075,1,.011);
    }
    f.cap([0,.003,.065],.211,.121,.043,{nu:5,nv:3,slump:.158});
  }
  function bracket(f,h,up,span) {
    if(__STAGE__) f.shop.section='porch:7';
    const frame=f.shift(0,up,0);
    const knee=.83*span;
    const satin=h.P.strut;
    frame.bar('wood',[.047,-knee,0],[span,-.049,0],.077,.088,satin,h.tier?0:.007);
    // A curved spandrel inside the brace, saw-cut from two thinner boards.
    const curve=[0,.125,.25,.375,.5,.625,.75,.875,1];
    const path=curve.map(t=>[.072+.94*span*(1-Math.cos(t*Math.PI*.5)),
      -.072-.87*knee*(1.-Math.sin(t*Math.PI*.5)),.021]);
    if(h.kind!=='cabin') {
      frame.pipe('wood',path,.023,satin,h.tier===0?9:6);
      frame.pipe('wood',path.map(q=>[q[0],q[1],-.021]),.022,h.P.trim,h.tier===0?8:5);
      const rn=.091*span;
      frame.pin('wood',[span*.27,-knee*.27,-.049],[span*.27,-knee*.27,.049],
        rn,h.P.trim,10);
    }
    if(h.tier===0) {
      Built.bolt(frame,.074,-knee+.031,.043,1,.0108);
      Built.bolt(frame,span-.053,-.079,.043,1,.0108);
    }
  }
  function balustrade(f,h,a,b,seed) {
    if(__STAGE__) f.shop.section='porch:8';
    const span=len(sub(b,a));
    if(span<.165) return;
    const g=f.shift(...mid(a,b)).yaw(Math.atan2(a[2]-b[2],b[0]-a[0]));
    const r=stream(seed);
    const hand=.806+r(-.013,.013),low=.139;
    const u=span*.5;
    const log=h.kind==='cabin';
    const horizontal=h.id==='steps';
    const trim=log||horizontal?h.P.deck:h.P.trim;
    const baluster=log||horizontal?h.P.strut:h.P.sash;
    g.box('wood',[0,low,0],[span,.076,.074],baluster,h.tier?0:.005);
    g.box('wood',[0,hand-.039,0],[span,.071,.084],trim,h.tier?0:.0036);
    g.box('wood',[0,hand+.004,0],[span+.029,.042,.118],trim,.006);
    g.cap([0,hand+.025,0],span+.034,.149,r(.054,.083),{slump:.079});
    if(horizontal) {
      // The older gallery has horizontal splat rails, with a double
      // radius to throw the rain clear and pins beside the spindles.
      for(const y of [.328,.567]) {
        const beam=g.shift(0,y,.027);
        beam.box('wood',[0,0,0],[span,.091,.039],h.P.deck,.0053);
        beam.pin('wood',[-u-.007,.037,.018],[u+.007,.037,.018],
          .014,h.P.soffit,11);
        beam.cap([0,.041,.008],span+.017,.077,r(.014,.036),
          {nu:23,nv:5,slump:.201});
        for(const sg of [-1,1]) Built.bolt(beam,sg*(u-.043),0,.024,1,.011);
      }
    }
    const n=Math.max(1,Math.round(span/(horizontal?.536:log?.235:.174)));
    for(let i=1;i<n;i++) {
      const x=(i/n-.5)*span;
      const post=g.shift(x,0,horizontal?-.023:0);
      const coat={...baluster,seed:keyToSeed(seed,13*i)};
      const radius=r(.022,.028);
      const normal=h.tier===0;
      if(log||h.id==='lantern'||h.porch!=='gallery') {
        post.box('wood',[0,(hand+low-.044)*.5,0],[.045,hand-low-.037,.052],
          coat,normal?.0025:0);
      } else {
        const shape=[[low+.024,.97],[low+.104,.98],[low+.118,1.28],
          [low+.144,1.26],[low+.157,.76],[low+.198,.692],[.426,.902],[.476,.975],
          [.519,.965],[.543,.815],[.579,.71],[.621,.788],[.654,1.132],
          [.679,1.117],[hand-.058,.931]];
        post.lathe('wood',shape.map(([y,v])=>[y,radius*v]),coat,normal?9:6);
      }
    }
    for(const x of [-u,u]) {
      const post=g.shift(x,0,0);
      post.box('wood',[0,.438,0],[.093,.88,.093],trim,.004);
      post.box('wood',[0,.862,0],[.134,.042,.134],baluster,.0043);
      post.cap([0,.881,0],.168,.158,r(.053,.104),{nu:5,nv:4});
      if(h.tier===0) {
        Built.bolt(post,0,.768,.047,1,.009);
        Built.bolt(post,0,low,.047,1,.009);
      }
    }
    // Snow against the bottom rail packs higher between the balusters.
    g.cap([0,low+.019,.028],span,.087,.024,{slump:.21});
  }
  function decking(f,h,p) {
    if(__STAGE__) f.shop.section='porch:9';
    const w=p.w+p.terrace,d=p.d;
    // The porch joinery uses the centre of the old doorway as reference;
    // abutments and sleepers follow the full width of the extended deck.
    f=f.shift(p.terrace*.5,0,0);
    const n=Math.ceil(d/.153);
    const r=stream(h.seed+93717);
    const legs=p.terrace?[-.426*w,-.187*w,.018*w,.237*w,.426*w]:[-.426*w,0,.426*w];
    for(const x of legs) {
      f.box('wood',[x,-.127,d*.5],[.123,.153,d+.043],h.P.deck,.006);
      // Bearing blocks below the outer sleeper sit behind the mortared
      // face; the pier must not project through the joints in the rubble.
      const backed=p.terrace||h.id==='steps'||h.kind==='cabin';
      for(const z of [p.terrace?.267:.15,d-(backed?.262:.178)]) {
        const [X,Y,Z]=f.point([x,0,z]);
        const foot=Math.max(h.base+.364,Y-Land.height(X,Z)+.274);
        f.box('stone',[x,-(foot+.04)*.5,z],[.278,foot-.04,.273],h.P.stone,.016);
      }
    }
    f.box('wood',[0,-.121,d-.04],[w+.013,.151,.109],h.P.deck,.006);
    const width=d/n;
    for(let j=0;j<n;j++) {
      const z=(j+.5)*width;
      const t={...h.P.deck,seed:keyToSeed(h.seed,247+j)};
      f.box('wood',[0,-.031,z],[w+r(.0,.046),.058,width-r(.003,.007)],t,h.tier===0?.003:0);
      if(h.tier===0) for(const x of legs)
        f.pin('iron',[x,-.004,z],[x,.0005,z],.0058,h.P.iron,7);
    }
    const load=r(.045,.092);
    f.cap([0,-.003,d*.5],w+.083,d+.031,load,{
      nu:h.tier?18:Math.max(17,Math.ceil(w/.082)),nv:h.tier?7:17,slump:.083,
      soft:true,returned:h.tier===1,
      height:(sx,sz,x,z)=>{
        const path=x-p.door+.081*Math.cos(z*3.7);
        let trodden=Math.exp(-Math.pow(path/.491,4));
        if(p.terrace) {
          const a=x+p.terrace*.5-p.door,b=p.entry-p.door;
          const bend=z+.036+.084*Math.sin(x*3.47);
          const cross=Math.hypot(Math.max(0,-a,a-b),bend);
          const left=Math.hypot(a,Math.max(0,bend)),right=Math.hypot(a-b,Math.min(0,bend));
          const lane=Math.min(cross,left,right);
          trodden=Math.exp(-Math.pow(lane/.395,4));
        }
        const bare=.26+.74*Math.pow(Math.abs(sx),3)+.63*Math.pow(.5+.5*sz,4);
        const pile=p.terrace?1.36+.57*Math.cos(2.25*x-1.61*z):1;
        return Math.max(.093,pile*bare*(1.-.86*trodden));
      }
    });
    if(h.id==='garnet'||h.id==='steps'||h.kind==='cabin') {
      // Sound all faces of a backed gallery, not just the porch piers. On
      // a crossfall the grade at one corner may be well below the house
      // datum. The long wall and the two returns have to bond at that foot.
      const faces=[[f.shift(0,0,d-.104),w-.094]];
      for(const sg of [-1,1]) {
        const flank=f.shift(sg*(w*.5-.111),0,d*.5).yaw(sg*Math.PI*.5);
        faces.push([flank,d-.161]);
      }
      if(p.terrace) {
        const back=f.shift(w*.5-p.terrace*.5,0,.094).yaw(Math.PI);
        faces.push([back,p.terrace-.143]);
      }
      let bottom=p.terrace?-1.573:-h.base-.14;
      for(const [edge,width] of faces) {
        const n=Math.ceil(width/.127);
        for(let i=0;i<=n;i++)for(const depth of [-.101,.034,.131]) {
          const [X,Y,Z]=edge.point([(i/n-.5)*(width+.021),0,depth]);
          bottom=Math.min(bottom,Land.height(X,Z)-Y-.157);
        }
      }
      for(const [edge,width] of faces)
        Built.rubbleCourse(edge,h,width,bottom,-.164,!!p.terrace);
    }
  }
  // Powder caught against the bearing course. The rear of the sheet
  // penetrates the split-stone face; all three free edges go back below
  // the surveyed snow. On an exposed corner the crest sits just short of
  // the tread, but on a buried corner only the tip of the stone is visible.
  function toeReturn(toe,h,w) {
    const r=stream(751*h.seed+933);
    const bias=r(-.114,.146),wave=r(.2,6.2),swing=r(.08,.38);
    const slope=r(.069,.115);
    const yAt=(x,z)=>{
      const [X,Y,Z]=toe.point([x,0,z]);
      return Land.height(X,Z)-Y;
    };
    const cut=h.tier?42:108;
    const points=Array.from({length:cut+1},(_,i)=>{
      const sx=i*2/cut-1, x=sx*(w*.5+.383);
      const grade=yAt(x,.141);
      const lane=.134+.866*(1-Math.exp(-Math.pow((x+bias)/.351,4)));
      const out=clamp((Math.abs(x)-w*.5+.051)/.404);
      const fall=1.-out*out*(3-2*out);
      const ridges=.5+.33*Math.sin(13.25*x+wave)+.17*Math.cos(29.36*x-wave);
      const contour=.11*Math.sin(3.41*x+wave)+.086*Math.cos(9.77*x+wave);
      const rise=Math.min(.155,Math.max(.0,-grade-.023));
      const volume=lane*fall*rise*(.86+.113*ridges+.46*contour);
      const scale=slope+.024*ridges+.179*volume;
      return {sx,x,ridges,grade,volume,scale};
    });
    toe.grid('snow',cut,h.tier?19:46,(u,v,i)=>{
      const {sx,x,ridges,grade,volume,scale}=points[i];
      // Carry the lee side underneath the stone. On the exposed cheek the
      // roll hooks back around the block and only meets the ground behind it.
      const shoulder=Built.ease(w*.5-.204,w*.5+.216,Math.abs(x));
      const z=-.318+v*1.07;
      const drift=.138+.019*ridges;
      const xx=x+v*v*swing*(1.-Math.pow(sx,4))*.297;
      const wind=.007*Math.sin(42*x+17.63*z+wave)*Math.cos(.56*wave+29.79*z);
      const back=1.-Built.ease(-.026,.107,z);
      const d=(z-drift+wind+.074*shoulder)/(scale+.109*shoulder+.054*back);
      const crown=Math.exp(-Math.pow(Math.abs(d),1.79));
      const surface=yAt(xx,z);
      const rolled=lerp(surface,grade,.43*crown);
      const run=.167*Built.ease(.018,.356,z);
      const height=volume*(crown+run*Math.exp(-d*d*.207));
      const sink=.019*(1-Math.exp(-Math.pow(d*.93,2)))+.066*Math.abs(sx)**20+
        .062*(1.-Built.ease(-.316,-.163,z));
      return [xx,rolled+height-sink,z];
    },undefined,{flip:true});
  }
  function stair(f,h,p) {
    if(__STAGE__) f.shop.section='porch:10';
    const r=stream(h.seed*97);
    const top=f.shift(p.entry,0,p.d);
    const w=p.gap*2-.065,depth=p.terrace?.264:.313;
    // Measure the whole line of travel rather than the centre of the last
    // step. A slope across the stair or a bank on one side can bury an
    // intermediate nose at an apparently good rise. The sides are allowed
    // to drift over; the middle course must have a continuous opening.
    const gaps=[];
    for(let j=1;j<=8;j++) {
      let least=Infinity;
      for(let k=-3;k<=3;k++) {
        const [X,Y,Z]=top.point([k*.075,0,j*depth-.003]);
        least=Math.min(least,Y-Land.height(X,Z));
      }
      gaps.push(least);
    }
    let count=2,drop=.32,error=Infinity;
    for(let n=2;n<=8;n++) {
      const free=gaps[n-1],travel=free-.027;
      let maxRise=.216;
      for(let j=1;j<n;j++)maxRise=Math.min(maxRise,(gaps[j-1]-.048)/j);
      const d=clamp(travel,.076*n,n*Math.max(.076,maxRise));
      const loss=Math.abs(.164-d/n)+.48*Math.abs(travel-d)+
        2.3*Math.max(0,d/n-maxRise);
      if(loss<error){error=loss;count=n;drop=d;}
    }
    const rise=drop/count;
    const snow=r(.041,.088);
    for(let i=0;i<count;i++) {
      const k=i+1;
      const g=top.shift(0,-rise*k,(k-.5)*depth);
      const tread={...h.P.deck,seed:keyToSeed(h.seed,k*471)};
      g.box('wood',[0,rise*.5,-depth*.46],[w-.06,rise,.039],{...h.P.door,gain:0},.0033);
      // A housed riser: the external end is rebated around the sloping
      // stringer. Fixing heads and the exposed cove catch light beneath
      // the tread above, rather than a single flat, apparently open slot.
      const face=-depth*.46+.0195;
      const fillet={...h.P.deck,seed:keyToSeed(h.seed,k*487)};
      g.box('wood',[0,rise-.074,face+.001],[w-.07,.029,.019],fillet,.0049);
      for(const sign of [-1,1]) {
        const rack={...h.P.iron,seed:keyToSeed(h.seed,533*k+sign)};
        const x=sign*(w/2-.079);
        g.pin('iron',[x,rise*.433,face-.001],[x,rise*.433,face+.006],.012,rack,8,.009);
        const edge=g.shift(sign*(w*.5-.048),-.062,0);
        edge.box('wood',[0,-rise*.5,0],[.052,rise+.003,depth-.019],fillet,.004,(p,n,q)=>{
          // A birdsmouth. The exposed end passes under the tread nose;
          // the other end tucks into the load-bearing stringer.
          p[1]+=(1.-q[1])*.201*rise*(1.-q[2]);
          return n;
        });
      }
      g.box('wood',[0,-.032,0],[w,.062,depth+.024],tread,.005);
      g.box('iron',[0,-.015,depth*.5+.01],[w-.028,.019,.015],h.P.iron,.0027);
      for(const x of [-w*.438,0,w*.438])
        g.pin('iron',[x,-.005,.108],[x,.003,.108],.0077,h.P.iron,7);
      g.cap([0,-.002,0],w+.042,depth+.039,snow,{
        nu:h.tier?9:35,nv:h.tier?3:12,slump:.147,soft:true,
        height:(sx,sz,x)=>{
          const foot=x+.156*(k%2===0?-1:1);
          const patch=Math.exp(-Math.pow(foot/.108,4)-Math.pow(sz*.863,4));
          const lane=Math.exp(-Math.pow(x/.461,4));
          return Math.max(.047,.84+.44*Math.abs(sx)**4-.696*lane-.206*patch);
        }
      });
    }
    // A span of bare air under the lowest tread lets blown powder pack
    // behind the stringers. Bed two rough-split pieces of local granite
    // between the toe blocks wherever the cross-slope exposes the soffit.
    const toe=top.shift(0,-drop,count*depth-.14);
    const half=w*.5-.169;
    let fall=0;
    for(let k=-8;k<=8;k++)for(const z of [-.12,0,.12]) {
      const [X,Y,Z]=toe.point([half*k/8,0,z]);
      fall=Math.max(fall,Y-Land.height(X,Z));
    }
    if(fall>.103) {
      const r=stream(h.seed+73171),split=half*r(-.239,.211);
      const deep=Math.max(.347,fall+.176);
      for(const [a,b] of [[-half,split],[split,half]]) {
        const stone={...h.P.stone,seed:r(.04,511.6),ink:r.one([0x555050,0x484749,0x655c56])};
        const offset=r(-.011,.01),depth=r(.208,.238);
        const broken=Array.from({length:8},()=>r(-.006,.011));
        toe.box('stone',[(a+b)*.5,-(deep+.054)*.5,offset],
          [b-a+.003,deep-.054,depth],stone,.012,(p,n,u)=>{
            const k=(u[0]>0?1:0)+(u[1]>0?2:0)+(u[2]>0?4:0);
            p[2]+=broken[k];
            p[1]+=.27*broken[k];
            return n;
          });
      }
      toeReturn(toe,h,w);
    }
    for(const side of [-1,1]) {
      const x=side*(w/2-.073);
      top.bar('wood',[x,-.143,-.048],[x,-drop-.207,count*depth-.008],
        .102,.152,h.P.deck,.005,[0,1,0]);
      const low=top.shift(x,-drop,count*depth-.134);
      low.box('stone',[0,-.188,0],[.198,.361,.225],h.P.stone,.016);
      if(count>=4) {
        const a=[x,.748,-.039],b=[x,.748-drop,(count-.34)*depth];
        low.box('wood',[0,.354,0],[.092,.908,.092],h.P.strut,.004);
        Built.rail(top,a,b,.078,.092,.007,h.P.trim,.061);
        low.cap([0,.792,0],.126,.132,.059,{nu:4,nv:4});
        if(p.terrace) {
          // Joining bars end at the underside of the handrail. The two
          // end newels and the narrow cheek collect different snow loads.
          for(let k=1;k<count;k++) {
            const z=k*depth-.129;
            const y=.748-drop*(z+.039)/(b[2]+.039);
            const upright=top.shift(x,y,z);
            upright.box('wood',[0,-.44,0],[.046,.862,.046],h.P.sash,.0045);
            Built.bolt(upright,0,-.094,.021,1,.0087);
            upright.cap([0,-.773,.02],.079,.084,.047,{nu:5,nv:4});
          }
        }
      }
    }
  }
  function shelter(f,h,p) {
    if(__STAGE__) f.shop.section='porch:11';
    const {w,d,axis,up}=p;
    const tall=h.porch==='gable',over=tall?.225:.171;
    const depth=d+.171,shelf=h.P.soffit;
    f.box('wood',[0,up+.071,axis],[w+.097,.161,.147],h.P.trim,.006);
    for(const side of [-1,1])
      f.box('wood',[side*p.post,up+.057,d*.5],[.139,.127,d],shelf,.006);
    if(tall) {
      const a=.396, v=(w*.5+over)/Math.cos(a);
      const roofY=up+.155+Math.tan(a)*(w*.5);
      for(const side of [-1,1]) {
        const g=f.shift(0,roofY,0).roll(-side*a);
        g.box('roof',[side*v*.5,0,depth*.5],[v+.034,.101,depth],h.P.roof,.006);
        g.box('wood',[side*v*.5,-.049,depth],[v+.019,.143,.062],h.P.trim,.007);
        const pieces=Math.ceil(v/.148);
        for(let j=0;j<pieces;j++) {
          const x=side*(j+.5)*v/pieces;
          g.box('wood',[x,-.063,depth*.5],[v/pieces-.004,.027,depth],shelf,h.tier?0:.002);
        }
        Built.roofPillow(g.shift(side*v*.5,.044,depth*.5),v+.076,depth+.106,.239,
          h.seed+side*37,{small:true});
        const drip=g.shift(side*v,0,depth*.5).roll(side*a).yaw(side*Math.PI*.5);
        Built.iceLine(drip,depth,h.seed*12+side,false,.48);
      }
      const y=up+.095,apex=roofY-.094;
      f.bar('wood',[0,y,d],[0,apex,d],.094,.089,h.P.strut,.008);
      for(const sg of [-1,1])
        f.bar('wood',[sg*w*.446,y,d],[0,apex,d],.067,.074,h.P.strut,.006);
    } else {
      const slope=h.id==='lantern'?.084:h.kind==='cabin'?.202:.14;
      const g=f.shift(0,up+.184+axis*Math.tan(slope),0).pitch(slope);
      const L=depth/Math.cos(slope);
      const span=w+2*over;
      g.box('roof',[0,0,L*.5],[span,.093,L],h.P.roof,.004);
      const count=Math.ceil(span/.137);
      for(let j=0;j<count;j++) {
        const x=span*((j+.5)/count-.5);
        g.box('wood',[x,-.058,L*.5],[span/count-.003,.029,L],shelf,h.tier?0:.0026);
        if(h.id==='steps'||h.id==='lantern') {
          // The gallery is tied to the last free rafter by exposed clouts.
          // Its thin reeded edge breaks the long highlight from the mantle.
          const c=g.shift(x,-.071,L-.109);
          const metal=j%6===0?h.P.iron:h.P.brass;
          c.pin('iron',[0,.002,0],[0,-.011,0],.0139,metal,8,.018);
          c.pin('iron',[0,-.011,0],[0,-.016,0],.018,metal,10,.011);
          if(j%3===1) {
            const rib=g.shift(x,-.098,L*.5);
            rib.box('wood',[0,0,0],[.043,.058,L-.017],h.P.soffit,.006);
            rib.pin('wood',[0,-.029,-L*.487],[0,-.029,L*.475],
              .0076,h.P.strut,10);
          }
        }
      }
      g.box('wood',[0,-.038,L],[span+.057,.16,.068],h.P.trim,.005);
      for(const sg of [-1,1])
        g.box('wood',[sg*span*.5,-.031,L*.5],[.058,.134,L],h.P.trim,.0067);
      Built.roofPillow(g.shift(0,.036,L*.5),span+.148,L+.116,
        h.pack*.714,h.seed*79,{small:true,porch:h.porch==='gallery'});
      Built.iceLine(g.shift(0,.038,L+.073).pitch(-slope),span+.087,h.seed*431,h.id==='lantern',.53);
    }
  }
  function bench(f,h,p) {
    if(__STAGE__) f.shop.section='porch:12';
    const g=f.shift(p.post-1.016,0,.388);
    const oak=h.P.deck;
    for(const x of [-.539,.539]) {
      for(const side of [-1,1]) {
        const z=side*.174;
        g.bar('wood',[x,0,z],[x,.444,side*.128],.075,.064,oak,.0043);
      }
      g.box('wood',[x,.374,0],[.074,.068,.419],oak,.005);
      g.bar('wood',[x,.25,-.138],[x,.831,-.21],.078,.062,oak,.004);
    }
    for(let j=0;j<4;j++)
      g.box('wood',[0,.438,.11*(j-1.5)],[1.331,.053,.102],oak,.0046);
    for(let j=0;j<2;j++)
      g.box('wood',[0,.622+.139*j,-.153-.024*j],[1.302,.112,.047],oak,.005);
    g.cap([0,.457,0],1.368,.461,.051,{nu:11,nv:5,slump:.184});
    for(const x of [-.539,.539]) Built.bolt(g,x,.622,-.129,1,.009);
  }
  function porch(base,h,W) {
    const p=dimensions(h,W);
    const f=base.shift(p.x,h.base,0);
    decking(f,h,p);
    stair(f,h,p);
    const {post,axis,up,door,gap}=p;
    if(p.terrace) {
      const far=p.w*.5+p.terrace-.117;
      balustrade(f,h,[p.entry+gap,0,axis],[far,0,axis],h.seed*373);
      balustrade(f,h,[far,0,.091],[far,0,axis],h.seed*374);
      balustrade(f,h,[post,0,.091],[far,0,.091],h.seed*375);
      const a=[-post,0,axis],b=[post,0,axis];
      balustrade(f,h,a,b,h.seed*376);
      for(const side of [-1,1]) {
        const inside=f.shift(door+side*.838,0,axis);
        column(inside,h,p,up,379+side);
        for(const q of [0,Math.PI]) bracket(inside.yaw(q),h,up,.431);
      }
    }
    for(const sg of [-1,1]) {
      const end=f.shift(sg*post,0,axis);
      column(end,h,p,up,911+sg);
      bracket(end.yaw(sg<0?0:Math.PI),h,up,Math.min(.556,post*.43));
      bracket(end.yaw(Math.PI*.5),h,up,.425);
      if(p.full) {
        const outer=[sg*post,0,axis],inner=[door+sg*gap,0,axis];
        if(!p.terrace) balustrade(f,h,outer,inner,h.seed*946+sg);
        if(!p.terrace||sg<0) balustrade(f,h,[sg*post,0,.087],outer,h.seed*306+sg);
        if(!p.terrace&&h.porch==='gallery'&&Math.abs(inner[0]-outer[0])>1.54) {
          const post=f.shift(...inner);
          column(post,h,p,up,823+sg);
          for(const q of [0,Math.PI])
            bracket(post.yaw(q),h,up,.431);
        }
      }
    }
    shelter(f,h,p);
    if(p.full&&post>2.25) bench(f,h,p);
  }
  return {porch,porchPlan:dimensions};
})());
