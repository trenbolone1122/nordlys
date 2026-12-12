// LOFTED CRUST / a gust erodes the snow edge then carries away the residue.
// 1. Wind-direction choice relative to the real roof or bedrock crest.
// 2. Threshold friction velocity with a travelling pickup front.
// 3. Saltation trajectories: broadening with distance; asymmetric rain-out.
// 4. Detached wind slabs throw long, torn ribbons in the lee.
// 5. Orographic uplift profile above both measured cirque ridges.
// 6. Moon and sky transport including powder shadow, as in 72_flow.
((A)=>{
  const {v,rad}=N;
  const loft=/* glsl */`
    float windFriction(vec3 q,float seed,float t) {
      float whistle=sin(seed*1.62+.69*t+q.x*.63);
      float gust=sin(.92*t-1.74*seed-q.x*.73+.33*whistle);
      float valley=sin(.52*t-.013*uAirSource.z+.09*uAirSource.x);
      float flap=sin(1.61*q.x+.52*t+seed*.72);
      float strength=.47*gust+.19*whistle+.32*valley+.18*flap;
      // Newly sintered grains require more wind than the loose surface skin.
      float surface=smoothstep(-.18,.54,strength);
      float bed=smoothstep(.41,.91,strength);
      return .031+.46*surface+.82*bed;
    }
    float saltation(vec3 q,float u,float time,float pitch) {
      float start=smoothstep(-.103,.176,q.z);
      float high=smoothstep(-.07,.97,q.z);
      float run=1.-smoothstep(.85,3.53+1.28*u,q.z);
      float airTime=1.-exp(-q.z*.91);
      float collapse=.087*q.z*q.z;
      float crest=airLayer(4)?(.47+.66*u)*airTime-collapse:0.;
      vec3 label=vec3(q.x,q.y-.54*q.z,q.z-2.03*time);
      vec3 wind=airRoll(label*vec3(.81,1.21,.387)+uAir.x,pitch);
      float imposed=(.047+.163*high)*wind.x;
      float wave=.042*high*sin(q.x*4.31-.93*time+uAir.x);
      float dist=q.y-crest-imposed-wave;
      float span=.041+.14*airTime+.196*high*u;
      float stream=airBell(dist/max(.018,span));
      float upper=airBell((dist-.16*high)/(.032+span*.561));
      float eddy=airBell((dist+.11*wind.z)/(.062+span*1.35));
      float filaments=airStructure(label*vec3(2.01,7.63,1.74)+.717*wind,pitch*3.19);
      float split=.44*stream+.31*eddy+.19*upper;
      float tail=airTaper(.61,3.82,q.z);
      return split*filaments*start*run*tail*(1.-.74*high);
    }
    float airDensity(vec3 q,float pitch) {
      float height=uAir.y;
      vec3 W=uAirFlow;
      vec3 T=vec3(-W.z,0.,W.x);
      vec3 p=vec3(dot(T,q),q.y,dot(W,q))/height;
      if(p.z<=-.103 || p.z>4.84 || (airLayer(8)&&p.z>=3.82)) return 0.;
      float reach=abs(p.x)*height/max(.01,uAir.w);
      if(reach>=1.)return 0.;
      float shell=1.-smoothstep(.66,1.,reach);
      float rate=mix(1.,.421,smoothstep(1.,10.,height));
      float time=uTime*rate;
      float strength=windFriction(p,uAir.x,time);
      float grain=saltation(p,strength,time,pitch/height);
      return grain*strength*shell;
    }
  `;
  A.recipe('Gust_over_a_crest',loft,23);
  function emit(scene,p,normal,length,scale,gust,seed) {
    const across=normal.clone().normalize();
    const half=length*.5;
    const centre=across.clone().multiplyScalar(1.54*scale);
    centre.y=.129*scale;
    const radius=v(
      Math.abs(across.x)*2.76*scale+Math.abs(across.z)*half*1.15,
      scale*1.65,
      Math.abs(across.z)*2.76*scale+Math.abs(across.x)*half*1.15
    );
    return A.volume(scene,'Gust_over_a_crest',{
      p,radius,offset:centre,seed,flow:across,scale,gain:gust/scale,age:half,
      self:scale*.224,g:.387,tint:[.952,.992,1.]
    });
  }
  A.spindrift=function(scene) {
    const random=N.rng(793615);
    const wind=v(-.961,0,-.276);
    if(typeof Built!=='undefined' && typeof Land!=='undefined' && Land.grade) {
      for(const h of Built.houses) {
        const grade=Land.grade(h.x,h.z);
        const top=grade+h.eave+h.rise+.102+1.10*h.pack;
        const p=v(h.x,top,h.z);
        const normal=v(Math.cos(h.yaw),0,-Math.sin(h.yaw));
        if(normal.dot(wind)<0) normal.multiplyScalar(-1);
        const seed=random()*76.43;
        const exposure=.52+.48*normal.dot(wind);
        const depth=.709+.054*random()+.314*h.pack;
        const strength=(.142+.184*random())*exposure;
        emit(scene,p,normal,h.d+.82,depth,strength,seed);
      }
    }
    if(typeof Land==='undefined'||!Land.summit||!Land.fold) return;
    for(const [lobe,bearings] of [
      [false,[-42,-33.6,-24.1,-18.43,-13.16,-5.21,1.75,5.64,11.44,35.41,
        36.55,37.89,39.36,40.83,41.42,43.3,45.26,49.7,51.91,57.44,62.08]],
      [true,[16.13,19.51,20.6,21.66,22.27,22.91,24.34,26.06,27.33,31.6,36.1]]
    ]) {
      for(const az of bearings) {
        const top=Land.summit(az,lobe);
        const point=Land.fold(az,1,top);
        if(point.y<52) continue;
        const p=v(point.x,point.y,point.z);
        const turn=az*rad;
        const cross=v(-Math.cos(turn),0,-Math.sin(turn));
        const scale=(lobe?4.41:12.7)*(.844+.61*random());
        const length=scale*(2.31+random()*1.69);
        emit(scene,p,cross,length,scale,.245+.219*random(),random()*87.1);
      }
    }
  };
})(N.Air);
