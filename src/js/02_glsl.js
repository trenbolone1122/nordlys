// Shared numerics. Noise is a continuous lattice in object or world units. At the
// edge of camera coverage there is no reset of a tile's seed, orientation or scale.
N.kernel = /* glsl */`
precision highp float;
precision highp int;
precision highp sampler2D;
precision highp sampler2DShadow;
uniform mat4 viewMatrix;
uniform mat4 projectionMatrix;
uniform vec3 cameraPosition;
uniform float uTime;
uniform vec2 uRes;
uniform vec3 uMoon;
uniform vec3 uMoonCentre;
uniform vec3 uMoonColor;
uniform vec3 uSkyFill;
uniform vec3 uSkyRay;
uniform vec2 uMoonTap;
uniform vec2 uChordPhase;
uniform float uAtmosGain;
uniform float uLunarRadius;
const float PI = 3.141592653589793;
const float TAU = 6.283185307179586;

float sat(float x) { return clamp(x,0.,1.); }
float sq(float x) { return x*x; }
float nlLum(vec3 x) { return dot(x,vec3(.2126,.7152,.0722)); }
float nlFifth(float x) { return x*x*x*x*x; }
vec3 linearRGB(vec3 rgb) {
    vec3 nonlinear = pow(max(vec3(0.),(rgb+.055)/1.055),vec3(2.4));
    return mix(nonlinear,rgb/12.92,lessThan(rgb,vec3(.04045)));
}
vec3 nlSigmoid(vec3 value) {
    return value/max(vec3(1.e-6),vec3(1.)+value);
}
float hash12(vec2 p) {
    vec3 a = fract(vec3(p.xyx)*vec3(.1031,.1037,.0973));
    a += dot(a,a.zxy+31.8329);
    return fract((a.x+a.z)*a.y);
}
float hash13(vec3 p) {
    vec3 a = fract(p*vec3(.11369,.13787,.11731));
    a += dot(a,a.zyx+19.271);
    return fract((a.y+a.z)*a.x);
}
vec2 nlHash22(vec2 p) {
    vec3 a = fract(vec3(p.xyx)*vec3(.1031,.1037,.0973));
    a += dot(a,a.yzx+35.618);
    return fract((a.xy+a.yz)*a.zx);
}
float nlNoise2(vec2 x) {
    vec2 c = floor(x);
    vec2 r = fract(x);
    vec2 u = r*r*(3.-2.*r);
    float q0 = hash12(c);
    float q1 = hash12(c+vec2(1.,0.));
    float q2 = hash12(c+vec2(0.,1.));
    float q3 = hash12(c+vec2(1.));
    return mix(mix(q0,q1,u.x),mix(q2,q3,u.x),u.y);
}
float nlNoise3(vec3 x) {
    vec3 c = floor(x);
    vec3 r = fract(x);
    vec3 u = r*r*(3.-2.*r);
    vec2 axis = c.xy+vec2(19.,71.)*c.z;
    float a = mix(hash12(axis),hash12(axis+vec2(1.,0.)),u.x);
    float b = mix(hash12(axis+vec2(0.,1.)),hash12(axis+vec2(1.)),u.x);
    axis += vec2(19.,71.);
    float d = mix(hash12(axis),hash12(axis+vec2(1.,0.)),u.x);
    float e = mix(hash12(axis+vec2(0.,1.)),hash12(axis+vec2(1.)),u.x);
    return mix(mix(a,b,u.y),mix(d,e,u.y),u.z);
}
#define noise2 nlNoise2
#define noise3 nlNoise3
float fbm2(vec2 p) {
    const mat2 turn = mat2(1.64,1.237,-1.237,1.64);
    float v = noise2(p)*.51;
    p = turn*p+16.12;
    v += noise2(p)*.26;
    p = turn*p+7.31;
    v += noise2(p)*.135;
    p = turn*p+19.9;
    return v+noise2(p)*.095;
}
float fbm3(vec3 p) {
    const mat3 turn = mat3(0.,.8,.6,-.8,.36,-.48,-.6,-.48,.64);
    float v = noise3(p)*.53;
    p = turn*p*2.05+19.6;
    v += noise3(p)*.26;
    p = turn*p*2.01-32.3;
    v += noise3(p)*.133;
    p = turn*p*2.07+9.754;
    return v+noise3(p)*.077;
}
`;

