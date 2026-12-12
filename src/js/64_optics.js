// Sled optics. Clear thermoplastic: 1 transmitted radiance 2 two-interface
// shift 3 tint and dispersion 4 hair scratches 5 flow ripples 6 crystalline
// edges 7 reflected sky and moon 8 inner reflection 9 local highlights
// 10 roll stretch and differential curvature 11 the two tinted returns.
// Head / tail: 1 curved transmission 2 moulded ribs 3 tint 4 projector fan
// 5 internal ghost 6 shell reflection 7 edge rime 8 diffuser. Front only:
// 9 two parabolic exit pupils 10 trapped flux leaking at prism shoulders
// 11 teeth of the amber cheek guide. The stop lamp has neither projectors
// nor a separate guide behind the mould.
// Beads: 1 substrate 2 entry 3 internal chord 4 exit 5 meniscus 6 specular.
// Emitters: 1 lamp dye 2 aperture 3 filament and diffuser 4 grazing halo.
// Refrozen slush: 1 full crystalline core (17_ice), 2 capillary ribs,
// 3 rail-relative ice chord, 4 exit and trapped return, 5 compressed air,
// 6 sheared firn veil, 7 wet sky reflection, 8 lunar and lamp caustics.
((S)=>{
  const tracer=/* glsl */`
    vec2 sledUV(vec3 P) {
      vec4 q=projectionMatrix*viewMatrix*vec4(P,1.);
      return q.xy/max(.00001,q.w)*.5+.5;
    }
    float sledHeight(vec3 P) {
      return -(viewMatrix*vec4(P,1.)).z;
    }
    vec4 sledBehind(vec3 P,vec3 ahead,float march,vec3 unshifted) {
      vec2 u=gl_FragCoord.xy/uRes;
      float depth=sledHeight(P);
      float fwd=-(viewMatrix*vec4(ahead,0.)).z;
      float z=textureLod(uRefract,u,0.).a;
      float t=clamp((z-depth)/max(.08,fwd),.0014,march);
      vec2 proj=sledUV(P+t*ahead);
      vec4 first=textureLod(uRefract,proj,0.);
      float correct=clamp((first.a-depth)/max(.08,fwd),.0014,march);
      float ok=smoothstep(.0017,.017,first.a-depth);
      t=mix(t,correct,.83*ok);
      proj=sledUV(P+t*ahead);
      vec4 tap=textureLod(uRefract,proj,0.);
      vec2 border=min(proj,1.-proj);
      float near=smoothstep(.0003,.0111,tap.a-depth);
      float frame=smoothstep(.001,.018,min(border.x,border.y));
      float valid=frame*near*smoothstep(-.01,.21,fwd);
      return vec4(mix(unshifted,tap.rgb,valid),valid);
    }
    vec3 sledReflection(vec3 ray,float rough) {
      vec3 dome=bSkyReflection(ray,rough);
      float ground=1.-smoothstep(-.241,.139,ray.y);
      vec3 bank=vec3(.187,.248,.319)*(.86+.31*ray.x);
      return mix(dome,bank,ground);
    }
    struct Cooling {
      vec3 inside;
      vec3 exitPoint;
      vec3 outside;
      float path;
      float trapped;
      float fr;
    };
    Cooling slab(vec3 P,vec3 V,vec3 N,vec3 reverse,float ior,float d) {
      Cooling lens;
      vec3 enter=refract(-V,N,1./ior);
      lens.inside=enter;
      lens.path=d/max(.134,-dot(enter,N));
      lens.exitPoint=P+enter*lens.path;
      vec3 beyond=refract(enter,reverse,ior);
      lens.trapped=1.-step(.1,length(beyond));
      lens.outside=mix(beyond,-V,lens.trapped);
      float f0=sq((ior-1.)/(ior+1.));
      lens.fr=f0+(1.-f0)*nlFifth(1.-sat(dot(N,V)));
      return lens;
    }
    vec3 screenScrape(vec2 p,float px,vec2 pitch,float key) {
      vec2 cell=floor(p/pitch);
      vec3 noise=bScatter(cell,key);
      vec2 q=(fract(p/pitch)-.5)*pitch;
      vec2 tangent=pitch*vec2(.126+.243*noise.x,(noise.y-.46)*.77);
      q.y+=q.x*q.x*(6.17-12.11*noise.z)-pitch.y*(noise.x-.5)*.311;
      float d=bSegment(q,-tangent,tangent);
      float w=.000059+.000167*noise.x;
      float line=(bCoverage(d-w,px)-bCoverage(d+w,px))*bFade(px,pitch.y);
      float haze=bSoft(d-w*2.14,w*.78,px)*sat(2.36*w/px);
      float fracture=smoothstep(.163,.616,noise2(p*244.+key));
      return vec3(line,haze,line*noise.z)*smoothstep(.557,.88,noise.z)*fracture;
    }
    float screenFeather(vec2 m,float edge,float px,float key) {
      vec2 q=m*vec2(141.,113.);
      vec3 root=bScatter(floor(q),key);
      vec2 d=fract(q)-.25-.49*root.xy;
      float angle=atan(d.y,d.x);
      float arm=abs(sin(3.*angle));
      float dist=length(d);
      float radial=dist*(.51+.49*arm);
      float shaft=bCoverage(radial-.157*root.z,px*122.);
      float fin=bSoft(dist*arm,.026,px*111.)*(1.-smoothstep(.18,.38,dist));
      return edge*sat(shaft+fin)*bFade(px,.0077);
    }
  `;
  const shield=/* glsl */`
    float px=bMetres(P);
    float dial=step(1.54,vMark.x);
    float wing=smoothstep(1.18,1.32,vMark.x)*(1.-dial);
    vec2 q=vUv;
    vec2 m=vec2(vObj.x,vObj.y+.31*vObj.z);
    float flow=bBand(m*vec2(29.,8.),px*29.);
    float stain=bBand(m*vec2(87.,12.)+12.,px*87.);
    vec3 a=screenScrape(m+.00327*vec2(stain,flow),px,vec2(.068,.014),.971);
    vec3 b=screenScrape(mat2(.843,.535,-.535,.843)*m+.00216*flow,px,vec2(.083,.023),4.331);
    float hair=sat(a.x+.697*b.x);
    float height=.000216*flow+.000059*stain-.000074*hair;
    // Web marks left by the draw rolls. The inner ply only partly shares
    // their slope: the repolished outer side shifts bright edges differently.
    vec2 draw=m+vec2(.00476*flow,.0012*stain);
    float ripple=bWave(13.1*draw.x-4.34*draw.y+.041*flow);
    float press=bWave(4.63*draw.x+21.19*draw.y+.263*ripple);
    float relief=(.000112*ripple+.000051*press)*(1.-dial);
    if(bAdd(10)) height+=relief;
    vec3 n=bHeight(P,s.Ng,height,.153);
    float core=.00021*flow+.000038*stain;
    if(bAdd(10))core+=.74*relief;
    vec3 back=bHeight(P,s.Ng,core,.071);
    bRead(10,vec3(.47+.46*ripple,.47+.46*press,abs(relief)*5413.));
    vec3 base=textureLod(uRefract,gl_FragCoord.xy/uRes,0.).rgb;
    vec3 col=vec3(0.);
    if(bAdd(1)) col=base;
    bRead(1,base);
    float thick=vMark.z;
    Cooling glass=slab(P,V,n,back,1.585,thick);
    vec3 through=sledBehind(glass.exitPoint,glass.outside,39.,base).rgb;
    if(bAdd(2)) col=through;
    bRead(2,abs(through-base)*4.+vec3(glass.path*7.,.02,glass.trapped));
    vec3 blue=sledBehind(glass.exitPoint,normalize(glass.outside-.0027*n),21.,base).rgb;
    vec3 red=sledBehind(glass.exitPoint,normalize(glass.outside+.0022*n),21.,base).rgb;
    vec3 fire=mix(col,vec3(red.x,col.y,blue.z),.247);
    float foot=(1.-smoothstep(.024,.413,q.y))*(1.-dial);
    vec3 absorb=mix(vec3(51.,27.,33.),vec3(8.,6.,9.),dial);
    vec3 tint=exp(-absorb*glass.path*(1.+2.7*foot));
    if(bAdd(3)) col=tint*fire;
    bRead(3,vec3(1.)-tint+abs(blue-red));
    float scratch=sat(.167*hair+.073*(a.y+b.y));
    if(bAdd(4)) col=mix(col,vec3(.684,.778,.901),scratch);
    bRead(4,vec3(hair,a.y,b.y));
    float smear=fbm2(m*vec2(68.,9.));
    float polish=smoothstep(.404,.808,smear+.119*stain);
    vec3 R=reflect(-V,n);
    vec3 rough=sledReflection(R,.289);
    if(bAdd(5)) col=mix(col,rough,.041*polish);
    bRead(5,vec3(.46+.42*flow,.51+.317*stain,polish));
    // Edge ice advances from the exposed bead around the sheet. Elongated
    // feathers form a second rim around already frozen condensation.
    vec2 f=min(q,1.-q)*mix(vec2(.693,.467),vec2(.197,.27),wing);
    float d=mix(min(f.x,f.y),vUv.y*.091,dial);
    float roots=fbm2(m*vec2(59.,32.)+10.6);
    float reach=.008+.041*roots+.009*stain;
    float edge=(1.-smoothstep(.21*reach,1.69*reach,d))*(1.-.74*dial);
    float arms=screenFeather(m,edge,px,28.);
    float granules=bBand(m*671.,px*671.);
    float veil=sat(edge*(.073+.619*roots+.232*granules)+.683*arms);
    if(bAdd(6)) col=mix(col,vec3(.357,.451,.561)*(1.+.26*granules),veil);
    bRead(6,vec3(edge,arms,veil));
    vec3 env=sledReflection(R,.044+.164*scratch);
    float mirror=sat(.069+glass.fr+.166*foot+.39*glass.trapped);
    if(bAdd(7)) col=mix(col,env,mirror*(1.-.61*veil));
    bRead(7,env*mirror);
    vec3 rear=reflect(glass.inside,back);
    vec3 bounce=refract(rear,-n,1.585);
    vec3 inner=sledReflection(normalize(bounce+.0001*R),.098);
    float ghost=glass.fr*(1.-glass.fr)*(.76-.39*veil);
    if(bAdd(8)) col+=inner*tint*tint*ghost;
    bRead(8,inner*ghost*4.);
    vec3 sun=normalize(uMoon+V);
    float h=pow(sat(dot(sun,n)),1461.);
    vec3 glint=h*uMoonColor*moonShadow(P,n);
    NLFlare lamps=nlGather(P,n,V,.14,vec3(.055));
    if(bAdd(9)) col+=lamps.glint+.073*lamps.direct*veil+glint*.46;
    bRead(9,lamps.glint+glint+veil*(lamps.direct+.084));
    // A sputtered anti-glare layer lies beneath the hard coat. An air gap
    // would double the image: here the metal sees the inside ray, which
    // crosses the front film again after reflection. Split the polarised
    // components rather than adding a tinted picture to the transmitted ray.
    float cosine=abs(dot(glass.inside,back));
    float absorption=exp(-.114/max(.12,cosine));
    vec3 thin=linearRGB(vInk);
    vec3 flux=sledReflection(normalize(bounce+.0001*R),.031+.127*scratch);
    vec3 reflectance=mix(vec3(.042),thin,.894);
    reflectance=mix(reflectance,vec3(.93),nlFifth(1.-cosine));
    vec3 film=wing*reflectance*absorption*(1.-.94*veil)*sq(1.-glass.fr);
    if(bAdd(11)) col=mix(col,flux,film);
    bRead(11,film*flux*4.+wing*thin*.103);
    s.emissive=max(vec3(.0),col);
  `;
  const lens=/* glsl */`
    float px=bMetres(P);
    float tail=step(4.5,vMark.x);
    float bulb=1.-step(.49,abs(vMark.x-4.));
    vec2 q=vUv;
    vec2 p=vObj.xy;
    float coord=mix(p.x,p.y,tail);
    float stripe=bWave(coord*186.);
    float flute=bWave(coord*88.+.179*q.y);
    float h=.000227*stripe+.000747*flute;
    vec3 clearN=bHeight(P,s.Ng,h,.313);
    vec3 n=mix(s.Ng,clearN,1.-bulb);
    vec3 back=normalize(mix(s.Ng,n,.614));
    Cooling glass=slab(P,V,n,back,1.534,vMark.z);
    vec3 base=textureLod(uRefract,gl_FragCoord.xy/uRes,0.).rgb;
    vec3 transmit=sledBehind(glass.exitPoint,glass.outside,.227,base).rgb;
    vec3 col=vec3(.0);
    if(bAdd(1)) col=transmit;
    bRead(1,transmit);
    float rows=bWave(p.y*131.+.007*stripe);
    float ribs=.341*stripe+.493*flute+.166*rows;
    if(bAdd(2)) col*=1.+.182*ribs;
    bRead(2,vec3(.483+.434*stripe,.527+.411*flute,.47+.31*rows));
    vec3 tint=exp(-glass.path*mix(vec3(9.,8.,14.),vec3(8.,291.,448.),tail));
    if(bAdd(3)) col*=tint;
    bRead(3,1.-tint);
    float fr=glass.fr;
    float axis=sat(dot(n,V));
    float center=1.-smoothstep(.273,.573,length((q-.5)*vec2(.81,.68)));
    float beam=center*pow(axis,4.)*(.847+.171*ribs);
    vec3 light=linearRGB(vInk)*vMark.w;
    if(bAdd(4)) col+=light*(.413+.673*beam+.129*ribs);
    bRead(4,light*beam);
    vec3 offset=sledBehind(glass.exitPoint+glass.inside*.003,
      normalize(glass.outside+n*.063),.123,base).rgb;
    float bounce=fr*(1.-fr);
    if(bAdd(5)) col+=bounce*offset*tint;
    bRead(5,bounce*offset*3.);
    vec3 env=sledReflection(reflect(-V,n),.051);
    if(bAdd(6)) col=mix(col,env,fr*.692);
    bRead(6,env*fr*1.48);
    vec2 border=min(q,1.-q);
    float edge=(1.-smoothstep(.003,.121,min(border.x,border.y)))*(1.-bulb);
    float rime=screenFeather(p,edge,px,19.1)+edge*.27;
    if(bAdd(7)) col=mix(col,vec3(.39,.442,.518)+light,rime*.36);
    bRead(7,vec3(edge,rime,rime*tail));
    float dust=bBand(p*498.,px*498.);
    float frost=sat(.141+.147*dust+.17*edge);
    if(bAdd(8)) col+=light*frost+practical(P,n)*rime*.037;
    bRead(8,vec3(frost,.43+.32*dust,center));
    // A projector is concentrated around its own axis. The head's two
    // clear apertures sit BEHIND the fluted cover. Trace back in suspended
    // body coordinates to their exit plane; do not pin two disks to the UV.
    vec3 toEye=normalize(vOpticRay);
    float cover=1.-step(.47,abs(vMark.x-3.));
    float guide=1.-step(.47,abs(vMark.x-2.));
    float facing=sat(-toEye.z);
    float flight=max(0.,-1.218-vObj.z)/max(.16,facing);
    vec2 farSide=p-flight*toEye.xy;
    farSide.x+=.0027*stripe+.0041*flute;
    vec2 offsetL=vec2(abs(farSide.x)-.105,farSide.y-.681);
    float r=length(offsetL);
    float penumbra=max(.0025,.034*(1.-facing)+px);
    float innerDisk=bCoverage(r-.0462,penumbra);
    float outerRing=bSoft(r-.061,.0087,penumbra);
    float rings=bWave(196.*r);
    float spill=exp(-138.*r*r);
    float cone=sat(-.997*toEye.z+.079*toEye.y);
    float oval=innerDisk*(.643+.118*rings)+.344*outerRing+.287*spill;
    float point=cover*oval*smoothstep(.093,.48,facing)*
      (.633+3.4*pow(cone,14.))*(1.+.148*flute);
    if(bAdd(9))col+=vec3(1.,.865,.671)*point;
    bRead(9,vec3(point,innerDisk,outerRing)*cover);
    // Light outside the escape cone travels along the moulded sheet until
    // the face normal changes. Fine ribs and the radiused outer shoulders
    // extract it. The side eye sees this leakage even when the sockets are
    // hidden. It colours the acrylic; it does not open another ground beam.
    float leakAngle=1.-sat(dot(s.Ng,V));
    float bent=abs(p.x)*4.049;
    float lateral=smoothstep(.52,.952,bent);
    float ownFalloff=exp(-9.2*max(0.,abs(p.x)-.163));
    float ribLight=.73+.49*ribs+.31*stripe*stripe;
    float rimPath=1.-smoothstep(.0024,.168,min(border.x,border.y));
    float escaped=cover*ownFalloff*(.253+.797*lateral+.417*leakAngle+
      .828*rimPath+.438*glass.trapped)*ribLight;
    if(bAdd(10))col+=vec3(1.,.809,.569)*escaped;
    bRead(10,vec3(escaped,.49*escaped,.193*escaped));
    // The guide behind the corner is a circular rod with sawcut extraction
    // facets at 6.45 mm pitch, and angularly offset secondary teeth.
    float travel=q.y*vDims.y;
    float tooth=bWave(155.*travel+.182*bWave(q.x*6.));
    float groove=bWave(310.*travel-.231*q.x);
    float pencil=guide*(.794+.421*tooth+.212*groove)*
      (.893+.571*axis+.463*glass.trapped);
    if(bAdd(11))col+=vec3(1.,.533,.116)*pencil;
    bRead(11,vec3(pencil,.421*guide*(1.+tooth),.48*guide*(1.+groove)));
    s.emissive=max(vec3(.0),col);
  `;
  const melt=/* glsl */`
    vec3 base=textureLod(uRefract,gl_FragCoord.xy/uRes,0.).rgb;
    vec3 col=vec3(.0);
    if(bAdd(1)) col=base;
    bRead(1,base);
    float r=max(.00026,.486*min(vDims.x,vDims.z));
    vec3 inside=refract(-V,s.Ng,1./1.334);
    if(bAdd(2)) col=mix(col,sledBehind(P,inside,.004,base).rgb,.712);
    bRead(2,.5+.5*inside);
    float chord=r*max(.134,-2.*dot(inside,s.Ng));
    vec3 end=P+inside*chord;
    vec3 n=-normalize(r*s.Ng+inside*chord);
    if(bAdd(3)) col*=exp(-chord*vec3(21.,17.,13.));
    bRead(3,vec3(chord*171.,.46+.39*n.y,.44+.43*n.z));
    vec3 beyond=refract(inside,n,1.334);
    vec3 ray=length(beyond)<.13?reflect(inside,n):beyond;
    vec3 foot=sledBehind(end,ray,.0084,base).rgb;
    if(bAdd(4)) col=mix(col,foot,.81);
    bRead(4,foot);
    float nv=sat(dot(s.Ng,V));
    float edge=nlFifth(1.-nv);
    if(bAdd(5)) col*=1.-edge*.38;
    bRead(5,vec3(edge,.74*edge,.9*edge));
    vec3 reflection=sledReflection(reflect(-V,s.Ng),.046);
    float fire=pow(sat(dot(normalize(uMoon+V),s.Ng)),746.);
    if(bAdd(6)) col=mix(col,reflection,.027+.943*edge)+.413*uMoonColor*fire;
    bRead(6,reflection*edge+fire);
    s.emissive=col;
  `;
  const slushRays=/* glsl */`
    // Local osculating section of one refrozen tongue. R points out of
    // the cylindrical fit at entry; T comes from the receiving part, not
    // world up. Limit traversal by the remaining length of the pocket, so
    // a ray looking along a rail cannot emerge beyond the end of a plug.
    IceTrip plugChord(vec3 P,vec3 D,vec3 N,vec3 T,float a,float b,float u) {
      IceTrip h;
      vec3 across=N-dot(N,T)*T;
      vec3 R=across/max(.000001,length(across));
      vec3 B=cross(T,R);
      float along=dot(T,D);
      float reach=(along<0.?u:1.-u)*vDims.z/max(.021,abs(along));
      vec2 slope=vec2(dot(D,R)/a,dot(D,B)/b);
      float span=-2.*slope.x/max(1.,dot(slope,slope));
      float thickness=clamp(min(span,reach),.071*a,4.33*a);
      vec2 q=vec2(1.,0.)+slope*thickness;
      vec3 back=R*(q.x/a)+B*(q.y/b);
      float endWall=smoothstep(-.31*a,.12*a,span-reach);
      vec3 exitN=mix(back,T*sign(along)/a,endWall);
      float agreement=smoothstep(.014,.45,length(across));
      vec3 face=normalize(mix(-N,exitN*a,sat(agreement))+.0001*D);
      h.path=mix(a,thickness,agreement);
      h.ray=D;
      h.start=P;
      h.end=P+D*h.path;
      h.normal=face;
      h.tir=cDielectric(dot(face,D),iceIor);
      h.etaOutside=1.;
      h.scatter=1.-exp(-h.path*8.83);
      return h;
    }
    vec3 plugPores(IceTrip h,vec3 T,float px,float seed) {
      // The first bubbles are flattened against the metal. Later ones
      // elongate along the rolled lip. Probe inside, not on the surface.
      vec3 energy=vec3(0.);
      for(int k=0;k<5;k++) {
        float t=(.41+float(k))*.2;
        vec3 p=mix(h.start,h.end,t);
        float drawn=dot(p,T);
        vec3 cell=p-T*drawn*.416;
        float rim;
        float voids=iceBubble(cell,.0035+.0026*seed,px,rim);
        float wall=rim*(1.-.331*t);
        float stepAt=cField3(p*249.+seed);
        energy+=vec3(voids,wall,wall*smoothstep(-.39,.64,stepAt));
      }
      return min(energy,vec3(1.));
    }
  `;
  const slush=/* glsl */`
    // The cloudy core is the village's actual compact ice, including its
    // cracks and internal returns. A second melt-freeze cycle forms a less
    // turbid jacket along the sprocket, tube or pierced edge.
    shadeCryolite(s,P,V,1.);
    vec3 body=s.emissive;
    vec3 col=bAdd(1)?body:vec3(.008);
    bRead(1,body);
    float px=bMetres(P);
    vec3 T=normalize(vTow+vec3(.00001));
    vec3 key=bScatter(vec2(vDims.w,3.11),51.3);
    vec3 lookup=vObj*vec3(239.,175.,291.)+key*19.;
    float grit=cField3(lookup)*bFade(px,.0045);
    float saltFilm=cField3(lookup*.244);
    float film=smoothstep(-.52,.326,saltFilm+.274*grit+.39*(key.x-.31));
    float feed=vUv.y*vDims.z*(216.+164.*key.y)+.083*grit;
    float flutes=bWave(feed+vUv.x*2.+.11*saltFilm);
    float ledge=bWave(19.*vUv.x+2.7*saltFilm-vUv.y*6.3);
    float ribs=.000114*flutes+.000063*ledge+.000103*grit;
    vec3 micro=bHeight(P,s.Ng,ribs,.258);
    vec3 n=normalize(mix(s.N,micro,bAdd(2)?.287+.519*film:0.));
    if(bAdd(2))col*=1.+.146*flutes+.057*ledge;
    bRead(2,vec3(.5+.5*flutes,.5+.5*ledge,film));
    float radius=cylinderRadius(P,vUv);
    float waist=pow(max(.0001,sin(PI*vUv.y)),.55);
    float shell=.244*(vDims.x+vDims.y);
    float a=clamp(mix(waist*shell,radius,.35),.13*shell,1.48*shell);
    float b=max(.00046,a*clamp(vDims.x/max(.0007,vDims.y),.71,1.414));
    vec3 inside=refract(-V,n,1./iceIor);
    IceTrip h=plugChord(P,inside,s.Ng,T,a,b,vUv.y);
    vec3 attenuation=exp(-h.path*vec3(11.84,6.86,4.43));
    vec3 coreLight=vec3(.234,.322,.411)*(.47+.31*saltFilm);
    if(bAdd(3))col=mix(col,coreLight,vec3(1.)-attenuation);
    bRead(3,vec3(h.path*31.,h.scatter,h.tir));
    vec3 ray=exitDirection(h);
    vec4 through=sledBehind(h.end,ray,.427,body);
    vec3 bounce=reflect(inside,h.normal);
    vec3 ghost=sledReflection(bounce,.127);
    float clear=film*(.197+.257*through.a);
    vec3 filmRay=mix(through.rgb,ghost,h.tir*.623)*attenuation;
    if(bAdd(4))col=mix(col,filmRay,clear);
    bRead(4,filmRay*(.47+.841*film));
    vec3 pores=plugPores(h,T,px,key.z);
    vec3 daylight=nlDiffuseSky(n)+uMoonColor*sat(dot(n,uMoon))*moonShadow(P,n);
    vec3 scatter=daylight*vec3(.69,.87,.983)+.047*coreLight;
    vec3 airy=scatter*(.31*pores.y+.729*pores.z);
    if(bAdd(5))col+=airy-.214*pores.x*col;
    bRead(5,pores);
    // Dirty outer crust opens a clear seam over the pressure ridge. The
    // shoulder remains diffuse; a grazing ray picks up the wet edge first.
    float pressure=abs(saltFilm-.16*grit-.13*(key.y-.5));
    float seam=bSoft(pressure,.041,px*33.);
    float rime=smoothstep(-.14,.467,-saltFilm+.19*grit+.26*n.y-.058*ledge);
    float crust=rime*(1.-.81*seam);
    vec3 firn=scatter*(.76+.14*grit)+.078*practical(P,n);
    if(bAdd(6))col=mix(col,firn,.73*crust);
    bRead(6,vec3(crust,seam,.4+.4*saltFilm));
    float grazing=1.-sat(dot(n,V));
    float glisten=.071+.909*nlFifth(grazing);
    float wet=sat(.3+.67*film+.211*seam-.317*rime);
    float rough=.031+.168*(1.-wet)+.064*crust;
    vec3 reflection=sledReflection(reflect(-V,n),rough);
    float fresnel=glisten*(.44+.56*wet);
    if(bAdd(7))col=mix(col,reflection,fresnel);
    bRead(7,reflection*fresnel*2.8);
    NLFlare lamp=nlGather(P,n,V,rough,vec3(.028));
    float cosH=sat(dot(n,normalize(V+uMoon)));
    float gloss=pow(cosH,mix(141.,1383.,wet));
    float facet=bFade(px,.0086)*(.61+.39*flutes);
    float caustic=gloss*(.373+1.73*facet)*moonShadow(P,n);
    vec3 light=(uMoonColor*caustic+lamp.glint)*(.316+.84*wet)+
      lamp.direct*crust*.167+daylight*seam*(.151+.413*grazing);
    if(bAdd(8))col+=light;
    bRead(8,light*4.);
    s.N=n;
    s.emissive=max(col,vec3(.0001));
  `;
  const glow=/* glsl */`
    vec3 bloom=linearRGB(vInk)*vMark.w;
    if(bAdd(1)) s.emissive=bloom;
    bRead(1,bloom);
    float cosine=abs(dot(s.Ng,V));
    if(bAdd(2)) s.emissive*=.58+.42*cosine;
    bRead(2,vec3(cosine));
    float lines=bWave(vUv.x*19.+vUv.y*4.);
    float lens=smoothstep(.13,.88,sin(PI*vUv.y));
    if(bAdd(3)) s.emissive*=.94+.129*lens+.073*lines;
    bRead(3,vec3(lens,.46+.39*lines,lens*.691));
    float glare=1.-cosine;
    if(bAdd(4)) s.emissive+=bloom*glare*.272;
    bRead(4,glare*bloom);
  `;
  S.optics=()=>{
    for(const [kind,name,study,surface] of [
      ['mica','Curved polycarbonate','sled-screen',shield],
      ['optic','Fluted acrylic','sled-lens',lens],
      ['bead','Hood meltwater','sled-drops',melt]
    ]) {
      const localRay=kind==='optic'?{
        varyings:/* glsl */`varying vec3 vOpticRay;`,
        vertexWorld:/* glsl */`vOpticRay=transpose(mat3(M))*(cameraPosition-wp.xyz);`
      }:{};
      Built.materials[kind]=Built.stock({name,study,surface,fragmentPars:Built.prelude+tracer,
        unlit:true,refract:true,cast:false,haze:false,side:THREE.DoubleSide,...localRay});
    }
    Built.materials.marker=Built.stock({name:'Instrument and pilot lights',study:'sled-glow',
      fragmentPars:Built.prelude,surface:glow,unlit:true,cast:false});
    const core='#define passVisible(x) true\n#define markPass(n,c)\n'+Land.optics+Land.iceVolume;
    Built.materials.plug=Built.stock({name:'Refrozen slush and running-board ice',
      study:'sled-slush',unlit:true,refract:true,cast:false,
      varyings:/* glsl */`varying vec3 vTow;`,
      vertexWorld:/* glsl */`vTow=mat3(M)*aCut;`,
      fragmentPars:core+Built.prelude+tracer+slushRays,surface:slush});
  };
})(Built.Sled);
