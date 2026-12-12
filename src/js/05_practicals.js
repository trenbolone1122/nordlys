// 01  Every room has its own radiant rectangle and local frame.
// 02  A world-space cluster chooses the practicals illuminating each patch.
// 03  Cast every light, even the distant hamlet, into a stationary atlas.
// 04  Long reflected light columns come from a separate reach-of-river index.
// 05  Tile transforms and padding isolate PCF samples from unrelated lamps.
// 06  Each headlamp stop projects a finite footprint onto the first snow it
//     reaches. Store that diffuse secondary source with the photometric data.
// 07  Integrate the incidence of room light on the actual snow apron under
//     each sill, porch or standard rather than a fixed y = 1.3 m plane.
// 08  A second path from each opening through the screen of actual pickets
//     and wooden steps finds the solid angle of that emitting apron.
// 09  Store first and centred second moments of irradiance. The new source
//     is an elliptical patch with a different orientation at every window.
// 10  Recover the mean landing normal for each vehicle beam. Only the
//     visible side of the bank can illuminate another surface or ice fog.
(() => {
  const {v,uniforms:U}=N;
  const GRID={x:-100,z:-208,step:2.25,width:92,height:189};
  Object.assign(U,{
    uLightGrid:{value:null},uLightAtlas:{value:null},uRiverLink:{value:null},
    uLampDepth:{value:null},uLampCount:{value:0},uLampFoot:{value:0},
    uGrid:{value:new THREE.Vector4(GRID.x,GRID.z,1/GRID.step,1)}
  });
  function table(data,w,h) {
    const t=new THREE.DataTexture(data,w,h,THREE.RGBAFormat,THREE.FloatType);
    t.minFilter=t.magFilter=THREE.NearestFilter;
    t.generateMipmaps=false;
    t.needsUpdate=true;
    return t;
  }
  function reach(l,x,y,z) {
    const dx=x-l.p.x,dy=y-l.p.y,dz=z-l.p.z;
    const d2=dx*dx+dy*dy+dz*dz;
    let energy=l.power;
    if(l.kind==='window'||l.kind==='door') {
      const face=l.dir.x*dx+l.dir.y*dy+l.dir.z*dz;
      energy*=.04+.96*N.smooth(-1.4,1.2,face);
    }
    return energy/(.54+d2);
  }
  function tileGrid(lights) {
    const {x,z,step,width,height}=GRID;
    const cells=Array.from({length:width*height},()=>[]);
    const limit=(i,k)=>Math.min(k-1,Math.max(0,i|0));
    for(const lamp of lights) {
      const r=lamp.range+step*.75;
      const loX=limit((lamp.p.x-x-r)/step,width);
      const hiX=limit((lamp.p.x-x+r)/step,width);
      const loZ=limit((lamp.p.z-z-r)/step,height);
      const hiZ=limit((lamp.p.z-z+r)/step,height);
      for(let j=loZ;j<=hiZ;j++) for(let i=loX;i<=hiX;i++) {
        const cx=x+(i+.5)*step,cz=z+(j+.5)*step;
        if((cx-lamp.p.x)**2+(cz-lamp.p.z)**2>r*r) continue;
        const rank=reach(lamp,cx,2.03,cz);
        cells[j*width+i].push([lamp.id+1,rank]);
      }
    }
    // Never drop the 13th (or 31st) source at a cell boundary. The sphere
    // intersection above includes a whole diagonal so all neighbours agree.
    const capacity=4*Math.max(1,...cells.map(s=>Math.ceil(s.length/4)));
    const pixels=new Float32Array(cells.length*capacity);
    for(let i=0;i<cells.length;i++) {
      const set=cells[i];
      set.sort((a,b)=>b[1]-a[1]);
      for(let j=0;j<set.length;j++) pixels[i*capacity+j]=set[j][0];
    }
    U.uGrid.value.w=capacity/4;
    return table(pixels,width*capacity/4,height);
  }
  function glintGrid(lights) {
    const {z,step,height}=GRID;
    const pixels=new Float32Array(height*20);
    for(let j=0;j<height;j++) {
      const cz=z+(j+.5)*step;
      const x=typeof Land!=='undefined'&&Land.river?Land.river(cz).x:7;
      const set=[];
      for(const lamp of lights) {
        if(lamp.kind==='tail'||lamp.kind==='head') continue;
        const dx=lamp.p.x-x,dz=lamp.p.z-cz;
        if (Math.abs(dz)>98) continue;
        // The film sees upstream. Retain a few downstream lights for strongly
        // turned ripples, but not at the expense of the whole far bank.
        const along=dz>7?.13:1;
        const power=reach(lamp,x,.12,cz);
        const rank=along*Math.sqrt(power)/Math.sqrt(1.+dx*dx*.0006);
        set.push([lamp.id+1,rank]);
      }
      set.sort((a,b)=>b[1]-a[1]);
      for(let k=0;k<Math.min(20,set.length);k++) pixels[j*20+k]=set[k][0];
    }
    return table(pixels,5,height);
  }
  function important(lights) {
    if(!__STAGE__||!N.q.has('routeOnly'))return lights.map(l=>l.id);
    // Comparator only: the smaller atlas used to test the extra projections.
    const selected=new Set();
    // A lamp's front pane is submitted at its original seat. Additional
    // returns within the envelope of this same piece of brass have distinct
    // normals, powers AND depth projections. They are not extra fixtures:
    // they must not unseat the shadow of a different opening down the lane.
    const fixtures=[],doors=[];
    for(const l of lights) {
      if(l.kind!=='window')selected.add(l.id);
      if(l.kind==='door') {
        if(doors.some(d=>d.p.distanceToSquared(l.p)<.26*.26))continue;
        doors.push(l);
      }
      fixtures.push(l);
    }
    // Union rather than a moving six: a cast shadow cannot pop in as the
    // eye passes a threshold. Include two more neighbours for each ranking.
    const lists=[fixtures];
    if(fixtures.length!==lights.length)lists.push([...lights]);
    for(let i=0;i<=720;i++) {
      const eye=N.head(i/12).pos;
      for(const list of lists) {
        list.sort((a,b)=>a.p.distanceToSquared(eye)-b.p.distanceToSquared(eye));
        for(let k=0;k<Math.min(8,list.length);k++)selected.add(list[k].id);
      }
    }
    return [...selected];
  }
  const kinds={window:0,lamp:1,door:2,head:3,tail:4};
  const cols=17, stride=cols*4;
  const lateral=7, downrange=7;
  const samples=lateral*downrange;
  function snowBounce(lamp) {
    // The direct beam follows the actual depth map including grass, ice
    // and skis. Its broad indirect return comes from the first terrain
    // intersection instead of another unshadowed sphere at the reflector.
    if(lamp.kind!=='head'&&lamp.kind!=='tail')return 0.;
    const point=v(),dir=lamp.dir;
    const clearance=d=>{
      point.copy(lamp.p).addScaledVector(dir,d);
      return point.y-Land.height(point.x,point.z);
    };
    let a=.017,b=.061;
    while(b<lamp.range && clearance(b)>0.) {
      a=b;
      b+=.071;
    }
    if(b>=lamp.range)return 0.;
    for(let i=0;i<13;i++) {
      const mid=(a+b)*.5;
      if(clearance(mid)>0.)a=mid;
      else b=mid;
    }
    return (a+b)*.5;
  }
  function landingSlope(lamp,distance) {
    if(distance<.001)return [0,0];
    const point=lamp.p.clone().addScaledVector(lamp.dir,distance);
    // The footprint is much larger than a granular surface cell. Fit the
    // tangent plane with a radial quadrature over the optical footprint so
    // one stray clod cannot redirect all the returning light.
    const radius=Math.sqrt(.042+.036*distance*distance);
    let gx=0,gz=0,norm=0;
    for(let ring=1;ring<=4;ring++) {
      const r=.323*ring*radius;
      const weight=Math.exp(-.114*ring*ring);
      for(let j=0;j<8;j++) {
        const theta=j*Math.PI/8+ring*.345;
        const x=r*Math.cos(theta),z=r*Math.sin(theta);
        const a=Land.height(point.x+x,point.z+z);
        const b=Land.height(point.x-x,point.z-z);
        gx+=(a-b)*x*weight;
        gz+=(a-b)*z*weight;
        norm+=r*r*weight;
      }
    }
    return [gx/norm,gz/norm];
  }
  function illuminatedPatch(lamp,range) {
    // Dominant direction of outgoing diffuse flux striking the fallen snow.
    // Solve for its elevation with lateral samples under the extent of the
    // emitting glass. The empirical footprint in the receiver shader sees
    // the average snow surface, not discontinuous changes under a picket.
    const {p,dir,width,kind}=lamp;
    if(kind==='head'||kind==='tail')return landingSlope(lamp,range);
    const axis=v(dir.x,0,dir.z).normalize();
    const across=kind==='lamp'?v(1,0,0):v(-axis.z,0,axis.x);
    const facing=kind==='lamp'?v(0,0,-1):axis;
    const angle=kind==='lamp'?0:kind==='door'?.591:.717;
    const at=p.clone();
    let drop=p.y-Land.height(p.x,p.z);
    for(let pass=0;pass<3;pass++) {
      let sum=0,w=0;
      for(let k=-2;k<=2;k++)for(let j=-1;j<=1;j++) {
        const opening=width+.276*Math.max(.4,drop);
        const a=angle*drop+.183*j*drop;
        const b=k*.276*opening;
        at.copy(p).addScaledVector(facing,a).addScaledVector(across,b);
        const weight=.28+1./(1.+.436*k*k+.815*j*j);
        w+=weight;
        sum+=weight*(p.y-Land.height(at.x,at.z));
      }
      drop=Math.max(.18,sum/w);
    }
    return [drop,angle*drop];
  }
  function deposit(lamp,drop,apron) {
    if(lamp.kind==='head'||lamp.kind==='tail')return;
    // Quadrature over a fan wide enough for the portion of the cosine lobe
    // that lights a wall return. Near the wall use narrow strips: a single
    // widely spaced sample tends to miss a shallow door recess altogether.
    const {p,dir,width,kind}=lamp;
    const pole=kind==='lamp';
    const normal=pole?v(0,0,-1):v(dir.x,0,dir.z).normalize();
    const x=v(-normal.z,0,normal.x);
    const left=.78*width+(pole?1.31:1.077)*drop;
    const reach=(pole?1.38:1.97)*drop+.24;
    const pt=v();
    const start=lamp.id*samples*4;
    for(let i=0;i<downrange;i++) {
      const map=z=>pole?(2.*z-1.)*reach:.048+reach*z*(.64+.36*z);
      const near=map(i/downrange),far=map((i+1)/downrange);
      const centre=.5*(near+far);
      const spread=left*(pole?1.:.64+.59*centre/reach);
      const da=(far-near)*2.*spread/lateral;
      for(let j=0;j<lateral;j++) {
        const across=spread*(2*(j+.5)/lateral-1);
        pt.copy(p).addScaledVector(normal,centre).addScaledVector(x,across);
        pt.y=Land.height(pt.x,pt.z);
        pt.sub(p);
        const index=start+4*(i*lateral+j);
        // The area here is horizontal. The shader reconstructs a local
        // normal from the neighbourhood before projecting to the source.
        apron.set([pt.x,pt.y,pt.z,da],index);
      }
    }
  }
  const apronShader=N.kernel+N.visibility+N.practicalFunctions+/* glsl */`
    uniform sampler2D uLanding;
    vec4 pointAt(int id,int lateral,int down) {
      int x=clamp(lateral,0,APRON_WIDTH-1);
      int y=clamp(down,0,APRON_DEPTH-1);
      return texelFetch(uLanding,ivec2(y*APRON_WIDTH+x,id),0);
    }
    float angularTransmission(vec3 D,float kind,vec4 axis) {
      float cosine=dot(D,axis.xyz);
      if(kind<.5)return 1.48*smoothstep(0.,.29,cosine)*(.17+.83*sat(cosine));
      if(kind>1.5)return 1.78*smoothstep(-.18,.4,cosine);
      return 1.96*nlLum(nlGlassLantern(D));
    }
    void main() {
      int id=int(gl_FragCoord.y);
      vec4 aperture=nlPracticalData(id,0);
      float kind=nlPracticalData(id,1).w;
      vec4 axis=nlPracticalData(id,2);
      vec4 dims=nlPracticalData(id,8);
      if(kind>2.5||dims.z<=0.) {dst=vec4(0.); return;}
      bool pole=kind>.5&&kind<1.5;
      vec3 Z=pole?vec3(0.,0.,-1.):normalize(vec3(axis.x,0.,axis.z));
      vec3 X=vec3(-Z.z,0.,Z.x);
      float total=0.;
      vec3 centre=vec3(0.);
      vec3 covariance=vec3(0.);
      for(int j=0;j<APRON_DEPTH;j++)for(int i=0;i<APRON_WIDTH;i++) {
        vec4 surface=pointAt(id,i,j);
        vec3 q=surface.xyz;
        vec3 a=pointAt(id,i+1,j).xyz-pointAt(id,i-1,j).xyz;
        vec3 b=pointAt(id,i,j+1).xyz-pointAt(id,i,j-1).xyz;
        vec3 Ng=normalize(cross(a,b));
        if(Ng.y<0.)Ng=-Ng;
        float d2=dot(q,q);
        vec3 D=q*inversesqrt(max(.0001,d2));
        float cosFall=sat(-dot(D,Ng));
        float projected=surface.w*cosFall/max(.38,Ng.y);
        float opening=angularTransmission(D,kind,axis);
        float spread=kind<.5?.29*length(vec2(axis.w,dims.x)):.079;
        float reach=sq(sat(1.-sq(d2/sq(aperture.w))));
        // Fixing the terrestrial aperture is independent of the rotating
        // moon sample. Four *positions* around the footprint test the occlusion
        // of a patch by railings and hedges, not just its centre.
        vec3 P=aperture.xyz+q;
        float ambient=nlLampVisibility(id,P,Ng);
        float canopy=nlLampVisibility(id,P+a*.129,Ng)+nlLampVisibility(id,P-a*.129,Ng);
        canopy+=nlLampVisibility(id,P+b*.113,Ng)+nlLampVisibility(id,P-b*.113,Ng);
        float exposure=.43*ambient+.1425*canopy;
        float energy=opening*projected*reach*exposure/(PI*(d2+.123+sq(spread)));
        float tx=dot(q,X);
        float tz=dot(q,Z);
        centre+=q*energy;
        covariance+=vec3(tx*tx,tz*tz,tx*tz)*energy;
        total+=energy;
      }
      centre/=max(1.e-7,total);
      float x0=dot(centre,X),z0=dot(centre,Z);
      vec3 m=covariance/max(1.e-7,total)-vec3(x0*x0,z0*z0,x0*z0);
      float apertureVar=.013+sq(axis.w)*.048;
      m.xy=max(vec2(.027),m.xy+vec2(apertureVar,.034));
      float geometricMean=sqrt(max(.001,m.x*m.y-m.z*m.z));
      dst=gl_FragCoord.x<1.?vec4(centre,total):vec4(m,geometricMean);
    }
  `;
  function collectAprons(renderer,bank) {
    const rows=N.lights.length;
    if(!rows)return;
    const rt=N.target(2,rows,{type:THREE.FloatType,minFilter:THREE.NearestFilter,
      magFilter:THREE.NearestFilter});
    const patches=table(bank.apron,samples,rows);
    const material=N.pass('irradiated_snow',apronShader,{...U,
      uLanding:{value:patches},uMoonTap:{value:new THREE.Vector2()}},
      {defines:{APRON_WIDTH:lateral,APRON_DEPTH:downrange}});
    const plate=new N.Plate(renderer);
    const data=new Float32Array(8*rows);
    plate.draw(material,rt);
    renderer.readRenderTargetPixels(rt,0,0,2,rows,data);
    for(let i=0;i<rows;i++) {
      const record=data.subarray(i*8,i*8+8);
      if(!record.every(Number.isFinite))throw Error('Non-finite terrestrial emission');
      bank.lines.set(record,i*stride+36);
    }
    U.uLightAtlas.value.needsUpdate=true;
    renderer.setRenderTarget(null);
    patches.dispose();
    material.dispose();
    plate.tri.geometry.dispose();
    rt.dispose();
  }
  function prepareLights(world) {
    const n=N.lights.length;
    U.uLampCount.value=n;
    U.uLightGrid.value=tileGrid(N.lights);
    U.uRiverLink.value=glintGrid(N.lights);
    const lines=new Float32Array(Math.max(1,n)*stride);
    const apron=new Float32Array(Math.max(1,n)*samples*4);
    for(const light of N.lights) {
      const i=light.id*stride;
      const {color,power,dir}=light;
      lines.set([light.p.x,light.p.y,light.p.z,light.range],i);
      lines.set([color.r*power,color.g*power,color.b*power,kinds[light.kind]],i+4);
      lines.set([dir.x,dir.y,dir.z,light.width],i+8);
      lines[i+32]=light.height;
      lines[i+33]=snowBounce(light);
      lines.set(illuminatedPatch(light,lines[i+33]),i+34);
      deposit(light,lines[i+34],apron);
    }
    N.housedSources(world,lines,stride);
    U.uLightAtlas.value=table(lines,cols,Math.max(1,n));
    const ids=important(N.lights);
    return {ids,lines,apron};
  }
  const toUV=new THREE.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);
  function lampCamera(lamp) {
    const pole=lamp.kind==='lamp', oblique=lamp.kind==='door', lowBeam=lamp.kind==='head';
    const angle=pole?151:lowBeam?84:oblique?149:146;
    const camera=new THREE.PerspectiveCamera(angle,1,lowBeam?.046:oblique?.163:.112,lamp.range*1.22);
    const axis=lamp.dir.clone();
    if(pole) axis.set(0,-1,0);
    else if(oblique) axis.y-=.41;
    else if(lamp.kind==='window') axis.y-=.11;
    axis.normalize();
    if(Math.abs(axis.y)>.95) camera.up.set(0,0,-1);
    camera.position.copy(lamp.p);
    // A hollow shade receives light from its whole four-pane burner. Exclude
    // that lantern only from its own atlas tile rather than pushing the point
    // into the shaft where it would project an annulus from the shaft fluting.
    camera.position.addScaledVector(axis,pole?.018:lowBeam?.093:.066);
    camera.lookAt(camera.position.clone().add(axis));
    camera.updateMatrixWorld(true);
    camera.layers.enableAll();
    return camera;
  }
  function bakePracticals(renderer,scene,bank,makeTarget) {
    const {ids,lines}=bank;
    const across=Math.max(1,Math.ceil(Math.sqrt(ids.length)));
    // Keep the original 678 px optical field plus a 2 px stop on every
    // edge. A new row of lamps must not change every existing penumbra.
    const size=N.block?1536:Math.max(6144,682*across);
    if(size>renderer.capabilities.maxTextureSize)throw Error('Lamp field too large '+size);
    const tile=Math.floor(size/across);
    const target=makeTarget(size);
    U.uLampFoot.value=1/size;
    U.uLampDepth.value=target.depthTexture;
    const lanterns=[];
    scene.traverse(o=>{
      if(!/^Iron lamp \d+$/.test(o.name)) return;
      const box=new THREE.Box3().setFromObject(o);
      if(!box.isEmpty()) lanterns.push({o,p:box.getCenter(v())});
    });
    renderer.setRenderTarget(target);
    renderer.clear(true,true,false);
    for (let i=0;i<ids.length;i++) {
      const x=(i%across)*tile+2,y=Math.floor(i/across)*tile+2, span=tile-4;
      const lamp=N.lights[ids[i]];
      const camera=lampCamera(lamp);
      const local=toUV.clone().multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse);
      const offset=lamp.id*stride;
      lines.set([x/size,y/size,span/size,1],offset+12);
      lines.set(local.elements,offset+16);
      target.viewport.set(x,y,span,span);
      target.scissor.set(x,y,span,span);
      target.scissorTest=true;
      renderer.setRenderTarget(target);
      const own=lamp.kind==='lamp' ? lanterns.find(({p})=>
        Math.hypot(p.x-lamp.p.x,p.z-lamp.p.z)<.38)?.o:null;
      const visible=own?.visible;
      if(own) own.visible=false;
      renderer.render(scene,camera);
      if(own) own.visible=visible;
    }
    U.uLightAtlas.value.needsUpdate=true;
    target.viewport.set(0,0,size,size);
    target.scissorTest=false;
    renderer.setRenderTarget(null);
    collectAprons(renderer,bank);
    return target;
  }
  Object.assign(N,{prepareLights,bakePracticals,toUV});
})();
