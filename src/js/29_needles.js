// NORWAY SPRUCE / bark scales, resin canals and the four-sided winter needle
// BARK
//  1  Mottled russet outer wall             2  Plated bark cohorts
//  3  Deep black scale edges               4  Tissue exposed by lifted scales
//  5  Axial phloem striations               6  Resin canals and weeps
//  7  Amber drops                          8  Weathering and dark core in resin
//  9  Broken stubs                        10  Pale torn heartwood
// 11  Old cones                           12  Imbricated scale lips
// 13  Wet lower cambium                   14  Lichen islands
// 15  Frost creeping through joints       16  Chips of snow above wounds
// 17  Bark normal and cavity field         18  Directional seal gloss
// 19  Lilac exterior silvering             20  Anastomosing splits
// 21  Broken cork at plate tips            22  Capillary water halo
// 23  Trapped air in running resin         24  Internal amber scatter
// 25  Drop caustic                         26  Bleaching of cone lips
// 27  Seasonal growth ring contrast        28  Wind abrasion specks
// NEEDLES
//  1  Cuticular deep green                 2  Age by year of shoot
//  3  Yellowed basal collar                4  Membranous terminal point
//  5  Light-facing wax bands               6  Stomatal slit rows
//  7  Central ridge                         8  Air-filled margins
//  9  Whorl self-shadow                   10  Through-leaf scattering
// 11  Rime retained at the tips           12  Phase-correlated wax flash
// 13  Longitudinal cell normals           14  Wet lower crowns
// 15  Lunar anisotropic sheen             16  Sky catch in cuticle
// 17  New flush                           18  Alternating face roughness
// 19  Blue snow bounce                    20  Dried tip oxidation
// 21  Wet attachment ring                 22  Resin pinlight
// 23  Sheared ice layers                  24  Elongated practical reflection
// 25  Light through folded sprays         26  Blue-green edge return
// Geometry of bare boughs, droop, holes, cone scales and tip ice is in 28.
((L)=>{
  const bark=/* glsl */`
    struct Plates {
      float face;
      float edge;
      float chip;
      float wear;
      float rim;
    };
    Plates barkCells(vec2 chart,float size,float pixel,float seed) {
      // Offset polygon centres stretch parallel to growth. The next-nearest
      // scale gives both the width of the split and an estimate of the
      // pressure ridges formed where two live plates overlap.
      vec2 field=chart*vec2(1.113,.661)/size;
      field+=.21*vec2(cField(field*.771),cField(field*1.021+11.71));
      field+=.079*vec2(cField(field*2.63),cField(field.yx*3.19+716.7));
      field+=vec2(7.84*seed,.35);
      vec2 nearest=vec2(7.65);
      vec2 basin=floor(field),p=fract(field);
      vec3 signet=vec3(0.);
      for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++) {
        vec2 k=vec2(float(x),float(y));
        vec3 randomCell=landHash(basin+k,437u);
        vec2 shift=k+.173+.655*randomCell.xy;
        vec2 delta=shift-p;
        float radial=dot(delta,delta);
        if(radial<nearest.x) {
          nearest.y=nearest.x;
          nearest.x=radial;
          signet=randomCell;
        } else nearest.y=min(nearest.y,radial);
      }
      float seam=sqrt(nearest.y)-sqrt(nearest.x);
      float soft=.024+pixel/size;
      float blur=cBW(pixel/(size*.289));
      Plates cell;
      cell.face=signet.x*blur+.5*(1.-blur);
      cell.edge=(1.-cRamp(.072,soft,seam))*blur;
      cell.rim=cBand(seam-.153,.069,soft)*blur;
      cell.chip=(1.-cRamp(.056,soft,seam+.15*signet.z-.047))*blur;
      cell.wear=signet.z*blur;
      return cell;
    }
    vec3 driedScale(float age,float phase,float lobe) {
      vec3 spring=vec3(.199,.082,.029);
      vec3 brown=vec3(.081,.042,.024);
      vec3 ash=vec3(.173,.146,.119);
      vec3 wood=mix(spring,brown,smoothstep(.23,.714,age));
      return mix(wood,ash,smoothstep(.419,.993,lobe+.17*phase));
    }
    vec3 pinePhloem(vec2 coord,float wet,float tissue,float spark) {
      vec3 inner=vec3(.417,.162,.061);
      vec3 heart=vec3(.599,.362,.149);
      vec3 bronze=mix(inner,heart,tissue);
      float vein=plantStripe(coord.x,94.12);
      float trail=cField(coord*vec2(311.,9.38));
      return bronze*(.81+.171*vein+.123*trail+.054*spark)*(1.-wet*.276);
    }
    vec2 verticalBleed(vec2 q,float period,float pixel) {
      vec2 p=q*vec2(1.,.31)/period;
      vec3 cell=landHash(floor(p),5703u);
      p=fract(p)-.5;
      float drop=p.y-.41*(cell.x-.5);
      float h=smoothstep(-.43,.011,drop)*(1.-smoothstep(.142,.373,drop));
      float stem=p.x+.26*(cell.y-.5)+.037*cField(vec2(p.x,p.y*6.31));
      float wide=cell.z*.043+.034;
      float vein=cBand(stem,wide,.019+pixel/period)*h;
      float wetEdge=cBand(stem,wide+.062,.031+pixel/period)*h;
      return vec2(vein,wetEdge)*cBW(pixel/period);
    }
    float coneFlange(vec2 uv,float phase,float pixel) {
      float k=uv.x*8.+13.7*phase;
      float row=uv.y*104.;
      float notch=abs(fract(k-.42*floor(row))-.5);
      float lip=fract(row)-.671+.861*notch;
      return cBand(lip,.173,.117+pixel*63.)*cBW(pixel/.004);
    }
    vec2 splintField(vec2 q,float px) {
      // Fissures spread in both directions along the fibres and rejoin
      // their neighbours. Lateral offsets follow a different grain scale.
      vec2 z=q*vec2(93.72,15.07);
      z.x+=.41*cField(z*vec2(.418,1.1))+.15*cField(z*vec2(1.18,5.64));
      z.y+=.283*cField(z*.619+3.18);
      vec3 id=landHash(floor(z),17u);
      vec2 p=fract(z)-.5;
      float d=p.x+.46*p.y*(id.y-.5)+.18*id.x-.114;
      float width=(.152+.028*id.y)*max(0.,1.-sq(p.y*2.));
      float fork=d+.231*(.7+.3*id.z)*sin((p.y+.5)*PI);
      float cleft=cBand(d,width,px*94.+.042);
      float vein=cBand(fork,width*.432,px*94.+.019);
      float falloff=cBW(px/.0067)*cBand(p.y,.384,.103);
      return vec2(cleft,vein)*falloff;
    }
    vec3 honeyBubbles(vec2 uv,float px) {
      vec2 grid=uv*vec2(457.4,319.16);
      grid.x+=.264*cField(grid*vec2(.27,.71));
      vec3 seed=landHash(floor(grid),4197u);
      vec2 p=fract(grid)-.5-.416*(seed.xy-.5);
      float width=.064+.185*seed.z;
      float d=length(p);
      float res=cBW(px*481.);
      float body=1.-cRamp(width,.027+px*319.,d);
      float bloom=cBand(d-width,.062,.02+px*394.);
      float foot=cBand(d-width,.017,.01+px*314.)*sat(.36-p.y*3.33);
      return vec3(body,bloom,foot)*res;
    }
    vec3 amberFlux(vec3 V,vec3 N,vec3 tangent,float thickness) {
      float eta=1./1.542;
      vec3 entry=refract(-V,N,eta);
      float depth=thickness/max(.316,-dot(entry,N));
      vec3 trans=exp(-vec3(23.4,77.9,228.)*depth);
      float trap=cDielectric(dot(N,V),eta);
      vec3 skyFlux=sky(normalize(-entry+.21*tangent),.36);
      vec3 lampFlux=uMoonColor*pow(sat(dot(uMoon,-entry)),4.1);
      return trans*(1.-trap)*(skyFlux*.686+lampFlux*.47);
    }
    vec2 growthRings(vec2 chart,float px,float seed) {
      vec2 wood=chart/.0029;
      float phase=length(wood*vec2(.861,1.21)+seed);
      float knot=phase+.27*cField(wood*.591)+.09*cField(wood*1.43);
      float late=abs(fract(knot)-.5);
      float dark=1.-cRamp(.134,px*344.+.041,late);
      float spring=cBand(late-.32,.117,px*344.+.09);
      return vec2(dark,spring)*cBW(px/.00298);
    }
    void shadeSpruce(inout Surface s,vec3 P,vec3 V) {
      float radius=vPlant.x;
      float age=vPlant.y;
      float part=floor(vPlant.z+.5);
      float phase=vPlant.w;
      float pixel=cMetres(P);
      float mature=smoothstep(.017,.084,radius);
      float split=float(part==1.);
      float resin=float(part==2.);
      float splinter=float(part==3.);
      float plate=float(part==4.);
      float cone=float(part==5.);
      float scale=float(part==6.);
      float shoot=float(part==7.);
      float living=1.-sat(resin+splinter+cone+scale);
      vec2 bark=plantCoord(vUv,radius);
      vec2 chart=bark+vec2(phase,phase*3.61);
      vec3 T=axialFibre(P,vUv,s.Ng);
      Plates cut=barkCells(chart,.068,pixel,phase);
      float red=.41*cField3(P*6.74)+.59*cField3(P*20.1);
      float h=0.;
      float pores=smoothstep(.13,.88,cut.face);
      float cellDensity=.29+.71*mature;
      vec3 raw=driedScale(age,phase,.49+.47*red);
      s.albedo=vec3(.071);
      if(passVisible(1.)) {
        s.albedo=raw;
        s.rough=.794;
        s.F0=vec3(.024);
      }
      markPass(1.,raw*2.41);
      if(passVisible(2.)) {
        s.albedo*=.689+.567*pores+.173*plate;
        h+=(pores-.42)*.0047*cellDensity;
      }
      markPass(2.,vec3(pores,plate,cut.wear));
      float crack=cut.edge*cellDensity;
      if(passVisible(3.)) {
        s.albedo*=1.-.721*crack;
        s.ao*=1.-.479*crack;
        h-=crack*.0048;
      }
      markPass(3.,vec3(crack));
      float tissue=cut.rim*(1.-cut.wear)*(.43+.57*plate);
      float chip=cut.chip*cellDensity;
      if(passVisible(4.)) {
        s.albedo=mix(s.albedo,vec3(.337,.148,.051),tissue*.71);
        h+=.0021*tissue-.0013*chip;
      }
      markPass(4.,vec3(tissue,.44*tissue,chip));
      float axial=cField(chart*vec2(154.12,24.7));
      float fibre=plantStripe(chart.x+.007*axial+.003*cField3(P*74.),176.7);
      if(passVisible(5.)) {
        s.albedo*=.976+.162*axial+.084*fibre;
        h+=.00058*axial+.00033*fibre;
      }
      markPass(5.,vec3(.471+.282*axial+.279*fibre));
      vec2 duct=verticalBleed(chart,.087,pixel);
      float drip=duct.x*cut.wear*living;
      if(passVisible(6.)) {
        s.albedo=mix(s.albedo,vec3(.401,.166,.039),.61*drip);
        s.rough=mix(s.rough,.236,drip);
        h+=.00093*drip;
      }
      markPass(6.,vec3(.91*drip,.47*drip,.27*duct.y));
      vec3 amber=mix(vec3(.403,.139,.016),vec3(.563,.257,.049),.5+.5*red);
      if(passVisible(7.)) {
        s.albedo=mix(s.albedo,amber,resin);
        s.rough=mix(s.rough,.141,resin);
        s.coat+=.731*resin;
        s.coatRough=.083;
        s.F0+=.019*resin;
        s.trans+=.31*resin;
        s.transColor=mix(s.transColor,vec3(1.,.56,.071),resin);
      }
      markPass(7.,amber*resin*1.96);
      float core=pow(sat(abs(dot(s.Ng,V))),1.36);
      float oxidation=sat(.7*age+.34*core)*resin;
      if(passVisible(8.)) {
        s.albedo*=1.-vec3(.21,.47,.66)*oxidation;
        s.rough+=.19*oxidation;
      }
      markPass(8.,vec3(.93,.541,.149)*oxidation);
      if(passVisible(9.)) {
        s.albedo=mix(s.albedo,vec3(.132,.078,.042)*(1.+.34*axial),split);
        s.ao*=1.-.14*split;
      }
      markPass(9.,vec3(split));
      vec3 exposed=pinePhloem(chart,duct.y,tissue,red);
      if(passVisible(10.)) {
        s.albedo=mix(s.albedo,exposed,splinter);
        h+=splinter*.0018*axial;
      }
      markPass(10.,exposed*splinter*2.21);
      float coneWood=sat(cone+scale);
      if(passVisible(11.)) {
        vec3 coneTone=mix(vec3(.117,.044,.017),vec3(.234,.123,.052),pores);
        s.albedo=mix(s.albedo,coneTone*(1.+.21*axial),coneWood);
        s.ao*=1.-.23*cone;
      }
      markPass(11.,coneWood*vec3(.829,.32,.109));
      float lips=coneFlange(vUv,phase,pixel)*cone+.43*scale;
      if(passVisible(12.)) {
        s.albedo+=lips*vec3(.109,.078,.049);
        h+=.00081*lips;
      }
      markPass(12.,vec3(lips));
      float wet=smoothstep(.85,.969,age)*mature*living;
      wet*=.39+.61*noise3(P*10.68);
      if(passVisible(13.)) {
        s.albedo*=1.-.528*wet;
        s.rough-=.237*wet;
      }
      markPass(13.,vec3(.276,.47,.89)*wet);
      float scales=cField3(P*42.4);
      float moss=smoothstep(.613,.831,noise3(P*15.9)+.211*scales)*mature*living;
      if(passVisible(14.)) {
        vec3 gold=mix(vec3(.074,.113,.023),vec3(.237,.216,.058),pores);
        s.albedo=mix(s.albedo,gold,moss);
        h+=.00217*moss;
      }
      markPass(14.,vec3(.79,.916,.17)*moss);
      float vein=smoothstep(.561,.981,noise3(P*118.1)+.164*cut.rim);
      float ice=vein*sat(.27-.47*s.Ng.x+.26*s.Ng.z+.27*age)*living;
      if(passVisible(15.)) {
        s.albedo=mix(s.albedo,vec3(.579,.681,.743),ice*.644);
        h+=.00114*ice;
      }
      markPass(15.,ice*vec3(.61,.851,.94));
      float cap=smoothstep(.649,.957,s.Ng.y+.123*scales)*sat(split+plate+coneWood+.33);
      if(passVisible(16.)) {
        s.albedo=mix(s.albedo,vec3(.817,.866,.906),cap);
        h+=.0031*cap;
        s.wrap+=.132*cap;
      }
      markPass(16.,vec3(cap));
      float relief=h*living*(1.-.83*shoot)+.000163*scales;
      vec3 barkNormal=cBump(s.Ng,P,relief,.56);
      if(passVisible(17.)) {
        s.N=barkNormal;
        s.ao*=1.-.084*sat(-relief*271.);
      }
      markPass(17.,vec3(.47)+(barkNormal-s.Ng)*1.11);
      float seal=plantLongLobe(T,s.N,V,uMoon,.377,.193);
      float glaze=sat(.51*duct.x+.86*resin+.14*wet+.17*scale);
      if(passVisible(18.)) {
        s.emissive+=uMoonColor*seal*glaze*.046*moonShadow(P,s.Ng);
        s.coat+=.09*glaze;
      }
      markPass(18.,vec3(glaze,seal*glaze,.39*duct.y));
      float faded=sat(.38+.39*red+.47*pores)*sat(.42*plate+.68*age);
      float deadOuter=faded*living*(1.-wet*.53)*(1.-.67*crack);
      if(passVisible(19.)) {
        s.albedo=mix(s.albedo,vec3(.189,.164,.171),.473*deadOuter);
        s.rough=mix(s.rough,.816,.47*deadOuter);
        s.emissive+=deadOuter*vec3(.013,.014,.018);
      }
      markPass(19.,vec3(.871,.714,.847)*deadOuter);
      vec2 networks=splintField(chart,pixel)*cellDensity*living;
      float seam=networks.x*(.47+.531*cut.edge)+networks.y*.397;
      if(passVisible(20.)) {
        s.ao*=1.-.31*seam;
        s.albedo*=1.-.507*seam;
        relief-=.00147*seam;
        s.N=cBump(s.Ng,P,relief,.621);
      }
      markPass(20.,vec3(networks,seam));
      float flecks=smoothstep(.07,.61,cField(chart*vec2(313.,167.))+.31*axial);
      float tawny=flecks*sat(cut.rim+plate*.617+networks.y*.41);
      if(passVisible(21.)) {
        s.albedo=mix(s.albedo,vec3(.411,.202,.069),.79*tawny);
        relief+=.00047*tawny;
      }
      markPass(21.,vec3(.96,.57,.23)*tawny);
      float tide=cBand(age-.949-.017*red-.014*axial,.021,.013+fwidth(age));
      float salt=tide*mature*(1.-.47*crack)*living;
      if(passVisible(22.)) {
        s.albedo=mix(s.albedo,vec3(.346,.296,.249),salt*.671);
        s.rough=mix(s.rough,.474,salt*.542);
      }
      markPass(22.,vec3(.782,.695,.638)*salt);
      float amberFilm=sat(.73*drip+.22*duct.y*cut.wear+resin);
      vec3 bubbles=honeyBubbles(chart,pixel)*amberFilm;
      if(passVisible(23.)) {
        s.albedo+=vec3(.279,.243,.191)*bubbles.y;
        s.albedo*=1.-.489*bubbles.x;
        s.emissive+=vec3(.269,.208,.127)*bubbles.z;
        relief-=.000147*bubbles.x;
        s.N=cBump(s.Ng,P,relief,.62);
      }
      markPass(23.,bubbles);
      float thickness=mix(.0029,.0087,resin)*(.72+.28*age);
      vec3 amberlight=amberFlux(V,s.N,T,thickness)*amberFilm;
      if(passVisible(24.)) {
        s.emissive+=amberlight*(.34+.67*drip);
        s.trans+=.194*amberFilm;
      }
      markPass(24.,amberlight*4.1);
      vec3 inner=refract(-uMoon,s.N,1./1.543);
      vec3 toward=normalize(-inner+T*.271);
      float focus=cBand(abs(dot(toward,V))-.913,.031,.017+pixel*7.);
      float line=focus*amberFilm*(.213+.787*sat(-s.Ng.y*2.2));
      if(passVisible(25.)) {
        s.emissive+=vec3(.619,.307,.071)*line*(.38+.62*moonShadow(P,s.Ng));
      }
      markPass(25.,vec3(.949,.69,.209)*line);
      float openTip=sat(.47+1.2*s.Ng.y+.77*cut.wear);
      float dryCone=sat(scale+.63*lips)*openTip;
      if(passVisible(26.)) {
        s.albedo=mix(s.albedo,vec3(.447,.286,.131),.46*dryCone);
        s.rough+=.106*dryCone;
      }
      markPass(26.,vec3(.97,.716,.397)*dryCone);
      vec2 endGrain=growthRings(bark,pixel,phase)*splinter;
      if(passVisible(27.)) {
        s.albedo*=1.+.29*endGrain.y-.476*endGrain.x;
        relief+=.000221*(endGrain.y-endGrain.x);
      }
      markPass(27.,vec3(endGrain,.417*endGrain.y));
      float chipped=smoothstep(.27,.761,scales+.69*cField3(P*349.2));
      float strike=sat(.427-.64*s.Ng.x+.351*s.Ng.z);
      float quartz=chipped*strike*sat(plate+cut.rim+.43*scale);
      if(passVisible(28.)) {
        s.albedo=mix(s.albedo,vec3(.637,.587,.47),quartz*.463);
        relief-=.000439*quartz;
        s.N=cBump(s.Ng,P,relief,.643);
        s.rough+=.061*quartz;
      }
      markPass(28.,vec3(.918,.853,.717)*quartz);
    }
  `;
  const needles=/* glsl */`
    vec2 stomata(vec2 chart,float pixel) {
      // Two rows of wax-plugged pores on each face. The projected area
      // converges on an ash-green stripe when individual mouths disappear.
      float transverse=chart.x*4.;
      vec2 q=vec2(transverse*2.,chart.y*1371.);
      float column=abs(fract(transverse)-.5);
      q.y+=.5*mod(floor(q.x),2.);
      vec2 u=fract(q)-.5;
      float blur=pixel/.0007;
      float dent=cBand(u.x,.107,.04+blur)*cBand(u.y,.24,.067+blur);
      float line=cBand(column-.216,.132,.095+blur*.063);
      float visible=cBW(blur);
      return vec2(dent*visible,line*(.091+.23*visible));
    }
    vec3 sapwoodNeedle(float year,float spin,float droop) {
      vec3 soft=vec3(.087,.188,.038);
      vec3 mature=vec3(.024,.089,.019);
      vec3 old=vec3(.083,.101,.018);
      vec3 live=mix(soft,mature,smoothstep(.09,.59,year));
      float thrown=smoothstep(.61,.94,year+.071*spin);
      return mix(live,old,thrown)*(.78+.24*spin+.093*droop);
    }
    void shadeNeedle(inout Surface s,vec3 P,vec3 V) {
      float width=vPlant.x;
      float year=vPlant.y;
      float pendent=vPlant.z;
      float spin=vPlant.w;
      float pixel=cMetres(P);
      vec3 T=axialFibre(P,vUv,s.Ng);
      float age=year+.131*spin;
      float alive=1.-smoothstep(.73,.938,age);
      float facing=sat(.611*s.Ng.y-.391*s.Ng.x+.597*s.Ng.z);
      float tip=1.-smoothstep(.000114,.000472,width);
      float root=1.-smoothstep(.0007,.0039,vUv.y);
      float h=0.;
      vec3 green=sapwoodNeedle(year,spin,pendent);
      s.albedo=vec3(.06);
      if(passVisible(1.)) {
        s.albedo=vec3(.024,.103,.033);
        s.F0=vec3(.032);
        s.rough=.521;
      }
      markPass(1.,s.albedo*4.31);
      if(passVisible(2.)) s.albedo=green;
      markPass(2.,green*3.37+vec3(.57,0.,.1)*(1.-alive));
      float collar=.79*root+.17*(1.-alive);
      if(passVisible(3.)) {
        s.albedo=mix(s.albedo,vec3(.197,.108,.017),collar);
        s.rough+=.132*root;
      }
      markPass(3.,vec3(.878,.511,.113)*collar);
      if(passVisible(4.)) {
        s.albedo=mix(s.albedo,vec3(.123,.219,.054),tip*.73);
        s.trans+=.139*tip;
      }
      markPass(4.,vec3(.73,.83,.42)*tip);
      float strip=abs(fract(4.*vUv.x)-.5)*2.;
      float wax=(.38+.473*facing)*(.53+.42*spin)*(.96-.24*year);
      if(passVisible(5.)) {
        s.albedo+=vec3(.023,.029,.034)*wax;
        s.coat+=.217*wax;
        s.coatRough=.179;
      }
      markPass(5.,vec3(.64,.81,1.)*wax);
      vec2 pores=stomata(vUv,pixel);
      if(passVisible(6.)) {
        s.albedo*=1.-.27*pores.x;
        s.albedo+=vec3(.103,.114,.121)*pores.y;
        h-=.000067*pores.x;
      }
      markPass(6.,vec3(pores.x,.79*pores.y,pores.y*1.37));
      float spine=1.-smoothstep(.24,.63,strip);
      float axial=plantStripe(vUv.y+spin*.173,127.);
      if(passVisible(7.)) {
        s.albedo*=.948+.19*spine+.076*axial;
        h+=.000064*spine;
      }
      markPass(7.,vec3(spine));
      float sharp=smoothstep(.69,1.,strip);
      if(passVisible(8.)) {
        s.albedo+=vec3(.013,.026,.012)*sharp;
        s.wrap+=.057*sharp;
      }
      markPass(8.,vec3(.68,.97,.41)*sharp);
      float intershade=sat(.69*root+.18*year+.19*(1.-facing));
      if(passVisible(9.))s.ao*=1.-.43*intershade;
      markPass(9.,vec3(intershade));
      float thin=(.45+.55*alive)*(1.-.83*root);
      if(passVisible(10.)) {
        s.trans+=.336*thin;
        s.transColor=vec3(.123,.394,.061)*(.71+.29*facing);
        s.wrap+=.053*thin;
      }
      markPass(10.,vec3(.529,.894,.183)*thin);
      float front=sat(.36-.682*s.Ng.x+.451*s.Ng.y+.31*s.Ng.z);
      float crystals=smoothstep(.447,.921,noise3(P*143.75)+.214*front);
      float ice=(.789*tip+.21*sharp+.064)*front*crystals;
      if(passVisible(11.)) {
        s.albedo=mix(s.albedo,vec3(.641,.719,.786),ice);
        s.rough+=.17*ice;
        h+=.000147*ice;
      }
      markPass(11.,vec3(.71,.857,1.)*ice);
      vec3 crosswise=normalize(cross(T,s.Ng));
      vec3 ridge=normalize(s.Ng+.56*crosswise*(spin-.5));
      float flake=cCelestial(reflect(-V,ridge),V,.109+.229*spin);
      if(passVisible(12.)) s.emissive+=uMoonColor*.107*flake*wax;
      markPass(12.,vec3(flake));
      float corrugation=plantStripe(vUv.x,11.);
      h+=.000017*corrugation+.000029*axial;
      vec3 grown=cBump(s.Ng,P,h,.213);
      if(passVisible(13.)) s.N=grown;
      markPass(13.,vec3(.459)+2.13*(grown-s.Ng));
      float drop=sat(.273-.767*s.Ng.y)*smoothstep(.51,.951,spin);
      if(passVisible(14.)) {
        s.coat+=.324*drop;
        s.rough-=.142*drop;
        s.albedo*=1.-.176*drop;
      }
      markPass(14.,vec3(.41,.67,.93)*drop);
      float longLobe=plantLongLobe(T,s.N,V,uMoon,.183,.446);
      float shine=longLobe*wax*moonShadow(P,s.Ng);
      if(passVisible(15.)) s.emissive+=uMoonColor*.0141*shine;
      markPass(15.,vec3(shine));
      vec3 upper=reflect(-V,s.N);
      vec3 skyLobe=sky(upper,.28)*waxSheen(s.N,V,wax);
      if(passVisible(16.)) s.emissive+=skyLobe*.139;
      markPass(16.,skyLobe*7.13);
      float spring=1.-smoothstep(.083,.276,year+.097*spin);
      if(passVisible(17.)) {
        s.albedo=mix(s.albedo,vec3(.139,.293,.077),spring*.47);
        s.wrap+=.037*spring;
      }
      markPass(17.,vec3(.466,.876,.136)*spring);
      float faceted=sin(vUv.x*TAU*2.+.196*spin);
      float face=cBW(pixel/.0037)*(.5+.5*faceted);
      if(passVisible(18.)) {
        s.rough=mix(s.rough,.268,face*.66);
        s.albedo*=.872+.246*face;
      }
      markPass(18.,vec3(face));
      float overhang=sat(.19+.327*s.Ng.y+.487*pendent);
      float iceReturn=overhang*(1.-.46*root)*(.64+.36*alive);
      if(passVisible(19.)) s.emissive+=vec3(.012,.024,.027)*iceReturn;
      markPass(19.,vec3(.391,.754,.963)*iceReturn);
      float desiccated=tip*sat(year-.27+.613*spin);
      if(passVisible(20.)) {
        s.albedo=mix(s.albedo,vec3(.186,.104,.029),desiccated);
        s.rough+=.176*desiccated;
      }
      markPass(20.,vec3(.992,.571,.233)*desiccated);
      float baseRing=cBand(vUv.y-.0028,.00083,.00021+pixel);
      baseRing*=smoothstep(.139,.959,spin)*cBW(pixel/.0068);
      if(passVisible(21.)) {
        s.rough=mix(s.rough,.17,baseRing*.82);
        s.coat+=.36*baseRing;
        s.albedo*=1.-vec3(.29,.37,.41)*baseRing;
      }
      markPass(21.,vec3(.923,.543,.27)*baseRing);
      float fresh=smoothstep(.677,.949,spin)*(root+.313*pendent);
      float beadLobe=cCelestial(upper,V,.087+.041*root)*fresh;
      if(passVisible(22.)) {
        s.emissive+=uMoonColor*.916*beadLobe;
        s.F0+=.009*fresh;
      }
      markPass(22.,vec3(.67,.52,.284)*fresh+beadLobe);
      float plate=sat(.64*ice+.24*sharp+.193*drop)*sat(.71+axial*.391);
      if(passVisible(23.)) {
        s.coat+=plate*.41;
        s.coatRough=mix(s.coatRough,.071,plate);
      }
      markPass(23.,vec3(.692,.877,1.)*plate);
      vec3 warm=warmReflection(P,upper,.137);
      vec3 lightBand=warm*(.063+.173*baseRing+.169*drop)*(1.-.59*root);
      if(passVisible(24.)) s.emissive+=lightBand;
      markPass(24.,lightBand*7.13);
      float fold=abs(dot(T,V));
      float grazing=1.-abs(dot(V,s.N));
      float trapped=pow(sat(fold),2.74)*sat(grazing)*thin;
      if(passVisible(25.)) {
        s.trans+=.147*trapped;
        s.emissive+=vec3(.013,.047,.009)*trapped*alive;
      }
      markPass(25.,vec3(.526,.971,.183)*trapped);
      float secondary=sat(.176+.672*grazing+.173*sharp)*alive;
      if(passVisible(26.)) {
        s.emissive+=vec3(.006,.017,.014)*secondary;
        s.ao=mix(s.ao,.913,.27*secondary);
      }
      markPass(26.,vec3(.277,.819,.618)*secondary);
    }
  `;
  L.spruce=()=>L.plantMaterial('spruce','Spruce plates amber and cones',bark,
    'shadeSpruce(s,P,V);','vec3(.142,.103,.068)');
  L.needle=()=>L.plantMaterial('needle','Spruce needle wax and stomata',needles,
    'shadeNeedle(s,P,V);','vec3(.049,.139,.043)');
})(Land);
