// One frame has no dependency on the previous one. Frozen shadow maps may be
// reused only if their integer receivers and light directions are identical.
(() => {
  const {v,uniforms:U}=N;
  const east=v().crossVectors(N.moon,v(0,1,0)).normalize();
  const polar=v().crossVectors(east,N.moon).normalize();
  function errorContext(gl,shader) {
    const log=gl.getShaderInfoLog(shader);
    if(!log) return '';
    const src=gl.getShaderSource(shader).split('\n');
    const match=log.match(/ERROR:\s*\d+:(\d+)/);
    const i=match?+match[1]:0;
    const label=src.find(x=>x.includes('#define SHADER_NAME'));
    return (label||'')+'\n'+log+'\n'+src.slice(Math.max(0,i-5),i+4).join('\n');
  }
  function renderer(canvas) {
    const r=new THREE.WebGLRenderer({canvas,antialias:false,alpha:false,
      powerPreference:'high-performance',preserveDrawingBuffer:true,stencil:false});
    const gl=r.getContext();
    const dbg=gl.getExtension('WEBGL_debug_renderer_info');
    const info=String(gl.getParameter(dbg?.UNMASKED_RENDERER_WEBGL||gl.RENDERER));
    window.gpuInfo=info;
    if(!/NVIDIA/i.test(info)||/swiftshader|software|llvmpipe|lavapipe/i.test(info))
      throw Error('NVIDIA WebGL hardware is required; renderer = '+info);
    if(!(gl instanceof WebGL2RenderingContext)||!gl.getExtension('EXT_color_buffer_float'))
      throw Error('Requires floating point WebGL 2 render targets');
    gl.getExtension('OES_texture_float_linear');
    r.autoClear=false;
    r.info.autoReset=false;
    r.debug.onShaderError=(g,p,vs,fs)=>{
      const problem=(g.getProgramInfoLog(p)||'')+'\n'+errorContext(g,vs)+'\n'+errorContext(g,fs);
      console.error(problem);
      throw Error(problem);
    };
    r.setSize(N.config.w,N.config.h,false);
    r.setClearColor(0,0);
    canvas.addEventListener('webglcontextlost',()=>{throw Error('Lost the GPU context');});
    return r;
  }
  class Film {
    constructor(canvas) {
      const r=this.r=renderer(canvas);
      const {w,h,spp,ss}=N.config;
      this.w=Math.round(w*ss);
      this.h=Math.round(h*ss);
      U.uRes.value.set(this.w,this.h);
      this.plate=new N.Plate(r);
      this.samples=N.sequence(spp);
      this.camera=new THREE.PerspectiveCamera();
      this.center=new THREE.PerspectiveCamera();
      const floatBlend=r.getContext().getExtension('EXT_float_blend');
      this.lens=new N.Lens(this.plate,this.w,this.h,w,h,!!floatBlend);
      this.sky=new N.Sky(this.plate,this.w,this.h);
    }
    bind(world) {
      this.world=world;
      if(__STAGE__ && N.q.has('planetarium')) {
        this.shadows={bank:{ids:[]},fit(){},subframe(){}};
        this.primaries={prepare(){}};
        return;
      }
      this.shadows=new N.Shadows(world,this.r);
      this.primaries=new N.DepthOfEye(world.items);
    }
    eyeAt(time) {
      if(__STAGE__) {
        if(N.viewOverride) return N.viewOverride(time);
        if(N.q.has('lock')) return N.head(Number(N.q.get('lock')));
      }
      return N.head(time);
    }
    renderAt(t) {
      if(!Number.isFinite(t)) throw Error('Finite film time required');
      const r=this.r, lens=this.lens, camera=this.camera, world=this.world;
      const view=this.eyeAt(t);
      U.uTime.value=t;
      N.optics(this.center,view,this.w,this.h);
      r.info.reset();
      this.shadows.fit(view);
      this.sky.prepare(t,this.center);
      world.air?.exposure(t,this.center,this.plate);
      lens.clear();
      for (const sample of this.samples) {
        const sub=t+sample.dt;
        const eye=sub!==t?this.eyeAt(sub):view;
        N.optics(camera,eye,this.w,this.h,sample);
        U.uTime.value=sub;
        U.uMoonTap.value.copy(sample.tap);
        U.uChordPhase.value.copy(sample.chord);
        U.uSkyRay.value.copy(sample.hemi);
        U.uMoon.value.copy(N.moon)
          .addScaledVector(east,sample.tap.x*U.uLunarRadius.value)
          .addScaledVector(polar,sample.tap.y*U.uLunarRadius.value).normalize();
        world.pose(sub,camera);
        this.shadows.subframe(sub);
        world.air?.radiance(this.plate);
        r.setRenderTarget(lens.beauty);
        r.clear(true,true,false);
        this.primaries.prepare(r,world.scene,camera);
        camera.layers.set(0);
        r.render(world.scene,camera);
        this.sky.expose(camera,lens.beauty);
        lens.backing();
        camera.layers.set(1);
        camera.layers.enable(2);
        r.setRenderTarget(lens.beauty);
        r.render(world.scene,camera);
        if(world.air) {
          // Water and glass must have been resolved before any eye path in
          // the atmosphere clips against their measured metric depth.
          lens.backing();
          r.setRenderTarget(lens.beauty);
          camera.layers.set(3);
          r.render(world.scene,camera);
        }
        lens.accumulate(camera,sample,1/this.samples.length);
      }
      lens.expose(t);
      if(__STAGE__) {
        window.frameStats={draws:r.info.render.calls,triangles:r.info.render.triangles,
          programs:r.info.programs.length,geometry:r.info.memory.geometries};
      }
    }
  }
  N.Film=Film;
})();
