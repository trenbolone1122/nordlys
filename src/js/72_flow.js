// AIR  /  integral over a closed, axis-aligned support, in metres.
//  1. Laminar source density and a physical cutoff at opaque and refractive depth.
//  2. Large overturning cells, 3. fine lacy edge and dissipation-scale striae.
//  4. The source-specific thermal rise, shear and detachment are in 73–75.
//  5. Moon path transmittance through the plume, independent of the eye path.
//  6. Anisotropic forward and side scattering, including a weak back lobe.
//  7. Light from real lanterns and panes and their bounce off the snow below.
//  8. Dilution, 9. curl advection, 10. local supersaturation at mixing fronts.
// 11. Occlusion of the key by houses, twigs, etc. at the scattering positions.
// 12. Green spectral return from the moving sky. 13. Attenuation toward the eye.
// 14. Heat gradient distortion of the refractive background in rising vapour.
// 15. The exact fluted headlamp solid angle and visibility used for the snow.
// 16. Two unstable shear modes shed a train of annular exhaust vortices.
// 17. Warming of the plume from the ribbed rear lamp and the snow beneath.
// 18. Hood heat above each grille: slender cold entrainment fingers separate
//     into an intermittent, buoyant updraft.
// 19–24. Wind, bounce, polarisation, spindrift, fan and cover in 75_engine.
// 25–26. Windbreaks at the flue and mixed-phase showers in 73_vapor.
// 27. Diffuse backscatter by the water droplets surrounding a core of soot.
// 28–29. A supersaturated mixing layer over the engine and settling
//        aerosol in the return flow above the trench, in 75_engine.
// 30. Wet soot and multiply scattered light compete for optical depth.
// 31–33. Trailing ice in wood smoke, contracted exhalation jets and a
//        finite time band for frost formation in 73_vapor.
// 34. Blue-white diffuse escape from newly formed breath crystals.
// 35–38. Roof wake, stove cycle, entrainment and frost precipitation (73).
// 39. Polarisation-dependent escape from the cold stream over a flue.
// No screen-facing triangles or pre-rendered smoke. A box submits *exit*
// positions only. The ray may begin inside, intersect only the near end, or
// stop at a roof, a twig, the windscreen or the far bank of the river.
(() => {
  const {v,uniforms:U}=N;
  const kinds={};
  const A=N.Air={kinds};
  const key=__STAGE__?{value:new THREE.Vector2(0,100)}:null;
  if(__STAGE__) N.airStudy=key;
  const methods=__STAGE__?/* glsl */`
    uniform vec2 uAirStudy;
    bool airLayer(int i) {
      return float(i)<=uAirStudy.y && abs(float(i)-uAirStudy.x)>.25;
    }
  `:'#define airLayer(i) true\n';
  let field;
  function turbulence() {
    // This is a vector-valued seeded lattice, not a map of a plume. Each
    // octave uses a different set of axes and its own dissipation length.
    const random=N.rng(7819375), side=96;
    const noise=new Uint8Array(4*side*side*side);
    for(let i=0;i<noise.length;i++) noise[i]=Math.floor(random()*256);
    const t=new THREE.Data3DTexture(noise,side,side,side);
    t.format=THREE.RGBAFormat;
    t.type=THREE.UnsignedByteType;
    t.wrapS=t.wrapT=t.wrapR=THREE.RepeatWrapping;
    t.minFilter=t.magFilter=THREE.LinearFilter;
    t.generateMipmaps=false;
    t.unpackAlignment=1;
    t.needsUpdate=true;
    return t;
  }
  const vertex=N.kernel+/* glsl */`
    in vec3 position;
    uniform mat4 modelMatrix;
    out vec3 cellExit;
    flat out vec3 cellCenter;
    flat out vec3 cellRadius;
    void main() {
      cellCenter=modelMatrix[3].xyz;
      cellRadius=vec3(modelMatrix[0].x,modelMatrix[1].y,modelMatrix[2].z);
      vec4 p=modelMatrix*vec4(position,1.);
      cellExit=p.xyz;
      gl_Position=projectionMatrix*viewMatrix*p;
    }
  `;
  const properties=methods+/* glsl */`
    precision highp sampler3D;
    uniform sampler3D uAirVolume;
    uniform vec4 uAir;         // source seed, length m, density, Lagrangian age s
    uniform vec3 uAirSource;   // world position of the origin of the stream
    uniform vec3 uAirFlow;     // velocity in m/s, or a unit vector for a lamp
    uniform ivec3 uAirLights;  // nearby energy sources; independent of camera
    uniform vec3 uAirTint;     // scattering albedo and wavelength dependence
    uniform vec3 uAirOptics;   // path to shadow samples, asymmetry and thermal gain
    uniform int uProjector;
    #ifdef AIR_STOVE
      uniform vec4 uFlueSite;   // open fetch, clearance, turn, dry-down
      uniform vec4 uStoveFire;  // draught, stoking period, bed, water
    #endif
  `;
  const transport=/* glsl */`
    in vec3 cellExit;
    flat in vec3 cellCenter;
    flat in vec3 cellRadius;
    layout(location=0) out vec4 scattering;
  `;
  const airMath=/* glsl */`
    const mat3 windTurn=mat3(.00,.80,.60,-.80,.36,-.48,-.60,-.48,.64);
    float airBell(float x) { return exp(-x*x); }
    float airBall(vec2 p) { return exp(-dot(p,p)); }
    float airCloud(vec3 p) { return exp(-dot(p,p)); }
    float airTaper(float a,float b,float u) {
      return airLayer(8)?1.-smoothstep(a,b,u):1.;
    }
    vec4 airTexture(vec3 p) {
      vec3 w=fract(p);
      vec3 q=floor(p)+w*w*(3.-2.*w)+.5;
      return textureLod(uAirVolume,q*(1./96.),0.)*2.-1.;
    }
    // Filter physical frequencies, not a projected silhouette. The light path
    // uses its own footprint so it need not resolve each of the smallest eddies.
    float airBand(float x) { return 1.-smoothstep(.216,1.526,x); }
    vec3 airRoll(vec3 p,float pitch) {
      if(!airLayer(2)) return vec3(0.);
      vec3 large=airTexture(p).xyz;
      if(!airLayer(9)) return large;
      vec3 r=windTurn*p*1.89+vec3(5.9,1.79,7.13);
      vec3 other=airTexture(r).zyx;
      vec3 curl=cross(large,other);
      return mix(large,large*.72+other*.47+curl*.518,airBand(1.89*pitch));
    }
    float airStructure(vec3 p,float pitch) {
      if(!airLayer(2)) return 1.;
      vec3 velocity=airTexture(windTurn*p*.67+7.8).xyz;
      if(airLayer(9)) p+=.582*velocity;
      vec4 a=airTexture(p);
      float large=.65*a.x+.35*a.z;
      float odd=.39*a.y-.21*a.w;
      float signal=(large+odd)*airBand(pitch);
      if(airLayer(3)) {
        vec3 m=windTurn*p*2.317+vec3(.2,-6.1,4.);
        vec4 mid=airTexture(m+.22*a.xzy);
        float rolled=.48*mid.z+.24*mid.y;
        signal+=rolled*airBand(pitch*2.31);
        vec3 f=windTurn*m*2.12+mid.xyz*.38+18.46;
        vec4 fine=airTexture(f);
        signal+=(.26*fine.y-.15*fine.x)*airBand(pitch*4.89);
        float sheet=airTexture(f.zxy*2.064+fine.zxx).w;
        signal+=.16*sheet*airBand(pitch*10.08);
      }
      float moisture=clamp(1.+1.37*signal,.024,2.26);
      if(airLayer(10)) {
        // At the mixing boundary condensation shoots up while subsaturated
        // patches evaporate far faster than their surroundings.
        moisture*=.19+1.11*smoothstep(.36,1.53,moisture+.14*velocity.x);
      }
      return moisture;
    }
  `;
  const illumination=/* glsl */`
    float airG(float c,float g) {
      float r=max(.015,1.+g*g-2.*g*c);
      return (1.-g*g)/(r*sqrt(r));
    }
    float airPhase(float c,float g) {
      if(!airLayer(6)) return 1.;
      float back=airG(c,-.195);
      float narrow=airG(c,g);
      float haze=.735*(1.+c*c);
      return .53*narrow+.22*back+.25*haze;
    }
    float airSun(vec3 P) {
      if(!airLayer(11)) return 1.;
      vec4 at=vec4(P+uMoon*.006,1.);
      vec3 q=(uProjectNear*at).xyz;
      float a=nlInner(q);
      if(a>.999) return texture(uDepthNear,q);
      vec3 m=(uProjectMiddle*at).xyz;
      float b=nlInner(m);
      vec3 f=(uProjectFar*at).xyz;
      float c=nlInner(f);
      float vis=c>.001?mix(1.,texture(uDepthFar,f),c):1.;
      if(b>.001) vis=mix(vis,texture(uDepthMiddle,m),b);
      if(a>.001) vis=mix(vis,texture(uDepthNear,q),a);
      return vis;
    }
    vec3 airSky(vec3 ray) {
      vec3 color=uSkyFill*vec3(.89,.95,1.03);
      if(airLayer(12)) {
        vec2 uv=.5+.28*ray.xz;
        vec3 radiance=textureLod(uSkyProbe,uv,0.).rgb;
        color+=radiance*vec3(.86,1.36,.91);
      }
      return color;
    }
    // The three emitters with the largest solid angle at the source, not the
    // nearest three grid cells. The upward-facing snow supplies diffuse bounce
    // even on the unlit side of a chimney.
    // Separate the three incident beams from the nearly Lambertian return.
    // This is the incident radiance at P. It has NO dependence on the eye
    // direction, so adjacent paths in the dense near-field vapours may share
    // its evaluation. Do not fold the phase functions into this sum.
    void airTransport(vec3 P,out vec3 beams,out vec3 indirectRGB) {
      beams=vec3(0.);
      indirectRGB=vec3(0.);
      if(!airLayer(7)) return;
      for(int j=0;j<3;j++) {
        int id=uAirLights[j];
        if(id<0) break;
        vec4 l=nlPracticalData(id,0);
        vec3 path=l.xyz-P;
        float d2=max(.0025,dot(path,path));
        float r2=l.w*l.w;
        if(d2>r2*2.82) continue;
        float d=sqrt(d2);
        vec3 L=path/d;
        vec4 power=nlPracticalData(id,1);
        vec4 axis=nlPracticalData(id,2);
        float solid=.08+.21*axis.w*axis.w;
        float facing=sat(dot(axis.xyz,-L));
        float window=step(power.w,.5);
        float source=mix(1.,.126+.874*facing,window);
        float pole=1.-step(.47,abs(power.w-1.));
        source=mix(source,1.-.69*sat(-L.y),pole);
        bool head=power.w>2.5 && power.w<3.5;
        if(head) source=nlReflector(-L,axis.xyz);
        bool red=power.w>3.5;
        if(red) {
          if(!airLayer(17)) continue;
          source=nlRedLens(-L,axis.xyz);
        }
        float visibility=nlLampVisibility(id,P,vec3(0.));
        float fall=sq(sat(1.-sq(d2/(r2*2.82))));
        float through=head||red?visibility:.11+.89*visibility;
        float direct=source*through;
        float upward=sat(-L.y+.21);
        float indirect=.25+.75*upward;
        if(head||red) {
          // Only the illuminated ground can return this directional light
          // around the stop. A broad, unshadowed lamp at the same point
          // would colour a puff of breath on the far side of the vehicle.
          indirect=nlReflectorSkip(id,-path,axis.xyz,vec3(0.))*(.098+d2);
          indirect*=head?.083:.439;
        }
        float lampGain=1.+.37*pole+1.95*window;
        // Ice nuclei back-scatter a second time off the red snow. This
        // component is broad but is still bounded by the lamp's range.
        if(red) {
          float snowBounce=exp(-1.73*max(0.,d-.12));
          lampGain*=.139+(.47+.24*sat(-L.y+.23))*snowBounce;
        }
        float watts=(lampGain*fall)/(d2+solid);
        beams[j]=watts*direct*.58;
        indirectRGB+=power.rgb*(watts*indirect*.48);
      }
    }
    uniform vec3 uBeamOrigin[3];
    uniform vec3 uBeamColour[3];
    vec3 airPhaseAtEye(vec3 P,vec3 ray,vec3 beams,vec3 bounce) {
      for(int j=0;j<3;j++) {
        if(uAirLights[j]<0)break;
        vec3 path=uBeamOrigin[j]-P;
        vec3 L=path*inversesqrt(max(.0025,dot(path,path)));
        float phase=airPhase(dot(L,ray),uAirOptics.y);
        bounce+=uBeamColour[j]*(min(8.,phase)*beams[j]);
      }
      return bounce;
    }
    vec3 airUnderlight(vec3 P,vec3 ray) {
      vec3 beams,bounce;
      airTransport(P,beams,bounce);
      return airPhaseAtEye(P,ray,beams,bounce);
    }
    // Extended source in the first metre from the front glass. Integrate
    // each of the two hot lenslets and the three reflecting strips between
    // them. Each has finite height as well as width. The cosine fan at the
    // snow is the far-field limit of this same lens.
    float airReflector(vec3 path,vec3 axis) {
      float along=dot(axis,path);
      if(along<-.006) return 0.;
      vec3 right=normalize(cross(axis,vec3(0.,1.,0.)));
      vec3 up=cross(right,axis);
      float span=length(path);
      if(span>1.562) return nlReflector(path/span,axis);
      float u=dot(path,right);
      float w=dot(path,up);
      float f=max(.0001,along);
      float depth=.069+f;
      float foot=1.-smoothstep(.195,1.562,span);
      float integral=0.;
      for(int s=-2;s<=2;s++) {
        float lens=float(s);
        float x=u-lens*.0521;
        float lensH=.018-.004*abs(lens);
        float y=w-.021*abs(lens)*.5;
        float slide=clamp(y,-lensH,lensH);
        vec3 parallax=axis*depth+x*right+(y-slide)*up;
        float lobe=nlReflector(normalize(parallax),axis);
        float throwRatio=1.+.64*exp(-2.91*f);
        float energy=.147+.186*smoothstep(.71,1.86,abs(lens));
        integral+=lobe*energy*throwRatio;
      }
      float cone=nlReflector(normalize(path+axis*.000001),axis);
      return mix(cone,integral,foot);
    }
    #ifdef AIR_OPTIC
      vec2 airShaft;
    #endif
    #ifdef AIR_VENT
    // The bonnet in the lee of the hillside is shielded from the projector.
    // Light reaches the exhaust of the cooling fan via the bright snow,
    // most intensely where it meets the fan of the low beam. Integrate a
    // near and far return as well as the hot central landing patch. The
    // separation of the two foci grows as the ray travels away from the lamp.
    vec3 airBounceFromHead(int id,vec3 path,vec3 axis,vec3 view) {
      float range=nlPracticalData(id,8).y;
      if(range<=.01 || !airLayer(20))return vec3(.0);
      vec3 side=normalize(cross(axis,vec3(0.,1.,0.)));
      vec3 up=cross(side,axis);
      float sum=0.;
      for(int i=-1;i<=1;i++) {
        float k=float(i);
        float extent=range*(1.+.112*k);
        float width=extent*(.143+.019*k);
        float lift=(-.052+.071*k)*extent;
        vec3 onBank=axis*extent+up*lift+side*width*k;
        vec3 incoming=onBank-path;
        float d2=dot(incoming,incoming);
        vec3 towards=incoming*inversesqrt(max(.002,d2));
        float normal=sat(dot(axis,towards)*.66-dot(towards,up)*.64);
        // Snow face normal points back toward the engine; wide glancing
        // returns travel farther than the beam centre. A metre of humid ice
        // has a small but measurable effect on spectral balance.
        float area=(.076+.213*extent*extent)*(1.-.31*abs(k));
        float solidAngle=area*normal/(.318*area+d2);
        float q=dot(view,towards);
        float phase=airPhase(q,.428);
        float incident=(.287-.048*abs(k))/(.151+extent*extent);
        sum+=incident*solidAngle*(.72*phase+.28);
      }
      vec3 power=nlPracticalData(id,1).rgb;
      vec3 bank=vec3(.896,.921,.956);
      // Convert illuminance at the ground to reflected radiance. The
      // phase function below is normalised to unit spherical mean, so do
      // not integrate the cosine hemisphere of the snow a second time.
      return (sum/PI)*bank*power;
    }
    #endif
    vec3 airBeam(vec3 P,vec3 ray,vec2 optics) {
      if(uProjector<0 || !airLayer(15)) return vec3(0.);
      vec4 l=nlPracticalData(uProjector,0);
      vec3 path=P-l.xyz;
      float d2=dot(path,path);
      vec3 D=path*inversesqrt(.00001+d2);
      vec4 power=nlPracticalData(uProjector,1);
      vec3 direction=nlPracticalData(uProjector,2).xyz;
      #ifdef AIR_OPTIC
        float beam=optics.x;
        float mask=optics.y;
      #else
        float beam=airReflector(path,direction);
        #ifdef AIR_VENT
          // Cells on this path are always behind the glare shield.
          if(beam<=0.)return airBounceFromHead(uProjector,path,direction,ray);
        #endif
        if(beam<=0.)return vec3(0.);
        float mask=nlLampVisibility(uProjector,P,vec3(0.));
      #endif
      float phase=airPhase(-dot(D,ray),.591);
      float caustic=phase/(1.+.107*phase);
      float insert=exp(-3.85*sqrt(d2));
      float amplitude=beam*mask*(.092+.887*caustic+.243*insert);
      #ifdef AIR_OPTIC
        if(airLayer(21)) {
          // Polarised scatter from planar ice is weak broadside on and
          // recovers near the caustic. Finite extent of the irradiated
          // cross-section prevents the apparent hot shaft at the glass.
          float c=dot(D,ray);
          float parallel=c*c;
          float crossed=parallel*parallel;
          float contrast=.42+.39*parallel+.19*crossed;
          float axial=max(.0,dot(path,direction));
          float shoulder=smoothstep(.09,.427,axial);
          // Condensate on the actual cover scatters broadside most strongly
          // before the collimated beam becomes well defined. This is depth
          // along the optical axis, not distance from one of the lenslets.
          float transmitted=.38+.62*shoulder+.448*exp(-14.73*axial);
          float window=pow(max(.0,dot(D,direction)),9.62);
          float peripheral=.81+.19*window;
          amplitude*=contrast*transmitted*peripheral;
        }
      #endif
      return power.rgb*amplitude/(.136+.821*d2);
    }
  `;
  const integral=/* glsl */`
    // March a different ray toward the extended moon. Changes in the density
    // *behind* the visible rim therefore cast shadows through the front half.
    float airMoonDepth(vec3 q,float here,float pitch) {
      if(!airLayer(5)) return 1.;
      float extent=uAirOptics.x;
      float spread=max(pitch,extent*.042);
      vec3 delta=uMoon*extent;
      float n1=airDensity(q+delta*.193,spread);
      float n2=airDensity(q+delta*.544,spread*1.73);
      float n3=airDensity(q+delta*1.31,spread*2.31);
      float optical=(.086*here+.264*n1+.49*n2+.72*n3)*extent;
      return exp(-max(0.,optical)*uAir.z);
    }
    vec3 airMultiple(float intrinsic,float attenuation,vec3 light) {
      float scatter=1.-attenuation;
      vec3 once=uAirTint*light;
      vec3 twice=once*uAirTint;
      float fill=.24*scatter*sat(intrinsic*1.48);
      return once+twice*fill;
    }
    void main() {
      if(!airLayer(1)) discard;
      vec2 uv=gl_FragCoord.xy/uRes;
      vec4 behind=texelFetch(uRefract,ivec2(gl_FragCoord.xy),0);
      vec3 ray=normalize(cellExit-cameraPosition);
      float forward=-(mat3(viewMatrix)*ray).z;
      vec3 inv=1./mix(vec3(1.e-8),ray,greaterThan(abs(ray),vec3(1.e-8)));
      vec3 a=(cellCenter-cameraPosition)*inv;
      vec3 b=cellRadius*abs(inv);
      vec3 lo=a-b;
      vec3 hi=a+b;
      float near=max(.094/forward,max(lo.x,max(lo.y,lo.z)));
      float far=min(behind.a/forward,min(hi.x,min(hi.y,hi.z)));
      #ifdef AIR_OPTIC
        // The housing contains no suspended frost. Intersect the ray
        // against the six supporting planes of the expanding air column,
        // not just its enclosing AABB, to resolve the first centimetres
        // in front of the glass from any azimuth.
        vec3 side=normalize(cross(uAirFlow,vec3(0.,1.,0.)));
        vec3 rise=cross(side,uAirFlow);
        for(int j=0;j<6;j++) {
          vec3 normal=j<=1?uAirFlow:j<=3?side:rise;
          normal=(j%2==0)?normal:-normal;
          normal-=uAirFlow*(j<=1?0.:j<=3?.703:.362);
          // The curved lens retreats behind the nodal plane at the cheek.
          // Overbound it here; the surface itself clips the optical path.
          float limit=j==0?uAir.y*1.053:j==1?.172:j<=3?.377:.187;
          float cap=limit-dot(normal,cameraPosition-uAirSource);
          float denom=dot(normal,ray);
          if(abs(denom)<.000001) {
            if(cap<0.)discard;
          } else if(denom>0.) far=min(far,cap/denom);
          else near=max(near,cap/denom);
        }
      #endif
      if(far<=near+.00001) discard;
      float gap=(far-near)/float(AIR_STEPS);
      float offset=.5+.457*uMoonTap.x;
      float pixelFoot=2./(uRes.y*projectionMatrix[1][1]);
      float transmittance=1.;
      float phase=airPhase(dot(ray,uMoon),uAirOptics.y);
      vec3 dome=airSky(ray);
      vec3 moon=uMoonColor*min(phase,8.2)*.411;
      vec3 energy=vec3(0.);
      vec3 warm=vec3(0.);
      float lastLit=-9.;
      float receive=1.;
      float self=1.;
      float mass=0.;
      vec2 bends=vec2(0.);
      for(int i=0;i<AIR_STEPS;i++) {
        float stepD=near+gap*(float(i)+offset);
        vec3 P=cameraPosition+ray*stepD;
        vec3 q=P-uAirSource;
        float pitch=max(stepD*pixelFoot,gap*.228);
        vec3 bound=abs((P-cellCenter)/cellRadius);
        float margin=max(bound.x,max(bound.y,bound.z));
        float support=1.-smoothstep(.76,1.,margin);
        float rho=airDensity(q,pitch)*support;
        if(rho<.000061) continue;
        // Preserve the lamp path before the lunar paths move to three
        // *different* points. The local transmission may not be reused there.
        #ifdef AIR_OPTIC
          vec2 optics=airShaft;
        #else
          vec2 optics=vec2(0.);
        #endif
        float optical=rho*uAir.z*gap;
        if(float(i)-lastLit>=3.) {
          lastLit=float(i);
          receive=airSun(P)*nlDriftShadow(P,vec3(0.));
          self=airMoonDepth(q,rho,pitch);
          #ifdef AIR_EXHAUST
            warm=plumeLamp(P,q,ray,pitch,rho);
          #elif defined(AIR_BEAMS)
            warm=airIncident(P,ray);
          #else
            warm=airUnderlight(P,ray);
          #endif
        }
        vec3 direct=moon*receive*self;
        vec3 indirect=dome*(.71+.29*self);
        vec3 light=direct+indirect+warm;
        #ifdef AIR_STOVE
          if(airLayer(27)) {
            // The beam that does not reach the eye unscattered is partly
            // redirected into it. Estimate the isotropic part of the
            // diffuse field from two orders of escape from a wet shell.
            // The shadow cast by the building is not filled in by this.
            float height=max(.0,q.y);
            float liquid=smoothstep(.041,.41,height)*(1.-smoothstep(1.31,2.84,height));
            float trapped=1.-self;
            float dense=smoothstep(.084,.83,rho);
            float once=(.132+.29*trapped)*(.46+.54*dense);
            float repeat=.36*trapped+.14*liquid;
            float spread=once*(1.+repeat*(1.+repeat));
            vec3 outer=receive*uMoonColor*vec3(.93,.953,.984);
            // The return from the roof is visible even to parcels on the
            // back side of the column. Snow and glazed board are mixed
            // over a larger solid angle near the throat.
            float roof=.182/(1.+.43*height*height);
            vec3 reflected=roof*(uMoonColor*receive+1.72*dome);
            vec3 incident=spread*outer+reflected;
            if(airLayer(30)) {
              // An optically thick throat is not a white emitter. In
              // the dense region the diffuse field has to leave by the
              // same absorbing paths as the direct illumination. This
              // interception is stronger at the bottom than in the
              // entrained cap where most of the soot has diluted away.
              float stoke=.5+.5*sin(3.061*uAir.x+.57*uTime-.416*height);
              float soot=.527+.39*stoke+.082*cos(uAir.x);
              float fire=soot/(1.+1.26*height*height);
              float thickness=(.239+.76*trapped)*(.48+.52*dense);
              float path=1.+thickness*(.371+.68*fire);
              float single=.837-.18*fire;
              float escape=single/(path+.291*liquid);
              float smoke=.173*fire*(.24+.76*thickness);
              vec3 water=vec3(.977,.984,.989);
              vec3 carbon=vec3(1.22,1.08,.969)*smoke;
              vec3 loss=exp(-carbon);
              vec3 angular=direct*loss+indirect*water;
              light=angular+warm*(.34+.66*loss);
              incident*=escape*loss;
            }
            light+=incident*(.181+.819*liquid);
          }
          if(airLayer(39)) {
            // Near the stack a strongly forward-droplet layer is riding
            // above warm, mostly dry gas. In the wake small aggregates of
            // frost tumble into the column, bright at larger phase angles
            // than the water drops. Extinction and angular escape are
            // coupled but not identical; at low density the relief of
            // the clouds comes from scattered light, never self emission.
            float moisture=uStoveFire.w;
            float lift=max(.0,q.y-uFlueSite.y*.086);
            float capacity=.618+.488*moisture;
            float wet=1.-exp(-lift*2.063*capacity);
            float freeze=smoothstep(.37,2.18,lift+moisture*.781);
            float dry=exp(-.132*uFlueSite.w*lift*lift);
            float coat=wet*freeze*dry*(.523+.477*moisture);
            float c=dot(ray,uMoon);
            float polar=(1.-c*c)/(1.+c*c);
            float alignment=sq(dot(normalize(vec3(uAirFlow.z,.831,-uAirFlow.x)),ray));
            float geometric=.645+.355*(1.-alignment*polar);
            float openness=mix(1.,self,.523);
            float edge=.271+.729*openness;
            float starboard=sat(.5+.5*dot(normalize(uAirFlow),uMoon));
            float spring=1.-exp(-q.y*q.y*2.7);
            float intensity=.137+.246*starboard+.117*polar;
            vec3 crust=vec3(.876,.946,1.)*(.217+.783*geometric);
            vec3 escape=crust*edge*receive*uMoonColor*intensity;
            vec3 valley=dome*vec3(.28,.34,.46);
            vec3 fromRooms=warm*vec3(.513,.423,.382)*(1.-spring);
            float mantle=.183+.317*moisture;
            light=light*(1.-mantle*coat)+coat*(escape+valley+fromRooms);
          }
        #endif
        #ifdef AIR_HEADLIGHT
          light+=airBeam(P,ray,optics);
        #endif
        #ifdef AIR_LUNGS
          if(airLayer(34)) {
            // Tiny, freshly nucleated ice crystals within the older water
            // drops randomise the direction of the second scattering.
            // The surrounding snow is an extended, very pale blue source.
            float mixAge=smoothstep(.137,.56,uAir.w)*(1.-smoothstep(.68,1.23,uAir.w));
            float cold=smoothstep(.041,.473,rho)*mixAge;
            vec3 floorLight=(.42+.23*receive)*dome*vec3(.91,.98,1.13);
            vec3 forwardLobe=uMoonColor*(.228+.14*(1.-self))*receive;
            light+=cold*(floorLight+forwardLobe+.31*warm);
          }
        #endif
        #ifdef AIR_VENT
          if(airLayer(28)) {
            // New droplets see an appreciable solid angle of the blue
            // sky and red cowling, including at a back-lit louvre. Their
            // broad scattering component is not the high forward peak.
            float bright=smoothstep(.019,.236,rho);
            float shallow=1.-smoothstep(.087,.221,q.y);
            vec3 casing=vec3(.157,.063,.041)*(1.-.71*receive);
            vec3 ice=.37*uMoonColor*receive+.81*dome+casing;
            light+=bright*shallow*ice;
          }
        #endif
        float extinct=exp(-optical);
        float weight=(1.-extinct)*transmittance;
        energy+=airMultiple(rho,self,light)*weight;
        mass+=stepD*weight;
        #ifdef AIR_THERMAL
          if(airLayer(14)) {
            // The spatial gradient in refractive index deflects the rays.
            // Vary xz phase through height so vertical lines ripple with heat.
            vec3 domain=(q-uAirFlow*uTime)*vec3(17.,27.,17.);
            vec3 grad=airTexture(domain).xyz;
            vec3 small=airTexture(domain.yzx*1.96+grad*.41).zxy;
            vec3 screen=mat3(viewMatrix)*(grad+.285*small);
            bends+=screen.xy*weight*uAirOptics.z;
          }
        #endif
        transmittance*=extinct;
        if(transmittance<.002) break;
      }
      float alpha=1.-transmittance;
      if(alpha<.000018) discard;
      if(airLayer(13)) {
        vec3 meanPoint=cameraPosition+ray*(mass/alpha);
        energy=atmos(energy/alpha,meanPoint)*alpha;
      }
      #ifdef AIR_THERMAL
        // The offset is in optical radians, not texels. Never borrow the
        // image of a foreground windshield, a rail or a mitten through heat.
        vec2 target=clamp(uv+bends*vec2(projectionMatrix[0][0],projectionMatrix[1][1]),
                          vec2(0.),vec2(1.));
        vec4 warped=textureLod(uRefract,target,0.);
        if(warped.a>near*forward)
          energy+=(warped.rgb-behind.rgb)*transmittance;
      #endif
      scattering=vec4(energy,alpha);
    }
  `;
  function closest(point,except) {
    return N.lights.filter(l=>l.id!==except).map(l=>{
      const d=point.distanceToSquared(l.p);
      const throughWall=l.kind==='window'?.79:1;
      let footprint=1;
      if(l.kind==='head'||l.kind==='tail') {
        const travel=point.clone().sub(l.p);
        const depth=travel.dot(l.dir);
        const near=1.-N.smooth(1.,2.71,Math.sqrt(d));
        const cosine=depth/Math.sqrt(.00001+d);
        if(l.kind==='head') {
          const side=v().crossVectors(l.dir,v(0,1,0)).normalize();
          const up=v().crossVectors(side,l.dir);
          const px=travel.dot(side),py=travel.dot(up);
          const radius=Math.hypot(px*1.93,py*3.74)/Math.max(.07,depth);
          const iris=1.-N.smooth(.87,1.426,radius);
          footprint=.69*iris*N.smooth(.58,.821,cosine)+.008*near;
        } else footprint=2.6*N.smooth(.07,.62,cosine)+.045*near;
      }
      const w=(l.power*throughWall*footprint)/(.18+d);
      return [l.id,d<2.8*l.range*l.range?w:0];
    }).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,3).map(x=>x[0]);
  }
  const geometry=new THREE.BoxGeometry(2,2,2);
  const radiometry=N.kernel+N.environment+N.visibility+N.practicalFunctions+
      properties+airMath+illumination;
  function recipe(kind,flux,steps,extra={}) {
    const head=radiometry+transport;
    const src=head+flux+integral;
    const flags={AIR_STEPS:steps,...extra};
    kinds[kind]={src,flags,head,flux};
  }
  function volume(scene,kind,o) {
    if(!field) field=turbulence();
    const {p,radius,offset=v(),seed,scale=1,gain=1,age=0,flow=v(),
           tint=[.96,.97,.99],self=.47,g=.48,heat=0,projector=-1}=o;
    const ids=o.lights||closest(p,projector);
    const lamps=[0,1,2].map(i=>N.lights[ids[i]]);
    const {src,flags}=kinds[kind];
    const args={...U,
      uAirVolume:{value:field},
      uAir:{value:new THREE.Vector4(seed,scale,gain,age)},
      uAirSource:{value:p.clone()},uAirFlow:{value:flow.clone()},
      uAirLights:{value:new Int32Array([ids[0]??-1,ids[1]??-1,ids[2]??-1])},
      uBeamOrigin:{value:lamps.map(l=>l?.p||v())},
      uBeamColour:{value:lamps.map(l=>l?v(l.color.r,l.color.g,l.color.b).multiplyScalar(l.power):v())},
      uAirTint:{value:v(...tint)},uAirOptics:{value:v(self,g,heat)},
      uProjector:{value:projector}
    };
    if(flags.AIR_STOVE) {
      args.uFlueSite={value:o.site};
      args.uStoveFire={value:o.fire};
    }
    if(flags.AIR_LUNGS)args.uSlip={value:o.slip};
    // The study rig can restrict omissions to one species of parcel.
    // Keep one mutable slot per parcel shared by all its material variants.
    if(__STAGE__) args.uAirStudy={value:key.value};
    const options={
      defines:flags,side:THREE.BackSide,depthWrite:false,depthTest:false,
      transparent:true,blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,
      blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor
    };
    const mat=N.raw(kind,vertex,src,args,options);
    const box=new THREE.Mesh(geometry,mat);
    box.name=kind+' '+seed.toFixed(3);
    box.position.copy(p).add(offset);
    box.scale.copy(radius);
    box.userData.cast=false;
    box.layers.set(3);
    scene.add(box);
    const desc={box,source:args.uAirSource.value,flow:args.uAirFlow.value,
      state:args.uAir.value,lamps:args.uAirLights.value};
    A.registerField?.(desc,kind,options);
    return desc;
  }
  Object.assign(A,{recipe,volume,closest,vertex,properties,airMath,integral,radiometry});
})();
