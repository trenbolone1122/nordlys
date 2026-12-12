// Ironwork and brass furniture.
// 1 Alloy underlayer; 2 casting sand, hammer marks and machining lines;
// 3 stove black or zinc over iron; 4 wear through to polished metal; 5 creeping
// oxide, pin rust and verdigris; 6 directional abrasion and scuffs; 7 meltwater
// beads, runnels and frozen drips; 8 rime and snow; 9 anisotropic moon glints.
// Lamp: an incandescent wound mantle inside four blown panes. The panes are
// not alpha cards. Each ray is transmitted through a slab and reprojected to
// the lit mantle, mullion, snow or sky that lies behind the glass.
(() => {
  const metal=/* glsl */`
    struct Casting {
      float px;
      float brass;
      float zinc;
      float scuff;
      float polish;
      float wear;
      float edge;
      float form;
      float height;
      vec2 m;
      vec3 seed;
    };
    Casting foundry(vec3 P) {
      Casting c;
      c.px=bMetres(P);
      c.brass=1.-step(.35,min(abs(vMark.x-2.),abs(vMark.x-4.)));
      c.zinc=1.-step(.35,abs(vMark.x-3.));
      c.scuff=step(3.8,vMark.x);
      c.polish=sat(c.brass*.89+c.zinc*.32);
      c.wear=clamp(vMark.y,.09,1.24);
      vec3 dist=(vec3(1.)-abs(vCut))*vDims.xyz*.5;
      c.edge=clamp(min(max(dist.x,dist.y),min(max(dist.x,dist.z),max(dist.y,dist.z))),0.,1.);
      c.form=vDims.w;
      c.seed=bScatter(vec2(c.form,18.),15.7);
      c.height=P.y-vMark.z;
      // A turned spindle's U is angular; on flat stock use actual lengths
      // through the cut so scratches remain the right size on a narrow return.
      vec2 a=vCut.xy*vDims.xy*.5;
      vec2 b=vCut.zy*vDims.zy*.5;
      float x=step(.96,abs(vCut.x))*(1.-step(.96,abs(vCut.z)));
      vec2 q=mix(a,b,x);
      if(abs(vCut.y)>.991 && abs(vCut.z)<.991) q=vCut.xz*vDims.xz*.5;
      if(abs(vDims.x-vDims.z)<.0001 && vDims.y>vDims.x*.7)
        q=vUv*vec2(PI*vDims.x,vDims.y);
      c.m=q;
      return c;
    }
    vec3 abrasions(vec2 m,float px,vec2 cell,float seed) {
      vec2 id=floor(m/cell);
      vec3 trials=bScatter(id,seed);
      vec2 q=(fract(m/cell)-.5)*cell;
      vec2 p=vec2(cell.x*(.12+.32*trials.x),(.5-trials.y)*cell.y*.22);
      float d=bSegment(q,-p,p);
      float r=.00018+.00061*trials.x;
      float line=bCoverage(d-r,px)*bFade(px,cell.y*.52);
      float rim=bSoft(d-r*1.7,r*.46,px)*bFade(px,cell.y*.38);
      return vec3(line,rim,trials.z*line)*smoothstep(.16,.61,trials.z);
    }
    vec2 coldDrops(vec2 m,float px,float seed) {
      const vec2 h=vec2(.008,.014);
      vec2 key=floor(m/h);
      vec3 n=bScatter(key,seed);
      vec2 d=fract(m/h)-n.xy*.46-.27;
      vec2 p=d*h;
      float r=.00054+.00122*n.z;
      p.y*=.87-.17*n.z;
      p.x*=1.+.29*max(0.,p.y/r);
      float radius=length(p);
      float drop=bCoverage(radius-r,px);
      float shell=sqrt(max(0.,r*r-radius*radius));
      float frost=smoothstep(.51,.83,n.z)*bFade(px,.0032);
      return frost*vec2(drop,shell);
    }
    float longLobe(vec3 unitN,vec3 V,float fine,float rough) {
      vec3 A=abs(unitN.y)>.867 ? vec3(.0,.0,-1.) : vec3(.0,1.,.0);
      vec3 T=normalize(cross(A,unitN));
      vec3 B=cross(unitN,T);
      vec3 H=normalize(V+uMoon);
      float height=sat(dot(H,unitN));
      float power=-(sq(dot(T,H)/rough)+sq(dot(B,H)/fine))/max(.004,sq(height));
      return exp(power)*sat(dot(unitN,uMoon))*smoothstep(.022,.13,height);
    }
  `;
  const oxide=/* glsl */`
    Casting c=foundry(P);
    vec3 iron=vec3(.468,.496,.544)*(.79+.18*c.seed.x);
    vec3 yellow=vec3(.847,.574,.229)*(.81+.162*c.seed.x);
    vec3 alloy=mix(iron,yellow,c.brass);
    alloy=mix(alloy,vec3(.518,.549,.591),c.zinc);
    float px=c.px;
    vec2 p=c.m;
    vec2 phase=c.seed.xy*19.;
    float fine=bBand(p*1698.+phase,px*1698.);
    float bed=bBand(p*381.+phase,px*381.);
    float coarse=bBand(p*69.+phase,px*69.);
    float height=.0;
    s.albedo=bAdd(1)?alloy:vec3(.2);
    s.metal=.93;
    s.rough=.341;
    bRead(1,alloy);
    // Sand castings have much coarser texture than the collars turned on a
    // lathe. Broad negative dimples survive when the individual marks do not.
    float impact=pow(abs(coarse),2.4);
    float hammer=clamp(.6*bed+.3*fine-.99*impact,-1.,1.);
    float turn=bWave(p.y*1214.+.21*coarse+.17*c.form);
    float witness=mix(hammer,turn,c.polish);
    if(bAdd(2)) {
      s.albedo*=1.+.157*witness;
      height+=mix(.000241,.000062,c.polish)*witness;
      s.rough+=.055*hammer+.087*impact;
    }
    bRead(2,vec3(.44+.38*hammer,.36+.24*turn,.44+.37*witness));
    float distance=c.edge;
    float rim=1.-smoothstep(.00015,.0088+px*.45,distance);
    float bloom=fbm2(p*24.+phase);
    float enamel=1.-c.brass;
    float stripe=bBand(p*vec2(73.,7.)+phase,px*73.);
    vec3 black=linearRGB(vInk)*(.77+.29*bloom+.17*stripe);
    // Zinc grows rosettes on cooling. A jittered set of platelets changes
    // reflectance independently of the underlying casting shape.
    vec2 key=floor((p+phase)*116.);
    vec3 petals=bScatter(key,c.form+1.1);
    float flake=(petals.y-.5)*bFade(px,.0086);
    vec3 protection=mix(black,vec3(.339,.372,.398)*(.96+.42*flake),c.zinc);
    if(bAdd(3)) {
      s.albedo=mix(s.albedo,protection,enamel);
      s.metal=mix(s.metal,.093+.64*c.zinc,enamel);
      s.coat=.204*enamel*(1.-c.zinc);
      s.coatRough=.271;
      s.rough+=.148*enamel-.116*c.polish;
      height+=enamel*(.000107*bed+.00023*stripe+.00006*flake);
    }
    bRead(3,vec3(bloom,.385+stripe*.34,.52+flake*.69)*enamel);
    float breach=smoothstep(.58,.872,.311*rim+.601*bloom+.28*c.wear+.17*bed);
    float grip=1.-smoothstep(.0,.049+px*.5,abs(p.y));
    float worn=sat(breach+.71*c.brass*grip+.129*c.scuff);
    if(bAdd(4)) {
      s.albedo=mix(s.albedo,alloy,worn);
      s.rough=mix(s.rough,.194+.043*bed,worn);
      s.metal=mix(s.metal,.961,worn);
      s.coat*=1.-worn;
      height-=worn*.00034;
    }
    bRead(4,vec3(rim*.71,worn,grip*.37));
    float creep=smoothstep(.561,.812,.5*bloom+.256*rim+.155*bed+.184*c.wear+.171*coarse);
    float island=smoothstep(.311,.704,.34*coarse+.29*fine+.56*bed);
    float rust=sat(creep+island*.45*c.wear)*(1.-.671*worn);
    float streak=fbm2(vec2(P.x+P.z*.38,P.y*.158)*82.);
    float dip=(1.-smoothstep(.05,.422,c.height))*smoothstep(.43,.72,streak);
    vec3 red=mix(vec3(.079,.031,.016),vec3(.261,.083,.027),streak);
    vec3 green=mix(vec3(.026,.089,.056),vec3(.078,.173,.114),bloom);
    vec3 patina=mix(red,green,c.brass);
    rust=sat(rust+dip*.36)*(1.-.46*c.zinc);
    if(bAdd(5)) {
      s.albedo=mix(s.albedo,patina,rust);
      s.metal*=1.-.89*rust;
      s.rough=mix(s.rough,.833,rust);
      height+=.00052*rust*(1.+.327*bed);
    }
    bRead(5,vec3(rust*(1.-c.brass),c.brass*rust,island));
    mat2 r=mat2(.867,.498,-.498,.867);
    vec3 a=abrasions(p,px,vec2(.026,.007),c.form+6.);
    vec3 b=abrasions(r*p,px,vec2(.042,.011),c.form+13.);
    vec3 slashes=max(a,b)*(.226+.33*c.wear+.443*c.scuff);
    if(bAdd(6)) {
      s.albedo=mix(s.albedo,alloy*1.12,sat(slashes.x+.33*slashes.y));
      s.metal=mix(s.metal,1.,slashes.z);
      height+=.00019*slashes.y-.00039*slashes.x;
    }
    bRead(6,slashes*2.94);
    vec2 drops=coldDrops(p,px,c.form);
    float wet=sat(drops.x+.446*smoothstep(.665,.834,streak+.127*coarse));
    if(bAdd(7)) {
      s.coat=mix(s.coat,.96,wet);
      s.coatRough=mix(s.coatRough,.063,wet);
      s.rough=mix(s.rough,.153,wet);
      s.albedo*=1.-.31*wet;
      height+=drops.y;
    }
    bRead(7,vec3(wet,drops.x,drops.y*810.));
    float upward=sat(.41+.59*s.Ng.y);
    float wind=sat(dot(s.Ng,normalize(vec3(-.91,.331,.646))));
    float collection=.266*wind+.508*upward+.145*c.wear;
    float rime=smoothstep(.841,1.123,collection+.6*bloom+.16*bed+.16*fine);
    rime*=1.-.6*c.brass;
    if(bAdd(8)) {
      vec3 grain=vec3(.68,.741,.81)*(.96+.159*fine);
      s.albedo=mix(s.albedo,grain,rime);
      s.metal*=1.-rime;
      s.rough=mix(s.rough,.593,rime);
      s.coat*=1.-.71*rime;
      height+=.00276*rime;
      s.transColor=vec3(.107,.18,.31);
      s.trans=.34*rime;
    }
    bRead(8,vec3(rime,rime,dip+.56*rime));
    s.N=bHeight(P,s.Ng,height,.337);
    float glint=longLobe(s.N,V,.032+.037*s.rough,.218)*s.metal;
    float visibility=moonShadow(P,s.Ng);
    if(bAdd(9)) {
      s.emissive+=uMoonColor*alloy*glint*visibility*2.64;
      s.rough=clamp(s.rough,.115,.92);
    }
    bRead(9,vec3(glint*4.)+vec3(.12*s.metal));
  `;
  const enclosure=/* glsl */`
    vec4 lampTransfer(vec3 P,vec3 V,vec3 normal,float path,float distortion) {
      vec3 d=refract(-V,normal,1./1.518);
      vec2 origin=gl_FragCoord.xy/uRes;
      vec4 behind=textureLod(uRefract,origin,0.);
      // Interface separation is real optical path through 3.8 mm of blown
      // glass. Back face waviness leaves a small net angular deflection.
      vec3 shift=P+d*(path/max(.13,-dot(d,normal)));
      vec3 back=normalize(normal+(normal-vN)*.46);
      vec3 ray=refract(d,back,1.518);
      vec3 eye=(viewMatrix*vec4(shift,1.)).xyz;
      vec3 viewRay=mat3(viewMatrix)*ray;
      float travel=min(.49,max(.004,(behind.a+eye.z)/max(.1,-viewRay.z)));
      vec4 mapped=projectionMatrix*vec4(eye+viewRay*travel,1.);
      vec2 hit=mapped.xy/(2.*mapped.w)+.5;
      vec2 sampleAt=clamp(mix(origin,hit,distortion),.001,.999);
      vec4 reached=textureLod(uRefract,sampleAt,0.);
      float front=step(-eye.z-.007,reached.a);
      return mix(behind,reached,front);
    }
  `;
  const blown=/* glsl */`
    vec2 q=vUv-.5;
    float px=bMetres(P);
    vec2 edges=.5-abs(q);
    float frame=min(edges.x,edges.y);
    vec2 dim=vDims.xy;
    vec2 p=q*dim;
    float x=vDims.w;
    vec2 pivot=vec2(x,1.31*x);
    float line=bWave(p.y*134.+.24*bBand(p*21.+pivot,px*21.));
    float drawn=bBand(p*vec2(57.,12.)+pivot,px*57.);
    float lump=bBand(p*vec2(18.,9.)+pivot,px*18.);
    float elevation=.000155*drawn+.000322*lump+.000044*line;
    vec3 n=bHeight(P,s.Ng,elevation,.157);
    float nv=sat(dot(n,V));
    float shell=.0038+.00054*lump;
    vec3 through=lampTransfer(P,V,n,shell,bAdd(2)?1.:0.).rgb;
    vec3 absorption=exp(-vec3(7.1,4.6,17.)*shell/max(.33,nv));
    float penumbra=smoothstep(.0,.076,frame);
    vec3 flux=linearRGB(vInk)*vMark.w;
    vec3 col=bAdd(1)?through*absorption*(.71+.29*penumbra):vec3(.0);
    bRead(1,through);
    bRead(2,vec3(.5+.41*drawn,.5+.44*line,.5+.4*lump));
    float scattering=.111+vMark.y;
    float beam=exp(-dot(q*vec2(2.9,1.64),q*vec2(2.9,1.64)));
    if(bAdd(3)) col+=flux*(.21*penumbra+.14+beam*.49)*(.95+scattering);
    bRead(3,flux*(.4+.4*beam));
    float rim=nlFifth(1.-nv);
    float reflection=.075+.912*rim;
    vec3 R=reflect(-V,n);
    vec3 env=bSkyReflection(R,.068+vMark.y);
    vec3 f=nlFresnel(vec3(.046),nv);
    if(bAdd(4)) col=mix(col,env,reflection)+flux*f*.28;
    bRead(4,env*reflection+.11*f);
    vec2 cells=p*369.+pivot;
    vec3 seed=bScatter(floor(cells),x+.464);
    vec2 offset=fract(cells)-.27-.46*seed.xy;
    float radius=.113+.109*seed.x;
    float eye=bCoverage(length(offset)-radius,px*369.);
    float bubble=eye*step(.932,seed.z)*bFade(px,.00271);
    if(bAdd(5)) col=mix(col,col*.581+env*.623,bubble);
    bRead(5,vec3(bubble));
    float cloud=fbm2((p+pivot)*51.);
    float edge=(1.-smoothstep(.0,.18,frame))*(.36+.64*cloud);
    float frost=smoothstep(.42,.78,edge+.097*drawn+.07*line);
    float salt=smoothstep(.681,.811,cloud)*smoothstep(.19,.36,q.y);
    float veil=sat(frost+.33*salt);
    if(bAdd(6)) {
      vec3 lit=vec3(.181,.204,.253)+flux*(.68+.178*drawn);
      col=mix(col,lit,veil);
    }
    bRead(6,vec3(edge,veil,frost));
    s.emissive=max(col,vec3(.0));
  `;
  const emitter=/* glsl */`
    float NV=sat(dot(s.Ng,V));
    float meridian=sin(vUv.y*PI);
    float core=pow(max(.00001,meridian),.56);
    float glassEdge=smoothstep(.041,.64,NV);
    float grain=bWave(31.*vUv.y+.74*vUv.x);
    float gauze=bWave(87.*vUv.x+14.*vUv.y);
    float fine=bWave(71.*vUv.x-14.*vUv.y);
    float ribs=.51+.49*grain;
    float mesh=.5+.25*(fine+gauze);
    float halo=smoothstep(.039,.689,core);
    vec3 light=linearRGB(vInk)*vMark.w;
    vec3 hot=mix(light*.54,light*1.32,glassEdge*core);
    if(bAdd(1)) s.emissive=hot;
    bRead(1,vec3(core,glassEdge,halo));
    if(bAdd(2)) s.emissive+=vec3(1.,.76,.338)*ribs*core*.554;
    bRead(2,vec3(ribs));
    if(bAdd(3)) s.emissive*=.877+.246*mesh;
    bRead(3,vec3(mesh));
    float yellow=halo*glassEdge;
    if(bAdd(4)) s.emissive+=vec3(1.33,1.16,.603)*yellow;
    bRead(4,vec3(yellow));
  `;
  Built.foundry=()=>{
    Built.materials.iron=Built.stock({name:'Weathered forged iron and polished brass',
      study:'iron',fragmentPars:Built.prelude+metal,surface:oxide});
    Built.materials.glass=Built.stock({name:'Blown lantern panels',
      study:'lamp-glass',fragmentPars:Built.prelude+enclosure,surface:blown,
      refract:true,unlit:true,cast:false,haze:false});
    Built.materials.wick=Built.stock({name:'Incandescent mantle',
      study:'mantle',fragmentPars:Built.prelude,surface:emitter,unlit:true,cast:false});
  };
})();
