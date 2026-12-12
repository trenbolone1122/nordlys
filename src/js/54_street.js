// Bridge: 1 pegged timber piers and built-up stringers, 2 independently crowned
// deck planks with joints, 3 mortised posts, 4 handrails and lap-jointed X braces,
// 5 clamping bolts and iron straps, 6 trampled snow between full edges.
// Fences: 1 staggered footings, 2 mortise rails, 3 split wedges / picketed span,
// 4 fastener heads, 5 shifted snow at each foot, 6 slump and feathered snow.
// Lamps: 1 buried base and bolted flange, 2 turned cast-iron standard, 3 rolled
// seams, fire box and finial, 4 four separate glazed lights, 5 visible mantle,
// 6 cap snow and foot contact. Atmospheric bloom lives in the film renderer.
Object.assign(Built, (() => {
  const {stream,finish,Workshop,lerp,clamp,turn,vec:{sub,add,mid,len,interp}}=Built;
  const iron=finish(0x383638,1,.42);
  const zinc=finish(0x716f69,3,.42);
  const oak=finish(0x796050,9,.67);
  const aged=finish(0x624937,9,.82);
  const post=finish(0x634939,7,.68);
  function bolt(f,x,y,z,side=1,r=.014) {
    const p=[x,y,z],q=[x,y,z+side*.007];
    f.pin('iron',p,q,r*1.19,iron,8);
    f.pin('iron',q,[x,y,q[2]+side*r*.69],r,zinc,6);
  }
  // A quartered pole: retain the round cambium on one cheek, the first two
  // froe cuts on the other. Each wedge opens along a slightly different fibre.
  function riven(g,span,w,d,coat,rand) {
    const edge=[[.49,-.51],[.51,.20],[.42,.401],[.24,.51],[-.094,.49],
      [-.32,.367],[-.52,.06],[-.43,-.502]];
    const twist=rand(-.16,.19),drift=rand(-.012,.012),phase=rand(0,turn);
    const knots=edge.map(([y,z])=>[y*w*rand(.92,1.04),z*d*rand(.87,1.12)]);
    const end=knots.map(()=>rand(-.011,.012));
    const at=(i,u)=>{
      const [y,z]=knots[i];
      const a=(u-.5)*twist,c=Math.cos(a),s=Math.sin(a);
      const lift=.0032*Math.sin(4.7*u+phase);
      const run=drift*(.5-.5*Math.cos(turn*u))+.002*Math.sin(phase+17.3*u+i);
      return [(span+.014+end[i])*(u-.5),y*c-z*s+lift,y*s+z*c+run];
    };
    const item={...coat,seed:rand(.1,466)};
    for(let i=0;i<knots.length;i++) {
      const j=(i+1)%knots.length;
      g.grid('wood',13,1,(u,v)=>at(v?j:i,u),item,{
        size:[span,w,d],flip:true,
        cut:(u,v,p)=>[2*u-1,2*p[1]/w,2*p[2]/d]
      });
    }
    for(const u of [0,1])g.plate('wood',knots.map((_,i)=>at(i,u)),item,u===0);
  }
  function rail(f,a,b,w,d,r,material,capHeight,split=null) {
    const centre=mid(a,b),dx=b[0]-a[0],dz=b[2]-a[2];
    const h=b[1]-a[1], length=Math.sqrt(dx*dx+dz*dz);
    const yaw=Math.atan2(-dz,dx);
    const g=f.shift(...centre).yaw(yaw).roll(Math.atan2(h,length));
    const span=Math.hypot(length,h);
    if(split) riven(g,span,w,d,material,split);
    else g.box('wood',[0,0,0],[span+.014,w,d],material,r);
    if(__STAGE__) f.shop.section=f.shop.section.replace(/^(bridge|fence):\d+$/,'$1:6');
    if(capHeight>0)
      g.cap([0,w/2-.007,0],span+.054,d+.048,capHeight,{slump:.093});
  }
  // A loose deck pumps fine snow down through each open joint. The
  // depression at the top starts wider than the break in the compacted
  // layer on each plank. Sample both in the frame of the actual arch,
  // not the local UVs of a board. Where the two holes overlap the
  // underlying boards, their worn edge bevels and the gap become visible.
  function deckWear(boards,pitch) {
    const r=stream(713416);
    // A travelling heel loads a joint only when the sole falls astride
    // it. Offset the two streams of traffic and consider every strike
    // that could load the joint, not independent cuts at every board.
    const strikes=[];
    const stride=(side,first,centre,step,weight)=>{
      for(let i=-8;i<=8;i++) {
        const leg=(i%2===0?1:-1)*side;
        const z=first+i*step+r(-.052,.052);
        const rut=.081*Math.sin(z*1.13)+.049*Math.cos(z*2.177);
        // The lighter set arcs from the hedge across the lamp shadow.
        const path=centre+(side<0?.229*Math.sin(.537*z-.67):0);
        const x=path-rut+leg*r(.107,.172)+r(-.046,.058);
        strikes.push({x,z,leg,side,
          drift:r(-.169,.13)+leg*.073,
          impact:weight*r(.89,1.41),width:r(.057,.102),slide:r(.055,.148)});
      }
    };
    stride(1,.963,.413,.663,1.08);
    stride(-1,.151,-.267,.692,.68);
    const seams=Array.from({length:boards+1},(_,j)=>{
      const z=(j-boards*.5)*pitch;
      const blows=strikes.filter(b=>Math.abs(b.z-z)<.319+.5*pitch);
      return {z,blows,radius:r(.008,.016),angle:r(.08,turn)};
    });
    function load(strike,x,z) {
      const along=(z-strike.z)*strike.side;
      const lateral=x-strike.x-strike.drift*along;
      const rear=Math.hypot(lateral/(.796*strike.width),(along+.063)/(.052+.147*strike.slide));
      const toe=Math.hypot((lateral-.017*strike.leg)/strike.width,(along-.075)/.107);
      // A worn outer heel and flatter toe box leave a waist over the arch.
      const deep=.937*Math.exp(-Math.pow(rear,3.1))+.758*Math.exp(-Math.pow(toe,3.7));
      const drag=.171*Math.exp(-Math.pow(lateral/strike.width,2)-Math.pow(along/.172,2));
      return strike.impact*(deep+drag);
    }
    return (x,z,upper)=>{
      const k=Math.round(z/pitch+boards*.5);
      if(k<=0||k>=boards)return 0;
      const slit=seams[k];
      const end=Math.abs(z-slit.z);
      if(!slit.blows.length)return 0;
      const {angle,radius}=slit;
      let impulse=0,sole=0;
      for(const strike of slit.blows) {
        if(Math.abs(x-strike.x)>.314)continue;
        impulse+=load(strike,x,slit.z);
        sole+=load(strike,x,z);
      }
      // The broad transverse bearing cannot pump; it also traps powder.
      const bearing=(boards*pitch-.37)/3;
      impulse*=Built.ease(.116,.41,Math.abs(slit.z-bearing));
      const packed=clamp((upper?.624:.517)*sole,0,.786);
      if(impulse<.03||end>.102)return packed;
      const grit=.41*Math.sin(26.7*x+angle)+.26*Math.sin(67.4*x-angle)+
        .19*Math.cos(91.3*x+angle+14*z)+.14*Math.sin(169.4*x-angle);
      const cut=impulse*(.951+.227*grit);
      const force=Built.ease(.172,1.063,cut);
      const into=.0037*grit+.0026*Math.cos(38.9*x+angle);
      const open=radius*(.37+.79*force)+into;
      const wall=(upper?.061:.037)+.011*Math.sin(13.6*x-angle)*force;
      const contact=Math.max(.003,open+(upper?.0082:0));
      const eroded=1-Built.ease(contact,Math.max(contact+.008,contact+wall),end);
      const wind=Built.ease(.09,.82,cut);
      const cutback=eroded*force+(1.-force)*.32*wind*Math.exp(-Math.pow(end/.049,2));
      return packed+(1.-packed)*cutback*(1.-Built.ease(.082,.102,end));
    };
  }
  function crossingCap(f,s,crown,boards,pitch,wear) {
    // Sustained use compresses successive courses of the deposited snow.
    // The upper, wind-broken layer is continuous over the transverse joints;
    // in isolated bare patches the snow caps on individual boards emerge.
    const worn=(x,z)=>{
      const line=.126*Math.sin(1.1*z)-.047*Math.sin(2.11*z);
      const lane=x+line;
      const centre=Math.exp(-Math.pow(lane/.642,4));
      const runners=Math.exp(-Math.pow((Math.abs(lane-.037)-.243)/.077,2));
      const step=Math.floor(z/.644+.5);
      const ankle=step%2===0?-.103:.103;
      const u=lane-ankle+.04*Math.sin(step*13.12),v=z-.644*step;
      const cut=Math.exp(-Math.pow(u/.086,4)-Math.pow(v/.176,4));
      return .067*centre+.0094*runners+.0121*cut;
    };
    const snow=(x,z)=>{
      const plate=.0046*Math.cos(turn*z/pitch+.026*Math.sin(x*4.74));
      const pocket=.0061*Math.sin(5.61*z+3.71*x)+.0042*Math.sin(18.64*x-7.51*z);
      const bank=Math.exp(-Math.pow((Math.abs(x)-.927)/.344,2));
      // A seam of firn gathers on both sides of the transverse bearing.
      // On the high side it thins to a toe-worn slot, away from the lane
      // it merges into the powder that has piled on each abutment shoe.
      const seam=z-(s.d-.37)*2/6;
      const slough=.63+.37*Math.cos(2.67*x+.48*Math.sin(5.316*x));
      const lip=.055+.028*slough+.007*Math.sin(14.44*x);
      const saddle=Math.exp(-Math.pow(seam/(.23+.093*slough),4));
      const pack=.089+plate+pocket+bank*(.052+.021*Math.sin(z*3.73-x))+saddle*lip;
      const mantle=Math.max(.014,pack-worn(x,z));
      return crown(z)+lerp(mantle,-.018,wear(x,z,true));
    };
    const half=s.w*.5+.086;
    const edge=t=>t*2-1;
    const across=226,down=boards*27;
    if(__STAGE__) f.shop.section='bridge:6';
    const top=(u,v)=>{
      const x=edge(u)*half,z=edge(v)*(s.d*.5-.015);
      const dist=Math.min(half-Math.abs(x),s.d*.5-Math.abs(z));
      const roll=Built.ease(.0,.106,dist);
      const y=lerp(crown(z)-.018,snow(x,z),roll);
      return [x,y,z];
    };
    f.grid('snow',across,down,top,undefined,{flip:true});
    // Abutment transverse threshold and its projecting shoes. The bearing
    // ties both sides of the lower, sloping approach to the main arch.
    for(const sign of [-1,1]) {
      const x=sign*(s.w*.5-.144);
      const z=(s.d-.37)*2/6;
      const g=f.shift(x,crown(z),z);
      if(__STAGE__) f.shop.section='bridge:1';
      g.box('wood',[sign*.112,-.113,0],[.856,.301,.261],aged,.027);
      g.pin('wood',[sign*.384,-1.17,0],[sign*.384,-.064,0],.103,aged,16,.095);
      g.box('iron',[sign*.246,.031,0],[.335,.027,.247],iron,.005);
      if(__STAGE__) f.shop.section='bridge:5';
      for(const side of [-1,1]) bolt(g,sign*(.316+.061*side),-.083,.129,1,.014);
      g.bar('wood',[sign*.023,.737,-.093],[sign*.44,.038,0],.076,.097,aged,.005);
      if(__STAGE__) f.shop.section='bridge:6';
      g.cap([sign*.31,.038,-.014],.475,.335,.091,{nu:13,nv:9,slump:.171});
      g.ellipsoid('snow',[sign*.193,.064,.037],[.102,.087,.18],undefined,13,8);
    }
    if(__STAGE__) f.shop.section='bridge:1';
    const z=(s.d-.37)*2/6;
    f.box('wood',[0,crown(z)-.123,z],[s.w+.141,.372,.196],aged,.017);
    if(__STAGE__) f.shop.section='bridge:6';
    f.cap([0,crown(z)+.057,z],s.w+.182,.266,.053,{
      nu:53,nv:7,slump:.145,height:(sx,sz,x)=>1.-.41*Math.exp(-Math.pow(x/.57,4))
    });
  }
  function bridge(scene) {
    const s=Built.bridge;
    const w=new Workshop('North crossing',113708);
    const centre=.5*(Land.grade(s.x,s.z-s.d/2)+Land.grade(s.x,s.z+s.d/2))+.033;
    const f=w.frame([s.x,centre,s.z],s.yaw);
    const rand=stream(w.seed);
    const crown=z=>.161*(1-(2*z/s.d)**2);
    const hand=.916;
    if(__STAGE__) w.section='bridge:1';
    // The centre piles sit on the floor of the scour. Columns continue below
    // terrain even on the downhill end; no floating centre support.
    for(const u of [-.98,-.42,.42,.98]) {
      const z=u*s.d*.5;
      for(const dir of [-1,1]) {
        const x=dir*(s.w*.5-.15);
        f.pin('wood',[x,-1.42,z],[x,crown(z)-.31,z],.143,aged,12,.125);
        f.pin('iron',[x,crown(z)-.48,z],[x,crown(z)-.385,z],.147,iron,12);
      }
      f.box('wood',[0,crown(z)-.325,z],[s.w+.18,.193,.224],aged,.012);
    }
    for(const x of [-1.05,-.37,.37,1.05]) {
      for(let n=0;n<6;n++) {
        const z0=s.d*(n/6-.5),z1=z0+s.d/6;
        f.bar('wood',[x,crown(z0)-.184,z0],[x,crown(z1)-.184,z1],
          .153,.233,aged,.012,[0,1,0]);
      }
    }
    const boards=36,pitch=s.d/boards;
    const wear=deckWear(boards,pitch);
    for(let j=0;j<boards;j++) {
      const z=(j+.5-boards/2)*pitch, sag=crown(z)+rand(-.006,.006);
      const length=s.w+rand(.22,.41);
      const x0=rand(-.025,.025),slope=Math.atan(1.288*z/(s.d*s.d));
      const plank=f.shift(x0,sag,z).pitch(slope);
      const coat=finish(rand()>.6?0x87694c:0x765840,9,rand(.54,.88),centre);
      if(__STAGE__) w.section='bridge:2';
      plank.box('wood',[0,-.054,0],[length,.104,pitch-rand(.003,.017)],coat,.0041);
      if(!N.block) {
        if(__STAGE__) w.section='bridge:6';
        const snow=rand(.067,.097);
        plank.cap([0,-.006,0],length+.018,pitch+.048,snow,{
          nu:156,nv:24,slump:.06,soft:true,
          height:(sx,sz,x,t)=>{
            const worn=Math.exp(-Math.pow(Math.abs(x+.13*Math.sin(z*1.1))/.59,4));
            const contact=z+t*Math.cos(slope)-.006*Math.sin(slope);
            const compact=wear(x0+x,contact,false);
            return (1-.65*worn+.39*Math.pow(Math.abs(sx),5)-.043*sz)*(1.-compact);
          }
        });
        if(__STAGE__) w.section='bridge:5';
        for(const x of [-1.06,1.06]) {
          for(const d of [-.058,.058])
            plank.pin('iron',[x,-.008,d],[x,.004,d],.012,iron,6);
        }
      } else plank.box('snow',[0,.02,0],[length,.052,pitch-.007]);
    }
    if(!N.block) crossingCap(f,s,crown,boards,pitch,wear);
    const n=6;
    for(const sign of [-1,1]) {
      const x=sign*(s.w*.5-.146);
      const z=i=>(i/n-.5)*(s.d-.37);
      for(let i=0;i<=n;i++) {
        const a=z(i),y=crown(a);
        const postFoot=f.shift(x,y,a);
        if(__STAGE__) w.section='bridge:3';
        postFoot.box('wood',[0,.35,0],[.122,1.18,.124],post,.006);
        if(__STAGE__) w.section='bridge:5';
        postFoot.box('iron',[sign*.069,-.018,0],[.022,.3,.135],iron,.004);
        if(!N.block) {
          const shoe=postFoot.yaw(sign*Math.PI/2);
          for(const b of [-.112,.072,.791]) bolt(shoe,0,b,.079,1,.016);
        }
        if(i===n) continue;
        const b=z(i+1),t=crown(b);
        if(__STAGE__) w.section='bridge:4';
        rail(f,[x,y+hand,a],[x,t+hand,b],.109,.147,.012,oak,N.block?0:rand(.084,.119));
        if(__STAGE__) w.section='bridge:4';
        rail(f,[x,y+.192,a],[x,t+.192,b],.083,.107,.007,post,N.block?0:.034);
        if(__STAGE__) w.section='bridge:4';
        for(const k of [-1,1]) {
          const X=x+k*.029;
          const lo=k<0?.23:hand-.06,hi=k>0?.23:hand-.06;
          f.bar('wood',[X,y+lo,a+.024],[X,t+hi,b-.024],.082,.05,aged,.004,[1,0,0]);
        }
        if(__STAGE__) w.section='bridge:5';
        if(!N.block) bolt(f.shift(x,(y+t)*.5+.546,(a+b)/2).yaw(sign*Math.PI/2),0,0,.055);
      }
      for(const end of [-1,1]) {
        const Z=end*(s.d*.5-.188);
        if(__STAGE__) w.section='bridge:4';
        f.bar('wood',[x,crown(Z)+.795,Z],[x+sign*.35,crown(Z)+.04,Z],
          .096,.107,aged,.007);
        if(__STAGE__) w.section='bridge:5';
        f.box('iron',[x+sign*.323,crown(Z)+.006,Z],[.178,.065,.125],iron,.006);
      }
    }
    const group=w.join(scene);
    if(__STAGE__) group.userData.fixture={
      rail:[f,[s.w*.5-.145,.717,crown(0)],103,11,.5,42],
      shoe:[f,[s.w*.5-.136,.165,1.328],86,19,.5,43],
      deck:[f,[.818,.192,-.596],117,43,.5,41],
      frame:[f,[0,.38,0],37,14,9.72,44]
    };
  }
  function fence(scene,name,type,nodes,seed) {
    const isPicket=type==='picket', r=stream(seed);
    const far=nodes[0][0]>15||nodes[0][0]<-20||nodes[0][1]<-40;
    const w=new Workshop('Snow fence '+name,seed,far?1:0), split=r.fork(662);
    const f=w.frame();
    // The rails at the lip of the grove are already half buried. Measure
    // both mortises along the same driven post, not from the distant grade.
    const buried=name==='grove'?.489:name==='lane'?.691:name==='grey-bank'?.892:
      name==='east'||name==='east-return'?.708:name==='garden'?.873:1;
    const height=r(.818,1.027)*buried;
    const dense=r(.154,.203)*(name==='grey-bank'?1.183:name.includes('garden')?1.116:1);
    const planks=finish(isPicket?r.one([0x695847,0x867264,0x79604b]):0x6a5845,7,r(.47,.88));
    const snowLoad=r(.047,.092), ring=r(.082,.115);
    const points=[];
    for(let j=0;j<nodes.length-1;j++) {
      const a=nodes[j],b=nodes[j+1];
      const m=Math.max(1,Math.round(Math.hypot(a[0]-b[0],a[1]-b[1])/r(1.71,2.37)));
      for(let k=0;k<=m;k++) {
        if(k===0&&j>0) continue;
        const x=lerp(a[0],b[0],k/m)+r(-.017,.017);
        const z=lerp(a[1],b[1],k/m)+r(-.017,.017);
        points.push([x,Land.grade(x,z),z]);
      }
    }
    let fixture;
    for(let i=0;i<points.length;i++) {
      const a=points[i],b=points[i+1]||points[i-1];
      const yaw=Math.atan2(a[2]-b[2],b[0]-a[0]);
      const g=f.shift(...a).yaw(yaw).roll(r(-.056,.056)).pitch(r(-.043,.043));
      const wide=ring*r(.91,1.13), h=height+r(-.052,.11);
      if(__STAGE__&&i===Math.floor(points.length*.5)) {
        fixture={
          rail:[g,[.013,height*.788,.055],16,13,.5,41],
          shoe:[g,[0,.076,.008],12,17,.5,41],
          post:[g,[0,.51,0],14,8,3.97,49]
        };
      }
      if(__STAGE__) w.section='fence:1';
      g.box('wood',[0,(h-.33)*.5,0],[wide,h+.33,wide],planks,far?0:.004);
      if(!N.block) {
        if(__STAGE__) w.section='fence:6';
        g.cap([0,h-.009,0],wide+.048,wide+.041,snowLoad*r(.77,1.06),{nu:4,nv:3});
        const foot=Land.height(a[0],a[2])-a[1];
        if(__STAGE__) w.section='fence:5';
        g.ellipsoid('snow',[0,foot-.037,0],[wide*.97,.066,wide*1.33],undefined,8,4);
      }
      if(i===points.length-1) break;
      const span=len(sub(b,a));
      for(const y of [.27*buried,height*.774]) {
        const railWidth=isPicket?.063:.094;
        const front=g.z.map(t=>t*(isPicket?-.017:.009));
        const p=add(g.point([0,y,0]),front),q=add(add(b,front),[0,y,0]);
        const load=N.block?0:(y>.3?snowLoad:snowLoad*.4);
        if(__STAGE__) w.section='fence:2';
        rail(f,p,q,railWidth,isPicket?.042:.066,far?0:.004,oak,load,
          isPicket||N.block?null:split);
        if(!isPicket&&!N.block) {
          // A pair of cleats traps this rail in the open mortise. The
          // end of the driven wedge projects above the cheek.
          if(__STAGE__) w.section='fence:3';
          for(const side of [-1,1]) {
            const wedge=g.shift(side*(wide*.5+.023),y-.008,.014).roll(side*.138);
            wedge.prism('wood',[[-.012,-.062],[.005,-.06],[.016,.063],[-.014,.067]],
              .019,.037,aged);
          }
        }
        if(__STAGE__) w.section='fence:4';
        if(!N.block) bolt(g,0,y,wide*.5,1,.013);
      }
      if(!isPicket) continue;
      const count=Math.max(1,Math.floor(span/dense)), dw=dense*(name==='grey-bank'?.217:.349);
      for(let k=1;k<count;k++) {
        const p=interp(a,b,k/count);
        const stud=f.shift(...p).yaw(yaw).shift(0,0,.028)
          .roll(r(-.029,.029)).pitch(r(-.028,.028));
        const H=height*.964+r(-.053,.033),width=dw*r(.85,1.18);
        if(__STAGE__) w.section='fence:3';
        stud.box('wood',[0,(H-.25)*.5,0],[width,H+.25,.037],planks,far?0:.002);
        if(!N.block) {
          const tip=[[-width/2,H],[width/2,H],[r(-.014,.014),H+.037]];
          stud.prism('wood',tip,0,.037,planks);
          if(__STAGE__) w.section='fence:6';
          stud.cap([0,H+.006,0],width+.033,.073,snowLoad*.65,{nu:3,nv:3});
          if(__STAGE__) w.section='fence:4';
          for(const y of [.27*buried,height*.774]) {
            if(!far) stud.pin('iron',[0,y,.017],[0,y,.022],.0068,zinc,6);
          }
        }
      }
    }
    const group=w.join(scene);
    if(__STAGE__) group.userData.fixture=fixture;
  }
  // Snow on a four-hipped hood is broad at the rolled edge and closer
  // to round where it thaws against the hot brass neck. The iron drawing
  // below gives circumradii. This survey instead records half-widths, in
  // metres, from the underside of the return up to the inner melt well.
  function lampDrift(f,q,seed,standard) {
    const r=stream(977*seed+35641);
    const level=r(.92,1.13)*(standard?1.11:.926);
    const lee=r(-.71,.57);
    const phase=r(.2,turn);
    const rows=[
      [.179,.139,8.7,0], [.176,.154,8.7,.11], [.174,.163,8.6,.29],
      [.176,.169,8.5,.38], [.182,.173,8.4,.45], [.191,.175,8.3,.51],
      [.201,.174,8.1,.56], [.211,.171,7.8,.64], [.222,.164,7.5,.73],
      [.231,.154,7.1,.81], [.242,.139,6.7,.88], [.251,.121,6.4,.96],
      [.261,.103,6.1,1], [.270,.085,5.9,.97], [.276,.069,5.6,.83],
      [.278,.058,5.4,.65], [.277,.049,5.3,.41], [.274,.042,5.5,.15],
      [.269,.037,5.7,0], [.259,.031,5.9,0]
    ];
    const lobes=Array.from({length:r.int(3,6)},()=>({
      a:r(0,turn),reach:r(.091,.256),drop:r(.005,.019),shift:r(-.004,.009)
    }));
    const section=(a,j)=>{
      const c=Math.cos(a),s=-Math.sin(a);
      const [y,w,n,m]=rows[j];
      const breeze=c*f.x[0]+s*f.z[0]+lee*(c*f.x[2]+s*f.z[2]);
      let drop=0,warp=0;
      for(const patch of lobes) {
        const d=2.*Math.sin(.5*(a-patch.a))/patch.reach;
        const drift=Math.exp(-d*d);
        drop+=patch.drop*drift;
        warp+=patch.shift*drift;
      }
      const scroll=Math.sin(3*a+phase)+.47*Math.sin(7*a-phase)+.18*Math.cos(19*a+phase);
      const ripple=.00132*Math.sin(a*13+17.2*w+phase)+.00104*Math.sin(a*8-31.3*w+phase);
      const heel=Math.exp(-Math.pow((j-3.81)/4.37,2));
      const radial=.0037*breeze+.00191*scroll+.71*ripple+heel*warp;
      const pile=.0077*breeze+.00284*scroll+ripple;
      const width=w+radial*m;
      const radius=width/(Math.abs(c)**n+Math.abs(s)**n)**(1/n);
      const height=y+m*(.039*(level-1.)+pile)-heel*drop;
      return [q*radius*c,q*height,q*radius*s];
    };
    f.grid('snow',f.tier?40:96,rows.length-1,(u,v,i,j)=>section(u*turn,j),
      undefined,{wrapU:true});
    // Repeated thaws leave a narrow transparent fringe at the heavy
    // points of the lip, not a second circular ring around the burner.
    for(let i=0;i<lobes.length;i++) {
      const {a,drop}=lobes[i];
      const p=section(a,3);
      if(drop<.008)continue;
      const rim=f.shift(p[0]*.974,p[1]+.004*q,p[2]*.974);
      const width=r(.0034,.0071)*q;
      Built.pendant(rim,q*(.006+drop*1.46),width,seed*417+i,.039);
      if(f.tier===0) {
        const laps=r.int(3,7);
        for(let j=0;j<laps;j++) {
          const off=section(a+r(-.134,.172),r.int(3,8));
          const size=q*r(.0012,.0042);
          f.ellipsoid('snow',off,[size*1.13,size*.74,size],undefined,9,5);
        }
      }
    }
  }
  function lantern(f,scale=1,energy=1,seed=1,standard=false) {
    const q=scale;
    const brass=finish(0x9e7343,2,.24);
    const globe=finish(0xffc274,1,.13,0,energy*5.65,seed);
    const pole=finish(0x322f2e,1,.51);
    const r=stream(seed);
    const shape=[[-.317,.029],[-.281,.049],[-.267,.072],[-.247,.071],
      [-.239,.083],[-.219,.081],[-.203,.112],[-.19,.124],[-.175,.081]];
    const draw=rows=>rows.map(([y,w])=>[y*q,w*q]);
    if(__STAGE__&&standard) f.shop.section='lamp:3';
    f.lathe('iron',draw(shape),pole,12);
    f.box('iron',[0,-.18*q,0],[.208*q,.036*q,.208*q],iron,.004*q);
    if(N.block) f.box('wick',[0,0,0],[.18*q,.33*q,.18*q],globe);
    else {
      f.lathe('iron',draw([[-.17,.057],[-.137,.054],[-.128,.035],[-.115,.043],[-.091,.029]]),
        brass,12);
      if(__STAGE__&&standard) f.shop.section='lamp:5';
      f.ellipsoid('wick',[0,.01*q,0],[.064*q,.132*q,.064*q],globe,12,8);
      f.pin('wick',[0,-.113*q,0],[0,.107*q,0],.021*q,globe,9,.032*q);
    }
    for(let side=0;side<4;side++) {
      const g=f.yaw(side*Math.PI/2);
      const p=[.09*q,-.165*q,.09*q],t=[.139*q,.164*q,.139*q];
      if(__STAGE__&&standard) f.shop.section='lamp:3';
      g.bar('iron',p,t,.014*q,.014*q,pole,.002*q);
      g.bar('iron',[-.141*q,.154*q,.141*q],[.141*q,.154*q,.141*q],.021*q,.022*q,iron,.003*q);
      if(!N.block) {
        const glass=finish(0xffd591,1,r(.009,.045),0,energy*1.27,seed+side*2.13);
        if(__STAGE__&&standard) f.shop.section='lamp:4';
        g.plate('glass',[[-p[0],p[1],p[2]],p,t,[-t[0],t[1],t[2]]],glass);
        if(__STAGE__&&standard) f.shop.section='lamp:3';
        g.bar('iron',[-.107*q,-.144*q,.095*q],[.107*q,-.144*q,.095*q],
          .007*q,.012*q,brass,.001*q);
      }
    }
    f.lathe('iron',draw([[.158,.2],[.173,.223],[.187,.222],[.195,.191],[.262,.072],
      [.269,.058],[.295,.055],[.3,.067],[.305,.067],[.318,.027],[.349,.004]]),iron,4,true,Math.PI*.25);
    if(!N.block) {
      // Raised seams run all the way from the vent collar to the curled
      // outer rim. At the windswept corners the zinc is still visible.
      for(let side=0;side<4;side++) {
        const cheek=f.yaw(side*Math.PI*.5);
        const rim=[[-.149,.178,.156],[-.121,.179,.159],[0,.179,.159],
          [.121,.179,.159],[.151,.178,.156],[.157,.177,.151]];
        cheek.pipe('iron',rim.map(p=>p.map(x=>q*x)),.0047*q,pole,9);
        cheek.pin('iron',[.052*q,.263*q,.052*q],[.136*q,.196*q,.136*q],.0037*q,zinc,8);
        cheek.bar('iron',[-.044*q,.302*q,.046*q],[.044*q,.302*q,.046*q],
          .0052*q,.0049*q,zinc,.0018*q);
        for(let j=-1;j<=1;j++) {
          const sx=.024*j*q;
          cheek.box('iron',[sx,.286*q,.0401*q],[.012*q,.0093*q,.0038*q],pole,.0014*q);
          cheek.shift(sx,.291*q,.042*q).pitch(-.376)
            .box('iron',[0,0,0],[.016*q,.0023*q,.007*q],iron,.0007*q);
        }
      }
      if(__STAGE__&&standard) f.shop.section='lamp:6';
      lampDrift(f,q,seed,standard);
      if(__STAGE__&&standard) f.shop.section='lamp:3';
      f.ellipsoid('iron',[0,.344*q,0],[.022*q,.043*q,.022*q],iron,24,16);
      f.lathe('iron',draw([[.315,.018],[.317,.024],[.32,.024],[.321,.021],[.323,.018]]),zinc,24);
    }
  }
  function streetLamp(scene,x,z,i) {
    const yard=new Workshop('Iron lamp '+(i+1),952+i);
    const r=stream(yard.seed);
    const h=[3.28,3.57,3.48,3.55,3.11][i];
    const y=Land.height(x,z);
    const f=yard.frame([x,y,z],r(-.45,.17));
    const power=[6.4,10.79,11.54,8.8,7.41][i];
    const shaft=finish(0x383739,1,r(.24,.67),y);
    const stem=[[-.54,.141],[-.031,.141],[.052,.149],[.081,.147],[.103,.123],
      [.135,.118],[.152,.103],[.207,.092],[.247,.094],[.292,.079],
      [.321,.067],[.376,.066],[.395,.058],[h-.712,.047],[h-.684,.054],
      [h-.652,.064],[h-.622,.064],[h-.608,.053],[h-.572,.049],
      [h-.431,.038],[h-.399,.056],[h-.374,.058],[h-.35,.047],[h-.287,.044]];
    if(__STAGE__) yard.section='lamp:2';
    f.lathe('iron',stem,shaft,N.block?7:15);
    if(__STAGE__) yard.section='lamp:1';
    f.box('iron',[0,.005,0],[.347,.058,.347],iron,.018);
    if(!N.block) {
      for(const dx of [-.133,.133]) for(const dz of [-.133,.133])
        f.pin('iron',[dx,.02,dz],[dx,.058,dz],.014,zinc,6);
      if(__STAGE__) yard.section='lamp:6';
      f.ellipsoid('snow',[.027,.023,.034],[.239,.092,.264],undefined,12,6,
        (x,y,z)=>1+.046*Math.sin(8*x+4*z+3*y));
      if(__STAGE__) yard.section='lamp:2';
      f.lathe('iron',[[h-.382,.056],[h-.364,.061],[h-.346,.054]],zinc,12);
    }
    const g=f.shift(0,h,0);
    lantern(g,r(.98,1.10),power/7,911+i,true);
    const glass=[0xffc076,0xffcd8d,0xffc988,0xffbf72,0xffc178][i];
    N.light({kind:'lamp',p:g.xyz(0,-.028,0),power,range:15.25,color:glass});
    const group=yard.join(scene);
    if(__STAGE__) group.userData.fixture={
      globe:[f,[0,h,0],14,5,.5,43],
      shoe:[f,[0,.123,0],9,21,.5,41],
      frame:[f,[0,h*.53,0],24,6,5.41,45]
    };
  }
  function street(scene) {
    bridge(scene);
    for(let i=0;i<Built.fences.length;i++) fence(scene,...Built.fences[i],82341+i*53);
    Built.lights.forEach(([x,z],i)=>streetLamp(scene,x,z,i));
  }
  return {street,lantern,bolt,rail};
})());
