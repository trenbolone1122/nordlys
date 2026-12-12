// LAND / shared geometric vocabulary. Units here and in the field functions are metres.
// Static chunks are baked once at their maximum on-film resolution. Nothing switches
// meshes, changes topology or reseeds when a camera crosses a tile boundary.
const Land = (() => {
  const clamp = (v,lo,hi) => v < lo ? lo : v > hi ? hi : v;
  const sat = x => x < 0 ? 0 : x > 1 ? 1 : x;
  const mix = (a,b,w) => a + (b - a)*w;
  const smooth = (a,b,x) => {
    const w = sat((x - a)/(b - a));
    return w*w*(3 - 2*w);
  };
  const sq = x => x*x;
  const TAU = Math.PI * 2;
  const v3 = (x=0,y=0,z=0) => new THREE.Vector3(x,y,z);
  const up = () => v3(0,1,0);
  const lerp3 = (a,b,t) => a.clone().lerp(b,t);
  const hash = (x,z,seed=0) => {
    let h = (Math.imul(x,0x9e3779b9) ^ Math.imul(z,0x5f356495) ^ seed) | 0;
    h = Math.imul(h ^ (h >>> 16), 0x21f0aaad);
    h = Math.imul(h ^ (h >>> 15), 0x735a2d97);
    return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
  };
  function dice(seed) {
    let state = seed | 0;
    function draw(lo=0,hi=1) {
      state = (state + 0x6d2b79f5) | 0;
      let p = Math.imul(state ^ (state >>> 15), state | 1);
      p ^= p + Math.imul(p ^ (p >>> 7), p | 61);
      return lo + (hi-lo) * (((p ^ (p >>> 14)) >>> 0)/4294967296);
    }
    draw.i = (lo,hi) => Math.floor(draw(lo,hi+1));
    draw.pick = a => a[draw.i(0,a.length-1)];
    return draw;
  }
  // Signed, C1 lattice. Field derivatives at a shared patch edge agree.
  function noise(x,z,seed=0) {
    const i = Math.floor(x), j = Math.floor(z), a = x-i, b = z-j;
    const u = a*a*(3-2*a), v = b*b*(3-2*b);
    return 2*mix(mix(hash(i,j,seed),hash(i+1,j,seed),u),
      mix(hash(i,j+1,seed),hash(i+1,j+1,seed),u),v)-1;
  }
  function fbm(x,z,octaves=4,seed=0,gain=.48) {
    let weight=1, f=0, norm=0;
    for (let k=0; k<octaves; ++k) {
      f += noise(x,z,seed+k)*weight;
      const a = 1.695*x + 1.117*z + 17.12;
      z = 1.695*z - 1.117*x + 27.71;
      x = a;
      norm += weight;
      weight *= gain;
    }
    return f/norm;
  }
  // Cubic Hermite spline on a nonuniform abscissa; derivatives in world units.
  // Rows are [distance, value, ...], so width and centreline can share knots.
  function curve(keys,x,i=1,sharpness=1) {
    const n = keys.length-1;
    if (x<=keys[0][0]) return keys[0][i];
    if (x>=keys[n][0]) return keys[n][i];
    let lo=0, hi=n;
    while (hi>lo+1) {
      const mid=(lo+hi)>>1;
      if (keys[mid][0]<=x) lo=mid;
      else hi=mid;
    }
    const a=keys[Math.max(0,lo-1)], b=keys[lo], c=keys[hi], d=keys[Math.min(n,hi+1)];
    const dx=c[0]-b[0], t=(x-b[0])/dx, u=1-t;
    const m0=(c[i]-a[i])/(c[0]-a[0]), m1=(d[i]-b[i])/(d[0]-b[0]);
    return b[i]*(1+2*t)*u*u + c[i]*(1+2*u)*t*t +
      sharpness*dx*t*u*(u*m0-t*m1);
  }
  // Broad phase for displacement stamps. A grain need only test the stamps whose
  // support reaches its bin; the insertion order within each bin is deterministic.
  class Stamps {
    constructor(step) {
      this.inv = 1/step;
      this.cells = new Map();
      this.items = [];
      this.empty = [];
    }
    add(item,x,z,rx,rz=rx) {
      this.items.push(item);
      const i0=Math.floor((x-rx)*this.inv), j0=Math.floor((z-rz)*this.inv);
      const i1=Math.floor((x+rx)*this.inv), j1=Math.floor((z+rz)*this.inv);
      for (let j=j0;j<=j1;j++) for (let i=i0;i<=i1;i++) {
        const id=i+65536*j;
        let cell=this.cells.get(id);
        if (cell===undefined) { cell=[]; this.cells.set(id,cell); }
        cell.push(item);
      }
      return item;
    }
    at(x,z) { return this.cells.get(Math.floor(x*this.inv)+65536*Math.floor(z*this.inv)) || this.empty; }
  }
  function grow(buffer,needed) {
    if (buffer.length>=needed) return buffer;
    const next = new buffer.constructor(Math.max(needed,buffer.length*2));
    next.set(buffer);
    return next;
  }
  // Indexed writer, one material per output mesh. Optional four channels are material
  // parameters or field diagnostics, never colours baked from the reference.
  class Geometry {
    constructor(extra=false,initial=512) {
      this.p=new Float32Array(3*initial);
      this.uv=new Float32Array(2*initial);
      this.n=null;
      this.q=extra ? new Float32Array(4*initial) : null;
      this.indices=new Uint32Array(initial*6);
      this.count=0;
      this.ni=0;
    }
    vertex(x,y,z,u=0,v=0,a=0,b=0,c=0,d=0) {
      const n=this.count++;
      if (this.p.length<(n+1)*3) {
        this.p=grow(this.p,(n+1)*3);
        this.uv=grow(this.uv,(n+1)*2);
        if (this.q) this.q=grow(this.q,(n+1)*4);
        if (this.n) this.n=grow(this.n,(n+1)*3);
      }
      this.p[n*3]=x; this.p[n*3+1]=y; this.p[n*3+2]=z;
      this.uv[n*2]=u; this.uv[n*2+1]=v;
      if (this.q) {
        this.q[n*4]=a; this.q[n*4+1]=b; this.q[n*4+2]=c; this.q[n*4+3]=d;
      }
      return n;
    }
    point(P,u=0,v=0,a=0,b=0,c=0,d=0) {
      return this.vertex(P.x,P.y,P.z,u,v,a,b,c,d);
    }
    normal(i,x,y,z) {
      if (!this.n) this.n=new Float32Array(this.p.length);
      const inv=1/(Math.sqrt(x*x+y*y+z*z)||1);
      this.n[i*3]=x*inv; this.n[i*3+1]=y*inv; this.n[i*3+2]=z*inv;
    }
    tri(a,b,c,flip=false) {
      if (this.indices.length<this.ni+3) this.indices=grow(this.indices,this.ni+3);
      this.indices[this.ni++]=a;
      this.indices[this.ni++]=flip ? c : b;
      this.indices[this.ni++]=flip ? b : c;
    }
    quad(a,b,c,d,flip=false) {
      this.tri(a,b,d,flip); this.tri(b,c,d,flip);
    }
    // Connect two loops, winding in increasing angular direction first.
    strip(a,b,segments,flip=false,closed=true) {
      for (let i=0;i<segments;i++) {
        const j=closed && i===segments-1 ? 0 : i+1;
        this.quad(a+i,a+j,b+j,b+i,flip);
      }
    }
    // The circumferential UV of a swept stem jumps from one to zero. Pin its
    // angle normals together across the duplicated longitudinal cut.
    stitch(a,b) {
      if(!this.twins) this.twins=[];
      this.twins.push(3*a,3*b);
    }
    output() {
      if (!this.ni) return null;
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.BufferAttribute(this.p.slice(0,this.count*3),3));
      geo.setAttribute('uv',new THREE.BufferAttribute(this.uv.slice(0,this.count*2),2));
      if (this.q) geo.setAttribute('landData',new THREE.BufferAttribute(this.q.slice(0,this.count*4),4));
      geo.setIndex(new THREE.BufferAttribute(this.count<65535 ?
        new Uint16Array(this.indices.subarray(0,this.ni)) : this.indices.slice(0,this.ni),1));
      if (this.n) geo.setAttribute('normal',new THREE.BufferAttribute(this.n.slice(0,this.count*3),3));
      else geo.computeVertexNormals();
      if(this.twins) {
        const n=geo.attributes.normal.array;
        for(let i=0;i<this.twins.length;i+=2) {
          const a=this.twins[i],b=this.twins[i+1];
          const x=n[a]+n[b],y=n[a+1]+n[b+1],z=n[a+2]+n[b+2];
          const inv=1/(Math.sqrt(x*x+y*y+z*z)||1);
          n[a]=n[b]=x*inv; n[a+1]=n[b+1]=y*inv; n[a+2]=n[b+2]=z*inv;
        }
      }
      geo.computeBoundingSphere();
      return geo;
    }
    send(group,material,name) {
      const geo=this.output();
      if (!geo) return null;
      const mesh=new THREE.Mesh(geo,material);
      mesh.name=name;
      group.add(mesh);
      return mesh;
    }
  }
  class Tiles {
    constructor(size=16) { this.size=size; this.bins = new Map(); }
    get(x,z,kind,extra=false) {
      const label=kind+':'+Math.floor(x/this.size)+':'+Math.floor(z/this.size);
      let bin=this.bins.get(label);
      if (bin===undefined) {
        bin={kind,baker:new Geometry(extra)};
        this.bins.set(label,bin);
      }
      return bin.baker;
    }
    finish(group,materials) {
      for (const [name,bin] of this.bins) {
        if (!bin.baker.ni) continue;
        if (!materials[bin.kind]) throw Error('Missing land material '+bin.kind);
        bin.baker.send(group,materials[bin.kind],name);
      }
      this.bins.clear();
    }
  }
  // Closed shell. Positive angle around +Y runs towards -Z; bottom-to-top
  // rings therefore give an outward winding. Rotations operate in local space.
  function pebble(g,x,y,z,rx,ry,rz,seed=0,radial=8,rows=5,yaw=0,warp=.085) {
    const cy=Math.cos(yaw), sy=Math.sin(yaw);
    let prev;
    for (let j=0;j<=rows;j++) {
      const t=j/rows, a=(t-.5)*Math.PI, f=Math.max(.002,Math.cos(a));
      const row=g.count;
      for (let i=0;i<radial;i++) {
        const theta=TAU*i/radial, u=f*Math.cos(theta), v=-f*Math.sin(theta);
        const k=1+warp*noise(u*2.12+t,v*2.12+t*4,seed);
        const X=u*rx*k, Z=v*rz*k;
        g.vertex(x+X*cy+Z*sy,y+ry*Math.sin(a)*k,z+Z*cy-X*sy,i/radial,t);
      }
      if (j) g.strip(prev,row,radial);
      if (j===0||j===rows)for(let i=1;i<radial-1;i++)g.tri(row,row+i,row+i+1,!j);
      prev=row;
    }
  }
  // Swept tapered tube, parallel-transported across its joints. No crossed planes,
  // no disjoint cylinders at bends. Local UV.y tracks arc length, not node number.
  function limb(g,nodes,radii,sides=5,phase=0,data=null,cap=true) {
    let along=0, side, prev;
    const normal=v3(), radial=v3();
    for (let j=0;j<nodes.length;j++) {
      const p=nodes[j], r=radii[j];
      const dir=normal.subVectors(nodes[Math.min(nodes.length-1,j+1)],nodes[Math.max(0,j-1)]).normalize();
      if (!j) {
        side=Math.abs(dir.y)>.86 ? v3(0,0,-1) : up();
        side.cross(dir).normalize();
      } else {
        along+=p.distanceTo(nodes[j-1]);
        side.addScaledVector(dir,-side.dot(dir)).normalize();
      }
      const orth=radial.crossVectors(dir,side);
      const row=g.count;
      const q=data && data(j,along,r);
      for (let i=0;i<sides;i++) {
        const a=TAU*i/sides+phase, c=r*Math.cos(a), s=r*Math.sin(a);
        const x=p.x+c*side.x+s*orth.x, y=p.y+c*side.y+s*orth.y, z=p.z+c*side.z+s*orth.z;
        if (q) g.vertex(x,y,z,i/sides,along,q[0],q[1],q[2],q[3]);
        else g.vertex(x,y,z,i/sides,along);
      }
      if (j) g.strip(prev,row,sides);
      if (cap && (!j || j===nodes.length-1))
        for (let i=1;i<sides-1;i++) g.tri(row,row+i,row+i+1,!j);
      prev=row;
    }
  }
  return {clamp,sat,mix,smooth,sq,TAU,v3,up,lerp3,hash,dice,noise,fbm,curve,
    Stamps,Geometry,Tiles,pebble,limb};
})();
