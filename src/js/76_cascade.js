// THE SHEDDING / the only broken load in the valley, F31.5.
//  1. An 80-piece geodesic shell. Sectors share their vertices and outer
//     normals while frozen; every sector has its own interior fracture faces.
//  2. Release at a specific twig, followed by a connected fall and breakup.
//  3. A resolved distribution of smaller, independently spinning aggregates.
//  4. Analytic drag with different settling speeds for crust, flakes and dust.
//  5. Curl, flutter and asymmetric impulse from brushing the branch.
//  6. Per-particle ground intersection, compaction, rebound and final rest.
//  7. A self-shadowing, gravity-sorted powder cloud with an eroded leading rim.
//  8. Slow fine crystals settle behind the main shower and glint in flight.
//  9. Dynamic geometry in an independent lunar shadow section (06_shadow).
// 10. Subordinate frozen colonies along the branch, loose grains under its lip
//     and a compacted cradle around the inclined supporting twig.
// 11. Centrifugal exfoliation in flight; secondary grains inherit centre-of-mass
//     velocity, surface spin and the instantaneous contact normal at ejection.
// 12. Micro-columns on the broken faces have paired, finite angular flashes.
// 13. Rounded sinter necks on accretions, down to the angular size of one
//     visible chip. Triangles share the analytic envelope normal.
// 14. The lower, compacted bedding along an old accretion and a later,
//     loosely deposited top layer. Both move with the rotating object.
// 15. Fused ice grains, projected through the skin rather than across xz.
// 16. Open pinholes between adjacent grains, denser in the lower bed.
// 17. Worn rims of those holes scatter at grazing incidence.
// 18. A shell of trapped air gives a soft, blue transmission lobe.
// 19. Small basal faces inside the shear skin flash as the load breaks.
// The support, pockets of entrained vapour and individual open crystals are
// different parts of one physical release; no scrolling, loops or sprite sheet.
((A)=>{
  const {v,sat,smooth,smoother,tau}=N;
  const release=31.462;
  const burst=release+.161;
  const site=v(2.35,3.9,-14.5);
  const gravity=9.81;
  const shrink=0.228;
  const crustStage=__STAGE__?N.crustStudy={value:new THREE.Vector2(0,100)}:null;
  function testPart(i) {
    if(__STAGE__) return i<=crustStage.value.y && Math.abs(i-crustStage.value.x)>.25;
    return true;
  }
  const stage=__STAGE__?/* glsl */`
    uniform vec2 uCrustStudy;
    bool crustPart(int i) {
      return float(i)<=uCrustStudy.y && abs(float(i)-uCrustStudy.x)>.25;
    }
  `:'#define crustPart(i) true\n';
  A.releaseTime=release;
  A.settledAt=burst;
  function carrier(t,out) {
    const s=Math.max(0,t-release);
    out.copy(site);
    out.x-=.074*s+.043*s*s;
    out.y+=.1*s-4.68*s*s;
    out.z-=.673*s+.31*s*s;
    return out;
  }
  const origin=carrier(burst,v());
  function coherent(n) {
    const {x,y,z}=n;
    // Deformation evaluated on the unit sphere. The boundary computed in
    // either sector has the same shape, including the same thumb-sized bumps.
    const bulk=.052*Math.sin(3.46*x-.72*z+2.227*y);
    const banks=.038*Math.cos(5.8*z+.87*x)*Math.sin(6.63*y-.27*z);
    const erosion=.022*Math.sin(x*12.39+y*3.08)*Math.cos(13.11*z-7.07*x);
    const grains=.009*Math.cos(x*28.4-z*4.18)*Math.sin(y*23.77+.38*z);
    const crust=.013*Math.sin(17.3*x+7.81*y+5.49*z);
    // Squeeze the cap between the inward-pointing needled sprays, not into
    // an ellipsoid. Align the raised fold with the actual inclined twig.
    // The lower edge was interrupted by several earlier partial slips.
    const along=.782*x-.624*z;
    const across=.624*x+.782*z;
    const flutes=Math.cos(along*8.37+.72*Math.sin(3.4*across-2.8*y));
    const lean=Math.cos(4.18*along-4.617*y)*Math.sin(5.62*across+1.89*y);
    const lobes=.134*lean+.096*flutes+.063*Math.sin(across*9.41-y*4.71);
    const stress=Math.exp(-((along-.317)**2/0.026+(across+.65)**2/.134));
    const k=1+bulk+banks+erosion+grains+crust+lobes-.229*stress;
    const release=smooth(.23,-.83,y);
    const drift=.024*along-.011*Math.sin(across*4.)+.007*flutes;
    const bed=1.-release*(.237+.143*flutes);
    const grain=.209*along*k;
    const radius=.137*across*k;
    const edge=.011*smooth(.41,.94,Math.abs(across))*(.77-.63*lean);
    return v(.782*grain+.624*radius,.098*y*k*bed+drift-edge,-.624*grain+.782*radius);
  }
  function externalNormal(n) {
    const axis=Math.abs(n.y)<.81?v(0,1,0):v(1,0,0);
    const u=v().crossVectors(axis,n).normalize();
    const w=v().crossVectors(n,u);
    const delta=.0077;
    const p=coherent(n);
    const a=coherent(n.clone().addScaledVector(u,delta).normalize()).sub(p);
    const b=coherent(n.clone().addScaledVector(w,delta).normalize()).sub(p);
    return a.cross(b).normalize();
  }
  function sector(a,b,c,seed) {
    const points=[],normals=[],uv=[];
    const random=N.rng(seed);
    const axis=a.clone().add(b).add(c).normalize();
    const pivot=coherent(axis).multiplyScalar(.764+.09*random());
    const slices=13;
    const outer=[];
    function vert(p,n,x,y) {
      const q=p.clone().sub(pivot);
      points.push(q.x,q.y,q.z);
      normals.push(n.x,n.y,n.z);
      uv.push(x,y);
    }
    function triangle(p,q,r) {
      for(const t of [p,q,r]) vert(t.p,t.n,t.u,t.v);
    }
    function cut(p,q,r) {
      const n=v().crossVectors(q.clone().sub(p),r.clone().sub(p)).normalize();
      const round=(pt)=>pt.clone().sub(pivot).normalize().addScaledVector(n,.83).normalize();
      vert(p,round(p),0,0);
      vert(q,round(q),1,0);
      vert(r,round(r),.5,1);
    }
    for(let i=0;i<=slices;i++) {
      outer.push([]);
      for(let j=0;j<=slices-i;j++) {
        const u=i/slices,w=j/slices;
        const dir=a.clone().multiplyScalar(1-u-w).addScaledVector(b,u).addScaledVector(c,w).normalize();
        const p=coherent(dir);
        // A rough internal bedding plane ablates across the geodesic shell.
        // Truncate each ray there, rather than throw 80 stone-like spikes.
        const centre=.65+.057*Math.sin(8.17*dir.x+3.18*dir.y)*Math.cos(5.11*dir.z);
        const interior=p.clone().multiplyScalar(centre).addScaledVector(pivot,.046);
        outer[i].push({p,n:externalNormal(dir),u,v:w,interior});
      }
    }
    for(let i=0;i<slices;i++) for(let j=0;j<slices-i;j++) {
      const face=(a,b,c)=>{
        triangle(a,b,c);
        cut(a.interior,c.interior,b.interior);
      };
      face(outer[i][j],outer[i+1][j],outer[i][j+1]);
      if(i+j+2<=slices) face(outer[i+1][j],outer[i+1][j+1],outer[i][j+1]);
    }
    // The newly exposed bedding faces have gently eroded corners. A very
    // slight crown on the flank catches the key when the piece rotates.
    function flank(a,b) {
      const A=a.p.clone().lerp(a.interior,.54);
      const B=b.p.clone().lerp(b.interior,.54);
      A.addScaledVector(A.clone().sub(pivot),.042);
      B.addScaledVector(B.clone().sub(pivot),.042);
      cut(a.p,b.p,B); cut(a.p,B,A);
      cut(A,B,b.interior); cut(A,b.interior,a.interior);
    }
    for(let k=0;k<slices;k++) {
      flank(outer[k+1][0],outer[k][0]);
      flank(outer[0][k],outer[0][k+1]);
      flank(outer[k][slices-k],outer[k+1][slices-k-1]);
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
    g.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    const bedding=new Float32Array(points.length/3*4);
    for(let i=0;i<bedding.length;i+=4) pivot.toArray(bedding,i);
    g.setAttribute('crustSeat',new THREE.BufferAttribute(bedding,4));
    g.computeBoundingSphere();
    return {geometry:g,pivot,axis};
  }
  function ball(random) {
    const a=random()*tau;
    const b=2*random()-1;
    const r=Math.sqrt(Math.max(0,1-b*b));
    return v(Math.sin(a)*r,b,Math.cos(a)*r);
  }
  // Horizontal entrainment is both wind and the air carried with the falling
  // mass. Vertical slip has a much shorter relaxation time in dendritic ice.
  const travel=(t,lambda)=>-Math.expm1(-t/lambda)*lambda;
  function path(random,offset,radius,solid,micro,launch) {
    const radial=offset.clone().normalize();
    const k=solid?1:micro?0:.35;
    const e=ball(random);
    const velocity=v(
      -.156+.397*radial.x+.443*e.x+.111*(random()-.5),
      -.089-.97*k+(.562+.49*k)*radial.y+.761*e.y,
      -1.36+.425*e.z+.315*radial.z-.27*random()
    );
    const air=v(.153+.077*random(),0,-.436-.126*random());
    const terminal=solid?1.68+1.2*random():
      micro?.113+.533*random():.105+49*radius+.471*random();
    const p=origin.clone().add(offset);
    const tuck=solid?radius*.316:radius*.17;
    if(launch) velocity.copy(launch.velocity);
    const body={p,offset,radius,velocity,air,terminal,
      tau:terminal/gravity,tauXZ:.283+.29*random()+.124*k,
      phase:random()*tau,angular:5.47+random()*8.57,
      roll:ball(random),flutter:(.026+.057*random())*(1.07-.55*k),
      windAge:1.38+.24*random(),hit:100,bed:0,impact:0,
      bounce:solid?.121+random()*.111:.071+.095*random(),tuck};
    // Solve for the first contact at the actual x,z of this landing. Sparse
    // microcrystals have virtually no rebound. Their long fall is still
    // solved; there is no hard animation cutoff when the camera moves on.
    const aim=v();
    let bed=Land.height(p.x,p.z);
    let t=0;
    for(let j=0;j<4;j++) {
      let a=0,b=Math.max(2.,5./terminal);
      for(let i=0;i<13;i++) {
        const mid=.5*(a+b);
        evaluate(body,mid,aim);
        if(aim.y>bed+tuck) a=mid;
        else b=mid;
      }
      t=.5*(a+b);
      evaluate(body,t,aim);
      bed=Land.height(aim.x,aim.z);
    }
    body.hit=t;
    body.bed=bed+tuck;
    evaluate(body,t,aim);
    const bottom=aim.y;
    body.impact=Math.min(.54,terminal*(solid?.188:.053));
    body.rest=aim.clone();
    body.rest.y=body.bed;
    body.correction=body.bed-bottom;
    // The shadow cache cannot reuse a settled silhouette until the last
    // opaque body has both rebounded and compacted. Optically thin dust is
    // ray-integrated separately and is not a lunar depth caster.
    if(!micro) A.settledAt=Math.max(A.settledAt,
      burst+(launch?.when||0)+t+Math.max(body.bounce,.173));
    return body;
  }
  function evaluate(p,time,out) {
    const t=Math.min(time,p.hit);
    const k=travel(t,p.tauXZ);
    const shutter=travel(t,p.tau);
    const e=p.flutter*(1.-Math.exp(-t*5.6));
    const phase=p.phase;
    const gust=(t-k)*.918;
    // The whole impinging cloud advances at first, then ceases to entrain the
    // flake. Only the background wind remains when it is close to the ground.
    const carried=travel(gust,p.windAge);
    const r=.67*Math.sin(phase+t*4.31)+.33*Math.cos(1.83*phase+t*9.3);
    const up=.77*Math.cos(phase*2.67+t*4.45)+.23*Math.sin(phase+t*10.61);
    const side=Math.sin(.77*phase-t*3.381);
    out.x=p.p.x+p.velocity.x*k+p.air.x*gust+e*r;
    out.y=p.p.y-p.terminal*t+(p.velocity.y+p.terminal)*shutter+e*.71*up;
    out.z=p.p.z+p.velocity.z*k+gust*.037+(p.air.z-.037)*carried+e*side;
    if(p.rest) {
      out.y+=p.correction*smooth(p.hit-.109,p.hit,t);
      if(time>=p.hit) {
        const interval=time-p.hit;
        const ratio=sat(interval/p.bounce);
        const rise=p.impact*p.bounce*ratio*(1.-ratio);
        const split=.058*p.radius*smoother(.035,.172,interval);
        out.copy(p.rest);
        out.y+=rise-split;
      }
    }
    return out;
  }
  function posePiece(body,age,object) {
    if(age<=0) {
      carrier(age+burst,object.position).add(body.offset);
      object.quaternion.identity();
      object.scale.setScalar(1.);
    } else {
      evaluate(body,age,object.position);
      // The fine grains disengage as the sector rotates. The remaining
      // hardened fragment crumbles and compacts on touching the existing bed.
      const time=Math.min(age,body.hit);
      const spinning=body.angular*(.55*time+.45*travel(time,.681));
      object.quaternion.setFromAxisAngle(body.roll,spinning);
      const lost=smooth(.026,.219,age);
      const compaction=smooth(body.hit,body.hit+.079,age);
      const radius=1.-lost*(1.-shrink);
      object.scale.set(radius,radius*(1.-.41*compaction),radius);
    }
  }
  // The fracture kernel is shared by the outer shell and the small colonies
  // under its edge. Store a rest coordinate on every sector and every colony
  // so the porous bed is continuous before detachment, including across the
  // boundary of two triangles belonging to independent rigid bodies.
  const friable=stage+/* glsl */`
    struct Sinter {
      float top;
      float depth;
      float wear;
      float ice;
      float cavity;
      vec3 crystal;
      vec3 edge;
    };
    float crustFilter(float pixel,float scale) {
      return 1.-smoothstep(.27,.887,pixel*scale);
    }
    vec3 crustNoise(vec3 p) {
      return vec3(noise3(p+.514),noise3(p.yzx+.281),noise3(p.zxy+.619))*2.-1.;
    }
    vec3 crustRandom(vec3 c) {
      vec3 v=vec3(dot(c,vec3(.143,.338,.151)),
        dot(c,vec3(.613,.157,.966)),dot(c,vec3(.731,.314,.527)));
      v+=dot(v,v.yzx+.537);
      return fract(v*v.zxy);
    }
    void crustFind(vec3 p,out vec3 r,out float radius,out vec3 seed,out float second) {
      vec3 c=floor(p);
      vec3 local=fract(p);
      float best=9.;
      float other=9.;
      vec3 delta=vec3(0.);
      vec3 value=vec3(0.);
      for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)for(int k=-1;k<=1;k++) {
        vec3 q=vec3(float(i),float(j),float(k));
        vec3 v=crustRandom(c+q);
        vec3 dist=local-(q+.159+.682*v);
        float d=dot(dist,dist);
        if(d<best) {
          other=best;
          best=d;
          delta=dist;
          value=v;
        } else other=min(d,other);
      }
      radius=sqrt(max(.0000001,best));
      r=delta/radius;
      seed=value;
      second=sqrt(max(.000001,other));
    }
    Sinter crustStructure(vec3 rest,float w,float size) {
      Sinter grain;
      vec3 local=vec3(.823*rest.x-.568*rest.z,rest.y,.568*rest.x+.823*rest.z);
      float along=local.x;
      float slope=.168*along-.041*local.z;
      vec3 grainWind=local*vec3(57.11,172.06,67.93);
      float wind=noise3(grainWind);
      float skin=(.74+.26*wind)*crustFilter(w,134.);
      float level=local.y-slope+.0054*skin;
      grain.top=smoothstep(-.061,.072,level);
      float lens=crustFilter(w,221.);
      float pocket=(noise3(grainWind*1.72)-.5)*lens;
      float rim=1.-smoothstep(.0043,.0231,abs(level+.017+.0092*pocket));
      grain.depth=sat(.811-.765*grain.top+.159*rim-.336*pocket);
      float neck=smoothstep(.002,.019,size);
      grain.wear=(.36*rim+.32*grain.depth)*(.812+.188*neck);
      // Cells have physical diameters down to 0.8 mm. Erode the neck
      // between cells, not the entire grain as a greyscale noise would.
      float f=mix(426.,724.,grain.depth);
      float pitch=crustFilter(w,f);
      float d=0.,other=0.;
      vec3 direction=vec3(0.),seed=vec3(.5);
      vec3 off=crustNoise(rest*91.371)*.216;
      if(pitch>.0001)crustFind(rest*f+off,direction,d,seed,other);
      float worn=mix(.34,.47,seed.r);
      float inner=.102+.184*grain.wear;
      float layer=.49+.21*grain.depth;
      float lip=1.-smoothstep(worn-inner,worn+.117,d);
      float gap=1.-smoothstep(.021,.153+.19*grain.depth,other-d);
      float shadow=smoothstep(.331,.981,d);
      grain.cavity=pitch*gap*shadow*(.674+.326*(1.-grain.depth));
      grain.ice=pitch*lip*(.64+.36*seed.g);
      grain.edge=direction*pitch*lip*(1.-.63*gap)*layer;
      grain.crystal=normalize(2.*seed-1.+vec3(.0181,.006,.003));
      return grain;
    }
    void crustMaterial(inout Surface s,vec3 P,vec3 V) {
      vec3 rest=vPlate.xyz;
      float diameter=vPlate.w;
      float w=max(.000001,max(length(dFdx(rest)),length(dFdy(rest))));
      Sinter grain=crustStructure(rest,w,diameter);
      vec3 n=s.Ng;
      float grazing=1.-sat(dot(n,V));
      float compact=grain.depth;
      vec4 skin=vec4(.187*compact,.16*compact,.024+.083*grain.wear,
                     .39+.268*grain.top);
      if(!crustPart(5)) skin=vec4(.014,.072,.036,.363);
      snowMaterial(s,P,V,skin);
      if(crustPart(5)) {
        vec3 fresh=vec3(.946,.969,.978);
        vec3 worn=vec3(.679,.789,.872);
        float coat=.137+.29*grain.wear;
        s.albedo=mix(s.albedo,mix(fresh,worn,compact),coat);
        s.rough=mix(s.rough,.46,.21*grain.wear);
        s.wrap+=.09*(1.-compact);
      }
      if(crustPart(6)) {
        vec3 facets=vCrustBasis*grain.edge;
        vec3 project=facets-n*dot(facets,n);
        s.N=normalize(s.N+project*(.614-.183*grain.wear));
        s.coat+=.215*grain.ice;
        s.coatRough=.119+.39*(1.-grain.ice);
        s.emissive+=uSkyFill*grain.ice*.207;
      }
      if(crustPart(7)) {
        float open=grain.cavity;
        s.ao*=1.-.465*open;
        s.albedo*=1.-open*vec3(.352,.299,.227);
      }
      if(crustPart(8)) {
        float shave=grain.wear*grain.ice;
        float edge=.43*grazing+.57*sq(grazing);
        s.emissive+=uSkyFill*(.212+.57*edge)*(grain.ice+.94*shave);
        s.rough=mix(s.rough,.263,.47*shave);
      }
      if(crustPart(9)) {
        float lip=smoothstep(.006,.038,diameter);
        float porous=(.168+.35*lip)*(1.-.257*grain.depth);
        vec3 trapped=mix(vec3(.939,.981,.994),vec3(.63,.829,.951),compact);
        s.trans=max(s.trans,porous);
        s.transColor=trapped;
        s.emissive+=uSkyFill*trapped*(.23+.396*grazing+.183*lip);
        s.wrap+=.113*porous;
      }
      if(crustPart(10)) {
        vec3 axis=normalize(vCrustBasis*grain.crystal);
        vec3 h=normalize(uMoon+V);
        float width=.00412+min(.18,w*21.);
        float square=2.*max(.0,1.-abs(dot(axis,h)));
        float sparkle=.00387/width*exp(-square/width);
        float valid=moonShadow(P,n);
        s.emissive+=1.54*uMoonColor*grain.ice*valid*sparkle;
      }
    }
  `;
  function crustMaterial() {
    return Land.material('accreted',{
      name:'Sintered spruce load',side:THREE.DoubleSide,
      uniforms:__STAGE__?{uCrustStudy:crustStage}:{},
      vertexPars:'in vec4 crustSeat;',
      varyings:'varying vec4 vPlate;varying mat3 vCrustBasis;',
      vertex:/* glsl */`
        float size=crustSeat.w;
        vec3 materialCoord=crustSeat.xyz+position*(size>.0?size:1.);
        vPlate=vec4(materialCoord,size*2.);
        vCrustBasis=mat3(normalize(M[0].xyz),normalize(M[1].xyz),normalize(M[2].xyz));
      `,
      fragmentPars:Land.snowPars+friable,
      surface:'crustMaterial(s,P,V);'
    });
  }
  function makeCap(scene,animate,material) {
    const r=N.rng(238194);
    const shell=new THREE.IcosahedronGeometry(1,1);
    const pos=shell.getAttribute('position');
    const pieces=[];
    for(let i=0;i<pos.count;i+=3) {
      const a=v().fromBufferAttribute(pos,i),b=v().fromBufferAttribute(pos,i+1);
      const c=v().fromBufferAttribute(pos,i+2);
      const shape=sector(a,b,c,7718+i);
      const rigid=path(r,shape.pivot,.0371,true,false);
      const shard=new THREE.Mesh(shape.geometry,material);
      shard.userData.dynamic=true;
      shard.userData.lunarDebris=true;
      shard.name='Fractured sector '+i/3;
      posePiece(rigid,-10,shard);
      scene.add(shard);
      pieces.push({shard,rigid});
    }
    shell.dispose();
    animate.push(t=>{
      for(const {shard,rigid} of pieces) {
        if(__STAGE__)shard.visible=testPart(1);
        posePiece(rigid,t-burst,shard);
      }
    });
  }
  function roughIce(degree,r) {
    const g=new THREE.IcosahedronGeometry(1,degree);
    const p=g.getAttribute('position');
    const normal=g.getAttribute('normal');
    const seed=r()*tau;
    const envelope=(p,out)=>{
      const {x,y,z}=p;
      const n=.137*Math.cos(5.34*x+2.14*y+seed);
      const m=.14*Math.sin(4.2*z-2.66*y-seed);
      const lift=.078*Math.sin(7.3*x+seed+2.76*z);
      const L=.63*x+.215*y+.381*z;
      const wav=.44*Math.cos(11.7*z+4.6*y-seed)+Math.sin(14.41*L+.061*seed);
      const s=.883+n+m+lift+.045*wav;
      const compact=.952+.039*Math.sin(2.87*x-3.23*y+seed);
      return out.set(s*x,s*y*compact,s*z);
    };
    const axis=v(),tangent=v(),cross=v(),q=v(),a=v(),b=v(),d=v(),e=v(),hit=v();
    // Smooth the accretions, not the exposed bedding planes. Share the same
    // differential at each duplicate triangle vertex. Interpolate by bounded
    // angular extent for small, only partly resolved grain colonies.
    const step=.023+.171/(degree+1.);
    const derivative=(n,u,out)=>{
      envelope(q.copy(n).addScaledVector(u,-step).normalize(),d);
      envelope(q.copy(n).addScaledVector(u,step).normalize(),e);
      return out.subVectors(e,d);
    };
    for(let i=0;i<p.count;i++) {
      axis.fromBufferAttribute(p,i);
      tangent.set(0,1,0);
      if(Math.abs(axis.y)>.84)tangent.set(1,0,0);
      tangent.cross(axis).normalize();
      cross.crossVectors(axis,tangent);
      derivative(axis,tangent,a);
      derivative(axis,cross,b);
      a.cross(b).normalize().lerp(axis,.237).normalize();
      envelope(axis,hit);
      p.setXYZ(i,hit.x,hit.y,hit.z);
      normal.setXYZ(i,a.x,a.y,a.z);
    }
    g.computeBoundingSphere();
    return g;
  }
  // A weakly sintered colony comes apart when the spin loads its outer shell.
  // The rind departs exponentially with the loss of bonded area. The hard
  // nucleus remains, and the loose fragments are launched from the moving
  // surface with both its tangential and radial velocity.
  function mantle(m,t) {
    const age=sat((t-m.yieldTime)/m.interval);
    const liberated=-Math.expm1(-4.81*age*age);
    return 1.-m.friable*liberated;
  }
  function spall(m,axes,orientation,random,group) {
    const count=group===0?17:group===1?9:group===2?4:1;
    const chips=[];
    for(let i=0;i<count;i++) {
      const when=m.yieldTime+m.interval*(.126+.617*random());
      if(when>=m.hit-.036)continue;
      const strain=mantle(m,when);
      const normal=ball(random);
      const lever=normal.clone().multiply(axes)
        .applyQuaternion(orientation).applyAxisAngle(m.roll,when*m.angular)
        .multiplyScalar(strain*(.78+.16*random()));
      const root=evaluate(m,when,v()).add(lever);
      const velocity=evaluate(m,when+.0005,v())
        .sub(evaluate(m,when-.0005,v())).multiplyScalar(1000.);
      const spin=v().crossVectors(m.roll,lever).multiplyScalar(m.angular);
      const kick=.055+.352*random();
      velocity.add(spin).addScaledVector(lever,kick/Math.max(.0004,lever.length()));
      const radius=m.radius*(.071+.133*random())*(.73+.27*strain);
      const born=path(random,root.sub(origin),radius,false,false,{velocity,when});
      const size=v(1.11,.29+.49*random(),.72+.45*random()).multiplyScalar(radius);
      const lag=.008+.019*random();
      chips.push({when,lag,motion:born,axes:size});
    }
    return chips;
  }
  // Separate companion loads accreted on both sides of the projecting
  // branch. Every crumb starts embedded in the cap, tumbles in the wake
  // and beds into the snow below. Keep its original path independent of
  // the secondary population's density.
  function granules(scene,animate,chips,material) {
    const r=N.rng(8760271),pose=new THREE.Object3D();
    const random=N.rng(7315901);
    for(let family=0;family<4;family++) {
      const n=[41,89,144,213][family];
      const g=roughIce([9,6,4,3][family],r);
      const seat=new Float32Array(n*4);
      g.setAttribute('crustSeat',new THREE.InstancedBufferAttribute(seat,4));
      const mesh=new THREE.InstancedMesh(g,material,n);
      mesh.userData.dynamic=true;
      mesh.userData.lunarDebris=true;
      mesh.boundingSphere=new THREE.Sphere(v(2.,2.95,-15.71),4.06);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.name='Crust colonies '+family;
      const lumps=[];
      for(let i=0;i<n;i++) {
        const a=r()*tau;
        const y=family===0?.31-.85*r():.46-1.39*r();
        const ring=Math.sqrt(Math.max(0,1-y*y));
        const dir=v(ring*Math.cos(a),y,ring*Math.sin(a));
        const fixed=coherent(dir);
        const r0=(.56+.72*r())*[.0307,.0173,.0081,.00424][family];
        fixed.addScaledVector(dir,r0*(r()*.59-.24));
        fixed.toArray(seat,i*4);
        seat[i*4+3]=r0;
        const motion=path(r,fixed,r0,false,false);
        const size=v(.69+.65*r(),.37+.58*r(),.62+.47*r()).multiplyScalar(r0);
        const orientation=new THREE.Quaternion().setFromAxisAngle(ball(r),r()*tau);
        const inertia=r0*motion.angular*motion.angular;
        motion.friable=[.713,.615,.476,.388][family]*(.754+.376*random());
        motion.yieldTime=.041+.112*random()+.063/(1.+inertia);
        motion.interval=.172+.181*random()+.28/(1.+inertia);
        chips.push(...spall(motion,size,orientation,random,family));
        lumps.push({motion,size,orientation});
      }
      scene.add(mesh);
      function update(t) {
        if(__STAGE__)mesh.visible=testPart(2);
        const age=t-burst;
        if(age<=0) {
          carrier(t,mesh.position);
          mesh.boundingSphere.center.set(0,0,0);
          mesh.boundingSphere.radius=.325;
        } else {
          mesh.position.set(0,0,0);
          mesh.boundingSphere.center.set(2.,2.95,-15.71);
          mesh.boundingSphere.radius=4.06;
        }
        for(let i=0;i<n;i++) {
          const {motion:m,size,orientation}=lumps[i];
          const flight=Math.min(m.hit,Math.max(0.,age));
          if(age<=0) pose.position.copy(m.offset);
          else evaluate(m,age,pose.position);
          pose.quaternion.setFromAxisAngle(m.roll,m.angular*flight).multiply(orientation);
          pose.scale.copy(size).multiplyScalar(mantle(m,flight));
          pose.scale.y*=1.-.37*smooth(m.hit,m.hit+.113,age);
          pose.updateMatrix();
          mesh.setMatrixAt(i,pose.matrix);
        }
        mesh.instanceMatrix.needsUpdate=true;
      }
      update(0);
      animate.push(update);
    }
  }
  function breakUp(scene,animate,chips) {
    const r=N.rng(166218);
    const lump=new THREE.Object3D();
    const porous=Land.material('cascade',{
      name:'Unbound powder aggregate',side:THREE.DoubleSide,
      fragmentPars:Land.snowPars+/* glsl */`
        float openFacet(vec3 normal,vec3 bisector,float width) {
          float cosAngle=abs(dot(normal,bisector));
          float distance2=2.*max(0.,1.-cosAngle);
          float room=max(.0019,width*width);
          float full=room+.29*dot(fwidth(normal),fwidth(normal));
          return exp(-distance2/full)*room/full;
        }
        vec3 freeSpark(vec3 n,vec3 up,vec3 V) {
          vec3 h=normalize(V+uMoon);
          vec3 side=normalize(cross(n,up+vec3(.113,.195,.144)));
          vec3 thorn=normalize(n+.42*side);
          vec3 partner=normalize(n-.403*side);
          float rim=pow(1.-abs(dot(V,n)),1.87);
          float cold=openFacet(thorn,h,.093);
          float amber=openFacet(partner,h,.072);
          float branch=openFacet(n,h,.135);
          return (cold*vec3(3.51,4.19,5.07)+amber*vec3(6.1,5.53,4.7)+
                  vec3(branch*8.32))*(.87+1.18*rim);
        }
      `,
      surface:/* glsl */`
        float up=sat(.5+.5*s.Ng.y);
        vec4 history=vec4(.027,.012,.004,.75-.46*up);
        snowMaterial(s,P,V,history);
        // Broken dendrites are optically thin in every direction. The
        // transmission and halo here would be wrong on a thick snowbank.
        float sil=1.-abs(dot(s.Ng,V));
        float toward=sat(dot(-V,uMoon));
        float forward=.25+.75*pow(toward,4.);
        float visible=moonShadow(P,s.Ng);
        float hem=.19+.19*sil;
        vec3 backLight=uMoonColor*(.15+.85*visible);
        s.trans=max(.65,s.trans);
        s.transColor=vec3(.82,.91,.99);
        s.wrap=max(.51,s.wrap);
        s.emissive+=uSkyFill*(1.41+sil)+backLight*forward*hem;
        vec3 ice=normalize(vObj);
        vec3 across=normalize(s.Ng+.19*ice);
        s.emissive+=backLight*freeSpark(across,ice,V);
      `
    });
    for(const [part,n,details] of [[0,211,4],[1,480,2],[2,720,1],[3,chips.length,2]]) {
      const mesh=new THREE.InstancedMesh(roughIce(details,r),porous,n);
      const particles=part===3?chips:[];
      if(part!==3)for(let i=0;i<n;i++) {
        const where=coherent(ball(r)).multiplyScalar(.68+.24*r());
        const size=part===0?.0042+.0064*r():part===1?.0021+.0038*r():.00068+.0024*r();
        const motion=path(r,where,size,false,false);
        const axes=v(.72+.49*r(),.314+.76*r(),.55+.43*r()).multiplyScalar(size);
        const lag=.033+.093*r();
        particles.push({motion,axes,lag,when:0});
      }
      mesh.userData.dynamic=true;
      mesh.userData.lunarDebris=true;
      mesh.name='Branches of broken powder '+part;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.boundingSphere=new THREE.Sphere(v(2.,2.95,-15.71),4.06);
      mesh.visible=false;
      scene.add(mesh);
      animate.push(t=>{
        const age=t-burst;
        mesh.visible=age>0;
        if(__STAGE__)mesh.visible=mesh.visible&&testPart(part===3?4:3);
        if(!mesh.visible) return;
        for(let i=0;i<n;i++) {
          const {motion:m,axes,lag,when}=particles[i];
          const local=Math.max(0.,age-when);
          const duration=Math.min(m.hit,local);
          const phase=m.phase+m.angular*duration;
          const expand=.00001+.99999*smooth(when?0:.012,lag,local);
          const land=smooth(m.hit,m.hit+.105,local);
          evaluate(m,local,lump.position);
          lump.quaternion.setFromAxisAngle(m.roll,phase);
          lump.scale.copy(axes).multiplyScalar(expand);
          lump.scale.y*=1-.28*land;
          lump.updateMatrix();
          mesh.setMatrixAt(i,lump.matrix);
        }
        mesh.instanceMatrix.needsUpdate=true;
      });
    }
  }
  const cloud=/* glsl */`
    float airDensity(vec3 q,float pitch) {
      float age=uAir.w;
      float width=max(.005,uAir.y);
      float loft=min(1.,age);
      vec3 p=q/width;
      float layers=dot(p,vec3(.231,.868,-.314));
      vec3 wind=p*vec3(1.368,.85,1.59)+vec3(.31*age,1.64*age,uAir.x);
      vec3 eddy=airRoll(wind,1.3*pitch/width);
      p+=eddy*(.126+.267*loft);
      p.x-=.189*loft*layers;
      p.z+=.17*p.y;
      vec3 scale=vec3(.87,.73,.92);
      float mainLobe=airCloud(p*scale);
      vec3 dendrite=p+vec3(.68,-.116,.437);
      float curl=airCloud(dendrite*vec3(.97,.781,1.45));
      float ring=airBell((length(p.xz)-.413)*1.86)*airBell(.816*p.y);
      float trailing=airCloud((p+vec3(-.32,-.37,-.39))*vec3(1.31,.74,1.143));
      vec3 material=p*2.118+eddy*.366;
      material.y+=.51*age;
      material.z+=uAir.x;
      float crystals=airStructure(material,2.118*pitch/width);
      float tail=airTaper(.32,2.41,age);
      float streak=.37*mainLobe+.36*curl+.17*ring+.21*trailing;
      return streak*mix(.31,crystals,.873)*tail;
    }
  `;
  A.recipe('Powder_entrained_in_the_wake',cloud,32);
  function wake(scene,animate) {
    const plume=A.volume(scene,'Powder_entrained_in_the_wake',{
      p:origin,seed:29.712,scale:.06,g:.431,self:.27,
      radius:v(.22,.25,.24),flow:v(.146,-.492,-.77),tint:[.962,.984,1.]
    });
    plume.box.visible=false;
    const exposure=t=>{
      const age=t-burst;
      plume.box.visible=age>0 && age<2.41;
      if(!plume.box.visible) return;
      const slip=travel(age,.437);
      const loft=1.-Math.exp(-age*2.08);
      plume.source.copy(origin);
      plume.source.x+=-.014*slip+.131*(age-slip)+.042*loft*Math.sin(4.16*age);
      plume.source.y+=-.473*age-.121*travel(age,.136);
      plume.source.z+=-1.273*slip-.46*(age-slip);
      plume.box.position.copy(plume.source);
      const radius=.088+.239*loft+.057*age;
      const gain=.978*smooth(.021,.167,age)/(1.+1.38*age);
      plume.box.scale.set(radius*2.29,radius*2.46,radius*2.3);
      plume.state.set(29.712,radius,gain,age);
    };
    plume.shutter=exposure;
    animate.push(exposure);
  }
  A.cascade=function(scene,animate) {
    if(typeof Land==='undefined'||!Land.snow||!Land.height) return;
    const material=crustMaterial();
    makeCap(scene,animate,material);
    const chips=[];
    granules(scene,animate,chips,material);
    breakUp(scene,animate,chips);
    wake(scene,animate);
  };
  Object.assign(A,{showerStart:burst,flakeLocation:evaluate,
    powderFlake(random) {
      const where=coherent(ball(random)).multiplyScalar(.61+.33*random());
      const size=.00014+.0017*random()**2;
      return path(random,where,size,false,true);
    }
  });
})(N.Air);
