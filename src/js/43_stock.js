// Shared stock coordinates. Colours in ink use the 8-bit sRGB transfer; light
// and material computations on the other side of the transfer are linear.
Object.assign(Built, (() => {
  const header=/* glsl */`
    in vec3 aInk;
    in vec3 aCut;
    in vec4 aDims;
    in vec4 aMark;
  `;
  const streams=/* glsl */`
    flat varying vec3 vInk;
    varying vec3 vCut;
    flat varying vec4 vDims;
    flat varying vec4 vMark;
  `;
  const assign=/* glsl */`
    vInk=aInk;
    vCut=aCut;
    vDims=aDims;
    vMark=aMark;
  `;
  if(__STAGE__) Built.specimens=new Map();
  function stock(opts) {
    if(opts.study) {
      if(__STAGE__) {
        let frame=Built.specimens.get(opts.study);
        if(!frame) {
          frame={value:new THREE.Vector2(0,10000)};
          Built.specimens.set(opts.study,frame);
        }
        opts.uniforms={...opts.uniforms,uBuiltLayer:frame};
        opts.fragmentPars=/* glsl */`
          uniform vec2 uBuiltLayer;
          vec3 bSlate=vec3(.008,.011,.014);
          bool bAdd(int index) { return float(index)<uBuiltLayer.y+.5; }
          void bRead(int index,vec3 signal) {
            if(abs(float(index)-uBuiltLayer.x)<.45) bSlate=signal;
          }
        `+(opts.fragmentPars||'');
        opts.final=(opts.final||'')+/* glsl */`
          if(uBuiltLayer.x>.5) col=bSlate;
        `;
      } else {
        opts.fragmentPars='#define bAdd(i) true\n#define bRead(i,col)\n'+(opts.fragmentPars||'');
      }
    }
    const material=N.mat({
      ...opts,
      vertexPars:header+(opts.vertexPars||''),
      varyings:streams+(opts.varyings||''),
      vertex:assign+(opts.vertex||'')
    });
    if(__STAGE__) material.userData.specimen=opts.study;
    return material;
  }
  const prelude=/* glsl */`
    // Tangent plane perturbation without constructing a new normal frame at a
    // mitre. Heights are in metres, with a signed Jacobian for mirrored views.
    vec3 bHeight(vec3 P,vec3 N,float h,float slopeLimit) {
      vec3 dx=dFdx(P),dy=dFdy(P);
      vec3 r=cross(dy,N),q=cross(N,dx);
      float area=dot(dx,r);
      vec3 d=sign(area)*(r*dFdx(h)+q*dFdy(h))/max(abs(area),1e-14);
      d*=min(1.,slopeLimit*inversesqrt(dot(d,d)+1e-9));
      return normalize(N-d);
    }
    float bCoverage(float sdf,float footprint) {
      float a=max(footprint*.57,1e-6);
      return 1.-smoothstep(-a,a,sdf);
    }
    float bSoft(float d,float rad,float px) {
      return bCoverage(abs(d)-rad,px);
    }
    float bDiv(float x,float modulus) {
      return x-modulus*floor(x/modulus+.5);
    }
    vec2 bDiv(vec2 x,vec2 period) {
      return x-period*floor(x/period+.5);
    }
    float bFade(float footprint,float period) {
      return 1.-smoothstep(.28,.87,footprint/max(period,1e-6));
    }
    float bWave(float cycles) {
      float span=max(1.e-5,fwidth(cycles));
      return sin(TAU*cycles)*sin(PI*min(span,1.0))/(PI*span);
    }
    float bSegment(vec2 q,vec2 a,vec2 b) {
      vec2 s=b-a;
      float t=clamp(dot(q-a,s)/max(1.e-8,dot(s,s)),0.,1.);
      return length(q-a-s*t);
    }
    float bMetres(vec3 p) {
      return max(.0000004,max(length(dFdx(p)),length(dFdy(p))));
    }
    vec3 bScatter(vec2 key,float seed) {
      vec3 q=fract(vec3(key,seed)*vec3(.1031,.1197,.0973));
      q+=dot(q,q.yzx+19.19);
      return fract((q.xxy+q.yzz)*q.zyx);
    }
    float bBand(vec2 uv,float footprint) {
      return (noise2(uv)-.5)*2.*bFade(footprint,1.);
    }
    vec3 bSkyReflection(vec3 R,float roughness) {
      vec3 env=sky(R,roughness);
      vec3 moon=moonDisc(R);
      return env+moon*(1.-smoothstep(0.,.26,roughness));
    }
  `;
  function stockFinish() {
    return stock({name:'Structure study / ink',
      surface:/* glsl */`
        s.albedo=linearRGB(vInk);
        s.rough=.74;
      `});
  }
  function lightFinish() {
    return stock({name:'Structure study / emitters',unlit:true,cast:false,
      surface:/* glsl */`
        s.emissive=linearRGB(vInk)*vMark.w;
      `});
  }
  return {stock,prelude,stockFinish,lightFinish};
})());
