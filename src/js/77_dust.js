// DIAMOND DUST  /  crystals nucleated in open air and shed by the spruce.
//  1. Hexagonal ice-Ih plate, short prismatic crystal or long column.
//  2. Aspect-dependent flutter, tumbling and terminal velocity in shear.
//  3. Analytic projected area and finite-aperture point spread below a pixel.
//  4. Bidirectional reflection at basal faces, six prism faces and growth steps.
//  5. Refracted ray, Beer extinction and successive internal reflections.
//  6. Forward scattering in the roughened rim and inclusions.
//  7. Finite lunar angular extent and visibility through the shadow sections.
//  8. Direct and specular illumination by real lanterns, panes and headlamps.
//  9. Densification where warm humid air and the cold atmosphere mix.
// 10. Coherent fine ejecta from the actual broken branch load.
// 11. Ordered transmittance in view depth at each shutter time.
// 12. Mosaic spread from misaligned domains over the growing plate.
// 13. Directional spread along terraces and the flutes of the prism.
// 14. Partial alignment of grazing domains along the terminator.
// The mesh submits a bounded 3D ray domain. Each crystal is a solid hexagonal
// prism intersected in millimetre coordinates, not an image or a point sprite.
((A)=>{
  const {v,tau,smooth}=N;
  const study=__STAGE__?{value:new THREE.Vector2(0,100)}:null;
  if(__STAGE__) N.dustStudy=study;
  const layers=__STAGE__?/* glsl */`
    uniform vec2 uDustStudy;
    bool dustLayer(int i) {
      return float(i)<=uDustStudy.y && abs(float(i)-uDustStudy.x)>.25;
    }
  `:'#define dustLayer(i) true\n';
  const vertex=N.kernel+/* glsl */`
    in vec3 position;
    in vec4 crystalCenter;
    in vec4 crystalHabit;
    in vec4 crystalLight;
    out vec3 cubeOffset;
    flat out vec4 iceCenter;
    flat out vec4 habit;
    flat out vec4 sources;
    flat out float pitch;
    void main() {
      iceCenter=crystalCenter;
      habit=crystalHabit;
      sources=crystalLight;
      vec4 eye=viewMatrix*vec4(iceCenter.xyz,1.);
      pitch=(-2.*eye.z)/(uRes.y*projectionMatrix[1][1]);
      float reach=iceCenter.w*sqrt(1.+habit.x*habit.x);
      cubeOffset=position*(reach+2.92*pitch);
      gl_Position=projectionMatrix*(eye+vec4(mat3(viewMatrix)*cubeOffset,0.));
    }
  `;
  const solid=/* glsl */`
    in vec3 cubeOffset;
    flat in vec4 iceCenter;
    flat in vec4 habit;     // half-height / radius, azimuth, tilt and roll
    flat in vec4 sources;   // two lamp ids, projected transmittance and habit seed
    flat in float pitch;
    layout(location=0) out vec4 signal;
    const vec3 facets[4]=vec3[4](
      vec3(0.,1.,0.),vec3(1.,0.,0.),
      vec3(.5,0.,.8660254),vec3(-.5,0.,.8660254)
    );
    mat3 prismBasis() {
      // The basal plane normal precesses around the local airflow.
      float bend=dustLayer(2)?habit.z:.07;
      float yaw=dustLayer(2)?habit.y:0.;
      float twist=dustLayer(2)?habit.w:0.;
      vec3 b=vec3(cos(yaw),0.,sin(yaw));
      vec3 u=b*sin(bend)+vec3(0.,cos(bend),0.);
      vec3 p=vec3(-b.z,0.,b.x);
      vec3 q=cross(u,p);
      vec3 x=p*cos(twist)+q*sin(twist);
      return mat3(x,u,cross(x,u));
    }
    float prismRadius(int j) {
      return j==0?habit.x:.8660254;
    }
    struct Facet {
      vec3 n;
      float t;
    };
    // Four pairs of support planes. Local lengths are in units of circumradius.
    bool prism(vec3 P,vec3 ray,out Facet nearFace,out Facet farFace) {
      nearFace=Facet(vec3(0.,1.,0.),-1.e4);
      farFace=Facet(vec3(0.,-1.,0.),1.e4);
      for(int j=0;j<4;j++) {
        vec3 n=facets[j];
        float base=dot(P,n),cosine=dot(ray,n);
        if(abs(cosine)<1.e-6) {
          if(abs(base)>prismRadius(j)) return false;
          continue;
        }
        float extent=prismRadius(j)/abs(cosine);
        float center=-base/cosine;
        if(center-extent>nearFace.t)
          nearFace=Facet(-n*sign(cosine),center-extent);
        if(center+extent<farFace.t)
          farFace=Facet(n*sign(cosine),center+extent);
      }
      return nearFace.t<farFace.t;
    }
    float silhouette(vec3 ray) {
      // Exact projected area, not a circular splat. On a long column the
      // prism faces often contribute more visible area than the basal ends.
      float side=0.;
      for(int j=1;j<4;j++) side+=abs(dot(facets[j],ray));
      return 2.5980762*abs(ray.y)+2.*habit.x*side;
    }
    float spread(vec3 offset,float projected,float radius) {
      // Analytic covariance of the pixel aperture convolved with the solid.
      float equivalent2=projected/PI;
      float variance=.217+.196*equivalent2;
      float d2=dot(offset,offset)*radius*radius;
      float peak=projected/(TAU*variance);
      return min(1.,peak)*exp(-.5*d2/variance);
    }
    float fresnelIce(float cosine) {
      float c=abs(cosine);
      const float eta=.76335878;
      float b=sqrt(max(0.,1.-eta*eta*(1.-c*c)));
      float s=(eta*c-b)/(eta*c+b+.000001);
      float p=(eta*b-c)/(eta*b+c+.000001);
      return .5*(s*s+p*p);
    }
    vec3 leapingRay(vec3 ray,vec3 P,vec3 normal,out float path) {
      // Follow a camera ray through one solid. Very oblique paths reflect
      // at the crystal-air surface; a later prism face can let them escape.
      vec3 inside=refract(ray,normal,.76335878);
      path=0.;
      for(int j=0;j<4;j++) {
        P+=inside*.00041;
        Facet a,b;
        if(!prism(P,inside,a,b)) break;
        float t=max(b.t,.0);
        P+=inside*t;
        path+=t;
        vec3 leave=refract(inside,-b.n,1.31);
        if(dot(leave,leave)>.42) return leave;
        inside=reflect(inside,b.n);
      }
      return inside;
    }
    float growth(vec3 p,vec3 normal,float footprint) {
      float u=abs(p.x);
      float v=abs(dot(p,facets[2]));
      float w=abs(dot(p,facets[3]));
      float r=max(max(u,v),w);
      float cap=abs(normal.y);
      float g=mix(abs(p.y)/max(habit.x,.01),r/.8660254,cap);
      float edge=smoothstep(.738,.966,g);
      float ripples=cos(g*37.68+sources.w*4.);
      float rim=.57+.43*ripples*(1.-smoothstep(.048,.28,footprint));
      return edge*rim;
    }
  `;
  const scattering=/* glsl */`
    float lobe(vec3 n,vec3 h,float width) {
      float c=abs(dot(n,h));
      float d=max(0.,1.-c);
      return exp(-d/max(.000001,width*width));
    }
    // Many neighbouring domains contribute to one reflection. A step train
    // on a side wall runs towards the basal cap. Its distribution of slopes
    // is broad across the train and narrow along it. On the end faces the
    // preferred direction rotates with the sector of the hexagonal plate.
    vec2 domainSlope(vec3 n,vec3 p,float detailed,out vec3 stepAxis) {
      bool end=abs(n.y)>.74;
      float needle=smoothstep(.32,1.23,habit.x);
      float attack=.046+.033*sources.w;
      float pitchVariance=end?mix(1.0,.795,needle):mix(.941,1.25,needle);
      vec2 sigma=vec2(attack*pitchVariance);
      stepAxis=end?facets[1]:facets[0];
      if(!dustLayer(13))return sigma;
      if(end) {
        vec3 u=vec3(p.x+.0001,0.,p.z-.0001);
        float phase=atan(u.z,u.x);
        float theta=floor(phase*3./PI+.5)*PI/3.;
        stepAxis=vec3(cos(theta),0.,sin(theta));
        float tip=dot(p,stepAxis);
        float border=smoothstep(.446,.864,tip);
        vec2 rim=vec2(1.238+.33*border,.826+.092*border);
        sigma*=mix(vec2(1.12,1.06),rim,detailed);
      } else {
        stepAxis=facets[0];
        float rim=smoothstep(.51,.93,abs(p.y)/max(habit.x,.02));
        sigma*=vec2(.837+.13*rim*detailed,1.364);
      }
      return sigma;
    }
    // Gaussian angular convolution in the facet's tangent plane. Use the
    // squared chord, not 1-cos(theta) for one component and an angle for the
    // other. The determinant keeps the integrated flux independent of spread:
    // brighter secondary rays, but no fourfold increase in reflected energy.
    float terrace(vec3 n,vec3 h,vec3 p,float detail,float width,
                  vec3 ray,vec3 light,float mirrored) {
      float clear=lobe(n,h,width);
      if(!dustLayer(12))return clear*mirrored;
      vec3 axis;
      vec2 slope=domainSlope(n,p,detail,axis);
      vec3 tangent=cross(n,axis);
      vec2 local=vec2(dot(h,axis),dot(h,tangent));
      float angular=2./(1.+abs(dot(h,n)));
      float source=sq(width);
      vec2 total=vec2(source)+slope*slope;
      float projection=dot(local*local,1./total);
      float weathered=exp(-.5*projection*angular)*source*inversesqrt(total.x*total.y);
      float visible=mirrored;
      if(dustLayer(14)) {
        // For a grazing light a fraction of the subfacets turn away. A single
        // test on the mean normal would toggle the entire highlight at once.
        vec3 front=n*(dot(n,ray)>0.?-1.:1.);
        vec2 offset=vec2(dot(light,axis),dot(light,tangent));
        float horizon=sqrt(dot(slope*slope,offset*offset)+source);
        float d=dot(front,light)/(1.734*horizon);
        visible=smoothstep(-1.,1.,d);
      }
      float clearFraction=mix(.086,.229,smoothstep(.11,1.22,habit.x));
      return mix(weathered*visible,clear*mirrored,clearFraction);
    }
    float facetBurst(vec3 ray,vec3 light,vec3 normal,vec3 point,float resolved,float width) {
      if(!dustLayer(4)) return 0.;
      vec3 halfVector=normalize(light-ray+vec3(1.e-6));
      float total=0.;
      float projected=0.;
      for(int j=0;j<4;j++) {
        vec3 n=facets[j];
        float area=j==0?2.5980762:2.*habit.x;
        float a=area*abs(dot(n,ray));
        projected+=a;
        float mirrored=step(dot(n,ray)*dot(n,light),0.);
        total+=terrace(n,halfVector,vec3(0.),0.,width,ray,light,mirrored)*a;
      }
      float facet=0.;
      if(resolved>0.) {
        float mirrored=step(.0,dot(normal,light));
        facet=terrace(normal,halfVector,point,1.,width,ray,light,mirrored);
      }
      return mix(total/max(projected,.001),facet,resolved);
    }
    float inclusions(float cosine,float rim) {
      if(!dustLayer(6)) return 0.;
      float c=clamp(cosine,-1.,1.);
      float hg=.536/max(.024,pow(1.4624-1.36*c,1.5));
      // A rough ring around the edges broadens the minimum-deviation caustic.
      float a=exp(-sq((c-.92718)/.019));
      float b=.073/(.024+sq(1.-c));
      float striae=mix(.42,1.14,rim);
      return (.11*hg+.61*a+.21*b)*striae;
    }
    vec3 lampScatter(mat3 basis,vec3 ray,vec3 normal,vec3 point,float visible,float rim,int id) {
      if(id<0 || !dustLayer(8)) return vec3(0.);
      vec4 emitter=nlPracticalData(id,0);
      vec3 delta=emitter.xyz-iceCenter.xyz;
      float d2=dot(delta,delta);
      if(d2>emitter.w*emitter.w) return vec3(0.);
      float d=sqrt(max(.00001,d2));
      vec3 L=delta/d;
      vec4 color=nlPracticalData(id,1);
      vec4 frame=nlPracticalData(id,2);
      int type=int(color.w+.5);
      float face=dot(-L,frame.xyz);
      float power=1.;
      if(type==0) power=.49*sat(1.36*face);
      if(type==1) power=1.-.79*smoothstep(.18,.93,-L.y);
      if(type==2) power=.24+.76*sat(1.41*face);
      if(type==3) power=nlReflector(-L,frame.xyz);
      if(type==4) power=nlRedLens(-L,frame.xyz);
      if(power<.00001) return vec3(0.);
      float spread=.042+.48*frame.w/(d+.1);
      float edge=sq(sat(1.-sq(d2/(emitter.w*emitter.w))));
      float reach=nlLampVisibility(id,iceCenter.xyz,vec3(0.));
      vec3 incident=(power*reach*edge/(.177+d2))*color.rgb;
      vec3 axis=transpose(basis)*L;
      float specular=facetBurst(ray,axis,normal,point,visible,spread);
      float diffuse=.18+.29*max(dot(normal,axis),0.);
      float sharp=min(112.,.241/max(.00001,spread*spread));
      float halo=inclusions(dot(axis,ray),rim);
      return incident*(diffuse+sharp*specular+halo);
    }
    vec3 transmitted(vec3 outgoing,float path) {
      // Only rays that continue near the captured direction can sample the
      // opposite bank. Oblique escape sees the procedural sky or snow fill.
      vec3 energy=sky(outgoing,.038)+moonDisc(outgoing);
      vec3 axis=mat3(viewMatrix)*outgoing;
      if(axis.z<-.11) {
        vec4 clip=projectionMatrix*vec4(axis,0.);
        vec2 q=.5+.5*clip.xy/clip.w;
        vec2 tc=gl_FragCoord.xy/uRes;
        float edge=length(q-tc);
        if(edge<.21) {
          vec4 background=textureLod(uRefract,clamp(q,.001,.999),0.);
          float continuity=1.-smoothstep(.081,.21,edge);
          float depth=-(viewMatrix*vec4(iceCenter.xyz,1.)).z;
          if(background.a>depth) energy=mix(energy,background.rgb,continuity);
        }
      }
      vec3 beer=exp(-vec3(.044,.021,.009)*path*iceCenter.w*1.e3);
      return energy*beer;
    }
    void main() {
      vec3 eye=iceCenter.xyz-cameraPosition;
      vec3 viewRay=normalize(eye+cubeOffset);
      vec3 nearest=cubeOffset-dot(cubeOffset,viewRay)*viewRay;
      float radius=iceCenter.w;
      float scale=radius/max(1.e-7,pitch);
      mat3 basis=prismBasis();
      vec3 ray=transpose(basis)*viewRay;
      vec3 P=transpose(basis)*nearest/radius;
      float large=scale*max(1.,habit.x);
      float resolved=smoothstep(.52,1.46,large);
      Facet a,b;
      bool hit=prism(P,ray,a,b);
      float area=silhouette(ray)*scale*scale;
      float psf=spread(P,area,scale);
      float coverage=mix(psf,hit?1.:0.,resolved);
      if(!dustLayer(3)) coverage=hit?1.:0.;
      if(coverage<.000014 || !dustLayer(1)) discard;
      if(!hit) {
        P=vec3(0.);
        prism(P,ray,a,b);
      }
      vec3 n=a.n;
      vec3 point=P+ray*a.t;
      float rim=growth(point,n,1./max(.001,scale));
      vec3 moon=transpose(basis)*uMoon;
      float lunar=dustLayer(7)?moonShadow(iceCenter.xyz,vec3(0.)):1.;
      float glint=facetBurst(ray,moon,n,point,resolved,.038+.026*sources.w);
      float bloom=inclusions(dot(moon,ray),rim);
      float reflection=fresnelIce(dot(n,ray));
      vec3 skyward=reflect(viewRay,basis*n);
      vec3 color=sky(skyward,.064)*reflection;
      if(dustLayer(5)) {
        float path;
        vec3 outgoing=leapingRay(ray,point,n,path);
        vec3 exitEnergy=transmitted(basis*outgoing,path);
        color+=exitEnergy*(1.-reflection)*(.68-.24*rim);
      }
      float rough=.109+.118*sources.w+.27*rim;
      float back=nlFifth(1.-abs(dot(ray,n)));
      float sparkle=glint*(123.+161.*reflection);
      float luminous=rough+.094*back+.86*bloom+sparkle;
      vec3 shaft=uMoonColor*lunar*luminous;
      vec3 ambient=uSkyFill*(.91+.58*rim+.19*back);
      color+=shaft+ambient;
      color+=lampScatter(basis,ray,n,point,resolved,rim,int(sources.x));
      color+=lampScatter(basis,ray,n,point,resolved,rim,int(sources.y));
      signal=vec4(min(color,vec3(512.)),sat(coverage*sources.z));
    }
  `;
  function crystallite(random,radius) {
    const species=random();
    const plate=species<.74;
    const column=species>.944;
    const ratio=plate?.092+random()*.245:column?1.09+random()*.749:.36+random()*.638;
    const axis=plate?.179+random()*.561:column?1.39:.74+random()*.732;
    return {radius,ratio,axis,p:random()*tau,q:random()*tau,
      speed:.861+random()*1.96,shine:random(),spin:1.76+random()*4.97};
  }
  function nucleate(random,count,p,size,spread,point,kind) {
    const around=kind===1||kind===2;
    const row=new Array(count);
    const [a=-1,b=-1]=point? [point.id,...A.closest(p,point.id)] : A.closest(p);
    for(let i=0;i<count;i++) {
      const density=random();
      const radius=.000104+(.000995+(around?.00037:0))*density**2.43;
      const dot=crystallite(random,radius);
      const speed=.061+.102*random()+radius*76.;
      const phase=random();
      const lateral=(random()-.5)*size;
      const across=(random()-.5)*size;
      const u=p.x+lateral,w=p.z+across;
      const floor=p.y-.5*spread+(random()-.5)*spread*.23;
      const oscillate=.133+.137*random();
      row[i]={u,w,floor,phase,speed:speed/spread,oscillate,dot};
    }
    const bound=.816*size+.69*spread+1.11;
    return {p,row,spread,kind,a,b,bound};
  }
  function grains() {
    const fields=[];
    const random=N.rng(25132866);
    const size=5.5;
    // A volume with fixed *world* support. Air parcels wrap in the vertical
    // direction only after their density tends to zero. No origin follows
    // the lens, and the staggered birth altitudes do not form strata.
    for(let i=-4;i<=4;i++) for(let j=-11;j<=31;j++) for(let k=0;k<3;k++) {
      const centre=v(size*i,2.8+size*k,size*j);
      const count=90+Math.floor(random()*84);
      fields.push(nucleate(random,count,centre,size,size,null,0));
    }
    for(const light of N.lights) {
      if(light.kind==='lamp') {
        const center=light.p.clone().add(v(.17,-.48,-.058));
        fields.push(nucleate(random,329,center,3.84,4.41,light,1));
      } else if(light.kind==='head') {
        for(let step=0;step<4;step++) {
          const p=light.p.clone().addScaledVector(light.dir,.59+step*1.27);
          const s=1.21+step*.757;
          fields.push(nucleate(random,177,p,s,.76+s*.49,light,2));
        }
      }
    }
    return fields;
  }
  function spray() {
    const random=N.rng(6512986);
    return Array.from({length:5377},()=>{
      const grain=A.powderFlake(random);
      const shape=crystallite(random,grain.radius);
      shape.spin*=2.82;
      shape.speed*=2.36;
      shape.axis+=.46;
      return {grain,shape,delay:.077+.126*random()};
    });
  }
  function stream() {
    const cube=new THREE.BoxGeometry(2,2,2);
    const g=new THREE.InstancedBufferGeometry();
    g.setIndex(cube.index);
    g.setAttribute('position',cube.getAttribute('position'));
    const capacity=24576;
    const batch=[];
    for(const key of ['crystalCenter','crystalHabit','crystalLight']) {
      const attr=new THREE.InstancedBufferAttribute(new Float32Array(capacity*4),4);
      attr.setUsage(THREE.DynamicDrawUsage);
      g.setAttribute(key,attr);
      batch.push(attr);
    }
    g.instanceCount=0;
    return {g,capacity,batch};
  }
  function draw() {
    const frag=N.kernel+N.environment+N.visibility+N.practicalFunctions+layers+solid+scattering;
    const uniforms={...N.uniforms};
    if(__STAGE__) uniforms.uDustStudy=study;
    return N.raw('Hexagonal_diamond_dust',vertex,frag,uniforms,{
      side:THREE.BackSide,transparent:true,depthTest:true,depthWrite:false,
      blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,
      blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor
    });
  }
  A.dust=function(scene,animate) {
    const {g,capacity,batch}=stream();
    const mesh=new THREE.Mesh(g,draw());
    mesh.name='Diamond dust';
    mesh.frustumCulled=false;
    mesh.renderOrder=83;
    mesh.userData.cast=false;
    mesh.layers.set(3);
    scene.add(mesh);
    const cells=grains();
    const release=spray();
    const ambientLights=A.closest(v(2.37,3.45,-15.26));
    const depth=new Float32Array(capacity);
    const order=new Uint32Array(capacity);
    const scratch=new Float32Array(12*capacity);
    const temp=v();
    const sort=(i,j)=>depth[j]-depth[i]||i-j;
    let matrix,hf,vf,n,here;
    function inFrustum(x,y,z,r) {
      const m=matrix;
      const d=-(m[2]*x+m[6]*y+m[10]*z+m[14]);
      if(d<.093-r||d>17.4+r) return 0.;
      const a=m[0]*x+m[4]*y+m[8]*z+m[12];
      if(Math.abs(a)>hf*d+r*1.37) return 0.;
      const b=m[1]*x+m[5]*y+m[9]*z+m[13];
      if(Math.abs(b)>vf*d+r*1.22) return 0.;
      return Math.max(.0001,d);
    }
    function store(dot,t,x,y,z,w,d,a,b) {
      if(n>=capacity) throw Error('Crystal depth list overflow');
      const k=n*12;
      scratch[k]=x; scratch[k+1]=y; scratch[k+2]=z;
      scratch[k+3]=dot.radius;
      scratch[k+4]=dot.ratio;
      const u=t*dot.speed;
      const flutter=Math.sin(u+dot.q);
      scratch[k+5]=dot.p+.559*u+.26*flutter;
      scratch[k+6]=dot.axis+flutter*.37+.074*Math.sin(dot.p+3.189*u);
      scratch[k+7]=dot.q+dot.spin*t+.27*Math.sin(dot.q+1.256*u);
      scratch[k+8]=a;
      scratch[k+9]=b;
      scratch[k+10]=w*smooth(.106,.32,d)*smooth(17.4,11.18,d);
      scratch[k+11]=dot.shine;
      order[n]=n;
      depth[n++]=d;
    }
    function stepCell(t,c) {
      const {p,bound:r,spread,row,a,b}=c;
      if(!inFrustum(p.x,p.y,p.z,r)) return;
      if(p.distanceToSquared(here)>(21.+r)**2) return;
      if(__STAGE__&&c.kind&&(study.value.y<9||study.value.x===9)) return;
      const gust=t*.572+.041*p.z+.22*p.x;
      const drift=.183*Math.sin(gust)+.157*Math.cos(gust*.548);
      const lift=.084*Math.sin(gust);
      const cross=.186*Math.sin(gust*1.313);
      for(let i=0;i<row.length;i++) {
        const {u,w,floor,phase,speed,oscillate,dot}=row[i];
        const q=phase-t*speed;
        const h=q-Math.floor(q);
        const x=u+drift+oscillate*Math.cos(.939*t+dot.p);
        const y=floor+spread*h+lift+.042*Math.sin(1.54*t+dot.q);
        const z=w+cross+.713*oscillate*Math.sin(t*.818+dot.q);
        const d=inFrustum(x,y,z,.044);
        if(!d) continue;
        const gain=smooth(0,.105,h)*smooth(1.,.878,h);
        const transmission=c.kind?.623:.43;
        store(dot,t,x,y,z,gain*transmission,d,a,b);
      }
    }
    animate.push((t,camera)=>{
      n=0;
      matrix=camera.matrixWorldInverse.elements;
      hf=1.024/camera.projectionMatrix.elements[0];
      vf=1.024/camera.projectionMatrix.elements[5];
      here=camera.position;
      for(let i=0;i<cells.length;i++) stepCell(t,cells[i]);
      const age=t-A.showerStart;
      if(age>0 && (!__STAGE__||study.value.y>=10&&study.value.x!==10)) {
        for(let i=0;i<release.length;i++) {
          const {grain,shape,delay}=release[i];
          A.flakeLocation(grain,age,temp);
          const d=inFrustum(temp.x,temp.y,temp.z,.046);
          if(!d) continue;
          const time=Math.min(age,grain.hit);
          const open=smooth(.021,delay,age);
          store(shape,time,temp.x,temp.y,temp.z,.893*open,d,ambientLights[0]??-1,ambientLights[1]??-1);
        }
      }
      const sorted=order.subarray(0,n);
      if(!__STAGE__||study.value.y>=11&&study.value.x!==11) sorted.sort(sort);
      for(let channel=0;channel<3;channel++) {
        const attr=batch[channel],dst=attr.array;
        for(let i=0;i<n;i++) {
          const j=12*sorted[i]+4*channel;
          dst[4*i]=scratch[j]; dst[4*i+1]=scratch[j+1];
          dst[4*i+2]=scratch[j+2]; dst[4*i+3]=scratch[j+3];
        }
        attr.clearUpdateRanges();
        attr.addUpdateRange(0,4*n);
        attr.needsUpdate=true;
      }
      g.instanceCount=n;
      mesh.visible=n>0;
    });
    if(__STAGE__) A.dustField={mesh,cells,release};
  };
})(N.Air);
