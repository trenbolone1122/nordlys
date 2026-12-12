// SHORE SEDGE AND SHRUB CUTICLES
//  1 Straw base and pigment                   2 Basal drink line
//  3 Raised midrib, sheaths and folds          4 Parallel vascular strands
//  5 Pitted glumes on the seed head            6 Torn silk behind shattered tips
//  7 Dark collars and nodes                    8 Powder line at the rolled lip
//  9 Winter spores                           10 Sharpened keel and torn grooves
// 11 Snow bounce through the thin membrane   12 Directional cuticle flash
// 13 Frozen marginal water                   14 Combed frost along the tip
// 15 Interior occlusion                      16 Soft awn light
// 17 Tangential transmission                 18 Pinprick caustics
// SHRUB
//  1 Willow and dwarf birch pigment           2 First-year cuticle
//  3 Split outer cork                         4 Raised lenticels
//  5 Russet winter buds                       6 Dry catkin bracts
//  7 Sapsucker scars                          8 Split twig and loose needle
//  9 Hoar adhesion                           10 Snow interception
// 11 Glaucous salt                           12 Cell-wall direction
// 13 Scale lip sheen                         14 Bark roughness
// 15 Amber diffusion                         16 Wet contact on litter
((L)=>{
  const straw=/* glsl */`
    struct Blade {
      vec2 leaf;
      vec3 tangent;
      float pixel;
      float phase;
      float u;
      float tip;
      float lip;
      float fold;
      float ridge;
      float blade;
      float stalk;
      float awn;
      float glume;
      float joint;
      float breakage;
      float silk;
    };
    Blade sedge(vec3 P,vec3 Ng) {
      Blade a;
      a.tangent=axialFibre(P,vUv,Ng);
      a.pixel=cMetres(P);
      a.phase=vPlant.w;
      a.tip=sat(vPlant.y);
      a.u=vUv.x*2.-1.;
      float part=floor(vPlant.z+.5);
      a.blade=float(part==0.||part==4.);
      a.stalk=float(part==1.);
      a.awn=float(part==2.);
      a.glume=float(part==3.);
      a.silk=float(part==5.);
      a.joint=float(part==6.);
      float pen=.037+fwidth(a.u);
      a.lip=cRamp(.861,pen,abs(a.u))*a.blade;
      a.fold=cBand(a.u,.246,pen)*a.blade;
      a.ridge=cBand(a.u,.124,pen)*a.blade;
      a.breakage=float(part==4.)*cRamp(.893,.057+fwidth(a.tip),a.tip);
      float radius=max(vPlant.x,.00037);
      a.leaf=vec2(a.u*mix(PI,1.,a.blade)*radius,vUv.y);
      return a;
    }
    vec3 strawPigment(Blade a,vec3 P) {
      float senescence=sat(a.phase*.826+.126+.273*cField3(P*23.41));
      vec3 stem=mix(vec3(.194,.069,.017),vec3(.421,.231,.038),senescence);
      vec3 tip=mix(vec3(.568,.301,.061),vec3(.889,.695,.348),senescence);
      vec3 colour=mix(stem,tip,smoothstep(.09,.847,a.tip));
      float patina=cField(a.leaf*vec2(83.,17.1)+13.*a.phase);
      return colour*(.96+.21*patina);
    }
    vec3 veins(Blade a) {
      // Distinct closed bundles follow the bent axis, not world height.
      // Width in metres ensures that tightly curled, foreshortened leaves
      // do not acquire moiré along their edges.
      float f=a.leaf.x+.000169*cField(a.leaf*vec2(367.,42.)+a.phase);
      float thread=plantStripe(f,917.3);
      float pulp=.67*plantStripe(f-.000084*thread,1713.)+
        .33*plantStripe(f+.000027*thread,2769.);
      vec2 q=a.leaf*vec2(1264.,34.7);
      float fibre=cField(q+vec2(a.phase*16.,.27*thread));
      float tube=smoothstep(.013,.746,.731*thread+.412*pulp);
      float groove=smoothstep(.03,.78,-.814*thread-.48*fibre);
      return vec3(tube,groove,.5+.5*fibre);
    }
    vec2 glumes(Blade a) {
      // Overlapping scales carry a raised distal ridge and a dark pore.
      vec2 q=a.leaf*vec2(936.,426.)+vec2(a.phase*3.37,0.);
      q.x+=.5*mod(floor(q.y),2.);
      vec2 p=fract(q)-.5;
      vec3 cell=landHash(floor(q),4651u);
      float gap=a.pixel*487.;
      float curve=p.y+.73*p.x*p.x-.14*cell.x+.033;
      float edge=cBand(curve,.077,.046+gap);
      float seed=cBand(length((p+vec2(0.,.144))*vec2(1.17,1.)),.161,.047+gap);
      return vec2(edge,seed)*cBW(gap*.93);
    }
    float leafSpots(Blade a) {
      vec2 sheet=a.leaf*vec2(278.,87.);
      vec3 speck=landHash(floor(sheet+vec2(19.*a.phase,0.)),866u);
      vec2 local=fract(sheet+vec2(19.*a.phase,0.))-.5+.461*(speck.xy-.5);
      float d=length(local);
      float halo=cBand(d-.147,.098,.087+a.pixel*211.);
      float centre=cBand(d,.131,.074+a.pixel*211.);
      float spread=smoothstep(.738,.968,speck.z);
      return sat(.47*halo+.76*centre)*spread*cBW(a.pixel/.0049);
    }
    float dewEdge(Blade a,vec3 P) {
      // Surviving clear water is strung into beads by surface tension. Use
      // the projected pixel covariance to integrate each small wet lens.
      vec2 q=a.leaf*vec2(517.,337.)+vec2(2.31,19.147)*a.phase;
      vec3 b=landHash(floor(q),772u);
      vec2 p=fract(q)-.5-.463*(b.xy-.5);
      float wet=cFacetFilter(p,dFdx(q),dFdy(q),.083+.073*b.z);
      float amount=sat(a.lip+.49*a.fold+.07*a.stalk);
      float frost=.41+.59*noise3(P*134.86);
      return wet*amount*frost*cBW(a.pixel/.0061);
    }
    void shadeStraw(inout Surface s,vec3 P,vec3 V) {
      Blade a=sedge(P,s.Ng);
      float h=0.;
      vec3 dry=strawPigment(a,P);
      s.albedo=vec3(.197);
      if(passVisible(1.)) {
        s.albedo=dry;
        s.rough=.672;
        s.F0=vec3(.026,.027,.029);
      }
      markPass(1.,dry);
      float drink=1.-smoothstep(.039,.251+a.phase*.179,a.tip);
      drink*=.71+.29*noise3(P*58.);
      if(passVisible(2.)) {
        s.albedo*=1.-vec3(.57,.64,.57)*drink;
        s.rough-=.146*drink;
        s.coat+=.16*drink;
      }
      markPass(2.,vec3(.319,.597,.911)*drink);
      if(passVisible(3.)) {
        s.albedo+=vec3(.183,.137,.031)*a.ridge;
        s.albedo*=1.-.186*(a.fold-a.ridge);
        h+=.000071*a.ridge-.000034*(a.fold-a.ridge);
      }
      markPass(3.,vec3(a.ridge,a.fold,a.lip));
      vec3 v=veins(a);
      if(passVisible(4.)) {
        s.albedo*=1.+.19*v.x-.31*v.y+.17*(v.z-.5);
        h+=.000037*v.x-.000049*v.y;
      }
      markPass(4.,v);
      vec2 seed=glumes(a);
      vec3 coat=mix(vec3(.232,.083,.023),vec3(.793,.487,.161),a.phase);
      if(passVisible(5.)) {
        s.albedo=mix(s.albedo,coat*(.81+.31*seed.x-.37*seed.y),a.glume);
        s.trans+=.149*a.glume;
        h+=a.glume*(.000074*seed.x-.000036*seed.y);
      }
      markPass(5.,a.glume*vec3(.867+.13*seed.x,.37+seed.y,.136));
      float fibre=sat(a.breakage+.81*a.silk);
      if(passVisible(6.)) {
        s.albedo=mix(s.albedo,vec3(.843,.714,.47)*(.812+.194*v.z),fibre*.81);
        s.wrap+=.151*fibre;
        s.rough+=.094*fibre;
      }
      markPass(6.,vec3(.927,.694,.417)*fibre);
      float ring=a.joint+a.stalk*.714*cBand(a.tip-.54,.014,.004+fwidth(a.tip));
      if(passVisible(7.)) {
        s.albedo*=1.-vec3(.32,.49,.64)*sat(ring);
        s.coat+=.159*ring;
      }
      markPass(7.,ring*vec3(.938,.431,.114));
      float upward=sat(.29+.66*s.Ng.y-.274*s.Ng.x);
      float raised=a.lip*(.39+.61*a.tip);
      float saw=plantStripe(a.leaf.y+.000117*v.x,397.);
      float cap=raised*(.51+.49*upward)*smoothstep(-.31,.423,saw+.417*v.z);
      if(passVisible(8.)) {
        s.albedo=mix(s.albedo,vec3(.746,.83,.86),cap*.74);
        s.wrap+=.183*cap;
        h+=.000111*cap;
      }
      markPass(8.,vec3(.67,.83,1.)*cap);
      float spore=leafSpots(a);
      if(passVisible(9.)) {
        s.albedo*=1.-vec3(.56,.719,.799)*spore;
        s.rough+=.17*spore;
      }
      markPass(9.,spore*vec3(.941,.439,.281));
      float torn=cField(a.leaf*vec2(1914.,92.)+a.phase)*fibre;
      h+=.000062*torn;
      vec3 relief=cBump(s.Ng,P,h,.514);
      if(passVisible(10.)) s.N=relief;
      markPass(10.,vec3(.417)+3.41*(relief-s.Ng));
      float wall=(.16+.27*a.blade+.183*fibre)*(1.-.47*a.fold);
      float shadow=sat(.49+.47*a.tip-.27*drink);
      vec3 blueReturn=vec3(.064,.118,.157)*vec3(.893,.637,.371)*wall*shadow;
      if(passVisible(11.)) {
        s.emissive+=blueReturn;
        s.trans+=wall*.77;
        s.transColor=mix(vec3(.471,.312,.061),vec3(.959,.693,.253),a.tip);
        s.wrap+=.116;
      }
      markPass(11.,blueReturn*23.);
      float visible=moonShadow(P,s.Ng);
      float flash=plantLongLobe(a.tangent,s.N,V,uMoon,.116,.427);
      float thickness=sat(.61+.266*a.tip+.09*a.stalk-.39*drink);
      float longitudinal=flash*thickness*visible;
      if(passVisible(12.)) {
        s.emissive+=uMoonColor*longitudinal*.037;
        s.rough-=.074*(.5+.5*v.x);
      }
      markPass(12.,vec3(.986,.734,.343)*longitudinal);
      float edgeWater=dewEdge(a,P);
      if(passVisible(13.)) {
        s.coat+=.591*edgeWater;
        s.coatRough=.106;
        s.rough=mix(s.rough,.149,edgeWater);
        s.albedo*=1.-.437*edgeWater;
      }
      markPass(13.,vec3(.52,.76,1.)*edgeWater*4.1);
      vec2 chart=cSpin(.063)*a.leaf;
      float frost=cField(chart*vec2(781.,114.)+.113*v.z);
      float plume=smoothstep(-.081,.641,frost+.34*v.x);
      float shore=smoothstep(.51,1.,a.tip)*sat(.23+a.lip+.47*a.awn+.41*a.glume);
      float ice=shore*(.231+.661*plume)*(.56+.44*upward);
      if(passVisible(14.)) {
        s.albedo=mix(s.albedo,vec3(.754,.839,.891),ice);
        s.wrap+=.174*ice;
        s.F0=mix(s.F0,vec3(.029),ice);
      }
      markPass(14.,vec3(.614,.767,.996)*ice);
      float trapped=sat(.61*drink+.217*a.fold+.107*a.glume);
      if(passVisible(15.)) {
        s.ao*=1.-.643*trapped;
        s.albedo*=1.-.179*trapped;
      }
      markPass(15.,vec3(1.,.592,.269)*trapped);
      float silk=sat(a.awn+.38*a.silk+.213*a.glume);
      float edge=1.-abs(dot(s.N,V));
      float glow=silk*(.21+.79*edge)*(.47+.53*visible);
      if(passVisible(16.)) {
        s.emissive+=vec3(.267,.172,.057)*glow;
        s.trans+=.119*silk;
      }
      markPass(16.,glow*vec3(1.,.81,.24));
      vec3 warm=practical(P,-s.Ng);
      float diffuse=pow(sat(dot(-V,uMoon)),3.6)*visible;
      vec3 transfer=(warm*.78+diffuse*uMoonColor)*s.transColor*wall;
      if(passVisible(17.)) s.emissive+=transfer*.267;
      markPass(17.,transfer*4.1);
      float trough=sat(.39*ice+.47*cap+edgeWater);
      float lobe=plantLongLobe(a.tangent,s.N,V,uMoon,.084,.14);
      float caustic=trough*(.074*longitudinal+.09*lobe*visible);
      if(passVisible(18.)) s.emissive+=uMoonColor*caustic;
      markPass(18.,vec3(.971,.832,.491)*caustic*13.);
    }
  `;
  const brush=/* glsl */`
    vec2 nodePore(vec2 chart,float pixel,float phase) {
      vec2 q=chart*vec2(164.,229.);
      q.y+=.167*cField(q*.237+phase);
      q.x+=.47*mod(floor(q.y),2.);
      vec3 rng=landHash(floor(q),5001u);
      vec2 p=fract(q)-.5-.386*(rng.xy-.5);
      p.y+=p.x*(rng.x-.5)*.221;
      p.y*=1.64;
      float d=length(p);
      float size=.128+.12*rng.z;
      float pen=.036+pixel*227.;
      float mouth=cBand(d,size*.69,pen);
      float rim=cBand(d-size,.057,pen);
      float germ=smoothstep(.21,.68,rng.y);
      return germ*vec2(mouth,rim)*cBW(pixel/.00457);
    }
    vec3 budSheath(vec2 uv,float phase,float px) {
      float crease=plantStripe(uv.x+.21*uv.y*23.,5.);
      float seam=plantStripe(uv.y,368.);
      float dark=smoothstep(.11,.89,-crease+.37*seam);
      vec3 colour=mix(vec3(.186,.027,.012),vec3(.57,.217,.031),phase);
      float fleck=cField(uv*vec2(7.,672.)+phase*1.83);
      return colour*(.92+.14*fleck-.437*dark)+vec3(.197,.123,.039)*
        cBW(px/.0028)*smoothstep(.391,.914,crease-.39*seam);
    }
    vec2 bract(vec2 chart,float pixel,float phase) {
      vec2 q=chart*vec2(346.,512.);
      q.y+=phase*2.27;
      q.x+=.5*mod(floor(q.y),2.);
      vec2 a=fract(q)-.5;
      float side=abs(a.x);
      float tooth=a.y+.27-1.19*side;
      float shade=smoothstep(.07,.317,tooth);
      float margin=cBand(tooth,.064,.053+pixel*348.);
      return vec2(shade,margin)*cBW(pixel/.00366);
    }
    float bitScar(vec2 stem,float pixel) {
      vec2 q=stem*vec2(67.,21.3);
      vec3 row=landHash(floor(q),81412u);
      vec2 f=fract(q)-.5;
      f.x-=(row.x-.5)*.387;
      float radius=.111+.057*row.z;
      vec2 p=f*vec2(1.,1.61);
      p.x+=.039*sin(f.y*17.);
      float d=length(p);
      float hole=cBand(d,radius,.058+pixel*65.);
      float edge=cBand(d-radius,.057,.047+pixel*67.);
      float activeBite=smoothstep(.759,.979,row.y)*cBW(pixel/.0077);
      return activeBite*sat(.723*hole+.41*edge);
    }
    void shadeBrush(inout Surface s,vec3 P,vec3 V) {
      float radius=vPlant.x;
      float age=vPlant.y;
      float part=floor(vPlant.z+.5);
      float phase=vPlant.w;
      float dwarf=smoothstep(.41,.73,age);
      float wood=float(part<1.5);
      float bud=float(part==2.);
      float fruit=float(part==3.);
      float scale=float(part==4.);
      float twig=float(part==5.);
      float needle=float(part==6.);
      float fracture=float(part==7.);
      float litter=sat(twig+needle);
      vec2 chart=plantCoord(vUv,radius)+vec2(phase*2.161,.347*phase);
      float px=cMetres(P);
      vec3 axis=axialFibre(P,vUv,s.Ng);
      float h=0.;
      float grain=cField(chart*vec2(93.,37.9));
      float fibre=cField(chart*vec2(831.,76.1)+grain*.381);
      float youth=1.-smoothstep(.00143,.0097,radius);
      vec3 pith=mix(vec3(.166,.103,.054),vec3(.436,.246,.103),phase);
      vec3 violet=mix(vec3(.166,.049,.052),vec3(.394,.117,.051),phase);
      vec3 raw=mix(pith,violet,dwarf)*(.93+.23*grain);
      s.albedo=vec3(.097);
      if(passVisible(1.)) {
        s.albedo=raw;
        s.rough=.683;
        s.F0=vec3(.028);
      }
      markPass(1.,raw*2.);
      float young=youth*wood;
      if(passVisible(2.)) {
        vec3 inner=mix(vec3(.281,.153,.041),vec3(.296,.054,.019),dwarf);
        s.albedo=mix(s.albedo,inner*(1.+.31*fibre),young*.682);
        s.coat+=.217*young;
        s.rough-=.117*young;
      }
      markPass(2.,young*vec3(.712,.329,.13));
      float seam=plantStripe(chart.x+.00027*grain,138.3);
      float split=smoothstep(.314,.871,-.683*seam+.474*fibre)*wood*(1.-.47*youth);
      if(passVisible(3.)) {
        s.albedo*=1.-.493*split;
        s.ao*=1.-.294*split;
        h-=.000217*split;
      }
      markPass(3.,vec3(split));
      vec2 pore=nodePore(chart,px,phase)*sat(wood+twig);
      if(passVisible(4.)) {
        s.albedo*=1.-.57*pore.x;
        s.albedo+=vec3(.371,.293,.159)*pore.y;
        h+=.000176*pore.y-.000117*pore.x;
      }
      markPass(4.,vec3(pore,.27*pore.y));
      vec3 rose=budSheath(vUv,phase,px);
      if(passVisible(5.)) {
        s.albedo=mix(s.albedo,rose,bud);
        s.coat+=.267*bud;
      }
      markPass(5.,bud*(rose+vec3(.531,.131,.049)));
      vec2 tooth=bract(chart,px,phase);
      float seed=fruit+scale;
      if(passVisible(6.)) {
        vec3 husk=mix(vec3(.188,.056,.016),vec3(.514,.349,.134),phase);
        s.albedo=mix(s.albedo,husk*(.87-.34*tooth.x+.374*tooth.y),seed);
        s.ao*=1.-.218*fruit;
        h+=.000317*tooth.y*fruit;
      }
      markPass(6.,vec3(seed,seed*(.31+.56*tooth.y),scale));
      float wound=bitScar(chart,px)*wood;
      if(passVisible(7.)) {
        s.albedo=mix(s.albedo,vec3(.043,.015,.006),wound);
        s.ao*=1.-.35*wound;
        h-=.00028*wound;
      }
      markPass(7.,vec3(1.,.37,.14)*wound);
      if(passVisible(8.)) {
        vec3 fallen=mix(vec3(.103,.081,.019),vec3(.093,.043,.012),phase);
        s.albedo=mix(s.albedo,mix(vec3(.086,.036,.009),fallen,needle),litter);
        s.albedo*=1.-.17*litter*fibre;
        vec3 dryPith=mix(vec3(.291,.119,.037),vec3(.69,.457,.172),.53+.41*fibre);
        s.albedo=mix(s.albedo,dryPith*(1.+.27*grain),fracture);
        h+=.000357*fracture*fibre;
        s.wrap+=.223*fracture;
      }
      markPass(8.,vec3(twig,needle,.211*litter)+fracture*vec3(.971,.711,.357));
      float wind=sat(.309+.41*s.Ng.y+.396*s.Ng.z-.527*s.Ng.x);
      float blossom=cField(chart*vec2(313.,147.)+phase);
      float catchment=sat(.27+.53*youth+.37*bud+.56*wound);
      float hoar=wind*catchment*smoothstep(-.147,.721,blossom+.31*fibre);
      if(passVisible(9.)) {
        s.albedo=mix(s.albedo,vec3(.712,.811,.871),hoar*.817);
        s.wrap+=.19*hoar;
        h+=.000476*hoar;
      }
      markPass(9.,vec3(.64,.862,.967)*hoar);
      float cap=smoothstep(.623,.953,s.Ng.y+.274*cField3(P*117.));
      cap*=.71+.29*smoothstep(-.56,.71,grain);
      if(passVisible(10.)) {
        s.albedo=mix(s.albedo,vec3(.841,.897,.919),cap);
        s.wrap+=.31*cap;
        h+=.000731*cap;
      }
      markPass(10.,vec3(.777,.86,1.)*cap);
      float salt=smoothstep(.147,.731,grain*.714+fibre*.533)*sat(.36+wood-.37*bud);
      if(passVisible(11.)) {
        s.albedo=mix(s.albedo,vec3(.304,.351,.362),.36*salt);
        s.rough+=.101*salt;
      }
      markPass(11.,vec3(.811,.864,.936)*salt);
      float candela=moonShadow(P,s.Ng);
      float wax=plantLongLobe(axis,s.Ng,V,uMoon,.231,.441)*candela;
      if(passVisible(12.)) {
        s.emissive+=uMoonColor*wax*(.017+.023*young);
        h+=.000063*fibre;
      }
      markPass(12.,vec3(.92,.671,.32)*wax);
      float edge=sat(.414*bud+.78*scale+.63*fruit*tooth.y);
      float glint=plantLongLobe(axis,s.Ng,V,uMoon,.091,.267)*candela;
      if(passVisible(13.)) {
        s.coat+=.39*edge;
        s.rough-=.147*edge;
        s.emissive+=uMoonColor*.074*edge*glint;
      }
      markPass(13.,edge*vec3(.921,.474,.117)*(1.+glint));
      vec3 ridge=cBump(s.Ng,P,h,.61);
      if(passVisible(14.)) s.N=ridge;
      markPass(14.,vec3(.374)+2.39*(ridge-s.Ng));
      vec3 heat=practical(P,-s.Ng);
      float thin=sat(.283*young+.541*bud+.43*scale+.372*needle);
      float under=sat(.713-abs(dot(V,s.N))*.44);
      vec3 luminous=(uMoonColor*vec3(.18,.126,.073)*under+heat*.361)*thin;
      if(passVisible(15.)) {
        s.emissive+=luminous;
        s.transColor=vec3(.776,.361,.19);
        s.trans+=.17*thin;
      }
      markPass(15.,luminous*7.61);
      float wet=litter*sat(.53-.436*s.Ng.y+.271*grain);
      if(passVisible(16.)) {
        s.coat+=wet*.441;
        s.albedo*=1.-.51*wet;
        s.rough=mix(s.rough,.186,wet);
      }
      markPass(16.,wet*vec3(.39,.76,.99));
    }
  `;
  L.grass=()=>L.plantMaterial('grass','Dry sedge and ice-fringed spikelets',straw,
    'shadeStraw(s,P,V);','vec3(.41,.25,.069)');
  L.willow=()=>L.plantMaterial('willow','River willow and dwarf birch',brush,
    'shadeBrush(s,P,V);','vec3(.174,.082,.036)');
})(Land);
