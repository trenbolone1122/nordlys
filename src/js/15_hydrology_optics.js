// Optical kernels shared by snow, rime, ice, rock and the liquid reach.
// These routines operate in world metres. The same material can therefore be
// used on centimetre deposits on a rail and across an entire shaded hillside.
((L) => {
  const stages=__STAGE__ ? new Map() : null;
  function material(id,opt) {
    // Layer instruments belong exclusively to the build of the measuring stage.
    // A shipping shader does not declare the controls or sample auxiliary data.
    if (__STAGE__) {
      let control=stages.get(id);
      if (!control) {
        control={value:new THREE.Vector2(0,1000)};
        stages.set(id,control);
      }
      opt.uniforms={...opt.uniforms,uLandPass:control};
      opt.fragmentPars=/* glsl */`
        uniform vec2 uLandPass;
        vec3 landPicked=vec3(0.);
        bool passVisible(float n) { return n<=uLandPass.y+.1; }
        void markPass(float n,vec3 c) {
          if (abs(n-uLandPass.x)<.45) landPicked=c;
        }
      `+(opt.fragmentPars||'');
      opt.final=(opt.final||'')+/* glsl */`
        if(uLandPass.x>.5) col=landPicked;
      `;
    } else {
      opt.fragmentPars='#define passVisible(x) true\n#define markPass(n,c)\n'+(opt.fragmentPars||'');
    }
    const value=N.mat(opt);
    if (__STAGE__) value.userData.land=id;
    return value;
  }
  const optics=/* glsl */`
    // Separate integer mixing streams for position, alignment and habit. Pure
    // uint arithmetic avoids the far-coordinate precision loss of a sine hash.
    uvec3 landHashBits(ivec2 cell,uint salt) {
      uvec3 v=uvec3(uvec2(cell),salt);
      v=v*1664525u+1013904223u;
      v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y;
      v^=v>>16u;
      v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y;
      return v;
    }
    vec3 landHash(vec2 cell,uint salt) {
      return vec3(landHashBits(ivec2(cell),salt)>>8u)*(1./16777216.);
    }
    float positiveSqrt(float x) { return sqrt(max(0.,x)); }
    float cPow5(float x) { float y=x*x; return y*y*x; }
    float cFresnel(float nv,float normalF) {
      return mix(normalF,1.,cPow5(1.-sat(nv)));
    }
    mat2 cSpin(float angle) {
      float c=cos(angle),s=sin(angle);
      return mat2(c,-s,s,c);
    }
    float cRamp(float edge,float width,float x) {
      return smoothstep(edge-max(width,.000001),edge+max(width,.000001),x);
    }
    float cBand(float x,float halfWidth,float feather) {
      return 1.-cRamp(halfWidth,feather,abs(x));
    }
    float cGaussian(float x) { return exp2(-.72134752*x*x); }
    float cAA(vec2 p) {
      vec2 dx=dFdx(p), dy=dFdy(p);
      return max(.0000004,sqrt(max(dot(dx,dx),dot(dy,dy))));
    }
    float cMetres(vec3 P) {
      vec3 dx=dFdx(P), dy=dFdy(P);
      return max(.0000004,sqrt(max(dot(dx,dx),dot(dy,dy))));
    }
    float cArea(vec3 P) {
      return max(1.e-13,length(cross(dFdx(P),dFdy(P))));
    }
    float cBW(float span) {
      return 1.-smoothstep(.22,1.02,span);
    }
    float cField(vec2 p) {
      return (2.*noise2(p)-1.)*cBW(cAA(p));
    }
    float cField3(vec3 p) {
      return (2.*noise3(p)-1.)*cBW(cMetres(p));
    }
    float cFold(float a) {
      return 1.-abs(a);
    }
    // Screen differentials convert derivatives of a height (m) back to a
    // gradient along the actual surface. Limit extreme near-silhouette slopes.
    vec3 cBumpFromSlope(vec3 Ng,vec3 P,vec2 slope,float limit) {
      vec3 a=dFdx(P), b=dFdy(P);
      vec3 R=cross(b,Ng), S=cross(Ng,a);
      float det=dot(a,R);
      vec3 gradient=(R*slope.x+S*slope.y)*sign(det)/max(abs(det),1.e-13);
      float rate=limit/max(length(gradient),1.e-8);
      return normalize(Ng-gradient*min(rate,1.));
    }
    vec3 cBump(vec3 Ng,vec3 P,float h,float limit) {
      return cBumpFromSlope(Ng,P,vec2(dFdx(h),dFdy(h)),limit);
    }
    vec3 cTangent(vec3 n) {
      vec3 a=abs(n.y)>.76?vec3(.08,.12,1.):vec3(.12,1.,.07);
      return normalize(cross(n,a));
    }
    // Angular integral of a wet dielectric interface, including total internal
    // reflection. The cosine is measured in medium 1; eta=n1/n2.
    float cDielectric(float cosine,float eta) {
      float ci=clamp(abs(cosine),0.,1.);
      float sin2=eta*eta*(1.-ci*ci);
      if (sin2>1.) return 1.;
      float ct=positiveSqrt(1.-sin2);
      float s=(eta*ci-ct)/max(eta*ci+ct,.0001);
      float p=(ci-eta*ct)/max(ci+eta*ct,.0001);
      return .5*(s*s+p*p);
    }
    float cDistribution(float cosHalf,float alpha) {
      float a=alpha*alpha;
      float d=cosHalf*cosHalf*(a-1.)+1.;
      return a/(PI*d*d+.0000001);
    }
    float cMask(float cosine,float rough) {
      float k=sq(rough+1.)*.125;
      return cosine/(cosine*(1.-k)+k+.000001);
    }
    // Sub-pixel coverage of a round facet with an elliptical projected pixel.
    // Integrating against the covariance matrix conserves radiance when a
    // near-edge facet becomes a tiny fleck at grazing incidence.
    float cFacetFilter(vec2 delta,vec2 dx,vec2 dy,float radius) {
      float rr=radius*radius;
      float a=(dx.x*dx.x+dy.x*dy.x)*.096+rr;
      float b=(dx.x*dx.y+dy.x*dy.y)*.096;
      float c=(dx.y*dx.y+dy.y*dy.y)*.096+rr;
      float det=max(a*c-b*b,1.e-16);
      float z=(c*delta.x*delta.x+a*delta.y*delta.y-2.*b*delta.x*delta.y)/det;
      float w=exp2(-.72134752*max(z,0.));
      return min(1.,rr*inversesqrt(det))*w;
    }
    float cCelestial(vec3 R,vec3 V,float rough) {
      float x=sat(dot(R,uMoon));
      float power=2./max(.0001,sq(rough));
      return exp2(-1.44269*(1.-x)*power)*sat(1.4-.4*V.y);
    }
  `;
  if (__STAGE__) L.stages=stages;
  Object.assign(L,{material,optics});
})(Land);
