// Cut wood by the woodshed and hard-dried stockfish at the fish flakes.
// Billet: 1 heart / native cambium, 2 eccentric rings, 3 pores and radial rays,
//         4 traverse of saw, 5 drying checks, 6 bark plates, 7 pale flecks,
//         8 lichen and stains, 9 loose fibres, 10 frost, 11 thin water grease.
// Fish:   1 warm interior and tanned skin, 2 darker spine, 3 wrinkled flank,
//         4 exposed ribs, 5 scales, 6 longitudinal split, 7 congealed oils,
//         8 salt efflorescence, 9 windward hoar, 10 translucent edges.
((Q)=>{
  const bark=/* glsl */`
    vec2 ringSaw(vec2 q,float radius,float seed,float px) {
      vec2 centre=.25*(bScatter(vec2(4.37,seed),21.61).xy-.5);
      vec2 uv=(q-centre)*radius;
      float r=length(uv*vec2(.891,1.12));
      float eccentric=.213*bBand(uv*32.+seed,px*32.);
      float chisel=.097*bBand(uv*76.+seed,px*76.);
      float growth=r*329.+eccentric+chisel+seed;
      float rays=atan(uv.y,uv.x);
      float late=bWave(growth);
      float radial=bWave(rays/TAU*49.+.157*bWave(r*56.));
      float narrow=bWave(growth*2.+.18*late)*.36;
      return vec2(late+narrow,radial);
    }
    float radialSplit(vec2 q,float radius,float seed,float px) {
      float split=.0;
      for(int i=0;i<7;i++){
        vec3 rng=bScatter(vec2(float(i),seed),seed+.196);
        float a=(float(i)+.66*rng.x)*TAU/7.;
        vec2 axis=vec2(cos(a),sin(a));
        vec2 cs=vec2(dot(q,axis),dot(q,vec2(axis.y,-axis.x)))*radius;
        float deflect=.00081*bBand(cs*98.+seed,px*98.);
        float reach=(.174+.62*rng.y)*radius;
        float taper=smoothstep(reach*.8,reach+.013,cs.x);
        float cut=abs(cs.y+deflect)-(.00021+.00072*rng.z)*taper;
        float lip=bCoverage(cut,px)*taper;
        split=max(split,lip);
      }
      return split;
    }
    vec3 cortical(vec2 uv,float px,float seed) {
      vec2 size=vec2(.012,.034);
      vec2 p=uv/size;
      p.x+=.36*bBand(uv*23.+seed,px*23.);
      p.y+=.239*bBand(uv*17.-seed,px*17.);
      vec3 sites=vec3(2.,3.,0.);
      for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
        vec2 k=vec2(float(x),float(y));
        vec3 type=bScatter(floor(p)+k,seed);
        vec2 v=k+.216+.568*type.xy-fract(p);
        float d=abs(v.x)+.56*abs(v.y);
        if(d<sites.x)sites=vec3(d,sites.x,type.z);
        else sites.y=min(sites.y,d);
      }
      float edge=bCoverage(sites.y-sites.x-.089,px/size.x);
      return vec3(edge,sites.x,sites.z)*bFade(px,size.x);
    }
  `;
  const billet=/* glsl */`
    float seed=vDims.w;
    float px=bMetres(P);
    float radius=max(.008,vMark.w);
    float crossCut=1.-step(1.5,vMark.x);
    vec2 q=vCut.xy;
    float edge=length(q);
    vec2 disc=q*radius;
    vec2 peel=vUv*vec2(TAU*radius,vDims.z);
    vec2 patchUV=mix(peel,disc,crossCut);
    float n=bBand(patchUV*74.+seed,px*74.);
    float cells=bBand(patchUV*419.-seed,px*419.);
    float pore=bBand(patchUV*1117.+seed*.472,px*1117.);
    float heart=(1.-smoothstep(.153,.862,edge+.14*n))*crossCut;
    float cambium=smoothstep(.847,.993,edge+.04*n)*crossCut;
    vec3 timber=linearRGB(vInk);
    vec3 dye=timber*(vec3(1.)-heart*vec3(.084,.25,.359));
    dye=mix(dye,vec3(.226,.146,.078),cambium*.674);
    float h=0.;
    s.albedo=vec3(.176);
    s.rough=.79;
    if(bAdd(1))s.albedo=dye;
    bRead(1,dye);
    vec2 rings=ringSaw(q,radius,seed,px)*crossCut;
    if(bAdd(2)){
      s.albedo*=1.+.173*rings.x;
      h+=.000114*rings.x;
    }
    bRead(2,vec3(.54+.43*rings.x,.376+.32*rings.x,.216+.107*rings.x));
    float rays=rings.y*.51+cells*.43+pore*.7;
    float dent=smoothstep(.469,.698,rays)*crossCut;
    if(bAdd(3)){
      s.albedo*=1.-.47*dent+.057*rays;
      h-=.000217*dent;
    }
    bRead(3,vec3(dent,.45+.33*rays,.47+.324*cells));
    float drag=bWave(1191.*(disc.x+.43*disc.y+.113*dot(disc,disc))+.157*cells);
    float saw=bWave(184.*(disc.x-disc.y*.192)+.274*n);
    if(bAdd(4)) {
      h+=crossCut*(.000071*drag+.000123*saw);
      s.albedo*=1.+crossCut*(.136*drag-.047*saw);
    }
    bRead(4,vec3(.48+.45*drag,.46+.423*saw,.48+.476*drag));
    float checks=radialSplit(q,radius,seed,px)*crossCut;
    if(bAdd(5)){
      h-=.00217*checks;
      s.ao*=1.-.739*checks;
      s.albedo*=1.-.611*checks;
    }
    bRead(5,vec3(checks));
    vec3 cracks=cortical(peel,px,seed)*(1.-crossCut);
    if(bAdd(6)){
      s.albedo*=1.-.57*cracks.x-.14*cracks.y+.38*(cracks.z-.5)*(1.-crossCut);
      h-=.0048*cracks.x+.002*cracks.y;
      s.ao*=1.-.38*cracks.x;
    }
    bRead(6,cracks);
    float flake=smoothstep(.46,.79,n+.26*cells+.151*cracks.x)*(1.-crossCut);
    if(bAdd(7)){
      s.albedo=mix(s.albedo,vec3(.377,.324,.251),flake*.77);
      h+=.00073*flake;
    }
    bRead(7,vec3(flake));
    float moss=smoothstep(.23,.62,bBand(patchUV*29.+seed*.25,px*29.)+.271*n+.263*cells);
    moss*=1.-.869*crossCut;
    if(bAdd(8)){
      s.albedo=mix(s.albedo,vec3(.152,.177,.094),moss);
      h+=.00121*moss;
    }
    bRead(8,vec3(.7,1.,.16)*moss);
    float hairs=smoothstep(.259,.813,cells+.48*pore);
    float grazing=pow(1.-sat(dot(V,s.Ng)),4.);
    if(bAdd(9)){
      s.emissive+=vec3(.047,.043,.038)*grazing*(.46+hairs);
      h+=.00042*hairs;
    }
    bRead(9,vec3(hairs,grazing,.54+.43*pore));
    float rime=smoothstep(.454,.83,.272+.62*s.Ng.y+.391*n+.461*cells-.13*crossCut);
    if(bAdd(10)){
      s.albedo=mix(s.albedo,vec3(.718,.807,.859),rime*.716);
      s.trans=.163*rime;
      s.transColor=vec3(.517,.79,.978);
      h+=.00127*rime;
    }
    bRead(10,vec3(rime));
    float wet=smoothstep(.029,.739,-.391*n+.057*pore+.25*cambium+.37*checks);
    if(bAdd(11)){
      s.albedo*=1.-.23*wet;
      s.coat=.49*wet;
      s.coatRough=.227-.092*wet;
      s.rough-=.283*wet;
    }
    bRead(11,vec3(wet));
    s.N=bHeight(P,s.Ng,h,.412);
    s.wrap=.073;
  `;
  const fish=/* glsl */`
    float px=bMetres(P);
    float key=vDims.w;
    vec2 width=vDims.xy;
    vec2 p=vUv*width*vec2(2.67,1.);
    float n=bBand(p*25.+key,px*25.);
    float coarse=bBand(p*112.-key,px*112.);
    float minute=bBand(p*681.+key,px*681.);
    float scaleMask=1.-step(1.5,vMark.x);
    vec3 skin=linearRGB(vInk)*(.72+.42*vUv.y+.092*n);
    s.albedo=bAdd(1)?skin:vec3(.164);
    s.rough=.642;
    bRead(1,skin);
    float edge=vCut.x;
    float spine=smoothstep(.46,.968,-vCut.z+.103*n)*scaleMask;
    float h=.0;
    if(bAdd(2)){
      s.albedo*=1.-spine*vec3(.693,.588,.355);
      h+=.0023*spine;
    }
    bRead(2,vec3(spine,spine,.72*spine));
    float shrink=bWave(p.x*127.+.316*n+.07*bWave(p.y*9.));
    float crease=smoothstep(.23,.71,shrink+.13*coarse);
    if(bAdd(3)){
      s.albedo*=1.-.24*crease;
      h+=.00091*shrink;
      s.ao*=1.-.441*crease;
    }
    bRead(3,vec3(crease,.48+.39*shrink,.5+.41*n));
    float ribs=bWave(47.*p.y-1.21*edge+.161*n);
    float exposed=1.-smoothstep(.214,.737,vUv.y);
    float arches=exposed*smoothstep(.06,.79,ribs+.123*coarse);
    if(bAdd(4)){
      s.albedo=mix(s.albedo,vec3(.587,.489,.251),arches*.339);
      h+=arches*.00121;
    }
    bRead(4,vec3(arches,exposed,.45+.38*ribs));
    vec2 cell=p/vec2(.0031,.00264);
    cell.x+=.5*mod(floor(cell.y),2.);
    vec3 sampleCell=bScatter(floor(cell),key);
    vec2 centre=fract(cell)-.5;
    float rim=length(centre*vec2(.99,.87))-.452;
    float scales=bSoft(rim,.063,px/.0027)*scaleMask*bFade(px,.0031);
    if(bAdd(5)){
      h+=scales*.00021;
      s.albedo*=1.+.26*scales;
      s.F0+=.093*scales;
    }
    bRead(5,vec3(scales,scales*sampleCell.y,.37+.54*scales));
    float gap=bSoft(edge+.036*coarse,.14,px/.05)*step(.0,vCut.z)*exposed;
    if(bAdd(6)){
      s.ao*=1.-.56*gap;
      s.albedo*=1.-.441*gap;
      h-=.0021*gap;
    }
    bRead(6,vec3(gap));
    float oil=smoothstep(.19,.718,.51*n-.26*coarse+.45*spine);
    if(bAdd(7)){
      s.coat=.29+.41*oil;
      s.coatRough=.221-.077*oil;
      s.albedo*=1.-oil*vec3(.147,.216,.291);
    }
    bRead(7,vec3(oil));
    float salt=smoothstep(.45,.972,.593*coarse+.517*minute+.27*exposed);
    if(bAdd(8)){
      s.albedo=mix(s.albedo,vec3(.689,.636,.521),salt*.694);
      h+=salt*.000691;
      s.rough+=.197*salt;
    }
    bRead(8,vec3(salt));
    float hoar=smoothstep(.411,.739,s.Ng.y*.581+.46*s.Ng.z+.28*minute+.144*coarse);
    if(bAdd(9)){
      s.albedo=mix(s.albedo,vec3(.81,.84,.864),hoar*.721);
      h+=.00128*hoar;
    }
    bRead(9,vec3(hoar));
    float clear=smoothstep(.443,.981,abs(edge)+.207*n);
    if(bAdd(10)){
      s.trans=.32*clear;
      s.transColor=vec3(.754,.536,.248);
      s.wrap+=.219*clear;
    }
    bRead(10,vec3(clear,.56*clear,.27*clear));
    s.N=bHeight(P,s.Ng,h,.426);
  `;
  Q.materials=()=>{
    Built.materials.billet=Built.stock({name:'Cordwood and cut alder',
      study:'billet',fragmentPars:Built.prelude+bark,surface:billet});
    Built.materials.fish=Built.stock({name:'Wind-hardened fish',
      study:'fish',fragmentPars:Built.prelude,surface:fish});
    if(!Built.materials.tow)Built.Sled.finishes();
  };
})(Built.quay);
