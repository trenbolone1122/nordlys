// All terms are computed in linear radiance. Irradiance uniforms below already
// include 1/pi in the scale, so a white diffuse sample returns the incident value.
N.visibility = /* glsl */`
uniform highp sampler2DShadow uDepthNear;
uniform highp sampler2DShadow uDepthMiddle;
uniform highp sampler2DShadow uDepthFar;
uniform highp sampler2D uRangeNear;
uniform highp sampler2D uRangeMiddle;
uniform highp sampler2D uRangeFar;
uniform highp sampler2DShadow uOcclusion;
uniform highp sampler2DShadow uDriftDepth;
uniform mat4 uDriftProjection;
uniform mat4 uProjectNear;
uniform mat4 uProjectMiddle;
uniform mat4 uProjectFar;
uniform mat4 uProjectSky;
uniform vec4 uPenumbra;
uniform vec3 uTexelWorld;

// Estimate the spatial width of a lunar image by looking for elevated
// blockers. A post one centimetre from the crust ought to touch its shadow,
// while a six metre eave must leave a soft blue fringe, not a hard octagon.
float nlBlocker(highp sampler2D field,vec2 uv,float receiver) {
    float caster=textureLod(field,uv,0.).r;
    float diff=clamp(receiver-caster-.046,0.,16.);
    return diff*smoothstep(.018,.224,diff);
}
float nlReceiver(highp sampler2DShadow source,vec3 tc,vec2 texel,vec2 p,vec2 slope) {
    return texture(source,vec3(tc.xy+p*texel,tc.z+dot(slope,p)));
}
// Two distinct distances are required when a nearby rail is silhouetted
// against a distant eave. Returning just max(distance,mean(distance))
// gives a discontinuity when the central search ray crosses the eave.
// Carry conditional moments of the occupied and unoccupied solid angle
// instead. Distances in this section are in metres in the lunar frame.
vec3 nlInterception(float dist,float offset,float radius) {
    float aperture=.023+dist*radius;
    float cover=1.-smoothstep(.59*aperture,1.25*aperture,offset);
    // The surface itself should not be treated as a distant wall when
    // probing obliquely along a steep furrow. Reject only shallow contacts
    // here. They still occlude the actual rays on the comparison texture.
    float present=smoothstep(.046+.73*offset,.187+1.17*offset,dist);
    float probability=present*cover;
    return vec3(probability,probability*dist,probability*dist*dist);
}
vec3 nlCrossing(highp sampler2D field,vec2 origin,float receiver,vec2 orient,
                vec2 drift,float span,float radius) {
    vec2 other=vec2(-orient.y,orient.x);
    vec2 a=orient/span;
    vec2 b=other/span;
    float da=clamp(dot(drift,orient),-.41,.41);
    float db=clamp(dot(drift,other),-.41,.41);
    float d0=nlBlocker(field,origin+a,receiver+da);
    float d1=nlBlocker(field,origin-a,receiver-da);
    float d2=nlBlocker(field,origin+b,receiver+db);
    float d3=nlBlocker(field,origin-b,receiver-db);
    float longest=max(max(d0,d1),max(d2,d3));
    float offset=length(orient);
    // All four samples have exactly the same angular acceptance as a
    // function of distance. Test their support as a whole before computing
    // conditional moments. Only reject strictly outside that support.
    if(offset>1.25*(.023+radius*longest)+.00001)return vec3(0.);
    vec3 query=nlInterception(d0,offset,radius);
    query+=nlInterception(d1,offset,radius);
    query+=nlInterception(d2,offset,radius);
    query+=nlInterception(d3,offset,radius);
    return query;
}
struct NLCasterPupil {
    float body;
    float outer;
    float fog;
    float wing;
};
NLCasterPupil nlCasterPupil(highp sampler2D field,vec2 origin,float receiver,
                            vec2 drift,float span,float pitch) {
    // Search in world space, not an integer number of cascade texels.
    // The central chord is evaluated first; the other chords measure the
    // width of the obstruction even on the *illuminated* side of its edge.
    float r=uLunarRadius;
    // Integrate interception, not depth. A linear filter on the distance
    // would invent a false wall halfway between an empty pixel and a twig.
    // Evaluate the whole family of range moments at one point of a second
    // cubic quadrature and keep the true receiver-plane displacement.
    vec2 site=pitch*uChordPhase;
    origin+=site/span;
    receiver+=dot(drift,site);
    vec3 centre=nlInterception(nlBlocker(field,origin,receiver),0.,4.72*r);
    vec3 stalk=nlCrossing(field,origin,receiver,vec2(.058,.023),drift,span,4.72*r);
    vec3 rail=nlCrossing(field,origin,receiver,vec2(.092,.154),drift,span,4.72*r);
    vec3 eave=nlCrossing(field,origin,receiver,vec2(.366,.043),drift,span,5.77*r);
    vec3 farSide=nlCrossing(field,origin,receiver,vec2(.571,.41),drift,span,5.77*r);
    vec3 chord=centre+stalk+.813*rail+.417*eave+.207*farSide;
    float weight=1./max(.0001,chord.x);
    float mean=weight*chord.y;
    float rms=sqrt(max(0.,chord.z*weight));
    float sigma=sqrt(max(0.,rms*rms-mean*mean));
    // A remote, narrow roof edge should colour the penumbra but not force
    // the base of a picket to use the full angular width of the roof.
    float variance=sigma/(mean+pitch+.002);
    float local=centre.y/max(.001,centre.x);
    float nearContact=centre.x*smoothstep(.37,1.26,variance);
    float height=mix(mean,rms,.417);
    float support=1.-exp(-4.27*chord.x);
    float contact=mix(height,min(height,local),.812*nearContact);
    float separation=smoothstep(.025,.253,contact);
    float distanceToBody=support*separation*contact;
    float distanceToEdge=support*(height+.32*sigma);
    // A high, oblique cloud and an extended low ice layer produce two
    // penumbrae: the former an oval, the latter a nearly circular ring.
    // The contribution of the two changes with height of the obstacle.
    float high=smoothstep(.46,5.72,distanceToEdge);
    float diameter=sat(.0078/max(.004,pitch));
    float softness=smoothstep(.032,.286,distanceToBody);
    float haze=softness*mix(.117,.322,high);
    float plates=softness*mix(.037,.241,high)*(.74+.26*diameter);
    return NLCasterPupil(distanceToBody,distanceToEdge,haze,plates);
}
float nlCrossPupil(highp sampler2DShadow source,vec3 uv,vec2 texel,
                   vec2 slope,vec2 orbit,vec2 axes,float width) {
    // PCF integrates the small finite cell represented by a quadrature
    // point. It is not being used to create the shape of the penumbra.
    vec2 d=axes*width;
    vec2 f=vec2(-d.y,d.x);
    float core=nlReceiver(source,uv,texel,orbit+d,slope);
    core+=nlReceiver(source,uv,texel,orbit-d,slope);
    core+=nlReceiver(source,uv,texel,orbit+f,slope);
    core+=nlReceiver(source,uv,texel,orbit-f,slope);
    return core*.25;
}
float nlAtmosphericPupil(highp sampler2DShadow source,vec3 uv,vec2 texel,vec2 slope,
                         NLCasterPupil path,vec2 disk,float pitch,float body) {
    // Equal projected solid angle sampling of the extended source.
    // The inverse CDF is truncated at 2.58 standard deviations. Without
    // the truncation a single grazing ray can jump to the next building.
    float q2=min(.9999,dot(disk,disk));
    float stretch=sqrt(-2.*log(1.-.964*q2)/max(.00001,q2));
    float distanceToLimb=path.outer*uLunarRadius/max(.001,pitch);
    vec2 aperture=disk*stretch;
    mat2 spin=mat2(.326,.945,-.945,.326);
    mat2 fold=mat2(-.784,.621,-.621,-.784);
    float hazeWidth=distanceToLimb*1.72;
    float haloWidth=distanceToLimb*3.338;
    float frost=nlCrossPupil(source,uv,texel,slope,spin*aperture*hazeWidth,
                           vec2(.503,.479),.876+.168*hazeWidth);
    // Preferred tilt of falling plates: a wider vertical aureole.
    vec2 curtain=fold*aperture*vec2(.836,1.192);
    curtain.x+=curtain.y*.071;
    float plates=nlCrossPupil(source,uv,texel,slope,curtain*haloWidth,
                            vec2(-.317,.67),1.066+.184*haloWidth);
    return body+(frost-body)*path.fog+(plates-body)*path.wing;
}
float nlDiskCompare(highp sampler2DShadow source,highp sampler2D field,mat4 basis,
                    vec3 tc,float size,float pitch,vec3 N) {
    vec2 texel = vec2(1.)/vec2(textureSize(source,0));
    float receiver=tc.z*619.9-309.9;
    // Project the receiver's tangent plane into the tile, including the depth
    // change at every tap. Prevent the plane itself from occluding the aperture.
    vec3 n=mat3(basis)*N;
    float cs=dot(N,uMoonCentre);
    float span=pitch/texel.x;
    vec2 ds=n.xy*span*sign(cs)/max(.17,abs(cs));
    vec2 slope=ds*(pitch/619.9);
    NLCasterPupil path=nlCasterPupil(field,tc.xy,receiver,ds,span,pitch);
    float angular=path.body*uLunarRadius;
    float extent=sqrt(size*size+sq(angular/pitch));
    // Positive x of the entrance pupil points along Moon x up. The
    // corresponding horizontal axis of the ortho section is up x Moon.
    vec2 disk=uMoonTap*vec2(-1.,1.);
    float width=1.+.162*(extent-size);
    float body=nlCrossPupil(source,tc,texel,slope,disk*extent,vec2(.655,.251),width);
    if(path.fog+path.wing<.0001)return body;
    return nlAtmosphericPupil(source,tc,texel,slope,path,disk,pitch,body);
}
float nlInner(vec3 uv) {
    vec2 d=abs(uv.xy-.5);
    return (1.-smoothstep(.407,.492,max(d.x,d.y)))*step(.002,uv.z)*step(uv.z,.998);
}
vec3 nlBias(vec3 N,float texel) {
    float graze=1.-abs(dot(N,uMoonCentre));
    float support=1.17+.71*smoothstep(.40,.88,abs(N.y));
    float gain=texel*support;
    return N*(gain*(.46+.94*graze)+.0007) + uMoonCentre*(.29*gain+.00037);
}
float nlFrostOcclusion(vec3 P,vec3 N) {
    vec3 a=(uProjectNear*vec4(P+nlBias(N,uTexelWorld.x),1.)).xyz;
    float A=nlInner(a);
    float vis=0.;
    if(A>0.) vis=nlDiskCompare(uDepthNear,uRangeNear,uProjectNear,a,uPenumbra.x,uTexelWorld.x,N)*A;
    if(A>.9999) return vis;
    vec3 b=(uProjectMiddle*vec4(P+nlBias(N,uTexelWorld.y),1.)).xyz;
    float B=nlInner(b);
    if(B>0.) vis+=nlDiskCompare(uDepthMiddle,uRangeMiddle,uProjectMiddle,b,uPenumbra.y,uTexelWorld.y,N)*B*(1.-A);
    if(B>.9999) return vis;
    vec3 c=(uProjectFar*vec4(P+nlBias(N,uTexelWorld.z),1.)).xyz;
    float C=nlInner(c);
    float farVis=C>0.?nlDiskCompare(uDepthFar,uRangeFar,uProjectFar,c,uPenumbra.z,uTexelWorld.z,N):1.;
    return vis+(1.-A)*(1.-B)*mix(1.,farVis,C);
}
float nlDriftShadow(vec3 P,vec3 N) {
    vec3 near=P-vec3(2.19,3.,-15.2);
    if(dot(near,near)>56.) return 1.;
    vec3 uv=(uDriftProjection*vec4(P+.0037*N+.0018*uMoon,1.)).xyz;
    float received=nlInner(uv);
    if(received<.001) return 1.;
    vec2 pitch=1./vec2(textureSize(uDriftDepth,0));
    vec3 p=uv+vec3(pitch*2.98*uMoonTap,0.);
    vec3 edge=vec3(pitch*vec2(.71,.54),0.);
    vec3 axial=vec3(-edge.y,edge.x,0.);
    float v=texture(uDriftDepth,p+edge)+texture(uDriftDepth,p-edge);
    v+=texture(uDriftDepth,p+axial)+texture(uDriftDepth,p-axial);
    return mix(1.,.25*v,received);
}
float nlFullPupil(vec3 P,vec3 N) {
    return nlFrostOcclusion(P,N)*nlDriftShadow(P,N);
}
#ifdef NL_SHARED_PUPIL
    // A receiver can ask for both its direct light and a resolved, directed
    // sparkle at the same contact. The two paths see the same disc at the
    // same sub-exposure. Never share a value with a different receiver,
    // even one only a fraction of a texel away on the same primitive.
    vec3 nlPupilPosition;
    vec3 nlPupilNormal;
    float nlPupilFraction;
    void nlPrimePupil(vec3 P,vec3 N) {
        nlPupilPosition=P;
        nlPupilNormal=N;
        nlPupilFraction=nlFullPupil(P,N);
    }
#endif
float moonShadow(vec3 P,vec3 N) {
    #ifdef NL_SHARED_PUPIL
    if(all(equal(P,nlPupilPosition)) && all(equal(N,nlPupilNormal)))return nlPupilFraction;
    #endif
    return nlFullPupil(P,N);
}
float nlHorizon(vec3 P,vec3 N) {
    // A stochastic hemispherical ray tests both immediate overhead shelter and
    // a more distant occluder in the frozen zenith visibility field.
    vec3 p0=P+N*.048+vec3(0.,.034,0.);
    vec3 q=(uProjectSky*vec4(p0,1.)).xyz;
    if (nlInner(q)<.001) return 1.;
    vec3 r=normalize(uSkyRay+.37*N+vec3(0.,.052,0.));
    vec3 ds=(uProjectSky*vec4(r,0.)).xyz;
    float v=texture(uOcclusion,q);
    float a=texture(uOcclusion,q+ds*.46);
    float b=texture(uOcclusion,q+ds*1.53);
    float extent=nlInner(q)*smoothstep(-.25,.4,dot(r,N));
    return mix(1.,v*.35+a*.38+b*.27,extent);
}
`;
N.practicalFunctions = /* glsl */`
uniform highp sampler2D uLightGrid;
uniform highp sampler2D uLightAtlas;
uniform highp sampler2D uRiverLink;
uniform highp sampler2DShadow uLampDepth;
uniform vec4 uGrid;
uniform float uLampFoot;
uniform int uLampCount;

struct NLFlare {
    vec3 direct;
    vec3 bounce;
    vec3 glint;
};
vec4 nlPracticalData(int id,int row) {
    return texelFetch(uLightAtlas,ivec2(row,id),0);
}
float nlLampVisibility(int id,vec3 p,vec3 n) {
    vec4 tile=nlPracticalData(id,3);
    if(tile.w<.5) return 1.;
    mat4 m=mat4(
        nlPracticalData(id,4),nlPracticalData(id,5),
        nlPracticalData(id,6),nlPracticalData(id,7));
    vec4 local=m*vec4(p+n*.025,1.);
    if (local.w<.002) return 1.;
    vec3 q=local.xyz/local.w;
    vec2 e=abs(q.xy-.5);
    float boundary=1.-smoothstep(.45,.496,max(e.x,e.y));
    if (boundary<.001 || q.z>1.) return 1.;
    vec3 at=vec3(tile.xy+q.xy*tile.z,q.z-.00032);
    at.xy+=uMoonTap*uLampFoot*(.71+1.54*smoothstep(.9,4.92,local.w));
    vec3 d=vec3(uLampFoot*.71,uLampFoot*.41,0.);
    vec3 f=vec3(-d.y,d.x,0.);
    float lit=texture(uLampDepth,at+d)+texture(uLampDepth,at-d);
    lit+=texture(uLampDepth,at+f)+texture(uLampDepth,at-f);
    return mix(1.,lit*.25,boundary);
}
float nlReflector(vec3 D,vec3 axis) {
    // Two moulded lenslets feed an asymmetric low-beam fan. Resolve the
    // hot spots, the stepped top cutoff, a little light past the stop, and
    // off-axis secondary minima from the flutes in the cover separately.
    // Dust, exhaust, snow and all other solid receivers see this same fan.
    vec3 e=normalize(cross(axis,vec3(0.,1.,0.)));
    vec3 h=normalize(cross(e,axis));
    float depth=dot(D,axis);
    if(depth<.64) return 0.;
    vec2 p=vec2(dot(e,D),dot(h,D))/depth;
    vec2 balance=p*vec2(1.93,3.74);
    float radial=length(balance);
    float walkoff=.012*sin(4.36*p.x)+.009*sin(16.71*p.x);
    float level=p.y-.068-walkoff-.059*smoothstep(.018,.285,p.x);
    // Opaque above the baffle. Aberration and a narrow ghost through the
    // flutes leave a tail, not a second floodlight above the horizon.
    float antiglare=1.-.991*smoothstep(-.032,.019,level);
    float fringe=exp(-sq((level-.011)*46.))*.039;
    float blade=.898+.066*cos(36.4*p.x+1.1*p.y)+.036*sin(92.*p.x);
    float barrel=1.-smoothstep(.394,.586,abs(p.x));
    float refraction=barrel*blade*(.97+.03*cos(62.*p.y+3.2*p.x));
    vec2 pl=(p+vec2(.092,.019))*vec2(7.73,11.26);
    vec2 pr=(p-vec2(.116,.017))*vec2(6.21,9.24);
    float spots=.633*exp(-dot(pl,pl))+.566*exp(-dot(pr,pr));
    float wash=.377*(1.-smoothstep(.44,1.296,radial));
    float edge=.081*exp(-sq((radial-.596)*7.63));
    return (antiglare*(wash+spots+edge)+wash*fringe)*refraction;
}
float nlLuminousPlate(vec3 path,vec3 axis,float lengthM) {
    // A finite cover: at less than several focal lengths the receiving
    // point sees an incomplete pupil. The nearer cut-off is not the
    // far-field image painted on the first obstruction. Track the two
    // conic cups through the frosted glass and the three saddle prisms
    // separately. A crystalline tip right in front of one cup will
    // receive almost none of the pupil of the other one.
    float axial=dot(path,axis);
    if(axial<=.001)return 0.;
    vec3 central=path/lengthM;
    float far=nlReflector(central,axis);
    float spread=1.-smoothstep(1.97,4.73,axial);
    if(spread<=0.)return far;
    vec3 right=normalize(cross(axis,vec3(0.,1.,0.)));
    vec3 up=cross(right,axis);
    float cone=0.;
    float local=1.-smoothstep(.92,4.23,axial);
    float fore=dot(path,up);
    float side=dot(path,right);
    for(int i=-2;i<=2;i++) {
      float segment=float(i);
      float edge=abs(segment)*.5;
      float centre=segment*.0521;
      float curve=.017-.026*edge*edge;
      float drop=.021*edge;
      float width=.0481+.015*edge;
      float height=.031+.017*edge;
      float x=clamp((side-centre)*.108,-width,width);
      float y=clamp((fore-drop)*.137,-height,height);
      float aperture=1./(1.+1.93*sq(x/width)+1.14*sq(y/height));
      float barrel=mix(.66+.34*aperture,aperture,local);
      float k=local*.73;
      vec3 iris=axis*curve+right*(centre+x*k)+up*(drop+y*k);
      vec3 entering=normalize(path-iris);
      float diffuse=nlReflector(entering,axis);
      float energy=edge<.75?.128:.308;
      float polar=.947+.053*dot(entering,axis);
      cone+=diffuse*barrel*polar*energy;
    }
    // The illuminated aperture grows from two tiny disconnected
    // patches. The caustic reaches its far limit only past the bank.
    float overlap=axial*axial/(2.613+axial*axial);
    float transmission=.179+.821*overlap;
    float fresnel=.933+.067*dot(central,axis);
    return mix(far,cone*transmission*fresnel,spread);
}
float nlRedLens(vec3 D,vec3 axis) {
    // Raised red ribs spread the lamp horizontally. The reflector and the
    // cowling mask backward rays, which must not colour snow on the path.
    float cosine=dot(axis,D);
    float forward=smoothstep(.21,.67,cosine);
    vec3 horizontal=normalize(cross(axis,vec3(0.,1.,0.)));
    float ribs=.938+.062*cos(45.3*dot(horizontal,D));
    float surround=smoothstep(-.21,.15,cosine);
    return (.021*surround+.956*forward*(.412+.588*sat(cosine)))*ribs;
}
float nlWickOpening(float down,float axial) {
    // The projected edge of the 208 mm square shoe cuts across a luminous
    // ellipsoid 128 mm wide and 264 mm tall. Integrate over its vertical
    // chords in the plane of the departing ray. A point approximation gives
    // an ugly hard-edged cone on the snow at half a mounting height.
    float tangent=down/max(.00001,axial);
    float centre=.190-.104*tangent;
    float projected=sqrt(sq(.132)+sq(tangent*.064));
    float fraction=clamp(centre/projected,-1.,1.);
    float arc=asin(fraction);
    float chord=fraction*sqrt(max(.0,1.-fraction*fraction));
    float area=.5+(arc+chord)/PI;
    // A narrow brass lip holds the four panes. It intercepts some light
    // passing just above the shoe, across the whole width of the opening.
    float leg=abs(.154-.095*tangent);
    float incidence=sat(leg/projected);
    float castellated=.051*sqrt(max(.0,1.-sq(incidence)));
    return sat(area-castellated);
}
vec3 nlGlassLantern(vec3 D) {
    // Four tapering panes, a rectangular brass reveal and a black
    // reflector above the globe. Measure D at the wick; the metal foot
    // screens the central cone, while the cover re-directs part of the
    // upward flux over a broad band at the edge of the pool.
    float axial=max(abs(D.x),abs(D.z));
    float edge=min(abs(D.x),abs(D.z));
    float corner=edge/max(.0001,axial);
    float pane=1.-.149*smoothstep(.768,1.,corner);
    float cosine=abs(axial-.149*D.y)*.989;
    float incidence=sat(cosine);
    float transmission=1.-.916*nlFifth(1.-incidence);
    float ground=sat(-D.y);
    float crown=smoothstep(.0,.95,D.y);
    float up=1.-.85*crown;
    float plinth=smoothstep(.799,.988,ground);
    float ring=(1.-plinth)*smoothstep(.118,.473,ground);
    float rib=.91+.09*sq(cos(4.*atan(D.x,D.z)));
    float broad=exp(-.5*sq((ground-.581)/.187));
    float bound=exp(-.5*sq((ground-.817)/.127));
    float aperture=up*mix(.62,transmission,.77)*pane*rib;
    // The narrow, warm edge comes from rays reflected at the internal
    // metal lip. The spreading lobe has also crossed the amber glass.
    vec3 coating=vec3(1.,.743,.61);
    vec3 mirror=vec3(1.,.949,1.094);
    vec3 returned=coating*broad*.866+mirror*bound*.313;
    vec3 floor=vec3(.72,.68,.641)*plinth;
    float wick=nlWickOpening(ground,axial);
    // The milky edges are fed through the globe and then the pane.
    // Blue light is more strongly scattered back out of the cone by
    // the colder outer film. Flux returned from above has crossed only
    // one pane but undergone another, lossy, reflection from the hood.
    float slant=inversesqrt(.214+.786*sq(incidence));
    vec3 tau=vec3(.193,.184,.206)*slant;
    vec3 glass=exp(-tau);
    float ribs=.923-.121*corner;
    float globe=.927-.18*sq(ground);
    vec3 diffuse=vec3(.087,.084,.093)*(1.-wick);
    vec3 direct=(vec3(aperture*wick*globe)+diffuse)*ribs*glass;
    vec3 redirect=pane*ring*returned*glass*.604;
    vec3 scattered=floor*glass*.716;
    return direct+redirect+scattered;
}
float nlReflectorSkip(int id,vec3 path,vec3 axis,vec3 normal) {
    // Diffuse return between two oriented surface patches. The landing
    // slopes of a ski hollow and the upward face of the next drift can
    // hide the intervening snow from one another even in full moonlight.
    // A zero receiving normal means suspended matter, not a solid.
    vec4 foot=nlPracticalData(id,8);
    float reach=foot.y;
    if(reach<.001)return 0.;
    vec3 fromPatch=path-axis*reach;
    float area=.068+.081*reach*reach;
    float d2=dot(fromPatch,fromPatch);
    float d=sqrt(.00001+d2);
    float solid=area/(area+d2);
    float entry=1./(.28+reach*reach);
    vec3 surface=normalize(vec3(-foot.z,1.,-foot.w));
    vec3 toward=fromPatch/d;
    float above=dot(surface,toward);
    float angular=.379*sqrt(solid);
    float exitant=sat((above+angular)/(1.+angular));
    // The last few cm of transport can be *inside* the upper crust. This
    // contribution is not allowed to propagate along the length of a bank.
    float distanceInSnow=abs(dot(surface,fromPatch));
    float buried=exp(-d2/(.51*area)-10.72*distanceInSnow);
    float receive=dot(normal,normal)<.25?1.:sat((dot(normal,-toward)+angular)/(1.+angular));
    float exchange=exitant*receive;
    if(exchange>0.) {
      // Sample exchange visibility above the distributed emitting area. A
      // crest between the lamp and the viewer must intercept the return as
      // well as the incident beam. Each probe has a finite angular height.
      vec3 origin=nlPracticalData(id,0).xyz+axis*reach;
      float spread=.117*sqrt(area);
      float transmission=1.;
      for(int i=0;i<3;i++) {
        float t=.236+.264*float(i);
        float lift=.042+spread*(1.-t)+.023*abs(uMoonTap.y);
        vec3 test=origin+fromPatch*t+vec3(0.,lift,0.);
        vec3 q=(uProjectSky*vec4(test,1.)).xyz;
        float open=texture(uOcclusion,q);
        transmission*=mix(1.,open,nlInner(q));
      }
      exchange*=transmission;
    }
    float projection=.17+.83*sat(-dot(surface,axis));
    float radiance=projection*(exchange+.187*buried);
    return solid*radiance*exp(-.613*d)*entry;
}
vec3 nlApronBounce(int id,int type,vec3 P,vec3 fromLamp,vec3 N,vec4 axis,
                  vec3 flux,float falloff,float visibility) {
    // The moments are taken over the actual (possibly interrupted) landing
    // footprint on the snow, including edge shadows in front of latticework.
    vec4 landing=nlPracticalData(id,9);
    if(landing.w<=0.)return vec3(0.);
    vec4 second=nlPracticalData(id,10);
    vec3 axisZ=type==1?vec3(0.,0.,-1.):normalize(vec3(axis.x,0.,axis.z));
    vec3 axisX=vec3(-axisZ.z,0.,axisZ.x);
    vec3 travel=fromLamp-landing.xyz;
    float x=dot(axisX,travel);
    float z=dot(axisZ,travel);
    float weight=second.y*x*x+second.x*z*z-2.*second.z*x*z;
    float range=max(0.,weight/max(.0001,second.w*second.w));
    // Local diffuse exchange inside an optically thick granular layer. The
    // width is physically larger here than the path down from a glazing bar:
    // light that penetrates the loose surface re-emerges at a different point.
    float depth=.18+.117*sqrt(second.w);
    float inSnow=exp(-abs(travel.y)/depth);
    float ellipse=exp(-.253*range);
    float penumbra=1./(1.+.178*range);
    float drift=inSnow*(.59*ellipse+.41*penumbra);
    float outOfSnow=.36+.64*sat(N.y);
    float inner=drift*outOfSnow*(.39+.61*visibility);
    // Upward secondary radiation reaches the visible face of a wall,
    // underside of a sill, rail or hanging icicle. A cavity behind the
    // lamp's emitting wall cannot see this return through the timber.
    vec3 surface=normalize(travel+vec3(0.,.037,0.));
    float projected=sat(-dot(N,surface));
    float height=smoothstep(-.04,.241,travel.y);
    float directional=projected*height*sat(surface.y+.089);
    float exits=type==1?1.:smoothstep(-.153,.141,dot(axisZ,fromLamp));
    float underside=.47+.53*visibility;
    float area=2.91*second.w;
    float blockage=1.;
    if(directional>0.) {
      vec3 centre=P-.47*travel+vec3(0.,.23,0.);
      vec3 station=(uProjectSky*vec4(centre,1.)).xyz;
      float transit=texture(uOcclusion,station);
      // This is a finite patch, not a point source. A thin slat over its
      // central path is a partial occluder, not a fully black screen.
      blockage=mix(1.,.39+.61*transit,nlInner(station));
    }
    float incidence=blockage*directional*underside/(area+dot(travel,travel));
    float transport=.88*incidence+.387*inner/(area+.034);
    float path=landing.w*transport*falloff*exits;
    // The red and green lobes survive a shallower round trip. Blue light
    // samples more of the packed layer than of the outer golden surface.
    vec3 albedo=vec3(.914,.953,.988);
    albedo*=mix(vec3(.963,.991,1.043),vec3(1.06,1.037,.968),inSnow);
    return flux*path*albedo;
}
// Mean of the positive hemisphere clipped to a finite interval about the
// chief ray. At grazing incidence a receiver sees part of the aperture;
// counting its entire area the instant the centre clears causes a streak.
float nlRiserCos(float cosine,float width) {
    if(cosine>width)return cosine;
    if(cosine< -width)return 0.;
    return sq(cosine+width)/max(.00001,4.*width);
}
vec3 nlOverhang(int id,int row,vec3 ray,vec3 N,float exposure) {
    vec4 yieldRGB=nlPracticalData(id,row+2);
    if(yieldRGB.w<=0.)return vec3(0.);
    vec4 source=nlPracticalData(id,row);
    vec4 emit=nlPracticalData(id,row+1);
    vec3 path=ray-source.xyz;
    float r2=dot(path,path);
    float escape=1.-smoothstep(8.37,24.24,r2);
    if(escape<=0.)return vec3(0.);
    float surface=sq(.047)+.146*yieldRGB.w;
    float area=source.w+.115*surface;
    float angular=sqrt(area/(r2+area));
    vec3 dir=path*inversesqrt(.00001+r2);
    float scatter=1.-emit.w;
    float front=dot(emit.xyz,dir);
    float outward=nlRiserCos(front,.614*angular+.529*scatter);
    float mixture=mix(outward,.28+.168*front,scatter*.65);
    float receiving=nlRiserCos(-dot(N,dir),.734*angular);
    float projected=mixture*receiving;
    // The two reflected surfaces are broader than the direct source. A
    // shadow over the projecting fixture attenuates but cannot extinguish
    // the full soffit. Its warm first return is stronger toward the jamb.
    float slats=.584+.416*exposure;
    float coverage=projected*slats*escape/(r2+area);
    // A second, diffuse return across the bracket cavity.
    float mutual=exp(-.436*r2)*(.028+.079*scatter);
    float cavity=mutual*receiving*(.47+.53*sat(-dir.y));
    return yieldRGB.rgb*(coverage+cavity*escape);
}
NLFlare nlGather(vec3 P,vec3 N,vec3 V,float rough,vec3 F) {
    NLFlare l=NLFlare(vec3(0.),vec3(0.),vec3(0.));
    vec2 gc=floor((P.xz-uGrid.xy)*uGrid.z);
    ivec2 dim=textureSize(uLightGrid,0);
    if(gc.x<0. || gc.y<0. || gc.x*uGrid.w>=float(dim.x) || gc.y>=float(dim.y)
       || P.y>24. || uLampCount==0) return l;
    vec3 reflected=reflect(-V,N);
    for(int group=0;group<int(uGrid.w);group++) {
        vec4 ids=texelFetch(uLightGrid,ivec2(int(gc.x*uGrid.w)+group,int(gc.y)),0);
        if(ids.x<.5) break;
        for(int lane=0;lane<4;lane++) {
            int id=int(ids[lane]+.01)-1;
            if(id<0) break;
            vec4 pr=nlPracticalData(id,0);
            vec3 toLight=pr.xyz-P;
            float d2=dot(toLight,toLight);
            if(d2>=pr.w*pr.w) continue;
            vec4 ck=nlPracticalData(id,1);
            vec4 axis=nlPracticalData(id,2);
            int type=int(ck.w+.5);
            float d=sqrt(max(.00001,d2));
            vec3 L=toLight/d;
            float source=1.;
            float emitterR=.079;
            float ndl=dot(L,N);
            float hemi=sat(ndl);
            float specWidth=0.;
            if(type==0) {
                // A casement subtends a finite solid angle. The corner nearest
                // the mirror ray limits how small the reflected image can be.
                vec3 left=normalize(cross(vec3(0.,1.,0.),axis.xyz));
                vec3 up=cross(axis.xyz,left);
                float cosine=dot(-L,axis.xyz);
                source=smoothstep(-.045,.07,cosine)*(.17+.83*sat(cosine));
                float height=nlPracticalData(id,8).x;
                vec2 halfAxes=.5*vec2(axis.w,height);
                emitterR=length(halfAxes)*.58;
                float reach=sat(emitterR/(d+.25));
                hemi=sat((ndl+.6*reach)/(1.+.6*reach));
                float planeD=dot(toLight,axis.xyz);
                float aim=dot(reflected,axis.xyz);
                vec3 onPane=reflected*(planeD/min(-.01,aim))-toLight;
                vec2 uv=clamp(vec2(dot(onPane,left),dot(onPane,up)),-halfAxes,halfAxes);
                vec3 panelL=normalize(toLight+left*uv.x+up*uv.y);
                specWidth=dot(reflected,panelL);
            } else if(type==1) {
                ck.rgb*=nlGlassLantern(-L);
                specWidth=dot(reflected,L);
            } else if(type==2) {
                // The shade wraps behind the lamp; the wall plate does not.
                float open=dot(-L,axis.xyz);
                float plate=smoothstep(-.281,-.018,open);
                source=plate*(.12+.88*smoothstep(-.36,.41,open));
                specWidth=dot(reflected,L);
            } else if(type==3) {
                // In the near field the two foci have not yet overlapped.
                source=nlLuminousPlate(-toLight,axis.xyz,d);
                specWidth=dot(reflected,L);
            } else {
                source=nlRedLens(-L,axis.xyz);
                specWidth=dot(reflected,L);
            }
            if(type>=3) {
                float returnShape=nlReflectorSkip(id,-toLight,axis.xyz,N);
                float diffuseSource=type==3?.024:.064;
                l.bounce+=ck.rgb*(returnShape*diffuseSource);
            }
            bool hood=type==2&&d2<38.44;
            if(source<.0001&&!hood) continue;
            float fall=sq(sat(1.-sq(d2/(pr.w*pr.w))));
            float visibility=nlLampVisibility(id,P,N);
            if(hood) {
                vec3 upper=nlOverhang(id,11,-toLight,N,visibility);
                vec3 wood=nlOverhang(id,14,-toLight,N,visibility);
                float exitLight=fall*(1.-smoothstep(25.,38.44,d2));
                l.bounce+=ck.rgb*(upper+wood)*exitLight;
            }
            if(source<.0001)continue;
            vec3 incident=ck.rgb*source*fall/(.123+d2+emitterR*emitterR);
            float wrapLight=hemi;
            if(type==1) incident*=vec3(1.96,2.095,2.17);
            if(type==0) incident*=vec3(1.48,1.57,1.61);
            if(type==2) incident*=vec3(1.781,1.892,1.936);
            l.direct+=incident*wrapLight*visibility;
            if(type<3) {
                // The patch integral already includes the angular response
                // at its landing sites. Do not modulate a second time with
                // the direction from a different site to the lantern.
                vec3 linearFlux=type==1?nlPracticalData(id,1).rgb:ck.rgb;
                l.bounce+=nlApronBounce(id,type,P,-toLight,N,axis,linearFlux,fall,visibility);
                // Backscatter from the reveal, frame and depth of the shade.
                float upLight=.44+.56*sat(-N.y);
                float floorPath=exp(-.32*max(0.,P.y-pr.y+.78));
                l.bounce+=incident*floorPath*upLight*(.064+.069*visibility);
            }
            float radius=rough*rough+emitterR/(d+.12);
            float sharp=1./max(.00064,radius*radius);
            float spot=exp2(-2.18*max(0.,1.-specWidth)*sharp);
            vec3 edge=F+(1.-F)*nlFifth(1.-sat(dot(N,V)));
            l.glint+=edge*incident*(spot*visibility*min(28.,sharp)*.225);
        }
    }
    return l;
}
vec3 practical(vec3 P,vec3 N) {
    NLFlare l=nlGather(P,N,normalize(cameraPosition-P),.9,vec3(.018));
    return l.direct+l.bounce;
}
vec3 warmReflection(vec3 P,vec3 R,float rough) {
    // Select lights in the river's reach, not merely next to this pixel. The
    // reflected path is long along the current and narrow across it.
    vec3 col=vec3(0.);
    int row=int(floor((P.z-uGrid.y)*uGrid.z));
    ivec2 size=textureSize(uRiverLink,0);
    if(row<0 || row>=size.y) return col;
    vec3 ray=normalize(R);
    vec2 r=normalize(ray.xz+vec2(1.e-8));
    for(int j=0;j<5;j++) {
        vec4 ids=texelFetch(uRiverLink,ivec2(j,row),0);
        if(ids.x<.5) break;
        for(int k=0;k<4;k++) {
            int id=int(ids[k]+.01)-1;
            if(id<0) break;
            vec3 L=nlPracticalData(id,0).xyz-P;
            float d=max(.1,length(L));
            L/=d;
            vec4 energy=nlPracticalData(id,1);
            vec4 a=nlPracticalData(id,2);
            float f=energy.w<.5?sat(dot(-L,a.xyz)*1.6):1.;
            vec2 bearing=normalize(L.xz+vec2(.000001));
            float east=abs(r.x*bearing.y-r.y*bearing.x);
            float width=.008+rough*.062+.33*a.w/(d+.5);
            float narrow=exp(-.78*sq(east/width));
            float flare=exp(-.42*sq(east/(2.32*width)));
            float height=ray.y-L.y;
            float swell=.091+.33*rough;
            float pitch=exp(-.74*sq(height/swell));
            float distAtten=1./(1.+.00138*d*d);
            float response=(1.7*narrow+.083*flare)*pitch;
            col+=energy.rgb*f*distAtten*response*step(.5,dot(r,bearing));
        }
    }
    return col;
}
`;

