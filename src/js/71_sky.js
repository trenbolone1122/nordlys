// 1. Quasi-isotropic dome with a denser, oblique galactic band.
// 2. Finite stellar magnitudes and a bright-tail temperature distribution.
// 3. A sub-pixel integrated point spread, visible wings and diffraction core.
// 4. Altitude-dependent extinction and two-speed scintillation, no frame noise.
// 5. Gibbous disc, reflected earthlight and an ice-scattered lunar aureole.
// 6. The entire hemisphere is refreshed for reflections and ambient irradiance.
// 7. Two-dimensional Gaussian pixel integrals, including subpixel stars.
// 8. Resolving doubles: fainter gravitational companions at a fixed separation.
// 9. Altitude-selective removal of the weakest stars by the ground inversion.
// 10. Separate near and far wings for bright atmospheric seeing disks.
// 11. A phase-dependent obstruction in the line of sight to a star and
//      a reduction in contrast within the ice corona.
// 12. Wavelength-dependent differential scintillation in low air.
// 13. Unequal horizontal and vertical seeing after a long path near the valley.
// 14. Resolve a larger apparent seeing disc for a separate bright population.
// 15. Scatter low-angle starlight through the cold pool at valley bottom.
// 16. Angular veiling scatter from the moving luminous column, measured
//     against a broader annulus around the line of sight.
// 17. Transfer between the white core and extended, colder seeing wings.
// 18. Line integral through two sheared volumes of suspended village ice.
// 19. Along a grazing path, point sources lose contrast to a broader halo.
// 20. Large hot photospheres weakly backlight their own ejected gas.
(() => {
  const {v,uniforms:U}=N;
  function chromaticity(k) {
    const t=Math.log(k/5900);
    const r=1-.43*Math.max(0,t);
    const g=.954-.12*Math.max(0,t)+.23*Math.min(0,t);
    const b=.989+.68*Math.min(0,t);
    return [r,g,b];
  }
  const studyAttributes=__STAGE__?'in vec2 populations;\n':'';
  const studyPopulations=__STAGE__?/* glsl */`
      if(!skyPart(1) || (!skyPart(2)&&populations.x>.5) || (!skyPart(4)&&populations.y>.5)) {
        gl_Position=vec4(4.,4.,4.,1.);
        return;
      }
  `:'';
  const starVS=N.kernel+N.skyAngles+N.celestialControl+N.iceColumn+studyAttributes+/* glsl */`
    in vec3 position;
    in vec3 aDirection;
    in vec4 aMagnitude;
    in vec3 aSpectral;
    out vec2 vPsf;
    flat out vec4 vProfile;
    flat out vec3 vLight;
    flat out vec2 vSeeing;
    float iceContrast(vec3 direction,float energy) {
      float r=length(direction-uMoonCentre)/uLunarRadius;
      float occult=skyPart(11)?smoothstep(1.,1.025,r):1.;
      float blur=1./(1.+.26*r*r);
      float wide=exp(-.012*r*r);
      float white=1.-smoothstep(.49,8.47,energy);
      // Loss of contrast through thin clouds close to the source; a bright
      // star can still break through the outer reaches of this aureole.
      float extinction=(.73*blur+.34*wide)*(.36+.64*white);
      return occult*(skyPart(22)?sat(1.-extinction):1.);
    }
    vec3 stellarColour(float phase,float rapid,float time,float path) {
      float a=.13*phase+time*rapid*.731;
      float b=cos(2.31*phase-time*rapid*.538);
      float r=sin(1.271*a+b);
      float g=sin(1.315*a+.4*b+.11*phase);
      float v=sin(1.711*a+.14*b+.17*phase);
      vec3 colour=vec3(r,g,v)*.79;
      float strength=smoothstep(.95,9.,path);
      return vec3(1.)+colour*(.021+.058*strength);
    }
    vec2 stellarProfile(float magnitude,float radius,float phase,float temperature) {
      // A seeing disc broadened by additional scattering keeps most of its
      // integral. The bright tail also includes intrinsically large sources;
      // different brightness does not simply change a pixel's alpha.
      float giant=smoothstep(1.411,8.11,magnitude);
      float low=smoothstep(.233,1.146,magnitude);
      float diffusion=.5+.5*cos(phase*2.187+temperature);
      float radiusChange=low*(.034+.112*diffusion)+giant*(.12+.269*diffusion);
      float soft=radius+radiusChange;
      float normalisation=radius*radius/(soft*soft);
      float flux=mix(normalisation,1.,.466+.111*giant);
      return vec2(soft,flux);
    }
    vec3 stellarExtinction(vec3 dir,float path,float power,float phase) {
      // Ray integral through a shallow layer at the valley bottom with a
      // second, thinner-ice extension. Near-horizontal chords have a finite
      // length because the moist pool ends at the sides of the valley.
      float altitude=max(0.,cameraPosition.y-1.55);
      float ice=exp(-max(.0,altitude-1.86)*.741);
      float high=exp(-.289*altitude);
      float rise=smoothstep(.7,4.8,altitude);
      float oblique=1.-exp(-.314*path);
      float warm=1.-smoothstep(.77,6.2,power);
      float strength=.319*ice+.129*high;
      float airMass=.451+.876*oblique;
      float condensation=.741+.259*warm;
      // The patch of night sky occulted by the optically thin cloud is
      // larger than a pair. Its structure is fixed in space, not on screen.
      float crystals=noise3(dir*11.3+vec3(.23,.1,13.7));
      float chroma=.108*crystals-.047;
      float spread=.013*cos(.41*phase);
      vec3 tau=vec3(.93+spread,.97,1.087+chroma);
      tau*=strength*airMass*condensation*(.913+.206*crystals);
      return exp(-tau)*(1.+rise*.187);
    }
    float stellarVeil(vec3 dir,float power,float phase) {
      // Additional forward scatter in a luminous patch. The contrast lost
      // in the lower atmosphere is a function of the actual sky seen at
      // this azimuth, including scattering around the gibbous moon.
      vec2 uv=nlEnvUV(dir);
      vec3 sky=textureLod(uSkyMap,uv,3.09).rgb;
      vec3 surround=textureLod(uSkyMap,uv,5.31).rgb;
      float beam=nlLum(sky);
      float halo=nlLum(surround);
      float glare=smoothstep(.084,.37,.59*beam+.41*halo);
      float emission=max(0.,sky.g-.47*sky.r-.53*sky.b);
      float ion=smoothstep(.023,.161,emission);
      float core=smoothstep(.546,2.21,power);
      float absorption=(.089+.182*ion+.127*glare)*glare;
      float scattering=(.421+.579*core)*(.863+.137*sin(phase));
      return 1.-scattering*absorption;
    }
    vec3 stellarTransfer(inout float blur,inout float wing,float phase,
                         float power,float path,vec3 light) {
      // Integrate a distribution of optical paths through a thin cold
      // layer. The most luminous stars show larger wings, but only the
      // central contribution should saturate. A finite path narrows the
      // warm giants near the horizon and leaves their companions sharp.
      float cool=smoothstep(.031,.326,light.r-light.b);
      float hot=smoothstep(.033,.376,light.b-light.r);
      float haze=smoothstep(1.73,8.1,path);
      float spiral=.5+.5*cos(phase*3.6847);
      float intermediate=smoothstep(.312,.829,power)*(1.-smoothstep(1.46,2.56,power));
      float tip=smoothstep(1.643,7.61,power);
      float shoulder=smoothstep(.871,2.66,power);
      float damping=.25*shoulder+.243*tip;
      float excess=.139*intermediate+.061*hot;
      float shrink=.169*cool*(.47+.53*haze);
      float white=.113*intermediate+.327*cool+.11*tip;
      float change=.11*(spiral-.5)*intermediate+.071*tip;
      float magnitude=1.+change-shrink;
      blur*=magnitude;
      wing*=1.+.371*spiral*tip-.183*haze;
      vec3 tint=mix(light,vec3(nlLum(light)),white);
      float area=1./(magnitude*magnitude);
      return tint*(1.+excess-damping)*mix(1.,area,.621);
    }
    vec3 iceSeeing(vec3 D,inout float blur,float power) {
      vec2 medium=iceColumn(D);
      float diffusion=.156*medium.x+.245*medium.y;
      float large=smoothstep(1.46,4.19,power);
      float width=1.+diffusion*(1.-.31*large);
      blur*=width;
      vec3 coarse=vec3(.913,.963,1.043)*medium.x;
      vec3 fine=vec3(.839,.972,1.174)*medium.y;
      vec3 outside=exp(-(coarse+fine)*.899);
      // Integrate the part that remains inside the central core. What
      // diffracts further than the seeing disc joins the sky background.
      float inside=(.126+.089*large)/(1.+diffusion);
      vec3 radiance=mix(outside,vec3(1.),inside);
      return radiance/(width*width);
    }
    float grazingDisc(float height,float power,float phase,inout float width) {
      // Finite radiance smear is most important near the upper limit
      // of the mountain air layer. Keep the giants' bright cores.
      float chord=1./sqrt(height*height+.0096);
      float luminous=smoothstep(.89,2.34,power);
      float colour=.925+.075*cos(.771*phase);
      float path=chord*colour;
      float spread=smoothstep(3.74,8.16,path);
      float scattering=.166*spread*(1.-.819*luminous);
      width*=1.+scattering;
      float attenuation=exp(-.031*max(0.,path-3.68));
      return attenuation/sq(1.+scattering);
    }
    float giantEnvelope(float power,float seed,inout float wing) {
      float temperature=sin(1.683*seed+1.943);
      float luminous=smoothstep(1.16,3.31,power);
      float mantle=.5+.5*temperature;
      float radius=.84+.694*mantle;
      wing+=.214*luminous*radius;
      float shell=.931*luminous*(.641+.561*mantle);
      return 1.+shell;
    }
    void main() {
  `+studyPopulations+/* glsl */`
      vec3 dir=mat3(viewMatrix)*aDirection;
      vec4 clip=projectionMatrix*vec4(dir,1.);
      if(clip.w<.002) {
        gl_Position=vec4(4.,4.,4.,1.);
        return;
      }
      float power=skyPart(3)?aMagnitude.x:.284;
      float phase=aMagnitude.y;
      float height=max(.015,aDirection.y);
      float path=1./(height+.026);
      float scintillation=.028+.124*exp(-height*4.26);
      float speed=aMagnitude.z;
      float flutter=sin(uTime*speed+phase);
      flutter+=.46*sin(1.812*uTime*speed-phase*.71);
      float twinkle=skyPart(7)?1.+flutter*scintillation:1.;
      vec3 extinction=skyPart(6)?exp(-vec3(.0078,.0123,.02)*path):vec3(1.);
      if(skyPart(24))
        extinction*=stellarExtinction(aDirection,path,power,phase);
      float focal=sqrt(projectionMatrix[1][1]*.445);
      float blur=skyPart(3)?aMagnitude.w:.363;
      float energy=1.;
      if(skyPart(23)) {
        vec2 profile=stellarProfile(power,blur,phase,aSpectral.b);
        blur=profile.x;
        energy=profile.y;
      }
      float major=smoothstep(.73,7.,power);
      vec3 daylight=skyPart(5)?aSpectral:vec3(1.);
      if(skyPart(28)) energy*=stellarVeil(aDirection,power,phase);
      if(skyPart(29)) daylight=stellarTransfer(blur,major,phase,power,path,daylight);
      if(skyPart(30)) extinction*=iceSeeing(aDirection,blur,power);
      if(skyPart(32)) energy*=grazingDisc(height,power,phase,blur);
      if(skyPart(33)) energy*=giantEnvelope(power,phase,major);
      float stdPx=blur*(uRes.y/720.)*mix(1.,focal,.41);
      float sigma=sqrt(stdPx*stdPx+.083333);
      float radius=sigma*(3.49+major*4.11);
      vec2 pixel=position.xy*radius;
      vec2 pos=clip.xy+2.*pixel/uRes*clip.w;
      vPsf=pixel;
      vProfile=vec4(power,major,phase,stdPx);
      float thinAir=1.-.36*smoothstep(12.,28.,uTime)-.215*smoothstep(27.,45.,uTime);
      float haze=1.-.56*(1.-smoothstep(.054,.192,height))*(1.-.49*major);
      float through=skyPart(8)?thinAir*haze:1.;
      if(skyPart(7)) daylight*=stellarColour(phase,speed,uTime,path);
      float glare=iceContrast(aDirection,power);
      vLight=daylight*power*extinction*twinkle*through*glare*energy;
      float tall=.113*smoothstep(2.41,11.,path);
      float inclination=cos(.74*phase+uTime*.348);
      vSeeing=vec2(1.-.153*tall,1.+tall*(.91+.173*inclination));
      if(!skyPart(10)) vSeeing=vec2(1.);
      gl_Position=vec4(pos,clip.w,clip.w);
    }
  `;
  const starFS=/* glsl */`
    precision highp float;
    precision highp int;
  `+N.celestialControl+/* glsl */`
    in vec2 vPsf;
    flat in vec4 vProfile;
    flat in vec3 vLight;
    flat in vec2 vSeeing;
    layout(location=0) out vec4 radiance;
    vec2 erfPair(vec2 x) {
      vec2 z=abs(x);
      vec2 t=1./(1.+.3275911*z);
      vec2 P=1.061405429*t-1.453152027;
      P=P*t+1.421413741;
      P=P*t-.284496736;
      P=P*t+.254829592;
      return sign(x)*(1.-t*P*exp(-z*z));
    }
    float integratedGaussian(vec2 p,vec2 sigma) {
      vec2 u=.70710678/max(vec2(.0001),sigma);
      vec2 a=erfPair((p+.5)*u);
      vec2 b=erfPair((p-.5)*u);
      vec2 energy=(a-b)*max(vec2(.0001),sigma)*1.253314137;
      return max(.0,energy.x*energy.y);
    }
    void main() {
      vec2 sigma=vProfile.w*vSeeing;
      vec2 psf=vPsf/max(vec2(.001),sigma);
      float r2=dot(psf,psf);
      float core=skyPart(9)?integratedGaussian(vPsf,sigma):exp(-.5*r2);
      float skirt=.049*vProfile.y*exp(-.091*r2);
      float angle=vProfile.z;
      vec2 q=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*psf;
      float diffraction=.012*vProfile.y*exp(-.38*min(q.x*q.x,q.y*q.y)-.078*r2);
      float seeing=.026*max(0.,vProfile.y-.37)*exp(-.065*r2);
      seeing+=.006*max(0.,vProfile.x-6.)*exp(-.041*r2);
      float energy=core+(skyPart(10)?skirt+diffraction+seeing:0.);
      float area=vSeeing.x*vSeeing.y;
      radiance=vec4(vLight*energy/area,0.);
    }
  `;
  class Firmament {
    constructor() {
      this.scene=new THREE.Scene();
      const seed=N.rng(30277419);
      const count=212640;
      const base=new THREE.InstancedBufferGeometry();
      base.setAttribute('position',new THREE.Float32BufferAttribute(
        [-1,-1,0, 1,-1,0, 1,1,0, -1,1,0],3));
      base.setIndex([0,1,2,0,2,3]);
      const directions=new Float32Array(3*count);
      const magnitudes=new Float32Array(4*count);
      const temperatures=new Float32Array(3*count);
      const populations=__STAGE__?new Float32Array(2*count):null;
      // Uniform solid angle plus a faint tilted band. Finite physical angular
      // positions, not a post-exposure random mask; the stars hold still in space.
      let i=0;
      while(i<count) {
        const az=(seed()-.5)*2*Math.PI;
        let y=seed();
        if (i>count*.888) {
          const plane=.345+.36*Math.sin(az-.46);
          y=plane+.15*(seed()+seed()+seed()-1.5);
          if (y<0 || y>=1) continue;
        }
        const c=Math.sqrt(Math.max(0,1-y*y));
        directions.set([c*Math.sin(az),y,-c*Math.cos(az)],3*i);
        const draw=seed(), top=seed();
        let energy=.031+.59*Math.pow(draw,1.97)+.674*Math.pow(draw,13.);
        // The steep end of the luminosity function is a separate tail, not
        // an arbitrarily scaled point sprite. Leave the colour, companions
        // and integrated ordinary-star population at the same positions.
        if(top>.982) {
          const mass=(top-.982)/.018;
          const branch=.384+.481*mass*mass;
          const evolved=7.43*Math.pow(mass,21.8);
          energy+=branch+evolved;
        }
        const width=.225+.147*seed()+.168*Math.sqrt(Math.min(1,energy*.63));
        const colour=chromaticity(3230+8160*seed()**.79);
        if(__STAGE__) populations[i*2]=i>count*.888?1:0;
        temperatures.set(colour,3*i);
        magnitudes.set([energy*1.26,seed()*6.283,2.5+5.86*seed(),width],4*i);
        i++;
        if(top>.994&&i<count) {
          if(__STAGE__) {
            populations[i*2]=populations[(i-1)*2];
            populations[i*2+1]=1;
          }
          const angle=az+(seed()>.5?1:-1)*(.0016+.0048*seed());
          const Y=N.sat(y+.0066*(seed()-.5));
          const r=Math.sqrt(1-Y*Y);
          directions.set([r*Math.sin(angle),Y,-r*Math.cos(angle)],3*i);
          temperatures.set(chromaticity(3080+seed()*3100),3*i);
          magnitudes.set([.074+energy*(.06+.17*seed()),seed()*6.283,2.9+6.*seed(),.39],4*i);
          i++;
        }
      }
      base.instanceCount=count;
      base.setAttribute('aDirection',new THREE.InstancedBufferAttribute(directions,3));
      base.setAttribute('aMagnitude',new THREE.InstancedBufferAttribute(magnitudes,4));
      base.setAttribute('aSpectral',new THREE.InstancedBufferAttribute(temperatures,3));
      if(__STAGE__) base.setAttribute('populations',new THREE.InstancedBufferAttribute(populations,2));
      const material=N.raw('stellar_catalogue',starVS,starFS,U,{
        transparent:true,depthWrite:false,depthTest:true,depthFunc:THREE.LessEqualDepth,
        blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.OneFactor,
        blendDst:THREE.OneFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor
      });
      const dome=new THREE.Mesh(base,material);
      dome.frustumCulled=false;
      this.scene.add(dome);
    }
  }
  const domeVS=/* glsl */`
    precision highp float;
    in vec3 position;
    uniform mat4 uSkyMatrix;
    out vec3 vSkyDir;
    void main() {
      vSkyDir=(uSkyMatrix*vec4(position.xy,1.,1.)).xyz;
      gl_Position=vec4(position.xy,1.,1.);
    }
  `;
  const domeFS=N.kernel+N.environment+/* glsl */`
    in vec3 vSkyDir;
    layout(location=0) out vec4 distantLight;
    void main() {
      vec3 dir=normalize(vSkyDir);
      // The supporting triangle has an identity projection. The actual
      // angular aperture is the Jacobian of the inverse film projection,
      // including obliquity, the anamorphic edge and the moving entrance
      // pupil. Evaluate it outside the branch around the illuminated limb.
      vec3 dx=dFdx(dir),dy=dFdy(dir);
      float area=length(cross(dx,dy));
      float pitch=sqrt(max(1.e-14,area));
      vec3 colour=sky(dir,0.)+lunarRadiance(dir,pitch);
      distantLight=vec4(colour,6200.);
    }
  `;
  class Sky {
    constructor(plate,w,h) {
      this.plate=plate;
      this.curtains=new N.Emission(plate);
      this.dome=new Firmament();
      this.rotation=new THREE.Matrix4();
      let shader=domeFS;
      if(__STAGE__&&N.q.has('clay')) shader=shader.replace('sky(dir,0.)','vec3(.045,.058,.072)');
      this.back=N.raw('atmospheric_shell',domeVS,shader,
        {...U,uSkyMatrix:{value:this.rotation}},{depthTest:true,depthWrite:false,depthFunc:THREE.LessEqualDepth});
    }
    prepare(t,camera) {
      // Inversion layer in the lower valley scatters the key. The stars become
      // less blue viewed through the same air. No emission sampled from a file.
      const moist=N.smooth(14,30,t);
      U.uLunarRadius.value=.0157+moist*.0014+N.smooth(39,55,t)*.00245;
      U.uSkyFill.value.set(.041+.038*moist,.073+.026*moist,.132+.001*moist);
      U.uMoonColor.value.set(.631+.028*moist,.704-.024*moist,.79-.093*moist);
      U.uAtmosGain.value=1.+moist*.125;
      U.uColumnFoot.value.copy(camera.position);
      this.curtains.march();
    }
    expose(camera,rt) {
      this.rotation.extractRotation(camera.matrixWorld).multiply(camera.projectionMatrixInverse);
      this.plate.draw(this.back,rt);
      if(__STAGE__&&N.q.has('clay')) return;
      this.plate.renderer.render(this.dome.scene,camera);
    }
  }
  N.Sky=Sky;
})();
