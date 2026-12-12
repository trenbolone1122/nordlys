// Frozen solid-angle transport. Resolve the open and covered surfaces in
// separate passes, then solve for successive orders of outgoing radiance.
// Only exchange under the fixed lunar key and geometric transfer of sky
// light are tabulated. The moving dome supplies the colours at exposure.
(() => {
  // The ceiling tests full overhead visibility, including branches. The
  // bounce survey instead projects *through* the brush down to the first
  // contiguous reflecting surface. A willow does not carry its entire
  // silhouette's worth of bright snow 1.5 metres above the footpath.
  const surveyFragment=/* glsl */`
    precision highp float;
    uniform float uDiffuseYield;
    layout(location=0) out vec4 nlSurvey;
    void main() {
        nlSurvey=vec4(gl_FragCoord.z*619.9-309.9,uDiffuseYield,0.,1.);
    }
  `;
  function diffuseYield(o,m) {
    // Hemispherical return of a whole transport cell at wavelengths around
    // the cold key. Fine structure is evaluated on the receiver separately.
    const node=o.name+' '+m.name;
    if(/rime|[Ss]edge|[Ww]illow|[Cc]atkins|[Nn]eedles?|[Ss]pruce|[Bb]irch/.test(node))return null;
    if(/^snow:/.test(o.name)&&/birch|Taiga|brush|Meadow|spruce/i.test(o.parent?.name||''))return null;
    if(/Aeolian_mantle/.test(m.name))return .903;
    if(/Deposited_powder|Folded_roof/.test(m.name))return .857;
    if(/gneiss|slate|moraine/.test(m.name))return .128;
    if(/iron|brass|rubber|glazing/.test(m.name))return .096;
    if(/Frazil|Frost|ice/.test(m.name))return .427;
    if(/cut_grain|lime|brick/.test(m.name))return .231;
    return .143;
  }
  function survey(renderer,world,ceiling) {
    const n=ceiling.size;
    const floor=new THREE.WebGLRenderTarget(n,n,{
      type:THREE.HalfFloatType,format:THREE.RGFormat,depthBuffer:true,stencilBuffer:false,
      minFilter:THREE.LinearMipMapLinearFilter,magFilter:THREE.NearestFilter,generateMipmaps:true
    });
    const records=[];
    const spots=new Map();
    for(const {object:o,shadow} of world.items) {
      if(!shadow||!o.visible)continue;
      records.push([o,o.material]);
      const coefficient=diffuseYield(o,shadow);
      if(coefficient===null) {
        o.visible=false;
        continue;
      }
      if(!spots.has(shadow)) {
        const uniforms={...shadow.uniforms,uDiffuseYield:{value:coefficient}};
        spots.set(shadow,N.raw('reflecting_ground',shadow.vertexShader,
          surveyFragment,uniforms,{defines:shadow.defines,side:shadow.side}));
      }
      o.material=spots.get(shadow);
    }
    try {
      renderer.setRenderTarget(floor);
      renderer.setClearColor(new THREE.Color(320.,0.,0.),0.);
      renderer.clear(true,true,false);
      renderer.setClearColor(0,0);
      renderer.render(world.scene,ceiling.camera);
      renderer.setRenderTarget(null);
    } finally {
      for(const [o,mat] of records){o.visible=true;o.material=mat;}
      for(const m of spots.values())m.dispose();
    }
    return floor;
  }
  const incident=N.kernel+/* glsl */`
    uniform sampler2D uUpperRange;
    uniform sampler2D uSoil;
    uniform mat4 uToGround;
    uniform mat4 uProjectFar;
    uniform highp sampler2DShadow uDepthFar;
    uniform sampler2D uRangeFar;
    uniform float uWorldSpan;
    float rangeAt(vec2 uv) {
        ivec2 size=textureSize(uSoil,0);
        return texelFetch(uSoil,clamp(ivec2(uv*vec2(size)),ivec2(0),size-1),0).r;
    }
    vec3 surfacePoint(vec2 uv) {
        float d=rangeAt(uv);
        vec3 q=vec3(uv,(d+309.9)/619.9);
        return (uToGround*vec4(q,1.)).xyz;
    }
    vec3 leastBent(vec3 a,vec3 b) {
        // For a step or overhang use the tangent on this side of the
        // discontinuity, not the slope to the top of the next building.
        float s=(abs(a.y)-abs(b.y))/max(.027,abs(a.y)+abs(b.y));
        return mix(a,b,smoothstep(-.667,.667,s));
    }
    float lunarRay(vec3 tc) {
        float clear=texture(uDepthFar,tc);
        vec4 field=textureLod(uRangeFar,tc.xy,0.);
        float receiver=tc.z*619.9-309.9;
        if(field.b<.0001||field.g+field.a<receiver||receiver<field.r)return clear;
        return clear+(1.-clear)*.74*exp(-field.b);
    }
    float lunarVisibility(vec3 P,vec3 axis) {
        vec3 q=(uProjectFar*vec4(P+axis*.116+uMoonCentre*.037,1.)).xyz;
        vec2 dist=abs(q.xy-.5);
        if(max(dist.x,dist.y)>.497)return 1.;
        vec2 stepSize=1./vec2(textureSize(uDepthFar,0));
        vec2 a=vec2(.63,.226)*stepSize;
        vec2 b=vec2(-a.y,a.x);
        float sun=lunarRay(q+vec3(a,0.));
        sun+=lunarRay(q-vec3(a,0.));
        sun+=lunarRay(q+vec3(b,0.));
        sun+=lunarRay(q-vec3(b,0.));
        return .25*sun;
    }
    void main() {
        vec2 texel=1./vec2(textureSize(uUpperRange,0));
        float scale=texel.x*uWorldSpan;
        vec3 p=surfacePoint(raster);
        vec3 east=surfacePoint(raster+vec2(texel.x,0.))-p;
        vec3 west=p-surfacePoint(raster-vec2(texel.x,0.));
        vec3 north=surfacePoint(raster+vec2(0.,texel.y))-p;
        vec3 south=p-surfacePoint(raster-vec2(0.,texel.y));
        vec3 ex=leastBent(east,west);
        vec3 ey=leastBent(north,south);
        vec3 g=normalize(cross(ex,ey)+vec3(0.,1.e-7,0.));
        float curvature=abs(east.y-west.y)+abs(north.y-south.y);
        float broken=smoothstep(.39,3.19,curvature/scale);
        float horizontal=smoothstep(.26,.777,g.y);
        // Upward snow holds most of the incident power. Narrow spindles,
        // dark slopes and fresh fissures have a much lower mean response.
        float granular=horizontal*(1.-.876*broken);
        float reflectivity=textureLod(uSoil,raster,1.).g;
        float low=min(.107,.76*reflectivity);
        float albedo=mix(low,reflectivity,granular);
        float obstructed=0.;
        // The sparse upper layer can still intercept outgoing radiation.
        // Estimate the covered solid angle over a small footprint instead
        // of making an entire brush-shadow cell disappear into the stem.
        for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++) {
            vec2 uv=raster+vec2(i,j)*texel;
            float top=textureLod(uUpperRange,uv,0.).r;
            float shoot=rangeAt(uv)-top;
            obstructed+=smoothstep(.018,.37,shoot);
        }
        albedo*=1.-.39*obstructed/9.;
        float cosine=sat(dot(uMoonCentre,g));
        float exposed=cosine*lunarVisibility(p,g)*albedo;
        dst=vec4(p.y,exposed,g.xz);
    }
  `;
  const exchange=N.kernel+/* glsl */`
    uniform sampler2D uIncident;
    uniform sampler2D uSoil;
    uniform sampler2D uLast;
    uniform int uOrder;
    uniform float uWorldSpan;
    vec3 surfaceNormal(vec2 slope) {
        return vec3(slope.x,sqrt(max(.0001,1.-dot(slope,slope))),slope.y);
    }
    float incidentAngle(float angle,float parallel,float upward) {
        // Integral of N.W cos(elevation) over elevation. The first
        // term includes the solid-angle Jacobian and the changing
        // incidence on a tilted patch, not just the fraction of sky.
        float d=2.*angle;
        return .5*parallel*(angle+.5*sin(d))-.25*upward*cos(d);
    }
    vec3 scan(vec2 bearing,vec3 n,float height,vec2 uv,float pitch) {
        float axial=dot(n.xz,bearing);
        float front=atan(-axial,max(.001,n.y));
        float through=incidentAngle(front,axial,n.y);
        float projected=0.;
        float returned=0.;
        float diffusion=0.;
        float norm=0.;
        float r=pitch*.81;
        for(int j=0;j<17;j++) {
            vec2 site=uv+(vec2(bearing.x,-bearing.y)/uWorldSpan)*r;
            if(max(abs(site.x-.5),abs(site.y-.5))>.498)break;
            // Filter the visible slope over a small aperture at large
            // distances. Only the peaks above the last horizon can add
            // to the solid angle. Back-facing points contribute no flux.
            float level=max(.0,log2(r/pitch)-3.72);
            vec4 neighbour=textureLod(uIncident,site,level);
            float dh=neighbour.x-height;
            float rise=atan(dh-.031,r);
            // Solve L_next = L_key + rho F L_last. Every projection starts
            // again at the original moon, not the previous accumulated sum.
            // Store sky admittance separately from fixed lunar irradiance;
            // the colour entering through a gap changes during the take.
            float field=neighbour.y;
            float sky=0.;
            if(uOrder>1&&(rise>front||r<1.47)) {
                vec4 previous=textureLod(uLast,site,level);
                float albedo=textureLod(uSoil,site,level+1.).g;
                float continuity=exp(-abs(previous.x-neighbour.x)/(.21+.013*r));
                float rho=albedo*continuity;
                float trapped=sat(1.-previous.y);
                float prior=previous.z+.061*previous.w*trapped;
                field+=rho*prior;
                sky=previous.y*rho;
            }
            if(r<1.47) {
                float shell=abs(dh+r*axial/max(.16,n.y));
                float depth=exp(-shell/.088);
                float kernel=r*exp(-r/.213);
                diffusion+=kernel*depth*field;
                norm+=kernel;
            }
            if(rise>front) {
                float upper=incidentAngle(rise,axial,n.y);
                float weight=max(0.,upper-through);
                vec3 d=normalize(vec3(r*bearing.x,dh,r*bearing.y));
                vec3 other=surfaceNormal(neighbour.zw);
                float face=sat((.14-dot(other,d))/.239);
                float escape=exp(-.0083*r);
                float form=weight*face*escape;
                returned+=field*form;
                projected+=weight-sky*form;
                through=upper;
                front=rise;
            }
            r*=1.487;
        }
        float local=diffusion/max(.0001,norm);
        return vec3(2.*projected,2.*returned,local);
    }
    void main() {
        float stepSize=1./float(textureSize(uIncident,0).x);
        float pitch=stepSize*uWorldSpan;
        vec4 column=textureLod(uIncident,raster,0.);
        if(column.x<-43.) {dst=vec4(-99.,1.,0.,0.);return;}
        vec3 normal=surfaceNormal(column.zw);
        vec3 sum=vec3(0.);
        const int spokes=24;
        float offset=.331*sin(dot(raster,vec2(127.92,37.1)));
        for(int k=0;k<spokes;k++) {
            float az=TAU*(float(k)+offset)/float(spokes);
            vec2 bearing=vec2(cos(az),sin(az));
            sum+=scan(bearing,normal,column.x,raster,pitch);
        }
        sum/=float(spokes);
        dst=vec4(column.x,sat(1.-sum.x),sum.y,sum.z);
    }
  `;
  N.measureExchange=(renderer,world,ceiling,profile)=>{
    const span=ceiling.radius*2;
    const floor=survey(renderer,world,ceiling);
    const graph=new N.Plate(renderer);
    const width=N.block?768:2048;
    const field=N.target(width,width,{
      minFilter:THREE.LinearMipMapLinearFilter,generateMipmaps:true
    });
    const light=N.target(width,width,{
      minFilter:THREE.LinearMipMapLinearFilter,generateMipmaps:true
    });
    const mirror=N.target(width,width,{
      minFilter:THREE.LinearMipMapLinearFilter,generateMipmaps:true
    });
    const u=N.uniforms;
    const unproject=u.uProjectSky.value.clone().invert();
    const terms={
      uUpperRange:profile,uSoil:{value:floor.texture},uToGround:{value:unproject},
      uProjectFar:u.uProjectFar,uRangeFar:u.uRangeFar,
      uDepthFar:u.uDepthFar,uMoonCentre:u.uMoonCentre,uWorldSpan:{value:span}
    };
    const receive=N.pass('terrain_incidence',incident,terms);
    const transport=N.pass('terrain_exchange',exchange,{
      uIncident:{value:field.texture},uWorldSpan:terms.uWorldSpan,
      uSoil:terms.uSoil,uLast:{value:field.texture},uOrder:{value:1}
    });
    graph.draw(receive,field);
    for(let order=1;order<=3;order++) {
      const next=order%2===1?light:mirror;
      transport.uniforms.uOrder.value=order;
      graph.draw(transport,next);
      transport.uniforms.uLast.value=next.texture;
    }
    renderer.setRenderTarget(null);
    graph.tri.geometry.dispose();
    receive.dispose();
    transport.dispose();
    field.dispose();
    mirror.dispose();
    floor.dispose();
    return light;
  };
})();
