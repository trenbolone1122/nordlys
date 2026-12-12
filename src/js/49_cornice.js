// Deposited roof pack. Base powder is the terrain's 24-response material.
// 1 Upper wind mantle; 2 buried storm layers; 3 blue capillary bands;
// 4 tension furrows at the crown; 5 fractured joins down the slip face;
// 6 refrozen droplets; 7 airy outer rim; 8 exposed underbelly; 9 a cold lee
// gradient; 10 a transmitted rim through the ridge; 11 the thaw pocket at
// each stove; 12 fluted refreeze trains below the flashing.
// Roof component order: 2 top, 3 folded lip, 4 undercut, 5 loose crown.
Object.assign(Built, (() => {
  const {stream,keyToSeed,finish,clamp,lerp,ease,turn,vec:{unit}}=Built;
  const weather=/* glsl */`
    float downSnowGully(float z,float key) {
      return .304+.053*sin(3.36*z+.79*key)+.026*sin(11.41*z+key)+
             .009*sin(31.49*z-.33*key);
    }
    vec2 breakLayers(vec2 p,float k,float px) {
      vec2 q=vec2(p.x*3.47+k,p.y*1.36);
      vec2 cell=floor(q);
      vec3 dice=bScatter(cell,k+6.47);
      float y=(fract(q.y)-.5)*.736;
      float x=(fract(q.x)-dice.y*.49-.255)/3.47;
      float transverse=x+y*(dice.x-.56)*.34;
      transverse+=.0064*bBand(p*vec2(34.,119.)+k,px*119.);
      float tip=1.-smoothstep(.157,.353,abs(y));
      float broad=bSoft(transverse,.0037+.0041*dice.y,px);
      float narrow=bSoft(transverse,.0012,px);
      float intensity=smoothstep(.26,.86,dice.z)*tip*bFade(px,.046);
      return vec2(broad,narrow)*intensity;
    }
    float stormProfile(float t,float base,float span,float px) {
      return bSoft(t-base,span,px);
    }
    vec3 windScoop(vec2 sheet,float phase,float px) {
      // Wind shifts on a scale larger than an individual scour. The profile
      // of a patch has a thin loaded crest and an extended lee bowl. No sine
      // train crosses the roof: the bed underneath shows through in islands.
      vec2 seed=phase*vec2(.994,.679);
      float drift=bBand(sheet*vec2(1.86,1.79)+seed,px*1.86);
      float curl=bBand(sheet*vec2(6.41,3.07)-seed,px*6.41);
      vec2 flow=sheet+vec2(.078*drift+.017*curl,.034*drift-.021*curl);
      float hard=bBand(flow*vec2(7.82,6.19)+seed,px*9.);
      float patchiness=smoothstep(-.317,.473,.431*curl+hard+.214*drift);
      float clump=bBand(flow*vec2(14.42,6.87)-seed,px*17.);
      float wave=bBand(flow*vec2(37.17,13.31)+seed,px*41.);
      float field=clump+.31*wave+.27*curl;
      float rim=bSoft(field-.248,.117,max(.0001,fwidth(field)));
      float lee=smoothstep(-.623,.451,field);
      float frost=rim*patchiness*bFade(px,.023);
      float groove=(lee-.5)*(.49+.51*patchiness)+.23*wave;
      return vec3(frost,groove,patchiness);
    }
    struct FlueRun {
      float well;
      float brook;
      float frozen;
      float oxide;
    };
    FlueRun waterFromFlue(vec2 q,float key,float px) {
      // q is in true horizontal metres, centre of stack at the origin.
      // Old slush along the stepped apron re-freezes in three narrow runs.
      FlueRun a;
      float hot=1.-smoothstep(.018,.319,length(max(vec2(0.),abs(q)-vec2(.314,.353))));
      float chatter=bBand(q*vec2(5.3,19.5)+key,px*19.5);
      float chatter2=bBand(q*vec2(21.2,86.7)+key,px*86.7);
      a.well=hot*(.83+.12*chatter+.05*chatter2);
      a.frozen=0.;
      a.brook=0.;
      a.oxide=0.;
      for(int i=0;i<3;i++) {
        vec3 toss=bScatter(vec2(float(i),253.),key);
        float distanceDown=q.x-.22;
        float run=smoothstep(-.13,.147,distanceDown)*
          (1.-smoothstep(.36,1.03+1.18*toss.g,distanceDown));
        float centre=.238*float(i-1)+.076*(toss.r-.5);
        float wander=.072*sin(distanceDown*(2.17+toss.g)+5.3*toss.b)+.023*chatter;
        float path=q.y-centre-wander-.0054*chatter2;
        float size=.028+.057*toss.b;
        float trough=bSoft(path,size,px);
        float sunLip=bSoft(path-.87*size,.019+.013*toss.g,px);
        float age=.61+.29*bBand(q*vec2(3.2,22.7)+toss.rr,px*23.)+.11*chatter2;
        a.frozen=max(a.frozen,run*sunLip*age);
        a.brook=max(a.brook,run*trough*age);
        a.oxide=max(a.oxide,trough*run*age*(1.-smoothstep(.13,.598,distanceDown)));
      }
      return a;
    }
  `;
  const layers=/* glsl */`
    // vUv.x = distance from a moving cornice front (or arc length along
    // the cut), vUv.y = downslope coordinate (or depth in the snow).
    float top=1.-step(.5,vMark.x);
    float lips=step(.5,vMark.x)*(1.-step(1.5,vMark.x));
    float bottom=step(1.5,vMark.x);
    float key=vDims.w;
    // At the top, vCut.y carries the same tensile field which displaced
    // the surface. On the turned edge it is the local storm elevation.
    float depth=mix(sat(vCut.y*.5+.5),1.,top);
    vec2 film=vUv;
    float px=bMetres(P);
    float layerPixel=px/max(.069,vDims.y);
    float grain=bBand(film*413.+key,px*413.);
    float low=bBand(film*76.+key,px*76.);
    float windward=sat(dot(s.Ng,normalize(vec3(-.91,.38,.617)))*.5+.5);
    float crust=top*smoothstep(.21,.72,windward)*(.49+.43*fbm2(P.xz*6.));
    float shelter=1.-smoothstep(.0,.284,film.x);
    float pressure=sat(.083+top*.073+.38*(1.-depth)+.41*bottom);
    vec4 coating=vec4(.071+.22*lips,pressure,.064+.167*crust,windward*.814);
    snowMaterial(s,P,V,coating);
    vec3 col=s.albedo;
    float height=.0;
    vec2 drift=P.xz*mat2(1.1,.74,-.74,1.1);
    vec3 scoop=windScoop(drift,key,px*1.33);
    if(bAdd(1)) {
      s.albedo*=1.+crust*(.079*scoop.x-.072*scoop.y);
      s.rough=mix(s.rough,.389,.47*crust*(.53+.47*scoop.z));
      s.coat=mix(s.coat,.147,crust*(.68+.32*scoop.x));
      height+=crust*(.00166*scoop.y+.000482*scoop.x);
    }
    bRead(1,vec3(col.r*.41+.42*crust,.23+.57*scoop.x,.44+.38*scoop.y));
    // The depth coordinate follows the sagging lip. Layers of separate
    // storms therefore meet the released chunk instead of floating at fixed Y.
    float compression=.023*bBand(film*vec2(4.18,7.43)+key,px*7.);
    float warp=.036*bWave(film.x*1.86+key*.322)*depth+.017*low;
    float t=depth+compression+warp;
    float old=stormProfile(t,.189,.067,layerPixel);
    float firn=stormProfile(t,.41,.033,layerPixel);
    float fresh=stormProfile(t,.701,.047,layerPixel);
    vec3 clouds=vec3(old,firn,fresh)*lips;
    if(bAdd(2)) {
      vec3 historical=vec3(.303,.451,.632)*clouds.x+
          vec3(.289,.461,.634)*clouds.y+vec3(.448,.612,.751)*clouds.z;
      float stratum=dot(clouds,vec3(.41,.371,.26));
      s.albedo=mix(s.albedo,historical,stratum);
      height-=.0047*clouds.x+.0034*clouds.y+.0021*clouds.z;
      s.trans+=stratum*.167;
    }
    bRead(2,clouds);
    float seam=stormProfile(t,.116,.012,layerPixel)+.84*stormProfile(t,.368,.016,layerPixel);
    float ripple=bBand(film*vec2(26.,172.)+key,px*172.);
    float icy=sat(seam*.829+.174*old+.128*ripple)*lips;
    if(bAdd(3)) {
      s.albedo=mix(s.albedo,vec3(.216,.356,.511),icy);
      s.coat=mix(s.coat,.663,icy);
      s.rough=mix(s.rough,.213,icy);
      height+=.0017*icy;
    }
    bRead(3,icy*vec3(.38,.748,1.48));
    float gully=downSnowGully(film.y,key);
    float lean=bBand(film.yx*vec2(19.3,8.47)+key,px*19.3);
    float arch=film.x-gully-.0046*low-.011*lean;
    float strain=sat(vCut.y);
    float open=smoothstep(.13,.79,strain+.087*lean-.063*grain);
    float trench=bSoft(arch,.006+.015*strain,px)*strain;
    float vein=bSoft(arch,.0014+.0036*open,px)*open;
    // A ledge of unbroken powder bridges the fracture before the crest
    // opens. The sunward bank rounds over, opposite a steeper blue edge.
    float wedge=bSoft(arch+.023*strain,.013+.008*open,px)*(.31+.69*open);
    float brash=top*wedge*smoothstep(.07,.49,strain)*(1.-sat(trench));
    float crumble=.47+.22*low+.18*grain+.23*lean;
    float split=top*sat(.49*trench+.56*vein)*bFade(px,.058);
    if(bAdd(4)) {
      s.albedo=mix(s.albedo,vec3(.849,.889,.941),brash*crumble*.36);
      s.trans+=.107*brash;
      height+=.00436*brash*crumble;
      s.albedo=mix(s.albedo,vec3(.181,.311,.46),split);
      s.ao*=1.-.41*split;
      height-=.0047*split;
    }
    bRead(4,vec3(trench*top,split,vein*top+.64*brash));
    vec2 cleft=breakLayers(film,key,px)*lips;
    float crack=max(cleft.x*.61,cleft.y);
    if(bAdd(5)) {
      s.albedo=mix(s.albedo,vec3(.218,.334,.531),crack*.784);
      s.ao*=1.-.39*crack;
      height-=crack*.0071;
    }
    bRead(5,vec3(cleft,crack)*1.48);
    float lower=1.-smoothstep(.016,.493,t);
    float water=lower*lips*smoothstep(.113,.722,low+.42*grain);
    if(bAdd(6)) {
      s.coat=mix(s.coat,.77,water);
      s.coatRough=mix(s.coatRough,.069,water);
      s.rough=mix(s.rough,.209,water);
      height+=water*.00217;
    }
    bRead(6,vec3(.198*lower*lips,.47*water,water));
    float porous=lips*smoothstep(.51,.913,t+.19*grain);
    float fluff=porous+top*.51*shelter;
    if(bAdd(7)) {
      s.albedo=mix(s.albedo,vec3(.94,.95,.97),fluff*.331);
      s.trans+=.166*fluff;
      s.wrap+=.116*fluff;
      height+=fluff*.00094*grain;
    }
    bRead(7,vec3(porous,fluff,top*shelter));
    float throat=bottom*(.67+.29*low);
    if(bAdd(8)) {
      s.albedo=mix(s.albedo,vec3(.251,.397,.603),throat*.67);
      s.ao*=1.-.40*throat;
      s.rough=mix(s.rough,.381,throat);
    }
    bRead(8,vec3(throat));
    // In a trough the lower slab sees moonlit slopes that the sky probe
    // misses. The return is strongest near the exposed summit and fades
    // through the loosely packed lower metre. The lee of a sharp ridge
    // stays luminous even when its face is fully hidden from the moon.
    float pitched=top*step(.5,vMark.y);
    float across=vCut.x*vDims.x;
    float fall=vCut.z*vDims.x;
    float leeward=1.-smoothstep(-.021,.239,dot(uMoon,s.Ng));
    float facing=smoothstep(.047,.719,s.Ng.y)*(1.-smoothstep(.961,.999,s.Ng.y));
    float ledge=.52+.48*smoothstep(.19,1.1,film.x);
    float swale=bBand(vec2(fall*.981,film.y*1.937)+key,px*2.);
    float rippleBed=bBand(vec2(fall*3.671,film.y*6.23)-key,px*6.23);
    float firnFit=.86+.18*swale+.16*rippleBed+.17*scoop.y+.084*scoop.x;
    float cold=pitched*facing*leeward*ledge*firnFit;
    if(bAdd(9)) {
      vec3 returned=vec3(.054,.097,.141)*cold;
      s.emissive+=returned*s.albedo*s.ao;
      s.trans+=.107*cold;
      height+=.0037*cold*rippleBed;
    }
    bRead(9,vec3(.35,.63,1.)*cold);
    float flute=bBand(vec2(fall*2.18,film.y*9.13)+key,px*9.);
    float crest=exp(-max(.0,fall)*mix(4.83,7.1,sat(.41+.3*swale+.29*flute)));
    float featherRim=pitched*(.17+.83*leeward)*crest*(.94+.12*flute+.11*swale);
    if(bAdd(10)) {
      s.emissive+=vec3(.123,.161,.217)*featherRim;
      s.rough=mix(s.rough,.466,.48*featherRim);
      s.trans+=.166*featherRim;
    }
    bRead(10,vec3(.61,.84,1.)*featherRim);
    vec2 thermal=vec2(across,film.y)-vMark.zw;
    FlueRun run=waterFromFlue(thermal,key,px);
    float melt=run.well*pitched;
    if(bAdd(11)) {
      s.albedo=mix(s.albedo,vec3(.264,.376,.519),.72*melt);
      s.ao*=1.-.34*melt;
      s.emissive*=1.-.7*melt;
      s.coat+=.176*melt;
      height-=.00367*melt;
    }
    bRead(11,vec3(.71,.39,.19)*melt);
    vec3 flow=pitched*vec3(run.oxide,run.brook,run.frozen);
    if(bAdd(12)) {
      s.albedo*=vec3(1.)-.249*flow.y-vec3(.027,.067,.119)*flow.x;
      s.emissive+=flow.z*vec3(.082,.114,.169);
      s.emissive*=1.-.42*flow.y;
      s.coat=sat(s.coat+.243*flow.y+.129*flow.z);
      s.coatRough=mix(s.coatRough,.112,.68*flow.y);
      height+=.00481*flow.z-.0052*flow.y;
    }
    bRead(12,flow*1.56);
    s.N=bHeight(P,s.N,height,.383);
  `;
  function roofSnow() {
    const land='#define passVisible(i) true\n#define markPass(i,c)\n'+Land.snowPars;
    return Built.stock({name:'Folded roof powder',study:'roof-snow',side:THREE.DoubleSide,
      fragmentPars:Built.prelude+land+weather,surface:layers});
  }
  function downSnowGully(z,key) {
    return .304+.053*Math.sin(3.36*z+.79*key)+.026*Math.sin(11.41*z+key)+
           .009*Math.sin(31.49*z-.33*key);
  }
  // On the standing-seam roofs, small angled snow stops clamp onto
  // the last fold above the gutter. The broken pack can slip below the
  // main rail. A thin second tongue then collects on the uphill side of
  // each clip. Use the real pan pitch so a tongue always meets its rib.
  function brake(g,pan,origin,span,seed,front) {
    const {width,end,iron}=pan;
    const count=Math.ceil(width/.529);
    const r=stream(seed+44191),shift=r(.073,.113),phase=r(.018,turn);
    const line=[];
    if(__STAGE__)g.shop.section='roof:9';
    for(let i=1;i<count;i++) {
      const z=(i/count-.5)*width;
      const x=end-shift+r(-.018,.018);
      const angle=r(.207,.336),high=r(.043,.063);
      const clip=g.shift(x,0,z);
      // Pan surface is -.0225 relative to the origin of the snow frame.
      // Only the two intermediate legs and bolt traverse the folded seam.
      clip.box('iron',[0,.006,0],[.099,.009,.041],iron,.002);
      for(const side of [-1,1]) {
        clip.box('iron',[0,-.008,side*.018],[.097,.026,.005],iron,.001);
        const dam=clip.shift(.026,-.016,side*.048).roll(angle);
        dam.box('iron',[0,high*.5,0],[.006,high,.081],iron,.0014);
        dam.box('iron',[-.006,high,0],[.017,.005,.082],iron,.0012);
        dam.bar('iron',[-.041,-.001,0],[0,high*.71,0],.0041,.012,iron,.001);
      }
      clip.pin('iron',[-.023,-.009,-.024],[-.023,-.009,.026],.0056,iron,7);
      line.push({x,z,high,reach:r(.092,.173),load:r(.72,1.21)});
    }
    // Stop before the bare folded edge. The high points follow the clips,
    // not the outline of the primary cornice. The shallow ends extend
    // beneath the unbroken pack; the two short ends are buried in the pan.
    const reach=1.78*span+.319;
    const a=Math.max(-.49*width,origin-reach),b=Math.min(.49*width,origin+reach);
    const n=Math.ceil((b-a)/(g.tier?.058:.018));
    const ribs=Array.from({length:n+1},(_,i)=>{
      const z=lerp(a,b,i/n);
      const gap=end-front(z);
      const swept=ease(-.121,.243,gap);
      const density=.83+.17*Math.sin(5.27*z+phase)+.073*Math.cos(12.1*z-phase);
      const tooth=.013*Math.sin(7.1*z+phase)+.006*Math.cos(23.8*z+phase);
      let load=0,edge=end-shift+tooth,radius=.067;
      for(const clip of line) {
        const reach=Math.exp(-Math.pow((z-clip.z)/clip.reach,2));
        load+=clip.load*(clip.high+.034)*reach;
        edge=lerp(edge,clip.x,.89*reach);
        radius+=.037*reach;
      }
      return {z,edge,radius,pile:(.033*density+load)*swept};
    });
    if(__STAGE__)g.shop.section='roof:5';
    g.grid('snow',g.tier?12:25,n,(u,v,i,j)=>{
      const {z,edge,radius,pile}=ribs[j];
      const x=lerp(end-.507,end+.018,u);
      const f=.62*Math.sin(28.4*z+12.53*x+phase)+.28*Math.cos(47.1*z-25.1*x);
      const d=(x-edge+.037+.013*f)/radius;
      const crown=Math.exp(-Math.pow(Math.abs(d)*(d>0?1.37:.592),1.84));
      const ends=ease(.0,.076,v)*ease(.0,.076,1.-v)*ease(.0,.18,u)*ease(.0,.114,1.-u);
      const h=pile*crown*ends*(1.+.113*f);
      return [x,-.031+h,z];
    },undefined,{flip:true});
  }
  function roofPillow(g,w,d,height,seed,opt={}) {
    const r=stream(seed),k=r(.23,23.12);
    const small=opt.small||opt.bay;
    const ridge=!!opt.ridge;
    const density=g.tier===0?1:g.tier===1?.52:.31;
    const nu=Math.max(9,Math.round((w/(ridge?.094:.111)+18)*density));
    const nv=Math.max(7,Math.round((d/(ridge?.058:.083)+9)*density));
    const scale=height/.389;
    const lip=Math.min(.216,height*r(.371,.571));
    const folded=r(.25,.54);
    const origin=r(-.22,.235)*d;
    const span=r(.31,.74)*Math.min(1,d*.366);
    const slip=small?.049:r(.397,.789)*(opt.release??1);
    const slope=Math.sqrt(Math.max(0,1-g.y[1]*g.y[1]));
    const stop=opt.stop,holdX=stop?stop.x-w*.5:0;
    const stack=opt.stack;
    const stackX=stack?opt.side*stack.x:0,stackZ=stack?opt.side*stack.z:0;
    const key=finish(0xf4f8ff,0,stack?1:0,stackX,stackZ,k);
    const dim=[w,height,d];
    const schedule=(id)=>{if(__STAGE__) g.shop.section='roof:'+id;};
    const overX=ridge?-.004:0;
    // Successive sections of the rail collect unequal amounts of spindrift.
    // Interpolate independent load estimates along the iron. In particular,
    // a long unbroken beam is not a chain of evenly spaced half-rounds.
    const pressSeed=stream(seed+31967);
    const lengthScale=pressSeed(.89,1.721);
    const drifts=Array.from({length:Math.ceil(d/lengthScale)+5},()=>{
      const icy=pressSeed()<.34;
      return {rise:icy?pressSeed(.003,.0114):pressSeed(-.0051,.0037),
              width:pressSeed(.179,.304),offset:pressSeed(.038,.106)};
    });
    // The central pack meets the other roof half exactly. At the lower edge
    // one portion has slid away, leaving the last row of slate exposed. The
    // release line is bound to the roof, not to a particular view.
    const profile=(u,v)=>{
      const U=u*2-1,V=v*2-1;
      let z=V*(d*.5-lip*.26);
      const edge=Math.pow(Math.abs(U),4);
      const tip=Math.pow(Math.abs(V),5);
      const zRough=.81*Math.sin(k*.87+3.61*u)+.36*Math.sin(k+14.83*u);
      const left=ridge?ease(.0,.147,u):1;
      z+=.037*scale*zRough*tip*left;
      const eaveSlip=opt.porch?ease(.644,1.,v):0;
      const thawed=.5+.5*Math.sin(k*.847+10.135*u+.52*Math.sin(8.41*u));
      const ledge=Math.pow(thawed,4)*(.119+.052*Math.sin(k+32.72*u));
      z+=eaveSlip*(.043-ledge+.022*Math.sin(17.03*u+k));
      let inset=0;
      if(opt.bay) {
        const ratio=clamp((z+.637)/1.35);
        inset=.784*ratio;
      }
      // A released bay sheds a rounded tongue. The pan is much less
      // coherent with short-wavelength fractures than with broad pressure
      // on it. The avalanche bar loads up and arrests most of the slide;
      // beyond the last upright there is nothing to retain the overhang.
      const along=(z-origin)/(span+.174*slip);
      const slide=Math.exp(-Math.pow(Math.abs(along),2.67));
      const fracture=.017*Math.sin(14.83*z+k)+.108*Math.sin(5.41*z-k);
      const wanting=slip*slide*(.994+fracture);
      const notch=.033*Math.sin(z*4.33+k)+.011*Math.sin(z*15.43+k);
      const margin=w*.5-lip*.28-inset+notch;
      const retained=stop?1-ease(stop.len*.5-.241,stop.len*.5+.117,Math.abs(z)):0;
      const capacity=margin-holdX-.054-.027*Math.sin(k*.48+z*5.43);
      const excess=wanting-capacity;
      const catchment=.5*(excess+Math.hypot(.078,excess));
      const release=Math.max(0,wanting-catchment*retained);
      const front=margin-release;
      let x=lerp(-w*.5+inset+lip*.27,front,u);
      const gully=downSnowGully(z,k);
      const byEdge=front-x;
      const bed=Math.exp(-Math.pow((byEdge-gully)/.049,2));
      // Differential creep. In sheltered patches the cleft fills from
      // above; in a shearing patch its weight pulls a lower slab away.
      // Vary the pressure at several lengths along the SAME cleft, not
      // simply its albedo or the size of an infinitely continuous line.
      const stress=.73*Math.sin(2.137*z+.673*k)+.39*Math.sin(4.873*z-k)
                   +.24*Math.cos(10.32*z+1.17*k)+.109*Math.cos(22.4*z+k);
      const strain=ease(.061,.814,stress+.17*slide);
      const dip=small?.009:.044;
      const wide=.081*Math.sin(k+1.147*z+.491*x)+.043*Math.sin(1.18*x-z*2.871+k*.136);
      const cornice=.097*Math.sin(k+3.141*z+1.133*x)+.036*Math.cos(9.21*z-x*6.03-k);
      const crust=.012*Math.sin(z*7.18-x*4.628+k)+.009*Math.sin(x*14.-z*8.17-k);
      let y=height*(.997+wide+edge*(cornice-.149)-tip*.153+crust);
      y+=eaveSlip*(.044*Math.sin(k+9.72*u)-.59*ledge+.014*Math.sin(63.81*u+k));
      y-=dip*strain*bed;
      if(stop) {
        // A soft obstacle constraint on the actual sheet prevents iron
        // emerging through a broad coplanar layer of powder. The load
        // thickens against the uphill shoulder and falls away below it.
        const station=(z+d*.5)/lengthScale+1.72;
        const i=Math.floor(station);
        const a=drifts[i],b=drifts[i+1],v=ease(.0,1.,station-i);
        const shear=lerp(a.offset,b.offset,v);
        const width=lerp(a.width,b.width,v);
        const zDrag=lerp(a.rise,b.rise,v)+.0026*stress;
        const dx=x-holdX;
        const bunch=Math.min(.13,.67*catchment);
        const uphill=Math.exp(-Math.pow((dx+shear)/(width+bunch),2));
        const patch=retained*uphill;
        const pressure=patch*(.009+bunch*.29+zDrag+.006*strain);
        const crown=stop.crown+.038+zDrag+.023*slide;
        const buried=crown-y;
        y+=pressure+patch*.5*(buried+Math.hypot(.035,buried));
      }
      if(opt.bay) {
        // The iron cap is cooler toward its brink. A wind-loaded bolster
        // builds there against a shallow thaw saucer at the warm wall.
        const fall=ease(.231,.993,v);
        const corn=Math.exp(-Math.pow((v-.77)*4.6,2));
        const strake=.67*Math.sin(4.73*x+k)+.33*Math.cos(9.43*x-z);
        y+=fall*(.019+.021*strake)+corn*(.086+.013*strake);
        y-=.029*(1.-fall)*Math.max(.0,1.-x*x*.63);
      }
      const shear=.031*scale*edge*tip;
      x-=Math.sign(U)*shear;
      z-=Math.sign(V)*shear;
      if(ridge) {
        // Average the profile heights at the crest in world space. Both
        // pitches meet at the same world Y and opposite local Z.
        const z0=opt.side*z;
        const peak=.102+height*(1.107+.054*Math.sin(1.61*z0+.723*opt.ridge));
        const H=g.y[1]*peak-.088;
        const X=-slope*peak-w*.5+overX;
        x=lerp(X+.5*w*u,x,left);
        y=lerp(H,y,left);
      }
      const across=(x+.5*w)*g.y[1]+slope*(y+.088);
      if(stack) {
        // Heat leaks around the stove pipe. Depress the actual surface
        // around the perimeter of the stack; at the shared ridge both
        // pitches retain the common height.
        const dx=Math.max(0,Math.abs(across-stackX)-stack.w*.5);
        const dz=Math.max(0,Math.abs(z-stackZ)-stack.d*.5);
        const pocket=Math.exp(-Math.pow(Math.hypot(dx,dz)/.229,2));
        const start=ease(.0,.23,across);
        const amount=start*pocket*(.061+.014*Math.cos(13.3*z-k));
        y-=amount*g.y[1];
        x+=amount*slope;
      }
      return {p:[x,y,z],x,z,y,u,v,byEdge,front,slip:release,across,strain};
    };
    // Add density where the upper surface folds down. A plateau remains
    // coarse only where its curvature and the projected error are small.
    const bias=u=>1-Math.pow(1-u,1.6);
    const cache=Array.from({length:nv+1},(_,j)=>
      Array.from({length:nu+1},(_,i)=>profile(bias(i/nu),j/nv)));
    const topAt=(i,j)=>cache[j][i];
    const info=(u,v)=>topAt(Math.round(u*nu),Math.round(v*nv));
    const all=(u,v,p)=>{
      const q=info(u,v);
      return [q.across/w,q.strain,clamp(q.across/(g.y[1]*w))];
    };
    schedule(2);
    g.grid('pack',nu,nv,(u,v,i,j)=>topAt(i,j).p,key,{
      size:dim,flip:true,cut:all,
      uv:(u,v,p)=>[info(u,v).byEdge,p[2]]
    });
    const boundaries=[
      [nu,i=>topAt(i,0),0,-1],
      [nv,j=>topAt(nu,j),1,0],
      [nu,i=>topAt(nu-i,nv),0,1],
      [nv,j=>topAt(0,nv-j),-1,0]
    ];
    const ring=[];
    for(const [n,point,nx,nz] of boundaries) {
      // Endpoints are shared at a mitre; differentiating the perimeter as
      // one loop gives the lip the same tangent on both sides of a corner.
      for(let i=0;i<n;i++) {
        const q=point(i);
        ring.push({...q,nx,nz});
      }
    }
    const L=ring.length;
    const at=i=>ring[((i%L)+L)%L];
    let cursor=0;
    for(let i=0;i<L;i++) {
      const p=at(i),a=at(i-1),b=at(i+1);
      const normal=unit([b.z-a.z,0,a.x-b.x]);
      p.ax=normal[0]; p.az=normal[2];
      p.arc=cursor;
      cursor+=Math.hypot(b.z-p.z,b.x-p.x);
      const flex=.83+.15*Math.sin(k+7.*p.arc)+.09*Math.sin(k+17.4*p.arc);
      p.lip=lip*flex*(1.-.51*p.slip);
      // An offset contour intersects itself if its radius exceeds the
      // inside bend. Estimate signed osculating radius from three samples
      // in metres; reduce the roll locally, not along the entire eave.
      const ax=p.x-a.x,az=p.z-a.z,bx=b.x-p.x,bz=b.z-p.z;
      const bend=ax*bz-az*bx;
      if(bend<-.0000003) {
        const span=Math.hypot(ax,az)*Math.hypot(bx,bz)*Math.hypot(ax+bx,az+bz);
        const clearance=-.413*span/bend;
        p.lip=clearance*Math.tanh(p.lip/clearance);
      }
      if(ridge) p.lip*=ease(.01,.17,p.u);
      p.drop=p.y+scale*(.049*flex+.031*folded+.024*Math.sin(k+p.arc*5.22));
    }
    const roll=(i,t)=>{
      const q=at(i);
      const a=Math.PI*t;
      const sag=.5-.5*Math.cos(a);
      const out=q.lip*(Math.sin(a)*(.73+.35*sag)-.082*sag);
      return [q.x+out*q.ax,q.y-q.drop*sag,q.z+out*q.az];
    };
    schedule(3);
    g.grid('pack',L,g.tier===0?17:g.tier===1?9:6,(u,t,i)=>roll(i,t),
      {...key,role:1},{
        size:dim,wrapU:true,
        uv:(u,t,p)=>{
          const i=Math.round(u*L);
          return [i===L?cursor:at(i).arc,p[1]];
        },
        cut:(u,t,p)=>[2*clamp(p[0]/w+.5)-1,Math.cos(Math.PI*t),2*clamp(p[2]/d+.5)-1]
      });
    schedule(4);
    g.grid('pack',L,2,(u,t,i)=>{
      const a=roll(i,1),q=at(i);
      const retreat=t*(.171*scale+q.lip*.76);
      return [a[0]-q.ax*retreat,lerp(a[1],.014,t*t),a[2]-q.az*retreat];
    },{...key,role:2},{
      size:dim,wrapU:true,
      uv:(u,t,p)=>[u*cursor,p[1]],
      cut:(u,t,p)=>[2*clamp(p[0]/w+.5)-1,-1,2*clamp(p[2]/d+.5)-1]
    });
    schedule(5);
    // Pieces of the old cornice remain caught at the edge of the fracture.
    // A few unbroken roofs have only the loose granular drift at the returns.
    const count=small?3:g.tier===0?13:7;
    for(let i=0;i<count;i++) {
      const z=clamp(origin+(i%2?-1:1)*r(.81,1.28)*span,-d*.469,d*.469);
      const q=profile(1,clamp(z/d+.5));
      const size=r(.049,.107)*scale;
      const local=g.shift(q.x+r(.012,.088),r(.021,.087)*scale,z).yaw(r(-.429,.417));
      local.cap([0,0,0],size*r(1.02,1.87),size*r(.88,1.66),size*.68,
        {nu:4,nv:3,slump:.22});
    }
    if(opt.sheet)brake(g,opt.sheet,origin,span,seed,z=>profile(1,clamp(z/d+.5)).x);
  }
  // IV / Icicle cross-sections widen in discrete growth seasons. Both the
  // shoulder and a wet capillary drop are real connected volumes, with the
  // frame's Y restored after the stock has followed a pitched roof.
  function pendant(g,length,radius,seed,flow=0) {
    const rand=stream(seed);
    const ax=rand(-.051,.065),az=rand(-.047,.063);
    const angle=rand(.0,turn),ridge=rand(5.6,12.1);
    // Resolve the seven-sided undulation and each growth ridge independently:
    // the silhouette belongs to ice geometry, not its refracted normal.
    const N=g.tier===0?Math.ceil(ridge*(length>.279?5.8:4.05)+flow*28):g.tier===1?9:7;
    const sides=g.tier===0?(radius>.063?40:radius>.021?28:20):8;
    const tip=[ax*length,-length,az*length];
    const ice=(u,t)=>{
      const a=u*turn;
      const lean=(1.-t)*length;
      const collar=.258*flow*ease(.581,.992,t);
      const radiusAt=radius*(.045+.749*Math.pow(t,.797)+.37*Math.pow(t,5.711)+collar);
      const ribs=1.+.064*Math.sin(t*ridge*turn+.132*Math.cos(a+angle));
      const stagger=1.+.117*Math.sin(3.*a+angle+t*.636)+.034*Math.sin(7.*a+2.*angle-t*2.34);
      const drop=radiusAt*ribs*stagger;
      const tilt=lean*(1.+.17*Math.sin(5.3*t+angle)*t);
      // Lateral accretion joins neighbouring roots. Flutes remain in the
      // solid shoulder well after the narrow gaps between tips have opened.
      const face=1.+.054*flow*Math.cos(4.*a+1.03*t+angle);
      const tongue=.033*flow*ease(.57,.917,t);
      return [Math.cos(a)*drop*(face+collar)+ax*tilt,-lean,
        -Math.sin(a)*drop*(face-.35*collar)+az*tilt+tongue];
    };
    // A stem with a strong supply grows fast down its length. The cloudy
    // inner rings then reach much further down than on a slow, clear stem.
    // Preserve both coordinates through the capillary end. Above that end
    // map elapsed growth, not length, along the frozen body. The map is
    // monotone and constant on every ring: dP/du still measures its radius.
    const seasons=(u,t)=>{
      const a=clamp((t-.17)/.83);
      const early=1.926*flow*a*Math.pow(1.-a,1.5)*ease(.0,.069,a);
      return [u,t+.83*early];
    };
    g.grid('ice',sides,N,ice,undefined,{wrapU:true,uv:seasons});
    // Seal the blunt end behind any pendant drop. A cold end has the same
    // narrow frozen meniscus even after a bead has fallen off it.
    g.grid('ice',sides,g.tier===0?4:2,(u,t)=>{
      const rim=ice(u,0), a=t*Math.PI*.5;
      return [lerp(tip[0],rim[0],Math.sin(a)),tip[1]-.046*radius*Math.cos(a),
        lerp(tip[2],rim[2],Math.sin(a))];
    },undefined,{wrapU:true,uv:(u,t)=>[u,.0008*t]});
    if(rand()>.33&&g.tier<2) {
      const d=clamp(radius*.227,.0022,.0058);
      // Negative axial coordinates mark a free bead, with t from toe to neck.
      // The optics in 17_ice decode a different water chord and absorption.
      g.grid('ice',g.tier===0?24:10,g.tier===0?14:7,(u,t)=>{
        const a=turn*u,rr=d*Math.sin(Math.PI*t)*(.86+.21*Math.sin(t*turn));
        return [tip[0]+rr*Math.cos(a),tip[1]+d*(t*2.56-2.13),tip[2]-rr*Math.sin(a)];
      },undefined,{wrapU:true,uv:(u,t)=>[u,-.1-.03*t]});
    }
    if(radius>.024&&rand()>.26) {
      const w=radius*2.3;
      g.cap([0,.004,0],w*1.13,w,radius*.694,{nu:4,nv:3,slump:.162});
    }
  }
  // A thawed section of seam feeds a tongue of ice. As its arclength
  // increases a few fast-growing stems collect most of the stream, leaving
  // a short fringe and a new generation of needles on the wet cheek. The
  // radius of each head depends on the distance to its two neighbours.
  function leak(f,seed,anchor,centre,width,fall,n,dominant,weight) {
    const draw=stream(seed),pitch=width/n;
    const flank=draw(.176,.723),phase=draw(.13,turn);
    const split=draw(.14,.37);
    const stems=[];
    const loc=(x,y,z)=>anchor?anchor(x,z,y):f.shift(x,y,z);
    for(let j=0;j<n;j++) {
      const u=(j+draw(.244,.811))/n;
      const x=centre+(u-.5)*width;
      const signal=Math.exp(-Math.pow((u-flank)/split,2));
      const feed=j===dominant?1.:draw(.31,.787)*(.82+.54*signal);
      const z=.012*Math.sin(6.73*u+phase)+draw(-.009,.013);
      const L=fall*feed;
      const y=draw(.003,.019);
      stems.push({x,y,z,L,u,feed});
    }
    for(let j=0;j<n;j++) {
      const {x,y,z,L,u,feed}=stems[j];
      const l=j?x-stems[j-1].x:pitch;
      const a=j<n-1?stems[j+1].x-x:pitch;
      const reach=.5*(l+a);
      const shoulder=reach*(.405+.117*feed)+fall*.006;
      const radius=clamp(shoulder,.009,Math.max(.012,Math.min(.098,L*.201)));
      const g=loc(x,y,z);
      pendant(g,L,radius,seed*73+j,weight);
      if(f.tier===0&&weight>.43) {
        // Frozen, bubbly rind of the previous melt cycle. It fills the
        // roll of the gutter and sags slightly over each stem. Its shadow
        // breaks up the line of the bright metal below the snow pack.
        const w=1.48*reach,d=.079+.46*radius;
        const hang=(.041+.76*radius)*(.81+.21*Math.sin(9.45*u+phase));
        g.grid('ice',22,17,(s,t)=>{
          const aa=turn*s,b=Math.PI*t;
          const r=Math.sin(b)*(1.+.033*Math.sin(3.*aa+phase+5.*t));
          return [.5*w*Math.cos(aa)*r,.009+Math.cos(b)*-hang,
            -.47*d*Math.sin(aa)*r+.026];
        },undefined,{wrapU:true,uv:(s,t)=>[s,.754+.239*t]});
        g.cap([0,.011,.034],w*1.091,d*1.18,.039+.224*radius,
          {nu:8,nv:6,slump:draw(.087,.221)});
      }
      if(n>2&&j<n-1&&draw()<.63) {
        const daughter=loc(x+.52*a,y+.003,z+.012);
        const b=Math.min(.179,fall*draw(.126,.381));
        pendant(daughter,b,clamp(b*draw(.064,.109),.0045,.018),seed*376+j,.16);
      }
    }
  }
  function iceLine(f,length,seed,dense,scale=1,anchor,sites) {
    if(__STAGE__) f.shop.section='roof:8';
    const r=stream(seed*1177);
    if(sites) {
      for(let i=0;i<sites.length;i++) leak(f,seed*31+i,anchor,...sites[i]);
      return;
    }
    const count=Math.max(1,Math.round(length*(dense?.758:.571)*r(.68,1.26)));
    const section=length/count;
    const active=r.int(0,count-1);
    for(let j=0;j<count;j++) {
      const bank=j===active;
      const head=r.int(2,dense?7:5)+(bank?2:0);
      const width=Math.min(section*.766,head*r(.055,.112)*Math.sqrt(scale));
      const x=(j+.5)*section+r(-.461,.461)*(section-width)-length*.5;
      const drop=(dense?r(.259,.593):r(.142,.421))*scale*(bank?1.11:r(.55,.96));
      leak(f,seed*31+j,anchor,x,width,drop,head,r.int(0,head-1),bank?.69:r(.12,.58));
      if(bank&&dense&&section>width+.45) {
        const hem=x+(r()>.5?-1:1)*(width*.5+.147);
        if(Math.abs(hem)<length*.5-.16)
          leak(f,seed*293+j,anchor,hem,.213,drop*.46,3,1,.28);
      }
    }
  }
  return {roofSnow,roofPillow,pendant,iceLine};
})());
