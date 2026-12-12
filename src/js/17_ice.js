// COMPACT ICE / tapering pendants and layered bank plates.
//   1 Dielectric body       2 Seasonal ribs       3 Wind polish
//   4 Fine striations       5 Entry refraction    6 Internal ray chord
//   7 Exit refraction       8 Secondary bounce    9 Colour by path length
//  10 Entrained bubbles    11 Internal cracks    12 Pressure seams
//  13 Solid rim frost      14 Surface snow       15 Wet drop at tip
//  16 Meniscus             17 Halo reflection    18 Lunar and lamp glints
//  19 Pinched seasons      20 Thaw flutes        21 Hollow feed column
//  22 Air strings          23 Compressed lenses  24 Fracture mirrors
//  25 Chromatic dispersion 26 Exit haze          27 Pendant water lens
//  28 Refractive caustics  29 Crystal domains    30 Spalled daughter fissures
//  31 Deposited silt       32 Cavity caustics    33 Bubbly white ice
//  34 Frost flowers        35 Wetting fronts     36 Directional scoring
//  37 Third interface      38 Light from the supporting snow
//  39 Refracted path through a bevel and exit into river water
//  40 Turbid water below a raft and shadowing under its ledge
// The radiance behind the glass is measured from the current view. The ray
// traverses a local cylindrical section of a pendant or a bevelled sheet.
((L) => {
  const materials=new Map();
  const iceVolume=/* glsl */`
    struct IceTrip {
      vec3 ray;
      vec3 start;
      vec3 end;
      vec3 normal;
      float path;
      float tir;
      float scatter;
      float etaOutside;
    };
    const float iceIor=1.309;
    const vec3 iceExtinction=vec3(1.812,.68,.293);
    float cylinderRadius(vec3 P,vec2 st) {
      // Infer the local radius from metres per angular turn. The wrap-safe
      // gradients prevent treating a UV seam as a narrow throat.
      vec2 du=dFdx(st), dv=dFdy(st);
      du.x=fract(du.x+.5)-.5;
      dv.x=fract(dv.x+.5)-.5;
      float area=du.x*dv.y-du.y*dv.x;
      float metres=length(dFdx(P)*dv.y-dFdy(P)*du.y)/max(.000001,abs(area));
      float guess=mix(.0042,.034,sqrt(sat(st.y)));
      float measured=clamp(metres/TAU,.0015,.078);
      float ok=smoothstep(.00000003,.0000003,abs(area));
      return mix(guess,measured,ok);
    }
    vec3 iceProject(vec3 P,out float inside) {
      vec4 eye=viewMatrix*vec4(P,1.);
      vec4 clip=projectionMatrix*eye;
      vec2 tc=.5+.5*clip.xy/max(.0001,clip.w);
      vec2 border=min(tc,1.-tc);
      inside=smoothstep(.001,.026,min(border.x,border.y))*step(.12,-eye.z);
      return vec3(clamp(tc,.0002,.9998),-eye.z);
    }
    vec3 iceBackground(vec3 p,vec3 ray,float depthEstimate,vec3 fallback,out float valid) {
      // Two fixed-point depth corrections follow the refracted ray through the
      // current opaque background, not last frame's reflection.
      vec2 center=gl_FragCoord.xy/uRes;
      vec4 original=textureLod(uRefract,center,0.);
      float eyeD=-(viewMatrix*vec4(p,1.)).z;
      float ahead=-(viewMatrix*vec4(ray,0.)).z;
      float startDepth=original.a>eyeD ? min(depthEstimate,original.a-eyeD) : .33*depthEstimate;
      float walk=clamp(startDepth/max(.11,ahead),.021,depthEstimate);
      float screen;
      vec3 probe=iceProject(p+ray*walk,screen);
      vec4 measured=textureLod(uRefract,probe.xy,0.);
      float stepLength=(measured.a-probe.z)/max(.11,ahead);
      float corrected=clamp(walk+stepLength,.02,depthEstimate);
      float agrees=smoothstep(.005,.063,measured.a-eyeD);
      walk=mix(walk,corrected,.81*agrees);
      probe=iceProject(p+ray*walk,screen);
      vec4 finalTap=textureLod(uRefract,probe.xy,0.);
      float foreground=smoothstep(.013,.089,finalTap.a-eyeD);
      float forward=smoothstep(-.17,.207,ahead);
      valid=screen*foreground*forward;
      vec3 local=mix(fallback,original.rgb,.62*smoothstep(-.26,.48,ahead));
      return mix(local,finalTap.rgb,valid);
    }
    IceTrip throughIce(vec3 P,vec3 D,vec3 N,float radius,float cone,float below) {
      IceTrip h;
      h.start=P;
      h.ray=D;
      float rad=max(radius,.002);
      vec2 side=normalize(N.xz+vec2(.00004));
      float dr=clamp(-N.y,-.228,.235);
      float k=dot(D.xz,D.xz)-sq(D.y*dr);
      float approach=dot(side,D.xz)-dr*D.y;
      float chord=-2.*rad*approach/max(k,.056);
      float coneDistance=clamp(chord,.11*rad,4.7*rad);
      // The first ray can enter a bevel half way up a pressure ridge.
      // Later bounces start at the base or the roof of the full sheet.
      float dz=rad*mix(1.-below,below,smoothstep(-.097,.097,D.y));
      float sheetDistance=clamp(dz/max(.082,abs(D.y)),.09*rad,rad*4.37);
      h.path=mix(sheetDistance,coneDistance,cone);
      h.end=P+h.path*D;
      vec2 across=h.end.xz-P.xz+side*rad;
      vec2 cylinder=normalize(across+.000001);
      vec3 outNormal=normalize(vec3(cylinder.x,N.y,cylinder.y));
      vec3 undersurface=vec3(-.088*N.x,sign(D.y+.00001),-.088*N.z);
      h.normal=normalize(mix(undersurface,outNormal,cone));
      float flooded=(1.-cone)*(1.-smoothstep(-.026,.013,h.end.y));
      h.etaOutside=passVisible(39.)?mix(1.,1.33345,flooded):1.;
      h.tir=cDielectric(dot(h.normal,D),iceIor/h.etaOutside);
      h.scatter=1.-exp(-h.path*1.144);
      return h;
    }
    vec3 exitDirection(IceTrip h) {
      vec3 outside=refract(h.ray,-h.normal,iceIor/h.etaOutside);
      // A totally reflected path is continued by the second traversal. This
      // finite reflected direction remains defined for the environment lookup.
      if(dot(outside,outside)<.01) outside=reflect(h.ray,-h.normal);
      return normalize(outside);
    }
    vec3 iceAbsorb(vec3 energy,float distance,float bubbles) {
      vec3 transmission=exp(-distance*iceExtinction*(1.+.61*bubbles));
      vec3 upwell=vec3(.067,.192,.257);
      return energy*transmission+(1.-transmission)*upwell;
    }
    float iceBubble(vec3 p,float size,float aa,out float wall) {
      vec3 cell=p/size;
      vec3 k=floor(cell);
      vec2 id=k.xy+vec2(29.,-97.)*k.z;
      vec3 seed=landHash(id,3849u);
      float rare=landHash(id,8914u).z;
      vec3 q=fract(cell)-.32-.36*seed;
      q.y*=.713;
      float spread=length(q);
      float r=.033+.147*rare*rare;
      float feather=clamp(aa/size*.68,.002,.12);
      float cover=cBW(aa/size);
      wall=cBand(spread-r,.22*r,feather)*cover;
      return (1.-cRamp(r,feather,spread))*cover;
    }
    vec2 iceFoam(IceTrip h,float dx,float flake) {
      // Intervals are stratified along the internal path, not repeated in UV.
      // Bubble walls are bright while a refracting cavity can have a dark core.
      float wall, total=0., reflectedWall=0.;
      for(int k=0;k<4;k++) {
        float t=(float(k)+.45)*.25;
        vec3 q=mix(h.start,h.end,t);
        float sphere=iceBubble(q,.0071+.021*flake,dx,wall);
        total+=sphere*(.47-.16*t);
        reflectedWall+=wall*(.29+.18*t);
      }
      return vec2(total,reflectedWall);
    }
    vec2 iceFracture(vec3 Q,float depth,float strain,float dx) {
      // Intersect two near-vertical tensile planes with a broad internal seam.
      // A fine whitened capillary is visible along the open edge.
      vec2 p=vec2(Q.x+.387*Q.z,.59*Q.z-Q.y*.914);
      vec2 a=p*vec2(6.211,1.253)+depth*.16;
      float coarse=noise2(a*.641+32.937);
      float ridge=noise2(a*2.12+coarse*.64);
      float fracture=abs(ridge-.463+.052*noise2(p*42.));
      float aa=max(.00074,dx*6.4);
      float cut=cBand(fracture,.008,aa)*smoothstep(.31,.73,coarse+strain*.3);
      float thread=abs(fract(noise2(a*1.37)*3.7+17.4*Q.y)-.5);
      float seam=cBand(thread,.012,aa*2.7)*smoothstep(.47,.89,ridge);
      return vec2(cut,seam)*cBW(dx*11.);
    }
    struct IceSeason {
      float elevation;
      float phase;
      float rings;
      float stria;
      float episode;
      float channel;
      float scallop;
    };
    IceSeason season(vec3 P,vec3 N,vec2 uv,float plate,float radius) {
      // Windward and leeward faces freeze at different rates. Compute
      // season variation near the centre line so a ridge wraps fully
      // around the cone; use two clocks for melt water on the surface.
      IceSeason f;
      vec2 radial=normalize(N.xz+vec2(.000001));
      vec2 axis=P.xz-(1.-plate)*radius*radial;
      vec2 slope=vec2(.736,-.59);
      vec2 across=vec2(.59,.736);
      float hand=dot(axis,slope);
      float bank=dot(axis,across);
      float years=cField(axis*vec2(8.24,9.37));
      float seasonNoise=cField(vec2(18.71*hand+2.43*bank,P.y*9.43));
      float age=cField(vec2(P.y*18.82,21.24*bank));
      float fall=cField(vec2(12.65*bank,4.56*P.y));
      float swell=.57*seasonNoise+.27*age+.16*fall;
      float drag=dot(radial,slope);
      float strake=.51*cField(P.xz*117.34+vec2(.36,1.83)*P.y*2.8)
        +.49*cField(P.xz*213.2-vec2(1.62,2.39)*P.y*7.21);
      float grooves=cField3(P*vec3(206.17,25.84,191.27));
      float flute=1.-smoothstep(.047,.36,abs(strake+.316*grooves-.09));
      float chute=smoothstep(-.34,.63,fall+swell*.431+drag*.147);
      float cut=flute*chute;
      f.channel=cut*(1.-.61*plate);
      f.elevation=P.y+P.z*.016;
      // Zero-mean perturbations of a phase rather than the rate: metres of
      // altitude should not turn a millimetre of lateral motion into a seam.
      float base=f.elevation*mix(99.84,55.91,plate);
      float rootAge=uv.y*(1.-plate);
      float widen=.11*drag*fall+.312*swell+.86*years;
      widen+=.319*sin(17.27*rootAge+2.36*years)+.076*grooves;
      float phase=base+.046*grooves;
      if(passVisible(19.))phase+=widen;
      if(passVisible(20.))phase-=.099*cut;
      float band=cos(TAU*phase)*cBW(fwidth(phase));
      float broad=phase*.378+fall*.183+.364*years;
      float tooth=cos(TAU*broad)*cBW(fwidth(broad));
      float beat=smoothstep(-.46,.73,age+.53*years+grooves*.29);
      f.episode=sat(.247+.52*beat+.14*drag+.154*fall);
      float rate=passVisible(19.)?(.313+.612*f.episode):1.;
      f.phase=phase;
      f.rings=(.63*band+.37*tooth)*rate;
      f.scallop=max(0.,band-.28*tooth)*f.episode;
      // Integer number of flutes around each cone: no longitudinal UV seam.
      float arc=uv.x*11.+.213*strake+.113*cField(P.xz*46.2+2.1*P.y);
      float lengthwise=cBW(fwidth(arc));
      f.stria=lengthwise*cos(TAU*arc)*(.49+.39*tooth+.12*age);
      return f;
    }
    vec3 iceFeed(IceTrip h,vec3 N,float rad,float plate,float foot,float root) {
      // Closest point of this interior ray to the air-filled centre.
      // The bore is bent and sometimes pinched shut by rapid freezing.
      vec2 side=normalize(N.xz+vec2(.00001));
      vec2 axis=h.start.xz-side*rad;
      float q=clamp(-dot(side*rad,h.ray.xz)/max(.013,dot(h.ray.xz,h.ray.xz)),0.,h.path);
      vec3 p=h.start+h.ray*q;
      vec2 wave=vec2(cField3(p*vec3(19.44,80.4,29.13)),cField3(p*vec3(47.,61.39,21.)));
      float bore=max(.00046,rad*(.126+.058*wave.x-.066*root));
      float d=length(p.xz-axis-.096*rad*wave);
      float edge=cBand(d-bore,.00016,.000091+foot*.63);
      float availability=smoothstep(.0006,.0048,h.path)*(1.-plate);
      float core=(1.-cRamp(bore,.00017+foot*.67,d))*availability;
      float mask=cBW(foot/(4.*bore));
      float oxidised=sat(.51+.29*wave.x+.48*wave.y);
      return vec3(core,edge*availability,core*oxidised)*mask;
    }
    vec2 iceRejection(IceTrip h,float dx,float radius,float plate) {
      // A family of submillimetre air strings. Each vertical string
      // shares one horizontal nucleus and sheds smaller and smaller beads
      // around it; closest approach of the optical path, not an entry UV.
      vec2 ret=vec2(0.);
      float width=mix(.00478,.0146,plate);
      for(int j=0;j<6;j++) {
        float t=(float(j)+.263)*.1626;
        vec3 p=mix(h.start,h.end,t);
        vec2 bowed=p.xz+width*.15*vec2(sin(p.y*48.+7.4*p.x),cos(p.y*62.+11.7*p.z));
        vec2 cell=floor(bowed/width);
        vec3 seed=landHash(cell,45423u);
        float pitch=width*(.417+.614*seed.z);
        float y=p.y/pitch+29.167*seed.x;
        vec3 child=landHash(cell+vec2(-29.,57.)*floor(y),9331u);
        float r=(.048+.137*child.z*child.z)*width;
        vec2 centre=width*(cell+.247+.487*seed.xy+.051*(child.xy-.5));
        vec3 centre3=vec3(centre.x,p.y-pitch*(fract(y)-.29-.41*child.x),centre.y);
        float walk=clamp(dot(centre3-h.start,h.ray),0.,h.path);
        vec3 offset=centre3-(h.start+walk*h.ray);
        float gap=length(offset*vec3(1.,.76,1.23))-r;
        float band=.00005+dx*.46;
        float accepted=smoothstep(.413,.832,seed.z)*smoothstep(.087,.26,child.x);
        float interior=1.-cRamp(0.,band,gap);
        float ring=cBand(gap,.17*r,band);
        float decay=exp(-walk*(5.62+.038/max(.00041,radius)));
        ret=max(ret,vec2(interior,ring)*accepted*decay);
      }
      return ret*cBW(dx/width);
    }
    vec2 iceBladder(IceTrip h,float dx,float plate,float age) {
      // Intersect inclusions at successive cooling isotherms. The thinner
      // top band is widely spaced, the buried band holds small stacked discs.
      vec2 unionMask=vec2(0.);
      for(int j=0;j<4;j++) {
        float t=(float(j)+.387)*.2487;
        vec3 p=mix(h.start,h.end,t);
        vec3 extent=mix(vec3(.016,.0062,.0094),vec3(.075,.018,.044),plate);
        vec3 point=p/extent;
        point.y+=.178*sin(dot(p.xz,vec2(33.12,41.37))+age*.24);
        vec3 key=floor(point);
        vec3 ran=landHash(key.xz+key.y*vec2(77.,-131.),8293u);
        vec3 local=fract(point)-.263-.474*ran;
        float dec=ran.z*ran.z;
        float sigma=.031+.194*dec;
        float field=length(local*vec3(1.,1.89,1.06))-sigma;
        float spread=.006+dx*.75/extent.x;
        float light=cBand(field,.19*sigma,spread);
        float shade=1.-cRamp(0.,spread,field);
        unionMask=max(unionMask,vec2(shade,light)*smoothstep(.54,.81,ran.z));
      }
      return unionMask*cBW(dx*mix(146.,34.,plate));
    }
    vec3 iceMirror(IceTrip h,vec2 fracture,float season,float dx,out float reflected) {
      // A void is an internal ice -> air interface, easily reaching total
      // reflection. The line is lit differently on either side of a turn.
      vec3 midpoint=mix(h.start,h.end,.703);
      float wobble=cField(midpoint.xz*11.36+midpoint.y*4.12);
      float tilt=.081*season+.251*wobble;
      vec3 cleavage=normalize(vec3(.623+tilt,-.203+.532*wobble,.433-tilt));
      float critical=cDielectric(dot(-h.ray,cleavage),iceIor);
      vec3 turned=reflect(h.ray,cleavage);
      float open=sat(fracture.x+.71*fracture.y);
      reflected=critical*open*cBW(dx*9.75);
      vec3 glimmer=sky(turned,.191)+.178*moonDisc(turned);
      vec3 cloud=vec3(.152,.217,.29)*(.54+.33*turned.y);
      return mix(cloud,glimmer,.731);
    }
    vec3 iceSpectral(IceTrip h,vec3 from,vec3 outside,vec3 n,
        float cone,float radius,vec3 source,out vec3 fringe) {
      // Angular exit separation is strongest at grazing incidence. Follow
      // the displaced exit points for the outer wavelengths independently.
      vec3 farRed=refract(from,n,1./1.3071);
      vec3 nearBlue=refract(from,n,1./1.3174);
      vec3 a=h.end+(farRed-h.ray)*h.path;
      vec3 b=h.end+(nearBlue-h.ray)*h.path;
      vec3 side=h.normal;
      vec3 da=(a-h.end)*cone/max(.001,radius);
      vec3 db=(b-h.end)*cone/max(.001,radius);
      vec3 left=refract(farRed,-normalize(side+da),1.3071/h.etaOutside);
      vec3 right=refract(nearBlue,-normalize(side+db),1.3174/h.etaOutside);
      float u=0.,v=0.;
      float validA=step(.4,dot(left,left));
      float validB=step(.4,dot(right,right));
      vec3 red=iceBackground(a,mix(outside,left,validA),5.74,source,u);
      vec3 blue=iceBackground(b,mix(outside,right,validB),5.74,source,v);
      fringe=vec3(red.r-source.r,0.,blue.b-source.b)*
        vec3(u*validA,0.,v*validB)*(1.-h.tir);
      return vec3(abs(fringe.r)*11.,abs(fringe.r+fringe.b)*1.2,abs(fringe.b)*9.);
    }
    vec3 iceDefocus(IceTrip h,vec3 outRay,vec3 clear,float blur,float roughness) {
      // A short elliptic exit cone. Reject rays whose first hit would lie
      // in front of the exit surface, as in the central transmitted path.
      float mobile;
      vec3 probe=iceProject(h.end+outRay*(.228+h.path*.82),mobile);
      vec2 elongation=normalize(h.normal.xy+vec2(.0018,.038));
      vec2 split=vec2(-elongation.y,elongation.x);
      float shear=max(.0001,(.0055+.021*roughness)*blur/max(.447,probe.z));
      vec3 sum=clear;
      float weight=1.;
      for(int i=0;i<6;i++) {
        float a=TAU*(float(i)+.12)/6.;
        vec2 stepUV=elongation*cos(a)*shear+split*sin(a)*shear*.483;
        vec2 uv=probe.xy+stepUV;
        vec2 boundary=min(uv,1.-uv);
        float allow=smoothstep(.001,.024,min(boundary.x,boundary.y));
        vec4 data=textureLod(uRefract,clamp(uv,.001,.999),0.);
        float ok=allow*mobile*smoothstep(-.09,.034,data.a-probe.z);
        sum+=data.rgb*ok;
        weight+=ok;
      }
      return sum/weight;
    }
    vec3 dropLens(vec3 P,vec3 V,vec3 n,float rad,vec3 incident,out float concentration) {
      // One full chord through the wet ellipsoid, working in a compressed
      // frame. The second refraction inverts the small image behind the tip.
      vec3 stretch=vec3(1.,.832,1.);
      vec3 sol=normalize(n/stretch);
      vec3 liquid=refract(-V,n,1./1.33345);
      vec3 path=normalize(liquid*stretch);
      float chord=max(.00023,-2.*rad*dot(path,sol));
      vec3 arrived=P+path*chord/stretch;
      vec3 exitN=normalize((sol*rad+path*chord)*stretch);
      vec3 ray=refract(liquid,-exitN,1.33345);
      float back=cDielectric(dot(exitN,liquid),1.33345);
      if(dot(ray,ray)<.01)ray=reflect(liquid,exitN);
      float hit=0.;
      vec3 lens=iceBackground(arrived,ray,7.81,sky(ray,.029),hit);
      vec3 echo=reflect(-V,n);
      vec3 glaze=sky(echo,.017)+.83*moonDisc(echo)+.29*warmReflection(P,echo,.17);
      float f=cDielectric(dot(V,n),1./1.33345);
      concentration=smoothstep(.29,.86,chord/(2.*rad))*(.31+.69*hit);
      return mix(mix(lens,incident,back),glaze,f);
    }
    float iceCaustic(IceSeason f,vec3 n,IceTrip h,float visible) {
      float fringe=abs(fract(f.phase+.096-.22*h.normal.y)-.5);
      float compression=cBand(fringe,.039,.017+fwidth(f.phase)*.44);
      float root=.53+.29*dot(n,uMoon)+.17*visible;
      float attenuation=exp(-h.path*.79);
      return compression*root*f.episode*(1.-.34*f.channel)
        *attenuation*cBW(fwidth(f.phase));
    }
    // Oblique columnar grains crystallise from several fronts. The two
    // nearest nuclei define a soft grain boundary; each grain has a distinct
    // optic axis. Resolve the displacement of the extraordinary ray at the
    // rear wall rather than recolouring a surface pattern.
    vec4 iceDomains(IceTrip h,float plate,float dx) {
      vec3 p=mix(h.start,h.end,.464);
      vec2 plane=vec2(.836*p.x-.593*p.z,p.y+.183*p.x+.317*p.z);
      vec2 scale=mix(vec2(76.,48.),vec2(22.,17.),plate);
      vec2 station=scale*plane;
      station+=vec2(.238*cField(plane*scale*1.37),.16*cField(plane*scale*.62+3.87));
      float nearest=9.,nextBest=10.;
      vec3 axis=vec3(0.,1.,0.);
      for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++) {
        vec2 shift=vec2(float(i),float(j));
        vec2 id=floor(station)+shift;
        vec3 seed=landHash(id,451u);
        vec2 local=shift+.174+.652*seed.xy-fract(station);
        float d=dot(local,local);
        if(d<nearest) {
          nextBest=nearest;nearest=d;
          axis=normalize(landHash(id,413u)-vec3(.506,.61,.53));
        } else nextBest=min(nextBest,d);
      }
      float margin=sqrt(nextBest)-sqrt(nearest);
      float aa=max(.0021,dx*scale.x);
      float boundary=cBand(margin,.019,aa)*(.019/(.019+aa));
      float contact=smoothstep(.011,.013+aa,margin);
      float incident=dot(axis,h.ray);
      vec3 offset=(axis-h.ray*incident)*incident*.00413;
      return vec4(offset*contact,boundary)*cBW(aa);
    }
    vec3 domainRay(IceTrip h,vec3 outRay,vec3 walk,float radius,float cone,vec3 image) {
      vec3 p=h.end+walk*h.path;
      vec3 radial=walk*cone*h.path/max(.001,radius);
      vec3 n=normalize(h.normal+radial);
      vec3 v=refract(normalize(h.ray+walk),-n,iceIor/h.etaOutside);
      float valid;
      vec3 displaced=iceBackground(p,normalize(mix(outRay,v,step(.21,dot(v,v)))),8.3,image,valid);
      return clamp(displaced-image,vec3(-.34),vec3(.34))*valid*(1.-h.tir);
    }
    vec2 iceBranches(vec3 Q,float depth,float strain,float dx) {
      // The sign of the same stress function which opened the fracture
      // determines the two sets of daughter cracks. A fine, displaced return
      // on each edge gives each fissure a dark lip opposite a white wall.
      vec2 p=vec2(Q.x+.387*Q.z,.59*Q.z-Q.y*.914);
      vec2 a=p*vec2(6.211,1.253)+depth*.16;
      float coarse=noise2(a*.641+32.937);
      float ridge=noise2(a*2.12+coarse*.64);
      float signedGap=ridge-.463+.052*noise2(p*42.);
      float run=abs(signedGap);
      float family=(p.y+.39*p.x)*81.43+.913*coarse;
      family+=signedGap*(3.66+.347*cField(p*177.9));
      float seed=landHash(vec2(floor(family),sign(signedGap)),67423u).x;
      float span=.061+seed*.167;
      float open=smoothstep(.014,.061,run)*(1.-smoothstep(.37*span,span,run));
      float branch=fract(family)-.21-.48*seed;
      float aa=max(.003,dx*74.);
      float gate=smoothstep(.23,.79,coarse+.3*strain+.29*seed)*open;
      float seam=cBand(branch,.041,aa);
      float lip=cBand(branch-.101*sign(signedGap),.042,aa);
      return vec2(seam,lip)*gate*cBW(aa);
    }
    vec2 siltBoundary(IceTrip h,float dx) {
      // Sediment settles into the low side of the last transparent lamina
      // before the water recedes. Layers upright in a pendant contain none.
      vec3 p=mix(h.start,h.end,.386);
      float cut=cField(p.xz*vec2(3.27,9.18));
      float grains=cField3(p*vec3(96.4,174.2,236.9));
      float bed=p.y-.033-.038*cut-.0068*grains;
      float k=bed*47.+.493*cField(p.xz*vec2(4.16,19.7));
      float span=max(.093,fwidth(k));
      float fines=cBand(fract(k)-.5,.105,span)*cBW(span);
      float film=1.-smoothstep(.01,.106,abs(bed));
      float accumulation=smoothstep(-.24,.714,.66*cut+.442*grains+.42*fines);
      float grit=.72+.27*cField3(p*731.3);
      return vec2(accumulation*film*grit,fines*film)*cBW(dx*14.);
    }
    vec2 airShadow(IceTrip h,float dx,float plate) {
      // For a partial circular void, trace the wall swept toward the source
      // and the opposite narrow arc where the diverging bundle refocuses.
      // Match centres and radii to iceBubble; attenuate with covering depth.
      float size=.0071+.021*plate;
      vec2 result=vec2(0.);
      for(int j=0;j<4;j++) {
        float f=(float(j)+.45)*.25;
        vec3 q=mix(h.start,h.end,f)/size;
        vec3 cell=floor(q);
        vec2 id=cell.xy+vec2(29.,-97.)*cell.z;
        vec3 seed=landHash(id,3849u);
        float rr=.033+.147*sq(landHash(id,8914u).z);
        vec3 d=(fract(q)-.32-.36*seed)*vec3(1.,.713,1.);
        float a=max(.0017,.59*dx/size);
        float distance=length(d);
        float scatter=sat(.53-.48*dot(uMoon,d)/max(.001,distance));
        float light=cBand(distance-rr*1.06,.139*rr,a)*scatter;
        float shade=1.-cRamp(rr*1.08,a,length(d-uMoon*rr*.98));
        vec2 pair=vec2(shade,light)*exp(-1.7*f*h.path);
        result=max(result,pair);
      }
      return result*cBW(dx/size);
    }
    float whiteIce(IceTrip h,float root,float plate,float dx) {
      // Dense unresolved air inclusions are not single white dots. Use a
      // transport coefficient integrated on the actual refracted chord.
      float optical=0.;
      vec3 frequency=mix(vec3(28.,13.,31.),vec3(7.,33.,8.),plate);
      for(int j=0;j<5;j++) {
        vec3 p=mix(h.start,h.end,(float(j)+.451)*.2);
        float raft=2.*noise3(p*frequency)-1.;
        float vein=(2.*noise3(p*frequency*3.117+.3)-1.)*cBW(dx*86.);
        float pores=(2.*noise3(p*326.)-1.)*cBW(dx*326.);
        float density=smoothstep(.191,.801,raft+.44*vein+.21*pores+.34*root);
        optical+=(.078*plate+.127*root+.741*density)*density;
      }
      float coefficient=mix(61.,10.31,plate);
      return 1.-exp(-optical*coefficient*.2*h.path);
    }
    float iceFlowers(vec2 q,float dx,float wet) {
      // A frozen film feeds six groups of extending arms. Secondary dendrites
      // grow only near mature parts of an arm. New tips are narrower.
      vec2 cell=q*108.73;
      vec3 seed=landHash(floor(cell),54718u);
      vec2 p=cSpin(seed.z*TAU)*(fract(cell)-.392-.216*seed.xy);
      float ang=atan(p.y,p.x+.0000001);
      float index=floor(ang*(6./TAU)+.5);
      vec2 branch=cSpin(-index*TAU/6.)*p;
      branch.y=abs(branch.y);
      float reach=.171+.179*fract(.526*index+6.41*seed.z);
      float alive=1.-smoothstep(.62*reach,reach,branch.x);
      float pen=max(.0024,dx*76.4);
      float tip=cBand(branch.y,.009+.011*alive,pen);
      float count=(branch.x-.56*branch.y)*33.2;
      float side=cBand(fract(count)-.5,.139,pen*23.);
      float child=side*(1.-smoothstep(.013,.082*alive+.018,branch.y));
      float open=smoothstep(.23,.82,.31*seed.y+.41*seed.z+.725*wet);
      return max(tip,.739*child)*alive*open*cBW(dx*211.);
    }
    vec2 wetFront(vec3 P,float root,float plate,float channel,float dx) {
      vec2 landing=vec2(.84*P.x+.74*P.z,P.y);
      float tongues=cField(landing*vec2(113.,21.71));
      float flow=cField(landing*vec2(222.,67.31))*.196+.53*tongues+.39*channel;
      float altitude=mix((root-.436)*.059,P.y-.047,plate);
      float edge=altitude+.0142*flow;
      float span=.00078+dx*.51;
      float band=cBand(edge,.0051,span);
      float ring=cBand(edge-.0052,.00073,span);
      float lobe=smoothstep(-.41,.47,flow+.14);
      return vec2(band*lobe,ring)*cBW(dx*61.);
    }
    vec2 sleetCuts(vec3 P,vec3 N,float dx) {
      // Groups of nearly parallel grazing impacts on the windward face.
      vec2 p=vec2(.631*P.x-.793*P.z,.81*P.y+.203*P.z);
      vec2 cell=p*46.31;
      vec3 cluster=landHash(floor(cell),48991u);
      vec2 z=cSpin(.286+.41*cluster.z)*(fract(cell)-.334-.332*cluster.xy);
      float pen=.0028+.39*dx*46.;
      float lengthwise=1.-smoothstep(.116,.254,abs(z.x));
      float cut=0.,lip=0.;
      for(int j=0;j<3;j++) {
        float f=float(j)-1.;
        float d=z.y+f*(.061+.023*cluster.z)+f*z.x*.047;
        cut=max(cut,cBand(d,.0068,pen));
        lip=max(lip,cBand(d-.015,.0043,pen));
      }
      float strength=smoothstep(.27,.72,abs(dot(N,vec3(-.61,.46,.62))));
      float remnant=smoothstep(.23,.91,cluster.x)*lengthwise;
      return vec2(cut,lip)*remnant*strength*cBW(dx*391.);
    }
    vec3 internalReturn(IceTrip first,IceTrip next,float radius,float cone,float frost) {
      vec3 turn=reflect(next.ray,-next.normal);
      IceTrip third=throughIce(next.end,turn,next.normal,radius,cone,step(0.,turn.y));
      vec3 outside=exitDirection(third);
      float validity;
      vec3 env=sky(outside,.29)+.064*moonDisc(outside);
      vec3 result=iceBackground(third.end,outside,3.84,env,validity);
      float travel=first.path+next.path+third.path;
      vec3 side=nlDiffuseSky(turn)*(.22+.37*frost);
      return iceAbsorb(mix(result,side,third.tir),travel,frost);
    }
    vec3 snowRoot(IceTrip h,vec3 n,float root,float plate,float top,float cloud,
                  float whitened,float sunlight,vec3 warm,out float collection) {
      // A translucent throat sees the bright upper snow surface through
      // a short, scattering path. The cold light can turn the corner even
      // when the lower eave blocks the direct path to the moon.
      vec3 up=vec3(0.,1.,0.);
      vec3 probe=normalize(.58*up+.319*n+.164*uMoon);
      vec3 ambient=nlDiffuseSky(probe);
      float broad=sat(.27+.41*cloud+.348*whitened);
      float joint=smoothstep(.014,.845,root+.139*(cloud-.61));
      float sheet=plate*(.38+.518*top)*smoothstep(.01,.233,h.start.y);
      float contact=max(joint,sheet);
      float diffusion=mix(.13,.73,broad);
      float lengthMM=1000.*h.path*(.43+.32*whitened);
      vec3 transport=exp(-lengthMM*vec3(.0083,.00429,.00242));
      vec3 snow=(.92+.854*joint)*ambient+
        uMoonColor*max(0.,uMoon.y)*(.436+.432*sunlight+.347*joint);
      vec3 volume=vec3(.747,.889,1.)*snow*transport;
      float lateral=.518+.48*sat(dot(probe,-h.ray));
      collection=contact*sat(.427+.48*diffusion+.25*whitened);
      return volume*(1.06+.38*lateral)+warm*vec3(.29,.34,.36);
    }
    vec3 underRaft(IceTrip h,vec3 ray,vec3 scene,float radius,float below,
        float plate,float dx,out vec3 diagnostic) {
      // Tangential light returning through the flooded part of the sheet
      // cannot see the overhead sky through the whole depth of the river.
      // The shallow exit is lit from the open channel. A steeper ray sees
      // the dark shingle bed through suspended glacial flour.
      vec3 p=h.end;
      float entry=plate*smoothstep(1.024,1.308,h.etaOutside);
      float tilt=smoothstep(.059,.971,-ray.y);
      float depth=max(.0,-p.y);
      float silt=cField(p.xz*2.713+vec2(6.81,5.27));
      float path=(.393+.537*tilt+depth-.119*silt)/max(.191,abs(ray.y)+.233);
      vec3 transfer=exp(-vec3(2.631,1.682,1.207)*path);
      vec3 water=vec3(.029,.074,.096)*(.704+.193*silt-.246*tilt);
      float scatter=.81+.19*cField(p.xz*9.653)*cBW(dx*9.653);
      vec3 back=scene*transfer+water*scatter*(1.-transfer);
      float part=smoothstep(.011,.579,below);
      float light=smoothstep(-.021,.187,h.start.y);
      float murk=1.-exp(-1.53*radius-1.748*depth-1.41*h.path);
      float cove=(1.-light)*(.431+.569*part)*(1.-.347*h.tir);
      vec3 interior=mix(back,water, .516*murk);
      float shadow=entry*sat(.219+.617*cove+.264*part);
      diagnostic=vec3(transfer.r,1.-transfer.g,cove)*entry;
      return mix(scene,interior,shadow);
    }
    void shadeCryolite(inout Surface s,vec3 P,vec3 V,float cone) {
      vec3 N=s.Ng;
      float plate=1.-cone;
      float dx=cMetres(P);
      float top=smoothstep(.06,.94,N.y);
      // Dissociate the liquid (negative ordinate) from the shoulder of the
      // solid stem. A new bead starts wide and narrows at its attachment,
      // even at the same height and on the same axis as the parent stem.
      float bead=cone*step(vUv.y,-.076);
      float liquidT=sat((-vUv.y-.1)/.03);
      vec2 chart=vec2(vUv.x,mix(vUv.y,.004+.029*liquidT,bead));
      float root=cone*smoothstep(.31,1.,chart.y);
      float tip=cone*(1.-smoothstep(.025,.162,chart.y));
      float sun=sat(dot(N,uMoon));
      float slab=clamp(vUv.x,.004,.517);
      float buried=sat(vUv.y/slab);
      float thickness=passVisible(39.)?slab:.16+.06*noise2(P.xz*2.11);
      float radius=mix(thickness,cylinderRadius(P,vUv),cone);
      vec2 p=vec2(.218*P.x+.62*P.y+P.z,P.x-.6*P.z);
      float breeze=cField(p*vec2(4.13,2.29));
      float cloud=.5+.5*cField(p*18.33);
      float foggy=sat(.14+.63*root+.21*cloud+.37*plate*top-.43*tip);
      vec3 iceBlue=vec3(.115,.232,.32);
      vec3 energy=passVisible(1.)?iceBlue*(.519+.361*sun):vec3(.0067,.0092,.0138);
      markPass(1.,iceBlue*(.7+sun));
      IceSeason freeze=season(P,N,chart,plate,radius);
      float striae=freeze.stria;
      float ribs=freeze.rings;
      float rime=0.;
      float relief=0.;
      if (passVisible(2.)) {
        relief+=(.000149+.000256*plate)*ribs;
        energy+=iceBlue*ribs*.131;
      }
      markPass(2.,vec3(.35+.34*ribs));
      if (passVisible(3.)) {
        relief+=plate*.00103*cField(p*7.91)+breeze*.00031;
        energy+=iceBlue*breeze*.19;
      }
      markPass(3.,vec3(.27+.21*breeze,.34*cloud,.46*foggy));
      if (passVisible(4.)) {
        relief+=striae*.000045;
        energy+=vec3(.011,.016,.019)*striae;
      }
      markPass(4.,vec3(.25+.23*striae,.18+.12*ribs,.27*tip));
      if(passVisible(19.))relief+=freeze.scallop*(.000089+.000132*plate);
      markPass(19.,vec3(freeze.scallop,freeze.episode,.412+.36*ribs));
      if(passVisible(20.))relief-=freeze.channel*(.000121+.000156*plate);
      markPass(20.,vec3(freeze.channel));
      vec3 n=cBump(N,P,relief,.17);
      float drop=max(bead,.083*tip*(1.-smoothstep(.021,.043,chart.y)));
      if(passVisible(27.))n=normalize(mix(n,N,.834*drop));
      float eta=mix(iceIor,1.333,tip);
      float entry=cDielectric(dot(V,n),1./eta);
      vec3 enter=refract(-V,n,1./eta);
      if(dot(enter,enter)<.002) enter=-V;
      float location=passVisible(39.)?buried:step(0.,enter.y);
      IceTrip h=throughIce(P,enter,N,radius,cone,location);
      vec3 outside=exitDirection(h);
      vec3 fallback=sky(outside,.11)+moonDisc(outside)*.147;
      float visible;
      vec3 behind=iceBackground(P,enter,5.6,fallback,visible);
      if(passVisible(5.)) energy=mix(energy,behind,.71);
      markPass(5.,behind);
      if(passVisible(6.)) energy=mix(energy,iceBlue,h.scatter);
      markPass(6.,vec3(h.path*3.,h.scatter,h.tir));
      vec3 source=iceBackground(h.end,outside,8.3,fallback,visible);
      vec3 bounds=vec3(h.path,2.98*(h.etaOutside-1.),buried);
      markPass(39.,bounds*plate);
      vec3 turbidity;
      vec3 deep=underRaft(h,outside,source,radius,buried,plate,dx,turbidity);
      if(passVisible(40.))source=deep;
      if(passVisible(7.)) energy=source;
      markPass(7.,source);
      vec3 inside=reflect(h.ray,-h.normal);
      IceTrip h2=throughIce(h.end,inside,h.normal,radius,cone,step(0.,inside.y));
      vec3 ray2=exitDirection(h2);
      vec3 reflected=iceBackground(h2.end,ray2,3.48,sky(ray2,.16),visible);
      vec3 twice=iceAbsorb(reflected,h2.path,foggy);
      if(passVisible(8.)) energy=mix(energy,twice,h.tir*.94);
      markPass(8.,twice*h.tir+.15*reflected);
      if(passVisible(9.)) energy=iceAbsorb(energy,h.path,foggy);
      markPass(9.,exp(-h.path*iceExtinction*2.2));
      vec2 air=iceFoam(h,dx,plate);
      vec3 volume=vec3(.482,.68,.78)*(.12+sun*.54);
      if(passVisible(10.)) energy+=volume*air.y-energy*.178*air.x;
      markPass(10.,vec3(air.x,air.y,air.y+air.x));
      vec2 broken=iceFracture(h.end,h.path,ribs,dx);
      if(passVisible(11.)) energy=mix(energy,volume,.59*broken.x);
      markPass(11.,vec3(broken.x));
      if(passVisible(12.)) energy+=volume*.41*broken.y;
      markPass(12.,vec3(broken.y));
      vec3 opaque=vec3(.611,.761,.884);
      float vis=moonShadow(P,N);
      vec3 local=practical(P,n);
      vec3 key=uMoonColor*vis*max(.0,dot(n,uMoon));
      vec3 frostLight=opaque*(nlDiffuseSky(n)+key+local+.017);
      rime=smoothstep(.32,.86,foggy+.069*ribs+.14*cField(p*91.6));
      if(passVisible(13.)) energy=mix(energy,frostLight,.49*rime);
      markPass(13.,vec3(rime));
      float frostCap=top*smoothstep(.055,.57,.37*plate+cloud*.42+.35*root+.32*breeze);
      float dust=cField(p*289.)*.11;
      float cap=clamp(frostCap+.29*root+dust-.089,0.,1.);
      if(passVisible(14.)) energy=mix(energy,frostLight*1.11,cap*.92);
      markPass(14.,vec3(cap,rime*.45,dust+.13));
      vec3 R=reflect(-V,n);
      float rough=mix(.034,.39,rime);
      vec3 damp=sky(R,.03)+moonDisc(R)*.26;
      if(passVisible(15.)) energy=mix(energy,damp,tip*.31);
      markPass(15.,vec3(tip)+damp*.18);
      float neck=max(bead*smoothstep(.63,.92,liquidT),
        tip*cBand(chart.y-.039,.009,.003+fwidth(chart.y)));
      float meniscus=plate*(1.-smoothstep(.012,.178,max(0.,P.y)))+neck;
      if(passVisible(16.)) energy*=mix(vec3(1.),vec3(.39,.62,.75),meniscus*.82);
      markPass(16.,vec3(meniscus));
      vec3 outer=sky(R,rough)+moonDisc(R)*.42;
      if(passVisible(17.)) energy=mix(energy,outer,entry*(1.-.47*rime));
      markPass(17.,outer*entry);
      float glint=cCelestial(R,V,.025+.08*rime)*vis;
      vec3 lamps=warmReflection(P,R,rough)*.096;
      float facet=cBand(1.-abs(dot(reflect(V,n),uMoon)),.014,.029)*entry;
      vec3 flash=uMoonColor*(glint*1.91+facet*.044*vis)+lamps*entry;
      if(passVisible(18.)) energy+=(1.-.66*cap)*flash;
      markPass(18.,flash);
      float through=(1.-.58*rime)*(1.-.91*cap)*(1.-.73*entry);
      vec3 feed=iceFeed(h,N,radius,plate,dx,root);
      vec3 airWall=vec3(.14,.244,.304)+key*.32+local*.17;
      if(passVisible(21.)) {
        energy=mix(energy,volume,through*(.27*feed.x+.39*feed.z));
        energy+=airWall*.72*feed.y*through;
      }
      markPass(21.,feed);
      vec2 strands=iceRejection(h,dx,radius,plate);
      if(passVisible(22.)) {
        energy*=1.-.29*strands.x*through;
        energy+=airWall*.78*strands.y*through;
      }
      markPass(22.,vec3(strands.x,strands.y,strands.y+.36*strands.x));
      vec2 bladders=iceBladder(h,dx,plate,breeze);
      if(passVisible(23.)) {
        energy*=1.-.37*bladders.x*through;
        energy+=airWall*.69*bladders.y*through;
      }
      markPass(23.,vec3(bladders.y,bladders.x,bladders.x+bladders.y));
      float mirror;
      vec3 tension=iceMirror(h,broken,freeze.episode,dx,mirror);
      if(passVisible(24.))energy=mix(energy,tension,.742*mirror*through);
      markPass(24.,mirror*vec3(.68,.761,1.));
      vec3 dispersion;
      vec3 colourSplit=iceSpectral(h,-V,outside,n,cone,radius,source,dispersion);
      if(passVisible(25.))energy+=clamp(dispersion,vec3(-.17),vec3(.17))*.346*through;
      markPass(25.,colourSplit);
      float blur=sat(.081+.531*rime+.196*cloud+.337*freeze.episode-.481*freeze.channel);
      vec3 cloudy=iceDefocus(h,outside,source,blur,rough);
      if(passVisible(26.))
        energy+=clamp(cloudy-source,vec3(-.17),vec3(.22))*blur*.813*through*(1.-h.tir);
      markPass(26.,vec3(blur*.218)+abs(cloudy-source)*.9);
      float concentration;
      vec3 lens=dropLens(P,V,N,clamp(radius,.0012,.0056),energy,concentration);
      if(passVisible(27.))energy=mix(energy,lens,.839*drop);
      markPass(27.,drop*(lens+.194*concentration));
      float caustic=iceCaustic(freeze,n,h,vis);
      vec3 trapped=(key*.44+local*.641+nlDiffuseSky(n)*.731)*caustic*through;
      if(passVisible(28.))energy+=trapped;
      markPass(28.,trapped*4.81);
      vec4 domains=iceDomains(h,plate,dx);
      vec3 difference=domainRay(h,outside,domains.xyz,radius,cone,source);
      if(passVisible(29.)) {
        energy+=difference*through*.438;
        energy=mix(energy,airWall,.313*through*domains.w);
      }
      markPass(29.,vec3(domains.w)+abs(domains.xyz)*242.+abs(difference)*.91);
      vec2 splinters=iceBranches(h.end,h.path,ribs,dx);
      if(passVisible(30.)) {
        energy*=1.-.249*splinters.y*through;
        energy+=airWall*.862*splinters.x*through;
      }
      markPass(30.,vec3(splinters,splinters.x+.28*splinters.y));
      vec2 deposits=siltBoundary(h,dx)*plate;
      if(passVisible(31.)) {
        energy=mix(energy,vec3(.107,.076,.063)+.21*local,.48*deposits.x*through);
        energy*=1.-.213*deposits.y;
      }
      markPass(31.,vec3(deposits.x,.42*deposits.x,deposits.y));
      vec2 bow=airShadow(h,dx,plate);
      if(passVisible(32.)) {
        energy*=1.-.631*bow.x*through;
        energy+=(.619*key+.342*local+.48*airWall)*bow.y*through;
      }
      markPass(32.,vec3(bow.y,bow.y+.128*bow.x,bow.x));
      float white=whiteIce(h,root,plate,dx)*(1.-tip);
      vec3 milk=nlDiffuseSky(n)*vec3(.53,.812,1.)+.51*(key+local);
      if(passVisible(33.))energy=mix(energy,milk,white*.714);
      markPass(33.,vec3(white));
      float flowers=iceFlowers(p,dx,sat(.41*rime+.61*broken.x+.342*cloud))*(1.-tip);
      if(passVisible(34.))energy=mix(energy,frostLight*1.619,flowers*.713);
      markPass(34.,vec3(.644,.814,1.)*flowers);
      vec2 front=wetFront(P,root,plate,freeze.channel,dx)*(1.-tip);
      if(passVisible(35.)) {
        energy*=1.-.123*front.x;
        energy+=front.y*(.22*flash+.34*damp+.33*airWall);
      }
      markPass(35.,vec3(front.y,front*.831));
      vec2 flecks=sleetCuts(P,n,dx)*(1.-tip);
      if(passVisible(36.))energy=energy*(1.-.29*flecks.x)+airWall*.87*flecks.y;
      markPass(36.,vec3(flecks.x,flecks.y,flecks.y+.54*flecks.x));
      vec3 returned=internalReturn(h,h2,radius,cone,foggy);
      float retained=h.tir*h2.tir*(1.-entry)*(1.-.72*rime)*(1.-tip);
      if(passVisible(37.))energy=mix(energy,returned,.821*retained);
      markPass(37.,returned*retained*2.91);
      float collection;
      vec3 throat=snowRoot(h,n,root,plate,top,cloud,white,vis,local,collection);
      if(passVisible(38.))energy=mix(energy,throat,collection*(1.-tip));
      markPass(38.,throat*collection*1.67);
      // Attenuate even the scattered light below a waterlogged overhang.
      // A reflection at the first surface has not crossed that volume.
      float ledge=plate*smoothstep(.029,.551,buried)*meniscus;
      float closed=(1.-top)*(.271+.729*ledge)*(1.-entry);
      float concavity=plate*closed*sat(.231+.671*meniscus+.321*turbidity.z);
      vec3 shade=mix(vec3(.326,.427,.498),vec3(.579,.691,.772),white);
      if(passVisible(40.))energy*=mix(vec3(1.),shade,concavity);
      markPass(40.,turbidity+vec3(concavity,.033*plate,.041*plate));
      s.N=n;
      s.emissive=max(energy,vec3(.0001));
    }
  `;
  function glass(cone,floating=false) {
    const key=floating?'floe':cone;
    if(materials.has(key)) return materials.get(key);
    const opt={name:cone?'Icicles and wet pendant drops':'Shore-fast ice',side:THREE.FrontSide};
    if(floating) {
      opt.name='Loose pancake ice';
      opt.vertex=/* glsl */`
        float phase=dot(p.xz,vec2(1.18,2.61));
        float heave=sin(phase-3.72*uTime)+.43*sin(.66*phase-1.58*uTime);
        p.y+=heave*.014-.023;
        p.x+=.017*sin(.68*phase-2.26*uTime);
        p.z+=.031*sin(phase*.83-2.46*uTime);
      `;
    }
    if(N.block) {
      opt.surface=/* glsl */`
        s.albedo=vec3(.394,.614,.728);
        s.rough=.245;
        s.F0=vec3(.021);
        s.coat=.246;
      `;
    } else {
      opt.unlit=true;
      opt.refract=true;
      opt.fragmentPars=L.optics+iceVolume;
      opt.surface=cone ? 'shadeCryolite(s,P,V,1.);' : 'shadeCryolite(s,P,V,0.);';
    }
    const m=L.material(cone?'icicle':'ice',opt);
    materials.set(key,m);
    return m;
  }
  function pendant(g,x,y,z,length,r,seed,wind=0) {
    // Work upward from the tip so the angular winding faces out. The upper
    // root has a tiny trumpet, as successive water films freeze around it.
    const count=length>.25?32:17;
    const sides=r>.014 ? 18 : 12;
    const initial=L.hash(seed,31,98);
    const ridge=4.7+7.2*L.hash(seed,71,128);
    const bend=.177*L.noise(.42,3.17,seed);
    let prior;
    for (let j=0;j<=count;j++) {
      const t=j/count, ring=g.count;
      const lean=wind*(1-t)*length+bend*r*t*(1-t);
      const episode=Math.sin(L.TAU*(ridge*t+initial+.124*Math.sin(t*4.312)));
      const rho=r*(.055+.72*Math.pow(t,.69)+.22*Math.pow(t,5.7))*(1+.039*episode);
      for (let i=0;i<=sides;i++) {
        const a=L.TAU*i/sides, cx=Math.cos(a),cz=-Math.sin(a);
        const channel=.036*Math.sin(3*a+initial*7+.71*t);
        const ice=rho*(1+.071*L.noise(4*cx+seed,j*.53+cz*2,seed)+channel);
        g.vertex(x+lean+cx*ice,y-length*(1-t),z+cz*ice+bend*r*(1-t),i/sides,t);
      }
      if(j) g.strip(prior,ring,sides,false,false);
      else for(let k=1;k<sides-1;k++)g.tri(ring,ring+k+1,ring+k);
      g.stitch(ring,ring+sides);
      prior=ring;
    }
    if (L.hash(seed,count,125)>.41) {
      const rr=Math.min(.0043,r*.35);
      const baseZ=z+bend*r;
      let last;
      for(let j=0;j<=11;j++) {
        const t=j/11,ring=g.count;
        const rad=rr*Math.sin(Math.PI*t)*(.92+.184*Math.sin(t*L.TAU));
        for(let i=0;i<=14;i++) {
          const a=L.TAU*i/14;
          g.vertex(x+wind*length+rad*Math.cos(a),y-length+rr*(2.64*t-2.17),
            baseZ-rad*Math.sin(a),i/14,-.1-.03*t);
        }
        if(j)g.strip(last,ring,14,false,false);
        g.stitch(ring,ring+14);
        last=ring;
      }
    }
  }
  Object.assign(L,{iceVolume,ice:()=>glass(false),icicle:()=>glass(true),floe:()=>glass(false,true),pendant});
})(Land);
