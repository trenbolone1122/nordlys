// EXPOSE THE MEDIUM, NOT THE IMAGE
// A self-shadowing vapour takes hundreds of thousands of overlapping paths
// through the same turbulent wake per shutter. Share the material density,
// never a 2D picture of the plume. Along every lens ray the march, refractive
// depth clip, shadow paths, warm spill, phase and exponential attenuation
// still run in world space, for that particular sub-frame's time and light.
//
// 1  Sample parcel density at BOTH endpoints of the 1/120 s shutter.
// 2  Follow the translating and expanding support; interpolate in *parcel*
//    coordinates, not world space. Freshly opening jets use full direct
//    integration until they span the whole exposure.
// 3  Resolving the fine grain of a plume requires finer spacing near a
//    source. The folded grid below packs a different physical pitch on
//    either side of the stove throat, with a continuous inverse.
// 4  The same scalar extinction supplies the eye and independent lunar
//    marches. Keep the incident lamp field on its own spatial quadrature.
// 5  A 2D atlas is just a layout of a 3D lattice; *all* lookups interpolate
//    through depth. No camera direction, projected pixel or screen texture
//    appears in the material evaluator.
// 6  For the most strongly foreshortened jets, measure three attenuation
//    functions and a returned RGB spectrum at a separate lattice spacing.
//    Unlike the extinction, this radiance needs resolving afresh for EACH
//    pupil and light sample. Every ray still evaluates each individual
//    phase function at actual path points.
((A)=>{
  const {v}=N;
  const fields=[];
  const illuminated=[];
  const dimensions={
    Convection_over_brick:[192,192,112],
    Exhaled_water:[128,128,128],
    Louvre_microclimate:[144,144,128],
    Powder_entrained_in_the_wake:[144,144,144]
  };
  const data=/* glsl */`
    uniform vec3 uCells;
    uniform float uColumns;
    uniform vec2 uGate;
    uniform vec3 uAttractor;
    uniform float uCurve;
    // Quadratic stretch with a finite slope in both directions through the
    // throat. The inverse uses the conjugate root so a sub-texel displacement
    // never disappears into a subtraction of nearly equal floating points.
    vec3 inCell(vec3 uvw,bool reverse) {
      vec3 direction=uvw-uAttractor;
      vec3 reach=mix(uAttractor,1.-uAttractor,greaterThan(direction,vec3(0.)));
      vec3 relative=abs(direction)/reach;
      float c=1.-uCurve;
      vec3 d=reverse?2.*relative/(c+sqrt(c*c+4.*uCurve*relative)):
                     relative*(c+uCurve*relative);
      return uAttractor+sign(direction)*reach*d;
    }
  `;
  const clock=/* glsl */`
    uniform vec3 uOffsetA;
    uniform vec3 uOffsetB;
    uniform vec3 uExtentA;
    uniform vec3 uExtentB;
    uniform vec4 uParamsA;
    uniform vec4 uParamsB;
    uniform vec3 uMouthA;
    uniform vec3 uMouthB;
    float fieldClock;
    vec4 fieldState;
    vec3 fieldOrigin;
    #define uTime fieldClock
    #define uAir fieldState
    #define uAirSource fieldOrigin
  `;
  const bake=/* glsl */`
    #undef uAir
    #undef uAirSource
    #undef uTime
    float exposeMaterial(vec3 q,vec3 size,vec3 origin,vec4 state,float when,float pitch) {
      fieldClock=when;
      fieldState=state;
      fieldOrigin=origin;
      vec3 p=q*size;
      return airDensity(p,pitch);
    }
    void main() {
      vec2 p=gl_FragCoord.xy;
      vec2 tile=floor(p/uCells.xy);
      float layer=tile.y*uColumns+tile.x;
      vec3 coord=vec3(p-tile*uCells.xy,layer+.5)/uCells;
      vec3 parcel=uCurve>0.?inCell(coord,false):coord;
      vec3 uv=2.*parcel-1.;
      vec3 delta=uExtentA*(2./uCells);
      if(uCurve>0.) {
        vec3 f=abs(coord-uAttractor);
        vec3 width=mix(uAttractor,1.-uAttractor,greaterThan(parcel,uAttractor));
        delta*=1.-uCurve+2.*uCurve*f/width;
      }
      float pitch=.596*max(delta.x,max(delta.y,delta.z));
      float lo=exposeMaterial(uv+uOffsetA/uExtentA,uExtentA,uMouthA,uParamsA,uGate.x,pitch);
      float hi=exposeMaterial(uv+uOffsetB/uExtentB,uExtentB,uMouthB,uParamsB,uGate.y,pitch);
      dst=vec4(lo,hi,0.,1.);
    }
  `;
  const fetch=/* glsl */`
    uniform sampler2D uVapourGrid;
    vec2 plane(vec2 base,float slice) {
      float y=floor(slice/uColumns);
      float x=slice-uColumns*y;
      vec2 atlas=base+vec2(x,y)*uCells.xy;
      vec2 uv=atlas/vec2(textureSize(uVapourGrid,0));
      return textureLod(uVapourGrid,uv,0.).rg;
    }
    float airDensity(vec3 q,float pitch) {
      vec3 rel=(q+(uAirSource-cellCenter))/cellRadius;
      vec3 uv=rel*.5+.5;
      if(any(greaterThan(abs(rel),vec3(1.)))) return 0.;
      if(uCurve>0.) uv=inCell(uv,true);
      vec3 pos=clamp(uv*uCells,vec3(.501),uCells-.501);
      float before=floor(pos.z-.5);
      float after=min(uCells.z-1.,before+1.);
      float z=pos.z-before-.5;
      vec2 lo=plane(pos.xy,before);
      vec2 hi=plane(pos.xy,after);
      vec2 path=mix(lo,hi,z);
      float fraction=sat((uTime-uGate.x)/(uGate.y-uGate.x));
      return mix(path.x,path.y,fraction);
    }
  `;
  const equidistant=/* glsl */`
    // A slice grid with one node on each edge. Same definition for reading
    // and writing; all dimensions are physical and follow the parcel, with
    // no dependency on the angle from which the eye approaches it.
    uniform float uSites;
    const float beamStrip=8.;
    vec2 beamTile(float depth) {
      float y=floor(depth/beamStrip);
      return vec2(depth-beamStrip*y,y);
    }
  `;
  const focus=/* glsl */`
    uniform vec3 uOriginOfBeamGrid;
    uniform vec3 uHalfOfBeamGrid;
    layout(location=1) out vec4 returnedSpectrum;
    void main() {
      vec2 tile=floor(gl_FragCoord.xy/uSites);
      vec2 plane=gl_FragCoord.xy-tile*uSites-.5;
      float depth=tile.y*beamStrip+tile.x;
      vec3 local=2.*vec3(plane,depth)/(uSites-1.)-1.;
      vec3 P=uOriginOfBeamGrid+local*uHalfOfBeamGrid;
      vec3 incident,bounce;
      airTransport(P,incident,bounce);
      dst=vec4(incident,1.);
      returnedSpectrum=vec4(bounce,1.);
    }
  `;
  const resolve=/* glsl */`
    uniform sampler2D uBeamGrid;
    uniform sampler2D uDiffuseGrid;
    vec3 airIncident(vec3 P,vec3 ray) {
      if(!airLayer(7))return vec3(0.);
      vec3 local=clamp(.5+(P-cellCenter)*(.5/cellRadius),vec3(0.),vec3(1.));
      vec3 pos=local*(uSites-1.);
      float z=floor(pos.z);
      vec2 inv=1./vec2(textureSize(uBeamGrid,0));
      vec2 before=(pos.xy+.5+uSites*beamTile(z))*inv;
      vec2 after=(pos.xy+.5+uSites*beamTile(min(uSites-1.,z+1.)))*inv;
      vec3 irradiance=mix(textureLod(uBeamGrid,before,0.).rgb,
                          textureLod(uBeamGrid,after,0.).rgb,pos.z-z);
      vec3 apron=mix(textureLod(uDiffuseGrid,before,0.).rgb,
                     textureLod(uDiffuseGrid,after,0.).rgb,pos.z-z);
      return airPhaseAtEye(P,ray,irradiance,apron);
    }
  `;
  function lampField(box,kind,sample,options) {
    const sites=kind==='Exhaled_water'?48:64;
    const grid=N.target(sites*8,sites*sites/8,{count:2});
    const uniforms={...sample,
      uOriginOfBeamGrid:{value:box.position},uHalfOfBeamGrid:{value:box.scale},
      uSites:{value:sites}};
    const travel=N.pass(kind+'_incident',A.radiometry+equidistant+focus,uniforms);
    const read={...sample,uBeamGrid:{value:grid.textures[0]},uDiffuseGrid:{value:grid.textures[1]},
      uSites:uniforms.uSites};
    const {head,flags}=A.kinds[kind];
    const opts={...options,defines:{...flags,AIR_BEAMS:1}};
    const shaded=N.raw(kind+'_irradiance',A.vertex,head+data+fetch+
      equidistant+resolve+A.integral,read,opts);
    return {grid,shaded,travel,box};
  }
  function registerField(desc,kind,options) {
    if(!dimensions[kind]) return;
    const {box}=desc;
    const direct=box.material;
    const {head,flux,flags}=A.kinds[kind];
    const flue=kind==='Convection_over_brick';
    const vent=kind==='Louvre_microclimate';
    let [nx,ny,nz]=dimensions[kind];
    if(flue && (box.position.z < -64 || Math.abs(box.position.x)>42)) {
      // The widely-spaced hamlet has a larger physical pixel pitch.
      nx=112; ny=112; nz=64;
    }
    // Preserve or improve the physical spacing at the source as the
    // downwind edge of a highly exposed flue opens into faster air.
    if(flue) {
      nx=8*Math.ceil(nx*box.scale.x/(8*4.29));
      nz=8*Math.ceil(nz*box.scale.z/(8*2.19));
    }
    const columns=8;
    if(nz%columns) throw Error('Incomplete material slice');
    const grid=N.target(nx*columns,ny*(nz/columns),{format:THREE.RGFormat});
    const mouth=flue?desc.source.clone().sub(box.position).divide(box.scale)
      .multiplyScalar(.5).addScalar(.5):null;
    if(flue) {
      // Tightest point just above the collar, where the ice first occurs.
      mouth.y+=.342/(2.*box.scale.y);
    }
    const shared={...direct.uniforms,
      uCells:{value:v(nx,ny,nz)},uColumns:{value:columns},
      uGate:{value:new THREE.Vector2()},
      uAttractor:{value:flue?mouth:vent?v(.4354,.181,.5423):v(.5,.5,.5)},
      uCurve:{value:flue?.532:vent?.469:0.}
    };
    const sample={...shared,uVapourGrid:{value:grid.texture}};
    const store={...shared};
    for(const id of ['A','B']) {
      store['uOffset'+id]={value:v()};
      store['uExtent'+id]={value:v()};
      store['uMouth'+id]={value:v()};
      store['uParams'+id]={value:new THREE.Vector4()};
    }
    const volume=N.raw(kind+'_volume',A.vertex,head+data+fetch+A.integral,sample,options);
    const preflight=N.kernel+A.properties+A.airMath+data+clock+flux+bake;
    const exposure=N.pass(kind+'_parcel_grid',preflight,store,{defines:flags});
    const beam=(!flue && desc.lamps[0]>=0)?lampField(box,kind,sample,options):null;
    fields.push({box,desc,direct,store,volume,grid,exposure,beam});
  }
  function collect(field,time,id) {
    const {desc,box,store}=field;
    desc.shutter?.(time);
    if(!box.visible) return false;
    store['uOffset'+id].value.copy(box.position).sub(desc.source);
    store['uExtent'+id].value.copy(box.scale);
    store['uMouth'+id].value.copy(desc.source);
    store['uParams'+id].value.copy(desc.state);
    return true;
  }
  const frustum=new THREE.Frustum();
  const matrix=new THREE.Matrix4();
  const ball=new THREE.Sphere();
  function integrateFields(t,camera,plate) {
    if(!fields.length) return;
    illuminated.length=0;
    matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(matrix);
    const first=t-1/240,last=t+1/240;
    for(const field of fields) {
      const {desc,box,direct,store,volume,grid,exposure}=field;
      box.material=direct;
      if(__STAGE__&&N.q.has('airExact')) continue;
      if(!collect(field,first,'A')||!collect(field,last,'B')) continue;
      desc.shutter?.(t);
      ball.center.copy(box.position);
      // Guard for the entrance pupil and a fast pivot of the head during
      // the shutter. Cells outside it retain direct evaluation, not stale data.
      ball.radius=box.scale.length()+.29+.049*box.position.distanceTo(camera.position);
      if(!frustum.intersectsSphere(ball)) continue;
      store.uGate.value.set(first,last);
      plate.draw(exposure,grid);
      if(field.beam && !(__STAGE__&&N.q.has('airLampExact'))) {
        box.material=field.beam.shaded;
        illuminated.push(field.beam);
      } else box.material=volume;
    }
  }
  function illuminateFields(plate) {
    for(const {grid,travel,box} of illuminated)if(box.visible)plate.draw(travel,grid);
  }
  Object.assign(A,{registerField,integrateFields,illuminateFields});
})(N.Air);