N.lighting = /* glsl */`
uniform sampler2D uGroundTransfer;
vec3 nlFresnel(vec3 f0,float cosine) {
    float x=1.-sat(cosine);
    return f0+(1.-f0)*nlFifth(x);
}
float nlD(float nh,float rough) {
    float a=max(.0017,sq(sq(rough)));
    float denominator=1.+(a-1.)*nh*nh;
    return a/max(.0000006,denominator*denominator);
}
float nlMask(float nl,float nv,float rough) {
    float a=sq(sq(rough));
    float v=nl*sqrt(max(.00001,nv*nv*(1.-a)+a));
    float l=nv*sqrt(max(.00001,nl*nl*(1.-a)+a));
    return .5/max(v+l,.0001);
}
// The loose snow is a bed of partly buried ice grains, never a sheet of
// clear automotive lacquer. The exposed faces, sintered necks, buried
// contact faces and polished patches have different normal distributions.
// Resolved platelets still have their own positions in the snow shader.
struct NLBed {
    float weld;
    float loose;
    float frost;
    float travel;
    float aligned;
    float projected;
};
float nlFacePath(float mu) {
    // Geometric chord through the first partially opaque grain layer.
    // Truncate the chord at the correlation length of the loose grains.
    float c=sat(mu);
    float sin2=1.-c*c;
    return sqrt(max(0.,sin2)/(c*c+.032*sin2));
}
NLBed nlPoreBed(vec3 L,vec3 V,vec3 ground,vec3 mantle) {
    float compressed=sat(mantle.x);
    float glaze=sat(mantle.y);
    float crust=sat(mantle.z);
    // A loaded crust is not necessarily melted. Only a fraction of
    // sintered bridges span the successive pores into a continuous film.
    float bridges=(1.-.72*glaze)*compressed*(.33+.44*crust);
    float ice=glaze*(.68+.32*compressed);
    float weld=sat(ice+.47*bridges);
    float loose=(1.-weld)*(1.-.47*crust);
    float frost=sat(.91*crust+.12*compressed)*(1.-ice);
    float entry=nlFacePath(dot(ground,L));
    float escape=nlFacePath(dot(ground,V));
    float path=entry+escape;
    float root=dot(V,L);
    float correlated=smoothstep(.91,1.,root);
    path-=correlated*min(entry,escape);
    float packing=.071+.167*loose+.094*frost;
    float travel=exp(-packing*path);
    float aligned=sat(.094+.176*frost+.79*weld);
    float projected=travel*(1.-ice)+ice;
    return NLBed(weld,loose,frost,travel,aligned,projected);
}
vec3 nlIceReflectance(float cosine) {
    // Fresnel boundary, including the polarising angle and weak
    // dispersion. At normal incidence ice reflects about half as much
    // light as the binding varnish of a painted board.
    float c=sat(cosine);
    vec3 eta=vec3(1.306,1.311,1.319);
    vec3 t=sqrt(max(vec3(0.),1.-(1.-c*c)/(eta*eta)));
    vec3 rs=(c-eta*t)/(c+eta*t);
    vec3 rp=(eta*c-t)/(eta*c+t);
    return .5*(rs*rs+rp*rp);
}
float nlFacetDensity(vec3 n,vec3 h,float broad,float crossSlope) {
    // Axes follow the field of wind crust on cells too small to resolve
    // independently. Project the microfacet measure onto the local plane.
    vec3 drift=normalize(cross(n,vec3(.822,.001,-.564))+vec3(1.e-7));
    vec3 across=cross(n,drift);
    float x=dot(h,drift)/broad;
    float y=dot(h,across)/crossSlope;
    float z=sat(dot(h,n));
    return 1./(broad*crossSlope*sq(max(.23,x*x+y*y+z*z)));
}
vec3 nlPowderDirect(NLBed bed,vec3 n,vec3 h,float vh,float nl,float nv,
                     float width,vec3 original) {
    float incidence=nl*nlMask(nl,nv,width);
    float phase=(1.-bed.weld)*(.173+.146*bed.loose);
    float base=sq(width);
    float alpha=sqrt(base*base+phase);
    float stretch=.29*bed.frost;
    float stretchX=min(1.,alpha*(1.+stretch));
    float stretchY=min(1.,alpha/(1.+stretch));
    float fibres=nlFacetDensity(n,h,stretchX,stretchY);
    vec3 fraction=nlIceReflectance(vh);
    // Tilted faces share neither a continuous interface nor one mean
    // normal. A random grain has equal projected normal density at the
    // half vector; compressed grains retain some directional memory.
    float random=1.+.214*(2.*sq(sat(dot(h,n)))-1.);
    float concentration=.263+.293*bed.frost+.32*bed.weld;
    float density=mix(random,fibres,concentration);
    vec3 scattered=fraction*(density*incidence);
    float clear=bed.aligned*bed.projected;
    vec3 resolved=mix(scattered,original,clear);
    // Multiple internal scattering depolarises the reflected beam and
    // returns some of the energy intercepted in the first chord as a
    // much broader blue-white pedestal on the moon-facing side.
    float recovered=(1.-bed.travel)*(.32+.33*bed.loose)*nl;
    vec3 secondary=vec3(.048,.059,.074)*recovered;
    return resolved*(.51+.49*bed.projected)+secondary;
}
float nlFilterWidth(vec3 normal,float rough) {
    // Variance of the actual normal over the subframe pixel, convolved
    // with the intrinsic slope variance of the clear surface. Unlike a
    // specular clamp this broadens an unresolved line before integration.
    vec3 dx=dFdx(normal),dy=dFdy(normal);
    float variance=(dot(dx,dx)+dot(dy,dy))*.08333333;
    return sqrt(sqrt(sq(sq(rough))+min(.235,variance)));
}
vec3 nlSinteredShell(NLBed bed,vec3 g,vec3 h,float nC,float vC,
                     float vh,float rough,vec3 moon,vec3 environment,
                     vec3 lightUnder) {
    float free=1.-bed.weld;
    float microVariance=free*free*(.028+.117*bed.loose);
    float alpha=sqrt(sq(sq(rough))+microVariance);
    float drift=.223*bed.frost;
    float density=nlFacetDensity(g,h,alpha*(1.+drift),alpha/(1.+drift));
    float masking=nlMask(nC,vC,sqrt(alpha));
    float light=bed.projected*nC*min(55.,density*masking);
    vec3 mirror=nlIceReflectance(vh)*moon*light;
    vec3 plane=nlIceReflectance(vC);
    float continuity=.42+.58*bed.aligned;
    vec3 cover=plane*continuity*(.51+.49*bed.projected);
    vec3 diffuseLoss=lightUnder*(1.-cover);
    vec3 reflection=cover*environment;
    return diffuseLoss+reflection+mirror*continuity;
}
vec3 nlDiffuseSky(vec3 normal) {
    vec3 up=normalize(normal+vec3(0.,.001,0.));
    // This probe is convolved from the actual emitting curtains every frame.
    vec3 moving=textureLod(uSkyProbe,vec2(.5+.5*up.x,.5+.5*up.z),0.).rgb;
    vec3 snowAlbedo=vec3(.080,.103,.141);
    vec3 zenith=uSkyFill+moving;
    vec3 irradiance=mix(snowAlbedo,zenith,sat(.43+.57*normal.y));
    return irradiance;
}
// A photon emerging from a jacket of rime has a broader phase function
// than the original lunar ray. It illuminates a diffuse receiver but can
// no longer excite a mirror glint or a single resolved snow crystal. Use
// a new angular integral. G+A give the first obstruction OTHER than rime.
vec3 nlIceColumn(vec4 eventDepth,float distanceToSample,float pitch) {
    float optical=eventDepth.b;
    if(optical<.0001)return vec3(0.);
    float depth=distanceToSample-eventDepth.r;
    float solid=eventDepth.g+eventDepth.a-distanceToSample;
    float stop=smoothstep(-.36*pitch,.58*pitch,solid);
    float penumbra=smoothstep(.27*pitch,.011+1.63*pitch,depth);
    vec3 yellowLoss=vec3(1.144,1.013,.948);
    vec3 ballistic=exp(-optical*yellowLoss);
    // Only the near-forward part of internally scattered radiance remains
    // in this cone. Narrow coherent cores come from frail feather tips.
    float fraction=.62+.29*exp(-optical*.51);
    return ballistic*(stop*penumbra*fraction);
}
vec3 nlForwardTap(highp sampler2D field,vec3 tc,vec3 normal,mat4 basis,float pitch) {
    float receiver=tc.z*619.9-309.9;
    vec4 along=textureLod(field,tc.xy+uChordPhase/vec2(textureSize(field,0)),0.);
    float distanceToIce=clamp(receiver-along.r,0.,22.);
    if(distanceToIce<=.2*pitch)return vec3(0.);
    vec2 pixel=vec2(textureSize(field,0));
    vec2 ray=uMoonTap*vec2(-1.,1.);
    // Aperture convolution, preserving a half-texel shoulder at contact.
    float reach=distanceToIce*uLunarRadius;
    vec2 shift=ray*sqrt(reach*reach+sq(pitch*.76));
    vec2 tcPixel=tc.xy*pixel+shift/pitch-.5;
    vec2 dd=fract(tcPixel);
    ivec2 loc=clamp(ivec2(floor(tcPixel)),ivec2(0),ivec2(pixel)-ivec2(2));
    vec4 a=texelFetch(field,loc,0);
    vec4 b=texelFetch(field,loc+ivec2(1,0),0);
    vec4 c=texelFetch(field,loc+ivec2(0,1),0);
    vec4 d=texelFetch(field,loc+ivec2(1,1),0);
    if(a.b+b.b+c.b+d.b<.0001)return vec3(0.);
    float mu=dot(normal,uMoonCentre);
    vec2 slope=(mat3(basis)*normal).xy*(pixel.x*pitch*sign(mu)/max(.186,abs(mu)));
    float base=receiver+dot(slope,shift-dd*pitch);
    vec2 delta=pitch*slope;
    vec3 rowA=mix(nlIceColumn(a,base,pitch),nlIceColumn(b,base+delta.x,pitch),dd.x);
    vec3 rowB=mix(nlIceColumn(c,base+delta.y,pitch),
                  nlIceColumn(d,base+delta.x+delta.y,pitch),dd.x);
    return mix(rowA,rowB,dd.y);
}
vec3 nlIceScatter(vec3 P,vec3 N,float visibility) {
    if(visibility>.9999)return vec3(0.);
    vec3 q=(uProjectNear*vec4(P+nlBias(N,uTexelWorld.x),1.)).xyz;
    float a=nlInner(q);
    vec3 sum=vec3(0.);
    if(a>0.)sum=a*nlForwardTap(uRangeNear,q,N,uProjectNear,uTexelWorld.x);
    if(a<.9999) {
        q=(uProjectMiddle*vec4(P+nlBias(N,uTexelWorld.y),1.)).xyz;
        float b=nlInner(q)*(1.-a);
        if(b>0.)sum+=b*nlForwardTap(uRangeMiddle,q,N,uProjectMiddle,uTexelWorld.y);
        if(a+b<.9999) {
            q=(uProjectFar*vec4(P+nlBias(N,uTexelWorld.z),1.)).xyz;
            float c=nlInner(q)*(1.-a-b);
            if(c>0.)sum+=c*nlForwardTap(uRangeFar,q,N,uProjectFar,uTexelWorld.z);
        }
    }
    return min(sum,vec3(1.-visibility));
}
void nlSlopeExchange(vec3 P,vec3 g,float powder,float occlusion,float visibility,
                     inout vec3 dome,inout vec3 bounce) {
    if(P.y<-.33||P.y>16.)return;
    vec3 q=(uProjectSky*vec4(P,1.)).xyz;
    float field=nlInner(q);
    if(field<=0.)return;
    vec4 low=textureLod(uGroundTransfer,q.xy,.0);
    vec4 wide=textureLod(uGroundTransfer,q.xy,1.26);
    // Reject the projection of a roof onto a porch, or the tops of
    // trees onto their foot. Above a break in slope use the narrower
    // estimate. A free face sees the broader field reflected underneath.
    float d=abs(low.x-P.y);
    float broad=exp(-abs(wide.x-P.y)*4.1);
    vec4 patchInfo=mix(low,wide,.58*broad);
    float close=1.-smoothstep(.073,.527,d);
    float up=sat(g.y);
    float usePatch=close*field*(.164+.836*up);
    float escape=patchInfo.y;
    float exposure=patchInfo.z;
    float interrupted=1.-escape;
    float shelter=occlusion*(1.-.312*interrupted);
    vec3 ambient=vec3(1.)-vec3(.784,.67,.519)*interrupted;
    dome*=mix(vec3(1.),ambient,usePatch);
    // Preserve the directly illuminated walls of a bowl. Only the
    // opposite, unlit faces can receive the broad deposition halo.
    vec3 coldIce=vec3(.714,.823,.971);
    vec3 skyIce=vec3(.624,.793,1.);
    vec3 snow=skyIce*patchInfo.w*(1.-visibility)*powder;
    vec3 key=coldIce*exposure;
    vec3 fieldBounce=uMoonColor*(key+.148*snow);
    vec3 lateral=skyIce*uSkyFill*(.41*interrupted);
    vec3 computed=(fieldBounce+lateral)*shelter;
    // The unresolved part of the lower hemisphere remains the diffuse
    // ambient pedestal, separate from the first resolvable return.
    bounce=mix(bounce,bounce*.41+computed,usePatch);
}
vec3 nlShade(Surface s,vec3 P,vec3 V) {
    vec3 n=normalize(s.N);
    vec3 g=s.Ng;
    float nv=max(.004,dot(n,V));
    float raw=dot(n,uMoon);
    float nl=max(.0,raw);
    float rough=clamp(s.rough,.026,1.);
    float metal=sat(s.metal);
    vec3 f0=mix(s.F0,s.albedo,metal);
    vec3 h=normalize(V+uMoon);
    float nh=sat(dot(h,n));
    float vh=sat(dot(V,h));
    float back=nlFifth(1.-nv);
    float corner=nlFifth(1.-nl);
    float slope=.5+2.*rough*vh*vh;
    float edison=mix(1.,slope,back)*mix(1.,slope,corner);
    float wrap=max(0.,s.wrap);
    float ndl=sat((raw+wrap)/(1.+wrap));
    float visibility=moonShadow(P,g);
    float skyOpening=nlHorizon(P,g);
    float occlusion=sat(s.ao)*mix(.58,1.,skyOpening);
    vec3 moon=uMoonColor*visibility;
    vec3 diffuseMoon=moon*(edison*ndl);
    vec3 throughIce=nlIceScatter(P,g,visibility);
    diffuseMoon+=uMoonColor*throughIce*(ndl*edison);
    vec3 dome=nlDiffuseSky(n)*occlusion;
    float ground=mix(.027,.014,sat(.5+.5*n.y));
    vec3 bounce=vec3(.84,.92,1.)*(ground*occlusion);
    nlSlopeExchange(P,g,s.mantle.x,occlusion,visibility,dome,bounce);
    vec3 transLight=s.trans*s.transColor;
    float rim=pow(max(dot(-V,uMoon),0.),5.);
    float through=sat(-raw)*.48+rim*.3;
    vec3 subsurface=transLight*(through*moon+vec3(.14,.25,.35)*dome);
    NLFlare warm=nlGather(P,n,V,rough,f0);
    vec3 spill=warm.direct+warm.bounce*occlusion;
    vec3 diffuse=(1.-metal)*s.albedo*(dome+diffuseMoon+bounce+spill);
    float fresnelLoss=max(f0.r,max(f0.g,f0.b));
    diffuse*=1.-sat(fresnelLoss)*.43;
    float width=max(rough,.063);
    vec3 first=nlFresnel(f0,vh)*min(32.,nlD(nh,width)*nlMask(nl,nv,width))*nl;
    NLBed bed=nlPoreBed(uMoon,V,g,s.mantle.yzw);
    if(s.mantle.x>0.) {
        vec3 grain=nlPowderDirect(bed,n,h,vh,nl,nv,width,first);
        first=mix(first,grain,s.mantle.x);
    }
    vec3 specDirect=first*moon;
    vec3 r=reflect(-V,n);
    vec3 reflection=sky(r,rough);
    float polished=1.-.58*rough;
    vec3 specSky=mix(f0,vec3(max(.18,1.-rough)),back)*reflection*occlusion*polished;
    vec3 direct=diffuse+specDirect+specSky+subsurface+warm.glint;
    float filmWidth=nlFilterWidth(g,clamp(s.coatRough,.04,1.));
    if(s.coat>.0001) {
        float sheen=clamp(s.coatRough,.04,1.);
        float nC=max(.0,dot(g,uMoon));
        float vC=max(.004,dot(g,V));
        float hC=sat(dot(g,h));
        float fc=.041+.959*nlFifth(1.-vC);
        vec3 clearSky=sky(reflect(-V,g),sheen)*occlusion;
        float body=min(55.,nlD(hC,filmWidth)*nlMask(nC,vC,filmWidth));
        float face=.041+.959*nlFifth(1.-vh);
        vec3 shell=direct*(1.-fc)+fc*clearSky+face*moon*nC*body;
        if(s.mantle.x>0.) {
            vec3 bedCoat=nlSinteredShell(bed,g,h,nC,vC,vh,filmWidth,moon,clearSky,direct);
            shell=mix(shell,bedCoat,s.mantle.x);
        }
        direct=mix(direct,shell,sat(s.coat));
    }
    return direct+s.emissive;
}
`;
