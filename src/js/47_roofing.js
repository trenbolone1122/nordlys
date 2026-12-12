// Rain-skin visible through a break in the slab and behind the gutters.
// 1 Per-sheet or tile colour and dressed edges; 2 laminated slate or fluted
// iron; 3 mica plates or zinc spangle; 4 microfractures and lifted coating;
// 5 lichen or iron oxide below a cut; 6 damp overlap; 7 frozen melt line;
// 8 wind-blown snow and crystalline edge.
(() => {
  const minerals=/* glsl */`
    vec3 sheetSample(vec2 p,float px,float stamp) {
      // Neighbouring metal grains or pieces of mica. Unequal cell weights
      // are evaluated in a nine-cell neighbourhood. Local boundaries use
      // the distance between the first two grains for an edge highlight.
      vec2 c=floor(p);
      float f0=9.;
      float f1=9.;
      float val=.5;
      for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++) {
        vec2 k=c+vec2(i,j);
        vec3 xy=bScatter(k,stamp);
        vec2 d=p-(k+.14+.72*xy.xy);
        float r=dot(d,d);
        float prior=f0;
        f0=min(f0,r);
        f1=min(f1,max(prior,r));
        if(r<prior) val=xy.z;
      }
      float resolved=bFade(px,.83);
      float edge=bSoft(sqrt(f1)-sqrt(f0),.032,px);
      return vec3((val-.5)*resolved,edge*resolved,sqrt(f0)*resolved);
    }
    float splitLine(vec2 p,float px,float stamp) {
      vec2 key=vec2(floor(p.x/.066),floor(p.y/.191));
      vec3 a=bScatter(key,stamp+9.);
      vec2 line=bDiv(p-vec2(.033,.0955),vec2(.066,.191));
      float k=fbm2(vec2(p.x*138.,p.y*82.)+stamp)-.5;
      float rake=(a.x-.5)*.43;
      float lineD=abs(line.x+line.y*rake+k*.009+(a.y-.5)*.024);
      float fade=1.-smoothstep(.036,.087,abs(line.y));
      return bSoft(lineD,.00073+a.z*.00066,px)*bFade(px,.034)*fade;
    }
    vec3 erodedSlate(vec2 p,float px,float seed) {
      vec2 q=p+seed;
      float bedding=fbm2(q*vec2(19.,33.));
      float drag=bBand(q*vec2(91.,32.),px*91.);
      float oxidised=bBand(q*vec2(233.,49.),px*233.);
      float split=bWave(p.x*131.+p.y*72.+drag*.24);
      float drift=1.-smoothstep(.0,.174,abs(drag));
      float blades=sin(bedding*27.91)*bFade(px,.031);
      float ridges=split*.26+.37*blades+.36*oxidised;
      return vec3(.5*drag+.42*oxidised+.45*split,drift,ridges);
    }
    vec3 raisedSeam(vec2 p,float px,float seed) {
      float oil=noise2(vec2(p.x*6.6,p.y*5.2)+seed);
      float draw=bBand(p*vec2(27.,268.)+seed,px*268.);
      float scratches=bWave(p.y*1197.+draw*.27+oil);
      float bend=bWave(p.y*15.14+.11*oil);
      float roll=step(.71,oil)*.3+.7;
      return vec3(.068*bend+.26*draw+.32*scratches,roll,
         .47*(oil-.5)+bend*.12+.066*scratches+.19*draw);
    }
  `;
  const rain=/* glsl */`
    // Local x follows water downhill, z follows the eave. The linear gradient
    // of every pan or shingle is carried around its bevel in object space.
    vec2 p=vCut.xz*vDims.xz*.5;
    float stamp=vDims.w;
    float px=bMetres(P);
    vec3 key=bScatter(vec2(stamp,10.),.037);
    float slate=1.-step(1.5,vMark.x);
    float age=vMark.y;
    float gap=max(.0,min((1.-abs(vCut.x))*vDims.x,(1.-abs(vCut.z))*vDims.z)*.5);
    float border=1.-smoothstep(.0006,.016+px*.43,gap);
    float cut=sat(.36+.64*vCut.y);
    vec3 slateInk=linearRGB(vInk)*(.75+.5*key.y)*mix(vec3(.84,.961,1.04),vec3(1.09,.981,.92),key.x);
    vec3 metalInk=linearRGB(vInk)*(.79+.37*key.x);
    vec3 base=mix(metalInk,slateInk,slate);
    float h=.0;
    if(bAdd(1)) {
      s.albedo=base*mix(.66,1.,cut);
      s.rough=mix(.402,.642,slate);
      s.metal=(1.-slate)*.48;
      s.ao=1.-.263*border;
    }
    bRead(1,vec3(.17+.48*key.x,key.y,border));
    vec3 mineral=erodedSlate(p,px,stamp);
    vec3 strip=raisedSeam(p,px,stamp);
    vec3 strata=mix(strip,mineral,slate);
    if(bAdd(2)) {
      s.albedo*=1.+.27*strata.x;
      s.rough+=.091*strata.y;
      h+=strata.z*mix(.00146,.00217,slate);
    }
    bRead(2,vec3(.47)+strata*.51);
    vec2 uv=(p+vec2(2.01,-1.116)*stamp)*mix(vec2(99.,79.),vec2(299.,413.),slate);
    vec3 flecks=sheetSample(uv,px*mix(99.,413.,slate),stamp);
    float crystal=smoothstep(.22,.456,flecks.x);
    float edge=flecks.y;
    if(bAdd(3)) {
      s.albedo*=1.+.3*flecks.x+.138*edge;
      s.rough=mix(s.rough,.193,crystal*.61);
      h+=.00029*(flecks.z-edge*.53);
      s.metal+=crystal*slate*.126;
    }
    bRead(3,vec3(.46+flecks.x,edge,crystal));
    float narrow=splitLine(p,px,stamp);
    float roughEdge=bBand(p*98.+stamp,px*98.);
    float lifting=smoothstep(.312,.812,roughEdge*.341+age*.46+border*.397);
    float split=max(narrow*.72*age,lifting*(.3+.6*narrow));
    if(bAdd(4)) {
      vec3 bare=mix(vec3(.31,.324,.357),vec3(.026,.031,.043),slate);
      s.albedo=mix(s.albedo,bare,split);
      h+=.00091*lifting-.00149*split;
      s.rough+=split*.17;
    }
    bRead(4,vec3(narrow,lifting,split));
    float leach=fbm2((p+stamp)*vec2(8.41,52.44));
    float mossSeed=noise2((p+stamp)*61.);
    float lichen=smoothstep(.74,.892,.43*leach+.439*mossSeed+.329*border+.157*age);
    float corrosion=smoothstep(.613,.845,.83*leach+.33*split+.233*age);
    float breakIn=mix(corrosion,lichen,slate);
    vec3 film=mix(vec3(.139,.054,.018),vec3(.138,.153,.063),slate);
    if(bAdd(5)) {
      s.albedo=mix(s.albedo,film,breakIn*.92);
      s.metal*=1.-breakIn;
      s.rough=mix(s.rough,.86,breakIn);
      h+=.00094*breakIn*(1.+strata.z);
    }
    bRead(5,vec3(corrosion,lichen,breakIn));
    float lap=1.-smoothstep(.003,.052,(vCut.x+1.)*vDims.x*.5);
    float crease=1.-smoothstep(.005,.065,(1.-abs(vCut.z))*vDims.z*.5);
    float joint=mix(crease,lap,slate);
    float damp=sat(.63*joint+.48*smoothstep(.51,.79,leach)+.13*strata.y);
    if(bAdd(6)) {
      s.albedo*=1.-.37*damp;
      s.rough=mix(s.rough,.321,damp*.83);
      s.ao*=1.-.23*joint;
      s.coat=damp*.37;
      s.coatRough=.132;
    }
    bRead(6,vec3(joint,.51*damp,damp));
    float melt=fbm2(p*vec2(52.,366.)+stamp);
    float wet=smoothstep(.63,.864,melt+.183*border+.16*strata.x)*bFade(px,.013);
    if(bAdd(7)) {
      s.coat=mix(s.coat,.929,wet);
      s.coatRough=mix(s.coatRough,.068,wet);
      s.albedo+=wet*vec3(.031,.047,.067);
      h+=.0011*wet;
    }
    bRead(7,vec3(.12*melt,wet,melt));
    float seam=1.-smoothstep(.02,.114,gap);
    float powder=smoothstep(.724,1.08,.74*mossSeed+.276*seam+.19*leach+.183*joint);
    powder*=sat(.54+.62*s.Ng.y);
    if(bAdd(8)) {
      s.albedo=mix(s.albedo,vec3(.786,.83,.87)*(.95+.14*flecks.x),powder);
      s.rough=mix(s.rough,.549,powder);
      s.coat*=1.-.68*powder;
      s.metal*=1.-.86*powder;
      s.trans=powder*.26;
      s.transColor=vec3(.154,.223,.327);
      h+=.00543*powder;
    }
    bRead(8,vec3(.43*seam,powder,powder*1.12));
    s.N=bHeight(P,s.Ng,h,.372);
  `;
  Built.sheeting=()=>Built.stock({name:'Cleft slates and standing seams',study:'roofing',
    fragmentPars:Built.prelude+minerals,surface:rain});
})();
