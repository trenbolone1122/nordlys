// WATER / liquid core and moving interface.
// 01 Spline velocities and obstruction wakes.   02 Long freely travelling swell.
// 03 Pinned standing waves in the narrows.       04 Converging and returning ripples.
// 05 Shear between laminar pools and riffles.   06 Capillary combs and short chop.
// 07 Refracted riverbed and buried cobbles.     08 Wavelength-dependent path loss.
// 09 Scattered mineral flour.                   10 Fresnel and grazing occlusion.
// 11 Night sky on the dark water.               12 Moving spectral aurora bands.
// 13 Rippling moon and glitter path.            14 Long practical-light reflections.
// 15 Aerated water at standing crests.          16 Eddy foam filaments.
// 17 Discrete bubbles along the foam.           18 Frazil and margins of slush.
// 19 Ice shadows and a capillary dark line.     20 Cloudy patch under pancake ice.
// 21 Submerged quartz grains and caustics.      22 Contact highlights around stones.
// 23 Long-period pool oscillation.              24 Paired crest masking.
// 25 Braided shear from the slow edges.         26 Interstitial bubbles.
// 27 Draining walls and breaking film.          28 Speculars on domed bubble tops.
// 29 Rounded shingle and silt in eddies.        30 Refracted, moving bed caustics.
// 31 Occluding reflections of snowy banks.      32 Anisotropic window fans.
// 33 Interpolated crest gradients.             34 Rebound at the shelf.
// 35 Boulder meniscus and capillary rise.       36 Separating rim vortices.
// 37 Submerged returning bubble trains.         38 Shear, foam rafts and decay.
// 39 Interlocking frazil needles.               40 Interception by shelf and bank.
// 41 Directional scattering of the moon.        42 Pebble facets and caustic rims.
// 43 Wind-driven, dispersed waves across gliding water.
// 44 Grazing caustics on the tilted, folded fronts of the wavelets.
// 45 Thin, silver flecks carried off the nose of each breaking crest.
// 46 Local interruption of long reflected windows by transient steep folds.
// 47 Casement reveals, projected luminous area and direct-light occluders.
// 48 Resolving tongues of froth carried downstream around a submerged bar.
// Attached ice, separated rafts, bergy bits, slush and their snow mantle are
// individual solids in the shore generator. Water and plates occupy distinct
// depth samples; a cracked lip can expose open water at a grazing view.
((L)=>{
  let liquid;
  const swell=/* glsl */`
    in vec4 landData;
    in vec4 marginSight;
    in vec4 wetShore;
    // A standing term has no phase speed. The others use angular frequencies
    // sqrt(g k tanh(k h)) plus a mean Doppler shift along the current. Local
    // velocity variations are transported with finite memory in the fragment.
    float gravityTrain(vec2 p,vec2 k,float omega,float phase) {
      return sin(dot(k,p)-omega*uTime+phase);
    }
    float waterline(vec2 p,vec4 field,float depth,float shelf) {
      float turb=field.z;
      float a=gravityTrain(p,vec2(.73,2.71),6.12,.3);
      float b=gravityTrain(p,vec2(-1.62,3.12),6.8,1.41);
      float c=gravityTrain(p,vec2(2.58,1.17),5.6,2.04);
      float row=dot(p,vec2(.58,5.42))+.66*sin(dot(p,vec2(2.21,.68)));
      float d=sin(row+3.62*turb);
      float e=sin(.37+row*2.+2.82*field.w);
      float narrows=smoothstep(.078,.76,turb);
      float displacement=.0133*a+.0084*b+.006*c;
      displacement+=(.022*d+.006*e)*narrows*(1.+field.w);
      float contact=smoothstep(-.4,.62,shelf);
      return displacement*contact*smoothstep(.0,.35,depth);
    }
  `;
  const displacement=/* glsl */`
    vMotion=landData;
    vMargin=marginSight;
    vWetShore=wetShore;
    vRest=p.y;
    p.y+=waterline(p.xz,landData,uv.y,uv.x);
    // Pressure and buoyancy thicken the bead where water meets the
    // stone. Its broad wake advects; this contact remains fixed.
    float climb=exp(-max(0.,wetShore.x)*34.73)*wetShore.w;
    p.y+=climb*(.0048+.0023*landData.z);
  `;
  const surfaceFlow=/* glsl */`
    struct Reach {
      vec2 drive;
      vec2 along;
      vec2 across;
      float speed;
      float energy;
      float wake;
      float depth;
      float shelf;
      float detachment;
    };
    Reach reach() {
      Reach r;
      r.drive=vMotion.xy;
      r.speed=length(vMotion.xy);
      r.along=normalize(vMotion.xy+vec2(.001,.11));
      r.across=vec2(r.along.y,-r.along.x);
      r.energy=vMotion.z;
      r.wake=vMotion.w;
      r.depth=vUv.y;
      r.shelf=vUv.x;
      r.detachment=smoothstep(-.23,.35,vUv.x);
      return r;
    }
    // Two interleaved Lagrangian time windows. At reinitialisation both the
    // weight and its derivative are zero. This prevents fields from stretching
    // indefinitely or reversing periodically, even at the banks.
    struct Parcel {
      vec2 here;
      vec2 next;
      float weight;
    };
    Parcel backTrace(vec2 p,vec2 v,float duration,float phase) {
      float t=uTime/duration+phase;
      vec2 f=fract(t+vec2(0.,.5))-.5;
      Parcel s;
      s.here=p-f.x*duration*v;
      s.next=p-f.y*duration*v+vec2(9.165,12.877);
      s.weight=.5-.5*cos(TAU*f.x);
      return s;
    }
    float streamNoise(Parcel s,mat2 scale) {
      return mix(cField(scale*s.here),cField(scale*s.next),s.weight);
    }
    // Closed form sub-pixel box average of an unbroken train of wavelets.
    float riverSinc(float w) {
      float a=abs(w);
      return (a<.003?1.:sin(a)/a)*(1.-smoothstep(2.63,4.16,a));
    }
    vec2 waveSlope(vec2 p,vec2 k,float phase,float amplitude) {
      float theta=dot(p,k)+phase;
      float f=riverSinc(.5*dFdx(theta))*riverSinc(.5*dFdy(theta));
      return amplitude*k*cos(theta)*f;
    }
    vec2 longSlope(vec2 p) {
      vec2 s=waveSlope(p,vec2(.73,2.71),.3-6.12*uTime,.0133);
      s+=waveSlope(p,vec2(-1.62,3.12),1.41-6.8*uTime,.0084);
      return s+waveSlope(p,vec2(2.58,1.17),2.04-5.6*uTime,.006);
    }
    vec2 chokeSlope(vec2 p,Reach r) {
      float hump=dot(p,vec2(2.21,.68));
      float row=dot(p,vec2(.58,5.42))+.66*sin(hump);
      vec2 k=vec2(.58,5.42)+.66*vec2(2.21,.68)*cos(hump);
      vec2 s=k*(.022*cos(row+3.62*r.energy)+.012*cos(.37+2.*row+2.82*r.wake));
      return s*smoothstep(.078,.76,r.energy)*(1.+r.wake);
    }
    float fanTrain(vec2 p,float phase,float density) {
      float bed=cField(p*.72+phase*.01);
      float crest=sin(dot(p,vec2(.46,8.39))*density+phase+bed*4.57);
      float breaker=sin(dot(p,vec2(-2.44,14.68))*density+phase*1.21+3.61*bed);
      return .00386*crest+.0021*breaker;
    }
    vec3 slipNormal(vec3 P,Reach r) {
      Parcel parcel=backTrace(P.xz,r.drive,.974,.426);
      float h=mix(fanTrain(parcel.here,1.9-uTime*1.12,1.),
        fanTrain(parcel.next,4.7-uTime*.63,1.16),parcel.weight);
      float strength=mix(.49,1.58,r.energy)*r.detachment*cBW(cAA(P.xz*2.27));
      return cBump(vec3(0.,1.,0.),P,h*strength,.194);
    }
    vec3 capillary(vec3 P,Reach r,out float sigma) {
      Parcel parcel=backTrace(P.xz,r.drive*.92,.6831,.1286);
      float a=streamNoise(parcel,mat2(4.28,-2.17,1.42,8.27));
      float b=streamNoise(parcel,mat2(9.35,4.17,-1.69,21.2));
      float c=streamNoise(parcel,mat2(-18.24,16.81,-7.48,-34.08));
      float cap=.00182*a+.00092*b+.0003*c;
      float steepness=(1.17+r.energy*1.56)*(.72+.51*r.speed)*r.detachment;
      float area=cMetres(P);
      sigma=steepness*(.028+.045*smoothstep(.002,.144,area));
      return cBump(vec3(0.,1.,0.),P,cap*steepness,.179);
    }
    vec2 slowWater(vec2 p,Reach r) {
      // An eddy behind a large stone stores long wave energy after viscous
      // losses have removed the shorter wavelengths. Longitudinal amplitude
      // increases towards the bank before the waves die under the shelf.
      float gradual=smoothstep(.079,.63,r.depth);
      float local=sat(1.-.519*r.energy-.414*r.wake);
      float pool=r.detachment*local*(.39+.72*gradual);
      vec2 low=waveSlope(p,vec2(1.397,2.39),1.06-3.22*uTime,.0078);
      vec2 gravity=waveSlope(p,vec2(-2.96,3.42),3.02-4.52*uTime,.0054);
      vec2 west=waveSlope(p,vec2(4.82,1.67),.451-3.79*uTime,.0039);
      float slide=dot(p,vec2(.61,2.4));
      float interference=.57+.359*sin(slide-1.8*uTime);
      return (low+gravity*interference+west*(1.-interference))*pool;
    }
    vec3 shearLine(vec3 P,Reach r,out float gradient) {
      Parcel s=backTrace(P.xz,r.drive*.723,1.672,.984);
      Parcel eddies=backTrace(P.xz,r.drive*.399,2.917,.126);
      float tail=streamNoise(eddies,mat2(1.43,1.37,-.624,1.69));
      vec2 drift=r.across*tail*(.081+.083*r.wake);
      s.here+=drift;s.next+=drift;
      float finger=streamNoise(s,mat2(8.32,1.617,-.936,2.11));
      float warp=streamNoise(s,mat2(18.72,3.39,-1.631,7.04));
      float body=smoothstep(.077,.87,r.depth)*r.detachment;
      float slip=(1.-smoothstep(.129,3.164,r.shelf))*(.361+.639*r.speed);
      float stress=sat(.12+.91*r.wake+.47*slip+.31*r.energy);
      gradient=stress*cBand(finger+.38*warp,.117,.074+fwidth(finger)*.71);
      float reach=.33+.67*body;
      float delta=(.00267*finger+.000621*warp+.00471*tail)*stress*reach;
      return cBump(vec3(0.,1.,0.),P,delta,.146);
    }
    float crests(vec3 P,vec2 slope,Reach r) {
      // Project a horizon towards the moon over the previous and the
      // following short crests. The receding faces fall into the trough.
      vec2 source=normalize(uMoonCentre.xz);
      float grade=dot(slope,source);
      float ahead=dot(r.along,source);
      float along=dot(P.xz,vec2(.58,5.42));
      float first=sin(along+3.61*r.energy+.49*P.x);
      float following=sin(along*2.+.22+2.81*r.wake);
      float depression=sat(.49-.21*first-.179*following-.62*P.y);
      float lee=smoothstep(-.086,.34,grade+.051*ahead-.052);
      float strength=sat(.36*r.energy+.57*r.wake+.16*r.speed);
      return depression*lee*strength*r.detachment;
    }
    vec2 bedGradient() {
      // vN is the derivative of the static hydraulic lift, averaged across
      // common vertices and their neighbours one ribbon away. A screen
      // derivative of vRest alone jumps on each triangle diagonal.
      vec3 grad=normalize(vN);
      vec2 slope=-grad.xz/max(.234,grad.y);
      float limit=length(slope);
      return slope*(.623/(.623+limit*.731));
    }
    vec2 bankEcho(vec3 P,Reach r) {
      vec2 west=normalize(vec2(.947,.33));
      vec2 k=vec2(7.11,-1.64);
      float phase=.641*cField(P.xz*1.23);
      float distance=r.shelf;
      // At an oblique wall the local normal is the gradient of signed
      // distance back to the nearest plate. Reflect the travelling phase
      // at the wall, not at a fixed position in a screen-space image.
      vec3 field=cBump(vec3(0.,1.,0.),P,distance,.98);
      vec2 normal=normalize(-field.xz+.059*west);
      float across=abs(dot(normal,k));
      float loss=exp(-.717*max(0.,distance))*smoothstep(-.227,.089,distance);
      float along=dot(k,P.xz);
      float damp=1.-.66*r.wake;
      vec2 away=k-2.*normal*dot(normal,k);
      float front=along+phase-7.92*uTime;
      float back=front-2.*dot(normal,k)*distance;
      float resolved=cBW(cAA(P.xz)*1.89);
      vec2 a=cos(front)*k;
      vec2 b=cos(back)*away;
      float facing=smoothstep(.379,4.75,across);
      return (.00497*a+.00421*b)*loss*damp*facing*resolved;
    }
    vec2 capillaryRise(vec3 P,Reach r) {
      float x=vWetShore.x;
      float tilt=dot(vWetShore.yz,r.along);
      float lip=(.0048+.0023*r.energy)*vWetShore.w;
      float spread=clamp(.47*fwidth(x),.001,.164);
      float y=34.73*max(.0,x);
      float meniscus=34.73*lip*exp(-y)/(1.+spread*18.4);
      float slip=smoothstep(-.348,.648,-tilt);
      float wave=18.27*x-.37*sin(4.87*P.z+3.86*P.x)-4.28*uTime;
      float pinch=.0243*cos(wave)*exp(-max(x,.0)*4.31);
      float stepIn=cRamp(-.037,spread,x);
      return -vWetShore.yz*stepIn*(meniscus+pinch*slip*vWetShore.w);
    }
    // A long narrow pixel seen at grazing incidence still resolves many
    // waves normal to the stream. Integrating the spectrum with a circular
    // cutoff at the MAJOR axis of the footprint made these pools look like
    // streaks of cloth. Instead integrate each Fourier component along both
    // projected pixel axes and the shutter. A wave propagates under gravity
    // and surface tension relative to the water parcel. We also integrate
    // the second derivative: nearby crests squeezed onto a common front
    // concentrate their glints instead of simply increasing the roughness.
    vec3 freeFront(vec2 p,vec2 k,float height,float phase,float mass,float depth) {
      float wave=length(k);
      float tension=7.54e-5;
      float deep=1.-2./(1.+exp(min(13.,2.*wave*depth)));
      float freq=sqrt((9.813+tension*wave*wave)*wave*deep);
      float carrier=dot(p,k)-freq*uTime+phase;
      float energy=riverSinc(.5*dFdx(carrier))*riverSinc(.5*dFdy(carrier));
      float shutter=riverSinc(.0041667*(freq+dot(k,vec2(.117,.793))));
      float amplitude=height*energy*shutter*mass;
      vec2 slope=amplitude*k*cos(carrier);
      float compression=amplitude*wave*wave*sin(carrier);
      return vec3(slope,compression);
    }
    vec3 pressureFront(vec2 q,float shear,float curl,float depth) {
      // The mean water depth enters the dispersion relation. Rapid depth
      // differences are incorporated as finite phase lags at shoals; using
      // the age of the whole film here would stretch the spacing to zero.
      float lag=2.57*(.61-depth)+.493*curl;
      float first=.637*shear+.379*curl;
      float crossFront=.431*curl-.937*shear;
      vec3 s=freeFront(q,vec2(13.64,6.71),.00306,.179+first+lag,.91,.541);
      s+=freeFront(q,vec2(18.29,-5.77),.00217,1.463-crossFront+lag,.89,.493);
      s+=freeFront(q,vec2(23.717,12.42),.00192,4.82+first*1.47+lag,.73,.522);
      s+=freeFront(q,vec2(19.461,21.762),.00167,3.67+crossFront*.837,.95,.39);
      s+=freeFront(q,vec2(31.82,4.54),.00151,2.17+first*2.361,.68,.556);
      s+=freeFront(q,vec2(37.92,-8.12),.00107,1.991-crossFront*2.193,.78,.483);
      s+=freeFront(q,vec2(-26.33,17.61),.00221,.171+first*2.913,.62,.411);
      s+=freeFront(q,vec2(-46.92,-6.71),.000821,3.62-crossFront*3.371,.57,.439);
      s+=freeFront(q,vec2(60.31,13.72),.000678,5.69+first*2.871,.678,.416);
      s+=freeFront(q,vec2(78.36,-4.33),.00053,.47-crossFront*2.71,.46,.568);
      // The strongest opposing crests run across the channel. The steep
      // component of the returning train breaks into shorter wave packets
      // in the shadow of the lee eddies. It cannot maintain a plane lattice
      // of equal-strength breaking tips through an entire sheet of water.
      float packet=smoothstep(-.73,.756,curl-.44*shear);
      vec3 front=freeFront(q,vec2(5.19,24.17),.00197,.41+first*2.61,.72,.416);
      front+=freeFront(q,vec2(-7.41,33.91),.00134,.26-crossFront*2.73,.81,.473);
      front+=freeFront(q,vec2(-2.11,51.33),.00072,2.77+first*1.94,.48,.371);
      front+=freeFront(q,vec2(21.93,-34.71),.00087,4.19-first*2.17,.73,.423);
      return s*vec3(.89,.89,.437+.457*packet)+front*(.474+.661*(1.-packet));
    }
    vec4 transverseWave(vec3 P,Reach r) {
      vec2 base=vec2(.063,.815);
      vec2 p=P.xz-base*uTime;
      Parcel turn=backTrace(P.xz,.73*r.drive,1.717,.375);
      float shear=streamNoise(turn,mat2(.971,.213,-.39,1.344));
      float crest=streamNoise(turn,mat2(1.973,-.321,.813,2.711));
      float curl=streamNoise(turn,mat2(3.457,-1.417,-.372,1.661));
      float inWind=smoothstep(-.42,.64,.67*shear+.34*crest+.21*curl+.214);
      float shallow=smoothstep(-.198,.19,r.shelf)*smoothstep(.031,.327,r.depth);
      float drag=1.-.47*max(.0,1.-1.986*r.shelf);
      float speed=smoothstep(.162,1.27,r.speed);
      float strength=(.41+.62*inWind+.486*r.energy+.293*r.wake)
        *shallow*max(.083,drag)*(.66+.448*speed);
      // Two interleaved streamline charts with a continuous first
      // derivative at their ends. The small local velocity correction
      // vanishes in a still pool where wave motion remains visible.
      Parcel fluid=backTrace(p,.537*(r.drive-base),1.183,.612);
      vec2 slip=vec2(curl,-shear)*(.016+.046*r.wake);
      vec3 now=pressureFront(fluid.here+slip,shear,crest,r.depth);
      vec3 next=pressureFront(fluid.next+slip,shear,crest,r.depth);
      vec3 field=mix(now,next,fluid.weight);
      float norm=sqrt(mix(1.,.53,4.*fluid.weight*(1.-fluid.weight)));
      field*=strength/max(.67,norm);
      float pressure=.28*field.z+.31*inWind+.211*crest+.294*r.wake;
      float front=smoothstep(.026,1.293,pressure);
      float tip=smoothstep(.78,1.84,pressure-.14*curl+.17*shear);
      float concentration=sat(.707*front+.44*tip);
      return vec4(field.xy*(1.+.39*tip),concentration,shallow*inWind);
    }
    vec3 moveSurface(vec3 P,Reach r,out float rough,out vec4 transverse) {
      vec2 slope=vec2(0.);
      markPass(1.,vec3(.29+.51*r.drive.x,.23*r.speed,.18+.54*r.energy));
      vec2 g=longSlope(P.xz)*r.detachment;
      if(passVisible(2.)) slope+=g;
      markPass(2.,vec3(.216+4.2*g,sat(.5+11.*P.y)));
      vec2 standing=chokeSlope(P.xz,r)*r.detachment;
      if(passVisible(3.)) slope+=standing;
      markPass(3.,vec3(abs(standing)*6.,r.energy));
      vec3 ground=cBump(vec3(0.,1.,0.),P,vRest,.38);
      if(passVisible(4.)) slope-=ground.xz;
      markPass(4.,vec3(abs(ground.xz)*4.7,r.wake));
      vec3 slip=slipNormal(P,r);
      if(passVisible(5.)) slope-=slip.xz;
      markPass(5.,vec3(.23+4.26*slip.xz,slip.z*5.+.21));
      float sigma;
      vec3 comb=capillary(P,r,sigma);
      if(passVisible(6.)) slope-=comb.xz;
      markPass(6.,vec3(.18+5.37*comb.xz,sigma*3.));
      vec2 slow=slowWater(P.xz,r);
      if(passVisible(23.))slope+=slow;
      markPass(23.,vec3(abs(slow)*18.,length(slow)*9.1));
      float slipBand;
      vec3 running=shearLine(P,r,slipBand);
      if(passVisible(25.))slope-=running.xz;
      markPass(25.,vec3(abs(running.xz)*8.74,slipBand));
      vec2 settled=bedGradient();
      if(passVisible(33.))slope+=settled+ground.xz;
      markPass(33.,vec3(.193+1.53*settled,3.51*length(settled+ground.xz)));
      vec2 echoed=bankEcho(P,r);
      if(passVisible(34.))slope+=echoed;
      markPass(34.,vec3(abs(echoed)*8.931,length(echoed)*11.3));
      vec2 bead=capillaryRise(P,r);
      if(passVisible(35.))slope+=bead;
      markPass(35.,vec3(length(bead)*4.3,abs(bead)*5.17));
      transverse=transverseWave(P,r);
      if(passVisible(43.))slope+=transverse.xy;
      markPass(43.,vec3(.16+2.786*transverse.xy,transverse.z));
      rough=clamp(.035+sigma+.042*r.energy,.031,.38);
      return normalize(vec3(-slope.x,1.,-slope.y));
    }
  `;
  const transmission=/* glsl */`
    // Trace the transmitted direction into the resolved opaque layer. UV and
    // image-space depth travel together. Foreground silhouettes in this copy
    // must not leak into water; an uncovered ray sees analytic glacial gravel.
    bool channelUV(vec3 p, out vec2 uv, out float d) {
      vec4 eye=viewMatrix*vec4(p,1.);
      vec4 clip=projectionMatrix*eye;
      d=-eye.z;
      uv=.5+.5*clip.xy/max(clip.w,.0001);
      return d>.02&&all(greaterThan(uv,vec2(.001)))&&all(lessThan(uv,vec2(.999)));
    }
    vec3 bedStone(vec2 p) {
      float chert=cField(p*4.18);
      float gabbro=cField(p*13.9+chert);
      float quartz=cField(p*57.16+gabbro);
      vec3 colour=mix(vec3(.018,.026,.029),vec3(.076,.082,.081),.5+.44*chert);
      return colour*(.82+.43*gabbro+.29*quartz);
    }
    struct ShingleCell {
      vec2 local;
      vec3 seed;
      float distance1;
      float distance2;
    };
    ShingleCell riverGravel(vec2 p) {
      ShingleCell g;
      g.distance1=9.;g.distance2=13.;
      vec2 index=floor(p);
      for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++) {
        vec2 id=index+vec2(i,j);
        vec3 seed=landHash(id,103773u);
        vec2 offset=.139+.722*seed.xy;
        vec2 rel=p-id-offset;
        vec2 local=cSpin(seed.z*4.331-1.233)*rel;
        float aspect=.641+.836*seed.y;
        local*=vec2(aspect,1./aspect);
        float d=dot(local,local)*(.793+.358*seed.x);
        if(d<g.distance1) {
          g.distance2=g.distance1;
          g.distance1=d;
          g.local=local;
          g.seed=seed;
        } else if(d<g.distance2)g.distance2=d;
      }
      return g;
    }
    vec3 visibleGravel(vec2 p,Reach r,out float surface) {
      // Hydraulic sorting: coarse material on the fast part of the bed,
      // quartz on the weather side of a stone, silt in its narrow lee.
      vec2 w=p*vec2(37.13,41.17);
      float patchy=cField(p*2.478);
      float dust=cField(p*121.31);
      float detail=cField(p*463.812);
      ShingleCell g=riverGravel(w+patchy*.316);
      float boundary=positiveSqrt(g.distance2)-positiveSqrt(g.distance1);
      float width=cAA(w);
      float face=smoothstep(-.106+width*.31,.196+width*.31,boundary);
      float dry=sat(.23+.42*r.wake-.29*r.speed+.113*patchy);
      float cap=sat(.52+.26*g.seed.z+.29*patchy+.18*dust);
      float quartz=pow(g.seed.x,4.)*(.58+.42*detail);
      float wet=dot(g.local,r.along);
      vec3 stone=mix(vec3(.029,.041,.056),vec3(.108,.093,.079),cap);
      stone+=quartz*vec3(.074,.089,.071);
      stone*=.79+.26*dust-.41*wet;
      vec3 silt=vec3(.042,.046,.036)*(.83+.32*patchy+.27*detail);
      surface=cBW(width*.868)*sat(.88-.44*dry);
      return mix(silt,stone,face*(1.-dry));
    }
    vec3 pebbleFace(vec2 p,vec3 normal,Reach r,float key,out float amount) {
      vec2 u=p*vec2(37.13,41.17)+.316*cField(p*2.478);
      ShingleCell grain=riverGravel(u);
      float size=cAA(u);
      float aa=clamp(size*.433,.017,.33);
      float radius=.247+.217*grain.seed.y;
      float reach=positiveSqrt(grain.distance1);
      float other=positiveSqrt(grain.distance2);
      float interior=1.-cRamp(radius,aa,reach);
      float gap=cRamp(.037,aa,other-reach);
      vec2 local=grain.local/max(.11,radius);
      float height=positiveSqrt(1.-dot(local,local));
      vec2 slope=floor(local*2.93+.5)*.331;
      vec3 facet=normalize(vec3(slope.x,.27+height,slope.y));
      vec3 beam=refract(-uMoonCentre,normal,1./1.3334);
      float square=sat(dot(facet,-beam));
      // The caustic moves across the mineral as the water surface crosses
      // the illumination ray. A dark crescent lies behind the grain.
      vec2 axis=normalize(beam.xz+vec2(.03));
      float rim=cBand(reach-.824*radius,.043,aa);
      float crescent=rim*smoothstep(-.37,.517,dot(local,-axis)+.11*normal.z);
      float shade=smoothstep(.171,.781,dot(local,axis));
      float mica=smoothstep(.61,.977,grain.seed.x);
      float flashes=sat(.24+.63*key+.25*r.energy);
      vec3 quartz=mix(vec3(.045,.038,.037),vec3(.123,.139,.148),mica);
      vec3 body=quartz*(.451+.886*square*flashes);
      vec3 light=vec3(.188,.226,.243)*crescent*flashes;
      vec3 cavity=vec3(.009,.013,.019)*(.91-.57*shade);
      amount=cBW(size*.884)*sat(interior+.69*rim+.38*shade);
      return mix(cavity,body,gap*interior)+light;
    }
    vec3 bedFocus(vec3 P,vec3 n,Reach r,float lengthInWater,float key) {
      // The receiver is downstream of the point at which the incident ray
      // meets the free surface. Project two differential rays to the same
      // depth; their area ratio is the irradiance concentration at the bed.
      vec3 D=refract(-uMoonCentre,n,1./1.3334);
      float height=max(.021,r.depth+P.y);
      float axis=height/max(.263,-D.y);
      vec2 at=P.xz+D.xz*axis;
      vec2 u=dFdx(P.xz),v=dFdy(P.xz);
      vec2 a=dFdx(at),b=dFdy(at);
      float start=abs(u.x*v.y-u.y*v.x);
      float arrive=abs(a.x*b.y-a.y*b.x);
      float focus=min(4.2,start/max(.00000014,arrive));
      Parcel current=backTrace(at,r.drive*.616,1.37,.47);
      float band=streamNoise(current,mat2(12.19,4.71,-.819,9.627));
      float lace=cBand(band,.087,.053+fwidth(band)*.56);
      float attenuate=exp(-2.94*(axis+lengthInWater));
      float skylight=smoothstep(.05,.98,r.shelf);
      float intensity=(.32*focus+.66*lace)*attenuate*skylight*key;
      return vec3(.174,.227,.254)*intensity;
    }
    vec3 transmitWater(vec3 P,vec3 D,float depth,out float lengthInWater,out float found) {
      float reach=clamp((depth+P.y)/max(.22,-D.y),.017,1.54);
      float entry=-(viewMatrix*vec4(P,1.)).z;
      vec3 gravel=bedStone(P.xz+D.xz*reach);
      float nearT=.011,farT=reach*1.68;
      found=0.;
      vec3 hit=gravel;
      for(int i=0;i<6;i++) {
        float t=mix(nearT,farT,.535);
        vec2 uv;
        float dist;
        if(!channelUV(P+D*t,uv,dist)) break;
        vec4 readback=textureLod(uRefract,uv,.46);
        if(readback.a<entry-.053) break;
        if(readback.a>dist) nearT=t;
        else {
          farT=t;
          hit=readback.rgb;
          found=1.;
        }
      }
      float weight=smoothstep(.036,.144,farT)*found;
      lengthInWater=mix(reach,farT,weight);
      return mix(gravel,min(hit,vec3(.175,.214,.236)),weight);
    }
    vec3 underwater(vec3 P,vec3 V,vec3 n,Reach r,float key,out float bedDepth) {
      vec3 D=refract(-V,n,1./1.3334);
      float hit;
      vec3 stone=transmitWater(P,D,r.depth,bedDepth,hit);
      vec2 bedPosition=P.xz+D.xz*bedDepth;
      float pebbles;
      vec3 shingle=visibleGravel(bedPosition,r,pebbles);
      if(passVisible(29.))stone=mix(stone,shingle,pebbles*mix(.94,.419,hit));
      markPass(29.,shingle*(4.19+3.49*pebbles));
      float amount;
      vec3 cut=pebbleFace(bedPosition,n,r,key,amount);
      if(passVisible(42.))stone=mix(stone,cut,amount*(.86-.44*hit));
      markPass(42.,cut*amount*6.53);
      // The first six accumulations are the wet, glancing liquid surface,
      // lit but not yet transmitting a resolved image of the stones.
      float tilt=sat(dot(n,normalize(vec3(.37,.93,.044))));
      vec3 c=vec3(.00237,.00353,.00571);
      if(passVisible(1.))
        c+=vec3(.0147,.024,.036)*tilt*(.61+r.energy)*(.42+r.speed);
      if(!passVisible(7.))c+=vec3(.062,.083,.103)*pow(sat(dot(n,V)),3.);
      if(passVisible(7.)) c=stone;
      markPass(7.,stone*4.7+vec3(.017*hit));
      vec3 absorb=exp(-bedDepth*vec3(7.08,6.04,5.19));
      float colourShift=sat(r.depth*.741);
      if(passVisible(8.)) c*=absorb;
      markPass(8.,absorb*3.81);
      vec3 mineral=mix(vec3(.00454,.00957,.01328),vec3(.00186,.00306,.00411),colourShift);
      float turbidity=.535+.208*cField(P.xz*.576)+.215*r.energy;
      vec3 forward=mineral*(1.-absorb)*turbidity*(.55+.61*key);
      if(passVisible(9.)) c+=forward;
      markPass(9.,forward*38.);
      return c;
    }
    vec3 glacialFlour(vec3 P,Reach r,float lengthInWater,float key) {
      float grain=cField(P.xz*139.5);
      float bar=cField(P.xz*27.153+2.04*grain);
      float inclusion=smoothstep(.62,.83,grain+.34*bar);
      Parcel stream=backTrace(P.xz,r.drive*.28,1.285,.174);
      float caustic=abs(streamNoise(stream,mat2(4.2,-.93,1.78,6.7)));
      float fade=exp(-6.74*lengthInWater);
      float focus=cBand(caustic,.032,.047);
      return key*vec3(.154,.232,.262)*(inclusion+.33*focus)*fade;
    }
  `;
  const reflectance=/* glsl */`
    // Hill and bank silhouettes reduce the sky visibility at low angles.
    // Twice-buffered sky illumination passes over the same local normal as
    // the glitter path; chromatic arcs retain their hue at grazing incidence.
    float riverVisibility(vec3 R,Reach r) {
      float alpine=.222+.064*sin(6.74*R.x+.482)+.037*sin(14.9*R.x);
      float farRidge=smoothstep(alpine-.075,alpine+.056,R.y);
      float motte=sat(abs(dot(R.xz,r.across))*1.26);
      float embankment=smoothstep(-.21,.57,R.y+r.shelf*.244-.227*motte);
      return (.195+.805*farRidge)*(.52+.48*embankment);
    }
    vec3 moonOnWater(vec3 P,vec3 V,vec3 R,float rough,Reach r,float key) {
      float a=sat(dot(R,uMoonCentre));
      float spread=max(uLunarRadius,rough*.49);
      float peak=exp(-1.27*(1.-a)/sq(spread));
      vec2 toward=normalize(uMoonCentre.xz);
      vec2 bearing=normalize(R.xz+vec2(0.,.0001));
      float offAxis=toward.x*bearing.y-toward.y*bearing.x;
      float track=cGaussian(offAxis/(.032+.079*rough))*
        cGaussian((R.y-uMoonCentre.y)/(.115+.317*rough))*sat(dot(bearing,toward));
      float shape=sat(.41+.33*cField(P.xz*vec2(2.48,6.426))+.35*r.energy);
      vec3 direct=moonDisc(R);
      return key*(direct*.247+uMoonColor*(2.84*peak+.142*track*shape));
    }
    vec3 capillaryMoon(vec3 P,vec3 R,Reach r,float rough,float key,vec3 direct) {
      // Unresolved short ripples scatter predominantly across the wind.
      // Conserve the area of the direct lobe as the bright core opens into
      // a dimmer elliptical family of interrupted highlights.
      vec3 moon=normalize(uMoonCentre);
      vec3 x=normalize(vec3(moon.z,0.,-moon.x));
      vec3 z=cross(x,moon);
      Parcel light=backTrace(P.xz,r.drive*.614,.873,.584);
      float fold=streamNoise(light,mat2(4.71,2.986,1.673,8.41));
      float ribbon=streamNoise(light,mat2(12.84,-2.13,.718,23.74));
      vec2 ray=vec2(dot(R,x),dot(R,z));
      float energy=sat(.13+.628*r.energy+.391*r.wake);
      float jitter=clamp(abs(fwidth(ray.x))+.572*abs(fwidth(ray.y)),.0,.17);
      float width=max(.0073,rough*.49);
      float major=width*(1.+.82*energy)+.56*jitter;
      float minor=width*(1.+.32*energy)+.38*jitter;
      vec2 projected=ray/vec2(minor,major);
      float lobe=exp(-.572*dot(projected,projected))*width*width/(major*minor);
      float side=smoothstep(.68,.98,dot(R,moon));
      float cracks=smoothstep(-.491,.398,fold+.58*ribbon+.241);
      float visibility=(.217+.763*cracks)*key*side;
      float fraction=sat(.263+.687*energy+.578*jitter);
      vec3 scattered=2.73*uMoonColor*lobe*visibility;
      return mix(direct,scattered,fraction);
    }
    vec3 streaks(vec3 P,vec3 V,vec3 R,float rough,Reach r) {
      vec3 recovered=reflect(-V,vec3(0.,1.,0.));
      // The first lobe resolves individual windows; the second integrates
      // roughness below a pixel and opens the long broken vertical streaks.
      vec3 lobe=lampStreak(P,normalize(mix(R,recovered,.337)),r.across,.16+rough*.71);
      float flare=sat(.27+r.energy*.67+r.wake*.26);
      vec3 path=lampStreak(P,normalize(mix(R,recovered,.81)),r.across,.238+rough*.35);
      float ripple=.52+.38*cField(vec2(P.x*.61,P.z*6.923-uTime*4.83));
      float broken=smoothstep(.28,.86,ripple);
      return lobe*4.46+path*(.092+.643*broken)*(.64+.5*flare);
    }
    vec3 bankImage(vec3 P,vec3 R,Reach r,float rough,out float occupied) {
      // Each bank carries its measured snow height and the true distance
      // to the receiver. Follow the reflected ray to a locally oblique bank,
      // melting the silhouette over the pixel's projected vertical footprint.
      float side=dot(R.xz,r.across);
      vec2 left=vMargin.xz;
      vec2 right=vMargin.yw;
      vec2 margin=side>0.?right:left;
      float positive=abs(side);
      float d=max(.027,(margin.x-1.72)/max(.021,positive));
      vec3 at=P+R*d;
      float cornice=cField(vec2(at.z*.483,at.x*.214));
      float scuff=cField(vec2(at.z*1.672,at.y*2.47));
      float folded=.726*margin.y+.148*cornice+.081*scuff;
      float cover=smoothstep(.011,.447,positive);
      float blur=clamp(.019+fwidth(at.y)*.317+d*rough*.436,.067,2.17);
      float face=1.-cRamp(folded,blur,at.y);
      float above=smoothstep(-.47,.133,at.y);
      occupied=cover*face*above*exp(-.051*d)*r.detachment;
      float snowBand=cRamp(.386-.047*cornice,blur,.17+at.y);
      vec3 undercut=vec3(.037,.081,.116)*(.681+.28*scuff);
      vec3 iceWhite=vec3(.216,.241,.276)*(.813+.071*cornice+.11*scuff);
      float west=smoothstep(-.062,.274,side);
      vec3 porch=vec3(.191,.157,.103)*(.56+.26*cornice);
      vec3 cold=mix(undercut,iceWhite,snowBand);
      float washed=smoothstep(3.4,81.,P.z);
      return mix(cold,porch,(1.-west)*.243*washed);
    }
    vec3 windowFan(vec3 P,vec3 R,vec3 V,float rough,Reach r) {
      // Integrate several facets whose slope distribution is elongated in
      // the direction of flow. A resolved lamp smears as the moving slope
      // turns; its tail is spread over a much larger family of orientations.
      vec3 median=reflect(-V,vec3(0.,1.,0.));
      float bend=dot(R.xz-median.xz,r.across);
      vec3 binormal=vec3(r.across.x,0.,r.across.y);
      float turbulent=.54*r.energy+.26*r.speed+.26*r.wake;
      float sigma=.079+.231*rough+.084*turbulent;
      Parcel eddy=backTrace(P.xz,r.drive,.879,.127);
      float mask=streamNoise(eddy,mat2(2.11,.744,-.467,6.172));
      float strip=smoothstep(-.51,.6,mask+.176*r.energy);
      float width=.0043+.0177*turbulent;
      float fan=.76*width*sin(P.z*7.114+P.x*2.642-5.61*uTime);
      vec3 variable=normalize(mix(median,R,.24+.417*turbulent));
      vec3 a=normalize(variable+binormal*(fan-width-.21*bend));
      vec3 b=normalize(variable+binormal*(fan+width-.21*bend));
      float movement=smoothstep(.31,.96,strip+turbulent*.31);
      vec3 narrow=lampStreak(P,a,r.across,sigma+.045);
      vec3 broad=lampStreak(P,b,r.across,sigma+.197);
      vec3 light=mix(narrow,broad,.473+.291*mask);
      float chamber=smoothstep(17.,79.,P.z);
      float tint=1.-.52*chamber;
      float strobeFree=.43+.681*movement;
      return light*strobeFree*(.483+5.19*chamber)*mix(vec3(1.194,1.058,.784),
        vec3(.929,.853,.741),tint)*(.097+.903*r.detachment);
    }
    vec3 crestCaustic(vec3 P,vec3 V,vec3 n,Reach r,float key,vec4 transverse) {
      // The intersection of two crest systems contains a steep, unresolved
      // distribution of normals. Evaluate the lunar half direction in the
      // local tangent frame of the moving water. A broader variation across
      // a fold than along it makes separate elliptical flecks. Its area is
      // capped by the amount of convergence from the wave integral above.
      vec3 h=normalize(V+uMoonCentre);
      vec3 R=reflect(-V,n);
      vec3 crossWind=normalize(vec3(.929,.0,-.371)+vec3(.184*r.across.x,0.,.184*r.across.y));
      vec3 a=normalize(cross(crossWind,n));
      vec3 b=cross(n,a);
      vec2 uv=vec2(dot(h,b),dot(h,a));
      float front=transverse.z;
      float steep=smoothstep(.051,.201,length(transverse.xy));
      float exposed=smoothstep(.116,.58,r.energy+.17*transverse.w+.234*r.wake);
      vec2 width=vec2(.217,.103)+vec2(.226,.114)*front+vec2(.049,.035)*exposed;
      vec2 filterWidth=min(vec2(.136),.343*fwidth(uv));
      vec2 blur=sqrt(width*width+filterWidth*filterWidth);
      vec2 projected=uv/blur;
      float fall=exp(-.5*dot(projected,projected))*width.x*width.y/(blur.x*blur.y);
      float incidence=sat(dot(n,h));
      float area=front*front*front*(.29+.71*steep);
      float folded=smoothstep(.321,.869,incidence)*(.46+.54*exposed);
      float horizon=smoothstep(.003,.093,dot(V,n))*smoothstep(-.11,.28,dot(n,uMoonCentre));
      float film=cDielectric(max(.013,dot(V,h)),1./1.3334);
      float sheen=film*fall*area*folded*horizon*r.detachment;
      vec3 star=uMoonColor*key*sheen*4.917;
      float above=smoothstep(.021,.483,R.y);
      vec3 cold=vec3(.057,.089,.116)*area*above*(.13+.34*exposed);
      return star+cold;
    }
    float transientOccluder(vec3 n,vec3 V,vec4 transverse,Reach r) {
      // At very small incidence the back of a taller wave intercepts part
      // of the reflected light path. Break up the window fan here, before
      // the shorter scattered reflection is added back in under the foam.
      float view=sat(dot(n,V));
      float horizon=1.-smoothstep(.089,.437,view);
      float flank=abs(dot(transverse.xy,r.across));
      float tilted=smoothstep(.029,.113,flank);
      float height=sat(.26*r.wake+.371*transverse.z+.47*tilted);
      float lee=sat(.717+.283*transverse.w);
      return height*horizon*lee;
    }
    vec3 riverLight(vec3 base,vec3 P,vec3 V,vec3 n,Reach r,float rough,float key,vec4 transverse) {
      float grazing=max(.004,dot(V,n));
      float fresnel=cDielectric(grazing,1./1.3334);
      float film=cMask(grazing,rough*.551);
      vec3 R=reflect(-V,n);
      float visibility=riverVisibility(R,r);
      float outgoing=fresnel*film*visibility;
      vec3 result=base;
      if(passVisible(10.)) result*=1.-.76*fresnel;
      markPass(10.,vec3(fresnel,visibility*.39,outgoing));
      vec3 env=sky(R,rough);
      float neutral=dot(env,vec3(.236,.61,.154));
      vec3 moonlight=vec3(.766,.849,.996)*neutral*outgoing*.749;
      if(passVisible(11.)) result+=moonlight;
      markPass(11.,moonlight*6.);
      vec3 bands=(env-neutral)*outgoing*.44;
      if(passVisible(12.)) result+=bands;
      markPass(12.,max(bands*12.,vec3(0.)));
      vec3 gleam=moonOnWater(P,V,R,rough,r,key);
      vec3 diffuse=capillaryMoon(P,R,r,rough,key,gleam);
      if(passVisible(41.))gleam=diffuse;
      markPass(41.,diffuse*2.413);
      if(passVisible(13.)) result+=gleam*mix(.54,1.,visibility);
      markPass(13.,gleam*1.6);
      vec3 light=streaks(P,V,R,rough,r)*(.38+.62*r.detachment);
      vec3 silver=crestCaustic(P,V,n,r,key,transverse);
      if(passVisible(44.))result+=silver;
      markPass(44.,silver*4.47);
      float block=transientOccluder(n,V,transverse,r);
      if(passVisible(46.))light*=1.-.92*block;
      markPass(46.,vec3(block,block*.43,.526*length(light)*block));
      if(passVisible(14.)) result+=light;
      markPass(14.,light);
      float covered;
      vec3 opposite=bankImage(P,R,r,rough,covered);
      vec3 shore=opposite*fresnel*film*(.416+.357*visibility);
      if(passVisible(31.)) {
        vec3 previous=moonlight+bands;
        result+=covered*(shore-previous*.83)*.69;
      }
      markPass(31.,covered*(opposite*1.28+shore*6.));
      vec3 fan=windowFan(P,R,V,rough,r);
      if(passVisible(46.))fan*=1.-.79*block;
      if(passVisible(32.))result+=fan;
      markPass(32.,fan*2.7);
      markPass(40.,vec3(blockedLamps,.31*blockedLamps,admittedLamps)*4.6);
      markPass(47.,removedRays*vec3(2.76,4.19,7.61));
      return max(result,vec3(.00041,.00068,.00132));
    }
  `;
  const froth=/* glsl */`
    struct FoamCell {
      float core;
      float band;
      float film;
      float wall;
      float voids;
      vec2 dome;
    };
    FoamCell bubbleCell(vec2 p,float radius) {
      // A weighted power diagram around stable nuclei. Subtract the young
      // bubble's squared radius from its distance field: large cells displace
      // small ones and several neighbours can share the same draining edge.
      float pressure=1.611;
      float next=2.841;
      float ring=1.,thickness=.041;
      vec2 normal=vec2(0.);
      float filling=0.;
      vec2 c=floor(p);
      float amp=cField(p*.196);
      float exposure=cField(p*.321+vec2(-1.42,3.29));
      float aa=cAA(p);
      for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++) {
        vec2 id=c+vec2(i,j);
        vec3 h=landHash(id,1223u);
        vec3 h2=landHash(id,173844u);
        vec2 centre=id+.089+.822*h.xy;
        vec2 offset=(p-centre);
        offset.y*=.712+.481*h2.z;
        float span=mix(.034,radius+.263,sq(h.z))*(.861+.327*h2.x);
        float d=length(offset);
        float cost=d*d-span*span;
        if(cost<pressure) {
          next=pressure;
          pressure=cost;
          normal=offset/max(.011,span);
          ring=d-span;
          filling=h2.y;
          thickness=.036-.027*h2.x;
        } else if(cost<next)next=cost;
      }
      float limited=cBW(aa*.926);
      float shell=cBand(ring,thickness,.009+aa*.429);
      float body=1.-cRamp(-.023,.006+aa*.54,ring);
      float beard=sat(.46+amp*.517+.196*exposure);
      float wet=next-pressure;
      float wall=1.-cRamp(thickness,.014+aa*.526,wet);
      float cells=smoothstep(-.341,.64,amp-.13*exposure);
      FoamCell b;
      b.band=limited*shell*beard;
      b.core=limited*body*(.49+.48*filling);
      b.film=limited*cells*sat(.319+.544*exposure+.39*filling);
      b.wall=limited*wall*beard;
      b.voids=(1.-wall)*(1.-body);
      b.dome=clamp(normal,-1.,1.)*body*limited;
      return b;
    }
    vec3 bubbleQuadrant(vec2 p,FoamCell large,vec3 V,float key) {
      // Interstitial micro-bubbles have a second, uncorrelated distribution
      // and occupy voids outside larger cells. Integrate their coverage.
      vec2 w=mat2(2.81,-1.42,1.42,2.81)*p+vec2(13.43,-4.718);
      vec3 h=landHash(floor(w),122781u);
      vec2 q=fract(w)-(.233+.533*h.xy);
      float span=.043+.201*h.z;
      float aa=cAA(w);
      float field=length(q)-span;
      float cap=cBand(field,.036,.007+aa*.396);
      float fill=1.-cRamp(-.018,.006+aa*.436,field);
      float grains=(.54*cap+.27*fill)*cBW(aa*.686)*large.voids;
      float drain=large.band*.272+large.wall*.494;
      vec2 tangent=large.dome*.86;
      vec3 normal=normalize(vec3(tangent.x,positiveSqrt(1.-dot(tangent,tangent)),tangent.y));
      vec3 look=reflect(-V,normal);
      float moon=exp(-37.*(1.-sat(dot(look,uMoon))))*key*3.273;
      float rim=pow(1.-sat(dot(normal,V)),3.);
      float catchLight=large.core*(.37*rim+moon+.073*sat(look.y));
      return vec3(grains,drain*large.film,catchLight);
    }
    float slushSkin(vec3 P,Reach r) {
      Parcel parcel=backTrace(P.xz,r.drive*.15,2.39,.241);
      float matting=streamNoise(parcel,mat2(7.56,-1.28,2.16,4.52));
      float fraction=streamNoise(parcel,mat2(19.42,4.71,.43,26.9));
      float shoreline=1.-smoothstep(-.068,.624,r.shelf+.321*matting);
      return shoreline*sat(.36+.51*matting+.58*fraction);
    }
    vec2 frazilBrush(vec2 p,vec2 current) {
      // Interlocking stems in adjacent cells overlap their own square.
      // Keep the glint on a narrow side face instead of lighting the
      // whole length when only its upper edge grazes the moon.
      vec2 cover=vec2(0.);
      float aa=clamp(.53*cAA(p),.004,.16);
      vec2 start=floor(p);
      for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++) {
        vec2 id=start+vec2(i,j);
        vec3 seed=landHash(id,81942u);
        vec2 center=id+.116+.77*seed.xy;
        vec2 delta=p-center;
        float angle=2.713*seed.z+.583*current.x;
        vec2 q=cSpin(angle)*delta;
        float d=abs(q.x);
        float tip=1.-cRamp(.249+.383*seed.x,aa,d);
        float width=.014+.037*tip*(.27+.73*seed.y);
        float root=1.-cRamp(width,aa,abs(q.y));
        float side=cBand(q.y-.7*width,.012,aa);
        cover=max(cover,vec2(root*tip,side*tip*seed.x));
      }
      return cover*cBW(cAA(p)*1.27);
    }
    vec3 snowNeedles(vec3 P,Reach r,vec3 V,vec3 n,float key,float slush) {
      Parcel trap=backTrace(P.xz,r.drive*.114,2.193,.374);
      vec2 newIce=frazilBrush(trap.here*77.9,r.along);
      vec2 raft=frazilBrush(trap.next*73.6,r.along);
      vec2 ice=mix(newIce,raft,trap.weight);
      float edge=1.-smoothstep(-.087,.911,r.shelf);
      float glare=cCelestial(reflect(-V,n),V,.089);
      vec3 flakes=vec3(.246,.349,.436)*ice.x*(.32+.68*key);
      vec3 highlight=uMoonColor*ice.y*(.17+.54*glare)*key;
      return (flakes+highlight)*slush*edge;
    }
    vec3 squeeze(vec3 P,Reach r,float key) {
      // Oscillating eddies separate to either side of a standing crest.
      // The void preceding the high leading edge is the small roll of
      // water returning underneath it. The wider pale patches sit behind.
      Parcel centre=backTrace(P.xz,r.drive*.417,1.376,.329);
      float lee=streamNoise(centre,mat2(2.29,-.847,.61,3.48));
      float curl=streamNoise(centre,mat2(6.17,1.627,2.643,-6.538));
      float cliff=dot(normalize(vN).xz,r.along);
      float over=smoothstep(-.113,.397,-cliff+.21*curl);
      float pulse=smoothstep(.074,.67,r.wake+.19*r.energy+.247*lee);
      float nappe=smoothstep(-.03,.146,vRest+.067*curl);
      float shadow=over*pulse*(.49+.51*nappe);
      float mirror=nappe*pulse*(1.-over)*(.361+.239*key);
      float grain=streamNoise(centre,mat2(17.13,-.617,1.338,11.163));
      float state=smoothstep(-.517,.612,.92*lee+.463*curl+.23*grain-.067);
      return vec3(shadow,mirror,state);
    }
    vec3 risingAir(vec3 P,Reach r,float key,float dust) {
      // Older foam travels downstream just below the water with less
      // lateral motion. Trace its delayed light through a path proportional
      // to the time since it left the underside of the white water.
      vec2 from=P.xz-r.drive*.376;
      Parcel deep=backTrace(from,r.drive*.57,1.763,.713);
      float cloud=streamNoise(deep,mat2(4.16,-1.14,.661,2.471));
      float far=streamNoise(deep,mat2(13.21,-.347,-3.87,7.63));
      float volume=smoothstep(-.361,.472,cloud+.381*far);
      float source=sat(.65*r.wake+.217*r.energy+.16*dust);
      float depth=.037+.186*volume+.063*r.speed;
      vec3 absorb=exp(-vec3(6.713,4.85,3.12)*depth);
      vec3 colour=vec3(.183,.273,.341)*(.32+.68*key);
      return colour*absorb*sq(source)*volume*(.38+.417*r.detachment);
    }
    vec3 shedFoam(vec3 P,vec3 V,vec3 n,Reach r,vec4 transverse,float key) {
      // A small hollow behind the converging wave carries a broken
      // necklace of recently entrained bubbles. Align the wisps with
      // the local flow; short fragments can survive a wave period or
      // two but disappear into the still pool by the next bend.
      Parcel tide=backTrace(P.xz-.084*r.drive,.923*r.drive,1.411,.843);
      float wake=streamNoise(tide,mat2(2.73,.61,-.89,1.713));
      float fold=streamNoise(tide,mat2(6.419,-1.933,.718,2.91));
      float striae=streamNoise(tide,mat2(18.73,3.461,-1.787,5.924));
      float compression=transverse.z;
      float reef=sat(.63*r.wake+.173*transverse.w+.387*r.energy+.267*wake+.13*fold);
      float torn=smoothstep(.34,.74,reef+.541*striae);
      float facet=smoothstep(.369,.983,compression+.17*fold);
      float glare=sat(dot(reflect(-V,n),uMoonCentre));
      float tilted=smoothstep(.016,.104,abs(dot(transverse.xy,r.across)));
      float silver=pow(glare,7.)*key*tilted;
      // A released bubble is no longer phase-locked to the original front.
      // Resolve the young wet nose and a tongue of aerated drift following
      // it; the older tongue is whiter, but smaller bubbles absorb its peak.
      float stream=streamNoise(tide,mat2(5.73,.738,-1.433,1.116));
      float seam=streamNoise(tide,mat2(15.78,2.171,-4.769,3.542));
      float bead=streamNoise(tide,mat2(2.92,11.46,6.26,8.18));
      float front=stream+.473*seam+.168*striae;
      float edges=cBand(front-.161,.116,.092+.311*fwidth(front));
      float sheet=smoothstep(-.463,.687,front+.419*bead-.13*wake);
      float lace=edges*smoothstep(.19,.744,reef+.42*bead);
      float nearBreak=smoothstep(.223,.91,r.wake+.413*r.energy);
      float local=facet*torn*(.23+.619*sheet);
      float coverage=(local+lace*(.261+.253*nearBreak))*(.129+.672*reef)*r.detachment;
      vec3 white=mix(vec3(.076,.121,.166),vec3(.382,.447,.488),key);
      return coverage*(white*(.371+.367*tilted)+.426*silver*uMoonColor);
    }
    vec3 foamStreak(vec3 P,vec3 n,Reach r,float key,float oldFilm) {
      // The outer wake continues beyond the last short standing crest.
      // The two leaves of the wake have different release phases and the
      // transverse gradients comb them into several much finer threads.
      // Use independent lifetimes, all with zero slope on reset.
      float loft=sat(.76*r.wake+.41*r.energy+.21*oldFilm);
      float shear=length(vec2(dFdx(r.speed),dFdy(r.speed)));
      float spin=sat(.731*shear/max(.0017,cAA(P.xz)));
      float curl=dot(n.xz,r.across);
      vec2 uv=P.xz+(.024*curl+.063*r.wake)*r.across;
      Parcel early=backTrace(uv,r.drive*.927,1.631,.217);
      Parcel late=backTrace(uv+.132*r.along,r.drive*.841,2.411,.773);
      float swirl=streamNoise(late,mat2(2.447,-.759,.513,.84));
      float centre=streamNoise(early,mat2(4.411,-1.747,1.043,1.23));
      float strand=streamNoise(early,mat2(17.83,3.21,-3.781,2.494));
      float bead=streamNoise(late,mat2(46.839,7.793,-9.31,19.74));
      float drag=streamNoise(late,mat2(9.713,-1.343,2.48,3.173));
      float trail=centre+.461*swirl+.149*strand-.184*curl;
      float narrow=.079+.069*loft+.061*spin;
      float coverage=cBand(trail-.17,narrow,.063+.47*fwidth(trail));
      float bank=cBand(trail+.247,narrow*.54,.037+.51*fwidth(trail));
      float corrugation=drag+.337*strand-.136*centre;
      float thread=cBand(corrugation-.134,.052,.043+.48*fwidth(corrugation));
      float freckle=smoothstep(-.167,.739,bead+.161*swirl+.517*drag);
      float sheet=smoothstep(.147,.857,loft+.321*spin+.279*swirl);
      float mouth=smoothstep(.183,.721,r.wake+.39*loft+.17*oldFilm);
      float sail=smoothstep(-.61,.737,swirl-.191*drag);
      float rake=coverage*(.25+.49*freckle+.27*thread)+.531*bank*thread;
      vec3 pigment=mix(vec3(.089,.136,.194),vec3(.361,.457,.501),key);
      return pigment*sheet*mouth*(.36+.64*sail)*rake*r.detachment;
    }
    vec3 breakingWater(vec3 base,vec3 P,vec3 V,vec3 n,Reach r,float key,vec4 transverse) {
      Parcel parcel=backTrace(P.xz,r.drive*.869,1.476,.861);
      float wisps=streamNoise(parcel,mat2(9.183,2.12,-2.674,3.147));
      float flakes=streamNoise(parcel,mat2(18.57,1.93,-6.7,16.417));
      float pulse=sat(r.wake*1.56+.22*r.energy);
      vec3 eddy=squeeze(P,r,key);
      float rake=dot(r.along,vWetShore.yz);
      float near=(1.-smoothstep(-.16,.354,vWetShore.x))*vWetShore.w;
      float separation=near*smoothstep(-.81,.214,rake);
      float feed=sat(.157+.643*eddy.z+.476*eddy.y+.111*separation);
      float cluster=smoothstep(.097,.543,feed+.227*flakes+.071*wisps-.087);
      float rafts=cluster*sat(.261+.754*eddy.z+.42*eddy.y);
      float rise=smoothstep(.042,.18,P.y+.036*wisps);
      vec3 pale=mix(vec3(.053,.091,.126),vec3(.337,.398,.432),key);
      float air=rise*pulse*sat(.36+.56*wisps+.34*flakes);
      vec3 result=base;
      if(passVisible(36.)) {
        result*=1.-.41*eddy.x;
        air=sat(air*(.264+.913*eddy.z)+eddy.y*.796);
      }
      markPass(36.,eddy*vec3(1.,1.34,.37));
      vec3 returnAir=risingAir(P,r,key,air);
      if(passVisible(37.)) result+=returnAir;
      markPass(37.,returnAir*5.27);
      if(passVisible(15.)) result=mix(result,pale*.53,air);
      markPass(15.,vec3(air,.192*pulse,rise));
      float lace=1.-smoothstep(.008,.172,abs(wisps+.27*flakes));
      float line=pow(max(0.,pulse),1.69)*lace*sat(.66+.36*flakes);
      float bead=smoothstep(-.057,.547,flakes+.44*wisps-.193*eddy.x);
      float filmLine=rafts*(.34*line+.473*bead*pulse);
      if(passVisible(38.))line=filmLine;
      markPass(38.,vec3(rafts*pow(pulse,1.06),filmLine,bead*separation));
      if(passVisible(16.)) result=mix(result,pale,line*.81);
      markPass(16.,vec3(.9*line,.27*pulse,.24*lace));
      vec2 first=parcel.here*vec2(84.03,72.46);
      vec2 second=parcel.next*vec2(86.35,73.421);
      FoamCell young=bubbleCell(first,.271);
      FoamCell old=bubbleCell(second,.214);
      float cells=mix(.64*young.band+.11*young.core,.69*old.band+.09*old.core,parcel.weight);
      float sheet=sat(air*.91+line+.38*pulse);
      float caps=sheet*cells;
      if(passVisible(17.)) result+=pale*caps;
      markPass(17.,vec3(cells*.58,caps,caps*1.78));
      float frazil=slushSkin(P,r);
      if(passVisible(18.)) result=mix(result,pale*.641,frazil*.77);
      markPass(18.,vec3(frazil));
      vec3 needles=snowNeedles(P,r,V,n,key,frazil);
      if(passVisible(39.))result+=needles;
      markPass(39.,needles*4.768);
      float edge=1.-smoothstep(-.11,.38,r.shelf);
      if(passVisible(19.)) result*=1.-.56*edge;
      markPass(19.,vec3(edge));
      float skim=(1.-smoothstep(.03,.72,r.shelf))*sat(.73+wisps*.107);
      if(passVisible(20.)) result+=vec3(.005,.013,.017)*skim;
      markPass(20.,skim*vec3(.24,.57,.72));
      float ring=rise*pulse*step(.007,vRest);
      vec3 R=reflect(-V,n);
      float spark=pow(sat(R.y),8.)*sat(1.-abs(n.x)*4.72)+.37*max(0.,dot(R,uMoon));
      vec3 spray=ring*key*vec3(.128,.157,.217)*spark;
      if(passVisible(22.)) result+=spray;
      markPass(22.,spray*4.61+vec3(.146*ring));
      vec3 newFilm=bubbleQuadrant(first,young,V,key);
      vec3 oldFilm=bubbleQuadrant(second,old,V,key);
      vec3 foam=sheet*mix(newFilm,oldFilm,parcel.weight);
      if(passVisible(26.))result+=pale*foam.x;
      markPass(26.,vec3(foam.x*2.41));
      float face=mix(young.film*(1.-young.wall),old.film*(1.-old.wall),parcel.weight);
      float film=face*sheet;
      if(passVisible(27.)) {
        result=mix(result,base,.447*film);
        result+=pale*foam.y*1.28;
      }
      markPass(27.,vec3(film,foam.y*3.3,film*.47+foam.y));
      vec3 domes=(vec3(.63,.79,.921)+.39*uMoonColor)*foam.z;
      if(passVisible(28.))result+=domes;
      markPass(28.,domes*2.71);
      vec3 dislodged=shedFoam(P,V,n,r,transverse,key);
      if(passVisible(45.))result+=dislodged;
      markPass(45.,dislodged*4.72);
      vec3 train=foamStreak(P,n,r,key,rafts);
      if(passVisible(48.))result+=train*.764;
      markPass(48.,train*4.42);
      return result;
    }
  `;
  const waterRays=/* glsl */`
    uniform highp sampler2D uShelfEnvelope;
    vec4 channelLayer(int col,float row) {
      float f=clamp(row,0.,3071.99998);
      int first=min(3071,int(floor(f)));
      vec4 a=texelFetch(uShelfEnvelope,ivec2(col,first),0);
      vec4 b=texelFetch(uShelfEnvelope,ivec2(col,first+1),0);
      return mix(a,b,f-float(first));
    }
    float frozenHeight(vec3 point) {
      // Piecewise upper envelope of a transect normal to the valley:
      // tip, centre and fixed support of the raft, then three measured
      // snow grades. A ray over the open channel has no interception.
      float row=1536.+point.z*8.;
      vec4 plan=channelLayer(0,row);
      bool west=point.x<.5*(plan.x+plan.y);
      float signX=west?-1.:1.;
      float gap=signX*(point.x-(west?plan.x:plan.y));
      if(gap<-.24)return -1.;
      float bank=signX*(point.x-(west?plan.z:plan.w));
      vec4 flank=channelLayer(1,row);
      vec4 chest=channelLayer(2,row);
      vec4 high=channelLayer(3,row);
      vec2 shelf=west?flank.xz:flank.yw;
      vec2 shoulder=west?chest.xz:chest.yw;
      vec2 meadow=west?high.xz:high.yw;
      float rate=gap/max(.13,gap-bank);
      float toe=mix(shelf.x,shelf.y,smoothstep(.0,.517,rate));
      float head=mix(toe,shoulder.x,smoothstep(.517,1.,rate));
      float field=mix(head,shoulder.y,smoothstep(.0,.716,bank));
      field=mix(field,meadow.x,smoothstep(.716,1.941,bank));
      field=mix(field,meadow.y,smoothstep(1.941,3.767,bank));
      return mix(-.47,field,smoothstep(-.24,.086,gap));
    }
    float shelfSilhouette(vec3 P,vec3 path,float aperture,float sigma) {
      // A lamp only contributes along rays physically able to reach the
      // water. Resolve near contact first and let the solid angle of the
      // visible part of an extended window vary continuously along its fan.
      float fraction=1.;
      float low=smoothstep(.061,.537,path.y);
      for(int j=0;j<15;j++) {
        float roll=(float(j)+1.)/15.53;
        float t=roll*(.431+.569*roll);
        vec3 query=P+t*path;
        float terrain=frozenHeight(query);
        float shade=query.y-terrain;
        float soft=.041+t*(.113+.29*aperture+.177*sigma);
        fraction=min(fraction,smoothstep(-soft,soft,shade));
      }
      float spill=.047+.047*sigma;
      return low*mix(spill,1.,fraction);
    }
  `;
  const warmPath=/* glsl */`
    float blockedLamps=0.;
    float admittedLamps=0.;
    vec3 removedRays=vec3(0.);
    float windowOpening(int id,vec4 axis,vec3 toward,float range,float sigma) {
      // The emitter coordinate sits forward of the glass for the
      // lighting solve. Move the ray back from that plane to the sash
      // to obtain its incidence on the two columns of three panes.
      // Each rail stands proud of the glass, and the deep bottom ledge
      // masks part of the lowest pair when seen from the water.
      vec3 local=axis.xyz*.192-toward*range;
      float cosine=max(.001,dot(normalize(local),axis.xyz));
      vec3 across=normalize(cross(vec3(0.,1.,0.),axis.xyz));
      vec3 vertical=cross(axis.xyz,across);
      float front=max(.01,dot(local,axis.xyz));
      float left=abs(dot(local,across))/front;
      float down=max(.0,-dot(local,vertical))/front;
      float width=axis.w;
      float height=nlPracticalData(id,8).x;
      vec2 panel=max(vec2(.013),vec2(.5*(width-.05),(height-.088)/3.));
      float ledge=down*.155+.041;
      float mullion=left*.046;
      float jamb=left*.081;
      float rail=down*.044+.013;
      float q0=max(.0,panel.x-mullion);
      float q1=max(.0,panel.x-jamb);
      float middle=max(.0,panel.y-rail);
      float low=max(.0,panel.y-ledge);
      float clear=(q0+q1)*(2.*middle+low);
      float fraction=clear/max(.0021,width*height);
      // A narrow pane at long range is smaller than a facet lobe.
      // Intersect the angular box and lobe one dimension at a time.
      // Two glass faces transmit; grazing rays return into the room.
      vec2 cone=vec2(.0041+.006*sigma,.047+.139*sigma);
      vec2 angular=vec2(width*cosine,height)/range;
      vec2 resolved=angular/sqrt(angular*angular+cone*cone);
      float glass=.042+.958*pow(1.-min(cosine,1.),5.);
      return fraction*resolved.x*resolved.y*(1.-glass)*(1.-glass);
    }
    float practicalImage(int id,vec3 P,vec3 lamp,float range,vec4 axis,float kind,float sigma) {
      // Finite glass and bright metal doors do not form equally long
      // reflections. Integrate over the luminous area, retaining the
      // bright core of a resolved street lamp. Where the shared shadow
      // projection is valid it also cuts out eaves, trunks and posts.
      float wall=nlLampVisibility(id,P,vec3(0.,1.,0.));
      if(kind<.5)return wall*windowOpening(id,axis,lamp,range,sigma);
      if(kind<1.5)return wall;
      float pane=dot(-lamp,axis.xyz);
      float shade=smoothstep(.019,.619,pane);
      float solid=1./(1.+sq((.024+.081*sigma)*range));
      return wall*shade*solid;
    }
    // Integrate a window's angular extent against the anisotropic slope
    // distribution rather than drawing a blurred reflection of the whole bank.
    // A bank-intersection test suppresses rays buried below the snowy brow.
    vec3 lampStreak(vec3 P,vec3 R,vec2 crossChannel,float sigma) {
      int row=int(floor((P.z-uGrid.y)*uGrid.z));
      ivec2 size=textureSize(uRiverLink,0);
      if(row<0||row>=size.y) return vec3(0.);
      vec2 viewed=normalize(R.xz+vec2(.00001));
      float footprint=clamp(.22*fwidth(R.x),.0007,.006);
      vec3 weighted=vec3(0.);
      for(int group=0;group<5;group++) {
        vec4 indices=texelFetch(uRiverLink,ivec2(group,row),0);
        if(indices.x<.5) break;
        for(int lane=0;lane<4;lane++) {
          int address=int(indices[lane]+.01)-1;
          if(address<0) break;
          vec3 path=nlPracticalData(address,0).xyz-P;
          vec2 toward=normalize(path.xz+vec2(.0001));
          float align=dot(viewed,toward);
          if(align<.994) continue;
          vec4 energy=nlPracticalData(address,1);
          if(energy.w>2.5) continue;
          vec4 axis=nlPracticalData(address,2);
          float range=max(.29,length(path));
          vec3 lamp=path/range;
          bool pole=energy.w>.5&&energy.w<1.5;
          float facing=pole?1.:smoothstep(-.04,.64,dot(-lamp,axis.xyz));
          if(facing<.001) continue;
          float lateral=dot(toward,crossChannel);
          vec2 screen=lateral>0.?vMargin.yw:vMargin.xz;
          float crest=screen.x*lamp.y/(.078+abs(lateral));
          float occlusion=smoothstep(.51,1.08,crest/max(.1,screen.y));
          float shelter=mix(.036,1.,occlusion);
          float side=viewed.x*toward.y-viewed.y*toward.x;
          float aperture=axis.w*(.093+.062*facing)/range;
          float width=.0009+aperture+.006*sigma+footprint;
          float core=exp(-.84*sq(side/width));
          float wing=exp(-.64*sq(side/(2.17*width)));
          float fall=exp(-.59*sq((lamp.y-R.y)/(.062+.174*sigma)));
          float douse=1./(1.+.00192*range*range);
          float energyScale=(pole?.169:.241)*fall*(core+.153*wing);
          float limit=shelfSilhouette(P,path,axis.w,sigma);
          blockedLamps+=energyScale*(1.-limit);
          admittedLamps+=energyScale*limit;
          if(passVisible(40.))shelter*=limit;
          vec3 light=sqrt(energy.rgb)*energyScale*douse*facing*shelter;
          float open=practicalImage(address,P,lamp,range,axis,energy.w,sigma);
          removedRays+=light*(1.-open);
          if(passVisible(47.))light*=open;
          weighted+=light;
        }
      }
      return weighted*vec3(1.,.768,.421);
    }
  `;
  function water() {
    if(liquid) return liquid;
    const opt={name:'Braided meltwater, slush and long reflections',unlit:true,
      refract:!N.block,cast:false,vertexPars:swell,vertex:displacement,
      varyings:'varying vec4 vMotion; varying vec4 vMargin; varying vec4 vWetShore; varying float vRest;'};
    if(N.block) {
      opt.fragmentPars='float shelfSilhouette(vec3 p,vec3 ray,float a,float s) {return 1.;}\n'+warmPath;
      opt.surface=/* glsl */`
        vec3 n=normalize(vec3(.084*sin(P.z*15.+P.x*7.-uTime*3.),1.,.056*sin(P.x*3.-P.z*23.)));
        vec3 R=reflect(-V,n);
        s.emissive=vec3(.0028,.0038,.0059)+sky(R,.125)*.134+moonDisc(R)*.22;
        vec2 across=normalize(vec2(vMotion.y+.11,-vMotion.x));
        s.emissive+=lampStreak(P,R,across,.26)*3.61;
      `;
    } else {
      opt.uniforms={uShelfEnvelope:{value:L.riverShelter()}};
      opt.fragmentPars=L.optics+surfaceFlow+transmission+waterRays+warmPath+reflectance+froth;
      opt.surface=/* glsl */`
        Reach r=reach();
        float rough;
        vec4 transverse;
        vec3 n=moveSurface(P,r,rough,transverse);
        float key=moonShadow(P,vec3(0.,1.,0.));
        float shelter=crests(P,-n.xz/max(n.y,.021),r);
        if(passVisible(24.))key*=1.-.879*shelter;
        markPass(24.,vec3(shelter));
        float depthInWater;
        vec3 basal=underwater(P,V,n,r,key,depthInWater);
        vec3 grains=glacialFlour(P,r,depthInWater,key);
        markPass(21.,grains*8.2);
        if(passVisible(21.)) basal+=grains;
        vec3 folds=bedFocus(P,n,r,depthInWater,key);
        if(passVisible(30.))basal+=folds;
        markPass(30.,folds*23.6);
        vec3 c=riverLight(basal,P,V,n,r,rough,key,transverse);
        if(passVisible(24.))c*=1.-.412*shelter;
        s.emissive=breakingWater(c,P,V,n,r,key,transverse);
        s.N=n;
      `;
    }
    return liquid=L.material('water',opt);
  }
  L.water=water;
})(Land);
