// TREE MORPHOLOGY
// 1 Parallel transport through bowed joints   2 Continuous metrical periderm UVs
// 3 Buttresses and plate roots                4 Radius modulation at the cambium
// 5 Age and exposure channels                 6 Growth around the travelled gap
// 7 Longitudinal light scattering             8 Separate crown attachment frames
// 9 Asymmetric snow tongues held by forks, stubs and opposing young shoots
// 10 Rounded sockets of snow in the crotches of upright willow stems
((L)=>{
  const {v3,up,sq,sat,dice,lerp3,mix,TAU,noise,smooth}=L;
  const spine=(path,f)=>{
    const station=sat(f)*(path.length-1),i=Math.min(Math.floor(station),path.length-2);
    return lerp3(path[i],path[i+1],station-i);
  };
  function sweep(g,path,radii,sides,style={}) {
    let length=style.offset||0, prior, u;
    const {phase=0,age=.85,part=0,rough=0,twist=0,aspect=1,seed=0,closed=true}=style;
    const keep=style.frames;
    const v=v3(),tangent=v3();
    const count=path.length;
    const axial=style.periodic!==false;
    for(let j=0;j<count;j++) {
      const p=path[j],radius=radii[j], t=j/(count-1);
      const d=tangent.subVectors(path[Math.min(j+1,count-1)],path[Math.max(0,j-1)]).normalize();
      if(!j) {
        u=style.u?style.u.clone():Math.abs(d.y)>.721?v3(0,0,-1):up();
        if(!style.u) u.cross(d);
        u.addScaledVector(d,-u.dot(d)).normalize();
      } else {
        length+=p.distanceTo(path[j-1]);
        u.addScaledVector(d,-u.dot(d)).normalize();
      }
      v.crossVectors(d,u);
      if(keep) keep.push({u:u.clone(),v:v.clone(),d:d.clone(),r:radius,base:p,length});
      const k=g.count;
      const old=Array.isArray(age)?mix(age[0],age[1],t):age;
      const ring=phase*TAU+twist*t;
      const n=axial?sides:sides-1;
      for(let i=0;i<=n;i++) {
        const f=i/sides;
        const theta=TAU*f+ring,a=Math.cos(theta),b=Math.sin(theta);
        let q=radius;
        if(rough>0) {
          const buckle=.41*Math.cos(theta*5.0+.3*length)+
            .31*Math.sin(theta*3.0-1.34*length)+.39*noise(a*3+t,b*5+length*8,seed);
          q*=1+rough*buckle;
        }
        const x=q*a,y=q*b*aspect;
        const X=p.x+x*u.x+y*v.x,Y=p.y+x*u.y+y*v.y,Z=p.z+x*u.z+y*v.z;
        g.vertex(X,Y,Z,f,length,radius,old,part,phase);
      }
      if(axial) g.stitch(k,k+sides);
      if(j) g.strip(prior,k,sides,false,!axial);
      if(closed&&(!j||j===count-1))
        for(let a=1;a<sides-1;a++) g.tri(k,k+a,k+a+1,!j);
      prior=k;
    }
  }
  function radial(frame,theta) {
    return frame.u.clone().multiplyScalar(Math.cos(theta)).addScaledVector(frame.v,Math.sin(theta));
  }
  function socketSnow(g,origin,dir,length,width,height,seed,grade,wind) {
    // There isn't enough horizontal branch under a tall load to keep it
    // in a long hanging sheet. It sinks down around the shoot, compacting
    // to a round, asymmetric boss. Its bottom rests against the first fork;
    // only the top spreads into a new cap. Sweep about gravity in this case,
    // not in the plane normal to the short, nearly vertical support.
    const r=dice(seed+94104);
    const yaw=Math.atan2(dir.x,dir.z);
    const ridge=r(-.641,.54)+.256*Math.cos(yaw-wind);
    const a=Math.sin(yaw+ridge),b=Math.cos(yaw+ridge);
    const hold=smooth(.37,.973,dir.y);
    const press=smooth(1.03,2.91,height/width);
    const wx=width*(.803+.173*press+r(-.074,.084));
    const wz=wx*r(.753,1.02)+length*.351*(1.-.42*hold);
    const h=height*(.574-.079*hold-.041*press)+.247*width;
    const fall=dir.y*length;
    const up=h+.391*fall;
    const head=.397+.139*hold;
    const curl=.277*Math.cos(wind-ridge);
    const phase=r(0,TAU);
    const n=grade?12:17,m=grade?10:15;
    let prior;
    for(let j=0;j<=m;j++) {
      const angle=Math.PI*(j/m-.5);
      const f=Math.sin(angle),t=.5+.5*f;
      const tangent=Math.max(.001,Math.cos(angle));
      const radius=Math.pow(tangent,.817)*(.791+.28*smooth(.03,.531,t));
      const toss=length*(.091+.551*t);
      const x=origin.x+dir.x*toss+.17*wx*Math.cos(wind)*sq(t);
      const z=origin.z+dir.z*toss+.17*wx*Math.sin(wind)*sq(t);
      const y=origin.y+head*up+.191*fall+f*up;
      const ring=g.count;
      for(let i=0;i<n;i++) {
        const theta=TAU*i/n+curl*t;
        const u=Math.cos(theta),v=-Math.sin(theta);
        const p=noise(u*1.61+.539*f,v*1.83-1.779*f,seed);
        const lip=noise(u*3.79+3.33*t,v*3.71+.191*t,seed+3187);
        const slip=.083*Math.cos(theta*3.+phase+.891*t)+.118*p+.044*lip;
        const scallop=(1.+slip)*radius;
        const outward=u*scallop*wx,along=v*scallop*wz;
        const fold=smooth(-.711,.17,f)*smooth(.649,.0,f);
        const apron=fold*(.121+.093*p+.045*lip)*smooth(-.412,.681,v+.31*u);
        const drop=up*radius*(.058*p+.029*lip+.093*v-apron);
        g.vertex(x+along*a+outward*b,y+drop,z+along*b-outward*a,i/n,t);
      }
      if(j)g.strip(prior,ring,n);
      if(j===0||j===m)for(let k=1;k<n-1;k++)g.tri(ring,ring+k,ring+k+1,!j);
      prior=ring;
    }
  }
  function caughtSnow(g,origin,dir,length,width,height,seed,grade=0,wind=0) {
    if(dir.y>.471&&height>length*.97&&width>.013) {
      socketSnow(g,origin,dir,length,width,height,seed,grade,wind);
      return;
    }
    // A crescent in the crotch of a stem. The root penetrates the wood;
    // successive sections sit along the branch and drain down its flanks.
    // The outer toe pinches closed before the two young shoots part company.
    const r=dice(seed);
    const small=width<.014||grade>1;
    const n=small?6:grade?9:17,m=small?5:grade?7:12;
    const lateral=Math.hypot(dir.x,dir.z);
    const yaw=lateral>.047?Math.atan2(dir.x,dir.z):wind;
    const alongX=Math.sin(yaw),alongZ=Math.cos(yaw);
    const fall=length*dir.y;
    const run=length*Math.max(.217,lateral);
    const leeward=.17*r(-1,1)+.09*Math.sin(wind-yaw);
    const pitch=r(.27,.614),twist=r(-.476,.328);
    const w=width*(.46+.54*lateral);
    const phase=r(0,TAU),seam=r(.86,1.54);
    let prev;
    for(let j=0;j<=m;j++) {
      const t=j/m,s=t*t;
      const shell=Math.pow(Math.max(.00034,Math.sin(Math.PI*t)),.516);
      const splay=shell*(1.326-.773*t);
      const body=shell*(.89+.317*Math.cos(t*3.137));
      const bias=leeward*(.04+s)+.073*Math.sin(3.8*t+phase);
      const rise=height*(.169*shell+.186*(1-t));
      const base=origin.y+fall*t+rise;
      const ring=g.count;
      for(let i=0;i<n;i++) {
        const angle=TAU*i/n+twist*t;
        const u=Math.cos(angle),v=Math.sin(angle);
        const k=noise(u*2.31+t*2.17,v*1.71+t*4.275,seed);
        const scallop=.143*Math.sin(angle*3+phase+4.391*t)+.139*k;
        const edge=splay*u;
        const hanging=sq(edge)*(.145+.105*Math.cos(t*5+phase)+.071*u);
        const side=w*(edge*(1+scallop)+bias);
        const axis=run*t+w*seam*(.086*u-.064*v)*shell;
        const lift=body*v*(v<0?.27+pitch*.35:.894+.21*k);
        const crust=height*(lift-hanging+.103*scallop*shell);
        g.vertex(origin.x+axis*alongX+side*alongZ,base+crust,
          origin.z+axis*alongZ-side*alongX,i/n,t);
      }
      if(j)g.strip(prev,ring,n);
      if(!j||j===m)for(let k=1;k<n-1;k++)g.tri(ring,ring+k,ring+k+1,!j);
      prev=ring;
    }
  }
  function space(tree,p,clear=.53) {
    // The frequently travelled corridor prunes low growth. It is a fixed
    // pruning volume, not an animation tied to the eye or lens.
    if(tree.species==='spruce'||p.y>4.88||p.z< -21.1||p.z>18.1||p.x<0||p.x>4.5)return p;
    const z=p.z, lane=z<0?N.pathX(z):2.72+.25*smooth(9,17,z);
    const centerY=z<0?3.23:3.42+.53*smooth(2,12,z);
    const x=p.x-lane, y=p.y-centerY;
    const r=Math.hypot(x,y);
    if(r>=clear) return p;
    const take=smooth(clear,.05,r);
    const shift=mix(clear-r,clear*.86,take);
    if(y>-.17 && r<.41) {
      p.y+=shift;
      p.x+=(tree.x>lane?1:-1)*shift*.29;
    } else {
      p.x+=(tree.x>lane?1:-1)*shift;
    }
    return p;
  }
  function trunk(tree,g,conifer) {
    const {x,y,z,h,r,tier,seed}=tree;
    const rand=dice(seed*37+71);
    const n=[44,29,18,11,8][tier],sides=[29,17,10,7,5][tier];
    const path=[],radii=[],frames=[];
    const curve=conifer?.074:.231;
    const sine=rand(0,TAU), lean=rand(.3,.78);
    for(let i=0;i<=n;i++) {
      const f=i/n,t=f*(h+.29)/h-.29/h,a=sat(t);
      const j=curve*smooth(0,.43,a);
      const tilt=t*(.71+.29*a);
      const dx=j*(.71*Math.sin(a*8+sine)+.24*noise(a*6,1.13,seed));
      const dz=j*(.87*Math.sin(a*7.52-sine)+.19*noise(.22,a*7,seed+2));
      const p=v3(x+tree.lean*tilt+dx,y+t*h,z+tree.bend*tilt+dz);
      // The broad lane is a gap in the canopy. Upper leaders on its two
      // sides incline away from the gap under the weight of their winter
      // loads, with a little recovery at each live terminal. This is the
      // parent axis: its scars, forks, twigs and snow are all grown on it.
      if(tree.id==='paper') {
        const bow=smooth(.267,.937,a),recover=smooth(.81,1.,a);
        const oldBreak=smooth(.61,.902,a);
        p.x-=1.243*bow-.188*recover+.47*oldBreak;
        p.z-=1.519*bow+.093*recover;
        p.y-=.441*sq(bow);
      } else if(tree.id==='brush') {
        const bow=smooth(.454,.936,a);
        p.x+=.884*bow;
        p.z-=.211*bow;
        p.y-=.104*sq(bow);
      }
      const ring=1+.047*noise(a*12.32,1.12,seed)+.021*Math.sin(a*36+lean);
      const collar=.55*Math.pow(1-smooth(-.084,.61,t*h),1.74);
      const taper=Math.pow(1-a,conifer?.934:.812);
      const radius=(r*(.973*taper+collar)+.0037)*ring;
      path.push(p); radii.push(radius);
    }
    sweep(g,path,radii,sides,{rough:conifer?.158:.095,twist:rand(-.28,.34),frames,
      phase:rand(),age:[1,.247],seed,offset:rand(.3,.76)});
    if (tier<=1) {
      // Gnarled roots bridge the scoured cavity, then turn under the powder.
      // Each has a long triangular haunch where it enters the bole.
      const arms=rand.i(4,7);
      for(let i=0;i<arms;i++) {
        const theta=tree.bearing+TAU*(i+rand(-.19,.19))/arms;
        const length=rand(2.45,3.67)*r;
        const dx=length*Math.cos(theta),dz=length*Math.sin(theta);
        const p=v3(x,y,z);
        const foot=L.height(x+dx,z+dz)-.108;
        const nodes=[
          p.clone().add(v3(.068*dx,r*1.94,.068*dz)),
          p.clone().add(v3(.273*dx,r*.63,.273*dz)),
          p.clone().add(v3(.534*dx,r*.235,.534*dz)),
          v3(x+.82*dx,mix(y,foot,.49),z+.79*dz),
          v3(x+dx,foot,z+dz)
        ];
        sweep(g,nodes,[r*.42,r*.59,r*.43,r*.23,r*.09],10,
          {age:1,rough:.16,phase:rand(),seed:seed+8*i});
      }
    }
    return {frames,path,radii,at:t=>spine(path,sat((t*h+.29)/(h+.29)))};
  }
  function fruit(g,center,axis,halfLength,radius,shape,n,options) {
    // A spindle profile for alder strobili, scales and hanging amber resin.
    // Its axis points towards the exposed point, not necessarily upward.
    const nodes=[],radii=[];
    for(let i=0;i<shape.length;i++) {
      const t=i/(shape.length-1);
      nodes.push(center.clone().addScaledVector(axis,halfLength*(2*t-1)));
      radii.push(radius*shape[i]);
    }
    sweep(g,nodes,radii,n,options);
  }
  function route(p,axis,span,lift,sag,n,rand,tree,oscillation=.068,clear=.46) {
    const path=[p],v=v3(-axis.z,0,axis.x).normalize();
    const twist=rand(-.24,.37),phase=rand(0,TAU);
    for(let i=1;i<=n;i++) {
      const t=i/n;
      const bend=twist*t*t+oscillation*t*(rand(-1,1)+Math.sin(t*6.16+phase));
      const node=p.clone().addScaledVector(axis,t*span).addScaledVector(v,bend*span);
      node.y+=lift*t+sag*t*t+rand(-1,1)*span*oscillation*t*.457;
      path.push(space(tree,node,clear));
    }
    if(tree.species==='birch'&&tree.tier<=1&&n>=4) {
      // Earlier years thicken and smooth at the elbows. A single visible
      // crook is bounded by two sloping intervals, rather than a staircase
      // of right angles. Keep the crown and branch origin registered.
      const old=path.slice();
      for(let i=1;i<n;i++) {
        const centre=old[i-1].clone().lerp(old[i+1],.5);
        const stiffness=.532+.184*Math.cos(TAU*i/n+phase);
        const link=old[i].clone().lerp(centre,stiffness);
        path[i]=space(tree,link,clear);
      }
    }
    return path;
  }
  const plantOptics=/* glsl */`
    // The UV is unrolled at the growth seam and V is real arc length.
    // Recover the longitudinal tangent even on the far side of a scale.
    vec3 axialFibre(vec3 P,vec2 chart,vec3 N) {
      vec2 u=dFdx(chart),v=dFdy(chart);
      vec3 du=dFdx(P),dv=dFdy(P);
      vec3 axis=(dv*u.x-du*v.x)*sign(u.x*v.y-u.y*v.x);
      axis-=N*dot(axis,N);
      float k=dot(axis,axis);
      vec3 fallback=cTangent(N);
      return k>1.e-17?axis*inversesqrt(k):fallback;
    }
    float plantLongLobe(vec3 T,vec3 N,vec3 V,vec3 L,float axial,float crosswise) {
      vec3 H=normalize(L+V);
      vec3 B=normalize(cross(T,N));
      float x=dot(H,T)/axial;
      float y=dot(H,B)/crosswise;
      float nz=max(.03,dot(H,N));
      float fall=1./(PI*axial*crosswise*sq(nz*nz+x*x+y*y));
      float shadow=sat(1.+1.7*dot(L,N))*sat(.3+dot(N,V));
      return min(fall*shadow,24.);
    }
    // Near-periodic anatomical rays, smoothed by their footprint irrespective
    // of orientation. The envelope is conserved as the line spacing vanishes.
    float plantStripe(float phase,float harmonic) {
      float width=fwidth(phase)*harmonic;
      return cos(phase*TAU*harmonic)*cBW(width);
    }
    float waxSheen(vec3 N,vec3 V,float density) {
      return cFresnel(abs(dot(V,N)),.032)*density;
    }
    vec2 plantCoord(vec2 uv,float radius) {
      return vec2((uv.x-.5)*TAU*max(radius,.00057),uv.y);
    }
  `;
  const cache=new Map();
  function plantMaterial(key,name,pars,shade,clay) {
    if(cache.has(key))return cache.get(key);
    const spec={
      name,side:THREE.DoubleSide,vertexPars:'in vec4 landData;',
      varyings:'varying vec4 vPlant;',vertex:'vPlant=landData;',
      fragmentPars:N.block?'':L.optics+plantOptics+pars,
      surface:N.block?'s.albedo='+clay+'; s.rough=.77;':shade
    };
    const mat=L.material(key,spec);
    cache.set(key,mat);
    return mat;
  }
  Object.assign(L,{spine,sweep,trunk,radial,caughtSnow,space,fruit,route,plantMaterial});
})(Land);
