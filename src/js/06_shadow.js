// A fixed moon-centred orthogonal coordinate system. Lateral coordinates snap
// to multiples of the physical texel; the depth extent never follows the eye.
// When an atlas tile is revisited it is regenerated from the same frozen world.
(() => {
  const {v,uniforms:U}=N;
  Object.assign(U,{
    uDepthNear:{value:null}, uDepthMiddle:{value:null}, uDepthFar:{value:null},
    uRangeNear:{value:null}, uRangeMiddle:{value:null}, uRangeFar:{value:null},
    uOcclusion:{value:null},uProjectNear:{value:new THREE.Matrix4()},
    uDriftDepth:{value:null},uDriftProjection:{value:new THREE.Matrix4()},
    uProjectMiddle:{value:new THREE.Matrix4()},uProjectFar:{value:new THREE.Matrix4()},
    uProjectSky:{value:new THREE.Matrix4()},
    uGroundTransfer:{value:null},
    uTexelWorld:{value:v()},uPenumbra:{value:new THREE.Vector4(1.85,1.23,.73,0)}
  });
  function makeTarget(size,signed=false,column=false) {
    const dt=new THREE.DepthTexture(size,size,THREE.UnsignedIntType);
    dt.compareFunction=THREE.LessEqualCompare;
    dt.minFilter=dt.magFilter=THREE.LinearFilter;
    const target=new THREE.WebGLRenderTarget(size,size,{
      type:signed?THREE.HalfFloatType:THREE.UnsignedByteType,
      format:column?THREE.RGBAFormat:THREE.RedFormat,depthBuffer:true,depthTexture:dt,
      generateMipmaps:false,stencilBuffer:false,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter
    });
    return target;
  }
  // The dark wood and the eccentric sheath of hoar are separate sweeps.
  // Never infer the shadow of the wood from a nominal bark/ice ratio: draw
  // its true silhouette first. Project the ice in two passes, accumulating
  // reduced optical thickness back to the first opaque surface and then
  // recording its nearest intersection in R and in the comparison buffer.
  const accrete=N.kernel+/* glsl */`
    in vec3 vN;
    in vec3 vP;
    in vec4 vPlant;
    layout(location=0) out vec4 nlDepth;
    float edgeReflectance(float cosine) {
        float c=max(.001,cosine);
        const float eta=1.312;
        float t=sqrt(1.-(1.-c*c)/(eta*eta));
        float parallel=sq((eta*c-t)/(eta*c+t));
        float transverse=sq((c-eta*t)/(c+eta*t));
        return .5*(parallel+transverse);
    }
    void main() {
        vec3 n=normalize(vN+vec3(1.e-10));
        float r=max(.00001,vPlant.x);
        float age=sat(vPlant.y);
        float form=floor(vPlant.z+.5);
        float needle=float(form==1.);
        float plate=float(form==2.);
        float comb=float(form==4.);
        float face=abs(dot(n,uMoonCentre));
        // Irradiation of a cylinder cuts a chord, not a complete diameter
        // at every tangent. Anisotropic platelets present short chords near
        // their broad faces. Downturned feathers are porous aggregates.
        float through=2.*r*sqrt(.022+.978*face*face);
        float plateLength=r*min(2.14,.361/(face+.024));
        float chord=mix(through,plateLength,plate);
        float cotton=1.-.46*comb;
        float edge=.72+.28*sat(.35-.626*n.x+.393*n.y+.432*n.z);
        float windy=.81+.32*nlNoise2(vec2(vP.x+.3*vP.y,vP.z)*88.+vPlant.w);
        float air=sat((.14+.68*age+.079*edge)*windy-.127*needle-.23*plate);
        // (1-g) sigma_s + sigma_a for the forward lobe in a bubbly coat.
        // Interface losses are strongest in the outermost glancing wedge.
        float reduced=31.6+89.4*air;
        float interfaces=-2.*log(max(.026,1.-edgeReflectance(face)));
        float tau=cotton*(chord*reduced*edge+interfaces);
        nlDepth=vec4(0.,0.,tau,0.);
    }
  `;
  const firstIce=/* glsl */`
    precision highp float;
    layout(location=0) out vec4 nlDepth;
    void main() {
        // MIN in R advances the geometric range, keeping the other planes.
        nlDepth=vec4(gl_FragCoord.z*619.9-309.9,1.e4,1.e4,1.e4);
    }
  `;
  class Coats {
    constructor(items) {
      this.bank=new THREE.Scene();
      this.skins=[];
      const pairs=new Map();
      for(const {object:o,shadow} of items) {
        if(!shadow||!/^Milky_rime_and_hoar_platelets/.test(shadow.name))continue;
        if(!pairs.has(shadow)) {
          const blend={
            defines:shadow.defines,side:THREE.DoubleSide,blending:THREE.CustomBlending,
            depthTest:true,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor
          };
          const pass=(name,source,config)=>N.raw(name,shadow.vertexShader,
            source,shadow.uniforms,{...blend,...config});
          const absorb=pass('ice_column',accrete,{side:THREE.FrontSide,
            blendEquation:THREE.AddEquation,depthWrite:false});
          const front=pass('ice_extremum',firstIce,{blendEquation:THREE.MinEquation,depthWrite:true});
          pairs.set(shadow,{absorb,front});
        }
        const {absorb,front}=pairs.get(shadow);
        const shell=new THREE.Mesh(o.geometry,absorb);
        shell.matrixAutoUpdate=false;
        this.skins.push({o,shell,absorb,front});
        this.bank.add(shell);
      }
    }
    resolve(renderer,scene,camera) {
      for(const skin of this.skins) {
        const {shell,o}=skin;
        skin.live=o.visible;
        shell.visible=o.visible;
        for(let p=o.parent;p&&shell.visible;p=p.parent)shell.visible=p.visible;
        if(!shell.visible)continue;
        o.updateWorldMatrix(true,false);
        shell.material=skin.absorb;
        shell.matrix.copy(o.matrixWorld);
        shell.matrixWorldNeedsUpdate=true;
        o.visible=false;
      }
      try {
        renderer.render(scene,camera);
        renderer.render(this.bank,camera);
        for(const {front,shell} of this.skins)shell.material=front;
        renderer.render(this.bank,camera);
      } finally {
        for(const {o,live} of this.skins)o.visible=live;
      }
    }
  }
  class Section {
    constructor(radius,size,axis,up,targetSlot,matrixSlot,snap,moment,coats) {
      this.direction=axis.clone().normalize();
      this.horizontal=v().crossVectors(up,this.direction).normalize();
      this.vertical=v().crossVectors(this.direction,this.horizontal);
      this.radius=radius;
      this.size=size;
      this.snap=snap;
      this.pitch=2*radius/size;
      this.coats=coats;
      this.target=makeTarget(size,!!moment,!!coats);
      if(moment) moment.value=this.target.texture;
      this.center=v(0,3,54);
      this.camera=new THREE.OrthographicCamera(-radius,radius,radius,-radius,.1,620);
      this.camera.up.copy(up);
      this.camera.layers.enableAll();
      this.matrix=matrixSlot.value;
      this.previous=null;
      targetSlot.value=this.target.depthTexture;
    }
    place(where) {
      const delta=where.clone().sub(this.center);
      const unit=this.pitch*this.snap;
      const dx=Math.round(delta.dot(this.horizontal)/unit);
      const dy=Math.round(delta.dot(this.vertical)/unit);
      const key=dx+','+dy;
      if(key===this.previous) return false;
      this.previous=key;
      const cen=this.center.clone().addScaledVector(this.horizontal,unit*dx).addScaledVector(this.vertical,unit*dy);
      this.camera.position.copy(cen).addScaledVector(this.direction,310);
      this.camera.lookAt(cen);
      this.camera.updateMatrixWorld(true);
      this.matrix.copy(N.toUV).multiply(this.camera.projectionMatrix).multiply(this.camera.matrixWorldInverse);
      return true;
    }
    expose(renderer,scene) {
      renderer.setRenderTarget(this.target);
      renderer.setClearColor(new THREE.Color(320.,320.,0.),0);
      renderer.clear(true,true,false);
      renderer.setClearColor(0,0);
      if(this.coats)this.coats.resolve(renderer,scene,this.camera);
      else renderer.render(scene,this.camera);
    }
  }
  class Shadows {
    constructor(world,renderer) {
      this.r=renderer;
      this.world=world;
      const size=N.block?1536:4096;
      const skyUp=v(0,0,-1), pole=v(0,1,0);
      const coats=new Coats(world.items);
      this.near=new Section(8.45,size,N.moon,pole,U.uDepthNear,U.uProjectNear,512,U.uRangeNear,coats);
      this.mid=new Section(33,size,N.moon,pole,U.uDepthMiddle,U.uProjectMiddle,512,U.uRangeMiddle,coats);
      this.far=new Section(143,size,N.moon,pole,U.uDepthFar,U.uProjectFar,1,U.uRangeFar,coats);
      this.profile={value:null};
      this.ceiling=new Section(135,size,pole,skyUp,U.uOcclusion,U.uProjectSky,1,this.profile);
      U.uTexelWorld.value.set(this.near.pitch,this.mid.pitch,this.far.pitch);
      this.far.place(v(0,3,54));
      this.ceiling.place(v(0,3,54));
      this.drift=new Section(3.9,2048,N.moon,pole,U.uDriftDepth,U.uDriftProjection,1);
      this.drift.place(v(2.19,3.,-15.2));
      this.debris=new THREE.Scene();
      this.obstacles=[];
      this.debrisTime=undefined;
      for(const {object:o,loose} of world.items) {
        if(!loose) continue;
        let shadow;
        if(o.isInstancedMesh) {
          shadow=new THREE.InstancedMesh(o.geometry,loose,o.count);
          shadow.instanceMatrix=o.instanceMatrix;
          shadow.boundingSphere=o.boundingSphere;
        } else shadow=new THREE.Mesh(o.geometry,loose);
        shadow.matrixAutoUpdate=false;
        this.obstacles.push({o,shadow});
        this.debris.add(shadow);
      }
      this.bank=N.prepareLights(world);
      this.initial=true;
    }
    subframe(t) {
      // This is a separate visibility field: no stale cast from the intact
      // branch persists after release, and all airborne shards can shadow it.
      const key=t<N.Air.releaseTime?0:t>N.Air.settledAt?61:t;
      if(this.debrisTime===key) return;
      for(const {o,shadow} of this.obstacles) {
        shadow.visible=o.visible;
        if(!o.visible) continue;
        o.updateWorldMatrix(true,false);
        shadow.matrix.copy(o.matrixWorld);
        shadow.matrixWorldNeedsUpdate=true;
      }
      this.drift.expose(this.r,this.debris);
      this.debrisTime=key;
    }
    fit(view) {
      const forward=view.at||N.dir(view.az,view.el);
      const target=view.pos.clone().addScaledVector(forward,5.1);
      target.y=Math.max(1.4,view.pos.y-2.4);
      const close=this.near.place(target);
      const reach=view.pos.clone().addScaledVector(forward,13.8);
      reach.y=3.2;
      const middle=this.mid.place(reach);
      if(!close&&!middle&&!this.initial) return;
      const {scene,items}=this.world;
      const time=U.uTime.value;
      U.uTime.value=0;
      // The submillimetre flex in the motor mounts is driven from the same
      // clock as shader deformation. Never inherit a previous sampled pose
      // in an atlas which the next freshly opened frame may have to rebuild.
      Built.sledPose?.(0);
      N.depthBatch(items,()=>{
        if(this.initial) {
          this.practicals=N.bakePracticals(this.r,scene,this.bank,makeTarget);
          this.far.expose(this.r,scene);
          this.ceiling.expose(this.r,scene);
          this.reflectingTerrain=N.measureExchange(this.r,this.world,this.ceiling,this.profile);
          U.uGroundTransfer.value=this.reflectingTerrain.texture;
          this.initial=false;
        }
        if(middle) this.mid.expose(this.r,scene);
        if(close) this.near.expose(this.r,scene);
        this.r.setRenderTarget(null);
      });
      U.uTime.value=time;
    }
  }
  N.Shadows=Shadows;
})();
