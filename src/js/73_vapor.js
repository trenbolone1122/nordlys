// PHASE CHANGES / plumes, ground fog and the walker's breath.
//  1. A hot column from every registered flue, not just those on the skyline.
//  2. Thermal ascent with a declining velocity and a retarded source time.
//  3. Crosswind acceleration, chimney-scale rollers and turbulent entrainment.
//  4. Soot and condensed water have a changing mixing ratio with altitude.
//  5. A finite vapour inversion above open water, sheared by the upper current.
//  6. Cold filaments entrained in warmer saturated parcels above the river.
//  7. The exhale phase comes from the chest motion; three jets per exhalation.
//  8. Each one carries the velocity of the walker but detaches from his head.
//  9. Leading toroidal vortex and a wet trailing jet with different lifetimes.
// 10. Lamp halos resolve actual local radiance, projected shadows and geometry.
// 11. A detached stack has two radii: the smaller ash column and a broken
//     annulus of water fog where cold air mixes into the hot stove gas.
// 12. The orifice jet initially resists the local wind. Shelter by the cap
//     varies with the phase of the fire rather than the age of the building.
// 13. The inner edge of an exhaled torus has a distinct shear instability.
// 14. Vertical potential core of the jet sheltered by the flue and eaves.
// 15. A local dew window followed by the loss of wet nuclei as dry air
//     mixes in from the cold side. Large droplets settle before the ash.
// 16. Fine detached nuclei in a second, thinner and longer-lived wake.
// 17. Soot absorption and angular escape from the dense throat (72_flow).
// 18. A contracted, bifurcating mouth jet feeds the leading ring.
// 19. The mixed air has a finite dew interval, then develops ice seams.
// 20. Shortwave scattering from frost in the newly cooled seam (72_flow).
// 21. Each flue has a fetch over actual water and a surrounding roof horizon.
// 22. Pulsating draught retards the phase of a continuous jet as well as
//     the large detached puffs. Both use the same time-of-flight integral.
// 23. A pair of streamwise vortices turn the cold sides of the plume in.
// 24. Long after the water evaporates, ice nucleated in the denser filaments
//     drifts obliquely through the inversion with a finite settling speed.
// 25. Shortwave scattering into the tilted return from the icy wake (72).
// 26. A bent jet is no longer a function of height alone. A travelling
//     instability rolls the upper shear layer across itself; colder air
//     enters through the convoluted underside and interrupts the wake.
// 27. The final exposed filaments sublimate in a dry layer downwind.
// 28. Paired vortices wind a starting jet around the cross-flow produced
//     by walking. Transport moisture in material coordinates (switch 42).
// 29. Penetration of cold, dry air into the open end of the curl (43).
// 30. Small droplets evaporate before the large ones. Carry both the dull
//     cloud and its thin refracting rind through the dry incursion (44).
// All of the above share the eye/solar radiative transfer integral in 72_flow.
((A)=>{
  const {v,tau,smooth}=N;
  const smoke=/* glsl */`
    // Integral of a two-frequency draught oscillator, in seconds. Phase is
    // offset from the incandescent fuel; a pressure wave travels through
    // the hot brick shaft before disturbing the gas at the cap.
    float stoveAdvance(float t) {
      float f=6.2831853/uStoveFire.y;
      float w=f*t+uAir.x*.724+uStoveFire.z*.913;
      float a=.137+.116*uStoveFire.z;
      float b=.089+.027*uStoveFire.w;
      return (a*sin(w)-.5*b*cos(w*2.+1.743))/f;
    }
    float stoveSpeed(float t) {
      float f=6.2831853/uStoveFire.y;
      float w=f*t+uAir.x*.724+uStoveFire.z*.913;
      float a=.137+.116*uStoveFire.z;
      float b=.089+.027*uStoveFire.w;
      return 1.+a*cos(w)+b*sin(w*2.+1.743);
    }
    float stoveClock(float t) {
      if(!airLayer(36))return t;
      return t+stoveAdvance(uTime)-stoveAdvance(uTime-t);
    }
    // This age is used for the horizontal displacement, not just as a
    // texture coordinate. Inverse of the clock above; the speed is bounded
    // away from zero so the iteration is well conditioned at all phases.
    float stoveAge(float elapsed) {
      if(!airLayer(36))return elapsed;
      float t=elapsed;
      float goal=elapsed-stoveAdvance(uTime);
      for(int i=0;i<3;i++) {
        float departure=uTime-t;
        float residual=t-stoveAdvance(departure)-goal;
        t-=residual/stoveSpeed(departure);
      }
      return max(.0,t);
    }
    // Long flames are separated by intervals of little new fuel. The
    // entrained water and char have a slower cycle than the gas velocity.
    vec2 stoveRelease(float t) {
      float clock=t/uStoveFire.y+.591*uAir.x;
      float lead=.5+.5*sin(6.2831853*clock-1.63*uStoveFire.z);
      float steam=.5+.5*cos(6.2831853*clock*.623-.591);
      float bed=mix(.114,.91,uStoveFire.z);
      float level=mix(.311*bed,1.27,pow(lead,.67+bed));
      float plume=.433+.32*bed+.667*level;
      float cloud=(.127+.873*steam)*(.344+.656*uStoveFire.w);
      return vec2(plume,cloud);
    }
    // Time for a parcel to reach y when dy/dt = v0/(1+drag*t).
    float flueAge(float h,float v0,float drag) {
      return (exp(h*drag/v0)-1.)/drag;
    }
    float flueWidth(float h,float source,float age) {
      float throat=source*(.283+.044*sin(uAir.x));
      float turbulent=1.-exp(-3.94*age);
      float turbulentAngle=.131+.041*sin(1.205*uAir.x);
      float rise=h*turbulentAngle*(.49+.51*turbulent);
      float expansion=.008*h*h+.135*age;
      return throat+rise+expansion;
    }
    // Time integral of wind pickup over the two strata above an eave.
    // The flow is vertical in the wake of the cap and diverted air below
    // the returning streamline has only a weak, sometimes reversed, drift.
    float flueWake(float h,float emitted,float seed) {
      float stack=.5+.5*cos(seed*1.173);
      float turn=.5+.5*sin(1.32*emitted-seed*.273);
      float push=.371+.362*turn+.541*stack;
      float rejoin=smoothstep(.49*push,push+1.23,h);
      float wake=.051+.134*stack+.172*turn;
      return mix(wake,.547+.453*turn,rejoin);
    }
    vec2 flueRoofCurrent(vec2 drift,float age,float h,float emitted) {
      // Transfer of momentum begins earlier if the flue is proud of the
      // windward ridge. In the lee, track the returning streamline until
      // the parcel is caught by the faster layer above the roughness front.
      float fetch=uFlueSite.x;
      float lift=uFlueSite.y;
      float swivel=uFlueSite.z;
      float roughness=.241+.861*(1.-fetch);
      float tau=.482+.53*roughness-.16*lift;
      float upper=smoothstep(.104,.721+roughness,h);
      float integrated=age-tau*(1.-exp(-age/tau));
      float reentry=smoothstep(.19+.42*lift,1.76+.641*roughness,h);
      float spread=log(1.+h/(.86+roughness));
      float wave=sin(.483*emitted-.051*uAirSource.z);
      float overhead=.86+.14*cos(.931*emitted-.21*uAirSource.x+.7*wave);
      float flow=(.147+1.92*fetch)*overhead*(.76+.386*spread);
      vec2 wind=uAirFlow.xz;
      vec2 perpendicular=normalize(vec2(wind.y,-wind.x));
      float wake=sin(swivel*2.44+h*.83+wave*.38);
      vec2 twist=perpendicular*(.247*swivel+.224*wake);
      vec2 high=wind*flow+twist;
      vec2 low=wind*(.057-.13*swivel)+.096*twist;
      vec2 carry=integrated*mix(low,high,upper);
      // The advected billows meander, but the very long-lived ice
      // cannot reverse direction every time a new roll leaves the roof.
      float calm=.077+.71*fetch;
      vec2 impulse=drift*calm*mix(.46,.182,reentry);
      impulse+=perpendicular*.19*(.41+fetch)*wave*reentry;
      float free=.93+.07*cos(uAir.x+1.99*emitted);
      return impulse+carry*free;
    }
    vec2 flueAxis(float age,float h,float emitted) {
      // Heating is vertical at the throat. It takes time to reach the speed
      // of the crosswind. Wind fluctuations were different on earlier parcels.
      float pressure=.51+.49*cos(.891*emitted+uAir.x*2.61);
      float response=.634+.323*pressure;
      float entrained=age-response*(1.-exp(-age/response));
      float shelter=smoothstep(.119,.96,h);
      float gust=.684+.316*sin(.844*emitted+.034*uAirSource.z);
      vec2 wind=uAirFlow.xz*(.41+.76*gust);
      float keel=sin(1.72*emitted+uAir.x*5.61);
      float eddy=sin(1.48*emitted+.41*keel+.49*h);
      vec2 drift=wind*entrained*(.173+.827*shelter);
      float lift=.138+.862*shelter;
      drift+=vec2(.227*keel+.082*eddy,.095*keel-.139*eddy)*h*lift;
      if(airLayer(25)) {
        float exposed=flueWake(h,emitted,uAir.x);
        float speed=length(wind);
        vec2 crossflow=vec2(wind.y,-wind.x)/max(.001,speed);
        float sway=.042*sin(2.317*emitted-.563*uAir.x);
        float nearWake=sin(5.44*emitted+.91*uAir.x);
        drift=exposed*drift+crossflow*lift*(sway+.034*nearWake)*(1.-exposed);
      }
      if(airLayer(35))drift=flueRoofCurrent(drift,age,h,emitted);
      return airLayer(4)?drift:vec2(0.);
    }
    // Rapid de-mixing produces an optically dense, initially translucent
    // collar of condensed water around the incandescent core. Once cold air
    // reaches the centre of a roll the distinction is lost. Use travel time,
    // not current time, to hold each lobe as it rises and folds over.
    float flueCondensation(vec2 r,float h,float age,float emitted,float pitch) {
      if(h>2.71)return 0.;
      float radius=length(r);
      float centre=1.-exp(-6.27*age);
      float period=3.89+.74*cos(uAir.x*.611);
      float tongue=emitted*period+.213*cos(emitted*6.7+uAir.x);
      float roll=sin(tongue+uAir.x);
      float even=cos(2.518*tongue+uAir.x*.396);
      float wet=.45+.31*roll+.24*even;
      float wave=.165*sin(4.71*emitted+1.7*r.x+uAir.x*7.1);
      float altitude=.326+.281*centre+.103*wet;
      float local=radius-(altitude+wave);
      float cold=airBell(local/(.211+.316*centre));
      float neck=airBell((h-.69)/.614);
      vec3 eddies=vec3(r.x*.94,r.y*.94,-emitted*3.87+uAir.x*2.9);
      vec3 perturb=airRoll(eddies,pitch);
      float curl=airStructure(eddies*1.37+perturb*.25,pitch*1.37);
      float airContact=centre*(.17+.83*neck);
      float outlet=airTaper(.97,2.71,h);
      return airContact*cold*(.24+.76*wet)*outlet*curl;
    }
    // An individual roll is followed from the throat to its inversion
    // height. Material wraps through the eye of the ring and detaches into
    // a mushroom cap. Adjacent columns have different clock rates and the
    // hot periods of their stoves need not coincide.
    float flueRing(vec3 P,float impulse,float diameter,float speed,
                   float phase,float cycle,float pulse,float pitch) {
      float launch=(pulse-phase)*cycle;
      float t=uTime-launch;
      if(t<.0 || t>5.) return 0.;
      float ember=hash12(vec2(pulse,uAir.x));
      float temp=hash12(vec2(uAir.x,pulse+731.));
      float whorl=hash12(vec2(5.46*pulse,uAir.x+14.));
      float rise=log(1.+.254*stoveClock(t))*speed/.254;
      float h=rise*(.79+.162*temp);
      float ash=1.-exp(-t*1.347);
      float a=flueWidth(h,diameter,t)*(.88+.276*whorl);
      float shear=sin(uAir.x+2.73*launch);
      float f=ash*ash;
      float up=h+f*(.279*shear+.364*ember);
      vec2 axis=flueAxis(t,h,launch)+vec2(-.23*temp,.36*shear)*f;
      vec3 local=P-vec3(axis.x,up,axis.y);
      // More buoyant particles run into the fluid in front, and lean away
      // from the fast side of the roll. The underside is pulled behind.
      float lean=airLayer(4)?.26+.44*ash:.0;
      local.x+=lean*local.y;
      local.z+=.176*shear*local.y;
      local.y*=1.048+.281*ash;
      vec3 b=local/max(.057,a);
      if(dot(b,b)>6.71) return 0.;
      vec2 edge=vec2(length(b.xz)-.563,b.y-.096);
      float radial=length(edge);
      float ring=airBell(radial*1.99);
      float cap=airCloud((b-vec3(0.,.293,0.))*vec3(.934,1.26,1.07));
      float tail=airCloud((b+vec3(.196,.647,.021))*vec3(1.47,.917,1.421));
      float spin=ash*(2.72+4.38*temp)*airBell(radial*.861);
      float sn=sin(spin),cs=cos(spin);
      vec2 cycled=mat2(cs,-sn,sn,cs)*edge;
      vec2 direction=b.xz/max(.01,length(b.xz));
      vec2 horizontal=(.563+cycled.x)*direction;
      vec3 twist=vec3(horizontal.x,cycled.y,horizontal.y);
      vec3 leaf=(twist+.61*b)*1.34+vec3(uAir.x,whorl,ember)*8.97;
      leaf.y-=.412*t;
      float width=pitch/max(.057,a);
      vec3 eddy=airRoll(leaf*.87,width);
      float mixing=airStructure(leaf+eddy*.53,width*1.84);
      float form=.52*ring+.386*cap+.264*tail;
      float turbulent=mix(.93,mixing,.79*ash+.158);
      float flux=.56+.37*ember+.38*temp;
      if(airLayer(36)) {
        vec2 load=stoveRelease(launch);
        flux*=.74*load.x+.36*load.y;
      }
      float lifetime=airTaper(.52*impulse,impulse,t);
      float dilution=airLayer(8)?pow(1.+t*1.211,-1.23):1.;
      return form*turbulent*flux*lifetime*dilution*smoothstep(.052,.329,t);
    }
    float overturn(vec3 q,float pitch,float age,float speed) {
      float phase=fract(uAir.x*.5617);
      float cycle=.294+.143*fract(uAir.x*4.782);
      float lifetime=1.112+2.538*pow(.5+.5*sin(uAir.x*1.58),.86);
      if(airLayer(36)) {
        cycle*=.727+.0527*uStoveFire.y;
        lifetime*=.666+.419*uStoveFire.w+.247*uFlueSite.x;
      }
      float pulse=floor((uTime-age)/cycle+phase);
      float mixAge=clamp(.417*age,0.,1.);
      float gather=0.;
      for(int i=-5;i<=3;i++) {
        // The command interval follows the *parcel* rather than frame index.
        // At either limit of this age window a ring's weight is exactly zero.
        float burst=pulse+float(i);
        float launch=(burst-phase)*cycle;
        float dt=(uTime-launch)-age;
        float onset=1.-smoothstep(2.014,3.,abs(dt/cycle-.313*mixAge));
        if(onset<.001) continue;
        gather+=onset*flueRing(q,lifetime,uAir.y,speed,phase,cycle,burst,pitch);
      }
      return gather;
    }
    vec2 flueWetLayer(vec2 r,float h,float emitted,float age,float mist,float seed) {
      float roll=.5+.5*sin(2.062*emitted+seed*7.13);
      float coil=.5+.5*sin(3.76*emitted-2.47*seed+1.16*roll);
      float feed=.5+.5*sin(seed*2.164);
      float strength=.32+.377*feed+.303*roll;
      float dry=flueWake(h,emitted,seed);
      // The wall cools first. At the core the dew point is crossed
      // somewhat farther above the fire, so the layer closes inward.
      float access=1.-exp(-.833*dot(r,r));
      float time=.012+.103*(1.-access);
      float onset=smoothstep(time,time+.147,age);
      float crystals=airBell((age-.389-.17*strength)/(.217+.214*feed));
      float head=.673+.194*coil;
      float collar=airBell((length(r)-head)/(.483+.16*roll));
      float dew=collar*onset*crystals;
      float textureWeight=.73+.27*mist;
      float loading=dew*textureWeight*(.77+.61*strength+.441*coil);
      // An already detached pulse does not disappear with its hot core.
      // First the dense collar sheds water, then a fine, broad veil
      // survives aloft. The fraction of long-lived nuclei varies both by
      // stove and by feeding cycle.
      float exposure=age*age*(.231+.617*dry);
      float fallout=exp(-exposure/(.313+.617*strength));
      float evaporate=.091+.909*fallout;
      float veil=1.+.73*onset*crystals;
      if(airLayer(31)) {
        float shear=.39+.61*dry;
        float mixAge=.5+.5*cos(.836*emitted+4.167*seed);
        float cold=smoothstep(.383,.99,age);
        float centres=access*smoothstep(.048,.311,age);
        float ash=(.348+.322*mixAge+.33*feed)*shear;
        float wetness=exp(-age*(.273+.419*shear));
        float wake=centres*wetness*cold*ash;
        float cone=airBell((h-1.36-.67*feed)/1.19);
        float fibre=airBell((length(r)-.317*shear)/(.73+.193*mixAge));
        float cloud=(.31+.69*mist)*.436*fibre*cone;
        evaporate+=wake*(.363+.227*roll);
        loading=loading/(1.+loading*(.419+.231*feed))+cloud*wake;
        veil*=.761+.239*smoothstep(.33,.921,age);
      }
      return vec2(loading,evaporate*veil);
    }
    // The superposed vortices form a kidney-shaped cross section. A new
    // pair forms at every crest, then twists on the way up. The denser,
    // condensed side wraps around a less dense tongue of entrained air.
    vec2 entrainSmoke(vec2 inside,float h,float age,float departure,vec3 eddy) {
      vec2 wind=normalize(uAirFlow.xz);
      vec2 side=vec2(-wind.y,wind.x);
      float roll=.57*sin(.937*departure+uAir.x*.873);
      float angle=.312*roll+.193*eddy.z;
      vec2 crosswind=normalize(side+angle*wind);
      vec2 down=vec2(crosswind.y,-crosswind.x);
      vec2 a=vec2(dot(inside,crosswind),dot(inside,down));
      float mixing=.32+.68*uFlueSite.x;
      float open=smoothstep(.137,1.27,h);
      float stretch=1.+open*mixing*(.493+.53*smoothstep(.172,1.52,age));
      a.y/=stretch;
      a.x*=sqrt(stretch);
      float divide=mix(.436,.711,open);
      float swing=roll*.216+.073*eddy.x;
      float shed=.17+.272*abs(eddy.y);
      vec2 plus=a-vec2(divide+swing,shed);
      vec2 minus=a-vec2(-divide+swing,.114*.77-shed);
      float wp=exp(-1.34*dot(plus,plus));
      float wm=exp(-1.14*dot(minus,minus));
      float turn=1.-exp(-2.91*age);
      float spin=turn*(.273+.747*mixing)*(.89+.31*roll);
      vec2 r=plus*wp-minus*wm;
      vec2 torsion=vec2(-r.y,r.x)*spin;
      float arch=(a.x-swing)*(a.x-swing)*.493-.194;
      a.y+=.381*open*arch*airBell(a.x*.527);
      vec2 p=a+torsion;
      return crosswind*p.x+down*p.y;
    }
    float precipitatedFrost(vec2 r,float h,float age,float departure,
                            float mist,float pitch,float water) {
      // An older cloud still carries a measurable population of needles
      // after the original visible smoke has nearly disappeared. Fall
      // speeds depend on size; integrate a fast and a slow fraction.
      if(h<.361||h>6.46||age>4.89)return 0.;
      float dry=uFlueSite.w;
      float wet=uStoveFire.w;
      float moist=.127+.81*wet+.38*water;
      float ready=smoothstep(.361,1.34,h)*smoothstep(.221,.739,age);
      float returnAir=.23+.77*smoothstep(.122,.767,uFlueSite.x);
      float waterLoss=exp(-age*age*(.087+.347*dry));
      float frostYield=ready*waterLoss*moist*(.277+.723*returnAir);
      vec2 wind=normalize(uAirFlow.xz);
      vec2 side=vec2(-wind.y,wind.x);
      float shear=.46*uFlueSite.z+.237*sin(1.61*departure);
      float overhang=dot(wind,r)-shear;
      float crossSection=dot(side,r)-.34*shear;
      vec2 heavy=vec2(crossSection-.148,overhang+.794)*vec2(.87,.649);
      vec2 down=vec2(crossSection+.337,overhang-.946)*vec2(.78,.456);
      float slow=airBall(down);
      float fast=airBall(heavy);
      float settle=.268*age*(1.-exp(-.73*age));
      float high=airBell((h+.309*settle-2.94)/2.17);
      float low=airBell((h+settle-2.192)/1.78);
      vec3 f=vec3(crossSection*1.91,departure*1.71+settle,overhang*.476);
      f+=vec3(1.717,4.193,1.83)*uAir.x;
      vec3 weather=airRoll(f*.773,pitch);
      f+=weather*vec3(.431,.716,.463);
      float seams=airStructure(f,pitch*1.67);
      float scallop=.5+.5*cos(dot(f,vec3(1.92,1.47,1.344))+3.12*weather.y);
      float gathered=(.386+.574*seams)*(.47+.53*mist);
      float small=slow*high*(.417+.737*scallop);
      float large=fast*low*(1.11-.691*scallop);
      float lost=airTaper(2.49,4.89,age);
      return frostYield*gathered*(.147*small+.109*large)*lost;
    }
    // The undisturbed trajectory is a good material coordinate in the
    // vertical jet, not in the part which has lain flat across the sky.
    // Use distance along this part for the phase of the rolling layer.
    // Pull the density integral back through two shears: a displacement
    // in height depending on the wind plane, and a displacement in the
    // plane depending on the new height. Both have unit determinant.
    vec3 rollJet(vec3 p,float pitch,out float dry) {
      vec2 drift=normalize(uAirFlow.xz);
      vec2 across=vec2(-drift.y,drift.x);
      float x=dot(p.xz,drift);
      float z=dot(p.xz,across);
      float fetch=uFlueSite.x;
      float period=1.44+.48*cos(1.347*uAir.x)+.527*fetch;
      float speed=(.52+1.57*fetch)*length(uAirFlow.xz);
      float along=(x-uTime*speed)/period;
      float exposure=smoothstep(-.11,1.93,x);
      float broad=sin(.318*uTime+.981*uAir.x+.34*x);
      float shift=.189*uAir.x+.477*broad;
      float lo=along+shift;
      vec3 flow=vec3(lo+.277*cos(.674*lo),z*.674+shift,.29*uTime+uAir.x);
      vec3 eddy=airRoll(flow*1.283,pitch*1.283);
      float wave=sin(lo*3.29+eddy.y);
      float arc=.49*sin(lo*1.53+.37*wave)+.276*wave;
      float depth=mix(.119,.619,fetch)*(.927+.104*broad);
      float turn=arc+.579*eddy.x;
      p.y+=exposure*depth*turn;
      float arcAge=smoothstep(.316,2.37,p.y);
      float phase=.847*uTime+uAir.x;
      float coil=2.761*p.y+sin(1.377*p.y-phase)-phase*2.447;
      float bend=.417*cos(coil)+.23*sin(coil*1.67+shift);
      p.xz+=arcAge*(across*(.322*bend+.124*cos(phase))+drift*.77*bend);
      // Drier on the lower edge; a paired downdraught feeds the folds
      // from below. Older arms can be almost hollow by the next trough.
      float strain=eddy.z-.63*turn;
      float inward=smoothstep(-.31,.617,strain);
      float lick=smoothstep(.322,3.76,x)*smoothstep(.37,1.61,p.y);
      float folded=smoothstep(-.531,.686,eddy.y+eddy.z-.134*wave);
      dry=1.-lick*(.576*inward+.364*folded);
      return p;
    }
    float exhaustReach(vec3 q,float pitch) {
      // Farther from the shaft, increasing dilution is controlled by
      // entrainment from a finite layer of cold dry air. The stretched
      // part follows the wind even when a stove stands in a sheltered lee.
      vec2 drift=normalize(uAirFlow.xz);
      vec2 side=vec2(-drift.y,drift.x);
      float along=dot(q.xz,drift);
      float crossWind=dot(q.xz,side);
      float fetch=uFlueSite.x;
      float water=uStoveFire.w;
      float life=uStoveFire.y*(.73+.134*uStoveFire.z);
      float pulse=sin(TAU*uTime/life-3.34*uAir.x-along*.49);
      vec3 local=vec3(along-.721*uTime,crossWind,q.y);
      vec3 roll=airRoll(local*.631+vec3(uAir.x),pitch*.631);
      float gain=.139*pulse+.148*roll.y+.137*roll.x;
      float dry=.467*uFlueSite.w+.348*(1.-water);
      float base=1.437+2.16*fetch+1.36*water;
      float distanceToVent=max(.0,along)+.529*abs(crossWind);
      float dist=distanceToVent/(base*(1.+gain));
      float breakup=1.-smoothstep(.176+.172*water,1.571-.432*dry,dist);
      float upper=1.-smoothstep(1.713+.762*water,5.6+.28*roll.y,q.y);
      float back=1.-smoothstep(.533,1.917,-along);
      float far=1.-smoothstep(3.32+1.19*fetch,6.39+2.96*fetch*fetch,-q.x);
      float lee=1.-smoothstep(.938,2.17,abs(q.z+.169));
      float mouth=1.-smoothstep(.091,.63,abs(q.y)+length(q.xz));
      return mix(breakup*upper*back*far*lee,1.,mouth);
    }
    float airDensity(vec3 q,float pitch) {
      float dry=1.;
      float reach=1.;
      if(airLayer(41)) {
        reach=exhaustReach(q,pitch);
        if(reach<=0.)return 0.;
      }
      if(airLayer(40))q=rollJet(q,pitch,dry);
      float h=q.y;
      if(h<-.08 || h>6.61) return 0.;
      float y=max(0.,h);
      float seed=uAir.x;
      float throat=uAir.y;
      float speed=2.094+.526*cos(seed*1.47);
      if(airLayer(36))speed*=uStoveFire.x;
      float age=stoveAge(flueAge(y,speed,.254));
      float source=uTime-age;
      float emit=.71+.184*sin(source*1.86+2.82*seed);
      emit+=.106*sin(source*3.42+1.11*sin(seed));
      float firing=.57+.43*sin(.48*uTime+seed*1.26);
      vec2 charge=vec2(1.,.54);
      if(airLayer(36)) {
        charge=stoveRelease(source);
        emit*=charge.x;
        firing*=.47+.793*charge.y;
      }
      float stop=.62+.38*pow(.5+.5*sin(seed*4.16),1.21);
      float width=flueWidth(y,throat,age);
      vec2 radial=q.xz-flueAxis(age,y,source);
      vec2 axial=normalize(uAirFlow.xz);
      vec2 across=vec2(-axial.y,axial.x);
      float thin=dot(radial,across)/width;
      float pulled=dot(radial,axial)/width;
      float stretch=1.+smoothstep(.127,1.614,y)*(.67+1.27*uFlueSite.x);
      float radius2=sq(thin)+sq(pulled/stretch);
      if(radius2>=44.) return 0.;
      float boundary=1.-smoothstep(15.,44.,radius2);
      float shoulder=smoothstep(.04,.97,y);
      vec3 stream=vec3(radial.x,-source*1.47,radial.y);
      stream+=vec3(seed*1.61,seed,5.39*seed);
      vec3 cell=airRoll(stream*.93-vec3(.09,.399,.02)*source,pitch*.93);
      float billows=.072+.312*shoulder;
      width*=1.+.19*cell.y*shoulder;
      vec2 r=radial/width+cell.xz*billows;
      if(airLayer(37))r=entrainSmoke(r,y,age,source,cell);
      float core=airBall(r*.93);
      float ring=airBell(2.8*(length(r)-.88));
      float shroud=airBall(r*.628);
      float mixingLength=.118+.49*width;
      // The label of an ascending parcel is its birth time. Scaling that
      // by the local radius would stretch noise into horizontal stripes as
      // elapsed time increased. Scale only the transverse components here.
      vec3 wind=vec3(radial.x,-source*1.98*mixingLength,radial.y);
      wind.xz+=.23*cell.xz*width;
      vec3 flow=wind/mixingLength+seed*4.11;
      float mist=airStructure(flow,pitch/mixingLength);
      float open=smoothstep(-.078,.121,h);
      float humid=.47+.53*smoothstep(.06,.91,age);
      float smoke=core*(1.-.41*shoulder);
      float water=(.53*shroud+.261*ring)*humid;
      float dilution=airLayer(8)?pow(1.+age*.961,-1.38):1.;
      float end=airTaper(.633+.47*sin(seed),3.41*stop,h);
      float nozzle=(smoke+water)*open*emit*dilution*end*mix(1.,mist,.29+.51*shoulder);
      float separating=overturn(q,pitch,age,speed);
      float cold=flueCondensation(r,h,age,source,pitch/width);
      float connected=mix(1.028,.467,smoothstep(.072,.49,age));
      float stack=(connected*nozzle+1.047*separating+.51*cold)*(.64+.67*firing);
      if(airLayer(26)) {
        vec2 wet=flueWetLayer(r,h,source,age,mist,seed);
        float humidity=.361+.639*(.5+.5*cos(seed*1.257));
        float haze=wet.x*humidity*(.683+.533*firing);
        stack=(stack+haze)*wet.y;
      }
      if(airLayer(38)) {
        float frost=precipitatedFrost(r,h,age,source,mist,pitch/width,charge.y);
        float fresh=.637+.592*uStoveFire.w;
        float mixAge=smoothstep(.216,1.421,age);
        float remnant=stack*mix(1.,fresh,mixAge);
        stack=remnant+frost*open;
      }
      return stack*boundary*dry*reach*airTaper(4.8,6.46,h);
    }
  `;
  A.recipe('Convection_over_brick',smoke,37,{AIR_STOVE:1});
  // Take an anemometer reading in plan, not in the rendered image.
  // A sloping roof broadside to the wind shields a larger part of the
  // approaching layer than the end of the same roof pointing upstream.
  // Three tracer paths weigh the moisture picked up over open river.
  function stoveSite(p,wind,seed) {
    const draw=N.rng(929381+Math.round(seed*37477));
    const upstream=wind.clone().normalize().negate();
    const side=v(-upstream.z,0,upstream.x);
    let host=null,nearest=Infinity,shield=0,turn=0;
    for(const h of Built.houses) {
      const vec=v(h.x-p.x,0,h.z-p.z);
      const rel=vec.length();
      if(rel<nearest){host=h;nearest=rel;}
      if(rel<5.41||rel>49)continue;
      const along=vec.dot(upstream);
      if(along<0)continue;
      const across=vec.dot(side);
      const axis=v(Math.sin(h.yaw),0,Math.cos(h.yaw));
      const broadside=Math.abs(axis.dot(side));
      const cross=Math.abs(axis.dot(upstream));
      const width=.5*(h.w*cross+h.d*broadside)+along*.161;
      const loss=Math.exp(-Math.pow(across/width,2));
      const upper=Land.grade(h.x,h.z)+h.eave+h.rise+h.pack;
      const height=smooth(-3.7,1.29,upper-p.y+.056*along);
      const amount=height*loss*Math.exp(-along/21);
      shield+=amount*(.811+.739*broadside);
      turn+=amount*across/width;
    }
    const grade=Land.grade(host.x,host.z);
    const level=p.y-grade;
    const clearance=p.y-(grade+host.eave+host.rise+host.pack);
    const contact=smooth(-.433,1.479,clearance);
    const axis=v(Math.sin(host.yaw),0,Math.cos(host.yaw));
    const ridge=axis.dot(side);
    let steam=0,bluff=0;
    for(let j=-1;j<=1;j++)for(let step=0;step<21;step++) {
      const distance=(step+.67)*1.87;
      const path=p.clone().addScaledVector(upstream,distance)
        .addScaledVector(side,j*(.17+.122*distance));
      const water=Land.section(path.z);
      const depth=-Land.distance(path.x,path.z,water)-water.ice;
      const head=Land.grade(path.x,path.z)-grade;
      const weight=(j===0?.5:.25)*Math.exp(-distance/43);
      steam+=smooth(-.36,.27,depth)*weight;
      bluff+=smooth(.487,level+.344,head-.028*distance)*weight;
    }
    const water=smooth(.251,5.217,steam);
    const relief=Math.exp(-1.57*shield-.531*bluff);
    const high=smooth(4.71,8.06,level);
    const fetch=N.sat((.064+.614*high+.24*water*high+.136*contact)*relief);
    const veer=Math.tanh(-.83*turn+ridge*.331+draw()*.626-.313);
    const rain=draw();
    const loss=.21+.37*(1-water)+.393*rain+.22*fetch;
    const site=new THREE.Vector4(fetch,contact,veer,loss);
    const draught=.812+.157*(1-high)+.173*draw()+.122*contact;
    const bed=.16+.81*draw();
    const wet=N.sat(.084+.341*water+.477*draw()+.109*bed);
    const fire=new THREE.Vector4(draught,3.157+7.581*draw(),bed,wet);
    return {site,fire};
  }
  A.stoves=function(scene) {
    const random=N.rng(61023955);
    for(const {p,width} of N.chimneys) {
      const seed=random()*78;
      const combustion=.31+.97*random();
      const hot=combustion*(1.34+.341*Math.cos(p.x*.271+.164*p.z));
      // Below the furthest village ridge a return flow runs west above
      // the southwesterly surface drift, shearing the taller flue columns.
      const drift=v(-1.23-1.18*random(),0,-.418+.614*random());
      const {site,fire}=stoveSite(p,drift,seed);
      const reach=site.x*site.x*1.49;
      const flare=.193*Math.abs(site.z);
      const cloud=A.volume(scene,'Convection_over_brick',{
        p,seed,site,fire,scale:width,gain:hot*3.73,g:.413,self:.614,
        radius:v(4.29+reach,3.78,2.19+flare),offset:v(-2.3-reach,2.934,-.199),
        tint:[.834,.875,.937],flow:drift
      });
      // Each flue sees its adjacent eaves and panes, even when the camera
      // is over the river or the other side of the ridge.
      cloud.box.userData.plume=true;
    }
  };
  const river=/* glsl */`
    vec3 waterShear(vec3 q,float speed,float t) {
      float level=smoothstep(.028,.48,q.y);
      vec2 shallow=vec2(.023,.14*speed);
      vec2 high=uAirFlow.xz;
      float phase=.39*t+.063*uAirSource.z;
      // Integrate the changing part of the wind over its own cycle. A small
      // oscillation cannot produce ever larger angular velocities late in shot.
      vec2 drift=mix(shallow,high,level)*t;
      drift+=vec2(-.13*cos(phase),.067*sin(.926*phase));
      q.xz-=drift;
      q.y-=.048*sin(.86*t+.68*q.x+.22*q.z);
      return q;
    }
    float airDensity(vec3 q,float pitch) {
      float altitude=q.y;
      if(altitude<-.08 || altitude>.93) return 0.;
      float scale=uAir.y;
      vec2 reach=q.xz/vec2(scale,5.12);
      float bank=1.-smoothstep(.63,1.15,abs(reach.x));
      float reachLength=1.-smoothstep(.48,1.,abs(reach.y));
      if(bank*reachLength==0.)return 0.;
      vec3 flux=airLayer(4)?waterShear(q,.73+.23*cos(uAir.x),uTime):q;
      vec3 lobe=vec3(.493,.978,.356)*flux+uAir.x;
      vec3 curl=airRoll(lobe,pitch*.56);
      float crest=.13+.127*curl.x+.038*curl.z;
      float height=altitude-crest;
      float thickness=.117+.102*(.5+.5*curl.y);
      float deck=airBell(height/thickness);
      float tail=airBell((height-.123)/(.167+thickness*.5));
      float wisps=airBell((height-.081+.163*curl.z)/(.064+.28*thickness));
      vec3 filaments=flux*vec3(1.42,3.63,1.16)+curl*.38+uAir.x*.393;
      float condensation=airStructure(filaments,pitch*1.32);
      float buoyant=.08+.92*smoothstep(-.31,.42,curl.y+.28*curl.x);
      float saturation=deck*.537+tail*.165+wisps*.583;
      float mask=smoothstep(-.049,.061,altitude)*airTaper(.18,.79,altitude);
      return condensation*buoyant*saturation*bank*reachLength*mask;
    }
  `;
  A.recipe('Open_water_evaporation',river,21);
  A.wisps=function(scene) {
    if(typeof Land==='undefined'||!Land.river) return;
    const random=N.rng(347681);
    for(let z=-105;z<187;z+=6.7+random()*2.15) {
      const channel=Land.river(z);
      const x=channel.x+channel.w*.22*(random()-.5);
      const seed=26*random();
      const extent=channel.w*(.281+.083*random());
      const drift=v(.164+.075*random(),0,-.13);
      const gain=.043+.10*random();
      A.volume(scene,'Open_water_evaporation',{
        p:v(x,0,z),seed,scale:extent,gain,g:.63,self:.405,
        radius:v(extent*1.29,.633,5.86),offset:v(0,.322,0),
        tint:[.868,.928,.997],flow:drift
      });
    }
  };
  const breath=/* glsl */`
    uniform vec3 uSlip;
    // A transverse jet into the wind generated by walking. Work in the
    // frame of the parcel; the translation of its centre is already in
    // the flight integral below. Neutral air entering from under the lip
    // meets adjacent spinning tubes with opposite circulations.
    vec2 breathVane(vec2 a,float core) {
      float r2=dot(a,a);
      float inner=1.-exp(-r2*core);
      return vec2(-a.y,a.x)*inner/(r2+.018);
    }
    vec2 breathPair(vec2 p,float station,float turn,float phase) {
      float flex=cos(3.85*station+phase);
      float gap=.447+.096*turn+.059*flex;
      float shift=.094*sin(2.36*station+.71*phase);
      vec2 port=vec2(.153+.106*station+.113*turn+shift,gap);
      vec2 starboard=vec2(.148+.138*station-.102*turn-shift,-gap);
      vec2 one=breathVane(p-port,9.34);
      vec2 two=breathVane(p-starboard,12.73);
      // The pair has a finite length. A fluid element alternating between
      // the two cores follows the shear rather than expanding radially.
      float footprint=airBell((station-.081)/1.157);
      return ((one-two)*.5+(one+two)*.086*flex)*footprint;
    }
    struct Wake {
      float mixing;
      float spin;
      float volume;
      vec2 local;
      vec2 start;
    };
    Wake breathWake(inout vec3 p,vec2 slip,float age,float radius,float seed) {
      float speed=length(slip);
      vec2 u=slip/max(speed,.00001);
      vec2 v=vec2(-u.y,u.x);
      vec2 start=vec2(dot(u,p.xy),dot(v,p.xy));
      vec2 section=start;
      float life=age*(.74+.26*smoothstep(-.23,.64,p.z));
      float response=(life-(1.-exp(-3.43*life))/3.43)*speed/radius;
      float spin=sin(seed*1.974+2.371*age-1.67*p.z);
      float phase=1.619*seed-3.724*age;
      float slipRatio=smoothstep(.266,1.087,speed);
      float mixing=slipRatio*(1.-exp(-1.57*response));
      float volume=(.56+.19*spin)*mixing;
      if(airLayer(42)&&volume>.00001) {
        // Back-trace the two cores in steps. The middle evaluation is
        // important at the thin wet leading edge of the inner vortex.
        float increment=volume/3.;
        for(int i=0;i<3;i++) {
          float time=phase+.16*float(i);
          vec2 w=breathPair(section,p.z,spin,time);
          vec2 m=section-.5*increment*w;
          section-=increment*breathPair(m,p.z,spin,time+.08);
        }
        // The leading face accelerates first. This affects the meridian
        // of the ring itself, not just the noise in the condensation.
        float nose=smoothstep(-.73,.81,p.z);
        float wall=(.183-.32*nose)*mixing;
        section.x+=wall+mixing*(.214*start.y*spin-.132);
        p.xy=u*section.x+v*section.y;
      }
      return Wake(mixing,spin,volume,section,start);
    }
    float breathEntrainment(Wake w,vec3 p,vec3 curl,float pitch,float age) {
      if(!airLayer(43)||w.mixing<=0.)return 1.;
      // An unsaturated wedge entrained on the windward side. Its throat
      // meanders around the return flow, then opens out to form a notch
      // between the two wet horns seen through the clear core.
      float along=.52*w.local.x+.48*w.start.x;
      float crosswise=.37*w.local.y+.63*w.start.y;
      float twist=sin(3.41*p.z-2.516*age+1.183*w.spin);
      float throat=crosswise+.138*twist+.086*curl.y+.189*along*w.spin;
      float crossFlow=.23+.712*smoothstep(-.86,.48,.32-along);
      float width=.173+.116*crossFlow+.213*w.mixing+.076*curl.z;
      float eye=airBell(throat/max(.142,width));
      float approach=airBell((along+.286-.179*twist)/(.783+.241*w.volume));
      vec3 code=vec3(throat,along-.193*age,p.z+.25*twist)+curl*.098;
      float veins=airTexture(code*6.316).z*airBand(pitch*6.316);
      float route=smoothstep(.046,.874,.324+.479*approach+.173*curl.x+.17*veins);
      float ingress=eye*crossFlow*route;
      float dew=w.mixing*(.181+.847*ingress);
      float remaining=max(.039,1.-dew);
      if(!airLayer(44))return remaining;
      // Squared droplet radius is consumed linearly by evaporation.
      // Evaluate the surviving optical cross-section in three size bands.
      // A thin film of cold droplets forms where the two fronts meet.
      float film=smoothstep(.19,.528,dew)*(1.-smoothstep(.58,.76,dew));
      float growth=1.+.202*veins+.143*curl.y-.108*twist;
      float loss=dew*(.717+.471*smoothstep(.113,.726,age));
      float minor=max(0.,1.-loss/.364);
      float cloud=max(0.,1.-loss/.774);
      float large=max(0.,1.-loss/1.613);
      float population=.37*minor+.519*cloud+.111*large;
      float rim=film*film*.114*growth;
      return mix(remaining,population,.781)+rim;
    }
    // A warm jet discharged into much colder air is not visible all the
    // way to the mouth. The two shear layers roll into the leading vortex
    // at different rates; the inner stream is broader but less precipitates
    // there. Keep the dilute, tailing circumferential film in the integral.
    vec3 breathJet(vec3 p,float seed,float age) {
      float fill=1.-exp(-3.31*age);
      float crosswind=sin(1.94*seed+4.81*age);
      float turn=cos(2.17*seed+2.51*age-.76*p.z);
      float hot=1.-smoothstep(-.64,.51,p.z);
      float swing=.087*crosswind+.073*turn;
      float shift=(.023+.214*fill)*turn;
      vec2 mouth=p.xy+vec2(shift,swing)*(.29+.71*hot);
      float split=.293+.056*crosswind+.073*turn;
      vec2 slot=mouth-vec2(.026*crosswind,.018*fill);
      float opening=.113+.231*fill;
      float taper=smoothstep(-1.37,.41,p.z);
      vec2 axis=vec2(1.+.49*hot,1.16+.79*hot);
      vec2 jet=slot*axis;
      float width=.53+.22*fill+.19*taper;
      float kernel=airBall(jet/width);
      float two=airBell((abs(jet.x)-split)/opening);
      float shared=two*airBell((jet.y-swing*jet.x)/(.219+.33*fill));
      float lean=(.53+.17*crosswind)*hot;
      float wet=mix(kernel*kernel,shared,lean);
      return vec3(wet,kernel,taper);
    }
    float breathSeam(vec3 p,float wet,float settle,vec3 curl,float age,float pitch) {
      // Follow freshly condensed droplets round the torus. The colder
      // surface emits a thin white ribbon above the dry returning fold.
      float vapour=.79*wet+.28*settle;
      float cooled=1.-exp(-age*(3.943+.64*curl.x));
      float neck=.5+.5*sin(p.z*4.81+p.x+2.21*age);
      float dew=cooled*(.79+.25*neck+.13*curl.y);
      float rise=smoothstep(.045,.45,vapour)*smoothstep(.193,.78,dew);
      float evaporation=smoothstep(.54,1.31,age+.067*curl.z);
      float escaping=evaporation*(1.-wet*.68);
      vec3 vapourPath=p+vec3(.08*curl.x,-.33*age,.28*age);
      vec3 fibres=windTurn*vapourPath*4.92+curl*.21;
      float seeds=airTexture(fibres).x*airBand(pitch*4.92);
      float seam=airBell((dew-.698+.137*seeds+.123*curl.z)/.291);
      float arc=.39+.61*smoothstep(-.69,.74,seeds+.58*curl.x);
      float frozen=(.227+seam*arc)*rise;
      return frozen*(1.-escaping);
    }
    float airDensity(vec3 q,float pitch) {
      float seconds=uAir.w;
      float r=uAir.y;
      vec3 forward=normalize(uAirFlow);
      vec3 x=normalize(cross(forward,vec3(0.,1.,0.)));
      vec3 up=cross(x,forward);
      vec3 p=vec3(dot(x,q),dot(up,q),dot(forward,q))/r;
      p.z*=.795;
      float age=clamp(seconds,0.,1.8);
      vec2 wind=vec2(dot(x,uSlip),dot(up,uSlip));
      Wake wisp=breathWake(p,wind,age,r,uAir.x);
      vec3 roll=p*1.12+vec3(uAir.x,13.51-.71*seconds,5.3*seconds);
      vec3 curl=airRoll(roll,pitch/r);
      // A short starting jet rolls up into a vortex. Moisture is high around
      // its circumference and along the wake, but not in the recirculating eye.
      float radial=length(p.xy);
      float ringRadius=.52+.063*curl.z+.073*sin(age*5.97);
      float delta=radial-ringRadius;
      float free=.39+.24*age;
      vec2 core=vec2(delta,p.z-.224);
      float vortex=airBall(core/free);
      float spin=3.07*exp(-dot(core,core)/.367)*smoothstep(.05,.43,age);
      float cs=cos(spin),sn=sin(spin);
      vec2 rotated=mat2(cs,sn,-sn,cs)*core;
      vec2 meridian=p.xy/max(.0001,radial);
      vec3 torus=vec3((rotated.x+ringRadius)*meridian,rotated.y);
      p+=curl*.249;
      float heart=airCloud(p*vec3(.874,1.038,1.04));
      vec3 w=p+vec3(.087,.076,.637);
      w.xy*=1.48;
      float wake=airCloud(w);
      vec3 tissue=torus*1.84+curl*.38;
      tissue.y-=seconds*1.04;
      tissue.z-=uAir.x;
      float fine=airStructure(tissue,pitch*1.84/r);
      float thin=airTaper(.12,1.94,age);
      float blend=.41*heart+.28*wake+.59*vortex;
      float contact=smoothstep(.069,.38,age)*airTaper(.71,1.32,age);
      float braid=sin(5.51*meridian.x-3.27*meridian.y-6.7*seconds);
      float diameter=free*(.78+.12*braid+.13*curl.z);
      float lip=airBell((length(rotated)-diameter)/.148);
      float fingers=.53+.47*sin(7.58*rotated.x+11.42*rotated.y+5.89*seconds);
      float humidity=.44*contact*lip*fingers*smoothstep(.03,.21,radial);
      float flux=blend+humidity;
      if(airLayer(32)) {
        vec3 jet=breathJet(p,uAir.x,age);
        float source=jet.x;
        float border=jet.y;
        float shell=vortex*jet.z;
        float capture=.92*source+.413*border;
        float tissueLoad=(.088+capture)*blend;
        float wetShell=shell*(.16+.73*border);
        flux=tissueLoad+wetShell+humidity;
        if(airLayer(33)) {
          float frost=breathSeam(torus,source,border,curl,age,pitch/r);
          float exchange=.413+.587*smoothstep(.075,.464,age);
          float current=.57*frost*(.293+.707*jet.z);
          float liquid=flux*(.61+.77*frost);
          flux=(liquid+current)*exchange;
        }
      }
      float wetArea=breathEntrainment(wisp,p,curl,pitch/r,age);
      return flux*fine*thin*wetArea;
    }
  `;
  A.recipe('Exhaled_water',breath,24,{AIR_LUNGS:1});
  const period=1/.255;
  function crest(k) {
    let t=35+(k+.25)*period;
    // Match the .065-radian perturbation in the gait oscillator exactly.
    for(let i=0;i<5;i++) t=35+(k+.25-.065*Math.sin(.84*t)/tau)*period;
    return t;
  }
  A.exhales=function(scene,animate) {
    const random=N.rng(179383);
    for(let k=-4;k<=6;k++) {
      const start=crest(k);
      const volume=1+.153*Math.cos(3.1*k+.39);
      for(let j=0;j<3;j++) {
        const birth=start+[.061,.235,.518][j]+.026*random();
        if(birth>60) continue;
        const head=N.head(birth);
        const after=N.head(birth+.055),before=N.head(birth-.055);
        const pace=after.pos.clone().sub(before.pos).multiplyScalar(1/.11);
        const mouth=head.pos.clone().addScaledVector(head.at,.043);
        mouth.y-=.111;
        const deflect=.049*Math.sin(k*2.418+j*1.317)-.112;
        const forward=N.dir(head.az+deflect+.093*random(),-.237+.34*head.el+.072*random());
        const velocity=forward.clone().multiplyScalar(1.94-.231*j).addScaledVector(pace,.788);
        const drift=v(.217+.067*random(),.206,-.092);
        const origin=mouth.clone().addScaledVector(velocity,.41);
        const seed=random()*56;
        const item=A.volume(scene,'Exhaled_water',{
          p:origin,seed,scale:.1,gain:0,g:.583,self:.125,
          radius:v(.44,.36,.51),flow:forward,tint:[.89,.936,.975],
          slip:drift.clone().sub(pace)
        });
        item.box.visible=false;
        const inhale=t=>{
          const age=t-birth;
          const live=age>0 && age<1.94 && t>21;
          item.box.visible=live;
          if(!live) return;
          const f=1-Math.exp(-1.607*age);
          const carry=f/1.607;
          const lapse=age-carry;
          const advected=__STAGE__?A.studyLayer(4):true;
          item.source.copy(mouth).addScaledVector(velocity,carry);
          if(advected) {
            item.source.addScaledVector(drift,lapse);
            item.source.x+=.034*f*Math.sin(seed+2.7*age);
            item.source.y+=.071*lapse+.023*f*Math.cos(seed+2.1*age);
          }
          const scale=(.033+.218*f+.032*age)*(1.+.053*j);
          const saturation=smooth(.045,.219,age)*smooth(21,21.33,t);
          const fall=1/(1.+2.917*age*age);
          const gain=(.972-.114*j)*saturation*fall*volume;
          if(gain===0.) {item.box.visible=false;return;}
          item.box.position.copy(item.source);
          item.box.scale.setScalar(scale*2.46);
          item.state.set(seed,scale,gain,age);
        };
        item.shutter=inhale;
        animate.push(inhale);
      }
    }
  };
  const light=/* glsl */`
    float airDensity(vec3 q,float pitch) {
      float d=length(q);
      float r=d/uAir.y;
      if(airLayer(8)&&r>=1.11)return 0.;
      float shade=1.-.76*smoothstep(.028,.198,q.y/uAir.y);
      float footprint=airTaper(.123,1.11,r);
      vec3 cloud=q-uAirFlow*uTime;
      vec3 gust=airRoll(cloud*2.41+uAir.x,pitch*2.41);
      float haze=airStructure(4.72*cloud+gust*.31,pitch*4.72);
      return (.73+.27*haze)*footprint*shade;
    }
  `;
  A.recipe('Icy_air_around_a_lantern',light,24);
  A.lanterns=function(scene) {
    const random=N.rng(73131);
    for(const l of N.lights) {
      const standard=l.kind==='lamp';
      if(!standard && l.kind!=='door' && l.kind!=='tail') continue;
      const r=standard?1.06:l.kind==='tail'?.677:.467;
      const seed=random()*11;
      A.volume(scene,'Icy_air_around_a_lantern',{
        p:l.p,seed,scale:r,gain:standard?.027:.013,g:.48,self:.213,
        radius:v(r*1.2,r*1.2,r*1.2),flow:v(.178,.011,-.13),
        tint:[.931,.946,.984],lights:[l.id]
      });
    }
  };
})(N.Air);
