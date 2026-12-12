// BANDED GNEISS / in the stream, the talus field and the high cliffs.
//  1 Exposed host rock        2 Alternating tonal bands
//  3 Crosscut quartz          4 Two oblique fracture sets / open joints
//  5 Abraded vs broken faces  6 Convex sparkle and dark clefts
//  7 Drainage stains          8 Shoreline wet band
//  9 Frost in cracks         10 Snow retention by slope / lee
// 11 Couloirs and fans       12 Cornice shadows
// 13 Exfoliated scales       14 Mica and feldspar
// 15 Talus                   16 Self-occlusion from the adjacent ribs
// 17 Atmospheric separation  18 Pitted lichen on stream boulders
// 19 Buried root and wind-packed skirt     20 Slab spalls on exposed ribs
// 21 Blue ice in streaming notches         22 Reflected light up the cirque
// 23 Frosted edge of a broken crown        24 Wind clipping the exposed flank
// 25 Metamorphic ribboning below the hanging walls
// 26 Wind-polished ledges across the dipping beds
// 27 Mineral infill at the ends of truncated, conjugate joints
// 28 Runbacks of thaw on the lifted shoulders of the river stones
// 29 Cold indirect light from a load of snow above the splash zone
// 30 Intergrown quartz, feldspar and dark elongated crystals
// 31 Twin planes in plagioclase and mica books on the cleaved face
// 32 Erosion of the grain boundary, pits and cold water in open cells
((L) => {
  const materials=new Map();
  const geology=/* glsl */`
    struct Fault {
      float slot;
      float core;
      float swell;
      float ledge;
    };
    float mineralVein(float a,float centre,float spread) {
      float AA=max(.001,fwidth(a));
      return cBand(a-centre,spread,AA);
    }
    // The cliff has two families of slipping blocks. Construct them in
    // their real strike and dip directions. In a shared triplanar frame a
    // supposed second family can project on almost one world coordinate,
    // cutting an uninterrupted straight slot down multiple cliff faces.
    // xy: signed dislocation in joint spacings. zw: opening fraction, from
    // filling by an older bed to full separation below a hanging shoulder.
    float stratumNoise(vec3 p,float size) {
      return (2.*noise3(p)-1.)*cBW(size);
    }
    vec4 slipSystems(vec3 P,float span) {
      float east=dot(P.xz,vec2(.879,.476));
      float north=dot(P.xz,vec2(.476,-.879));
      float grade=P.y+.139*north;
      vec3 strata=vec3(east,grade,north);
      float pluton=stratumNoise(strata*vec3(.012,.0073,.0097),span*.012);
      float schist=stratumNoise(strata*vec3(.042,.067,.036)+.29*pluton,span*.073);
      float lamina=stratumNoise(strata*.168+.33*schist,span*.193);
      float wide=east*.49+grade*.824-.186*north;
      float steep=east*.746-grade*.953+.094*north;
      float bow=stratumNoise(vec3(.031*wide,.046*steep,.038*north)+4.713,span*.061);
      float skew=3.632*pluton+1.724*bow+.631*schist+.227*lamina;
      float bedding=wide+.721*skew;
      float joint=steep-1.173*skew;
      // The tips of the tensile cracks split along little bands of
      // amphibolite. Each arrested end closes over several metres of rock.
      float sheet=stratumNoise(vec3(.079*bedding,.026*joint,.059*north)+1.473,span*.108);
      float unit=stratumNoise(vec3(.046*bedding,.112*joint,.074*north)+9.318,span*.172);
      float seal=stratumNoise(vec3(.314*joint,.133*bedding,.181*north)+1.785,span*.388);
      float first=bedding*.0326+.031*unit+.011*lamina+.017*seal;
      float second=joint*.0443-.037*sheet-.016*lamina+.007*seal;
      float throwA=smoothstep(-.611,.337,unit+.139*lamina-.263*bow+.17*schist);
      float throwB=smoothstep(-.474,.511,sheet-.163*seal+.316*schist+.21*pluton);
      return vec4(first,second,throwA,throwB);
    }
    Fault jointSet(float d,float opening,float thickness,float size) {
      Fault layer;
      float k=floor(d);
      float width=mix(.66,1.41,hash12(vec2(k,19.413)));
      float aperture=width*thickness*mix(.46,1.,opening);
      float joint=fract(d)-.5;
      float aa=max(.001,fwidth(d));
      float band=cBW(aa)*cBW(size)*opening;
      float shift=(hash12(vec2(k,481.112))-.5)*.42;
      float value=joint+shift;
      layer.slot=cBand(value,aperture,aa)*band;
      layer.core=cBand(value,aperture*.34,aa)*band;
      layer.swell=cBand(value-.094,.094,aa)*band;
      layer.ledge=sign(value)*cBand(value,aperture+.033,aa)*band;
      return layer;
    }
    vec3 marble(vec3 q,float ridge,out float feldspar,out float softBand) {
      float bias=.5+.5*cField3(q*vec3(.33,.27,.22));
      float stretch=.71*cField3(q*.59)+.34*cField3(q*1.84);
      float tide=dot(q,vec3(.347,1.13,-.467))+.67*stretch+.34*ridge;
      softBand=.5+.5*cos(tide*TAU)*cBW(fwidth(tide));
      float feld=dot(q,vec3(1.73,.62,-.11))+.63*cField3(q*1.43);
      float seams=abs(fract(feld)-.5);
      feldspar=mineralVein(seams,0.,.037)*cBW(fwidth(feld));
      vec3 anorthite=vec3(.109,.123,.139);
      vec3 dark=vec3(.021,.028,.041);
      vec3 strata=mix(dark,anorthite,sat(.16+.46*bias+.31*softBand));
      return strata;
    }
    float abrasion(vec3 q,float elevation,float seep) {
      // At a considerable distance, collapse into a large scale rippled value;
      // where a surface subtends pixels, reveal scalloped flake boundaries.
      vec3 down=q*vec3(1.711,.331,1.19);
      float exposure=cField3(down);
      float interlock=cField3(down*2.68+vec3(4.8,7.2,1.));
      float frost=smoothstep(.41,.82,exposure+.16*interlock+.11*seep);
      return frost*mix(.38,1.,elevation);
    }
    float fractureBand(vec3 q,float n,float slope) {
      float shear=cField3(q)+.53*cField3(q*2.13+vec3(2.32,3.79,12.61));
      float chip=cField3(q*4.14+vec3(17.99,11.71,9.08));
      float cut=smoothstep(.42,.78,abs(shear)-.21*chip+.20*slope+.08*n);
      return cut;
    }
    // Reconstruct the local relief in a plane tangent to the slope. A
    // footprint can stretch along a cliff for dozens of metres; measuring
    // the gradient of its filtered colour would carve the pixel grid itself
    // into the snow. Hold the filter constant over all four height queries.
    float splitDepth(float d,float opening,float width,float size) {
      float index=floor(d);
      float offset=(hash12(vec2(index,481.112))-.5)*.42;
      float j=fract(d)-.5+offset;
      float radius=width*mix(.66,1.41,hash12(vec2(index,19.413)))*mix(.46,1.,opening);
      float spread=max(.006,size);
      float notch=cBand(j,radius,spread);
      float seam=cBand(j,radius*.34,spread);
      float lip=cBand(j,radius+.033,spread)*smoothstep(-spread,spread,j);
      return opening*cBW(size)*(.064*lip-.397*notch-.173*seam);
    }
    // Recrystallisation from melt water in an arrested joint. A broken,
    // silica-rich strip occupies the closing tip. The corroded host surface
    // beneath it has a dark, narrow selvedge rather than the deeper shadow
    // that would occur at an open crack.
    vec2 alteration(float d,float size,float opening,float crystals,float edge) {
      float index=floor(d);
      float offset=(hash12(vec2(index,481.112))-.5)*.42;
      float j=fract(d)-.5+offset;
      float deposit=smoothstep(.017,.367,opening)*(1.-smoothstep(.421,.789,opening));
      float rim=clamp(.041+.036*edge,.009,.094);
      float dx=clamp(.61*fwidth(j),.002,.294);
      float vein=cBand(j-.014*crystals,rim,dx)*cBW(size);
      float wall=cBand(j-rim-.017,.024,dx)*cBW(size);
      return vec2(vein*sat(.61+.632*crystals),wall)*deposit;
    }
    float stoneElevation(vec3 P,float size) {
      vec3 q=vec3(.27*P.x+.63*P.y,P.x-.279*P.z,P.z+.3*P.y)*.00228;
      float face=(2.*noise3(q*5.84)-1.)*cBW(5.84*size);
      float bed=(2.*noise3(q*vec3(.76,2.73,.91))-1.)*cBW(2.73*size);
      float grade=(2.*noise3(q*47.1+21.314)-1.)*cBW(size*47.1);
      vec4 lines=slipSystems(P,size/.00228);
      float a=splitDepth(lines.x,lines.z,.023,15.4*size);
      float b=splitDepth(lines.y,lines.w,.032,24.27*size);
      return 2.81*(.74*face+.53*bed+.117*grade)+1.327*a+1.439*b;
    }
    vec3 rockNormal(vec3 P,vec3 n) {
      vec3 a=cTangent(n);
      vec3 b=cross(n,a);
      float span=cMetres(P);
      float h=clamp(.51*span,.187,6.7);
      float size=span*.00228;
      float d1=stoneElevation(P+h*a,size)-stoneElevation(P-h*a,size);
      float d2=stoneElevation(P+h*b,size)-stoneElevation(P-h*b,size);
      vec3 grad=(a*d1+b*d2)/max(.03,2.*h);
      return normalize(n-grad*min(1.,.52/max(1.e-6,length(grad))));
    }
    struct Intergrowth {
      vec3 body;
      vec3 offset;
      vec3 habit;
      float light;
      float join;
      float weight;
      float abrasion;
    };
    // Cut a real volume of coarse feldspar laths at the exposed surface.
    // Its long axis follows the same folded foliation on each side of
    // the stone. Distances to the two nearest nuclei give the surviving
    // core of each crystal and the thin, softer intergranular mortar.
    Intergrowth graniteVolume(vec3 P,float chalk,float dark) {
      vec3 axis=vec3(
        dot(P,vec3(.714,-.074,.696)),
        dot(P,vec3(.476,.783,-.399)),
        dot(P,vec3(-.536,.609,.586)));
      float fold=cField3(axis*vec3(6.94,7.03,4.18));
      float coarse=cField3(axis*vec3(39.1,12.3,26.7));
      vec3 u=axis;
      u.x+=.0039*fold+.0011*coarse;
      u.y-=.0071*fold+.00068*coarse;
      u.z+=.0017*fold;
      u*=vec3(133.2,216.1,82.7);
      vec3 cell=floor(u),local=fract(u);
      float pitch=cMetres(u);
      float light=cBW(pitch);
      vec3 nearby=vec3(0.);
      vec3 species=vec3(.61,.417,.32);
      vec3 runner=vec3(0.,0.,1.);
      float a=6.,b=9.;
      if(light>.0001) {
        for(int i=0;i<27;i++) {
          ivec3 index=ivec3(i%3,(i/3)%3,i/9)-ivec3(1);
          vec3 delta=vec3(index);
          vec3 id=cell+delta;
          vec3 seed=landHash(id.xy,uint(int(id.z))*5731u+693u);
          vec3 core=delta+.117+.766*seed;
          vec3 point=local-core;
          float d=dot(point,point);
          if(d<a) {
            b=a;runner=nearby;
            a=d;nearby=point;
            species=landHash(id.zy,uint(int(id.x))*1871u+5617u);
          } else if(d<b) {
            b=d;runner=point;
          }
        }
      }
      float edge=(b-a)/max(2.*length(nearby-runner),.027);
      float body=smoothstep(.013,.141+pitch*.51,edge);
      float join=1.-smoothstep(.013,.041+pitch*.61,edge);
      float quartz=species.x+.176*chalk-.231*dark+.132*coarse;
      float shine=smoothstep(.427,.859,quartz);
      float pale=smoothstep(.753,1.09,quartz+.173*species.z);
      vec3 mafic=vec3(.024,.034,.043)*(.63+.86*species.y);
      vec3 cream=vec3(.312,.289,.277)*(.62+.53*species.z);
      vec3 ice=vec3(.414,.453,.497)*(.78+.42*species.y);
      vec3 mineral=mix(mafic,mix(cream,ice,pale),shine);
      Intergrowth g;
      g.body=mineral;
      g.offset=nearby;
      g.habit=species;
      g.light=shine;
      g.join=join*light;
      g.weight=light*body;
      g.abrasion=(.47*shine+.093*species.z-.079)*g.weight;
      return g;
    }
    vec3 twinSheets(Intergrowth g,vec3 V,vec3 N,float wet,out float lift) {
      // Alternate extinction on successive twins; the smaller white
      // books are catches of light on a second cleavage direction.
      vec3 t=normalize(vec3(.827,.191,-.427)+.86*(g.habit-.5));
      vec3 parting=normalize(N+.374*(g.habit-.5));
      vec3 cleavage=normalize(cross(t,vec3(.211,.846,.73)));
      float skew=dot(g.offset,t);
      float lamella=skew*(4.36+g.habit.y*4.347);
      float sub=dot(g.offset,cleavage)*9.13+lamella*.73;
      float period=cBW(abs(fwidth(lamella)));
      float sheet=cBW(abs(fwidth(sub)));
      float stripe=cos(6.2831853*lamella)*period;
      float bevel=cBand(fract(sub+.5)-.5,.103,.091+fwidth(sub)*.37)*sheet;
      float frost=g.weight*smoothstep(.26,.847,g.habit.z+.153*stripe);
      float angle=abs(dot(V,parting));
      float flash=smoothstep(.91,.999,dot(parting,normalize(uMoonCentre+V)));
      float across=smoothstep(.04,.91,abs(dot(V,cleavage)));
      float lamellar=(.062+.139*across+.251*flash)*(.641+.359*stripe)*g.light;
      float stack=(.121+.497*angle+.379*flash)*bevel*(1.-g.light);
      lift=frost*(.00029*bevel+.000176*stripe+.00019*skew);
      return mix(vec3(.149,.179,.217),vec3(.267,.241,.212),wet)*
        frost*(lamellar+stack);
    }
    float grainPits(vec3 P,Intergrowth g,float wet,out vec2 depths) {
      float chip=cField3(P*vec3(264.3,311.64,247.19));
      float seed=cField3(P*vec3(743.9,567.3,671.4));
      float angle=dot(g.offset,normalize(vec3(.519,.67,.29)));
      float pore=smoothstep(.119,.76,chip+.451*seed-.16*angle);
      float exposed=sat(.37+g.join+.397*chip);
      float pin=smoothstep(.44,.861,seed+.217*angle+.49*chip);
      float rough=pin*g.weight*(1.-.438*wet);
      float cracks=g.join*(.38+.71*pore);
      float chips=(1.-g.light)*g.weight*exposed*pore;
      float pits=sat(cracks+rough+.867*chips);
      depths=vec2(pits,wet*sat(.319+.679*g.join+.26*pore)*g.weight);
      return .000637*g.abrasion+.000118*chip+.000061*seed
        -.000917*cracks-.00116*chips-.000331*rough;
    }
    vec2 micaFlecks(vec3 P,vec3 Ns,vec3 V,float wear) {
      vec2 p=vec2(.73*P.x+.31*P.y-.62*P.z,.62*P.x+.71*P.z-.24*P.y);
      vec2 a=p*167.;
      vec2 b=(p+vec2(1.14,8.897))*412.8;
      vec3 rand=landHash(floor(a),9517u);
      vec3 sub=landHash(floor(b),174u);
      float plate=cFacetFilter(fract(a)-.16-.68*rand.xy,dFdx(a),dFdy(a),.106);
      float dotlet=cFacetFilter(fract(b)-.19-.62*sub.xy,dFdx(b),dFdy(b),.073);
      vec3 halfDir=normalize(uMoon+V);
      vec3 face=normalize(Ns+.78*(rand-.5));
      float flash=exp2(-241.*(1.-sat(dot(face,halfDir))));
      float density=smoothstep(.52,.89,rand.z);
      float m=plate*cBW(cAA(a))*density;
      float grains=dotlet*cBW(cAA(b))*sub.z;
      return vec2(m*wear*flash,.35*m+.23*grains);
    }
    float moistRind(vec3 P,vec3 N) {
      float stain=cField3(P*vec3(13.,69.,19.));
      float edge=.109+.016*stain+.044*sat(-N.y)+.059*cField(P.xz*.96);
      return 1.-smoothstep(.012+edge,.185+edge,P.y);
    }
    vec3 wettingFront(vec3 P,vec3 n,vec3 V,float wet,out vec2 traces) {
      // On a dark shoulder capillary trails can climb above the nominal
      // shoreline, turning into discontinuous runbacks where stone breaks
      // the base of the snow. A thin wet ridge catches a warped reflection
      // of white snow one side and the low reflected sky on the other.
      vec3 q=vec3(.786*P.x-.623*P.z,P.y,.623*P.x+.786*P.z);
      float bed=cField3(q*vec3(3.73,2.81,3.71));
      float channel=cField3(q*vec3(11.93,2.23,9.68)+.376*bed);
      float hair=cField3(q*vec3(37.86,4.71,28.11)+.631*channel);
      float cap=cField3(q*vec3(41.73,26.211,17.921)+.473*bed);
      float front=smoothstep(.273,.849,channel+.439*hair+.286*cap);
      float height=.274+.167*bed+.237*front;
      float creep=1.-smoothstep(height-.029,height+.174,P.y);
      float vertical=1.-smoothstep(.27,.93,n.y);
      float finger=creep*vertical*front*(1.-.634*wet);
      float dry=1.-smoothstep(.017,.16,P.y);
      float thin=smoothstep(-.02,.061,P.y)*(1.-.57*dry);
      float belt=thin*sat(wet+.58*finger);
      vec3 D=reflect(-V,n);
      float lower=smoothstep(-.195,.177,D.y+.173*hair);
      vec3 ice=mix(vec3(.037,.071,.112),vec3(.213,.264,.339),lower);
      float graze=cFresnel(dot(n,V),.037);
      float edge=1.-smoothstep(.079,.367,abs(channel+.37*hair+.216));
      float sheet=thin*max(finger,.681*edge*creep);
      vec3 reflection=ice*sat(.24*belt+.89*sheet)*(.179+.517*graze);
      traces=vec2(finger,sheet);
      return reflection;
    }
    vec3 mossMounds(vec3 P,float far,float wet,out float stain) {
      vec3 p=P*vec3(7.13,9.79,9.31);
      float acid=.5+.5*cField3(p);
      float lichen=cField3(p*2.13+acid);
      float edge=cField3(p*6.24+vec3(2.14,1.32,7.14));
      float calcium=smoothstep(.57,.963,acid+.18*edge+.16*lichen);
      stain=calcium*(1.-far)*(1.-.87*wet);
      return mix(vec3(.051,.077,.063),vec3(.27,.222,.093),smoothstep(.17,.73,edge));
    }
    vec3 dragFold(vec3 P) {
      // A fracture opening in the upper cirque branches into several tips
      // as it crosses the grain. Each tip has a dark side, and on the other
      // side a little shelf where the prevailing wind lays down snow.
      float axis=.881*P.x+.473*P.z;
      float run=.473*P.x-.881*P.z;
      float dip=.521+.216*cField(vec2(.013*axis,.031*P.y));
      float slip=cField3(P*vec3(.0291,.016,.0231));
      float seam=axis-.697*P.y+.112*run+2.43*slip;
      float s=run-.37*P.y;
      float minor=cField(vec2(.174*seam,.068*s));
      float mainJoint=cField(vec2(.0713*seam,.037*s)+.097*minor);
      float offset=cField(vec2(.147*s,.231*seam-.21*slip));
      float along=dip*axis-P.y-.071*run+.911*mainJoint+.237*offset;
      vec2 p=vec2(.189*along,.0411*s+.0311*axis);
      float bed=cField(p)+.336*cField(p*2.351-.23*minor);
      float scratch=cField(vec2(.49*along,.12*s+.37*minor));
      float mass=bed+.423*mainJoint+.129*offset;
      float aa=clamp(.67*fwidth(mass),.033,.41);
      float lip=cBand(mass-.286,.112,aa);
      float under=cBand(mass+.157,.179,aa);
      float bite=.634*mainJoint+.519*minor+.27*offset;
      float cut=smoothstep(.077,.411,abs(bite+.074*scratch));
      float ledge=lip*(.411+.46*cut+.17*scratch);
      float seamIce=(1.-cut)*(.37+.361*bed+.212*mainJoint+.16*scratch);
      float exposed=under*(.692+.248*bed+.13*offset);
      return vec3(ledge,seamIce,exposed);
    }
    vec3 snowBands(vec3 P,vec3 N,float height,float cut,float fan,float rim,float scoured,
                   out float ice,out float avalanche,out float split) {
      vec3 q=P*vec3(.0371,.0159,.04127);
      float valley=cField3(q)+.41*cField3(q*2.31+12.8);
      float gullies=cField3(q*vec3(5.93,1.36,4.7)+2.49*valley);
      float apron=smoothstep(.22,.791,fan+.21*valley+.241*cut);
      float wind=sat(dot(N,normalize(vec3(-.77,.083,.55))));
      float face=sat(N.y*.83+.17);
      float incline=.691*face+.264*cut+.092*valley-.131*scoured;
      float limit=mix(.311,.578,smoothstep(.25,.899,height));
      float cornice=pow(rim,2.)*.49;
      vec3 grain=dragFold(P);
      float exposed=smoothstep(9.,47.,P.y)*(1.-smoothstep(.213,.87,N.y));
      float lost=exposed*(.121+.146*grain.z+.047*wind);
      float gain=(.181*grain.x+.37*grain.y)*(.437+.481*wind);
      float slope=incline-limit+cornice+.086*gullies-.047*wind+gain-lost;
      float soft=clamp(fwidth(slope)*.63,.033,.22);
      split=smoothstep(-.104,.113,slope)*smoothstep(.48,.92,wind+.31*gullies);
      float mantle=cRamp(.015,soft,slope);
      avalanche=apron*smoothstep(.25,.73,1.-height)*(1.-.776*exposed);
      float chimney=smoothstep(.61,.91,cut+.061*gullies+.11*valley);
      float runnel=chimney*smoothstep(-.142,.43,N.y)*.91;
      ice=sat(max(runnel,mantle)+avalanche*.31+.77*cornice-.18*split+.21*grain.x);
      float bounce=smoothstep(.1,.79,face);
      vec3 old=vec3(.523,.632,.735);
      vec3 newSnow=vec3(.87,.914,.965);
      vec3 blue=mix(old,newSnow,bounce);
      return mix(blue,newSnow,sat(avalanche+rim*.52));
    }
    vec3 roofOfValley(vec3 P) {
      // Large overlapping tongues run from hanging valleys onto the till.
      // The bottommost horizon is governed by the snow, not the mineral
      // colour of the bedrock under it. Higher up each narrow couloir splits.
      vec2 p=vec2(.773*P.x+.634*P.z,.634*P.x-.773*P.z);
      float coarse=cField(p*.0178);
      float joint=cField(vec2(.0672*p.x-.023*P.y,.063*p.y+.013*P.y));
      float toe=.376*coarse+.187*joint;
      float reach=1.-smoothstep(7.6+3.2*toe,29.7+16.77*toe,P.y);
      float cone=cField(p*.11+coarse)+.38*cField(p*.319+joint);
      float hard=smoothstep(.113,.734,cone);
      float wash=cField(vec2(.183*p.x+.28*P.y,.13*p.y-.077*P.y));
      return vec3(reach,hard,.517+.271*cone+.174*wash);
    }
    vec2 quarryFacets(vec3 P,float hinge,float cover) {
      // Ice has prised off small pieces of rock on the weak side of each
      // exfoliation plane. The edge of the detached plate catches light.
      vec3 projected=vec3(.73*P.x+.38*P.z,.91*P.y-.23*P.x-.12*P.z,.21*P.x-.83*P.z);
      float layers=cField3(projected*vec3(.113,.213,.146));
      float flake=cField3(projected*vec3(.286,.392,.354)+.38*hinge);
      float shoulder=layers+.51*flake;
      float sharp=clamp(fwidth(shoulder)*.58,.031,.44);
      float face=cRamp(.239,sharp,shoulder);
      float edge=cBand(shoulder-.224,.163,sharp);
      float broken=smoothstep(.016,.369,hinge+.461*layers);
      float visible=broken*(1.-cover)*cBW(cMetres(P)*.168);
      return vec2(face,edge)*visible;
    }
    vec3 frozenChute(vec3 P,vec3 V,vec3 n,float scar,float apron,float ice,out float glass) {
      vec3 q=P*vec3(.116,.023,.111);
      q.xz+=P.y*vec2(.038,.021);
      float flow=cField3(q)+.34*cField3(q*2.817);
      float grain=cField3(q*3.82+flow);
      float throat=smoothstep(.571,.828,scar+.218*flow+.093*grain);
      float deep=smoothstep(.437,.894,apron+ice*.361);
      float wet=throat*(1.-.73*deep)*(.461+.311*ice);
      vec3 R=reflect(-V,n);
      float layer=cFresnel(dot(n,V),.023);
      vec3 ref=sky(R,.173)+uMoonColor*cCelestial(R,V,.083);
      vec3 blue=vec3(.071,.143,.191)*(.646+.196*flow+.143*grain);
      glass=wet;
      return wet*(blue+layer*.337*ref);
    }
    vec3 wallInterchange(vec3 P,vec3 n,vec3 bed,float rim,float slope,float shadow,float ao) {
      // Solid angle of white runout below a cliff face, projected onto
      // the opposite wall. The uppermost crevices see mostly the dark sky.
      // One direction to the open saddle, the other to its brighter foot.
      float downhill=smoothstep(-.112,.698,1.-n.y);
      float open=sat(dot(n,normalize(vec3(-.39,.139,.877))));
      float shoulder=.71+.29*smoothstep(.2,.8,cField3(P*.064));
      float height=1.-smoothstep(39.,491.,P.y);
      float exposed=.197+.803*sat(slope+rim*.34);
      float area=sat((.537*downhill+.246*open)*(.214+.786*height));
      float nOpen=.27+.73*ao;
      vec3 radiance=uSkyFill*.91+uMoonColor*(.186+.231*sat(shadow));
      vec3 twice=bed*vec3(.714,.816,.916)*radiance;
      return twice*area*exposed*nOpen*shoulder;
    }
    vec3 rimeLine(vec3 P,vec3 n,vec3 V,float edge,float snow,float wind) {
      float graze=cFresnel(dot(n,V),.041);
      float exposed=sat(.717-.487*dot(n,uMoon));
      float fracture=cField3(P*vec3(.386,.258,.24));
      float knife=smoothstep(-.369,.397,fracture+.63*wind);
      float rib=graze*knife*(.21+.79*snow);
      float light=sat(.62*edge+.24*rib)*(.27+.73*exposed);
      return vec3(.291,.359,.431)*light;
    }
    vec3 cliffLighting(vec3 P,vec3 V,vec3 n,vec3 rock,vec4 history,float snow,
                     float undercut,float wet,float shadow,float ao) {
      float projection=max(0.,dot(n,uMoon));
      float elevation=sat(history.x);
      float direct=shadow*projection;
      float orient=sat(n.y*.64+.36);
      vec3 fill=nlDiffuseSky(n)*mix(.429,.893,orient);
      vec3 horizon=mix(vec3(.021,.037,.053),vec3(.035,.054,.075),snow);
      float turned=sat(.52+.48*dot(n,normalize(vec3(-.32,.34,.69))));
      vec3 outcrop=bounceFromApron(history.z,orient,turned);
      vec3 ambient=(fill+horizon*.41+outcrop)*ao;
      vec3 incoming=uMoonColor*(.827+.147*elevation)*direct;
      vec3 radiance=rock*(ambient+incoming)*(1.-.51*undercut);
      vec3 R=reflect(-V,n);
      float edge=cFresnel(dot(n,V),.029);
      float glint=cCelestial(R,V,.093+.19*snow);
      vec3 frost=sky(R,.44)*(edge*.061+.028*wet);
      return radiance+frost+uMoonColor*direct*glint*(.073+.119*wet);
    }
  `;
  // The lower cirque is filled by light bounced upward by the white apron.
  const apronBounce=/* glsl */`
    vec3 bounceFromApron(float cone,float orient,float turned) {
      float gain=(.086+cone*.071)*(.3+.7*turned)*(1.-.68*orient);
      return vec3(.139,.192,.27)*gain;
    }
  `;
  const stone=/* glsl */`
    void shadeBedrock(inout Surface s,vec3 P,vec3 V,vec4 history,float rangeMask) {
      float distanceScale=mix(1.,.00228,rangeMask);
      vec3 q=vec3(.27*P.x+.63*P.y,P.x-.279*P.z,P.z+.3*P.y)*distanceScale;
      float pitch=sat(1.-s.Ng.y);
      float elevation=history.x;
      float cut=history.y;
      float weather=cField3(q*5.84);
      float broad=cField3(q*vec3(.76,2.73,.91));
      float feldspar,softBand;
      vec3 host=marble(q*6.24,broad,feldspar,softBand);
      if(passVisible(1.)) s.albedo=vec3(.061,.072,.086);
      markPass(1.,vec3(.061,.072,.086)+.081*weather);
      if(passVisible(2.)) s.albedo=host;
      markPass(2.,vec3(softBand,.18+.13*broad,.42));
      if(passVisible(3.)) s.albedo+=feldspar*vec3(.115,.122,.133);
      markPass(3.,vec3(feldspar));
      vec4 sheet;
      vec2 pixel;
      if(rangeMask>.5) {
        float footprint=cMetres(P);
        sheet=slipSystems(P,footprint);
        pixel=footprint*vec2(.0351,.0553);
      } else {
        sheet.x=dot(q*9.1,normalize(vec3(.86,-.22,.71)))+.34*weather+.17*broad;
        sheet.y=dot(q*15.21,normalize(vec3(-.61,.99,.231)))+.38*broad+.069*weather;
        sheet.zw=vec2(1.);
        pixel=cMetres(q)*vec2(9.1,15.21);
      }
      Fault basal=jointSet(sheet.x,sheet.z,.023,pixel.x);
      Fault offset=jointSet(sheet.y,sheet.w,.032,pixel.y);
      float gap=sat(max(basal.slot,offset.slot));
      float core=sat(basal.core+offset.core);
      float fragment=fractureBand(q*9.2,weather,pitch);
      if(passVisible(4.)) s.albedo*=1.-.36*gap-.32*core;
      markPass(4.,vec3(basal.slot,offset.slot,core));
      float abraded=abrasion(q*19.27,elevation,weather);
      float buff=sat(.24+.38*abraded+.26*cut);
      if(passVisible(5.)) {
        s.rough=mix(.87,.41,buff);
        s.albedo*=1.+.15*abraded-.11*fragment;
      }
      markPass(5.,vec3(abraded,buff,fragment));
      float erosion=sat(.12+.31*weather+.21*broad+.46*gap);
      float ledge=basal.ledge*.037+offset.ledge*.079;
      float folded=cField3(q*47.1+21.314)*.117;
      float differential=.74*weather+.53*broad-.58*gap-.23*core+ledge+folded;
      vec3 chipped=rangeMask>.5 ? rockNormal(P,s.Ng) : cBump(s.Ng,P,differential*.0081,.52);
      if(passVisible(6.)) {
        s.N=chipped;
        s.ao*=1.-.31*gap-.21*core;
      }
      markPass(6.,chipped*.5+.5);
      float seep=smoothstep(.24,.78,cField3(q*vec3(42.,3.41,62.))+cut*.37);
      if(passVisible(7.)) s.albedo*=mix(vec3(1.),vec3(.793,.74,.714),seep);
      markPass(7.,vec3(seep));
      float wet=(1.-rangeMask)*moistRind(P,s.Ng);
      if(passVisible(8.)) {
        s.albedo*=1.-wet*.391;
        s.coat=.397*wet;
        s.coatRough=.123;
        s.rough=mix(s.rough,.243,wet);
      }
      markPass(8.,vec3(wet,.23*buff,.16*pitch));
      float film=smoothstep(.23,.86,.39*gap+.34*basal.swell+.518*cut+.24*weather);
      if(passVisible(9.)) s.albedo+=vec3(.111,.173,.234)*film*(1.-wet);
      markPass(9.,vec3(film));
      float cover,fan,bleached;
      vec3 slag=snowBands(P,chipped,elevation,cut,history.z,history.w,erosion,cover,fan,bleached);
      float mantle=cover*rangeMask;
      if(passVisible(10.)) {
        s.albedo=mix(s.albedo,slag,mantle);
        s.rough=mix(s.rough,.713,mantle);
        s.N=normalize(mix(s.N,s.Ng,.23*mantle));
      }
      markPass(10.,vec3(mantle,.49*rangeMask,.3*cover));
      if(passVisible(11.)) s.albedo=mix(s.albedo,vec3(.719,.812,.888),fan*.71*rangeMask);
      markPass(11.,vec3(fan,history.y,.37*history.z));
      float undercut=sat((1.-sat(s.Ng.y*2.+.4))*(.62+.21*fragment)+.2*gap);
      if(passVisible(12.)) s.ao*=1.-.43*undercut;
      markPass(12.,vec3(undercut,history.w,history.x));
      float rind=cField3(q*117.13);
      float scars=smoothstep(.33,.79,rind+.37*fragment+.22*ledge);
      if(passVisible(13.)) s.albedo*=1.-.13*scars;
      markPass(13.,vec3(scars));
      vec2 mica=micaFlecks(P,s.N,V,buff);
      if(passVisible(14.)) {
        s.emissive+=mica.x*vec3(.36,.471,.56);
        s.albedo+=mica.y*vec3(.111,.097,.102);
      }
      markPass(14.,vec3(feldspar,mica.x,mica.y));
      float gravel=cField3(P*vec3(1.67,1.14,1.263));
      float talus=smoothstep(.63,.89,gravel+.33*cut)*fan*rangeMask;
      if(passVisible(15.)) s.albedo=mix(s.albedo,host,.73*talus);
      markPass(15.,vec3(talus,.28*fan,history.z*.45));
      float shadow=mix(1.,vUv.x,rangeMask);
      if(passVisible(16.)) s.ao*=mix(1.,vUv.y,rangeMask);
      else shadow=1.;
      markPass(16.,vec3(shadow,s.ao,.17*history.w));
      float patina;
      vec3 lichen=mossMounds(P,rangeMask,wet,patina);
      if(passVisible(18.)) s.albedo=mix(s.albedo,lichen,.82*patina);
      markPass(18.,vec3(patina,.19*erosion,wet));
      if(rangeMask<.5) {
        vec2 traces;
        vec3 image=wettingFront(P,s.N,V,wet,traces);
        if(passVisible(28.)) {
          s.emissive+=image;
          s.albedo*=1.-.233*traces.x;
          s.coat=max(s.coat,.643*traces.y);
          s.coatRough=mix(s.coatRough,.104,traces.y);
        }
        markPass(28.,vec3(traces,image.b*5.37));
        float gapTop=smoothstep(.067,.198,P.y)*(
          1.-smoothstep(.436,.816,P.y+.143*weather));
        float humid=gapTop*(.46+.39*softBand+.19*patina);
        float returnSide=smoothstep(-.671,.417,s.N.y);
        float aperture=s.ao*returnSide*humid;
        vec3 indirect=aperture*vec3(.0123,.0227,.0361)*(.816+.297*fragment);
        if(passVisible(29.))s.emissive+=indirect;
        markPass(29.,indirect*19.6);
        Intergrowth grains=graniteVolume(P,feldspar,softBand);
        if(passVisible(30.)) {
          vec3 mineral=grains.body*(1.-.48*wet)*(1.-.69*core);
          s.albedo=mix(s.albedo,mineral,grains.weight*.724);
          s.rough=mix(s.rough,.277+.419*grains.habit.z,.253*grains.weight*(1.-wet));
        }
        markPass(30.,grains.body*grains.weight*1.7);
        float twinHeight;
        vec3 stack=twinSheets(grains,V,s.N,wet,twinHeight);
        if(passVisible(31.)) {
          s.albedo+=stack;
          s.N=cBump(s.N,P,twinHeight,.221);
        }
        markPass(31.,stack*6.76);
        vec2 depths;
        float micro=grainPits(P,grains,wet,depths);
        if(passVisible(32.)) {
          s.ao*=1.-.441*depths.x;
          s.coat=max(s.coat,.62*depths.y);
          s.albedo*=1.-.426*depths.x;
          s.N=cBump(s.N,P,micro,.331);
        }
        markPass(32.,vec3(depths,abs(micro)*741.));
      }
      if(rangeMask>.5) {
        vec3 valley=roofOfValley(P);
        float bottom=sat(valley.x*(.937+.097*valley.z));
        float compacted=smoothstep(.042,.713,fan+.21*cut);
        float filled=sat(max(bottom,mantle)+.32*fan);
        if(passVisible(19.)) {
          vec3 skirt=vec3(.835,.877,.929)*(.932+.094*valley.z);
          s.albedo=mix(s.albedo,skirt,bottom);
          s.N=normalize(mix(s.N,s.Ng,.827*bottom));
          // Mineral cracks hidden beneath a blanket cannot interrupt
          // the sky on top; the wide cast shadow of the cliff still can.
          s.ao=mix(s.ao,vUv.y*(.761+.239*valley.y),filled*.417);
          s.ao=mix(s.ao,.973,bottom);
          undercut*=1.-.861*filled;
        }
        markPass(19.,vec3(bottom,valley.y,bottom*valley.z));
        vec2 flakes=quarryFacets(P,differential,filled);
        if(passVisible(20.)) {
          s.albedo=mix(s.albedo,s.albedo*vec3(.523,.583,.632),flakes.x);
          s.albedo+=flakes.y*vec3(.115,.133,.156);
        }
        markPass(20.,vec3(flakes,.31*flakes.y));
        float glaze;
        vec3 icewall=frozenChute(P,V,s.N,cut,fan,filled,glaze);
        if(passVisible(21.)) {
          s.albedo=mix(s.albedo,vec3(.347,.479,.618),glaze);
          s.emissive+=icewall;
        }
        markPass(21.,icewall*11.3);
        vec3 bounce=wallInterchange(P,s.N,s.albedo,history.w,filled,shadow,s.ao);
        if(passVisible(22.))s.emissive+=bounce;
        markPass(22.,bounce*6.7);
        vec3 edge=rimeLine(P,s.N,V,history.w,filled,weather);
        if(passVisible(23.))s.emissive+=edge;
        markPass(23.,edge*5.);
        float wind=dot(s.N,normalize(vec3(-.434,.249,.866)));
        float scour=smoothstep(.347,.911,wind+.136*broad);
        float lift=(.31+.69*bleached)*scour*(1.-bottom)*(1.-compacted);
        if(passVisible(24.)) s.albedo=mix(s.albedo,host,lift*.519);
        markPass(24.,vec3(lift,compacted*.73,.63*bleached));
        vec3 schist=dragFold(P);
        float rib=smoothstep(8.,27.,P.y)*(1.-bottom);
        if(passVisible(25.)) {
          s.albedo*=1.-.53*schist.z*rib;
          s.ao*=1.-.26*schist.z*rib;
        }
        markPass(25.,vec3(rib*schist.z,schist.y,rib));
        float shoulder=smoothstep(-.23,.66,s.Ng.y+.21*cut);
        float dust=rib*sat(.53*schist.x+.764*schist.y)*shoulder;
        if(passVisible(26.))s.albedo=mix(s.albedo,slag,dust);
        markPass(26.,vec3(dust,.31*schist.y,shoulder));
        float grain=cField3(P*vec3(.283,.717,.431));
        float shear=cField3(P*vec3(.113,.196,.138)+.347*grain);
        vec2 cutA=alteration(sheet.x,pixel.x,sheet.z,grain,shear);
        vec2 cutB=alteration(sheet.y,pixel.y,sheet.w,-grain,.31*grain-.69*shear);
        vec2 quartz=max(cutA,cutB)*(1.-filled);
        if(passVisible(27.)) {
          s.albedo=mix(s.albedo,vec3(.486,.493,.521),quartz.x);
          s.albedo*=1.-quartz.y*.71;
        }
        markPass(27.,vec3(quartz,quartz.x*.46+quartz.y*.251));
        vec3 rock=cliffLighting(P,V,s.N,s.albedo,history,mantle,undercut,wet,shadow,s.ao);
        vec3 hazed=atmos(rock,P);
        float depth=mix(.73,.42,smoothstep(.17,.81,elevation));
        if(passVisible(17.)) rock=mix(rock,hazed,depth);
        markPass(17.,hazed);
        s.emissive+=rock;
      }
    }
  `;
  function rock(ridge=false) {
    if (materials.has(ridge)) return materials.get(ridge);
    const opts={name:ridge?'Gneiss, frost channels and couloirs':'Wet gneiss',
      side:THREE.DoubleSide,unlit:ridge&&!N.block,haze:!ridge||N.block};
    if (ridge) {
      opts.vertexPars='in vec4 landData;';
      opts.varyings='varying vec4 vRock;';
      opts.vertex='vRock=landData;';
    }
    if (N.block) {
      opts.surface=ridge ? /* glsl */`
        float k=sat(s.Ng.y+.23*vRock.y-.51*vRock.x);
        s.albedo=mix(vec3(.046,.058,.079),vec3(.731,.823,.96),smoothstep(.071,.357,k));
        s.rough=.86;
      ` : 's.albedo=vec3(.071,.083,.095); s.rough=.48;';
    } else {
      opts.fragmentPars=L.optics+apronBounce+geology+stone;
      opts.surface=ridge?'shadeBedrock(s,P,V,vRock,1.);':'shadeBedrock(s,P,V,vec4(.44,.32,.02,0.),0.);';
    }
    const m=L.material(ridge?'mountain':'rock',opts);
    materials.set(ridge,m);
    return m;
  }
  L.rock=rock;
})(Land);
