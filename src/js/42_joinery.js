// The joiner's bench. Right-handed rigid frames, one indexed mesh per actual
// material and site. Cut coordinates stay with the timber through every rotation:
// crosscut ends, knots, worn arrises and tool marks therefore agree at corners.
Object.assign(Built, (() => {
  const {turn,clamp,lerp,salt,v}=Built;
  const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  const mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
  const mad=(a,b,k)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const len=a=>Math.sqrt(dot(a,a));
  const unit=a=>mul(a,1/(len(a)||1));
  const mid=(a,b)=>mul(add(a,b),.5);
  const interp=(a,b,t)=>mad(a,sub(b,a),t);
  const X=[1,0,0], Y=[0,1,0], Z=[0,0,1], O=[0,0,0];
  // Local parameters shared between parts, never mutable shader state.
  function finish(ink=0xffffff,role=0,wear=.35,origin=0,gain=0,seed=0) {
    return {ink,role,wear,origin,gain,seed};
  }
  const plain=finish();
  const keyToSeed=(i,k)=>.001+(salt(i+Math.imul(k+1,12347))&0x7fffff)/16384;
  const sign=(i,j)=>(i&(1<<j))?1:-1;
  function bigger(a) {
    const b=new a.constructor(a.length*2);
    b.set(a);
    return b;
  }

  class Pile {
    constructor(kind) {
      const reserve=256;
      this.kind=kind;
      this.xyz=new Float32Array(3*reserve);
      this.norm=new Int16Array(3*reserve);
      this.tex=new Float32Array(2*reserve);
      this.stock=(kind!=='snow'&&kind!=='ice');
      if(this.stock) {
        this.cut=new Int16Array(3*reserve);
        this.dims=new Float32Array(4*reserve);
        this.mark=new Float32Array(4*reserve);
        this.ink=new Uint8Array(3*reserve);
      }
      this.ind=new Uint32Array(6*reserve);
      this.n=0;
      this.i=0;
      if(__STAGE__) this.steps=[];
    }
    vertex(f,p,n,u,w,item,measure,cut=O) {
      const k=this.n++, a=3*k;
      if (a>=this.xyz.length) {
        this.xyz=bigger(this.xyz);
        this.norm=bigger(this.norm);
        this.tex=bigger(this.tex);
        if(this.stock) {
          this.cut=bigger(this.cut);
          this.dims=bigger(this.dims);
          this.mark=bigger(this.mark);
          this.ink=bigger(this.ink);
        }
      }
      const {o,x,y,z}=f;
      for(let j=0;j<3;j++) {
        this.xyz[a+j]=o[j]+x[j]*p[0]+y[j]*p[1]+z[j]*p[2];
        const t=x[j]*n[0]+y[j]*n[1]+z[j]*n[2];
        this.norm[a+j]=Math.round(clamp(t,-1,1)*32767);
      }
      this.tex[2*k]=u;
      this.tex[2*k+1]=w;
      if(this.stock) {
        const j=4*k;
        for(let c=0;c<3;c++) {
          this.cut[a+c]=Math.round(clamp(cut[c],-1,1)*32767);
          this.dims[j+c]=measure[c];
        }
        this.dims[j+3]=measure[3];
        this.mark[j]=item.role;
        this.mark[j+1]=item.wear;
        this.mark[j+2]=item.origin;
        this.mark[j+3]=item.gain;
        this.ink[a]=item.ink>>16;
        this.ink[a+1]=item.ink>>8;
        this.ink[a+2]=item.ink;
      }
      return k;
    }
    tri(a,b,c,back=false) {
      if(this.i+3>this.ind.length) this.ind=bigger(this.ind);
      this.ind[this.i++]=a;
      this.ind[this.i++]=back?c:b;
      this.ind[this.i++]=back?b:c;
    }
    quad(a,b,c,d,back=false) {
      this.tri(a,b,d,back);
      this.tri(d,b,c,back);
    }
    mesh(material,label) {
      if(!material) throw Error('No surface for '+label+' / '+this.kind);
      const g=new THREE.BufferGeometry();
      const bind=(key,array,n,normalize=false)=>{
        g.setAttribute(key,new THREE.BufferAttribute(array.slice(0,n*this.n),n,normalize));
      };
      bind('position',this.xyz,3);
      bind('normal',this.norm,3,true);
      bind('uv',this.tex,2);
      if(this.stock) {
        bind('aCut',this.cut,3,true);
        bind('aDims',this.dims,4);
        bind('aMark',this.mark,4);
        bind('aInk',this.ink,3,true);
      }
      const indices=this.n<=65535?new Uint16Array(this.ind.subarray(0,this.i)):this.ind.slice(0,this.i);
      g.setIndex(new THREE.BufferAttribute(indices,1));
      g.computeBoundingSphere();
      if(!Number.isFinite(g.boundingSphere.radius))
        throw Error('Invalid part envelope: '+label+' / '+this.kind);
      const mesh=new THREE.Mesh(g,material);
      mesh.name=label+' / '+this.kind;
      if(__STAGE__) mesh.userData.steps=this.steps;
      return mesh;
    }
  }

  class Workshop {
    constructor(label,seed=103,tier=0) {
      this.label=label;
      this.seed=seed;
      this.tier=tier;
      this.lots=new Map();
      this.serial=0;
      if(__STAGE__) this.section='';
    }
    lot(kind) {
      let b=this.lots.get(kind);
      if(!b) { b=new Pile(kind); this.lots.set(kind,b); }
      if(__STAGE__&&(!b.steps.length||b.steps.at(-1)[1]!==this.section))
        b.steps.push([b.i,this.section]);
      return b;
    }
    frame(origin=O,yaw=0) {
      const c=Math.cos(yaw),s=Math.sin(yaw);
      return new Frame(this,origin,[c,0,-s],Y,[s,0,c]);
    }
    join(parent) {
      const group=new THREE.Group();
      group.name=this.label;
      for(const [type,lot] of this.lots) {
        if(lot.i) {
          const mesh=lot.mesh(Built.materials[type],this.label);
          if(type==='ice'||type==='plug'||type==='wick'||type==='glass'||type==='window')
            mesh.userData.cast=false;
          group.add(mesh);
        }
      }
      this.lots.clear();
      if(parent) parent.add(group);
      return group;
    }
  }

  class Frame {
    constructor(shop,o,x,y,z) {
      this.shop=shop;
      this.o=o;
      this.x=x;
      this.y=y;
      this.z=z;
      this.tier=shop.tier;
    }
    vector(p) { return add(mad(mul(this.x,p[0]),this.y,p[1]),mul(this.z,p[2])); }
    point(p) { return add(this.o,this.vector(p)); }
    xyz(x,y,z) { return v(...this.point([x,y,z])); }
    normal(x=0,y=0,z=1) { return v(...this.vector([x,y,z])).normalize(); }
    shift(x=0,y=0,z=0) { return new Frame(this.shop,this.point([x,y,z]),this.x,this.y,this.z); }
    axes(x,y,z) { return new Frame(this.shop,this.o,this.vector(x),this.vector(y),this.vector(z)); }
    yaw(a) {
      const c=Math.cos(a),s=Math.sin(a);
      return this.axes([c,0,-s],Y,[s,0,c]);
    }
    pitch(a) {
      const c=Math.cos(a),s=Math.sin(a);
      return this.axes(X,[0,c,s],[0,-s,c]);
    }
    roll(a) {
      const c=Math.cos(a),s=Math.sin(a);
      return this.axes([c,s,0],[-s,c,0],Z);
    }
    // Local Y follows the stock. Local Z is constrained towards the given
    // front vector, so diagonal struts and brackets stay in the wall plane.
    align(a,b,front=Z) {
      const y=unit(sub(b,a));
      const z0=Math.abs(dot(y,front))>.997?(Math.abs(y[1])<.88?Y:X):front;
      const x=unit(cross(y,z0)),z=cross(x,y);
      return this.shift(...a).axes(x,y,z);
    }
    scale(item,w,h,d) {
      return [w,h,d,item.seed||keyToSeed(this.shop.seed,++this.shop.serial)];
    }
    box(kind,c,size,item=plain,r=0,shape=null) {
      // A single tangent-continuous 24-vertex bevel: six planar islands, twelve
      // rounded edge strips and eight corner triangles share the same normals.
      const lot=this.shop.lot(kind), n0=lot.n;
      const m=this.scale(item,...size), half=mul(size,.5);
      const radius=Math.max(0,Math.min(r,Math.min(...half)*.96));
      const index=new Int32Array(24);
      const p=[0,0,0], cut=[0,0,0], n=[0,0,0];
      for(let axis=0;axis<3;axis++) {
        const a=(axis+1)%3,b=(axis+2)%3;
        for(let side=0;side<2;side++) {
          const start=lot.n;
          n[axis]=side?1:-1;
          for(let uv=0;uv<4;uv++) {
            const corner=(side<<axis)|((uv&1)<<a)|((uv>>1)<<b);
            for(let i=0;i<3;i++) {
              const h=half[i]-(axis===i?0:radius);
              const delta=sign(corner,i)*h;
              p[i]=c[i]+delta;
              cut[i]=delta/half[i];
            }
            const u=.5+.5*(axis===0?cut[2]:cut[0])*(axis===0?-1:1);
            const w=.5+.5*(axis===1?-cut[2]:cut[1]);
            const normal=shape?shape(p,n,cut):n;
            index[8*axis+corner]=lot.vertex(this,p,normal,u,w,item,m,cut);
          }
          lot.quad(start,start+1,start+3,start+2,!side);
        }
        n[axis]=0;
      }
      if(radius>0) {
        for(let corner=0;corner<8;corner++) {
          const reflection=sign(corner,0)*sign(corner,1)*sign(corner,2)<0;
          lot.tri(index[corner],index[8+corner],index[16+corner],reflection);
          for(let t=0;t<3;t++) {
            const next=corner|(1<<t);
            if(next===corner) continue;
            const a=8*((t+1)%3),b=8*((t+2)%3);
            // Around an axis, the four corner strips have alternating winding.
            lot.quad(index[a+corner],index[b+corner],index[b+next],index[a+next],!reflection);
          }
        }
      }
      return n0;
    }
    bar(kind,p,q,width,depth,item=plain,bevel=0,front=Z) {
      const span=len(sub(q,p));
      if(span<1e-7) return;
      this.align(p,q,front).box(kind,[0,span/2,0],[width,span,depth],item,bevel);
    }
    // A planar convex polygon. A non-convex section is explicitly split into
    // convex parts by the maker (raised door mouldings, ski handles, etc.).
    plate(kind,points,item=plain,flip=false,uv,measure) {
      const lot=this.shop.lot(kind), base=lot.n;
      let normal=cross(sub(points[1],points[0]),sub(points[2],points[0]));
      if(len(normal)<1e-9) normal=cross(sub(points[1],points[0]),sub(points.at(-1),points[0]));
      normal=mul(unit(normal),flip?-1:1);
      const m=measure||this.scale(item,len(sub(points[1],points[0])),len(sub(points.at(-1),points[0])),.025);
      for(let i=0;i<points.length;i++) {
        const [u,t]=uv?uv[i]:[(i===1||i===2)?1:0,i>1?1:0];
        lot.vertex(this,points[i],normal,u,t,item,m,[u*2-1,t*2-1,1]);
        if(i>1) lot.tri(base,base+i-1,base+i,flip);
      }
    }
    prism(kind,outline,z,d,item=plain) {
      const a=outline.map(p=>[p[0],p[1],z+d/2]);
      const b=outline.map(p=>[p[0],p[1],z-d/2]);
      this.plate(kind,a,item);
      this.plate(kind,b,item,true);
      for(let i=0;i<a.length;i++) {
        const j=(i+1)%a.length;
        this.plate(kind,[b[i],b[j],a[j],a[i]],item);
      }
    }
    // Tensor surface with analytic parametric UVs and finite-difference tangents.
    // Adjacent patches share coordinate samples; a welded seam is differentiated
    // across the periodic boundary instead of taking two one-sided derivatives.
    grid(kind,nu,nv,sample,item=plain,options={}) {
      const lot=this.shop.lot(kind), n0=lot.n, cols=nu+1;
      const m=this.scale(item,...(options.size||[1,1,1]));
      const pts=new Array(cols*(nv+1));
      for(let j=0;j<=nv;j++) for(let i=0;i<=nu;i++)
        pts[cols*j+i]=sample(i/nu,j/nv,i,j);
      for(let j=0;j<=nv;j++) for(let i=0;i<=nu;i++) {
        const k=j*cols+i,p=pts[k];
        const l=i?k-1:options.wrapU?k+nu-1:k;
        const r=i<nu?k+1:options.wrapU?k-nu+1:k;
        const d=j?k-cols:options.wrapV?k+cols*(nv-1):k;
        const a=j<nv?k+cols:options.wrapV?k-cols*(nv-1):k;
        let normal;
        if(options.normal) normal=options.normal(i/nu,j/nv,p);
        else {
          let du=sub(pts[r],pts[l]),dv=sub(pts[a],pts[d]);
          // A closed turning contracts the angular tangent to zero at either
          // pole. Take its limiting direction from the nearest nonzero ring.
          // The derivative across rings remains anchored at the actual pole.
          if(dot(du,du)<1e-26) {
            const row=(j<nv?a:d)-k;
            du=sub(pts[r+row],pts[l+row]);
          }
          if(dot(dv,dv)<1e-26) {
            const col=(i<nu?r:l)-k;
            dv=sub(pts[a+col],pts[d+col]);
          }
          normal=unit(cross(du,dv));
        }
        if(options.flip) normal=mul(normal,-1);
        const uv=options.uv?options.uv(i/nu,j/nv,p):[i/nu,j/nv];
        const cut=options.cut?options.cut(i/nu,j/nv,p):[i*2/nu-1,j*2/nv-1,1];
        lot.vertex(this,p,normal,uv[0],uv[1],item,m,cut);
        if(i&&j) lot.quad(n0+k-cols-1,n0+k-cols,n0+k,n0+k-1,options.flip);
      }
    }
    // Turned posts use a radius-height drawing. Beam and tube caps are actual
    // closing faces, not coincident discs hidden in the receiving part.
    lathe(kind,profile,item=plain,sides=12,caps=true,phase=0) {
      const top=profile.at(-1),base=profile[0];
      const diameter=2*Math.max(...profile.map(row=>row[1]));
      const extent=top[0]-base[0];
      this.grid(kind,sides,profile.length-1,(u,t,i,j)=>{
        const angle=u*turn+phase,[h,r]=profile[j];
        return [r*Math.cos(angle),h,-r*Math.sin(angle)];
      },item,{
        wrapU:true,size:[diameter,extent,diameter],
        uv:(u,t,p)=>[u,(p[1]-base[0])/extent],
        cut:(u,t,p)=>[2*p[0]/diameter,2*(p[1]-base[0])/extent-1,2*p[2]/diameter]
      });
      if(caps) {
        const round=row=>Array.from({length:sides},(_,i)=>{
          const a=i/sides*turn+phase;
          return [row[1]*Math.cos(a),row[0],-row[1]*Math.sin(a)];
        });
        if(base[1]>.00001) this.plate(kind,round(base),item,true);
        if(top[1]>.00001) this.plate(kind,round(top),item);
      }
    }
    pin(kind,p,q,r,item=plain,sides=10,r2=r,caps=true) {
      const h=len(sub(q,p));
      if(h<1e-7) return;
      this.align(p,q).lathe(kind,[[0,r],[h,r2]],item,sides,caps);
    }
    ellipsoid(kind,centre,radius,item=plain,segments=10,rings=6,warp=null) {
      const sample=(u,t)=>{
        const a=turn*u,b=(t-.5)*(Math.PI-.001);
        const c=Math.cos(b),x=c*Math.cos(a),y=Math.sin(b),z=-c*Math.sin(a);
        const w=warp?warp(x,y,z,u,t):1;
        return [centre[0]+radius[0]*x*w,centre[1]+radius[1]*y*w,centre[2]+radius[2]*z*w];
      };
      const normal=warp?null:(u,t,p)=>unit(p.map((d,k)=>(d-centre[k])/(radius[k]*radius[k])));
      this.grid(kind,segments,rings,sample,item,{
        wrapU:true,size:mul(radius,2),normal,
        cut:(u,t,p)=>p.map((d,k)=>(d-centre[k])/radius[k])
      });
    }
    // Rotation-minimising tube frames follow compound bends without the flips
    // of a second-derivative Frenet frame. The last UV measures real arc length.
    pipe(kind,points,r,item=plain,sides=8,options={}) {
      const side=[],up=[],arc=[0];
      const last=points.length-1;
      const rad=j=>typeof r==='number'?r:Array.isArray(r)?r[j]:r(j/last);
      for(let j=0;j<=last;j++) {
        const tangent=unit(sub(points[Math.min(last,j+1)],points[Math.max(0,j-1)]));
        const initial=options.axis||(Math.abs(tangent[0])<.76?X:Y);
        const x0=j?side[j-1]:initial;
        const x=unit(mad(x0,tangent,-dot(x0,tangent)));
        side.push(x);
        up.push(unit(cross(tangent,x)));
        if(j>0) arc.push(arc[j-1]+len(sub(points[j],points[j-1])));
      }
      const ring=(u,j)=>{
        const a=u*turn;
        return mad(mad(points[j],side[j],rad(j)*Math.cos(a)),up[j],rad(j)*Math.sin(a));
      };
      const diameter=2*Math.max(rad(0),rad(Math.ceil(last/2)),rad(last));
      this.grid(kind,sides,last,(u,t,i,j)=>ring(u,j),item,{
        wrapU:true, size:[diameter,arc[last],diameter],
        uv:(u,t)=>[u,arc[Math.round(t*last)]/arc[last]],
        cut:(u,t)=>[Math.cos(turn*u),2*t-1,-Math.sin(turn*u)]
      });
      if(options.caps!==false) {
        for(const j of [0,last]) {
          if(rad(j)<1e-5) continue;
          this.plate(kind,Array.from({length:sides},(_,i)=>ring(i/sides,j)),item,j===0);
        }
      }
    }
    catenary(kind,a,b,sag,r,item=plain,sides=7,segments=10,side=0) {
      const knots=[];
      for(let i=0;i<=segments;i++) {
        const s=i/segments,p=interp(a,b,s),f=4*s*(1-s);
        p[1]-=sag*f*(.941+.059*f);
        p[2]+=side*f;
        knots.push(p);
      }
      this.pipe(kind,knots,r,item,sides);
    }
    // Cap dimensions are the *real* deposited width/depth and full snow height;
    // the bottom of the rolled lip dips below the ledge instead of hovering.
    cap(c,w,d,h,opts={}) {
      if(w<.004||d<.004||h<.0015) return;
      const seed=opts.seed??keyToSeed(this.shop.seed,++this.shop.serial);
      const low=this.tier>0;
      const across=opts.nu??Math.max(low?3:5,Math.min(Math.ceil(w/(low?.42:.205)),low?15:35));
      const deep=opts.nv??Math.max(low?3:5,Math.min(Math.ceil(d/(low?.36:.2)),low?12:22));
      const lip=.5*Math.min(w,d,h*1.45);
      const slump=opts.slump??.084;
      const x0=c[0],y0=c[1],z0=c[2];
      // A projecting sill needs a rolled turn even when it belongs to a
      // distant house. A two-ring half-tube here reads as a pointed cut.
      const smooth=opts.soft&&(!low||opts.returned);
      const hw=w*.5-lip*.48,hd=d*.5-lip*.48;
      // The radius is physical. On a long narrow sill the end cap must
      // not consume a fixed fraction of the full width of the window.
      const roundX=s=>Math.max(0,1-(1-Math.abs(s))*hw/(lip*1.43));
      const roundZ=s=>Math.max(0,1-(1-Math.abs(s))*hd/(lip*1.43));
      const surface=(u,t)=>{
        const sx=smooth?Math.sin((u-.5)*Math.PI):u*2-1;
        const sz=smooth?Math.sin((t-.5)*Math.PI):t*2-1;
        const xx=sx*hw,zz=sz*hd;
        const s=Math.sin(seed+xx*6.23+zz*3.4);
        const cut=slump*(Math.sin(seed*.46+xx*2.35-zz*1.8)+s*.52+
          Math.sin(seed*2.2+xx*15+zz*7.34)*.31);
        const rim=smooth?Math.pow(Math.pow(sx,8)+Math.pow(sz,8),1/8):Math.max(Math.abs(sx),Math.abs(sz));
        const drop=smooth?.158:.225;
        const q=1-Math.pow(rim,5)*drop-.074*sx*sx-.061*sz*sz;
        const y=opts.height?opts.height(sx,sz,xx,zz):1;
        if(smooth) {
          const corner=.229*lip*(roundX(sx)*roundZ(sz))**2;
          const crust=slump*.103*(Math.sin(38.41*xx+seed+21.1*zz)+.31*Math.cos(28.51*xx-46.7*zz+seed));
          return [x0+xx-corner*sx,y0+h*y*(q+cut+crust),z0+zz-corner*sz];
        }
        const round=1-.056*Math.pow(sx*sz,4);
        return [x0+xx*round,y0+h*y*(q+cut),z0+zz*round];
      };
      this.grid('snow',across,deep,surface,plain,{flip:true});
      if(smooth) {
        // One continuous skirt. The former four half-tubes went to zero
        // radius at each arris, leaving a lateral notch. Sweep a finite
        // radius right through the turns, with the same normal on either
        // side of a corner and the same upper points as the tensor patch.
        const rim=[];
        const point=(u,v)=>{
          const a=Math.sin((u-.5)*Math.PI),b=Math.sin((v-.5)*Math.PI);
          const nx=a*roundX(a)**1.73,nz=b*roundZ(b)**1.73;
          const inv=1/Math.hypot(nx,nz);
          const p=surface(u,v);
          const s=seed+p[0]*7.12+p[2]*3.38;
          const flex=.74+.198*Math.sin(s)+.057*Math.cos(s+19.2*p[2]-11.4*p[0]);
          const ridges=.54*Math.sin(39.14*p[0]+28.93*p[2]+seed)+.23*Math.sin(67.1*p[0]-37.2*p[2]-seed);
          const radius=lip*(.705+.208*flex+.037*ridges);
          const sag=p[1]-y0+Math.min(lip*.69,h*.32)*flex;
          rim.push({p,dx:nx*inv*radius,dz:nz*inv*radius,sag,ridges});
        };
        for(let i=across;i>0;i--)point(i/across,0);
        for(let j=0;j<deep;j++)point(0,j/deep);
        for(let i=0;i<across;i++)point(i/across,1);
        for(let j=deep;j>0;j--)point(1,j/deep);
        this.grid('snow',rim.length,low?7:11,(u,t,i)=>{
          const {p,dx,dz,sag,ridges}=rim[i%rim.length];
          const a=t*Math.PI;
          const curl=Math.sin(a)*(.947+.109*Math.cos(a)+.026*ridges*Math.sin(3*a));
          const fall=.5-.5*Math.cos(a)+.089*Math.sin(a)*(1.-t);
          return [p[0]+dx*curl,p[1]-sag*fall,p[2]+dz*curl];
        },plain,{flip:true,wrapU:true});
        return;
      }
      const edges=[
        [across,t=>surface(1-t,0),[0,0,-1]],
        [deep,t=>surface(1,1-t),[1,0,0]],
        [across,t=>surface(t,1),[0,0,1]],
        [deep,t=>surface(0,t),[-1,0,0]]
      ];
      for(const [segments,line,n] of edges) {
        this.grid('snow',segments,low?2:4,(u,t)=>{
          const p=line(u),e=Math.sin(Math.PI*u),a=Math.PI*t;
          const flex=.74+.26*Math.sin(p[0]*7.12+p[2]*3.38+seed);
          const over=lip*(.75+.22*flex)*Math.sin(a)*Math.min(1,e*6);
          const sag=(p[1]-y0)+Math.min(lip*.69,h*.32)*flex;
          return [p[0]+n[0]*over,p[1]-sag*(.5-.5*Math.cos(a)),p[2]+n[2]*over];
        },plain,{flip:true});
      }
    }
  }
  return {Workshop,Frame,finish,keyToSeed,vec:{add,sub,mul,mad,dot,cross,len,unit,mid,interp,X,Y,Z,O}};
})());
