// Lens and reconstruction. Optical mixing remains in scene-referred units; the
// only encoding operation takes place after bloom and both separable sensor axes.
(() => {
  const screen=/* glsl */`
    precision highp float;
    in vec3 position;
    out vec2 raster;
    void main(){
      raster=position.xy*.5+.5;
      gl_Position=vec4(position.xy,0.,1.);
    }
  `;
  const head=/* glsl */`
    precision highp float;
    precision highp int;
    precision highp sampler2D;
    in vec2 raster;
    layout(location=0) out vec4 dst;
  `;
  function pass(name,fs,uniforms,extra={}) {
    return N.raw(name,screen,head+fs,uniforms,{depthTest:false,depthWrite:false,...extra});
  }
  function target(w,h,opts={}) {
    return new THREE.WebGLRenderTarget(w,h,{
      type:THREE.HalfFloatType,format:THREE.RGBAFormat,
      depthBuffer:false,stencilBuffer:false,generateMipmaps:false,
      minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,...opts
    });
  }
  class Plate {
    constructor(r) {
      this.renderer=r;
      this.scene=new THREE.Scene();
      this.camera=new THREE.Camera();
      const tri=new THREE.BufferGeometry();
      tri.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0, 3,-1,0, -1,3,0],3));
      this.tri=new THREE.Mesh(tri,N.raw('procedural_screen',screen,head+'void main(){dst=vec4(0.);}'));
      this.tri.frustumCulled=false;
      this.scene.add(this.tri);
    }
    draw(mat,rt) {
      this.tri.material=mat;
      this.renderer.setRenderTarget(rt);
      this.renderer.render(this.scene,this.camera);
    }
  }
  const accumulation=/* glsl */`
    uniform sampler2D uSource;
    uniform vec2 uFocal;
    uniform vec2 uShift;
    uniform vec3 uKeyCam;
    uniform float uWeight;
    uniform vec2 uRayNoise;
    uniform vec2 uPixel;
    vec2 project(vec3 p) { return .5 + .5*(p.xy*uFocal/max(-p.z,1.e-4)-uShift); }
    float nlLocalShadow(float depth) {
      vec2 plane=(2.*raster-1.+uShift)/uFocal;
      vec3 origin=depth*vec3(plane,-1.);
      float zPixel=2.*depth*uPixel.y/uFocal.y;
      float first=max(.007,zPixel*1.44);
      float blocked=0.;
      // March through increasing footprints over the first 70 cm. A finite
      // thickness test rejects background gaps and objects far in front.
      for(int j=0;j<9;j++) {
        float k=(float(j)+.41+.29*uRayNoise.x)/9.;
        float t=first+.685*k*k;
        vec3 probe=origin+uKeyCam*t;
        vec2 st=project(probe);
        if(any(lessThan(st,vec2(.0001)))||any(greaterThan(st,vec2(.9999)))) break;
        float hit=textureLod(uSource,st,0.).a;
        float crossing=-probe.z-hit;
        float bias=max(.0021,zPixel*.51)+.004*t;
        float thickness=.043+3.*zPixel+.16*t;
        float nearer=smoothstep(.6*bias,bias*1.86,crossing);
        float samePatch=1.-smoothstep(.52*thickness,thickness,crossing);
        blocked=max(blocked,nearer*samePatch*(1.-k*k));
      }
      return 1.-blocked*.285*(1.-smoothstep(16.,36.,depth));
    }
    float nlCavities(float z) {
      // Diameter-pair visibility: pairs on an ordinary plane cancel. This keeps
      // depth discontinuities at rails from drawing black outlines in the snow.
      float f=clamp(.031*uFocal.y/max(z,.1),uPixel.y*.87,uPixel.y*11.);
      float x=f*uPixel.x/uPixel.y;
      float occ=0.;
      vec2 vector=normalize(vec2(1.+.6*uRayNoise.x,.76*uRayNoise.y));
      for(int i=0;i<3;i++) {
        vec2 stepUv=vector*vec2(x,f);
        vector=mat2(.5,.8660254,-.8660254,.5)*vector;
        float left=textureLod(uSource,raster-stepUv,0.).a;
        float right=textureLod(uSource,raster+stepUv,0.).a;
        float e=min(z-left,z-right);
        float g=max(z-left,z-right);
        occ+=smoothstep(.002,.042,e)*(1.-smoothstep(.21,.52,g));
      }
      return 1.-occ*.059;
    }
    void main() {
      vec4 sampleColor=texture(uSource,raster);
      float distanceM=sampleColor.a;
      float coverage=1.;
      if(distanceM<36. && distanceM>.10) {
        coverage=nlLocalShadow(distanceM);
        if(distanceM<18.) coverage*=nlCavities(distanceM);
      }
      dst=vec4(sampleColor.rgb*coverage*uWeight,uWeight);
    }
  `;
  const down=/* glsl */`
    uniform sampler2D uSource;
    uniform vec2 uPitch;
    vec3 tap(float x,float y) {
      return texture(uSource,raster+uPitch*vec2(x,y)).rgb;
    }
    void main() {
      // A polyphase nine-point prefilter; the sum is exactly one on a flat field.
      vec3 c=tap(0.,0.)*4.;
      c+=2.*(tap(1.17,0.)+tap(-1.17,0.)+tap(0.,1.17)+tap(0.,-1.17));
      c+=tap(.98,.98)+tap(-.98,.98)+tap(-.98,-.98)+tap(.98,-.98);
      dst=vec4(c*(1./16.),1.);
    }
  `;
  const kernel=/* glsl */`
    float kernel(float x) {
      float a=abs(x);
      if(a<.0001) return 1.;
      if(a>=2.) return 0.;
      float t=a*3.14159265;
      return 2.*sin(t)*sin(.5*t)/(t*t);
    }
    vec3 reconstruct(sampler2D src,vec2 st,vec2 dimension,vec2 axis,float ratio) {
      if (ratio<=1.001) return texture(src,st).rgb;
      vec2 position=st*dimension-.5;
      float delta=dot(fract(position),axis);
      vec3 total=vec3(0.);
      float weight=0.;
      int radius=int(ceil(2.*ratio));
      for(int i=1-radius;i<=radius;i++) {
        float d=float(i)-delta;
        float w=kernel(d/ratio);
        total+=w*textureLod(src,st+d*axis/dimension,0.).rgb;
        weight+=w;
      }
      return total/max(1.e-5,weight);
    }
  `;
  const optics=kernel+/* glsl */`
    uniform sampler2D uFilm;
    uniform sampler2D uL0;
    uniform sampler2D uL1;
    uniform sampler2D uL2;
    uniform sampler2D uL3;
    uniform sampler2D uL4;
    uniform sampler2D uL5;
    uniform sampler2D uL6;
    uniform vec2 uSourceSize;
    uniform vec2 uDestSize;
    void main() {
      vec3 centre=reconstruct(uFilm,raster,uSourceSize,vec2(1.,0.),uSourceSize.x/uDestSize.x);
      // Integrate a broad scattering tail. Every photon added to the skirts is
      // subtracted from the original point, including in the unlit sky.
      vec3 radiance=centre*(1.-.103);
      radiance+=texture(uL0,raster).rgb*.022;
      radiance+=texture(uL1,raster).rgb*.018;
      radiance+=texture(uL2,raster).rgb*.017;
      radiance+=texture(uL3,raster).rgb*.016;
      radiance+=texture(uL4,raster).rgb*.013;
      radiance+=texture(uL5,raster).rgb*.010;
      radiance+=texture(uL6,raster).rgb*.007;
      dst=vec4(radiance,1.);
    }
  `;
  const finish=kernel+/* glsl */`
    uniform vec2 uSourceSize;
    uniform vec2 uDestSize;
    uniform sampler2D uHorizontal;
    uniform float uFrame;
    float filmNoise(vec2 px) {
      vec3 p=fract(px.xyx*vec3(.1517,.1793,.21931));
      p+=dot(p,p.zxy+28.79);
      return fract((p.x+p.z)*p.y);
    }
    vec3 exposureDensity(vec3 photons) {
      // Print the lower stops against the fog level of the stock. Coupling
      // between the three grains is strong but not complete: develop the
      // common density first, then the smaller colour separation in each
      // layer. Pure primaries cannot drive the unexposed layers below fog.
      float Y=dot(photons,vec3(.2126,.7152,.0722));
      vec3 meter=mix(vec3(Y),photons,.397);
      vec3 threshold=vec3(.063,.059,.051);
      vec3 q=meter/threshold;
      vec3 foot=vec3(.413,.386,.361)/(1.+q*q);
      // Gently recover the mid-tones as the slow grains become available.
      // This has no dependence on screen position, object or time.
      vec3 middle=meter/.218;
      vec3 boost=.041*middle*middle*exp(vec3(2.)-2.*middle);
      vec3 latent=photons*(1.+boost-foot);
      vec3 fog=.00058*exp(-latent*28.);
      return latent+fog;
    }
    vec3 filmCurve(vec3 c) {
      // Continue with a C1 shoulder rolling the practicals toward white.
      vec3 toe=exposureDensity(max(c,vec3(0.)));
      const float pivot=.435;
      vec3 shoulder=1.-(1.-pivot)*exp(-max(vec3(0.),toe-pivot)/(1.-pivot));
      return mix(toe,shoulder,greaterThan(toe,vec3(pivot)));
    }
    vec3 oetf(vec3 x) {
      return mix(1.055*pow(max(vec3(0.),x),vec3(.416666667))-.055,
        12.92*x,lessThan(x,vec3(.0031308)));
    }
    void main() {
      vec3 sensor=reconstruct(uHorizontal,raster,uSourceSize,vec2(0.,1.),uSourceSize.y/uDestSize.y);
      vec3 display=oetf(filmCurve(sensor));
      vec2 px=gl_FragCoord.xy;
      float luma=dot(display,vec3(.2126,.7152,.0722));
      float fixedGrain=filmNoise(px)-filmNoise(px+vec2(11.72,-37.95));
      float dither=filmNoise(px+vec2(94.,21.))-.5;
      float mobile=filmNoise(px+vec2(mod(uFrame,299.),mod(uFrame*17.,417.)))-.5;
      display+=(dither+fixedGrain*(.49+.54*sqrt(max(0.,luma)))+.29*mobile)/255.;
      dst=vec4(clamp(display,0.,1.),1.);
    }
  `;
  class Lens {
    constructor(plate,w,h,outw,outh,canBlend) {
      this.plate=plate;
      this.beauty=target(w,h,{depthBuffer:true});
      this.behind=target(w,h);
      this.total=target(w,h,{type:canBlend?THREE.FloatType:THREE.HalfFloatType});
      this.firstAxis=target(outw,h);
      this.bloom=[];
      for(let i=0;i<7;i++) this.bloom.push(target(Math.max(1,w>>(i+1)),Math.max(1,h>>(i+1))));
      N.uniforms.uRefract.value=this.behind.texture;
      this.copy=pass('refractive_backing',/* glsl */`
        uniform sampler2D inputPlate;
        void main(){dst=texture(inputPlate,raster);}
      `,{inputPlate:{value:this.beauty.texture}});
      this.add=pass('accumulate_irradiance',accumulation,{
        uSource:{value:this.beauty.texture},uFocal:{value:new THREE.Vector2()},
        uShift:{value:new THREE.Vector2()}, uKeyCam:{value:N.v()},
        uRayNoise:{value:new THREE.Vector2()},uWeight:{value:1},
        uPixel:{value:new THREE.Vector2(1/w,1/h)}
      },{transparent:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,
          blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.OneFactor,blendEquation:THREE.AddEquation});
      this.reduce=pass('scatter_octave',down,{uSource:{value:null},uPitch:{value:new THREE.Vector2()}});
      const fields={uSourceSize:{value:new THREE.Vector2(w,h)},uDestSize:{value:new THREE.Vector2(outw,outh)},
        uFilm:{value:this.total.texture}};
      this.bloom.forEach((b,i)=>{fields['uL'+i]={value:b.texture};});
      this.horizontal=pass('reconstruct_x',optics,fields);
      this.output=pass('reconstruct_y',finish,{uHorizontal:{value:this.firstAxis.texture},
        uDestSize:{value:new THREE.Vector2(outw,outh)},uSourceSize:{value:new THREE.Vector2(outw,h)},
        uFrame:{value:0}});
    }
    clear() {
      const r=this.plate.renderer;
      r.setRenderTarget(this.total);
      r.setClearColor(0,0);
      r.clear(true,false,false);
    }
    backing() { this.plate.draw(this.copy,this.behind); }
    accumulate(camera,dither,weight) {
      const p=camera.projectionMatrix.elements;
      const u=this.add.uniforms;
      u.uFocal.value.set(p[0],p[5]);
      u.uShift.value.set(p[8],p[9]);
      u.uKeyCam.value.copy(N.uniforms.uMoon.value).transformDirection(camera.matrixWorldInverse);
      u.uWeight.value=weight;
      u.uRayNoise.value.copy(dither.tap);
      this.plate.draw(this.add,this.total);
    }
    expose(time) {
      let source=this.total;
      for(const rt of this.bloom) {
        this.reduce.uniforms.uSource.value=source.texture;
        this.reduce.uniforms.uPitch.value.set(1/source.width,1/source.height);
        this.plate.draw(this.reduce,rt);
        source=rt;
      }
      this.plate.draw(this.horizontal,this.firstAxis);
      this.output.uniforms.uFrame.value=Math.round(time*60);
      this.plate.draw(this.output,null);
    }
  }
  Object.assign(N,{screen,pass,target,Plate,Lens});
})();
