// LUNAR GEOLOGY AND THE APPARENT SKY. Everything sharing an environment ray
// uses this disc, including the inside of a crystal or an overhanging ice lip.
//  1. Constant solid-angle stellar distribution, 2. galactic stellar belt,
//  3. magnitude-luminosity curve, 4. resolved binary pairs, 5. spectral classes,
//  6. extinction, 7. scintillation, 8. valley inversion, 9. integrated core,
// 10. atmospheric seeing and spikes (01–10: 71_sky.js).
// 11. Circular body with a finite shoulder at its limb.
// 12. The terminator on an illuminated sphere; weak, colder earthlight beyond.
// 13. Overlapping flooded basins, dry, brighter feldspathic uplands and dust.
// 14. Relief of old impacts and an opaque cast across each bowl floor.
// 15. Unweathered, pale ejecta and rayed deposits aligned with impact centres.
// 16. Backscatter in the particulate regolith and limb roll-off.
// 17. Inner ice veil, 18. diffraction aureole, 19. cirrus halo, 20. base
// inversion, 21. mineral and molecular airglow (17–21: 70_aurora.js).
// 22. Suppression of faint sources in glare (71_sky.js).
// 23. Luminosity-class radii and halo wings (71_sky.js).
// 24. Stellar extinction through finite valley fog (71_sky.js).
// 25. A stochastic population of oblique, asymmetrically fractured rims.
// 26. Slumped arcuate terraces and radial deposits on larger bowl floors.
// 27. A population of falling plates carrying a vertical pillar, younger
//     oriented crystals and older diffuse scatterers (70_aurora.js).
// 28. Instrumental loss of stellar contrast in the auroral veil (71_sky.js).
// 29. Wavelength and brightness-dependent core/wing transfer (71_sky.js).
// 30. Ice plume over the houses, projected along stellar lines of sight.
// 31. Diffraction and light returned from the Moon in suspended crystals.
// 32. Grazing core to halo transfer through the valley atmosphere.
// 33. Saturated giants stand out above the unresolved population.
// 34. Curvature-corrected scattering across the gibbous terminator and limb.
// 35. Angular integration of the illuminated cap through aligned ice (70).
(() => {
  if(__STAGE__) {
    N.uniforms.uCelestialStudy=N.celestialStudy={value:new THREE.Vector2(0,100)};
  }
  N.celestialControl=__STAGE__?/* glsl */`
    uniform vec2 uCelestialStudy;
    bool skyPart(int i) {
      return float(i)<=uCelestialStudy.y && abs(float(i)-uCelestialStudy.x)>.25;
    }
  `:'#define skyPart(i) true\n';
  // An ice fog forms above the roofs where moist air off the river mixes
  // with convection from the village. The source stays fixed and the two
  // lifting air masses deform in the cross wind. Angle is not a sufficient
  // argument for this near field; the lower boundary of the chord is at
  // the entrance pupil. Coordinates and chord integrals here are in metres.
  N.uniforms.uColumnFoot={value:new THREE.Vector3()};
  N.iceColumn=/* glsl */`
    uniform vec3 uColumnFoot;
    float columnErfc(float x) {
      // Complementary probability of a normal variate to first order
      // at the centre and in the tails. Avoid subtracting two near-equal
      // bright terms when the plume lies almost wholly behind the eye.
      float p=abs(x);
      float s=1./(1.+.2316419*p);
      float g=1.330274429*s-1.821255978;
      g=g*s+1.781477937;
      g=g*s-.356563782;
      g=g*s+.319381530;
      float tail=s*g*.39894228*exp(-.5*p*p);
      return x>=0.?tail:1.-tail;
    }
    float iceChord(vec3 D,vec3 centre,vec3 scale,vec2 shear) {
      vec3 eye=uColumnFoot-centre;
      eye.y-=dot(eye.xz,shear);
      D.y-=dot(D.xz,shear);
      vec3 U=eye/scale;
      vec3 P=D/scale;
      float sigma=inversesqrt(max(1.e-9,dot(P,P)));
      vec3 axis=P*sigma;
      float shift=dot(axis,U);
      vec3 misses=U-shift*axis;
      float rim=dot(misses,misses);
      float chord=2.506628*sigma*exp(-.5*rim);
      return chord*columnErfc(shift);
    }
    vec2 iceColumn(vec3 D) {
      float drift=sin(.394*uTime+.683);
      float rate=sin(.513*uTime-.17*drift);
      vec3 wet=vec3(2.15+2.6*drift,8.19+.49*rate,18.91+1.02*rate);
      float lower=iceChord(D,wet,vec3(21.,2.68,6.38),vec2(-.041,.046));
      vec3 dry=wet+vec3(-5.91,3.71,-2.62+.62*drift);
      float upper=iceChord(D,dry,vec3(17.43,1.66,3.67),vec2(-.122,-.073));
      float deposition=.956+.044*drift;
      return vec2(.0426*lower,.026*upper)*deposition;
    }
  `;
  N.lunar=N.celestialControl+/* glsl */`
    float lunarBasin(vec3 n,vec3 centre,float breadth,float weather,float foot) {
      vec3 local=n-normalize(centre);
      float d=length(local);
      float distance=d*(1.+weather)-breadth;
      float blur=.013+.16*breadth+foot;
      float pond=1.-smoothstep(-blur,blur,distance);
      float fan=exp(-sq((distance-.059)/(.019+blur)));
      return -.27*pond+.027*fan;
    }
    vec2 lunarMare(vec3 n,float foot) {
      // The basalt sits within broad impact basins; dust brightens exposed
      // shores. A geodetic rotation is used so our ray is still continuous at
      // the tangent limb. Samples are never a planar map of the apparent moon.
      mat3 plate=mat3(.982,-.177,.069,.181,.978,-.097,-.050,.108,.993);
      vec3 q=plate*n;
      float shelf=noise3(q*6.42+2.16);
      float crack=noise3(q*18.16+13.8);
      float soil=noise3(q*63.7-7.4);
      float silt=1.-smoothstep(.36,1.1,63.7*foot);
      float pebbles=1.-smoothstep(.36,1.1,18.16*foot);
      float weather=(shelf-.5)*.343+(crack-.5)*.17*pebbles;
      float basin=lunarBasin(q,vec3(-.42,.39,.877),.364,weather,foot);
      basin+=lunarBasin(q,vec3(-.64,.041,.66),.284,-weather,foot);
      basin+=lunarBasin(q,vec3(-.32,-.12,.95),.163,-weather,foot);
      basin+=lunarBasin(q,vec3(.104,.33,.89),.214,weather,foot);
      basin+=lunarBasin(q,vec3(.331,.037,.917),.224,-weather,foot);
      basin+=lunarBasin(q,vec3(.574,-.29,.71),.176,weather,foot);
      basin+=lunarBasin(q,vec3(.794,.225,.611),.138,-weather,foot);
      float highland=.943+.076*(shelf-.5)+.12*(crack-.5)*pebbles;
      highland+=.093*(soil-.5)*silt;
      float tail=max(.526,highland+basin);
      return vec2(tail,sat(-basin*2.3));
    }
    // The tangent-plane signature of overlapping bowls. Each impact has a
    // fractured ridge, an inward-facing wall and, when large enough, a rebound
    // plug casting a distinct small shadow across the smooth impact melt.
    vec3 lunarCrater(vec2 p,vec2 root,float size,vec2 projectedSun,float elevation,float pitch) {
      float chance=hash12(root+size*.971);
      float sizeDraw=hash12(root+vec2(16.34,size));
      float radius=.053+.254*sizeDraw*sizeDraw;
      // Neighbouring bowls overlap; the angular wear on the rim is unique
      // to the impact. The effective spatial frequency is highest at the
      // inside wall, so attenuate angular relief before radial relief.
      float d=length(p);
      if(d>.96||chance<.186) return vec3(0.);
      vec2 radial=p/max(.00001,d);
      float toward=dot(radial,projectedSun);
      float age=.063+.937*hash12(root+vec2(4.1*size,36.8));
      float width=max(.0067,pitch*.47);
      float phase=6.283*hash12(root*1.79+vec2(size,.39));
      float arc=atan(radial.y,radial.x+.000001);
      float low=cos(3.*arc+phase);
      float angleWidth=pitch/max(.005,radius);
      float fracture=1.-smoothstep(.051,.221,angleWidth);
      float ring=radius;
      if(skyPart(25)) {
        float bias=cos(2.*arc+.418*phase);
        float wake=sin(5.*arc-phase+.673*low);
        float fissure=cos(13.*arc+phase-.431*low);
        float eccentricity=.019+.09*age;
        float rough=.026*wake+.049*low+.016*fissure*fracture;
        float wear=1.-smoothstep(.143,.637,angleWidth);
        ring*=1.+(eccentricity*bias+rough)*wear;
      }
      float inner=d-ring;
      float rim=exp(-sq(inner/(width+radius*.129)));
      float wall=exp(-sq((inner+.242*radius)/(width+radius*.144)));
      float floorDepth=1.-smoothstep(-.31*radius-width,width,inner);
      float shoulder=exp(-sq((inner-.18*radius)/(width+radius*.19)));
      float reach=radius*.164/max(.077,elevation);
      vec2 sunlight=p+projectedSun*reach;
      float eclipse=smoothstep(radius-width,radius+width,length(sunlight));
      float recess=.087*floorDepth+.41*eclipse*floorDepth;
      float peak=smoothstep(.16,.221,radius)*exp(-sq(d/(width+.119*radius)));
      float normalLight=.51*(shoulder-wall)*toward;
      if(skyPart(26)) {
        float r=d/ring;
        float arc0=sin(3.*arc+.773*low+phase);
        float arc1=sin(9.*arc+.727*arc0+phase);
        float shift=fracture*(.031*arc0+.041*arc1);
        float first=exp(-sq((r-.73+shift)/(.067+angleWidth)));
        float second=exp(-sq((r-.591-shift)/(.062+angleWidth)));
        float benches=.26*first-.243*second;
        float depth=smoothstep(.126,.292,radius);
        float slip=1.-smoothstep(.06,.47,angleWidth);
        float talus=exp(-sq((r-.498)/(.112+angleWidth)))*floorDepth;
        normalLight+=depth*slip*(benches*toward+.076*talus);
        float ejecta=max(0.,arc1*.36+.241*arc0+.24*low);
        normalLight+=fracture*ejecta*.173*shoulder;
      }
      float amount=(1.-smoothstep(.12,.91,pitch))*(1.-smoothstep(.74,.96,d));
      amount*=.43+.57*age;
      amount*=1./(1.+sq(.773*width/radius));
      return amount*vec3(normalLight-recess+.081*rim+.14*peak,rim,peak);
    }
    vec3 lunarImpact(vec2 q,float size,vec2 projectedSun,float elevation,float foot) {
      float pitch=foot*size;
      if(pitch>.91) return vec3(0.);
      // Independent geodetic tangent frames for different impact sizes.
      // Each possible origin can land anywhere inside its cell. Include
      // all centres close enough to have deposited material at this point.
      float psi=size*3.213+.446;
      mat2 R=mat2(cos(psi),sin(psi),-sin(psi),cos(psi));
      vec2 light=R*projectedSun;
      vec2 cell=R*q*size;
      vec2 root=floor(cell);
      vec3 geology=vec3(0.);
      for(int y=-1;y<=1;y++) {
        for(int x=-1;x<=1;x++) {
          vec2 site=root+vec2(float(x),float(y));
          vec2 offset=nlHash22(site+size*2.73);
          vec2 delta=cell-site-offset;
          if(dot(delta,delta)>.96*.96)continue;
          vec3 bowl=lunarCrater(delta,site,size,light,elevation,pitch);
          geology+=bowl;
        }
      }
      return geology;
    }
    vec2 raysFromImpact(vec3 n,vec3 centre,float size,float phase,float foot) {
      vec3 axis=normalize(centre);
      vec3 tangent=normalize(cross(vec3(0.,1.,0.),axis));
      vec3 base=cross(axis,tangent);
      vec3 d=n-axis;
      vec2 p=vec2(dot(d,tangent),dot(d,base));
      float r=max(.0001,length(d));
      float a=atan(p.y,p.x);
      // The angular spectrum becomes unresolved first near the origin. The
      // integral of those narrow streaks survives as a low albedo halo.
      float spread=foot/r;
      float broad=cos(7.*a+phase+.117*sin(3.*a+phase*.729));
      float secondary=sin(13.*a+.67*phase-.136*sin(8.*a));
      float alignment=pow(abs(.64*broad+.36*secondary),4.);
      float narrow=pow(abs(cos(25.*a+.883*phase)),11.);
      alignment=mix(alignment,.121,smoothstep(.018,.16,spread));
      narrow=mix(narrow,.172,smoothstep(.011,.103,spread));
      float envelope=exp(-r/(size*4.21));
      float rays=(.147+.47*alignment+.209*narrow)*envelope;
      float rim=exp(-sq((r-size)/(.219*size+foot)));
      float centreWell=exp(-sq(r/(.719*size+foot)));
      return vec2(rays+.188*rim-.256*centreWell,centreWell);
    }
    vec3 lunarRegolith(vec3 n,float mu,float mu0,float contrast) {
      // Surface-shadow hiding and a simple particulate single-scattering
      // approximation. The dark mare are less strongly retroreflective.
      float lit=sat(mu0);
      float view=sat(mu);
      float particulate=2.*lit/max(.003,lit+view);
      float opposition=pow(max(0.,dot(n,normalize(vec3(.211,.067,.98)))),5.);
      float shadowing=1.-.34*sq(1.-view);
      float soft=pow(lit,.358);
      float response=(.73*particulate+.27*soft)*shadowing;
      response*=.926+.155*opposition*(1.-.57*contrast);
      vec3 high=vec3(.996,.983,.966);
      vec3 low=vec3(.914,.959,1.017);
      return mix(high,low,contrast)*response;
    }
    float lunarSegment(float tangent,float sigma,float radius) {
      // Coverage of a Gaussian against a circular limb. The term in
      // sigma squared is the first correction to the half-plane integral.
      float correction=.5*sigma*sigma/max(.1,radius);
      float x=(tangent-correction)/sigma;
      return .5+.5*tanh(.79788456*(x+.044715*x*x*x));
    }
    vec3 moonSeeing(vec2 q,vec3 sun,float radius,float pixel) {
      vec2 axis=q/max(.0001,radius);
      float side=min(0.,dot(axis,sun.xy));
      float projection=sun.z*inversesqrt(sun.z*sun.z+side*side);
      float edge=skyPart(12)?projection:1.;
      float day=edge-radius;
      float wet=smoothstep(12.72,37.62,uTime);
      float turn=.5+.5*sin(.319*uTime+.181*sin(.47*uTime));
      float grain=.087+.047*wet+.023*turn;
      vec2 tall=normalize(vec2(-.13-.16*turn,1.));
      float normalWeight=dot(axis,tall);
      float stretch=1.+.169*normalWeight*normalWeight;
      float sigma=sqrt(sq(grain*stretch)+sq(pixel)*.08333);
      float crystal=lunarSegment(day,sigma,edge);
      float vapor=lunarSegment(day,sigma*1.867,edge);
      float lit=skyPart(12)?.5+.5*dot(axis,sun.xy)/.438:1.;
      float rim=.66+.51*lit;
      // Intermediate angles pick up more light from the centre of the
      // disc. Near the rim use the local single-scattering phase relation.
      float transfer=mix(1.,rim,smoothstep(.54,.924,radius));
      vec3 blue=vec3(.966,.974,1.)*vapor;
      vec3 warm=vec3(1.,.976,.904)*crystal;
      vec3 deflected=mix(warm,blue,.19)*transfer;
      return deflected*(1.-smoothstep(1.51,1.967,radius));
    }
    vec3 lunarRadiance(vec3 dir,float solidPitch) {
      if(!skyPart(11)) return vec3(0.);
      vec2 q;
      float r=nlMoonCoord(dir,q);
      if(r>1.967) return vec3(0.);
      vec3 sun=normalize(vec3(.408,.141,.902));
      float pixel=solidPitch/uLunarRadius;
      float air=skyPart(34)?.23+.29*smoothstep(11.6,39.2,uTime):0.;
      vec3 broad=vec3(0.);
      if(air>0.)broad=moonSeeing(q,sun,r,pixel)*vec3(6.17,6.06,5.814)*air;
      if(r>1.087) return broad;
      float z=sqrt(max(0.,1.-r*r));
      vec3 n=normalize(vec3(q,z));
      float elevation=skyPart(12)?dot(n,sun):1.;
      // Calibrate the footprint in the local angular units of a lunar radius.
      // Sampling requests from rough dielectric lobes remain stable since this
      // is not an implicit derivative at a divergent fragment or grazing edge.
      float foot=pixel*min(3.6,1./max(.01,z));
      float transition=.019+foot*.62;
      float day=smoothstep(-transition,transition,elevation);
      float limb=1.-smoothstep(.966-.35*pixel,1.017+.35*pixel,r);
      vec2 ground=skyPart(13)?lunarMare(n,foot):vec2(1.,0.);
      vec3 topographic=vec3(0.);
      if(skyPart(14)) {
        vec2 grazing=sun.xy-q*elevation;
        vec2 cell=q+vec2(.13,-.38)*n.z;
        topographic+=lunarImpact(cell,4.21,grazing,elevation,foot);
        topographic+=lunarImpact(cell,11.81,grazing,elevation,foot)*.873;
        topographic+=lunarImpact(cell,27.31,grazing,elevation,foot)*.62;
        topographic+=lunarImpact(cell,68.17,grazing,elevation,foot)*.43;
      }
      vec2 fresh=vec2(0.);
      if(skyPart(15)) {
        fresh+=raysFromImpact(n,vec3(-.104,-.652,.74),.032,1.786,foot);
        fresh+=raysFromImpact(n,vec3(-.328,.17,.914),.046,-.73,foot);
        fresh+=raysFromImpact(n,vec3(.428,-.351,.78),.024,.312,foot);
        fresh+=raysFromImpact(n,vec3(.91,-.251,.327),.049,2.147,foot);
      }
      vec3 material=skyPart(16)?lunarRegolith(n,z,elevation,ground.y):vec3(1.);
      float relief=clamp(ground.x+topographic.x+fresh.x,.137,1.56);
      float lightness=.058*topographic.y+.13*topographic.z;
      float powder=sat(.21*lightness+.18*fresh.y);
      material=mix(material,vec3(.99,.975,.958),powder);
      vec3 solar=material*vec3(8.96,8.53,7.54);
      vec3 earthlight=vec3(.031,.044,.063)*(.69+.31*z);
      return broad+(1.-air)*limb*relief*mix(earthlight,solar,day);
    }
    vec3 moonDisc(vec3 dir) {
      // A material sees the film projection. For a dispersed reflection this
      // is a lower bound on the footprint, evaluated before lobe filtering.
      return lunarRadiance(dir,2./max(1.,uRes.y*projectionMatrix[1][1]));
    }
  `;
})();