// Equal-angle environment. The atlas is emitted at altitude by 70_aurora,
// then convolved at frame time for rough lobes and the hemispherical fill.
N.skyAngles = /* glsl */`
uniform sampler2D uSkyMap;
vec2 nlEnvUV(vec3 w) {
    float az = atan(w.x,-w.z);
    float alt = asin(clamp(w.y,-1.,1.));
    float x=.5+atan(2.05*sin(.5*az),max(.000001,cos(.5*az)))/PI;
    float y=(sqrt(max(0.,.7569+3.283185308*(alt+.12)))-.87)/1.641592654;
    return vec2(x,y);
}
`;
N.environment = N.skyAngles+/* glsl */`
uniform sampler2D uSkyProbe;
uniform sampler2D uRefract;
vec3 sky(vec3 dir,float rough) {
    vec2 uv = nlEnvUV(dir);
    float lod = log2(1.+rough*rough*343.);
    vec3 air = textureLod(uSkyMap,uv,lod).rgb;
    vec3 snowBounce = uSkyFill*vec3(1.13,1.11,1.04);
    float under = 1.-smoothstep(-.13,.01,dir.y);
    return mix(air,snowBounce,under);
}
float nlMoonCoord(vec3 w,out vec2 q) {
    vec3 tangent = normalize(cross(uMoonCentre,vec3(0.,1.,0.)));
    vec3 north = cross(tangent,uMoonCentre);
    vec3 axis = w-uMoonCentre;
    q = vec2(dot(axis,tangent),dot(axis,north))/uLunarRadius;
    return length(axis)/uLunarRadius;
}
`+N.lunar+/* glsl */`
vec3 atmos(vec3 c,vec3 p) {
    // Haze in the valley stays low. Much less atmosphere crosses the tip of
    // the ridge than its talus even though the two points are equally distant.
    vec3 eye = p-cameraPosition;
    float d = max(length(eye),.01);
    vec3 ray = eye/d;
    float h = max(0.,p.y-3.);
    float low = exp(-.0029*h);
    float veil = 1.-exp(-.000091*max(d-13.,0.)*(.62+.71*low));
    float coldPool = (1.-exp(-.0039*max(d-22.,0.)))*.097*exp(-.059*h);
    float forward = pow(max(0.,dot(ray,uMoonCentre)),24.);
    vec3 horizon = vec3(.105,.142,.194)*uAtmosGain;
    vec3 mist = horizon + forward*vec3(.058,.068,.079);
    vec3 mixed = mix(c,mist,veil);
    return mix(mixed,horizon*1.22,coldPool);
}
`;

N.surfaceDef = /* glsl */`
struct Surface {
    vec3 albedo;
    vec3 N;
    vec3 Ng;
    vec3 F0;
    vec3 emissive;
    vec3 transColor;
    // Granular material is not a continuous dielectric. Distinguish a
    // mantle, mechanical compaction, melt glaze and prevailing wind crust.
    vec4 mantle;
    float rough;
    float metal;
    float coat;
    float coatRough;
    float ao;
    float trans;
    float wrap;
    float alpha;
};
Surface nlPlain(vec3 n) {
    Surface s;
    s.N=n;
    s.Ng=n;
    s.albedo=vec3(.46);
    s.F0=vec3(.04);
    s.emissive=vec3(0.);
    s.transColor=vec3(1.);
    s.mantle=vec4(0.);
    s.rough=.65;
    s.metal=0.;
    s.coat=0.;
    s.coatRough=.12;
    s.ao=1.;
    s.trans=0.;
    s.wrap=0.;
    s.alpha=1.;
    return s;
}
`;
