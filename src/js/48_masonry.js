// Rubble wall and open flue. Stone and fired clay have independent relief
// models. 1 Ashlar shape and mineral / firing variation; 2 raked lime joints;
// 3 chipped quoins; 4 split beds, glassy flecks, sand and trapped gas; 5 soot
// against the flue; 6 ice needles at the joints; 7 sleet and the old snow line;
// 8 capillary damp; 9 dressed capstone and puckered snow. Raised field wall:
// 10 gneiss bedding and calcite, 11 mica in shear bands, 12 sheltered lime
// with a sleet crust, 13 frost polish. Construction: foot:1 bedding, :2 rubble,
// :3 cap, :4 loaded seams; flue:1 core, :2 brick, :3 liners, :4 cap.
Object.assign(Built, (() => {
  const {stream,keyToSeed,lerp,clamp,finish,vec:{unit}}=Built;
  const fracture=/* glsl */`
    struct BlockFace {
      vec2 q;
      vec2 ext;
      float key;
      float px;
      float end;
      float arris;
      float mortar;
      float cap;
      float old;
      float grade;
      float crown;
    };
    BlockFace ceramicCut(vec3 P) {
      BlockFace f;
      f.key=vDims.w;
      f.px=bMetres(P);
      vec3 uvw=.5*vCut*vDims.xyz;
      f.ext=vDims.xy*.5;
      f.q=uvw.xy;
      bool field=abs(vMark.x-1.42)<.21;
      if(!field&&abs(vCut.x)>.999&&abs(vCut.z)<.999) {
        f.ext=vDims.zy*.5;
        f.q=uvw.zy;
      } else if(!field&&abs(vCut.y)>.999&&abs(vCut.z)<.999) {
        f.ext=vDims.xz*.5;
        f.q=uvw.xz;
      }
      vec3 dist=.5*vDims.xyz*(1.-abs(vCut));
      f.arris=max(.0,min(min(max(dist.x,dist.y),max(dist.y,dist.z)),max(dist.x,dist.z)));
      f.end=min(f.ext.x-abs(f.q.x),f.ext.y-abs(f.q.y));
      f.old=vMark.y;
      f.mortar=1.-step(.313,abs(vMark.x-2.));
      f.cap=step(3.6,vMark.x);
      f.grade=P.y-vMark.z;
      f.crown=vMark.w-P.y;
      return f;
    }
    vec4 cleft(BlockFace B) {
      vec2 pts=B.q;
      vec3 n=bScatter(vec2(13.,B.key),8.);
      mat2 skew=mat2(1.,n.x*.64-.32,.78*n.z-.36,.91);
      vec2 uv=skew*pts+19.*n.xy;
      float weather=fbm2(11.*uv);
      float band=bBand(uv*vec2(21.,51.),B.px*51.);
      float grain=bBand(uv*vec2(147.,84.),B.px*147.);
      float flake=bBand(uv*337.,B.px*337.);
      float quartz=bSoft(band+.35*weather-.07*grain-.46,.047,B.px*21.);
      float riftSeed=uv.y+uv.x*(n.y-.23)*1.41;
      float rift=bDiv(riftSeed+.061*weather+.003*grain,.147);
      float r=bSoft(rift,.0011,B.px)*bFade(B.px,.051);
      float vein=quartz*smoothstep(.22,.58,weather)*bFade(B.px,.013);
      float h=.006*band+.002*grain+.00049*flake-.0038*r;
      return vec4(h,vein,r,.51*band+.31*grain+.17*flake);
    }
    vec4 fired(BlockFace B) {
      vec2 p=B.q+vec2(8.12,.19)*fract(B.key);
      float sand=bBand(p*433.,B.px*433.);
      float tear=bBand(p*vec2(45.,267.),B.px*267.);
      float ash=bBand(p*vec2(33.,49.),B.px*49.);
      vec2 key=p*vec2(99.,141.);
      vec3 cell=bScatter(floor(key),B.key+3.1);
      vec2 hole=fract(key)-.18-.64*cell.xy;
      float eye=bCoverage(length(hole)-.116*cell.z,B.px*122.);
      eye*=bFade(B.px,.0047);
      float shell=bSoft(length(hole)-.148*cell.z,.031,B.px*122.);
      shell*=bFade(B.px,.0049);
      float depth=.00081*sand+.00062*tear+.0027*ash-.0028*eye+.00073*shell;
      float overfire=smoothstep(.21,.93,.61*ash+.4*tear+.23*sand);
      return vec4(depth,shell,eye+overfire,.34*sand+.39*tear+.25*ash);
    }
    float salted(BlockFace B,vec2 p) {
      // Decouple nucleation from cell centres. A pair of crossing
      // runnels shears the ice comb out of the wall's vertical grain.
      vec2 bend=vec2(bBand(p*vec2(44.,61.),B.px*61.),
                     bBand(p*vec2(49.,32.)+3.24,B.px*49.));
      vec2 id=p*vec2(258.,136.)+.48*bend;
      vec3 k=bScatter(floor(id),B.key+6.);
      vec2 q=fract(id)-.237-.523*k.yz;
      vec2 a=vec2((k.x-.5)*.26,.12+.28*k.y);
      a*=.729+.271*abs(bend.x);
      float primary=bSegment(q,-a,a);
      float needle=bSoft(primary,.058,B.px*198.);
      float fork=length(q-a*.336-vec2(sign(a.x)*.081,.153));
      float side=bSoft(fork,.114,B.px*198.);
      float bud=smoothstep(.11,.68,k.x+.17*bend.y-.16*bend.x);
      return sat(.141+bud*(.76*needle+.29*side))*bFade(B.px,.0063);
    }
  `;
  const fieldstone=/* glsl */`
    // Old fieldstone was laid without dressing. The lighter coarsely
    // crystalline bands rotate with each block; marbling in the mortar
    // belongs instead to the whole wall. Low winter sun has never reached
    // the most deeply recessed pockets.
    float wild=1.-smoothstep(.11,.21,abs(vMark.x-1.42));
    float putty=1.-smoothstep(.078,.14,abs(vMark.x-2.204));
    vec3 bedDir=normalize(vec3(grain.x*1.78-.89,.96,grain.z*.93-.46));
    float plane=dot(P,bedDir)+.46*grain.y;
    vec2 shearPoint=vec2(P.x-.837*P.z,plane);
    float shift=bBand(shearPoint*vec2(8.1,18.7)+key,px*19.);
    // Recrystallised seams end in lenticular pockets. Their centres
    // follow a folded mineral field, not equally spaced contour lines.
    vec2 fold=vec2(shift*.51,.39*shift+.117*bed.w);
    vec2 strata=shearPoint*vec2(7.23,23.7+11.8*grain.z)+fold+key;
    float band=bBand(strata,px*43.)+.33*bBand(strata*vec2(2.1,2.6),px*89.);
    float darkBand=wild*smoothstep(-.57,.61,band+.16*lime);
    float dilation=.079+.085*bed.y+.034*lime+.018*grit;
    float crystal=bSoft(band-.22,dilation,max(.065,fwidth(band)))*bFade(px,.018);
    float deposit=bBand(shearPoint*vec2(16.31,26.7)+14.41,px*34.);
    float calcite=wild*crystal*smoothstep(.153,.56,.503*deposit+.198*grain.y+.21);
    if(bAdd(10)) {
      s.albedo*=1.-.218*darkBand+.182*wild*deposit;
      s.albedo+=vec3(.109,.127,.153)*calcite;
      relief+=.00271*calcite-.00147*darkBand;
    }
    bRead(10,vec3(.3*wild+.64*darkBand,calcite,abs(shift)*wild));
    vec2 shardCell=B.q*vec2(83.1,157.3)+key;
    vec3 shard=bScatter(floor(shardCell),key+.58);
    vec2 chip=fract(shardCell)-.24-.48*shard.xy;
    float clean=bCoverage(length(vec2(chip.x,.58*chip.x+chip.y))-.143*shard.z,
                          px*133.);
    float seam=wild*bFade(px,.0084)*clean*(.56+.44*darkBand);
    vec3 shale=normalize(s.Ng+vec3(shard.x-.5,shard.y-.5,shard.z-.5)*.619);
    float shine=smoothstep(.773,.983,dot(shale,normalize(V+uMoon)));
    float scales=seam*(.24+.76*shine);
    if(bAdd(11)) {
      s.rough=mix(s.rough,.187,scales);
      s.F0+=vec3(.146,.171,.198)*scales;
      s.albedo+=vec3(.127,.137,.15)*scales;
      relief+=.000713*seam;
    }
    bRead(11,vec3(scales,seam,shine*seam*2.));
    float dent=fbm2(B.q*vec2(14.7,23.9));
    // On undressed stones the weather channel records the actual clearance
    // past the courses above. A recessed stone has no ledge for a large cap;
    // a trace of wind-driven frost remains under the overhang.
    float ledge=smoothstep(.036,.836,B.old);
    float lip=wild*smoothstep(.114,.571,s.Ng.y)*(.197+.803*ledge);
    float basin=1.-smoothstep(-.01,.69,B.grade);
    float slipped=smoothstep(.44,.93,dent+.16*motes+.13*basin);
    float slip=putty*slipped*slipped;
    float crust=sat(.841*slip+lip*smoothstep(.12,.67,dent+.225*wet));
    if(bAdd(12)) {
      vec3 binder=vec3(.117,.102,.089)*(.813+.21*lime+.32*grit+.181*dent);
      s.albedo=mix(s.albedo,binder,.473*putty);
      s.albedo=mix(s.albedo,vec3(.713,.809,.888),crust);
      s.ao=mix(s.ao,.93,crust);
      s.transColor=mix(s.transColor,vec3(.196,.317,.413),crust);
      s.trans=mix(s.trans,.34,crust);
      s.wrap+=.31*crust;
      relief+=.00391*crust*(.813+.33*grit);
    }
    bRead(12,vec3(slip,lip,crust));
    float flint=wild*smoothstep(.21,.936,wet+.14*shift+.291*darkBand+.086*(1.-ledge));
    float weathered=sat(.62*flint+.27*seam+.11*calcite)*(1.-crust);
    if(bAdd(13)) {
      s.coat=sat(s.coat+.53*weathered);
      s.coatRough=mix(s.coatRough,.106,weathered);
      s.rough=mix(s.rough,.245,weathered);
      s.albedo*=1.-.167*weathered;
    }
    bRead(13,vec3(weathered,flint,.243*wild));
  `;
  function stone(brick) {
    const surface=/* glsl */`
      BlockFace B=ceramicCut(P);
      vec3 grain=bScatter(vec2(19.,B.key),14.6);
      vec3 base=linearRGB(vInk);
      float clay=${brick?'1.':'0.'};
      float key=B.key;
      float px=B.px;
      vec4 bed=${brick?'fired(B)':'cleft(B)'};
      vec3 batch=mix(vec3(.84,.89,1.12),vec3(1.206,1.02,.851),grain.y);
      vec3 clayBatch=mix(vec3(.784,.627,.593),vec3(1.22,1.11,.93),grain.y);
      vec3 stoneTint=base*mix(batch,clayBatch,clay)*(.774+.414*grain.x);
      s.albedo=bAdd(1)?stoneTint:vec3(.22);
      s.rough=mix(.723,.79,clay);
      s.F0=vec3(.034);
      float relief=.0;
      bRead(1,stoneTint*2.9);
      float grit=bBand((P.xy+P.zy*.47)*497.,px*497.);
      vec2 flow=vec2(P.x*.901+P.z,P.y);
      float wet=fbm2(flow*vec2(99.,21.));
      float ridge=1.-smoothstep(.00037,.0134+px*.34,B.arris);
      float joint=max(B.mortar,.53*ridge);
      float low=sat(1.-smoothstep(.0005,.017+px*.33,B.end));
      float lime=bBand(B.q*93.+key,px*93.);
      if(bAdd(2)) {
        s.albedo=mix(s.albedo,vec3(.167,.155,.143)*(1.+.264*grit+.23*lime),B.mortar);
        s.ao=1.-.43*joint;
        s.rough+=.092*joint;
        relief+=B.mortar*(.0008*grit+.00226*lime);
      }
      bRead(2,vec3(B.mortar,joint,low));
      float splitSource=fbm2(B.q*78.+key*.43);
      float breakout=smoothstep(.761,1.046,ridge*.63+splitSource*.79+.118*lime);
      float rind=smoothstep(.63,.91,splitSource+.1*grit);
      float nick=sat(breakout+.36*rind)*(1.-B.mortar);
      if(bAdd(3)) {
        vec3 inner=mix(vec3(.217,.191,.152),vec3(.317,.146,.081),clay);
        s.albedo=mix(s.albedo,inner,.72*nick);
        relief-=nick*(.0039+.00231*lime);
      }
      bRead(3,vec3(nick,breakout,.39*rind));
      if(bAdd(4)) {
        float factor=1.-B.mortar*.88;
        s.albedo*=1.+factor*(.38*bed.w+.12*grit-.491*bed.z);
        s.albedo+=vec3(.089,.096,.107)*(factor*bed.y);
        s.rough+=factor*(.12*bed.z-.14*bed.y+.065*grit);
        relief+=factor*bed.x;
      }
      bRead(4,vec3(.43+.47*bed.w,bed.y,bed.z));
      float motes=bBand(flow*81.,px*81.);
      float crown=sat(1.-smoothstep(-.17,.55,B.crown));
      float stack=step(.001,vMark.w);
      float fire=stack*crown*smoothstep(.09,.783,.51*wet+.43*crown+.132*motes);
      float soot=fire*(.59+.32*clay);
      if(bAdd(5)) {
        s.albedo=mix(s.albedo,vec3(.013,.011,.012),soot);
        s.rough=mix(s.rough,.942,soot);
        relief+=.00037*fire*motes;
      }
      bRead(5,vec3(soot,fire,crown*stack));
      float sheltered=1.-sat(.34+.56*dot(s.Ng,normalize(vec3(.713,-.29,-.663))));
      float freezing=smoothstep(.629,.96,.243*sheltered+.142*joint+.456*wet+.31*low+.213*motes);
      float tendrils=salted(B,flow);
      float needles=freezing*(.49+.46*tendrils);
      if(bAdd(6)) {
        s.albedo=mix(s.albedo,vec3(.633,.73,.827),needles);
        s.rough=mix(s.rough,.327,needles);
        s.transColor=vec3(.16,.242,.338);
        s.trans=.371*needles;
        relief+=.0017*needles;
      }
      bRead(6,vec3(needles,freezing,tendrils*freezing));
      float line=.167+.103*noise2(flow*5.12)+.037*motes;
      float oldLevel=smoothstep(-.07,.09,line-B.grade)*(1.-stack);
      float streak=bSoft(B.grade-line,.012+.003*grit,px)*(1.-stack);
      float packing=sat(.43*oldLevel*joint+.201*streak);
      if(bAdd(7)) {
        s.albedo=mix(s.albedo,vec3(.652,.697,.751),packing);
        relief+=.00238*packing;
      }
      bRead(7,vec3(oldLevel,packing*2.,streak));
      float wick=smoothstep(.49,.78,wet+.37*oldLevel+.08*joint+.08*motes);
      float capillary=sat(.49*wick+.52*oldLevel+.26*joint)*(1.-packing);
      if(bAdd(8)) {
        s.albedo*=1.-.33*capillary;
        s.rough=mix(s.rough,.337,capillary);
        s.coat=.25*capillary;
        s.coatRough=.169;
      }
      bRead(8,vec3(wick,wet,capillary));
      float pointing=B.cap*(.5+.5*s.Ng.y);
      float slabIce=pointing*smoothstep(.292,.78,wet+.19*grit+.33*joint);
      if(bAdd(9)) {
        s.albedo+=.096*pointing*vec3(.69,.761,.846);
        s.coat+=.428*slabIce;
        s.rough=mix(s.rough,.349,slabIce);
        relief+=.0029*slabIce;
      }
      bRead(9,vec3(pointing,slabIce,B.cap));
      ${brick?'':fieldstone}
      s.N=bHeight(P,s.Ng,relief,.519);
      s.rough=clamp(s.rough,.128,.98);
    `;
    return Built.stock({name:brick?'Fired flue brick':'Split rubble and lime',
      study:brick?'brick':'stone',fragmentPars:Built.prelude+fracture,surface});
  }
  function masonry() {
    Built.materials.brick=stone(true);
    Built.materials.stone=stone(false);
  }

  // An uneven chisel cut for each vertex cluster and a random shear to each
  // block. The bevel and its adjoining faces are displaced together; opposing
  // ends can differ by a centimetre without opening a hole through the stone.
  function chisel(g,kind,c,size,paint,r,scale=1) {
    const fired=kind==='brick';
    const radius=(fired?r(.0036,.0089):r(.012,.027))*scale;
    const ends=Array.from({length:8},()=>r(.29,1.27));
    const sx=r(-.051,.051),sy=r(-.026,.026),sz=r(-.075,.075);
    const slope=fired?.183:.771;
    const d=size.map(x=>x*.5);
    const shape=(p,n,cut)=>{
      const k=(cut[0]>0?1:0)+(cut[1]>0?2:0)+(cut[2]>0?4:0);
      const crush=ends[k];
      for(let j=0;j<3;j++) {
        const pull=(n[j]===0?.311:.079)*radius*crush;
        p[j]-=Math.sign(cut[j])*pull;
      }
      p[0]+=slope*sx*cut[1]*d[1];
      p[1]+=slope*sy*cut[0]*d[0];
      p[2]+=slope*(sz*cut[0]*d[0]-sx*cut[1]*d[1]);
      return unit([n[0]-slope*(n[1]*sy+n[2]*sz),n[1]+slope*sx*(n[2]-n[0]),n[2]]);
    };
    const seed=r(.001,512.);
    g.box(kind,c,size,{...paint,seed},radius,shape);
  }
  // A foundation rebuilt with beach stones: a closed, irregular succession
  // of rings. The long axis of each stone lies on the bed. Its crown tips
  // away from the backing wall and its fractured front may project enough
  // to hold a pad of snow beyond the course above.
  function riverStone(g,c,size,paint,r,origin,ledge) {
    const [w,h,d]=size;
    const n=18;
    const phase=r(-.11,.11),corner=r(.474,.823);
    const axis=r(-.097,.094),splay=r(-.186,.192);
    const a=r(-.23,.217),b=r(-.242,.192);
    const slope=r(-.113,.128);
    const shape=x=>Math.sign(x)*Math.pow(Math.abs(x),corner);
    const facets=Array.from({length:n},(_,i)=>{
      const angle=phase+(i+r(-.169,.147))*Math.PI*2/n;
      const X=shape(Math.cos(angle)),Y=shape(Math.sin(angle));
      const swell=r(.888,1.037);
      const x=(X*(1.+Y*axis)+splay*Y)*swell;
      const y=(Y*(1.+X*slope)-axis*X)*swell;
      return [x,y,r(-.074,.089)+.082*x];
    });
    const product={...paint,seed:r(.001,511.),role:1.42,origin,wear:ledge,
      ink:r.one([0x514b4a,0x514f52,0x3f4249,0x52565d,0x453932,0x595551,0x545560])};
    const rings=[[0,-.5],[.785,-.47],[.976,-.264],[1.,.133],
      [.942,.34],[.703,.456],[.311,.487],[0,.481]];
    const face=g.shift(...c);
    const point=(u,v,i,j)=>{
      const [x,y,z]=facets[i%n],[k,t]=rings[j];
      const skew=(1.-k)*Math.min(1.,.38+j*.13);
      return [.5*w*(x*k+a*skew),.5*h*(y*k+b*skew),d*(t+k*z)];
    };
    face.grid('stone',n,rings.length-1,point,product,{
      wrapU:true,size,
      cut:(u,v,p)=>[2*p[0]/w,2*p[1]/h,2*p[2]/d]
    });
    // The original bearing is on the back ring; a seam holds snow only
    // where the outer cheek extends several centimetres beyond the bond.
    const front=c[2]+d*.5;
    if(front<.082||ledge<.18||r()>.26+.64*ledge)return;
    const left=point(0,0,6,4),right=point(0,0,3,4);
    const x=(left[0]+right[0])*.5,y=(left[1]+right[1])*.5;
    const cant=Math.atan2(right[1]-left[1],right[0]-left[0]);
    const load=face.shift(x,y-.003,d*.317).roll(cant);
    const catchment=clamp((front-.063)/.064,0,1)*ledge;
    const reach=w*r(.193,.367)*(.83+.17*catchment);
    const depth=r(.033,.061),lip=r(.012,.039)*(.624+.417*catchment),seat=r(-.417,.444);
    if(__STAGE__)g.shop.section='foot:4';
    const phase2=r(0,6.28);
    load.ellipsoid('snow',[seat*.38*reach,-.003,.001],[reach,lip,depth],
      undefined,21,11,(x,y,z)=>.946+.133*Math.sin(7.41*x+3.81*y+phase2)
        +.136*Math.cos(3.34*x-2.93*z+seat)+.083*Math.sin(13.1*z+y-x*7.61));
    if(r()<.329+.53*catchment) {
      const drift=r(-.802,.761)*reach;
      const m=lip*r(.43,.924);
      load.ellipsoid('snow',[drift,-m*.27,depth*.64],[m*1.419,m,m*1.24],
        undefined,13,9,(x,y,z)=>1.+.144*Math.sin(4.93*x-1.87*z+y*4.3+phase2));
    }
    if(__STAGE__)g.shop.section='foot:2';
  }
  // A mason fills a low pocket with a cobble or a chock, then bridges
  // alike heights with a longer tie. The changing crest is a height field
  // rather than a list of rows: a 30 cm boulder can meet several thin
  // slabs on its flanks. The last stones are trapped by the capping slate.
  function beachBond(g,h,length,bottom,top,seed) {
    const r=stream(seed+8813),stones=[];
    const breadth=length+.09;
    const cells=Math.ceil(breadth/.088),pitch=breadth/cells;
    const bed=new Float64Array(cells).fill(bottom);
    const cut=Array.from({length:cells+1},(_,k)=>
      (k-.5*cells)*pitch+(k&&k<cells?r(-.013,.013):0));
    for(let placed=0;placed<cells*24;placed++) {
      const low=Math.min(...bed);
      if(low>=top-.048)break;
      let first=bed.indexOf(low);
      // At either end of a wall choose a large quoin. Within the face
      // allow the long stones to span shallow hollows in the bedding.
      const quoin=first===0||first===cells-1;
      const limit=low+r(.057,.113);
      const want=quoin?6:Math.floor(r(3,7.71));
      let a=first,b=a;
      while(b-a+1<want) {
        const west=a>0&&bed[a-1]<limit&&bed[a-1]<top-.077;
        const east=b+1<cells&&bed[b+1]<limit&&bed[b+1]<top-.077;
        if(!west&&!east)break;
        if(west&&(!east||r()<.463))a--;
        else b++;
      }
      // Don't leave a deep, one-chip-wide socket against an end return.
      if(a===1&&bed[0]<limit&&bed[0]<top-.059)a=0;
      if(b===cells-2&&bed[cells-1]<limit&&bed[cells-1]<top-.059)b++;
      const width=cut[b+1]-cut[a],x=.5*(cut[b+1]+cut[a]);
      let high=low;
      for(let i=a;i<=b;i++)high=Math.max(high,bed[i]);
      const z0=.56*high+.44*low;
      const wedge=width<.215;
      const flat=!wedge&&r()<.216;
      const lift=wedge?r(.081,.176):flat?r(.084,.141):
        clamp(width*r(.43,.912),.143,quoin?.36:.317);
      let z1=Math.min(z0+lift,top-.003);
      if(top-z1<.094)z1=top-.003;
      if(z1-z0>.052) {
        const gap=wedge?.003:r(.004,.013);
        const depth=wedge?r(.111,.143):r(.137,.207);
        const out=wedge?r(.056,.093):r(.067,.147);
        stones.push({x,y:.5*(z0+z1),w:width-gap,h:z1-z0-gap,depth,out});
      }
      for(let i=a;i<=b;i++)bed[i]=z1+r(-.008,.012);
    }
    // Sample how much of a stone's upper cheek is exposed to slanting
    // spindrift. The nearest stones above screen it; a distant overhang
    // has much less influence. Snow chips and shader crust share this result.
    const reach=(x,z0)=>{
      let mask=.032;
      for(const q of stones) {
        if(q.y<z0||q.y>z0+.53)continue;
        const u=Math.abs((x-q.x)/q.w);
        const high=q.y-.5*q.h-z0;
        const lip=q.out-.074*Math.pow(u*1.58,4)-.24*Math.max(0,high);
        mask=Math.max(mask,lip);
      }
      return mask;
    };
    for(let j=0;j<stones.length;j++) {
      const {x,y,w,h:rise,depth,out}=stones[j];
      const rock=stream(seed+2461*(j+1));
      const [X,,Z]=g.point([x,0,out]);
      const origin=Land.height(X,Z);
      let exposed=0;
      for(const t of [-.29,0,.29]) {
        const cover=reach(x+t*w,y+.421*rise);
        exposed+=clamp((out-cover+.006)/.062,0,1)/3;
      }
      riverStone(g,[x,y,out-.5*depth],[w,rise,depth],h.P.stone,rock,origin,exposed);
    }
  }
  function rubbleCourse(g,h,length,bottom,top,shore=false) {
    let height=top-bottom;
    if(height<.045) return;
    const [ox,oy,oz]=g.o;
    const seed=h.seed*733+Math.round(ox*7+oz*31+oy*109);
    const r=stream(seed);
    const capH=clamp(height*.174,.048,.074);
    height-=capH;
    const count=Math.max(1,Math.round(height/r(.152,.203)));
    const pitch=height/count;
    if(__STAGE__) g.shop.section='foot:1';
    const backing=shore?{...h.P.bond,role:2.204}:h.P.bond;
    g.box('stone',[0,(bottom+top)*.5,-.033],[length+.01,top-bottom,.132],backing,.008);
    if(__STAGE__) g.shop.section='foot:2';
    if(shore)beachBond(g,h,length,bottom,top-capH,seed);
    else for(let j=0;j<count;j++) {
      let cursor=-.5*length-.048;
      const end=.5*length+.048;
      const y=bottom+(j+.5)*pitch;
      const row=stream(seed+6973*j+243);
      let first=true;
      while(cursor<end-.02) {
        const remaining=end-cursor;
        let stride=Math.min(remaining,row(.251,.532)*(first&&j%2?.67:1));
        if(remaining-stride<.146) stride=remaining;
        const width=stride-r(.007,.015);
        const rise=pitch*r(.874,.974);
        const depth=r(.113,.166),face=r(.054,.086);
        const loc=[cursor+stride*.5,y+r(-.012,.012)*pitch,face-depth*.5];
        chisel(g,'stone',loc,[width,rise,depth],h.P.stone,r);
        cursor+=stride;
        first=false;
      }
    }
    if(__STAGE__) g.shop.section='foot:3';
    const n=Math.max(1,Math.round(length/.517));
    const t=(length+.117)/n;
    const cap={...h.P.stone,role:4};
    for(let j=0;j<n;j++) {
      const x=(j+.5-.5*n)*t;
      chisel(g,'stone',[x,top-capH*.5,-.003],[t-.006,capH,.192],cap,r,.45);
    }
  }
  function foundation(f,h) {
    const weather=h.walls.map(W=>f.yaw(W.i*Math.PI*.5).shift(0,0,W.setback));
    const z=h.base-.108;
    for(let i=0;i<h.walls.length;i++) {
      const face=weather[i],length=h.walls[i].length;
      const points=[-.49,-.26,0,.26,.49].map(t=>face.point([t*length,0,.143]));
      const foot=Math.min(-.191,...points.map(([x,y,s])=>Land.grade(x,s)-h.y-.203));
      rubbleCourse(face,h,length,foot,z);
    }
  }

  function chimney(f,h) {
    const {x,z,w,d,top}=h.stack;
    const slope=h.rise/(h.w*.5);
    const foot=h.eave+h.rise-slope*(Math.abs(x)+w*.5)-.24;
    const height=top-foot;
    const rows=Math.max(9,Math.round((height-.156)/.083));
    const pitch=(height-.156)/rows;
    const axis=f.shift(x,foot,z);
    const r=stream(h.seed*203);
    const brow=h.y+top;
    const clay={...h.P.brick,gain:brow};
    const joint={...h.P.bond,gain:brow,origin:h.y+foot};
    const wall=.097, lip=.047;
    for(let i=0;i<4;i++) {
      const width=i%2?d:w, half=(i%2?w:d)*.5;
      const g=axis.yaw(i*Math.PI*.5).shift(0,0,half);
      if(__STAGE__) g.shop.section='flue:1';
      g.box('brick',[0,(height-.11)*.5,-.081],[width-.038,height-.11,.126],joint,.008);
      if(__STAGE__) g.shop.section='flue:2';
      for(let j=0;j<rows;j++) {
        // Alternating headers tie all four walls together at the corners.
        const headers=(j+i)%2===0;
        const span=width-(headers?0:2*wall);
        const count=Math.max(2,Math.round(span/r(.195,.241)));
        const length=span/count;
        const y=(j+.5)*pitch;
        const corbel=j===rows-1?.023:j===rows-3?.012:0;
        for(let k=0;k<count;k++) {
          const x=(k+.5-count*.5)*length;
          const d=wall+corbel;
          const p=[x,y,-wall+d*.5+r(-.0021,.0021)];
          chisel(g,'brick',p,[length-r(.007,.012),pitch-r(.005,.011),d],clay,r);
        }
      }
      if(__STAGE__) g.shop.section='flue:3';
      const soot=finish(0x261d1a,3,.73,h.y+foot,brow,keyToSeed(h.seed,812+i));
      g.box('brick',[0,height-.26,-.155],[width-.23,.531,.053],soot,.009);
      const collar=finish(0x735644,3,.761,h.y+foot,brow);
      g.box('brick',[0,height-.004,-.16],[width-.223,.121,.059],collar,.006);
      if(__STAGE__) g.shop.section='flue:4';
      const length=width+(i%2?-.241:2*lip);
      const cap={...h.P.stone,role:4,gain:brow};
      const origin=-.039;
      chisel(g,'stone',[0,height-.081,origin],[length,.146,.173],cap,r,.59);
      g.box('iron',[0,height-.157,origin+.021],[length+.031,.016,.192],h.P.iron,.002);
      // A central warm hole remains through the cap. The upwind edge holds
      // most of the pillow; the ring is thinner towards the hot fireclay.
      const load=r(.086,.17);
      g.cap([0,height-.011,origin+.004],length+.07,.211,load,{
        nu:h.tier?5:11,nv:h.tier?3:6,slump:.164,
        height:(a,b)=>.784+.349*b+.078*Math.cos(4*a)
      });
    }
    if(__STAGE__) f.shop.section='flue:3';
    axis.box('brick',[0,height-.344,0],[w-.191,.027,d-.191],
      finish(0x160f0d,3,.84,h.y+foot,brow));
    N.chimney(f.xyz(x,top+.079,z),w);
  }
  return {masonry,rubbleCourse,foundation,chimney};
})());
