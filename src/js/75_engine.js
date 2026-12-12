// IDLING / the engine is parked. The only motion here is suspended matter.
//  1. Fluted lens and asymmetric cutoff, projected with the ground's shadow map.
//  2. A finite, elliptical ice-haze beam with forward scattering.
//  3. Condensation nuclei pull filaments out of the engine's warm air.
//  4. Separated louvres entrain cold air into each stream of steam.
//  5. Temperature-gradient displacement of rays behind the rising steam.
//  6. Rhythmic low outlet jet with staggered puffs, no moving snowmobile.
//  7. Plume rolls off the hot pipe, then lifts and shears down the bank.
//  8. Light from the red tail lens runs into the cooling plume.
//  9. A Kelvin unstable, expanding torus leaves each train of engine pulses.
// 10. Fresh condensate slips through the cores of each pair of vortices.
// 11. Cooling fingers separate over the actual slotted radiator openings.
// 12. Forward air column extinguished at the reflector's first occluder;
//     only the near motes and humidity around the source remain behind it.
// 13. The engine pulses entrain the crosswind above the wake. A bent,
//     cooling jet leaves the snowmobile on the lee side, not across the lane.
// 14. Ground return of the headlight in cool vent fog above the bonnet.
// 15. Angular polarisation and finite-aperture contact in the shaft.
// 16. Torn suspension of settled spindrift sparkling in the projected shaft.
// 17. Warm radiator air draws open a vortex at the edges of the grille.
// 18. Moulded cover intercept and a turbulent boundary film around the rim.
// 19. A distinct supersaturated skin a few cm above the warm vanes.
// 20. Mixed-phase droplets carried briefly in the lifting plume, then
//     trapped in the cold return flow over the churned snow.
// 21. A bank of eleven stop lamps. Resolve the emitting areas in the
//     exhaust, including rib transmission and the housing shadow (45).
// 22. The lamp and the eye see different depths of suspended water (46).
// 23. Droplets and new ice at the outer edge scatter differently (47).
((A)=>{
  const {v}=N;
  const projector=/* glsl */`
    float airDensity(vec3 q,float pitch) {
      vec3 axis=uAirFlow;
      float forward=dot(axis,q);
      vec3 across=normalize(cross(axis,vec3(0.,1.,0.)));
      vec3 vertical=cross(across,axis);
      vec2 r=vec2(dot(across,q),dot(vertical,q));
      // Reconstruct the physical lip in vehicle coordinates from the same
      // bevels as the glass in 65. Its centre is 17 mm behind the origin,
      // while the cheeks are aft by more than a tenth of a metre.
      float separation=forward;
      float film=0.;
      if(airLayer(24)&&forward<.241) {
        float corner=r.x/.247;
        float c2=min(1.,corner*corner);
        float edge=.087-.053*c2*sqrt(c2);
        float w=(q.y-.002-.044*c2)/edge;
        float flank=1.-smoothstep(.861,1.022,max(abs(corner),abs(w)));
        float z=dot(normalize(vec3(axis.x,.0,axis.z)),q);
        float sag=.017+.107*c2+(.024*w+.013)*w;
        float face=z+sag;
        separation=mix(forward,face,flank*(1.-smoothstep(.093,.24,forward)));
        float curl=airBell((abs(r.x)-.105)*21.3);
        float wet=mix(.21,.87,curl)*airBell(w*1.26);
        film=flank*wet*exp(-32.7*abs(face));
      }
      if(separation<.0) return 0.;
      float distanceM=max(.0,forward);
      vec2 profile=r/(vec2(.163,.068)+distanceM*vec2(.49,.251));
      float envelope=1.-smoothstep(.67,1.42,length(profile));
      float bloom=airBall(profile*1.74);
      float start=smoothstep(.0,.007,separation);
      float end=airTaper(.54*uAir.y,1.04*uAir.y,forward);
      vec3 wind=q-vec3(.18,.021,-.151)*uTime;
      vec3 v=airRoll(wind*.895,pitch*.89);
      float crystals=airStructure(2.48*wind+.331*v,pitch*2.48);
      float airborne=(.75+.25*crystals)*envelope;
      if(airLayer(22)) {
        vec3 layers=vec3(wind.x*3.37,wind.y*8.13,wind.z*3.49);
        vec3 advection=layers+v*.58;
        vec3 spin=airRoll(advection,pitch*5.04);
        float plume=airStructure(advection*.817+spin*.491,pitch*4.39);
        float coarse=.389+.611*smoothstep(.11,1.49,plume);
        float heel=exp(-1.79*max(0.,q.y+.071));
        float streak=airBell((q.y+.07-.117*spin.y)*14.);
        float cover=.47+.53*heel;
        float shine=.171*streak*plume;
        airborne*=cover*(coarse+shine);
      }
      // The extinction of a shaft is that of local air, not an extra wedge
      // of fog continuing behind a clump of snow which has blocked the lamp.
      float lit=nlLampVisibility(uProjector,uAirSource+q,vec3(0.));
      float profileLight=airReflector(q+axis*(distanceM-forward),axis);
      profileLight+=film*.212;
      airShaft=vec2(profileLight,lit);
      float scattered=smoothstep(.00061,.068,profileLight)*lit;
      float sourceHumidity=.153*exp(-2.9*distanceM)+film;
      return (airborne+.19*bloom)*start*end*(scattered+sourceHumidity);
    }
  `;
  A.recipe('Refractor_through_ice',projector,47,{AIR_HEADLIGHT:1,AIR_OPTIC:1});
  const steam=/* glsl */`
    float ventDensity(vec3 p,vec2 gap,float phase,float pitch) {
      float h=max(0.,p.y);
      vec2 radius=vec2(.018,.059)+h*vec2(.148,.125);
      float cooling=1.-exp(-h*5.31);
      float lift=(exp(h*.73)-1.)/.494;
      float launch=uTime-lift;
      float stroke=phase+4.38*launch+.47*sin(4.54*launch);
      float pulsing=.79+.21*sin(stroke);
      vec2 seek=gap+cooling*vec2(.074*sin(launch*3.54+phase),-.039);
      vec3 flow=vec3(3.49*p.x,-1.57*launch,4.9*p.z)+phase;
      vec3 roll=airRoll(flow,pitch*3.441);
      vec2 wake=p.xz-seek+roll.xy*(.011+.048*cooling);
      float curl=.5+.5*cos(2.43*stroke+9.*wake.y);
      float mouth=1.;
      if(airLayer(18)) {
        // Condensing water initially forms a family of five thinning jets
        // rather than one plume. They mix above the last cowl louvre.
        vec2 size=vec2(.012,.0085)+h*vec2(.102,.119);
        float veins=0.;
        for(int j=-2;j<=2;j++) {
          float vane=float(j);
          float shift=.0082*sin(stroke+2.19*vane)*cooling;
          vec2 aperture=vec2(shift,.034*vane-.011*cooling);
          veins+=(.777+.23*cos(2.2*vane+stroke))*airBall((wake-aperture)/size);
        }
        mouth=mix(.134+veins*1.34,1.,smoothstep(.019,.244,h));
        wake.x+=.024*cooling*sin(6.9*launch+phase+.3*sin(9.77*launch));
        wake.y+=.024*cooling*cos(7.61*launch+18.3*wake.x);
        radius*=.76+.47*curl;
      }
      float core=airBall(wake/radius);
      float fog=airBall(wake/(.018+radius*1.68));
      vec3 domain=vec3(wake.x*16.,-5.17*launch,wake.y*11.6);
      float knots=airStructure(domain+roll*.5,pitch*16.);
      return (.89*core+.26*fog)*pulsing*mix(.817,knots,.41+.59*cooling)*mouth;
    }
    float airDensity(vec3 q,float pitch) {
      if(q.y<-.031 || (airLayer(8)&&q.y>=.643)) return 0.;
      float aperture=smoothstep(-.031,.034,q.y);
      float fade=airTaper(.172,.643,q.y);
      float h=max(.0,q.y);
      if(airLayer(4)) q.xz-=uAirFlow.xz*(h*h+.51*h);
      vec2 gap=vec2(.031,.013);
      float flank=ventDensity(q,-gap,uAir.x,pitch);
      float slot=ventDensity(q,gap,uAir.x+2.71,pitch);
      // More water freezes just above the hot grille as the mixture
      // crosses its dew point. The five pulsating streaks share a broader
      // lobe with a faint luminous leading edge.
      float mixing=1.-exp(-47.*h);
      float nuclei=airBell((h-.119)*6.27);
      float cooling=exp(-1.32*h);
      float fog=.59+mixing*(.731+.736*nuclei);
      // Strands from neighbouring vents share a shallow head of saturated
      // air before shedding. Separated eddies in this layer still rise even
      // when the immediate mouths are drawing cooler air back in.
      float lift=h*(1.56+.74*h);
      float launch=uTime-lift;
      float yaw=2.17*launch+uAir.x;
      vec2 offsets=vec2(.052*sin(yaw),.034*cos(yaw*1.61))*mixing;
      vec2 plume=(q.xz-offsets)/vec2(.128+.21*h,.107+.148*h);
      vec3 label=vec3(plume,-3.46*launch+uAir.x*.63);
      vec3 stream=airRoll(label,pitch*7.21);
      float wire=airStructure(label*1.691+stream*.29,pitch*11.34);
      float hood=airBall(plume+.46*stream.xy);
      float rising=smoothstep(.021,.172,h)*airTaper(.213,.624,h);
      float curl=hood*rising*wire*(.55+.35*sin(yaw*1.41));
      float material=flank+slot+.317*curl;
      if(airLayer(23)) {
        // As fresh air intrudes below the warm jet, the free shear layers
        // roll into an entraining double helix. Its centre continues to
        // condense as the two fans turn over, without filling a solid cone.
        float age=h*(1.74+.89*h);
        float start=uTime-age;
        float fan=start*8.01+uAir.x;
        float lift=smoothstep(.006,.093,h);
        vec2 centre=vec2(sin(3.64*start),cos(4.33*start))*.039*lift;
        vec2 swivel=vec2(sin(fan),cos(fan));
        vec2 transverse=vec2(swivel.y,-swivel.x);
        vec2 raw=q.xz-centre-.017*stream.xy;
        vec2 local=vec2(dot(raw,swivel),dot(raw,transverse));
        float spread=.022+.048*lift+.058*h;
        vec2 tuft=local/vec2(spread,spread*1.31);
        float ribbon=length(tuft)-.686-.124*stream.y;
        float rim=airBell(ribbon*(3.71-1.24*h));
        float knot=airBall((tuft-vec2(.273,-.416))*1.21);
        float openness=sin(fan*.71-1.038*tuft.y-.413*tuft.x);
        float exchange=.61+.29*openness;
        float pulse=mix(.38,1.24,smoothstep(-.72,.89,sin(fan*.683)));
        material+=lift*pulse*wire*exchange*(.67*rim+.76*knot);
      }
      // Water is conserved as the cold air entrains. In particular, the
      // adjacent radiator jets share their supply; their sum must not fill
      // the interior of the updraught with a homogeneous water column.
      float dilution=1./(1.+2.62*h+5.89*h*h);
      float dew=material/(1.+.491*material);
      if(airLayer(28)) {
        // Source-local vapour pressure along two rows of louvers. Water
        // condenses on ice nuclei after a short initial dry path. The
        // steam remains luminous at the slot even where the dark cowl
        // shields the upward stream from the moon.
        float intake=fract(uAir.x*.3618);
        float launchT=uTime-1.81*h;
        float surge=.5+.5*sin(6.479*launchT+uAir.x);
        float pressure=1.+.39*sin(2.814*launchT+surge*.856);
        float maximum=.061+.034*surge+.019*intake;
        float height=airBell((h-maximum)/(.061+.041*surge));
        float youth=height*smoothstep(.001,.025,h);
        float windage=sin(launchT*4.81+.37*stream.z+uAir.x);
        vec2 label=q.xz-.023*vec2(windage,-.421*windage);
        float left=airBall((label-gap)/vec2(.026+.062*h,.077));
        float right=airBall((label+gap)/vec2(.027+.058*h,.071));
        float wetting=.43+.57*wire;
        float thinSkin=(left+right)*pressure*wetting;
        float liquid=dew*(1.+.447*youth)+1.31*thinSkin*youth;
        float coolingFront=smoothstep(.126,.37,h);
        float dispersal=exp(-coolingFront*(.813+1.617*h));
        dew=liquid*dispersal;
      }
      return dew*fade*aperture*cooling*fog*dilution;
    }
  `;
  A.recipe('Louvre_microclimate',steam,43,{AIR_THERMAL:1,AIR_HEADLIGHT:1,AIR_VENT:1});
  const jet=/* glsl */`
    float exhaustAge(float distance) {
      // The horizontal component slows more quickly than buoyancy takes over.
      // Invert an accelerating-resistance fit; outside the jet use the age
      // of the boundary, not a discontinuous restart.
      float s=clamp(distance,0.,2.6);
      return s*(.528+.716*s);
    }
    // A pair of counter-rotating cores is born when a train of firing
    // strokes leaves the silencer. Use time at launch, not now or distance
    // alone. The train slows and spreads as it entrains still air. The
    // radial and axial offsets are in m. The angular harmonic is damped
    // when supersampling can no longer resolve the axial thickness.
    float plumeRing(inout vec2 p,float stamp,float age,float seed,float spread,float pitch) {
      float r=length(p);
      float lift=1.-exp(-6.71*age);
      float az=atan(p.y,p.x+1.e-8);
      float roll=2.*az-4.42*stamp+seed;
      float modal=.72*sin(roll)+.28*cos(3.*az+7.91*stamp);
      float phase=stamp*19.038+.547*sin(5.88*stamp+seed)+seed;
      phase+=.687*lift*modal+.26*sin(phase*.51);
      float skin=2.59*sin(.5*phase);
      float tubeRadius=spread*(.83+.164*cos(phase)-.136*modal);
      float thickness=.0092+.062*lift+.022*age;
      float torus=airBell((r-tubeRadius)/thickness)*airBell(skin);
      float centre=airBell(r/(spread*.736))*airBell(1.57*cos(.5*phase));
      float dying=airTaper(.76,2.68,age);
      float visible=airBand(pitch*14.9);
      float entrain=dying*visible;
      p*=1.+entrain*(.238*sin(phase+.71*modal)-.386*torus);
      float shell=1.87*torus+.36*centre;
      return shell*entrain;
    }
    float airDensity(vec3 q,float pitch) {
      vec3 along=normalize(vec3(uAirFlow.x,0.,uAirFlow.z));
      vec3 side=cross(along,vec3(0.,1.,0.));
      float run=dot(q,along);
      if(run<-.067 || run>2.361) return 0.;
      float age=exhaustAge(run);
      float stamp=uTime-age;
      // Coupled to the tremor of the sprung body. Only the low frequency
      // envelope survives in the cooling wake, so a rapid valve cycle cannot
      // create a strobe at the far end of the plume.
      float piston=TAU*16.43*stamp+.071*sin(stamp*6.073)+.095*sin(stamp*1.71);
      float stroke=sin(piston)+.18*sin(2.*piston+.532);
      float pair=4.57*stamp+1.34*sin(2.16*stamp);
      float envelope=.887+.291*sin(pair);
      float exitPulse=1.+.188*stroke*airBand(pitch*32.);
      float impulse=mix(exitPulse,1.,smoothstep(.052,.204,run));
      float shear=age-(1.-exp(-1.86*age))/1.86;
      float lateral=dot(side,q);
      float bend=0.;
      if(airLayer(19)) {
        // Integrate relaxation toward the same prevailing wind that carries
        // the stove smoke. Swirls arriving at the tail roll downstream, so
        // streamlines near the pipe always share a common initial tangent.
        vec3 crosswind=normalize(vec3(-.961,0.,-.276));
        float shelter=smoothstep(.011,.265,run);
        float gust=.861+.216*sin(.83*stamp+uAir.x);
        float eddy=.148*sin(2.61*stamp-.59*pair)+.072*cos(4.63*stamp);
        float delay=(1.-exp(-7.89*age))/7.89;
        float grip=(age-delay)*shelter;
        float speed=gust+eddy+.18*shelter;
        float travel=grip/(1.+.48*grip);
        bend=speed*travel*dot(crosswind,side);
        lateral-=bend;
      }
      float thermal=.11*(1.-exp(-4.28*age))*age;
      float up=q.y-.511*shear-.043*age-thermal+.079*bend;
      float spread=.026+.117*age+.019*sin(4.19*age);
      float wetted=1.-exp(-2.61*abs(bend));
      spread*=1.-.237*wetted;
      float exchanged=1.;
      if(airLayer(29)) {
        // Large droplets leave the warm gas as it entrains the denser
        // air just above the trench. Their buoyancy impulse decays with
        // the heat content. Follow the centroid until it is captured by
        // the crosswind rather than advecting an ever-larger white cone.
        float torque=.5+.5*sin(2.46*stamp+uAir.x*.478);
        float heat=.616+.227*torque+.157*smoothstep(-.71,.88,sin(pair));
        float cloudAge=age/(.438+.516*heat);
        float drop=1.-exp(-1.16*cloudAge*cloudAge);
        float settle=drop*(.365*shear+.027*age+.81*thermal);
        float rotation=.041*sin(3.84*stamp+1.71*cloudAge);
        up+=settle+rotation*drop;
        spread*=1.-.391*drop;
        float coalesced=smoothstep(.18,.68,cloudAge);
        float settling=exp(-.933*cloudAge*cloudAge*(.81+.38*wetted));
        float nucleated=.713*airBell((cloudAge-.319)/.246);
        // Expansion lowers the liquid fraction before an individual
        // vortex lifts. The visible shell carries more liquid than the
        // centreline that is still above the dew point.
        float radial=length(vec2(lateral,up))/max(.009,spread);
        float dry=airBell(radial*1.43)*(1.-smoothstep(.071,.642,age));
        float core=.78+.22*smoothstep(.093,.279,age);
        float returned=(1.063+nucleated+.371*coalesced)*core*(1.-.527*dry);
        exchanged=returned*settling;
      }
      float grow=1.-exp(-3.44*age);
      vec2 inner=vec2(lateral,up);
      inner+=grow*vec2(.033*cos(pair-.61),.041*sin(pair+.42));
      if(!airLayer(4)) inner=vec2(dot(side,q),q.y);
      vec3 plume=vec3(3.18*lateral,-2.67*stamp,4.28*up)+uAir.x;
      vec3 vortex=airRoll(plume,pitch*3.41);
      vec2 delta=inner+vortex.yz*(.003+.047*grow);
      float knots=0.;
      if(airLayer(16)) knots=plumeRing(delta,stamp,age,uAir.x,spread,pitch);
      if(length(delta)>.113+spread*4.94) return 0.;
      float profile=airBall(delta/(spread+.005));
      float shroud=airBall(delta/(.033+spread*1.61));
      float rim=airBell((length(delta)/spread-.87)*2.9);
      vec3 fine=vec3(inner.x/(spread+.053),-3.48*stamp,inner.y/(spread+.054));
      float cloud=airStructure(fine+vortex*.618,pitch/(.057+spread));
      float edge=smoothstep(-.018,.009,run)*airTaper(.614,1.82,run);
      float dew=exp(-.646*wetted*age);
      float old=airLayer(8)?pow(1.+age*2.56,-.927)*dew:1.;
      float limit=edge*old*(.79+.21*grow);
      float lip=airBell((run-.067)*9.7);
      float film=airBell((length(delta)-spread*.671)/(spread*.361+.0036));
      float flux=.633*profile+.293*shroud+.169*rim*grow+knots;
      flux+=lip*(.361*profile+.537*film)*(.76+.24*stroke);
      return flux*limit*impulse*envelope*exchanged*mix(.92,cloud,.191+.561*grow);
    }
    // The rear lamp is 270 mm across the luminous centres. Relative to
    // the nearby plume the solid angle of each of the eleven primary
    // reflectors is large. The far-field photometry of a ribbed lens
    // alone cannot describe the scattering just above the exhaust port.
    float redFresnel(float cosine) {
      float ci=abs(cosine);
      const float eta=1.582;
      float into=sqrt(max(.0,1.-(1.-ci*ci)/(eta*eta)));
      float rp=sq((eta*ci-into)/(eta*ci+into));
      float rs=sq((ci-eta*into)/(ci+eta*into));
      return 1.-.5*(rp+rs);
    }
    float redColumn(vec3 fromLamp,vec3 axis,vec3 side,vec3 ray,float c,float a,float cold) {
      float inv=inversesqrt(max(.000001,dot(fromLamp,fromLamp)));
      vec3 D=fromLamp*inv;
      float axial=dot(axis,D);
      float direct=nlRedLens(D,axis);
      if(direct<.000001)return 0.;
      // Curvature of the cover from the actual lamp: 13 mm sag in x and
      // 7 mm in y. A ray traverses the pigment twice at each folded rib.
      vec3 face=normalize(axis+.164*c*side+vec3(0.,.304*a,0.));
      float into=max(.0,dot(D,face));
      float ribs=sat(.41+.59*cos(40.4*dot(D,side)+3.91*c));
      float through=redFresnel(into);
      float glaze=through*through*(.831+.169*ribs);
      float gate=smoothstep(-.087,.146,axial);
      float angle=-dot(ray,D);
      float phase=airPhase(angle,uAirOptics.y);
      if(airLayer(47)&&airLayer(6)) {
        // A small lobe returning through the cold drop competes with
        // diffraction in the forward cone. After freezing the return
        // broadens and has a weaker grazing polarisation.
        float film=.803*airG(angle,.731)+.09*airG(angle,-.279);
        film+=.107*(.75+.75*angle*angle);
        float ice=.546*airG(angle,.437)+.189*airG(angle,-.208)+.265;
        float opacity=.664+.336*ribs;
        phase=mix(film,ice,cold)*opacity;
      }
      return direct*gate*glaze*min(8.,phase);
    }
    vec3 plumeLamp(vec3 P,vec3 q,vec3 ray,float pitch,float rho) {
      vec3 beams,bounce;
      airTransport(P,beams,bounce);
      // The tail circuit is wired first by A.engine. Nothing in another
      // circuit, including the diffuse red return from snow, is removed.
      vec3 prior=airPhaseAtEye(P,ray,beams,bounce);
      if(!airLayer(45)||!airLayer(17)||!airLayer(7))return prior;
      int id=uAirLights.x;
      if(id<0)return prior;
      vec4 power=nlPracticalData(id,1);
      if(power.w<3.5)return prior;
      vec3 axis=nlPracticalData(id,2).xyz;
      vec3 centre=P-uBeamOrigin[0];
      vec3 side=normalize(cross(vec3(0.,1.,0.),axis));
      vec3 back=normalize(vec3(axis.x,0.,axis.z));
      float r2=dot(centre,centre);
      float lengthOfRay=sqrt(max(.0025,r2));
      float oldShape=nlRedLens(centre/lengthOfRay,axis);
      if(oldShape<.00001||beams.x<=0.)return prior;
      float pointing=dot(-centre/lengthOfRay,ray);
      float old=beams.x*min(8.,airPhase(pointing,uAirOptics.y));
      float progress=dot(q.xz,normalize(uAirFlow.xz));
      float age=exhaustAge(progress);
      float fringe=1.-smoothstep(.074,.472,rho);
      float cold=sat(.081+.563*fringe+.473*smoothstep(.09,.743,age));
      float integral=0.;
      for(int k=-5;k<=5;k++) {
        float c=float(k)*.027/.159;
        vec3 offset=side*(.027*float(k))-back*(.037+.013*c*c);
        vec3 path=centre-offset;
        float solid=(r2+.037)/(dot(path,path)+.037);
        float peak=redColumn(path,axis,side,ray,c,0.,cold);
        vec3 top=path+back*.0015-vec3(0.,.021,0.);
        vec3 base=path+back*.0016+vec3(0.,.022,0.);
        float brim=redColumn(top,axis,side,ray,c,.457,cold);
        float shoe=redColumn(base,axis,side,ray,c,-.478,cold);
        integral+=solid*(.621*peak+.19*brim+.189*shoe);
      }
      vec3 fromLamp=uBeamColour[0]*(beams.x*integral/(11.*oldShape));
      if(airLayer(46)) {
        // A second extinction path, converging on the rear lens. The
        // first and last rays bound the wet shell; the estimate between
        // them is a quadrature, not an opacity multiplied into the image.
        float radius=max(pitch,.006);
        vec3 travel=-centre-back*.032;
        vec3 divergence=side*.112;
        float first=airDensity(q+travel*.131,radius);
        float left=airDensity(q+(travel-divergence)*.385,radius*1.62);
        float right=airDensity(q+(travel+divergence)*.385,radius*1.62);
        float last=airDensity(q+travel*.712,radius*2.17);
        float nearDepth=.072*rho+.189*first;
        float farDepth=.366*last;
        float extinction=uAir.z*lengthOfRay;
        float through=exp(-extinction*(nearDepth+farDepth));
        through*=.5*(exp(-.373*extinction*left)+exp(-.373*extinction*right));
        // Trapped red is partly re-radiated into the broad lobe; only
        // the long-wave end of the lamp spectrum survives the cover.
        vec3 escape=(1.-through)*vec3(.237,.203,.179)*uAirTint;
        fromLamp*=vec3(through)+escape;
      }
      return prior-old*uBeamColour[0]+fromLamp;
    }
  `;
  A.recipe('Pulsing_exhaust',jet,61,{AIR_THERMAL:1,AIR_HEADLIGHT:1,AIR_EXHAUST:1});
  A.engine=function(scene) {
    const lights=N.lights.filter(l=>l.kind==='head');
    const red=N.lights.find(l=>l.kind==='tail');
    const hood=N.engine?.hood,exhaust=N.engine?.exhaust;
    const random=N.rng(620932);
    for(const l of lights) {
      const length=6.04;
      const r=l.dir.clone();
      const extent=v(.82+.55*length,2.14,.93+.78*length);
      const offset=r.clone().multiplyScalar(length*.42);
      A.volume(scene,'Refractor_through_ice',{
        p:l.p,flow:r,seed:random()*21,g:.571,
        radius:extent,offset,scale:length,gain:.087,self:.393,
        projector:l.id,tint:[.89,.949,1.],lights:[]
      });
    }
    const lamps=lights.map(l=>l.id);
    const main=lamps[0]??-1;
    if(hood) for(const p of (Array.isArray(hood)?hood:[hood])) {
      A.volume(scene,'Louvre_microclimate',{
        p,seed:random()*37,g:.49,gain:5.36,heat:.0071,
        radius:v(.472,.412,.378),offset:v(.061,.263,-.032),
        flow:v(.196,.746,-.074),self:.081,projector:main,
        lights:A.closest(p,main),tint:[.864,.924,.98]
      });
    }
    if(exhaust) for(const p of (Array.isArray(exhaust)?exhaust:[exhaust])) {
      const yaw=N.sled.yaw;
      const axis=v(Math.sin(yaw),.107,Math.cos(yaw)).normalize();
      const offset=axis.clone().multiplyScalar(.84);
      offset.x-=.47;
      offset.y+=.426;
      const ids=A.closest(p,main);
      if(red) ids.unshift(red.id);
      A.volume(scene,'Pulsing_exhaust',{
        p,seed:random()*19,self:.143,g:.454,gain:8.31,heat:.0023,
        radius:v(1.41,1.23,1.421),offset,flow:axis,
        tint:[.896,.939,.972],projector:main,lights:[...new Set(ids)]
      });
    }
  };
})(N.Air);
