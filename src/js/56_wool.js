// Hand-knit and felted wool. The chart and the actual stranded stitch path
// are in 57_needles. No mapped specimen, painted star or screen-space fur.
//  1 Compressed dark web inside the garment; 2 interlocking V-shaped loops;
//  3 stranded two-colour knitting; 4 turned ribbing; 5 spun three-ply yarn;
//  6 fine, non-parallel worsted fibres; 7 lifted silhouette ends; 8 worn pills;
//  9 compression under the fold; 10 loose clinging crystals; 11 melt stain;
// 12 the thumb gore; 13 grazing-angle nap transmission; 14 two longitudinal
// lobes and inter-fibre return; 15 the pale sheen of the moon and hot windows;
// 16 short-range occlusion between adjacent courses.
// 17 fleece diffusion; 18 indirect bank return; 19 long guard hairs; 20 black
// cortex attenuation; 21 chart relief; 22 compacted cuff; 23 drained snow;
// 24 knuckle colonies; 25 gusset pleat; 26 loaded tips.
// 27 Crown decrease; 28 openwork rosette; 29 float strain; 30 integrated
// highlights; 31 downy ecru; 32 compressed roll; 33 heavy arm stretch;
// 34 palm polish; 35 snag groups; 36 granular separation and melt margins;
// 37 light combing across the rolled sleeve; 38 silver-scattering guard
// fibres on the ribs; 39 closing fold of the wrist and thumb.
// 40 Translucent crimp along the free staple; 41 rough roll at the lip;
// 42 changing float tension over the thumb joint; 43 refrozen wick in
// the broken flake margin; 44 sintering neck, thin basal edge and
// partly thawed contact on each attached ice grain.
(() => {
  const movement=/* glsl */`
    // Positions, normals and fibre frames all follow the same phalanges.
    // Map a point in the unbent glove onto the arc of the last two joints.
    uniform vec4 uCurl;
    mat2 mittenJoint(float angle) {
      float a=cos(angle),b=sin(angle);
      return mat2(a,b,-b,a);
    }
    void mittenFlex(inout vec3 p,inout vec3 n,inout vec3 thread) {
      float hand=uCurl.w;
      float first=smoothstep(.071,.108,p.y);
      float distal=smoothstep(.118,.157,p.y);
      float halfPalm=1.-smoothstep(.054,.072,abs(p.x));
      float metacarpal=uCurl.x*(.95+.49*hand*p.x/.051);
      float abduction=uCurl.y;
      float digit=halfPalm*first;
      float thumb=smoothstep(.034,.071,-hand*p.x)*(1.-smoothstep(.11,.144,p.y));
      vec3 pivot=vec3(-.027*hand,.024,-.006);
      // Separate thumb and main finger flexion. A blended saddle remains at
      // the base of the gusset so neither course tears when the thumb moves.
      mat2 spread=mittenJoint(abduction*hand*thumb);
      p.xy=pivot.xy+spread*(p.xy-pivot.xy);
      n.xy=spread*n.xy;
      thread.xy=spread*thread.xy;
      mat2 rollIn=mittenJoint(-uCurl.z*thumb);
      p.yz=pivot.yz+rollIn*(p.yz-pivot.yz);
      n.yz=rollIn*n.yz;
      thread.yz=rollIn*thread.yz;
      mat2 curveA=mittenJoint(-digit*metacarpal);
      mat2 curveB=mittenJoint(-halfPalm*distal*metacarpal*.74);
      vec2 lastJoint=vec2(.127,-.008);
      vec2 midJoint=vec2(.084,-.004);
      p.yz=lastJoint+curveB*(p.yz-lastJoint);
      p.yz=midJoint+curveA*(p.yz-midJoint);
      n.yz=curveA*curveB*n.yz;
      thread.yz=curveA*curveB*thread.yz;
      // The compressed web joins the wrist without stretching the back
      // of the hand. Angle and depth are continuous through a thumb turn.
      float web=halfPalm*smoothstep(.003,.038,p.y)*(1.-smoothstep(.074,.126,p.y));
      float cup=web*(uCurl.z*.39+uCurl.x*.18)*hand*p.x/.041;
      mat2 cradle=mittenJoint(-hand*cup);
      vec2 root=vec2(.011*hand,-.013);
      p.xz=root+cradle*(p.xz-root);
      n.xz=cradle*n.xz;
      thread.xz=cradle*thread.xz;
    }
  `;
  const moving=/* glsl */`
    vec3 strand=aCut;
    vMill=position;
    mittenFlex(p,n,strand);
    vThread=mat3(M)*strand;
    // Large-scale outward normal under a twisted loop. Yarn sees both a
    // horizon given by the overall garment and its own fine fibre normal.
    vec3 loft=vec3(.59*p.x,.0,p.z);
    if(aMark.x<.5) loft.y=max(.0,p.y-.143)*.7;
    else if(aMark.x<1.5) {
      float s=uCurl.w;
      float x=-s*p.x-.029;
      float t=clamp(.63*x+.81*(p.y-.034),.0,.10);
      loft=vec3(-s*(x-.63*t),p.y-.034-.81*t,p.z+.008);
    } else if(abs(aMark.x-3.)<.5) {
      loft.y=.063*smoothstep(-.057,-.024,p.y)-.051*(1.-smoothstep(-.12,-.087,p.y));
    }
    vLoft=mat3(M)*normalize(loft+vec3(.0001,.0001,.0002));
  `;
  const tex=/* glsl */`
    varying vec3 vThread;
    varying vec3 vMill;
    varying vec3 vLoft;
  `;
  const yarn=/* glsl */`
    struct Worsted {
      vec3 warp;
      vec3 radial;
      vec3 side;
      vec3 rest;
      vec3 base;
      float seed;
      float pixels;
      float angle;
      float along;
      float radius;
      float loop;
      float end;
      float fleck;
      float rolled;
      float thumb;
      float sleeve;
      float rib;
      float squeeze;
      float rime;
      float raised;
      float gap;
    };
    Worsted fibreFrame(vec3 P,vec3 Ng) {
      Worsted w;
      vec3 tangent=vThread-Ng*dot(vThread,Ng);
      w.warp=normalize(tangent+vec3(0.,0.000012,0.));
      w.side=normalize(cross(Ng,w.warp));
      w.radial=Ng;
      w.rest=vMill;
      w.seed=vDims.w;
      w.pixels=bMetres(P);
      // For a strand, U is angular turns, V is real arc length in metres.
      // The under-knit records the same chart units as the overlying loops.
      w.angle=vUv.x;
      w.along=vUv.y;
      w.radius=vDims.x;
      w.loop=1.-step(.45,abs(vDims.z-1.));
      w.end=1.-step(.45,abs(vDims.z-2.));
      w.fleck=1.-step(.45,abs(vDims.z-3.));
      w.raised=step(.47,vDims.z);
      w.rolled=1.-step(.41,abs(vMark.x-3.));
      w.thumb=1.-step(.41,abs(vMark.x-1.));
      w.sleeve=step(2.53,vMark.x);
      w.rib=1.-step(.41,abs(vMark.x-2.));
      w.squeeze=sat(vMark.z);
      w.rime=sat(vMark.w);
      w.gap=sat(.88-.62*w.raised+.18*w.squeeze);
      w.base=linearRGB(vInk);
      return w;
    }
    struct Cable {
      vec3 tangent;
      vec3 normal;
      float crown;
      float groin;
      float turn;
      float fibre;
      float nap;
      float dust;
    };
    Cable spunPly(Worsted w) {
      Cable y;
      float key=w.seed;
      vec3 jitter=bScatter(vec2(key,7.21),41.7);
      vec2 spin=vec2(w.along*173.,key);
      float burr=bBand(spin,w.pixels*173.);
      // A soft wool single has a much longer repeat than a sewing thread.
      // Opposite twist in the ply and in the hairy singles balances torque.
      float period=mix(.0097,.0142,jitter.y)*(1.+.197*w.sleeve);
      float drift=.027*burr+.032*sin(w.along*198.+key);
      float angle=w.angle+w.along/period+drift;
      float imprint=3.*angle+.47*key;
      float cosTwist=bWave(imprint+.25);
      float sinTwist=bWave(imprint);
      y.crown=cosTwist*.5+.5;
      y.groin=pow(sat(.61-.47*cosTwist),3.);
      float rise=TAU*w.radius/period;
      y.turn=rise;
      y.tangent=normalize(w.warp-w.side*rise*(.68+.17*cosTwist));
      y.normal=normalize(w.radial+w.side*sinTwist*.239+w.warp*sinTwist*rise*.206);
      float radius=max(.000026,w.radius);
      float fibreTurns=radius*TAU/.000069;
      float id=floor(fibreTurns*angle+1.91);
      vec3 strand=bScatter(vec2(id,key),71.81);
      float loosen=(strand.z-.5)*.63;
      float single=angle*fibreTurns-w.along*(1547.+531.*loosen);
      float barb=bWave(single+strand.x);
      float coarse=bWave(17.*angle-319.*w.along+.417*key);
      float cloud=bBand(w.rest.xz*704.+w.rest.yy*377.,w.pixels*871.);
      float woolly=bBand(w.rest.xy*2189.+w.rest.z*1763.+key,w.pixels*2461.);
      y.fibre=.379*barb+.22*coarse+.234*cloud+.167*woolly;
      y.nap=.641*coarse+.24*burr+.119*barb;
      y.dust=smoothstep(.121,.713,cloud+.29*woolly)*bFade(w.pixels,.0026);
      return y;
    }
    struct FineLobe {
      float first;
      float second;
      float crossReturn;
      float back;
    };
    // Radiance of filaments with a tilted cortex and a diffuse, porous
    // medulla. Tangential angles add in the longitudinal scattering plane.
    FineLobe fibreLight(vec3 T,vec3 Ng,vec3 V,vec3 L,float cuticle,float width) {
      float a=clamp(dot(T,L),-.999,.999);
      float b=clamp(dot(T,V),-.999,.999);
      float incidence=asin(a);
      float exitance=asin(b);
      float delta=incidence+exitance;
      vec3 crossIn=normalize(L-T*a);
      vec3 crossOut=normalize(V-T*b);
      float winding=sat(dot(crossIn,crossOut)*.5+.5);
      float source=sqrt(max(0.,1.-a*a));
      float view=sqrt(max(0.,1.-b*b));
      float tangent=sat(dot(Ng,crossIn)*.7+.3);
      float reflection=exp(-.5*sq((delta-cuticle)/width));
      float internal=exp(-.5*sq((delta+cuticle*1.61)/(width*2.13)));
      float same=sqrt(max(.00001,winding));
      FineLobe f;
      f.first=reflection*same*source*view*(.4+.6*tangent);
      f.second=internal*source*(1.-.66*winding)*(.39+.61*tangent);
      f.crossReturn=source*(.71+.29*view)*(.43+.57*tangent);
      f.back=(1.-winding)*sqrt(source*view)*(.68+.32*(1.-tangent));
      return f;
    }
    struct Moisture {
      float drop;
      float soak;
      float wet;
      float crystal;
      float collection;
      vec3 crystalNormal;
    };
    Moisture capillaryWool(Worsted w,vec3 P) {
      Moisture outflow;
      // Moisture and ice locations are in unanimated stock space and move
      // with the hand. There is no screen-door or time-varying sparkle map.
      vec2 chart=w.rest.xy+w.rest.z*vec2(-.292,.46);
      float saturated=bBand(chart*189.+w.seed,w.pixels*189.);
      float wide=bBand(chart*67.+w.seed*.013,w.pixels*67.);
      float cold=sat(w.rime*(.94+.31*wide+.163*saturated));
      vec2 cells=chart*922.;
      vec2 id=floor(cells);
      vec3 mote=bScatter(id,6.8);
      vec2 p=fract(cells)-.5-.52*(mote.xy-.5);
      float angular=max(abs(p.x),.5*abs(p.x)+.8660254*abs(p.y));
      float scale=.099+.193*mote.z;
      float crystal=bCoverage(angular-scale,w.pixels*922.);
      float etched=bSoft(angular-scale*.67,.026,w.pixels*922.);
      float bead=bCoverage(length(p)-.168,w.pixels*922.);
      float resolve=bFade(w.pixels,.00196);
      outflow.crystal=(crystal+.23*etched)*resolve*smoothstep(.221,.639,cold+.23*mote.x);
      outflow.collection=cold;
      outflow.soak=sat(cold*.95+.21*wide+.11*saturated-.097);
      outflow.drop=bead*outflow.soak*resolve;
      outflow.wet=sat(.61*outflow.soak+.63*outflow.drop);
      vec3 jitter=vec3(mote.x-.5,mote.y-.5,mote.z-.5);
      outflow.crystalNormal=normalize(w.radial+jitter*1.32);
      return outflow;
    }
    vec3 lambswool(Worsted w) {
      // Undyed fleece is not paper white. Different batches were carded
      // together, with scattered lanolin-yellow and grey guard hairs.
      vec3 key=bScatter(vec2(w.seed,81.),13.91);
      float umber=smoothstep(.852,.944,key.x);
      float silver=smoothstep(.891,.985,key.z);
      vec3 lanolin=vec3(.881,.802,.677);
      vec3 pearl=vec3(.641,.711,.76);
      vec3 light=w.base*(.931+.139*key.y);
      light=mix(light,lanolin,.163*umber);
      light=mix(light,pearl,.318*silver);
      return min(vec3(.944),light);
    }
    float patchPile(Worsted w) {
      vec2 domain=w.rest.xy+w.rest.z*vec2(.428,.397);
      float lines=bBand(domain*vec2(91.,127.),w.pixels*127.);
      float polish=bBand(domain*vec2(261.,181.),w.pixels*261.);
      float pill=smoothstep(.337,.874,lines+.464*polish);
      return sat(pill*(.71+.21*w.sleeve)+w.fleck);
    }
    vec3 woolDiffuse(vec3 pigment,float squeeze,float lengthScale) {
      // A random walk through the bundle. Each pass scatters the surviving
      // fraction into the fibres below, with absorption tied to the dye.
      vec3 single=sqrt(clamp(pigment,vec3(.001),vec3(.963)));
      float cover=mix(.71,.91,squeeze);
      float f=.73+.18*lengthScale;
      vec3 power=single;
      vec3 reflected=vec3(0.);
      for(int i=0;i<6;i++) {
        reflected+=power*(1.-cover)*f;
        power*=cover*single;
        f=mix(f,.83,.33);
      }
      return reflected;
    }
    vec3 snowReturn(Worsted w,vec3 normal) {
      // The bank subtends part of a hemisphere, with an aperture remaining
      // between each pair of raised loops. Occlusion is local to the course.
      float horizon=.5-.5*normal.y;
      float bank=.893-.157*w.squeeze-.139*w.gap;
      vec3 shade=uSkyFill*(.74+.64*horizon);
      vec3 moon=uMoonColor*(.099+.147*horizon)*vec3(.81,.924,1.);
      return (shade+moon)*bank;
    }
    vec2 slideWater(Worsted w) {
      vec2 s=vec2(w.rest.x,w.rest.y);
      float flow=s.x+.0041*bBand(s*vec2(42.,27.),w.pixels*42.);
      float channel=bBand(vec2(flow*137.,s.y*17.),w.pixels*137.);
      float width=smoothstep(.136,.623,channel);
      float grade=1.-smoothstep(-.087,-.024,s.y);
      return vec2(width*grade*w.rolled,width*(1.-grade)*w.rolled);
    }
    float snagRegister(Worsted w) {
      vec3 p=w.rest;
      float b=.57*sin(131.*p.x+23.*p.y)+.43*cos(117.*p.y-89.*p.z);
      return smoothstep(.31,.861,b+.32*w.squeeze);
    }
    vec3 diffuseCrown(Worsted w,Cable cable,vec3 V,vec3 pale,float coverage) {
      // Integrate the illuminated fraction of a round strand over a pixel.
      // The pale underside is primarily lit by snow, not mirror reflection.
      vec3 normal=normalize(vLoft);
      float coverageEdge=smoothstep(.024,.631,dot(V,normal));
      float warmth=clamp(1.-.663*w.squeeze,.37,1.);
      float howMuch=.46+.37*cable.crown+.16*coverageEdge;
      float upward=.5+.5*normal.y;
      vec3 cold=mix(vec3(.335,.464,.542),vec3(.202,.294,.397),upward);
      return cold*coverage*warmth*howMuch*pale;
    }
  `;
  const sample=/* glsl */`
    Worsted w=fibreFrame(P,s.Ng);
    Cable yarn=spunPly(w);
    Moisture wet=capillaryWool(w,P);
    vec3 T=w.warp;
    vec3 n=w.radial;
    float fiber=0.;
    vec3 dark=mix(vec3(.0037,.0046,.0058),vec3(.0139,.0151,.0167),w.sleeve);
    vec3 pelt=dark;
    float white=smoothstep(.13,.52,vMark.y);
    float grain=bBand(w.rest.xy*271.+w.rest.zz*41.,w.pixels*271.);
    float felt=1.-w.raised;
    float web=.57+.21*grain;
    if(bAdd(1)) {
      pelt*=mix(1.,web,felt);
      s.F0=vec3(.013);
      s.rough=.841;
      s.ao*=1.-felt*.38;
    }
    bRead(1,vec3(web*felt,.211*felt,.37*felt));
    if(bAdd(2)) {
      pelt=mix(pelt,w.base,w.raised*(1.-white));
      s.ao*=1.-.182*sq(w.gap);
      s.rough-=w.loop*.087;
    } else if(w.loop>.5) discard;
    bRead(2,vec3(w.loop,.54*w.loop,w.loop*(.42+.46*abs(w.warp.y))));
    if(bAdd(3)) pelt=mix(pelt,lambswool(w),white);
    bRead(3,vec3(white,white*.87,white*.66));
    float ridge=.54+.46*sin(TAU*w.angle);
    float rib=max(w.rib,w.rolled*.59);
    if(bAdd(4)) {
      pelt*=1.+rib*(.12*ridge-.064);
      s.ao*=1.-.206*rib*w.squeeze;
    }
    bRead(4,vec3(w.rib,rib*ridge,w.rolled));
    if(bAdd(5)) {
      n=normalize(mix(n,yarn.normal,w.loop));
      T=normalize(mix(T,yarn.tangent,w.loop));
      pelt*=1.-.211*yarn.groin*w.loop;
      s.ao*=1.-.23*yarn.groin*w.loop;
    }
    bRead(5,w.loop*vec3(yarn.crown,yarn.groin,yarn.turn));
    if(bAdd(6)) {
      fiber=yarn.fibre;
      n=normalize(n+fiber*w.side*.23+.097*yarn.nap*T);
      T=normalize(T+.071*yarn.nap*w.side);
      pelt*=1.+.23*fiber+.071*yarn.nap;
      s.rough+=.064*fiber;
    }
    bRead(6,vec3(.46+.51*yarn.fibre,.46+.46*yarn.nap,yarn.dust));
    float rim=sq(1.-sat(dot(n,V)));
    float fuzz=w.end;
    if(bAdd(7)) {
      s.alpha=mix(1.,.24+.43*rim+.163*white,fuzz);
      s.wrap+=.374*fuzz;
      pelt*=1.+fuzz*(.19+.28*rim);
    } else if(fuzz>.5) discard;
    bRead(7,vec3(fuzz,.79*fuzz,fuzz*rim));
    float pills=patchPile(w);
    if(bAdd(8)) {
      s.wrap+=.177*pills;
      s.rough+=.093*pills;
      pelt*=1.+.139*pills;
    } else if(w.fleck>.5) discard;
    bRead(8,vec3(pills,.53*w.fleck,.91*w.fleck));
    float felted=w.squeeze*sat(.87+.08*grain+.073*fiber);
    if(bAdd(9)) {
      pelt*=1.-.317*felted;
      s.ao*=1.-.387*felted;
      s.rough-=.13*felted;
      s.F0+=.0021*felted;
    }
    bRead(9,vec3(felted,1.-w.squeeze,w.squeeze*.356));
    float facets=pow(sat(dot(wet.crystalNormal,normalize(V+uMoon))),143.);
    if(bAdd(10)) {
      float load=sat(wet.crystal+.107*wet.collection);
      pelt=mix(pelt,vec3(.774,.864,.914),load*.754);
      n=normalize(mix(n,wet.crystalNormal,wet.crystal*.547));
      s.emissive+=uMoonColor*facets*.719*wet.crystal;
    }
    bRead(10,vec3(wet.crystal,wet.collection,wet.crystal+facets*wet.collection));
    if(bAdd(11)) {
      pelt*=1.-wet.wet*(1.-wet.crystal)*.391;
      s.coat=wet.wet*.39;
      s.coatRough=.236-wet.drop*.128;
      s.rough-=.19*wet.wet;
    }
    bRead(11,vec3(wet.soak,wet.drop,wet.wet));
    float saddle=w.thumb*(1.-smoothstep(.033,.078,w.rest.y));
    if(bAdd(12)) {
      s.ao*=1.-.46*saddle;
      pelt*=1.+.067*w.thumb-.206*saddle;
    }
    bRead(12,vec3(w.thumb,saddle,white*w.thumb));
    float spread=.181-.038*felted+.027*pills;
    float scute=.073+.031*yarn.nap;
    FineLobe l=fibreLight(T,n,V,uMoon,scute,spread);
    float open=1.-.641*felted;
    float through=(fuzz*.73+.204*rim+.071*pills)*open;
    float edge=sat(rim+.73*fuzz);
    vec3 sheenColor=mix(vec3(.381,.454,.542),sqrt(max(pelt,vec3(.0))),white);
    if(bAdd(13)) {
      s.trans+=through*.162;
      s.transColor=sheenColor;
      s.wrap+=.137+.27*through;
    }
    bRead(13,vec3(through+.17*edge,l.back,edge));
    float mu=moonShadow(P,w.radial);
    vec3 incoming=uMoonColor*mu;
    vec3 scatter=vec3(0.);
    if(bAdd(14)) {
      float haze=(.24+.76*rim)*(.71+.29*fiber);
      float low=.024*l.first+.015*l.second;
      float returnLight=(.032*l.crossReturn+.041*l.back)*haze;
      scatter+=incoming*(sheenColor*low*(.49+edge)+pelt*returnLight);
      scatter+=uSkyFill*(.19+.037*yarn.nap)*pelt;
    }
    bRead(14,vec3(l.first,l.second,l.crossReturn));
    vec3 luminous=vec3(.0);
    if(bAdd(15)) {
      vec3 band=sky(reflect(-V,n),.37);
      vec3 warm=practical(P,n);
      float reflection=(.069+.297*edge+.256*fuzz)*open;
      vec3 volume=sheenColor*(.316+.131*yarn.nap+.093*fiber);
      luminous=(band*.21+warm*.48)*reflection*volume;
      luminous+=through*l.back*incoming*volume*.391;
      luminous+=incoming*l.first*.087*volume*fuzz;
      scatter+=luminous;
    }
    bRead(15,luminous*19.);
    float depth=sat(.11+.22*yarn.groin+.51*w.gap+.211*felted);
    if(bAdd(16)) {
      pelt*=1.-.24*depth;
      scatter*=1.-.64*depth;
      s.ao*=1.-.25*depth;
    }
    bRead(16,vec3(depth,w.gap,1.-s.ao));
    // One layer of ecru lies on top of the float from the previous course.
    // Thin white fibres transmit the illumination in both directions.
    vec3 diffusion=woolDiffuse(pelt,w.squeeze,.48+.41*yarn.crown);
    float lanolin=sat(.83*white+.17*wet.collection);
    vec3 winterLight=uSkyFill+vec3(.061,.064,.071)*uMoonColor;
    vec3 transport=diffusion*lanolin*winterLight*(1.43+.46*edge);
    if(bAdd(17)) scatter+=transport;
    bRead(17,transport*5.3);
    vec3 bank=snowReturn(w,n)*white*diffusion;
    if(bAdd(18)) scatter+=bank*.971;
    bRead(18,bank*5.);
    float longEnd=fuzz*smoothstep(.00467,.0073,vDims.y);
    float crimp=abs(dot(normalize(w.warp),uMoon));
    vec3 haze=(.121+.415*rim)*sheenColor*longEnd*(1.-.811*crimp);
    if(bAdd(19)) {
      s.alpha+=longEnd*.139;
      scatter+=haze*.407;
      s.trans+=longEnd*.183;
    }
    bRead(19,vec3(fuzz,longEnd,crimp*longEnd));
    float dyed=(1.-white)*(1.-wet.crystal);
    float cuticle=pow(abs(dot(T,V)),3.);
    float boundary=dyed*(.744+.192*cuticle);
    if(bAdd(20)) {
      s.F0*=1.-boundary*.782;
      scatter*=1.-dyed*(.463+.154*cuticle)*(1.-.71*fuzz);
      s.rough=clamp(s.rough+.067*dyed,.18,.971);
      s.trans*=1.-.61*dyed*(1.-fuzz);
    }
    bRead(20,vec3(boundary,dyed*cuticle,dyed));
    float carried=white*w.loop*(1.-w.thumb)*(1.-.72*felted);
    if(bAdd(21)) {
      float floatSheen=.713+.287*yarn.crown;
      scatter*=1.-.19*carried*(1.-floatSheen);
      pelt*=1.+.103*carried*(floatSheen-.68);
    }
    bRead(21,vec3(carried,carried*yarn.crown,carried*(1.-yarn.groin)));
    float compress=w.rolled*(.52+.48*w.squeeze);
    if(bAdd(22)) {
      s.ao*=1.-compress*.116;
      s.F0+=compress*.0031;
      scatter+=compress*pelt*(uSkyFill*.47+incoming*(.11+.77*l.first));
    }
    bRead(22,vec3(w.rolled,w.squeeze*w.rolled,compress));
    vec2 drain=slideWater(w);
    if(bAdd(23)) {
      pelt*=1.-.24*drain.x;
      s.rough-=.074*drain.x;
      s.coat+=.082*drain.y;
    }
    bRead(23,vec3(drain,w.rolled*wet.collection));
    float island=wet.collection*(1.-w.rolled);
    float junction=wet.crystal*(.36+.64*island);
    if(bAdd(24)) {
      scatter+=junction*vec3(.163,.232,.301);
      scatter+=island*diffusion*.089;
    }
    bRead(24,vec3(junction,island,wet.crystal));
    float seam=w.thumb*(1.-smoothstep(.047,.082,w.rest.y));
    if(bAdd(25)) {
      s.ao*=1.-.23*seam;
      pelt*=1.-.144*seam;
      scatter*=1.-.247*seam;
    }
    bRead(25,vec3(w.thumb,seam,w.thumb*felted));
    float gathered=smoothstep(.129,.179,w.rest.y)*(1.-w.thumb);
    if(bAdd(26)) {
      s.rough+=.061*gathered;
      pelt*=1.-.111*gathered*felted;
      scatter+=pelt*gathered*.026;
    }
    bRead(26,vec3(gathered,wet.collection*gathered,white*gathered));
    vec3 parentN=normalize(vLoft);
    float crown=1.-smoothstep(.002,.009,abs(abs(w.rest.x)-.036));
    float dart=crown*gathered;
    if(bAdd(27)) {
      pelt*=1.-.146*dart;
      s.ao*=1.-.184*dart;
      scatter*=1.-.141*dart;
    }
    bRead(27,vec3(dart,gathered,crown*gathered));
    float star=white*step(.0,w.rest.z)*(1.-w.thumb);
    if(bAdd(28)) {
      vec3 cream=vec3(.934,.968,.979)*(.72+.27*yarn.crown);
      pelt=mix(pelt,cream,.17*star);
      scatter+=uSkyFill*cream*star*.297;
    }
    bRead(28,vec3(star,white,.44*star));
    float drag=abs(dot(T,parentN))*(1.-w.fleck);
    float load=sat(drag*.61+.39*w.gap);
    if(bAdd(29)) {
      s.ao*=1.-.113*load;
      s.rough+=.073*load;
    }
    bRead(29,vec3(drag,load,white*load));
    // Unresolved thread edges have an orientation distribution, not a
    // succession of identical chrome highlights. Broaden towards the web.
    float envelope=smoothstep(.17,.82,w.pixels/max(.00014,w.radius));
    if(bAdd(30)) {
      float merge=(.133+.317*envelope)*dyed*w.loop;
      n=normalize(mix(n,parentN,merge));
      s.F0*=1.-dyed*(.311+.287*envelope);
      scatter*=1.-dyed*.22*(1.-fuzz);
    }
    bRead(30,vec3(envelope,.51+.47*parentN.y,dyed*envelope));
    vec3 fleece=diffuseCrown(w,yarn,V,sqrt(max(pelt,vec3(.0))),white);
    if(bAdd(31)) scatter+=fleece*.71;
    bRead(31,fleece*3.);
    float welt=w.rolled*(1.-smoothstep(-.116,-.091,w.rest.y));
    float crownRim=sat(1.-dot(parentN,V));
    float rolledRim=w.rolled*crownRim*sat(.47+.53*dot(parentN,uMoon));
    if(bAdd(32)) {
      s.ao*=1.-.67*welt;
      pelt*=1.-.37*welt;
      float spark=.413+.59*yarn.crown+.09*yarn.nap;
      scatter+=vec3(.124,.179,.212)*rolledRim*rolledRim*spark;
      scatter+=incoming*w.rolled*.033*sat(dot(parentN,uMoon))*(.72+.61*grain);
    }
    bRead(32,vec3(welt,rolledRim,w.rolled*sat(parentN.y)));
    float arm=w.sleeve*(1.-w.rolled);
    float elbow=arm*(1.-smoothstep(-.223,-.092,w.rest.y));
    if(bAdd(33)) {
      pelt*=1.+.163*elbow;
      s.ao*=1.-arm*.367*(1.-elbow);
      scatter+=arm*vec3(.021,.029,.034)*sat(dot(parentN,uMoon))*crownRim;
    }
    bRead(33,vec3(arm,elbow,elbow*felted));
    float palm=(1.-smoothstep(-.024,.007,w.rest.z))*(1.-w.sleeve)*(1.-w.rib);
    float polished=palm*(.33+.67*w.thumb)*(.71+.29*grain);
    if(bAdd(34)) {
      s.rough-=.217*polished;
      s.F0+=vec3(.0017,.0019,.0023)*polished;
      s.trans*=1.-.421*polished;
      s.ao*=1.-.112*palm;
    }
    bRead(34,vec3(palm,polished,polished*w.thumb));
    float snag=snagRegister(w);
    if(bAdd(35)) {
      float shaggy=snag*(.24*pills+.63*fuzz+.37*w.fleck);
      scatter+=vec3(.036,.052,.065)*shaggy*(.32+.68*crownRim);
      s.rough+=.053*snag;
    }
    bRead(35,vec3(snag,pills,w.fleck+fuzz*.63));
    float thaw=4.*island*(1.-island);
    float margin=thaw*wet.soak*(1.-wet.crystal);
    if(bAdd(36)) {
      s.coat+=.176*margin;
      pelt*=1.-.269*margin;
      scatter*=1.-.113*margin;
      s.rough-=.071*margin;
    }
    bRead(36,vec3(thaw,margin,wet.crystal));
    // At grazing incidence a black sleeve still carries a bright silver
    // streak. The first cone is the cuticle highlight, the second the
    // much broader internal return in the bundle. The orientation of each
    // course determines which pieces of the arc catch the key.
    vec3 halfway=normalize(V+uMoon);
    float arc=pow(sat(dot(halfway,parentN)),4.71);
    float access=smoothstep(-.53,.56,dot(parentN,uMoon));
    float napEnds=1.-.39*w.squeeze-.18*yarn.groin;
    float loopView=smoothstep(-.17,.79,dot(n,parentN));
    float rolledArc=w.rolled*arc*access*(1.-.67*welt);
    float catchment=rolledArc*sat((.21+.67*yarn.crown+.18*yarn.nap)*napEnds);
    float lobe=.23+.74*l.first+.87*l.second+.11*l.back;
    if(bAdd(37)) {
      vec3 cuticleLight=(incoming*vec3(.801,.894,.973)+uSkyFill*.36)*catchment;
      vec3 internal=uSkyFill*rolledArc*(.21+.81*loopView)*napEnds;
      scatter+=cuticleLight*lobe*(.19+.81*loopView)+internal*.27;
    }
    bRead(37,vec3(rolledArc,catchment*lobe,loopView*rolledArc));
    float brushed=max(w.rolled,w.rib*.32)*sat(.49+dot(parentN,uMoon)*.57);
    float guard=brushed*dyed*open*(.67*fuzz+.43*w.fleck+
      w.loop*(.13+.31*yarn.crown)*sat(.41+grain+.62*yarn.nap));
    if(bAdd(38)) {
      vec3 silver=vec3(.636,.727,.771)*guard*(.43+.57*crownRim);
      float metallic=smoothstep(.31,.93,dot(n,halfway));
      scatter+=silver*(incoming*(.084+.71*metallic)+uSkyFill*.29);
      s.wrap+=.07*guard;
    }
    bRead(38,vec3(brushed*.31,guard*2.,fuzz*brushed));
    float foldBand=1.-smoothstep(.018,.043,abs(w.rest.y+.007));
    float webBand=1.-smoothstep(.017,.056,abs(w.rest.y-.069));
    float gathering=max(max(w.rib,1.-w.sleeve)*foldBand,w.thumb*webBand);
    float lip=clamp(1.7*felted-.31,.0,.87)*gathering;
    float shortNap=dyed*sat(.81+.61*grain)*gathering*(1.-lip);
    if(bAdd(39)) {
      s.ao*=1.-.34*lip;
      scatter*=1.-.37*lip;
      pelt*=1.-.29*lip;
      scatter+=shortNap*loopView*uSkyFill*(.041+.19*access*arc);
    }
    bRead(39,vec3(lip,gathering,shortNap));

    // A guard fibre isn't a uniformly lit cylinder. The buried end is
    // occluded by its neighbours and the far end tapers. For the latter
    // integrate extinction across a round chord, using the perpendicular
    // projection of the view and a bounded effective crimp angle. The
    // actual taper is swept into the mesh; the visibility factor concerns
    // its cortex and medulla, not the already-sampled pixel coverage.
    float alongEnd=sat(w.along/max(vDims.y,.000041));
    float tip=smoothstep(.57,1.09,alongEnd);
    float filamentR=max(.000004,w.radius*(1.-.87*tip));
    float chord=filamentR*1.571*inversesqrt(max(.114,1.-sq(dot(T,V))));
    float cortexDepth=(17690.+17541.*dyed)*chord;
    float opacity=1.-exp(-cortexDepth);
    float hairOpen=smoothstep(.039,.49,alongEnd);
    float luminousEnd=fuzz*hairOpen*sat(.29+.56*access+.38*crownRim);
    if(bAdd(40)) {
      float reach=.37+.63*hairOpen;
      s.alpha*=mix(1.,(.39+.67*opacity)*reach,fuzz);
      float edgeSheen=.18+.29*rim+.33*l.back+.11*l.second;
      vec3 bounce=uSkyFill*(.83+.38*white)+incoming*(.29+.49*l.first);
      scatter*=1.-fuzz*(1.-reach)*.53;
      scatter+=luminousEnd*edgeSheen*bounce*(.67+.33*opacity);
      s.trans+=.064*luminousEnd*(1.-opacity);
    }
    bRead(40,vec3(fuzz*opacity,luminousEnd,fuzz*tip));

    // The shoulder of the folded jersey alternates between wool stretched
    // across the outer radius and dense stripes of compressed nap exposed
    // at the turn. Each ring has its own comb direction, anchored to the
    // undeformed knitted stock rather than to the world or camera.
    vec2 stockRoll=w.rest.xy+w.rest.z*vec2(.311,-.522);
    float buckle=bBand(stockRoll*94.+vec2(.58,.31),w.pixels*94.);
    float shoulder=w.rolled*smoothstep(-.084,-.037,w.rest.y);
    float loose=sat(.56+.64*buckle-.73*felted+.16*grain);
    float tipped=shoulder*loose*(.6+.4*sqrt(max(.0,1.-sq(dot(T,V)))));
    float stack=shoulder*(1.-loose)*(.37+.41*yarn.groin+.22*depth);
    if(bAdd(41)) {
      s.ao*=1.-.326*stack;
      scatter*=1.-.41*stack;
      pelt*=1.+.117*tipped-.217*stack;
      vec3 cut=uSkyFill*(.21+.37*crownRim)+incoming*(.167+.31*l.first);
      scatter+=tipped*cut*access*(.34+.38*loopView+.18*grain);
      s.wrap+=.113*tipped;
    }
    bRead(41,vec3(tipped,stack,shoulder));

    // Over the gusset the loose pale floats lie proud of the dark base.
    // Shading on the turning hand is driven by the real loop tangent.
    float knuckle=w.thumb*smoothstep(.046,.073,w.rest.y)*
      (1.-smoothstep(.094,.121,w.rest.y));
    float shoulderFloat=knuckle*white*sat(.62+.33*loopView-.41*felted);
    float squeezed=knuckle*dyed*felted;
    if(bAdd(42)) {
      pelt*=1.+.113*shoulderFloat-.176*squeezed;
      s.ao*=1.-.104*squeezed;
      scatter+=shoulderFloat*(uSkyFill*(.46+.36*l.crossReturn)+
        bank*(.47+.39*crownRim)+fleece*.21);
    }
    bRead(42,vec3(shoulderFloat,knuckle,squeezed));

    // Partly collapsed snow touches fibres on both sides of the loop
    // valley. A thin, clear wick freezes there before the larger wet
    // islands: an absorbing core surrounded by a much paler ice fringe.
    float wetStrip=4.*wet.collection*(1.-wet.collection);
    float capillary=wetStrip*sat(.16+.61*yarn.groin+.29*w.gap+.24*grain);
    float fringe=wetStrip*smoothstep(-.273,.668,grain+.36*yarn.nap);
    float lace=fringe*(1.-wet.crystal)*(.45+.41*loopView+.29*crownRim);
    if(bAdd(43)) {
      s.coat+=.173*capillary;
      s.coatRough=mix(s.coatRough,.141,.68*capillary);
      pelt*=1.-.23*capillary;
      s.trans+=.123*lace;
      scatter+=lace*(vec3(.037,.055,.071)+
        vec3(.712,.829,.933)*incoming*(.097+.34*facets));
    }
    bRead(43,vec3(capillary,fringe,lace));
    s.N=n;
    s.emissive+=scatter;
    s.albedo=pelt;
  `;
  const snow=/* glsl */`
    if(!bAdd(10)) discard;
    float slump=1.-smoothstep(-.52,.81,s.Ng.y);
    float openness=sat(.5+.48*dot(s.Ng,normalize(vec3(-.82,.27,.57))));
    vec4 history=vec4(.112*slump,.09*slump,.037*slump,openness*.79);
    snowMaterial(s,P,V,history);
    // A loose flake goes translucent at the black fabric beneath it.
    float crystal=smoothstep(-.54,.86,vCut.y);
    s.trans=sat(s.trans+.17*crystal);
    s.ao*=.67+.33*crystal;
    bRead(10,vec3(.72+crystal*.27,.89,1.));
    // Exposure on the upper facet, a wet meniscus next to the absorbing
    // loop. A ray across the thin edge has much less volume to scatter
    // in than one through the sintered core. Keep every one of the land
    // shader's crystal, prism and subsurface terms on the remaining path.
    float aspect=vDims.y/max(.00001,min(vDims.x,vDims.z));
    float plate=1.-smoothstep(.369,.598,aspect);
    float lifted=sat(dot(s.Ng,normalize(vLoft)));
    float radius=length(vCut.xz);
    float ash=1.-smoothstep(-.57,.451,vCut.y+.174*lifted);
    float seam=smoothstep(.738,1.289,aspect)*(1.-smoothstep(.37,.81,abs(vCut.y)));
    float edge=plate*smoothstep(.37,.873,radius);
    float thaw=sat((.629*ash+.37*seam+.16*(1.-lifted))*(.792+.28*vMark.w));
    float optical=clamp(vDims.y,.00008,.00193);
    float incidence=max(.19,abs(dot(V,s.Ng)));
    float depth=optical*(1.-.69*edge)/incidence;
    float single=exp(-depth*1458.);
    float roughCap=smoothstep(.46,.84,crystal)*(.33+.61*lifted);
    float rim=pow(1.-sat(dot(s.N,V)),4.);
    if(bAdd(44)) {
      s.ao*=1.-.527*thaw;
      s.coat+=.324*thaw+.23*edge;
      s.coatRough=mix(s.coatRough,.111,sat(thaw+.38*edge));
      s.rough=mix(s.rough,.313,single*.48);
      s.trans=sat(s.trans+(single*.426+.135*edge)*(1.-.55*ash));
      vec3 damp=mix(vec3(.617,.646,.687),vec3(.763,.766,.742),vMark.y);
      s.albedo*=mix(vec3(1.),damp,thaw)*(1.-.381*single);
      s.emissive*=1.-.45*thaw;
      vec3 iceRet=vec3(.683,.852,.943)*uSkyFill;
      s.emissive+=iceRet*((.284+1.73*rim)*single*edge+.17*roughCap);
    }
    bRead(44,vec3(thaw,.387*seam+.61*edge+.277*single,roughCap));
  `;
  Built.woolMaterials=uniform=>{
    const shared={uniforms:{uCurl:uniform},study:'wool',cast:false,
      varyings:tex,vertexPars:movement,vertex:moving};
    const common={...shared,fragmentPars:Built.prelude+yarn,surface:sample};
    const land='#define passVisible(i) true\n#define markPass(i,c)\n'+Land.snowPars;
    return {
      worsted:Built.stock({...common,name:'Combed black and ecru / stranded wool'}),
      fuzz:Built.stock({...common,name:'Tapered free crimp / flyaway pile',transparent:true}),
      flocks:Built.stock({...shared,name:'Caught powder / loose fern ice',
        fragmentPars:Built.prelude+land,surface:snow,side:THREE.DoubleSide})
    };
  };
})();
