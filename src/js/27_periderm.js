// BIRCH / papery periderm, twig skin and winter fruit
//  1  Betulin-white old stem                 2  Bronze first-year shoots
//  3  Tangential fibres and sheet seams      4  Narrow black lenticels
//  5  Thickened pale lenticel rims           6  Frost splits and old black bark
//  7  Branch abscission scars                8  Callus around the living branch
//  9  Peeled birch paper in curls           10  Exposed copper-red cambium
// 11  Crustose lichen                       12  Foliose rosettes
// 13  Old catkins, bracts and viable buds   14  Drink marks above the snowpack
// 15  Powder on upward-facing ridges        16  Rime nucleation on the bark
// 17  Raised scars, regrowth and pores      18  Direction-dependent wax reflection
// 19  Diffuse betulin return                20  Clean white rafts
// 21  Overlapping sloughed cork             22  Pale wound lips
// 23  Drainage below injury                 24  Forking transverse tears
// 25  Highlight on newly exposed sheets     26  Yellow lichen fruiting cups
// 27  Purple lacquer on annual shoots       28  Light intercepted by short shoots
// 29  Ragged lenticel septa                 30  Feathered cellulose fibres
// 31  Silvering around old eyes             32  Damp copper underside of curls
// 33  Dark thread in a lifted edge          34  Grain deflected at the fork
// 35  Snow held in deep basal splits        36  Serrated sparse fruiting bodies
// 37  Practical light through a stem        38  Wind-combed frost on young bark
// Trunk flare, deep wounds, fork snow and anatomy are generated in 25–26.
// Twig ice is a second, closed surface, sharing 30's snow-crystal material.
((L)=>{
  const anatomy=/* glsl */`
    struct Paper {
      float width;
      float age;
      float phase;
      float part;
      float scale;
      vec2 bark;
      vec3 fibre;
      vec3 wood;
      vec3 bronze;
    };
    Paper periderm(vec3 P,vec3 n) {
      Paper t;
      t.width=clamp(vPlant.x,.0003,.379);
      t.age=sat(vPlant.y);
      t.part=floor(.5+vPlant.z);
      t.phase=vPlant.w;
      t.scale=cMetres(P);
      t.bark=plantCoord(vUv,t.width);
      t.bark.x+=t.phase*3.86;
      t.bark.y+=t.phase*1.41;
      t.fibre=axialFibre(P,vUv,n);
      // Young grey-white epidermis under a flaking cream outer coat.
      float ash=.163*noise3(P*4.1)+.161*noise3(P*17.7);
      t.wood=mix(vec3(.488,.472,.414),vec3(.827,.836,.794),ash+.472);
      t.bronze=mix(vec3(.049,.019,.009),vec3(.176,.09,.043),t.phase);
      return t;
    }
    // Each cell produces one lenticel and its own lip. The pore opens
    // tangentially and its tips are narrower than its centre. Metric
    // derivatives, not distance alone, attenuate unresolved dots.
    vec2 birchPores(vec2 bark,vec2 pitch,float blur,uint salt) {
      vec2 z=bark/pitch;
      z.y+=.19*cField(z*vec2(.47,.23))+.063*cField(z*vec2(1.83,.81));
      z.x+=.21*cField(z*vec2(.72,.51)+13.1);
      vec3 shift=landHash(floor(z),salt);
      vec2 p=fract(z)-.5;
      p-=vec2(.197,.431)*(shift.xz-.5);
      float x=abs(p.x)/(.077+.307*shift.y);
      float rag=.043*cField(z*vec2(9.4,3.1))+.019*cField(z*vec2(24.7,16.3));
      float y=p.y-(shift.x-.5)*p.x*.286+.027*sin(TAU*p.x)+rag;
      float spine=.023+.124*max(.0,shift.x-.11);
      float bodyLength=positiveSqrt(1.-pow(sat(x),1.19));
      float width=spine*bodyLength;
      float dy=blur/pitch.y+.018;
      float aa=blur/pitch.x+.029;
      float inPore=cBand(y,width,dy)*(1.-cRamp(1.,aa,x));
      float raised=cBand(y+.023,width+.094,dy)*(1.-cRamp(1.1,aa,x));
      float cohort=smoothstep(.09,.58,shift.z+.22*cField(z*vec2(.46,.14)));
      return vec2(inPore,max(0.,raised-inPore))*cBW(blur/pitch.y)*cohort;
    }
    vec3 birchTears(Paper t,vec3 P) {
      // Columnar old bark bursts through the paper in tapered rafts,
      // exposing the vertically split black layer at the root collar.
      vec2 p=t.bark*vec2(9.113,5.972);
      p.x+=.19*cField(p*1.71);
      p.y+=.28*cField(p*1.43+93.6);
      float pebble=noise2(p*.72);
      float channel=abs(cField(p*vec2(3.87,1.72)));
      float glue=cField(p*vec2(1.94,3.17));
      float fray=cField(p*vec2(14.17,6.24));
      float ridges=plantStripe(p.x+.173*channel,3.2);
      float under=.37*channel+.18*glue+.14*fray+.13*ridges;
      float girdle=smoothstep(.77,.996,t.age);
      float black=cRamp(.756-.18*girdle,.066+t.scale*1.4,under+.61*pebble);
      float strands=cBand(ridges,.26,.16)*girdle;
      float split=black*smoothstep(.15,.54,channel+.19*fray+.24);
      return vec3(black,split,strands);
    }
    vec2 trappedScars(Paper t,vec3 P) {
      // Crescent-shaped eyes at aborted buds. A dark, pointed chevron
      // emerges from the pale web where broken wood healed over.
      vec2 chart=t.bark;
      chart.y+=.025*cField(chart*vec2(5.26,8.4));
      vec2 cell=chart/vec2(.239,.265);
      vec3 id=landHash(floor(cell),48u);
      vec2 p=fract(cell)-.5-(id.xy-.5)*vec2(.198,.164);
      float x=abs(p.x)/mix(.182,.366,id.y);
      float y=(p.y-.13+.229*x-.038*x*x)*3.;
      float nick=abs(y)-.18;
      float blur=t.scale/.082+.03;
      float scar=cBand(nick,.146,blur)*cBand(x,.753,blur);
      float eye=cBand(x,.48,blur)*cBand(y,.36,blur);
      float tear=max(scar,eye)*smoothstep(.24,.48,id.z);
      float streak=abs(p.x)+.07*p.y;
      float spill=(1.-cRamp(.08,.05,streak))*smoothstep(-.31,-.172,p.y);
      spill*=1.-smoothstep(-.048,.095,p.y);
      float large=smoothstep(.013,.058,t.width);
      return vec2(tear,spill)*large*cBW(t.scale/.055);
    }
    vec3 lichenBelt(Paper t,vec3 P,vec3 n) {
      vec3 q=P*18.32+vec3(t.phase,0.,.353);
      float habitat=.61*noise3(q)+.39*noise3(q*.489+6.785);
      habitat+=.065*n.z-.044*n.x+.076*cField3(q*4.8);
      float colony=cRamp(.691,.031+2.1*t.scale,habitat);
      float pore=abs(cField(t.bark*173.));
      float lobe=.4+.29*cField(t.bark*94.3)+.27*pore;
      float cups=cBand(lobe-.65,.054,.038);
      return vec3(colony,lobe,cups)*smoothstep(.005,.032,t.width);
    }
    vec3 spores(Paper t,vec2 chart) {
      // Alternating imbricated scales trap dust on their lower edge.
      float rank=chart.y*510.;
      vec2 z=vec2(chart.x*7.+.5*mod(floor(rank),2.),rank);
      vec3 offset=landHash(floor(z),47u);
      vec2 p=fract(z)-.5;
      p.y+=.245-.753*abs(p.x);
      float n=cBand(p.y,.236,t.scale*120.+.061);
      float seed=cBand(p.x,.071,t.scale*63.+.027);
      vec3 base=mix(vec3(.109,.044,.017),vec3(.302,.184,.077),offset.z);
      return base*(.49+.69*n+.38*seed);
    }
    vec3 corkBelt(Paper t) {
      vec2 q=t.bark*vec2(5.18,6.71);
      q.y+=.13*cField(q*2.019);
      vec3 cluster=landHash(floor(q),2691u);
      vec2 p=fract(q)-.5-.129*(cluster.xz-.5);
      float tilt=cluster.y-.5;
      p.y+=tilt*.19*p.x;
      p.x+=.082*cField(q*vec2(7.4,4.09));
      float blur=t.scale*6.77;
      float shelf=p.y-.112+.413*abs(p.x)+.033*tilt;
      float rim=cBand(shelf,.137+.041*cluster.z,.039+blur);
      rim*=cBand(p.x,.343,.074+blur);
      float under=cBand(shelf+.171,.039,.024+blur)*cBand(p.x,.294,.074+blur);
      float rain=cBand(p.x+.031*tilt,.043,.033+blur)*cBand(p.y+.183,.231,.061);
      return vec3(rim,under,rain)*cBW(t.scale/.076)*smoothstep(.163,.641,cluster.x);
    }
    float paperCrack(Paper t) {
      vec2 chart=t.bark*vec2(6.4,27.96);
      chart.y+=.13*cField(chart*vec2(4.5,.93));
      vec3 cell=landHash(floor(chart),1354u);
      vec2 z=fract(chart)-.5;
      float torn=z.y-.239*(cell.x-.5)*z.x-.19*(cell.y-.5);
      float width=.019+t.scale*28.;
      float mainCut=cBand(torn,.043,width);
      float branch=torn-.216*max(.0,z.x+.074)*sign(cell.z-.461);
      float sliver=cBand(branch,.026,width)*smoothstep(.0,.34,z.x);
      return max(mainCut,sliver)*cBand(z.x,.36,.086)*cBW(t.scale/.011);
    }
    float brightApothecia(Paper t) {
      vec2 z=t.bark/.0098;
      vec3 cell=landHash(floor(z),725u);
      vec2 local=fract(z)-.5-.311*(cell.xy-.5);
      float rim=length(local)-(.127+.124*cell.z);
      float cup=cBand(rim,.071,t.scale*102.+.036);
      float viable=smoothstep(.43,.81,cell.x+.21*cField(z*.48));
      return cup*cBW(t.scale/.0047)*viable;
    }
    vec3 cellulose(Paper t,vec2 chart) {
      // Long tangential cables separate into shorter filaments near the torn
      // edges. Evaluate each octave in its own continuous, distorted chart.
      vec2 z=chart*vec2(17.11,125.8);
      z.x+=.21*cField(z*.314);
      z.y+=.38*cField(z*vec2(.54,.138));
      float band=cField(z);
      float hair=cField(z*vec2(2.191,3.621)+.74*band);
      float fluff=cField(z*vec2(5.942,9.348)+.35*hair);
      float raised=smoothstep(.21,.84,band+.31*hair);
      float parted=smoothstep(.11,.77,-band-.46*fluff-.32*hair);
      return vec3(raised,parted,.5+.5*fluff)*cBW(t.scale/.012);
    }
    vec2 scarScales(Paper t) {
      vec2 q=t.bark*vec2(43.,109.);
      q.x+=.27*cField(q*.51)+.14*cField(q*2.52);
      q.y+=.47*cField(q*vec2(.92,.42));
      vec3 id=landHash(floor(q),10123u);
      vec2 p=fract(q)-.5;
      float arch=p.y+.211*p.x*id.y-.762*p.x*p.x;
      float silhouette=cBand(p.x,.321,.094+t.scale*43.);
      float lip=cBand(arch-.057,.11,.056+t.scale*109.);
      float chip=cBand(arch,.22,.114+t.scale*109.);
      return vec2(lip,chip)*silhouette*cBW(t.scale*163.)*id.x;
    }
    float splinteredCup(Paper t) {
      vec2 z=t.bark/.0098;
      vec3 id=landHash(floor(z),725u);
      vec2 p=fract(z)-.5-.311*(id.xy-.5);
      float angle=atan(p.y,p.x);
      float f=cos(7.*angle+id.x*TAU)+.57*cos(11.*angle+id.z*TAU);
      float lip=length(p)-(.113+.141*id.z+.037*f);
      float bias=cBand(lip,.027,.026+t.scale*102.);
      return bias*cBW(t.scale/.00172)*smoothstep(.151,.693,id.x);
    }
    float forkChannel(Paper t) {
      vec2 q=vec2(TAU*(vUv.x-.5),vUv.y/max(.004,t.width));
      float deflect=q.x+.47*sin(q.x*2.+t.phase)*sin(q.y*1.782);
      float stepA=plantStripe(deflect,2.731);
      float stepB=plantStripe(deflect+.027*cField(q*4.),6.421);
      float strand=smoothstep(.026,.746,.681*stepA+.391*stepB);
      return strand*smoothstep(.009,.037,t.width);
    }
    void shadePaper(inout Surface s,vec3 P,vec3 V) {
      Paper t=periderm(P,s.Ng);
      vec2 p=t.bark;
      float twig=(1.-smoothstep(.007,.047,t.width))*sat(1.44-t.age);
      float root=smoothstep(.907,.99,t.age)*smoothstep(.02,.093,t.width);
      float paper=float(t.part==1.);
      float collar=float(t.part==2.);
      float wound=float(t.part==3.);
      float rosette=float(t.part==4.);
      float fruit=float(t.part==5.);
      float bud=float(t.part==6.);
      float h=0.;
      s.albedo=vec3(.17);
      if(passVisible(1.)) {
        s.albedo=t.wood;
        s.rough=.71;
        s.F0=vec3(.028);
      }
      markPass(1.,t.wood);
      if(passVisible(2.)) s.albedo=mix(s.albedo,t.bronze,twig);
      markPass(2.,twig*t.bronze*2.7);
      float pitch=p.y+.0076*cField(p*vec2(12.25,7.416));
      float seam=plantStripe(pitch,34.22);
      float fibre=cField(p*vec2(19.41,389.3));
      float surfaceFog=.52*fibre+.25*seam+.23*cField(p*vec2(7.14,127.3));
      if(passVisible(3.)) {
        s.albedo*=1.+.196*surfaceFog;
        h+=.00038*surfaceFog;
      }
      markPass(3.,vec3(.43+.55*surfaceFog));
      vec2 field=vec2(p.x,pitch);
      vec2 large=birchPores(field,vec2(.095,.0381),t.scale,7051u);
      vec2 small=birchPores(field+vec2(3.71,12.6),vec2(.037,.0189),t.scale,62u);
      float cut=sat(.98*large.x+.84*small.x)*(1.-twig*.72);
      if(passVisible(4.)) {
        s.albedo=mix(s.albedo,vec3(.027,.017,.011),cut);
        s.ao*=1.-.33*cut;
        h-=cut*.00092;
      }
      markPass(4.,vec3(cut));
      float fringe=sat(large.y+small.y)*sat(1.-cut);
      if(passVisible(5.)) {
        s.albedo=mix(s.albedo,vec3(.839,.769,.64),fringe*.39);
        h+=fringe*.00074;
      }
      markPass(5.,vec3(.98,.82,.61)*fringe);
      vec3 tears=birchTears(t,P);
      float tear=tears.x*sat(.27+t.age*.86);
      if(passVisible(6.)) {
        vec3 coal=mix(vec3(.074,.054,.033),vec3(.012,.009,.006),tears.y);
        s.albedo=mix(s.albedo,coal,tear);
        h+=tear*(.0026-.0039*tears.y+.0013*tears.z);
        s.rough+=.127*tear;
      }
      markPass(6.,tears);
      vec2 scar=trappedScars(t,P);
      float pit=sat(scar.x+.66*scar.y);
      if(passVisible(7.)) {
        s.albedo=mix(s.albedo,vec3(.014,.012,.011),pit);
        h+=.0024*(scar.y-scar.x);
        s.ao*=1.-.26*pit;
      }
      markPass(7.,vec3(scar,.29*scar.y));
      float rings=plantStripe(pitch,55.6);
      if(passVisible(8.)) {
        vec3 edge=mix(vec3(.015,.011,.007),vec3(.051,.035,.019),t.phase);
        s.albedo=mix(s.albedo,edge*(1.+.332*rings),collar);
        h+=.0013*rings*collar;
        s.ao*=1.-.31*collar;
      }
      markPass(8.,vec3(.9,.47,.14)*collar);
      float freeTip=smoothstep(.11,.87,vUv.x);
      float back=gl_FrontFacing?0.:1.;
      if(passVisible(9.)) {
        vec3 buff=mix(vec3(.78,.712,.586),vec3(.367,.196,.108),back);
        s.albedo=mix(s.albedo,buff*(1.+surfaceFog*.193),paper);
        s.transColor=mix(s.transColor,vec3(1.,.64,.31),paper);
        s.trans+=paper*(.13+.31*freeTip);
        s.ao*=1.-.37*paper*(1.-freeTip);
      }
      markPass(9.,paper*vec3(freeTip,.721,.14+.51*back));
      float cutFibre=plantStripe(p.x+.0012*surfaceFog,180.);
      if(passVisible(10.)) {
        vec3 red=mix(vec3(.159,.064,.023),vec3(.298,.127,.064),t.phase);
        s.albedo=mix(s.albedo,red*(.829+.33*cutFibre),wound);
        h+=.00092*cutFibre*wound;
      }
      markPass(10.,vec3(.81,.33,.19)*wound);
      vec3 life=lichenBelt(t,P,s.Ng);
      vec3 greyGreen=mix(vec3(.122,.128,.073),vec3(.314,.379,.242),life.y);
      if(passVisible(11.)) {
        s.albedo=mix(s.albedo,greyGreen,life.x*.936);
        h+=life.x*(.0011+.0021*life.y);
      }
      markPass(11.,life*life.x);
      if(passVisible(12.)) {
        s.albedo=mix(s.albedo,greyGreen*(.942+.48*life.z),rosette);
        s.ao*=1.-.27*rosette;
        h+=.00041*rosette*life.z;
      }
      markPass(12.,vec3(.21,.72,.38)*rosette);
      vec3 bracts=spores(t,vUv);
      if(passVisible(13.)) {
        s.albedo=mix(s.albedo,bracts,fruit);
        s.albedo=mix(s.albedo,vec3(.147,.037,.012)*(1.+.29*fibre),bud);
        s.coat+=bud*.39;
      }
      markPass(13.,bracts*fruit*3.61+bud*vec3(.94,.44,.19));
      float tide=root*smoothstep(.34,.83,noise2(p*vec2(28.637,4.87)));
      if(passVisible(14.)) {
        s.albedo*=1.-tide*vec3(.571,.59,.56);
        s.rough-=tide*.26;
        s.coat+=.22*tide;
      }
      markPass(14.,vec3(.09,.29,.68)*tide);
      float powder=cRamp(.781,.137,s.Ng.y+.146*cField3(P*175.));
      if(passVisible(15.)) {
        s.albedo=mix(s.albedo,vec3(.836,.846,.912),powder);
        s.wrap+=.09*powder;
      }
      markPass(15.,vec3(powder));
      float crystal=smoothstep(.632,.926,noise3(P*102.7)+.1*surfaceFog);
      float rime=crystal*sat(.29-.65*s.Ng.x+.44*s.Ng.z)*(.61+.39*twig);
      if(passVisible(16.)) {
        s.albedo=mix(s.albedo,vec3(.699,.78,.827),rime);
        h+=.0013*rime;
      }
      markPass(16.,rime*vec3(.63,.89,1.));
      vec3 barkNormal=cBump(s.Ng,P,h,.59);
      if(passVisible(17.)) s.N=barkNormal;
      markPass(17.,vec3(.47)+(barkNormal-s.Ng)*1.23);
      float patina=sat(.18+.67*twig+.41*paper+.66*bud-.31*root);
      float shine=plantLongLobe(t.fibre,barkNormal,V,uMoon,.39,.222);
      float wax=patina*waxSheen(barkNormal,V,.89);
      if(passVisible(18.)) {
        s.F0+=.011*patina;
        s.coat+=.173*patina;
        s.coatRough=.228+.17*tear;
        s.emissive+=uMoonColor*shine*wax*.064*moonShadow(P,s.Ng);
      }
      markPass(18.,vec3(wax*shine*2.4,.417*patina,.683*wax));
      float barkMask=sat(1.-twig-wound-collar-bud-fruit-rosette);
      float betulin=sat(.771+.19*s.Ng.y-.193*tide)*barkMask;
      if(passVisible(19.)) {
        vec3 returnLight=vec3(.099,.111,.113);
        s.emissive+=returnLight*s.albedo*betulin;
        s.wrap+=.19*betulin;
      }
      markPass(19.,vec3(.971,.917,.853)*betulin);
      float shield=noise3(P*vec3(4.16,5.841,4.16)+.864*t.phase);
      float quiet=smoothstep(.33,.819,shield-.13*root)*barkMask;
      if(passVisible(20.)) {
        vec3 quietWhite=t.wood*(.997+.093*surfaceFog);
        s.albedo=mix(s.albedo,quietWhite,quiet*.413*(1.-pit));
      }
      markPass(20.,vec3(quiet));
      vec3 barkEyes=corkBelt(t);
      float eyes=barkEyes.x*sat(.74+.44*root)*barkMask;
      if(passVisible(21.)) {
        vec3 black=mix(vec3(.013,.007,.004),vec3(.041,.024,.018),t.phase);
        s.albedo=mix(s.albedo,black,eyes);
        s.rough+=.133*eyes;
      }
      markPass(21.,vec3(eyes));
      float woundLip=barkEyes.y*barkMask;
      if(passVisible(22.)) {
        s.albedo=mix(s.albedo,vec3(.845,.817,.697),woundLip);
        s.N=cBump(s.Ng,P,h+.00167*woundLip-.00189*eyes,.57);
      }
      markPass(22.,vec3(.92,.76,.536)*woundLip);
      float drainage=barkEyes.z*sat(.67+tide)*barkMask;
      if(passVisible(23.)) {
        s.albedo*=1.-drainage*vec3(.217,.321,.366);
        s.coat+=drainage*.127;
      }
      markPass(23.,vec3(.917,.613,.311)*drainage);
      float crack=paperCrack(t)*barkMask;
      if(passVisible(24.)) {
        s.albedo*=1.-.386*crack;
        s.ao*=1.-.146*crack;
      }
      markPass(24.,vec3(crack));
      float freshFace=plantLongLobe(t.fibre,s.N,V,uMoon,.489,.12)*freeTip*paper;
      if(passVisible(25.)) {
        s.emissive+=vec3(.172,.157,.146)*freshFace;
        s.coat+=paper*freeTip*.243;
      }
      markPass(25.,vec3(freshFace+freeTip*paper*.39));
      float fruiting=brightApothecia(t)*sat(life.x+.671*rosette);
      if(passVisible(26.)) {
        s.albedo=mix(s.albedo,vec3(.568,.328,.056),fruiting);
        s.rough+=.091*fruiting;
      }
      markPass(26.,vec3(1.,.64,.09)*fruiting);
      float purple=twig*sat(.641-t.age)*smoothstep(.17,.861,t.phase);
      if(passVisible(27.)) {
        s.albedo=mix(s.albedo,vec3(.121,.026,.045),purple);
        s.coat+=.271*purple;
      }
      markPass(27.,vec3(1.,.39,.57)*purple);
      float raylet=(1.-smoothstep(.001,.0061,t.width))*sat(twig+bud);
      float scattering=raylet*(.31+.69*pow(sat(dot(-V,uMoon)),3.73));
      if(passVisible(28.)) {
        s.emissive+=vec3(.12,.151,.176)*scattering;
        s.trans+=.096*raylet;
      }
      markPass(28.,vec3(.53,.81,1.)*scattering);
      float fray=cField(p*vec2(271.3,86.29)+.48*surfaceFog);
      float plateMargin=sat(fringe+.77*cut)*barkMask;
      float knots=plateMargin*smoothstep(.11,.62,fray+.34*cutFibre);
      if(passVisible(29.)) {
        s.albedo=mix(s.albedo,vec3(.691,.516,.382),knots*.63);
        s.rough+=.061*knots;
        h+=.000714*knots;
      }
      markPass(29.,vec3(.971,.63,.26)*knots+.114*plateMargin);
      vec3 fibres=cellulose(t,p)*(1.-.72*twig);
      if(passVisible(30.)) {
        s.albedo*=1.+.187*fibres.x-.172*fibres.y+.119*(fibres.z-.5);
        h+=.00041*fibres.x-.00036*fibres.y+.000092*fibres.z;
        s.rough+=.042*(fibres.z-.21);
        s.N=cBump(s.Ng,P,h+.00167*woundLip-.00189*eyes,.593);
      }
      markPass(30.,fibres);
      vec2 peel=scarScales(t)*sat(tear+eyes+pit);
      if(passVisible(31.)) {
        s.albedo+=vec3(.194,.177,.139)*(.58*peel.x+.32*peel.y);
        s.rough=mix(s.rough,.348,peel.y);
        s.coat+=.134*peel.x;
      }
      markPass(31.,vec3(peel,peel.x));
      float wetHinge=paper*(1.-freeTip)*(.42+.58*back)*(.72+.28*fray);
      if(passVisible(32.)) {
        s.albedo=mix(s.albedo,vec3(.297,.134,.037),wetHinge*.66);
        s.coat+=.372*wetHinge;
      }
      markPass(32.,vec3(.917,.631,.218)*wetHinge);
      float hinge=paper*cBand(vUv.x-.798,.031,.063+fwidth(vUv.x));
      if(passVisible(33.)) {
        s.ao*=1.-.47*hinge;
        s.albedo*=1.-.294*hinge;
      }
      markPass(33.,vec3(hinge));
      float channels=forkChannel(t)*sat(collar+.21*wound);
      if(passVisible(34.)) {
        s.albedo+=vec3(.119,.077,.048)*channels;
        h+=.00122*channels;
        s.ao*=1.-.074*channels;
      }
      markPass(34.,vec3(.917,.516,.266)*channels);
      float inSplit=sat(root+.22*tide)*tears.y;
      float crystalBed=smoothstep(.39,.83,noise3(P*87.)+.173*fibres.x)*inSplit;
      if(passVisible(35.)) {
        s.albedo=mix(s.albedo,vec3(.679,.786,.821),crystalBed*.693);
        s.wrap+=.073*crystalBed;
        h+=.00164*crystalBed;
      }
      markPass(35.,vec3(.581,.786,.981)*crystalBed);
      float serrations=splinteredCup(t)*sat(life.x+.71*rosette);
      if(passVisible(36.)) {
        s.albedo=mix(s.albedo,vec3(.714,.513,.164),serrations*.72);
        h+=.000204*serrations;
      }
      markPass(36.,vec3(1.,.691,.253)*serrations);
      vec3 leaked=practical(P,-s.Ng)*vec3(.687,.414,.147)*raylet;
      if(passVisible(37.)) {
        s.emissive+=leaked*.237;
        s.transColor=mix(s.transColor,vec3(.821,.567,.316),raylet*.315);
      }
      markPass(37.,leaked*4.7+vec3(.683,.346,.19)*raylet*.117);
      vec2 gust=cSpin(.369)*p;
      float plume=cField(gust*vec2(92.,437.))+.36*cField(gust*vec2(663.,167.));
      float vane=sat(.331-.64*s.Ng.x+.43*s.Ng.z+.34*s.Ng.y);
      float whisker=smoothstep(.124,.67,plume)*sat(twig+.53*bud)*vane;
      if(passVisible(38.)) {
        s.albedo=mix(s.albedo,vec3(.719,.816,.891),whisker*.712);
        h+=.00081*whisker;
        s.wrap+=.114*whisker;
        s.N=cBump(s.Ng,P,h+.00167*woundLip-.00189*eyes,.61);
      }
      markPass(38.,vec3(.571,.77,.984)*whisker);
    }
  `;
  L.birch=()=>L.plantMaterial('birch','Birch epidermis and catkins',anatomy,
    'shadePaper(s,P,V);','vec3(.546,.532,.493)');
})(Land);
