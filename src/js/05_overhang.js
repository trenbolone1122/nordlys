// Light reflected by the inside of the porch, before it reaches the snow.
// 1. Intersect an equal-solid-angle set of directions from each mounted lens
//    with the actual canopy, rafters, wall, brackets, trim, steps and door.
// 2. Attribute intercepted flux to the frontmost material and its paint.
// 3. Resolve two secondary apertures: the soffit and the reveals underneath.
// 4. Integrate position, normal, projected area, spread and coloured yield.
// 5. The receiver in 03_light evaluates the finite contact and horizon terms.
//
// Only the lampholders and architecture are stationary. The survey is world
// space and unscreened by the audience's eye. No camera pose enters it.
(() => {
  const {v}=N;
  const rise=2.47, radius=2.81;
  const RGB=x=>{
    const u=x/255;
    return u<.04045?u/12.92:Math.pow((u+.055)/1.055,2.4);
  };
  const tones=Array.from({length:256},(_,i)=>RGB(i));
  function houses(world) {
    const shapes=[];
    for(const {object:o} of world.items) {
      if(!/^House .* \/ (wood|roof|brick|masonry|iron|stone|snow)$/.test(o.name))continue;
      const g=o.geometry;
      if(!g?.index||!g?.attributes?.position)continue;
      o.updateWorldMatrix(true,false);
      if(!g.boundingBox)g.computeBoundingBox();
      const box=g.boundingBox.clone().applyMatrix4(o.matrixWorld);
      const type=o.name.split(' / ').at(-1);
      const gain=type==='wood'?.84:type==='roof'?.53:type==='iron'?.18:.64;
      shapes.push({box,m:o.matrixWorld,g,gain});
    }
    return shapes;
  }
  function survey(p,shapes) {
    const facets=[];
    const a=v(),b=v(),c=v(),n=v();
    for(const {box,m,g,gain} of shapes) {
      if(box.distanceToPoint(p)>radius)continue;
      const pos=g.attributes.position;
      const code=g.attributes.aInk?.array;
      const index=g.index.array;
      const local=q=>q.applyMatrix4(m).sub(p);
      for(let k=0;k<index.length;k+=3) {
        const i=index[k];
        local(a.fromBufferAttribute(pos,i));
        local(b.fromBufferAttribute(pos,index[k+1]));
        local(c.fromBufferAttribute(pos,index[k+2]));
        // Clipping the box of a triangle, not its centre, preserves the long
        // soffit boards which run right across the edge of the survey.
        if(Math.max(a.y,b.y,c.y)<-.37||Math.min(a.y,b.y,c.y)>rise)continue;
        if(Math.max(a.x,b.x,c.x)<-radius||Math.min(a.x,b.x,c.x)>radius)continue;
        if(Math.max(a.z,b.z,c.z)<-radius||Math.min(a.z,b.z,c.z)>radius)continue;
        b.sub(a);
        c.sub(a);
        n.crossVectors(b,c);
        const mag=n.length();
        if(mag<1e-8)continue;
        n.multiplyScalar(1/mag);
        const j=3*i;
        const r=code?tones[code[j]]*gain:.824;
        const g0=code?tones[code[j+1]]*gain:.869;
        const bl=code?tones[code[j+2]]*gain:.937;
        if(n.dot(a)>0)n.negate();
        // Store edges rather than three vertices. Rays below need only
        // barycentrics and the oriented normal, no minimum-sized proxy box.
        facets.push({x:a.x,y:a.y,z:a.z,ax:b.x,ay:b.y,az:b.z,
          bx:c.x,by:c.y,bz:c.z,nx:n.x,ny:n.y,nz:n.z,r,g:g0,b:bl});
      }
    }
    return facets;
  }
  function intercept(facets,d,ray) {
    const {x,y,z}=d;
    let near=radius,face;
    for(let j=0;j<facets.length;j++) {
      const f=facets[j];
      const px=y*f.bz-z*f.by,py=z*f.bx-x*f.bz,pz=x*f.by-y*f.bx;
      const det=f.ax*px+f.ay*py+f.az*pz;
      if(Math.abs(det)<1.e-11)continue;
      const u=-(f.x*px+f.y*py+f.z*pz)/det;
      if(u<0||u>1)continue;
      const qx=f.z*f.ay-f.y*f.az,qy=f.x*f.az-f.z*f.ax,qz=f.y*f.ax-f.x*f.ay;
      const b=(x*qx+y*qy+z*qz)/det;
      if(b<0||u+b>1)continue;
      const t=(f.bx*qx+f.by*qy+f.bz*qz)/det;
      // Begin outside the glass and metal cup of this burner.
      if(t<.178||t>=near)continue;
      near=t;
      face=f;
    }
    if(!face)return false;
    ray.normal.set(face.nx,face.ny,face.nz);
    ray.eta.set(face.r,face.g,face.b);
    ray.point.copy(d).multiplyScalar(near);
    return true;
  }
  class Opening {
    constructor() {
      this.first=v();this.colour=v();this.normal=v();
      this.weight=0;this.area=0;this.radius2=0;
    }
    add(ray,omega,pass,slant) {
      const {point,normal,eta}=ray;
      const luma=.2126*eta.x+.7152*eta.y+.0722*eta.z;
      const energy=omega*pass;
      const w=energy*luma;
      this.colour.addScaledVector(eta,energy);
      this.normal.addScaledVector(normal,w);
      this.first.addScaledVector(point,w);
      this.radius2+=point.lengthSq()*w;
      this.weight+=w;
      this.area+=point.lengthSq()*omega/Math.max(.24,slant);
    }
    close(lines,index) {
      if(this.weight<1.e-6)return;
      this.first.multiplyScalar(1/this.weight);
      const coherence=Math.min(1,this.normal.length()/this.weight);
      const variance=Math.max(.009,this.radius2/this.weight-this.first.lengthSq());
      const shape=Math.sqrt(variance*this.area/Math.PI);
      this.normal.normalize();
      this.first.toArray(lines,index);
      lines[index+3]=.041+.41*shape+.63*variance;
      this.normal.toArray(lines,index+4);
      lines[index+7]=coherence;
      this.colour.multiplyScalar(1/Math.PI).toArray(lines,index+8);
      lines[index+11]=this.area;
    }
  }
  function sample(lamp,facets,lines,index) {
    const aperture={normal:v(),point:v(),eta:v()};
    const count=341,d=v();
    const roof=new Opening(),wall=new Opening();
    // The wick is wider than the tiny clear gap in the opaque upper cap.
    // Upward angles through the tapered frosted glass are still available.
    for(let i=0;i<count;i++) {
      const y=(i+.5)*1.296/count-.296;
      const r=Math.sqrt(1-y*y);
      const phi=i*2.399963229728653;
      d.set(r*Math.sin(phi),y,r*Math.cos(phi));
      const facing=lamp.dir.dot(d);
      const opening=.32+.68*Math.max(0,facing);
      const rib=.871+.129*Math.cos(4*phi);
      const cap=1-.794*N.smooth(.49,.978,y);
      const transmission=opening*rib*cap;
      if(!intercept(facets,d,aperture))continue;
      const slant=Math.max(0,-aperture.normal.dot(d));
      const range=aperture.point.lengthSq();
      const spread=range/(range+.068);
      const pass=transmission*spread*(1.279+.428*slant);
      const receiver=aperture.normal.y<-.327?roof:wall;
      receiver.add(aperture,1.296*N.tau/count,pass,slant);
    }
    roof.close(lines,index);
    wall.close(lines,index+12);
  }
  N.housedSources=(world,lines,stride)=>{
    const shapes=houses(world);
    for(const l of N.lights) {
      if(l.kind!=='door')continue;
      const facets=survey(l.p,shapes);
      sample(l,facets,lines,l.id*stride+44);
    }
  };
})();
