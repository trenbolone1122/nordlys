// Cold machine surfaces. Each stock is its own material and shader study.
// Coating:   1 basecoat 2 metallic flakes 3 orange peel 4 chips 5 abrasion
//            6 clearcoat and environment 7 thermal wetting 10 oriented pearl.
// Polymer:   1 bulk 2 mould grain 3 cooling lines 4 wax 5 ski scuffs 6 glaze 7 water.
// Casting:   1 alloy 2 sand 3 porosity 4 oxide 5 tool scars 6 worn edges 7 salt.
// Anodised:  1 substrate 2 lathe ridges 3 dyed layer 4 etch 5 scratches
//            6 brushed lobe 7 seal.
// Bright:    1 steel 2 grinding 3 blueing 4 oil 5 cuts 6 temper streak 7 polish.
// Rubber:    1 carbon 2 vulcanised pores 3 split 4 mould lines 5 scuff
//            6 burnished contacts 7 wet snow.
// Saddle:    1 vinyl 2 pebble skin 3 pressure creases 4 folded channels
//            5 rubbed tops 6 membrane sheen 7 melt 10 warmth and seam hoar.
// Webbing:   1 dyed yarn 2 over-under 3 filaments 4 burrs 5 different tensile
//            states 6 longitudinal glint 7 capillary wetting.
// Each:      8 windward rime 9 microcrystals and blue bank return.
((S)=>{
  const bench=/* glsl */`
    struct Forge {
      float px;
      float key;
      float kind;
      float wear;
      float heat;
      float dose;
      float rim;
      float soft;
      float grit;
      float micro;
      vec2 lay;
      vec2 turn;
      vec3 point;
      vec3 dye;
    };
    float sleetNoise(vec3 p,float px,float freq) {
      return (noise3(p*freq)-.5)*2.*bFade(px*freq,1.);
    }
    Forge forge(vec3 P) {
      Forge w;
      w.px=bMetres(P);
      w.kind=vMark.x;
      w.wear=vMark.y;
      w.heat=vMark.z;
      w.dose=vMark.w;
      w.key=vDims.w;
      w.dye=linearRGB(vInk);
      vec3 seed=bScatter(vec2(w.key,17.51),77.21);
      vec3 q=(vec3(1.)-abs(vCut))*vDims.xyz*.5;
      float edge=min(min(max(q.x,q.y),max(q.x,q.z)),max(q.y,q.z));
      w.rim=1.-smoothstep(.0007,.0076+w.px,edge);
      // Casts, extrusions and wrapped yarn use the surface of the article,
      // never a screen-space field. The grooves on a tube wrap once around
      // its circumference, the slower damage fields go straight through it.
      w.point=vObj+seed*1.36;
      w.lay=vec2(w.point.z+.281*w.point.x,w.point.y+.758*w.point.x);
      w.turn=vUv*vec2(max(.001,vDims.x)*PI,max(.001,vDims.y));
      w.soft=sleetNoise(w.point,w.px,36.);
      w.grit=sleetNoise(w.point,w.px,203.);
      w.micro=sleetNoise(w.point,w.px,1214.);
      return w;
    }
    // Sparse, displaced fractures: radius, sharp exposed margin and burr
    // are separate. Direction and density are characteristic of each stock.
    vec3 witnessCut(vec2 p,vec2 cell,float px,float seed,float gauge) {
      vec2 a=p/cell;
      vec2 id=floor(a);
      vec3 h=bScatter(id,seed);
      vec2 at=(fract(a)-(.25+.5*h.xy))*cell;
      vec2 d=cell*vec2(.17+.23*h.y,(h.x-.58)*.587);
      vec2 elbow=vec2(.13*d.x,d.y*.063);
      float gap=min(bSegment(at,-d,elbow),bSegment(at,elbow,d));
      float width=gauge*(.37+1.041*h.x);
      // Integrate the *band* under a pixel, not either half-plane alone:
      // a sub-pixel scratch cannot take half the reflected luminance.
      float line=bCoverage(gap-width,px)-bCoverage(gap+width,px);
      float burr=bSoft(gap-1.718*width,.682*width,px)*sat(2.*width/px);
      float visible=bFade(px,.391*cell.y)*smoothstep(.347,.91,h.z);
      return vec3(line,burr,h.x*line)*visible;
    }
    vec3 saltPoint(vec2 p,float tile,float seed,float px) {
      vec2 u=p/tile;
      vec3 hash=bScatter(floor(u),seed);
      vec2 off=fract(u)-.283-.417*hash.xy;
      float r=.037+.219*hash.z;
      vec2 xy=off*vec2(1.18,.819);
      float radial=length(xy);
      float wet=bCoverage((radial-r)*tile,px);
      float h=sqrt(max(.0,r*r-radial*radial))/r;
      return vec3(wet,h,hash.z)*bFade(px,tile);
    }
    // A compact anisotropic lobe. Return the complement of the primary coat
    // for the scratched die and the light narrowed by a spun yarn.
    vec3 turnedLobe(vec3 P,vec3 N,vec3 V,vec2 width,vec3 bias,float energy) {
      vec3 halfV=normalize(uMoon+V);
      vec3 t=normalize(cross(normalize(bias+vec3(.00137)),N));
      vec3 b=cross(N,t);
      float hn=max(.001,dot(halfV,N));
      vec2 angle=vec2(dot(halfV,t),dot(halfV,b))/(width*hn);
      float lobe=exp(-dot(angle,angle))*sat(dot(uMoon,N))*smoothstep(.17,.36,hn);
      float sum=energy*lobe*moonShadow(P,N);
      return uMoonColor*sum;
    }
    // Slender dendrites from independent nuclei. A 60 degree prism sends a
    // short daughter upwind off its longest arm. The field is staggered and
    // gently sheared by the flow; there is no common grating on the panels.
    vec3 icePin(vec2 p,vec3 root,float scale,float px) {
      float theta=TAU*root.y;
      float s=sin(theta),c=cos(theta);
      vec2 local=mat2(c,-s,s,c)*p;
      float size=mix(.067,.314,root.x)*scale;
      float tooth=length(max(vec2(abs(local.y)-.063*size,abs(local.x)-size),0.));
      vec2 fan=vec2(abs(local.x)-.33*size,abs(local.y));
      float fork=bSegment(fan,vec2(0.),size*vec2(.186,.327));
      float edge=min(tooth-.021*size,fork-.061*size);
      float tip=sat(.72+.51*root.z-length(local)/max(.001,size));
      float mask=bCoverage(edge,px)*sat(.229*size/px);
      return vec3(mask,mask*tip,mask*root.z);
    }
    vec3 seedIce(vec2 p,float key,float px) {
      const float pitch=.0089;
      vec2 cell=p/pitch;
      vec3 h=bScatter(floor(cell),key);
      vec2 off=(fract(cell)-.25-.5*h.zx)*pitch;
      vec3 core=icePin(off,h,pitch,px);
      vec3 twin=icePin(off,h.zxy,pitch*.82,px);
      return max(core,twin)*bFade(px,.77*pitch);
    }
    // Windborne rime first sticks to upwind ridges and rubber around cold
    // steel. The engine leaves an irregular dry island in the middle of it.
    vec4 coldRoom(Forge w,vec3 N) {
      vec3 wind=normalize(vec3(-.93,.235,.23));
      float lee=sat(.419+.532*dot(N,wind)+.371*N.y);
      float cold=sat(1.-w.heat*(.847+.137*w.soft));
      vec3 flow=w.point*vec3(21.,17.,28.);
      vec3 warp=vec3(noise3(flow*.423),noise3(flow*.741+7.6),noise3(flow*.826-4.8));
      float root=fbm3(flow+1.27*warp+vec3(.04,.0,-.14)*w.grit);
      float bump=sat(.41*w.rim+.471*lee+.073*w.grit+.627*root);
      float skin=cold*w.dose*smoothstep(.523,.971,bump);
      vec2 p=w.lay+warp.xy*.0027;
      vec3 prisms=seedIce(p+.0008*w.grit,w.key+42.,w.px);
      vec3 shear=w.point+vec3(.0011,-.0021,.0037)*w.soft;
      float filigree=sleetNoise(shear*vec3(1.21,.81,1.77),w.px,127.);
      float thin=.53*filigree+.263*w.grit+.139*w.micro;
      float fringe=smoothstep(.373,.868,root+.24*thin+.092*w.micro);
      float snow=sat(skin*(.121+.822*fringe)*(.49+.41*w.rim+.364*sat(N.y)));
      float branch=(prisms.x*.54+prisms.z*.71)*smoothstep(.081,.438,skin);
      float height=.00189*snow*(.53+.46*prisms.y+.29*thin)+.000627*branch;
      return vec4(skin,snow,branch,height);
    }
    void frostFinish(inout Surface s,Forge w,vec3 P,vec3 V,float height) {
      vec4 coat=coldRoom(w,s.Ng);
      float dose=coat.y;
      vec3 frost=vec3(.626,.756,.894)*(.875+.119*w.grit+.083*w.soft);
      if(bAdd(8)) {
        height+=coat.w;
        s.albedo=mix(s.albedo,frost,dose);
        s.rough=mix(s.rough,.673,dose);
        s.metal*=1.-dose;
        s.coat*=1.-dose;
        s.wrap+=.227*dose;
        s.transColor=vec3(.714,.851,.962);
        s.trans+=.203*dose;
      }
      bRead(8,vec3(coat.x*.87,dose,coat.z));
      s.N=bHeight(P,s.Ng,height,.364);
      float reflected=sat(.69-.52*s.N.y);
      float illum=reflected*sat(1.-.51*s.metal);
      vec3 h=normalize(V+uMoon);
      float gem=sat(dot(h,s.N));
      float crystal=coat.z*(pow(gem,93.)+.019);
      vec3 bank=vec3(.041,.051,.066)*illum*(s.albedo+.039);
      // The annulus of exposed snow is brightest underneath the arms
      // and outside the running-board. Recesses inside the tunnel and
      // parts high on the cab see a much smaller subtended solid angle.
      vec3 l=reflect(-V,s.N);
      float outside=smoothstep(.161,.44,abs(vObj.x));
      float baffle=mix(.19,.838,outside)*(1.-smoothstep(.28,.89,vObj.y));
      float seesIce=1.-smoothstep(-.371,.241,l.y);
      vec3 skin=mix(s.F0,s.albedo,sat(s.metal));
      float fold=.081+.163*sat(-s.N.y);
      vec3 rim=vec3(.294,.412,.521)*seesIce*skin*(.931-.613*s.rough);
      bank+=baffle*(rim+vec3(.392,.528,.718)*fold*s.albedo*s.ao);
      if(bAdd(9)) {
        s.emissive+=bank+crystal*uMoonColor*1.29;
        s.F0=mix(s.F0,vec3(.021),dose);
        s.emissive+=vec3(.024,.041,.062)*dose;
        s.rough=mix(s.rough,.237,coat.z*.479);
      }
      bRead(9,bank*16.+coat.z*vec3(.56,.729,1.)+vec3(crystal*8.));
    }
    void sBase(inout Surface s,vec3 colour,float rough,float metal) {
      if(bAdd(1)) {
        s.albedo=colour;
        s.rough=rough;
        s.metal=metal;
      } else {
        s.albedo=vec3(.072);
        s.rough=.727;
      }
      bRead(1,colour);
    }
  `;
  const enamel=/* glsl */`
    Forge w=forge(P);
    float px=w.px;
    vec3 body=w.dye*(1.118+.093*w.soft);
    sBase(s,body,.343,.167);
    // A sparse array of flakes under a continuous clear dielectric. The
    // orientation of each facet is fixed in paint space, not in eye space.
    vec2 p=w.lay;
    vec2 grid=p*934.;
    vec3 dice=bScatter(floor(grid),w.key+8.47);
    vec2 off=fract(grid)-.21-.58*dice.xy;
    float flake=bCoverage(length(off)-.267,px*934.)*bFade(px,.0011);
    vec3 q=normalize(s.Ng+vec3(dice-.5)*.424);
    float gleam=pow(sat(dot(q,normalize(uMoon+V))),117.)*flake;
    if(bAdd(2)) {
      s.albedo+=vec3(.114,.089,.049)*(flake*dice.z+.067*w.grit);
      s.metal+=.175*flake;
      s.emissive+=gleam*uMoonColor*1.69;
    }
    bRead(2,vec3(flake,dice.z*flake,gleam));
    float peel=sleetNoise(w.point,w.px,617.)+.52*w.grit+.27*w.micro;
    float h=.0;
    if(bAdd(3)) {
      h+=.000071*peel;
      s.rough+=.041*peel;
    }
    bRead(3,vec3(.39+.24*peel,.47+.36*w.grit,.51+.41*w.micro));
    float impact=fbm2(p*39.+w.grit*.085);
    vec2 battered=p+vec2(w.micro,w.soft)*.00138;
    vec3 scars=saltPoint(battered,.0181,w.key+42.,px);
    vec3 freckle=saltPoint(battered*.868+vec2(7.31,19.23),.0077,w.key+64.,px);
    float stress=w.wear*sat(.53+.364*w.rim+.223*w.grit+.4*impact);
    float contact=scars.x*smoothstep(.741,.958,scars.z);
    contact+=freckle.x*.726*smoothstep(.639,.813,freckle.z)*(.253+.686*w.rim);
    float raw=contact*stress*smoothstep(.219,.797,impact);
    float chip=smoothstep(.27,.582,raw+.17*impact*w.rim);
    float grey=sat(raw*3.41-chip);
    if(bAdd(4)) {
      s.albedo=mix(s.albedo,vec3(.181,.146,.108),grey);
      s.albedo=mix(s.albedo,vec3(.344,.369,.386),chip);
      s.rough=mix(s.rough,.582,grey);
      s.metal=mix(s.metal,.89,chip);
      h-=.00038*raw;
    }
    bRead(4,vec3(chip,grey,raw));
    vec3 rake=witnessCut(p,vec2(.057,.012),px,w.key+.22,.00034);
    vec3 rub=witnessCut(mat2(.947,.321,-.321,.947)*p,vec2(.097,.023),px,w.key+2.73,.00026);
    float scratch=sat(rake.x+.71*rub.x);
    float chalk=rake.y*.81+rub.y*.72;
    if(bAdd(5)) {
      s.albedo=mix(s.albedo,vec3(.264,.254,.234),scratch*.676+chalk*.171);
      s.rough+=scratch*.33;
      h+=.000072*chalk-.000149*scratch;
    }
    bRead(5,vec3(scratch,chalk,rake.z));
    vec3 n=bHeight(P,s.Ng,h,.212);
    float gloss=sat(.954-.897*chip-.561*grey-.609*scratch);
    vec3 ray=reflect(-V,n);
    vec3 neons=bSkyReflection(ray,.068);
    vec3 clearReturn=bSkyReflection(reflect(-V,s.Ng),.186);
    // Outer clearcoat above the rough aluminium flakes; two correlated but
    // different directions. Cool radiance from snow below the horizon is
    // filtered more strongly in the body layer than in the clear film.
    float under=1.-smoothstep(-.231,.179,ray.y);
    vec3 bank=vec3(.183,.244,.328)*(.99+.182*ray.x);
    neons=mix(neons,bank,under);
    clearReturn=mix(clearReturn,bank,under);
    vec3 returnLight=clearReturn*sqrt(max(w.dye,vec3(.001)));
    float fr=.039+.958*nlFifth(1.-sat(dot(V,n)));
    if(bAdd(6)) {
      s.F0=vec3(.043);
      s.coat=.91*gloss;
      s.coatRough=.082+.042*peel+.019*scratch;
      s.emissive+=neons*gloss*fr*.534+returnLight*(1.-fr)*.082;
      s.emissive+=s.albedo*vec3(.043,.039,.048)*sat(.69+.52*n.y);
    }
    bRead(6,neons*(.24+fr)*gloss);
    vec3 parcel=saltPoint(p*vec2(1.,.687)+.002*w.grit,.0087,w.key+1.971,px);
    float drain=smoothstep(.478,.854,fbm2(p*vec2(4.6,74.))+.099*w.grit);
    float wet=sat(w.heat*(.171+.393*drain+.731*parcel.x));
    if(bAdd(7)) {
      s.rough=mix(s.rough,.079,wet);
      s.coatRough=mix(s.coatRough,.037,wet);
      s.albedo*=1.-wet*.134;
      h+=parcel.y*wet*.00064;
    }
    bRead(7,vec3(wet,drain*w.heat,parcel.y));
    // A fine cut of aluminium platelets follows the flow of lacquer at
    // the shoulders. A near-normal pearl flake passes through the varnish
    // twice. It returns a narrow sample of the moving hemisphere, not the
    // broad diffuse term used for the pigment below it.
    vec3 edgeNormal=normalize(mix(s.Ng,n,.321));
    vec3 reflected=reflect(-V,edgeNormal);
    float airborne=smoothstep(-.02,.204,reflected.y);
    float lay=smoothstep(.109,.711,edgeNormal.y);
    float density=gloss*airborne*(.34+.66*lay)*(.47+.27*wet+.26*w.heat);
    float cover=density*(1.-.59*scratch)*sq(1.-fr);
    vec3 pearl=bSkyReflection(reflected,.032+.034*scratch);
    vec3 flakeTint=mix(vec3(.991),sqrt(max(body,vec3(.001))),.181);
    if(bAdd(10)) {
      s.albedo*=1.-.183*cover;
      s.emissive+=pearl*flakeTint*cover*.46;
    }
    bRead(10,pearl*cover*4.);
    frostFinish(s,w,P,V,h);
  `;
  const polymer=/* glsl */`
    Forge w=forge(P);
    float px=w.px;
    vec2 p=w.lay;
    float runner=1.-step(.32,abs(w.kind-3.));
    sBase(s,w.dye,.513,.018);
    float h=.0;
    vec3 bumps=saltPoint(p,.00183,w.key+.573,px);
    float stipple=.531*w.micro+.27*w.grit+.674*bumps.y;
    if(bAdd(2)) {
      h+=.000147*stipple;
      s.albedo*=.957+.15*stipple;
      s.rough+=.097*stipple;
      s.F0=vec3(.035);
    }
    bRead(2,vec3(.48+.37*w.micro,.34+.25*stipple,bumps.x));
    vec3 melt=w.point;
    float draw=bWave(melt.z*219.+17.32*melt.y+2.73*w.soft);
    float gate=smoothstep(.231,.812,sleetNoise(w.point,px,21.27));
    float filament=bWave(p.x*81.+.53*w.soft);
    if(bAdd(3)) {
      s.albedo*=1.+.051*draw+.03*filament-.058*gate;
      h+=.000067*filament+.00004*draw;
    }
    bRead(3,vec3(.5+.44*draw,.5+.46*filament,gate));
    float bleach=sat(.18*w.grit+.31*w.rim+.379*gate+.291*w.wear);
    float bloom=smoothstep(.288,.69,bleach)*(.69+.28*w.soft);
    if(bAdd(4)) {
      s.albedo=mix(s.albedo,vec3(.143,.164,.173),bloom*.61);
      s.rough+=.16*bloom;
      h-=.000093*bloom;
    }
    bRead(4,vec3(bleach,bloom,.72*w.rim));
    vec3 rake=witnessCut(p,vec2(.081,.0063),px,w.key+57.,.000321);
    vec3 scars=witnessCut(mat2(.934,.347,-.347,.934)*p,vec2(.033,.0097),px,w.key+.81,.000387);
    float hit=sat((.61+.51*runner)*rake.x+.47*scars.x);
    if(bAdd(5)) {
      s.albedo+=vec3(.073,.076,.077)*(hit+rake.y*.4);
      s.rough+=hit*.193;
      h-=hit*.00037;
    }
    bRead(5,vec3(hit,rake.y,scars.x));
    float polish=sat(.329*w.rim+.429*runner+.397*gate);
    if(bAdd(6)) {
      s.rough=mix(s.rough,.242,polish);
      s.coat=.21*polish;
      s.coatRough=.231;
      s.emissive+=turnedLobe(P,s.Ng,V,vec2(.107,.314),vec3(.53,.17,.837),.056);
    }
    bRead(6,vec3(polish,w.rim,gate));
    vec3 drops=saltPoint(p,.0097,w.key+.487,px);
    float wet=drops.y*sat(.28+.76*w.heat+.318*gate);
    if(bAdd(7)) {
      h+=wet*.000518;
      s.rough*=1.-.753*wet;
      s.coat+=.581*wet;
    }
    bRead(7,vec3(drops.x,wet,drops.y));
    frostFinish(s,w,P,V,h);
  `;
  const casting=/* glsl */`
    Forge w=forge(P);
    sBase(s,w.dye,.389,.836);
    float sand=.46*w.grit+.413*w.micro+.15*w.soft;
    float h=.0;
    if(bAdd(2)) {
      s.albedo*=1.+sand*.187;
      s.rough+=sand*.178;
      h+=.000223*sand;
    }
    bRead(2,vec3(.47+.373*sand,.5+.33*w.micro,.54+.311*w.grit));
    vec3 voids=saltPoint(w.lay+.0021*vec2(w.grit,w.soft),.0032,w.key+71.,w.px);
    float cavity=fbm3(w.point*79.)+.131*w.micro+.081*w.soft;
    float pore=voids.x*smoothstep(.712,.947,voids.z)*smoothstep(.221,.744,cavity);
    if(bAdd(3)) {
      s.ao*=1.-.517*pore;
      s.albedo*=1.-.29*pore;
      h-=pore*.00041;
    }
    bRead(3,vec3(voids.y,pore,.57*pore));
    float grey=smoothstep(.373,.811,fbm3(w.point*43.)+.092*sand-.284*w.rim);
    if(bAdd(4)) {
      s.albedo=mix(s.albedo,vec3(.267,.293,.322),grey);
      s.metal*=1.-.876*grey;
      s.rough+=grey*.194;
      h+=.000103*grey;
    }
    bRead(4,vec3(grey,.561*grey,w.rim));
    vec3 grind=witnessCut(w.lay,vec2(.034,.006),w.px,w.key+.161,.000251);
    float run=bWave(1774.*w.turn.y+3.*w.turn.x+.571*w.grit);
    if(bAdd(5)) {
      h+=.000043*run-.00026*grind.x;
      s.albedo*=1.+.146*run;
      s.rough+=grind.x*.164;
    }
    bRead(5,vec3(grind.x,grind.y,.49+.43*run));
    float cut=sat(w.rim*(.68+.34*w.soft+.26*w.grit)+grind.x*.243);
    if(bAdd(6)) {
      s.metal=mix(s.metal,.967,cut);
      s.rough=mix(s.rough,.164,cut);
      s.albedo=mix(s.albedo,vec3(.693,.729,.767),cut);
    }
    bRead(6,vec3(w.rim,cut,grind.x));
    vec3 salt=saltPoint(w.lay,.0084,w.key+.198,w.px);
    float rim=smoothstep(.531,.963,.272*w.soft+.457*grey+.68*salt.y);
    if(bAdd(7)) {
      s.albedo=mix(s.albedo,vec3(.746,.725,.661),rim*.61);
      s.rough+=.189*rim;
      h+=.00044*rim;
    }
    bRead(7,vec3(rim,salt.y,grey*salt.x));
    frostFinish(s,w,P,V,h);
  `;
  const anodised=/* glsl */`
    Forge w=forge(P);
    vec3 bare=vec3(.674,.721,.746);
    sBase(s,bare,.268,.931);
    float h=.0;
    vec2 p=w.turn;
    float tool=bWave(1561.*p.y+1.92*p.x+.34*w.grit);
    float groove=bWave(879.*p.y+.141*w.grit);
    if(bAdd(2)) {
      h+=.000054*tool+.000038*groove;
      s.rough+=.044*tool+.037*groove;
    }
    bRead(2,vec3(.51+.41*tool,.522+.39*groove,.47+.19*w.grit));
    float film=.94+.058*w.grit+.13*w.soft+.025*tool;
    vec3 filterLight=exp(log(max(w.dye,vec3(.001)))*film*.823);
    if(bAdd(3)) {
      s.albedo=mix(bare,filterLight,.926);
      s.metal=.813;
      s.rough+=.017;
    }
    bRead(3,filterLight);
    float pores=abs(sleetNoise(w.point,w.px,1678.));
    float etch=smoothstep(.081,.81,pores+.173*w.grit);
    if(bAdd(4)) {
      s.rough+=etch*.094;
      h-=etch*.000131;
    }
    bRead(4,vec3(pores,etch,.51+.37*w.micro));
    vec3 hit=witnessCut(w.lay,vec2(.022,.007),w.px,w.key+9.16,.000249);
    float worn=sat(.49*w.rim+.177*w.grit+.901*hit.x);
    if(bAdd(5)) {
      h-=worn*.00019;
      s.albedo=mix(s.albedo,bare,worn*.83);
      s.rough+=hit.x*.117;
    }
    bRead(5,vec3(hit.x,worn,hit.y));
    vec3 lobe=turnedLobe(P,s.Ng,V,vec2(.063,.243),vec3(.759,.033,.67),.43);
    float fres=nlFifth(1.-sat(dot(s.Ng,V)));
    if(bAdd(6)) s.emissive+=lobe*(.33+filterLight)+.021*fres*filterLight;
    bRead(6,lobe+fres*vec3(.692,.73,.89));
    float seal=sat(film-.73*worn-.269*etch);
    if(bAdd(7)) {
      s.coat=.354*seal;
      s.coatRough=.138+.037*tool;
    }
    bRead(7,vec3(seal,.568*seal,.39*seal));
    frostFinish(s,w,P,V,h);
  `;
  const stainless=/* glsl */`
    Forge w=forge(P);
    float tie=step(3.54,w.kind);
    float chrome=1.-step(.33,abs(w.kind-2.));
    float outlet=1.-step(.33,abs(w.kind-3.));
    float roll=bWave(w.turn.y*1209.7+1.38*w.turn.x+.21*w.grit);
    float h=.0;
    sBase(s,w.dye,mix(.286,.096,chrome),.937-.31*tie);
    float rasp=bWave(w.turn.x*671.+.17*w.soft+.07*w.grit);
    if(bAdd(2)) {
      s.albedo*=.958+.048*roll+.036*rasp+.073*w.micro;
      h+=(.000061*roll+.000038*rasp+.000057*w.grit)*(1.-.596*chrome);
      s.rough+=.044*roll+.041*rasp;
    }
    bRead(2,vec3(.441+.396*rasp,.47+.34*roll,.5+.246*w.micro));
    float oxide=(.74-.39*vUv.y+.117*cos(TAU*(vUv.x-.1))+.064*w.soft)*outlet;
    vec3 spectrum=.58+.41*cos(vec3(0.,1.231,2.092)+oxide*11.8);
    vec3 hot=mix(vec3(.108,.199,.282),vec3(.647,.43,.234),smoothstep(.231,.823,oxide));
    if(bAdd(3)) {
      s.albedo=mix(s.albedo,hot*(.43+.657*spectrum),outlet*.941);
      s.rough+=outlet*.15;
    }
    bRead(3,hot*oxide+spectrum*outlet*.22);
    float flux=fbm2(w.lay*vec2(19.,.89)+w.grit*.374);
    float oil=smoothstep(.426,.721,flux+.133*w.soft);
    if(bAdd(4)) {
      s.albedo*=1.-.287*oil;
      s.coat=oil*.62;
      s.coatRough=.129;
    }
    bRead(4,vec3(flux,oil,.49+.319*w.grit));
    vec3 scar=witnessCut(w.lay,vec2(.031,.012),w.px,w.key+1.791,.000281);
    if(bAdd(5)) {
      h-=.00017*scar.x;
      s.albedo=mix(s.albedo,vec3(.637,.661,.691),scar.x);
      s.rough+=.27*scar.y;
    }
    bRead(5,scar);
    float seam=bSoft(bDiv(w.turn.y,.029),.00093,w.px)*bFade(w.px,.0091);
    float stain=sat(.38*w.rim+.684*seam+.293*w.grit)*(.24+.71*outlet);
    if(bAdd(6)) {
      s.albedo=mix(s.albedo,vec3(.238,.121,.073),stain);
      h+=seam*.000317;
    }
    bRead(6,vec3(stain,seam,w.rim));
    float polish=sat(.709*w.rim+.76*chrome+.241*roll);
    vec3 glint=turnedLobe(P,s.Ng,V,vec2(.059,.178),vec3(.82,.14,.553),.39);
    if(bAdd(7)) {
      s.emissive+=glint*(.32+.52*polish);
      s.rough=mix(s.rough,.109,polish);
    }
    bRead(7,glint+vec3(polish,.57*w.rim,.26*polish));
    frostFinish(s,w,P,V,h);
  `;
  const rubber=/* glsl */`
    Forge w=forge(P);
    float tooth=1.-step(.471,abs(w.kind-2.));
    vec2 q=w.lay;
    sBase(s,w.dye,.714,.017);
    float h=.0;
    float grain=.47*w.micro+.358*w.grit+.133*w.soft;
    vec3 cells=saltPoint(q,.00243,w.key+61.,w.px);
    float pores=sat(cells.y+.237*grain);
    if(bAdd(2)) {
      s.F0=vec3(.038);
      s.albedo*=1.+.279*grain-.48*pores;
      s.rough+=.18*grain;
      h+=.00018*grain-.000315*pores;
    }
    bRead(2,vec3(.49+.45*grain,pores,cells.x));
    vec3 seam=witnessCut(q+.0013*w.grit,vec2(.029,.009),w.px,w.key+5.12,.000329);
    float stress=sat(.78*w.rim+.41*tooth+.53*w.wear);
    float split=seam.x*stress;
    if(bAdd(3)) {
      s.albedo*=1.-split*.683;
      s.ao*=1.-.64*split;
      h-=.0012*split;
    }
    bRead(3,vec3(seam.xy,split));
    float witness=bSoft(vCut.y*max(.013,vDims.y),.00047,w.px);
    float thin=bWave(dot(q,vec2(14.1,971.2))+.341*w.soft);
    if(bAdd(4)) {
      s.rough-=witness*.171;
      h+=witness*.00059+thin*.000058;
    }
    bRead(4,vec3(witness,.472+.37*thin,.594+.197*w.soft));
    vec3 scrape=witnessCut(q,vec2(.071,.0043),w.px,w.key+.192,.000347);
    float rubberDust=smoothstep(.238,.749,.21*w.soft+.37*tooth+.43*w.grit+.237*w.rim);
    if(bAdd(5)) {
      s.albedo+=vec3(.032,.036,.039)*(scrape.x+rubberDust);
      h-=.00027*scrape.x;
    }
    bRead(5,vec3(rubberDust,scrape.x,scrape.y));
    float polish=sat(.19+.51*w.rim+.34*rubberDust+.32*scrape.x);
    if(bAdd(6)) {
      s.rough=mix(s.rough,.302,polish);
      s.albedo*=1.-.19*polish;
    }
    bRead(6,vec3(polish,.57*w.rim,.26*polish));
    float slush=smoothstep(.43,.826,fbm3(w.point*34.)+.24*w.grit+.068*w.soft);
    float wet=sat(.37*slush+.53*scrape.y+.41*polish);
    if(bAdd(7)) {
      s.rough=mix(s.rough,.147,wet);
      s.coat=.42*wet;
      s.coatRough=.106;
      s.albedo=mix(s.albedo,vec3(.338,.417,.518),.19*slush*w.dose);
    }
    bRead(7,vec3(wet,.77*slush,polish));
    frostFinish(s,w,P,V,h);
  `;
  const vinyl=/* glsl */`
    // The negative of the embossing die is a set of differently sized
    // neighbouring grains. Distances to the two closest project the valley
    // independently of any arbitrary square cell boundary.
    vec2 pebble(vec2 p,float seed) {
      vec2 tile=floor(p),q=fract(p);
      vec2 near2=vec2(5.);
      for(int y=-1;y<=1;++y) for(int x=-1;x<=1;++x) {
        vec2 d=vec2(float(x),float(y));
        vec2 c=d+.211+.578*bScatter(tile+d,seed).xz-q;
        float dist=dot(c,c);
        near2.y=min(near2.y,max(near2.x,dist));
        near2.x=min(near2.x,dist);
      }
      return sqrt(near2);
    }
  `;
  const skin=/* glsl */`
    Forge w=forge(P);
    vec2 q=vec2(vUv.x*max(.113,vDims.x)*1.42,vObj.z+.05*vObj.x);
    vec2 scale=vec2(359.,526.);
    vec2 grain=pebble(q*scale+.116*w.grit,157.1);
    float edge=grain.y-grain.x;
    float imprint=bSoft(edge,.079,w.px*411.)*bFade(w.px,.0024);
    float pebbleH=sin(min(1.571,edge*3.711))*bFade(w.px,.00267);
    float h=.0;
    sBase(s,w.dye,.433,.029);
    if(bAdd(2)) {
      h+=.00019*pebbleH-.000119*imprint;
      s.albedo*=1.-.317*imprint+.121*pebbleH;
      s.rough+=.117*imprint-.044*pebbleH;
    }
    bRead(2,vec3(imprint,pebbleH,.438+.371*w.grit));
    float stressed=smoothstep(.32,.78,fbm2(q*vec2(28.,6.))+.21*w.soft);
    float split=bWave(q.y*86.+3.81*q.x+.182*w.grit);
    if(bAdd(3)) {
      h+=.00067*stressed*split;
      s.albedo*=1.+.238*stressed*split;
    }
    bRead(3,vec3(stressed,.5+.47*split,imprint));
    float recess=smoothstep(.513,.844,w.grit*.226+w.soft*.461+w.rim*.53);
    float channel=bSoft(bDiv(q.y+.0029*w.soft,.039),.00099,w.px);
    if(bAdd(4)) {
      s.ao*=1.-.33*recess;
      h-=.00024*channel;
      s.albedo*=1.-.23*channel;
    }
    bRead(4,vec3(recess,channel,w.rim));
    float rub=sat(.427+.52*s.Ng.y+.156*w.soft-.146*channel);
    vec3 scratch=witnessCut(w.lay,vec2(.021,.011),w.px,w.key+.39,.000239);
    if(bAdd(5)) {
      s.rough=mix(s.rough,.247,rub);
      s.albedo*=1.+.34*rub+.61*scratch.x;
      h-=.00022*scratch.x;
    }
    bRead(5,vec3(rub,scratch.x,w.rim));
    vec3 n=bHeight(P,s.Ng,h,.363);
    vec3 lobe=turnedLobe(P,n,V,vec2(.188,.391),vec3(.87,.09,.45),.173);
    float nap=nlFifth(1.-sat(dot(n,V)));
    if(bAdd(6)) {
      s.emissive+=lobe+.039*nap*vec3(.812,.909,1.);
      s.coat=.28+.262*rub;
      s.coatRough=.22;
    }
    bRead(6,lobe+nap*vec3(.63,.714,.827));
    vec3 drops=saltPoint(w.lay,.0069,w.key+.66,w.px);
    float water=sat(.29*recess+.89*drops.y+.107*stressed);
    if(bAdd(7)) {
      s.albedo*=1.-.231*water;
      s.rough=mix(s.rough,.118,water);
      h+=.00089*water;
    }
    bRead(7,vec3(water,drops.x,drops.y));
    // Melt penetrates the compressed bolsters at two uneven pressure
    // maxima. It freezes first in the twin needle holes beside a welt.
    // All values in the stamped mould's own metre coordinates.
    vec2 mould=vObj.xz;
    float forward=1.-smoothstep(.394,.519,mould.y);
    float panel=smoothstep(.02,.086,mould.y)*(1.-smoothstep(.88,.968,mould.y));
    vec2 centre=vec2(abs(mould.x-.011)-.064,mould.y-.243-.16*mould.x);
    vec2 ellipse=centre/vec2(.102,.159);
    float warmth=exp(-dot(ellipse,ellipse));
    float seat=panel*smoothstep(.24,.82,s.Ng.y);
    float melt=seat*smoothstep(.14,.639,warmth+.094*w.soft);
    vec4 folds=abs(mould.y-vec4(.121,.431,.614,.842));
    float crease=min(min(folds.x,folds.y),min(folds.z,folds.w));
    float seam=exp(-crease*141.)*(.54+.27*w.soft+.19*w.grit);
    float shelter=pow(sat(abs(mould.x)/.19),3.);
    float rear=smoothstep(.613,.947,mould.y);
    float deposit=smoothstep(.39,.71,fbm2(mould*vec2(11.,23.)+.18*w.grit));
    float hoar=seat*sat(.147+.763*deposit+.824*seam+.634*shelter+.289*rear);
    if(bAdd(10)) {
      w.dose*=mix(1.,hoar,seat)*(1.-.939*melt);
      w.heat=sat(w.heat+.171*forward*seat+.493*melt);
      s.albedo*=1.-.261*melt;
      s.rough=mix(s.rough,.219,melt*.73);
      h+=.00038*hoar*seam;
    }
    bRead(10,vec3(melt,seam,hoar));
    frostFinish(s,w,P,V,h);
  `;
  const braid=/* glsl */`
    Forge w=forge(P);
    vec2 p=w.turn;
    float strap=1.-step(.37,abs(w.kind-2.));
    float spun=bWave(74.*p.y+vUv.x*3.);
    float warp=bWave(p.x*699.+.119*spun);
    float weft=bWave(p.y*831.-.182*spun);
    float crossWind=mix(spun,.5*(warp+weft),strap);
    float h=.0;
    sBase(s,w.dye,.634,.013);
    if(bAdd(2)) {
      h+=crossWind*.000291;
      s.albedo*=1.+.34*crossWind;
    }
    bRead(2,vec3(.486+.42*warp,.49+.4*weft,.5+.41*spun));
    float fibre=bWave(p.y*659.+vUv.x*21.+.42*w.grit);
    if(bAdd(3)) {
      h+=.000123*fibre;
      s.rough+=.123*fibre;
    }
    bRead(3,vec3(.458+.421*fibre,.394+.381*w.grit,.49+.37*w.micro));
    float hair=smoothstep(.381,.88,w.micro+.491*w.grit+.136*crossWind);
    if(bAdd(4)) {
      s.albedo+=hair*vec3(.117,.092,.059);
      h+=.00057*hair;
      s.wrap=.213*hair;
    }
    bRead(4,vec3(hair,.76*hair,.54*hair));
    float tension=sat(.381+.412*strap+.341*w.soft+.178*w.grit);
    if(bAdd(5)) {
      h*=1.-.471*tension;
      s.rough-=.216*tension;
    }
    bRead(5,vec3(tension,.31*strap,.5+.294*w.soft));
    vec3 glint=turnedLobe(P,s.Ng,V,vec2(.119,.381),vec3(.48,.81,.491),.26);
    float edge=pow(1.-sat(dot(V,s.Ng)),3.);
    if(bAdd(6)) {
      s.emissive+=glint+.038*edge*vec3(1.,.93,.821);
      s.trans=.051;
    }
    bRead(6,glint*3.+edge*vec3(.73,.81,.923));
    float damp=smoothstep(.171,.876,.29-.27*crossWind-.33*w.grit+.41*w.soft);
    if(bAdd(7)) {
      s.albedo*=1.-.38*damp;
      s.rough-=damp*.198;
    }
    bRead(7,vec3(damp,.51+.37*crossWind,.41*strap));
    frostFinish(s,w,P,V,h);
  `;
  S.finishes=()=>{
    for(const [kind,label,study,surface,extra] of [
      ['bonnet','Mica enamel','coat',enamel],
      ['nylon','Injection-moulded black polymer','polymer',polymer],
      ['cast-alloy','Sand-cast aluminium','alloy',casting],
      ['dye-alloy','Sealed anodised aluminium','oxide',anodised],
      ['bright','Ground and heat-tinted steel','steel',stainless],
      ['tyre','Vulcanised track rubber','rubber',rubber],
      ['saddle','Pressure-embossed vinyl','vinyl',skin,vinyl],
      ['tow','Twisted rope and load webbing','rope',braid]
    ]) {
      Built.materials[kind]=Built.stock({name:label,study:'sled-'+study,
        fragmentPars:Built.prelude+bench+(extra||''),surface});
    }
  };
})(Built.Sled);
