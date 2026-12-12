// Raw GLSL ES 3.00 only. Geometry and passes are deliberately decoupled: a
// deformed twig submits the same transform to camera and depth projections.
(() => {
  const tags=new WeakMap(), variants=new WeakMap();
  function raw(name,vs,fs,uniforms={},options={}) {
    const mat=new THREE.RawShaderMaterial({
      name:name.replace(/[^a-zA-Z0-9_]/g,'_'),
      glslVersion:THREE.GLSL3,uniforms,vertexShader:vs,fragmentShader:fs,...options
    });
    mat.toneMapped=false;
    return mat;
  }
  const vertexInterface=/* glsl */`
    uniform mat4 modelMatrix;
    in vec3 position;
    in vec3 normal;
    in vec2 uv;
    #ifdef USE_INSTANCING
      in mat4 instanceMatrix;
      #ifdef USE_INSTANCING_COLOR
        in vec3 instanceColor;
      #endif
    #endif
  `;
  const unprojected=/* glsl */`
    varying vec3 vP;
    varying vec3 vN;
    varying vec3 vObj;
    varying vec2 vUv;
  `;
  const depthOnly=/* glsl */`
    precision highp float;
    layout(location=0) out vec4 nlDepth;
    void main() {
      // Signed distance from the centre of the moon section. A small R16F
      // moment is accurate around the receivers, not just around the light.
      // R remains the front range used by the extended lunar pupil.
      // G+A retain the opaque range when the hoar pass subsequently
      // advances the front on an ice needle. Two separately quantised
      // components resolve the support twig even across the NE section.
      float d=gl_FragCoord.z*619.9-309.9;
      float coarse=floor(4.*d)*.25;
      nlDepth=vec4(d,coarse,0.,d-coarse);
    }
  `;
  const buildVertex=(o,streams)=>N.kernel+vertexInterface+streams.replace(/\bvarying\b/g,'out')+
    '\n'+(o.vertexPars||'').replace(/\battribute\b/g,'in')+'\n'+/* glsl */`
    void main() {
      mat4 M=modelMatrix;
      #ifdef USE_INSTANCING
        M=M*instanceMatrix;
      #endif
      vec3 p=position;
      vec3 n=normal;
      vUv=uv;
      ${o.vertex||''}
      vec4 wp=M*vec4(p,1.);
      vec3 lengths=vec3(dot(M[0].xyz,M[0].xyz),dot(M[1].xyz,M[1].xyz),dot(M[2].xyz,M[2].xyz));
      vec3 wn=mat3(M)*(n/max(lengths,vec3(1.e-18)));
      ${o.vertexWorld||''}
      vP=wp.xyz;
      vN=wn;
      vObj=p;
      gl_Position=projectionMatrix*viewMatrix*wp;
    }
  `;
  function mat(o={}) {
    const name=o.name||'Unnamed';
    if(__STAGE__&&N.q.has('clay')) {
      const ice=/Icicle|ice/.test(name),river=/water/.test(name);
      const snow=/powder|mantle/.test(name),building=/Structure/.test(name);
      const diffuse=ice?.62:river?.032:snow?.76:building?.28:.37;
      const light=/emitter/.test(name)?.87:0;
      o={...o,fragmentPars:'',unlit:false,final:'',
        surface:'s.albedo=vec3('+diffuse.toFixed(3)+');s.emissive=vec3('+light.toFixed(3)+');'};
    }
    const streams=unprojected+(o.varyings||'')+'\n';
    const sharesPupil=!o.unlit&&/\bmoonShadow\s*\(/.test([o.fragmentPars,o.surface,o.final].join('\n'));
    const spec={...N.uniforms,...o.uniforms};
    const vs=buildVertex(o,streams);
    const fs=N.kernel+N.environment+N.surfaceDef+N.visibility+N.practicalFunctions+N.lighting+
      streams.replace(/\bvarying\b/g,'in')+'\n'+(o.fragmentPars||'')+'\n'+/* glsl */`
      layout(location=0) out vec4 nlFrame;
      void surface(inout Surface s,vec3 P,vec3 V) {
        ${o.surface||''}
      }
      void main() {
        vec3 P=vP;
        vec3 V=normalize(cameraPosition-P);
        vec3 ng=normalize(vN);
        ${o.side===THREE.DoubleSide?'if(!gl_FrontFacing) ng=-ng;':''}
        #ifdef NL_SHARED_PUPIL
          nlPrimePupil(P,ng);
        #endif
        Surface s=nlPlain(ng);
        surface(s,P,V);
        vec3 col=${o.unlit?'s.emissive':'nlShade(s,P,V)'};
        ${o.final||''}
        ${o.haze===false?'':'col=atmos(col,P);'}
        float viewDepth=-(viewMatrix*vec4(P,1.)).z;
        nlFrame=vec4(clamp(col,vec3(0.),vec3(1024.)),${o.transparent?'sat(s.alpha)':'viewDepth'});
      }
    `;
    const shared={
      side:o.side??THREE.FrontSide,
      defines:{...o.defines,...(sharesPupil?{NL_SHARED_PUPIL:1}:{})},
      transparent:!!o.transparent,
      depthTest:o.depthTest??true,
      depthWrite:o.depthWrite??!o.transparent
    };
    const ink=raw(name,vs,fs,spec,shared);
    if(o.transparent) {
      ink.blending=THREE.CustomBlending;
      ink.blendEquation=THREE.AddEquation;
      ink.blendSrc=o.additive?THREE.OneFactor:THREE.SrcAlphaFactor;
      ink.blendDst=o.additive?THREE.OneFactor:THREE.OneMinusSrcAlphaFactor;
      // Keep metric distance in destination alpha through refractive air.
      ink.blendSrcAlpha=THREE.ZeroFactor;
      ink.blendDstAlpha=THREE.OneFactor;
    }
    const shadow=(o.cast??!(o.transparent||o.refract))?
      raw(name+'_occluder',vs,depthOnly,spec,{
        colorWrite:true,side:o.shadowSide??shared.side,defines:shared.defines
      }):null;
    const layer=o.transparent?2:o.refract?1:0;
    tags.set(ink,{shadow,layer});
    return ink;
  }
  function variant(mat,col) {
    if(!mat) return null;
    let pair=variants.get(mat);
    if(!pair) variants.set(mat,pair=[]);
    const which=col?1:0;
    if(pair[which]) return pair[which];
    // Preserve live uniform references. A deep material clone would freeze the
    // clock and shadow bindings before the first exposure.
    const clone=raw(mat.name+'_instances',mat.vertexShader,mat.fragmentShader,mat.uniforms,{
      defines:{...mat.defines,USE_INSTANCING:1,...(col?{USE_INSTANCING_COLOR:1}:{})},
      side:mat.side,transparent:mat.transparent,colorWrite:mat.colorWrite,
      depthWrite:mat.depthWrite,depthTest:mat.depthTest,depthFunc:mat.depthFunc,
      blending:mat.blending,blendEquation:mat.blendEquation,blendSrc:mat.blendSrc,
      blendDst:mat.blendDst,blendSrcAlpha:mat.blendSrcAlpha,
      blendDstAlpha:mat.blendDstAlpha,polygonOffset:mat.polygonOffset,
      polygonOffsetFactor:mat.polygonOffsetFactor,polygonOffsetUnits:mat.polygonOffsetUnits
    });
    clone.userData=mat.userData;
    const t=tags.get(mat);
    if(t) tags.set(clone,{layer:t.layer,shadow:variant(t.shadow,col)});
    pair[which]=clone;
    return clone;
  }
  function prepare(scene) {
    const drawables=[];
    scene.updateMatrixWorld(true);
    function visit(o,dynamic,noShadow) {
      const moving=dynamic||o.userData.dynamic===true;
      const hidden=noShadow||o.userData.cast===false;
      if(o.isMesh||o.isPoints||o.isLine) {
        if(!o.material?.isRawShaderMaterial) throw Error('Non-procedural draw '+o.name);
        if(o.isInstancedMesh) o.material=variant(o.material,!!o.instanceColor);
        const t=tags.get(o.material);
        if(t) o.layers.set(t.layer);
        const shadow=(!hidden&&!moving&&t)?t.shadow:null;
        const loose=o.userData.lunarDebris&&t?t.shadow:null;
        drawables.push({object:o,original:o.material,shadow,loose});
      }
      for(const c of o.children) visit(c,moving,hidden);
    }
    visit(scene,false,false);
    return drawables;
  }
  function depthBatch(drawables,draw) {
    for (const item of drawables) {
      const o=item.object;
      item.live=o.visible;
      if (item.shadow) o.material=item.shadow;
      else o.visible=false;
    }
    try {draw();}
    finally {
      for(const item of drawables) {
        item.object.material=item.original;
        item.object.visible=item.live;
      }
    }
  }
  // Each subframe first establishes the actual frontmost opaque depth. In
  // a forest it is common to meet all of house, paint, snow, tree and grass
  // along the same sightline. The shaded pass keeps its original stable order
  // (important at common edges); the depth unit rejects the genuinely hidden
  // fragments before invoking hundreds of optical and spectral layers.
  class DepthOfEye {
    constructor(items) {
      const shaders=new Map();
      this.tiles=[];
      for(const {object:o,original:m} of items) {
        if(!o.layers.isEnabled(0)||!m.depthWrite||!m.depthTest)continue;
        if(m.transparent||m.polygonOffset||m.depthFunc!==THREE.LessEqualDepth)continue;
        // Fragment cuts in the combed fibres and the inspection views must
        // go through the ordinary shader; never prime with the uncut solid.
        if(/\b(discard|gl_FragDepth)\b/.test(m.fragmentShader))continue;
        if(!shaders.has(m))shaders.set(m,raw('primed_'+m.name,
            m.vertexShader,'precision highp float; void main(){}',m.uniforms,{
              defines:m.defines,side:m.side,colorWrite:false
            }));
        this.tiles.push({o,ink:m,primary:shaders.get(m)});
      }
    }
    prepare(r,scene,eye) {
      if(__STAGE__&&N.q.has('ordinaryDepth'))return;
      for(const tile of this.tiles) {
        const {o,primary,ink}=tile;
        if(o.material!==ink||!o.layers.isEnabled(0))continue;
        o.layers.enable(8);
        o.material=primary;
      }
      eye.layers.set(8);
      r.render(scene,eye);
      for(const tile of this.tiles) {
        const {o,ink}=tile;
        if(!o.layers.isEnabled(8))continue;
        o.layers.disable(8);
        o.material=ink;
      }
    }
  }
  Object.assign(N,{mat,raw,prepare,depthBatch,DepthOfEye});
})();
