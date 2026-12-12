// TERRACE MESHER. Density is a property of the film's whole path, never of a
// single frame. Thus the tread cannot shimmer when a tessellation threshold moves.
// At a fine/coarse border the low-density cell borrows the *actual* edge vertices
// of its neighbour, forming a fan around a fresh centre sample. No vertical skirts
// or intentional slivers cover cracks, including at the boundary of two batches.
((L) => {
  const {sq,clamp,smooth,noise,Geometry} = L;
  const W=256,H=384,X0=-128,Z0=-192;
  // A common integer lattice extends to 3.90625 mm, below tread pitch. A station
  // can own sixteen quarter-metre micromeshes; the rest share larger patches.
  const UNIT=256, quarter=64;
  const key=(x,z)=>x+z*131072;
  const bits=(l)=>UNIT>>l;
  function microDensity(x,z,base) {
    let n=base;
    const path=Math.abs(x-L.path(z));
    const steps=L.steps.at(x,z);
    for (let k=0;k<steps.length;k++) {
      const p=steps[k];
      const rx=Math.abs(x-p.x), rz=Math.abs(z-p.z);
      if (p.type==='bird') {
        if (rx<.204 && rz<.221) n=8;
      } else if (rx<.329 && rz<.415) {
        n=Math.max(n,p.type==='sole' && p.source==='worn' ? 6 : 7);
        if (z<= -20.2 && z> -25.7 && rx<.235 && rz<.295) n=8;
      }
    }
    if (x<2.23 && z<=-24 && z> -40) {
      const j={};
      if (L.trenchCoord(x,z,j)) {
        const r=j.distance;
        if (r<1.36) n=Math.max(n,j.s<5.34 ? 6 : 5);
        if ((r<.47 || Math.abs(r-.545)<.243) && j.s<7.93) n=Math.max(n,7);
        else if (r<.82) n=Math.max(n,6);
        if(r<.391&&j.s>.11&&j.s<4.27)n=8;
      }
    }
    if (z<9 && z> -19 && path<1.3) n=Math.max(n,5);
    if (x>-.72 && x<1.74 && z< -19 && z> -26.36)n=Math.max(n,6);
    if (path<3.5 || z>=-36 && z<=-15) {
      const roots=L.roots.at(x,z);
      for (let k=0;k<roots.length;k++) {
        const p=roots[k];
        if (sq(x-p.x)+sq(z-p.z)<sq(p.r+.18)) n=Math.max(n,6);
      }
    }
    return n;
  }
  function density(x,z,section) {
    const dist=L.distance(x,z,section), bank=Math.abs(dist);
    const walking=z> -49 && z<13;
    const lane=Math.abs(x-section.lane);
    if (N.block) {
      if (bank<1.95 || walking&&lane<2.5) return 3;
      return bank<16 || walking&&lane<10 ? 1 : 0;
    }
    if (dist< -2) return 0;
    let level=0;
    // Field relief falls from the foreground to the settlement's snowy hinterland.
    if (Math.abs(x)<54 && z>=-93 && z<177) level=1;
    if (Math.abs(x)<24 && z>=-64 && z<171) level=2;
    if (bank<3.35 && z> -78 && z<172) level=3;
    if (bank<1.66 && z> -52 && z<164) level=4;
    if (Math.abs(x)<10 && z>10 && z<97 && dist>0) level=Math.max(3,level);
    if (walking && lane<9.7 && dist>-.5) level=Math.max(level,3);
    if (walking && lane<4.75 && dist>-.35) level=Math.max(level,4);
    if (z>-43 && z<11 && lane<1.71) level=Math.max(level,5);
    // Keep consecutive rows dense across the deep cuts at the edge of the shelf.
    if (bank<1.35 && walking) level=5;
    return level;
  }
  function mapOrders() {
    const orders=new Uint8Array(W*H);
    const sub=new Map();
    for (let j=0;j<H;j++) {
      const z=Z0+j;
      const sec=L.section(z+.5);
      for (let i=0;i<W;i++) {
        const x=i+X0, id=j*W+i;
        const l=density(x+.5,z+.5,sec);
        orders[id]=l;
        if (N.block || x< -11 || x>6 || z< -46 || z>14) continue;
        if (l<2) continue;
        // Far from human traffic the single metre patch is already adequate.
        if (Math.abs(x+.5-sec.lane)>4.1 && (z> -24 || z< -40)) continue;
        const fine=new Uint8Array(16);
        let high=l;
        for (let v=0;v<4;v++) for (let u=0;u<4;u++) {
          const n=microDensity(x+(u+.5)*.25,z+(v+.5)*.25,l);
          fine[v*4+u]=n;
          high=Math.max(n,high);
        }
        if (high>l) sub.set(id,fine);
      }
    }
    // A coarse global cell meeting a micro patch must span no more than 25 cm
    // on that edge. It cannot leap over an intermediate high-density segment.
    for (const id of sub.keys()) {
      for (const delta of [-1,1,-W,W]) orders[id+delta]=Math.max(2,orders[id+delta]);
    }
    function stepAt(x,z) {
      const i=(x>>8)-X0,j=(z>>8)-Z0;
      if (i<0 || i>=W || j<0 || j>=H) return UNIT;
      const index=j*W+i;
      const patch=sub.get(index);
      if (patch) return bits(patch[(((z>>6)&3)<<2)+((x>>6)&3)]);
      return bits(orders[index]);
    }
    return {orders,sub,stepAt};
  }
  // Exact contact manifold for a displaced clod. A continuous stamp and
  // its triangulated surface can differ by several millimetres at a broken
  // rim. Find the submitted triangle, including a cell at a refinement edge,
  // then use its supporting plane for both the height and the seating tilt.
  function contacts(map) {
    const elevations=new Map();
    function point(x,z) {
      const id=key(2*x,2*z);
      let h=elevations.get(id);
      if(h===undefined) {
        h=Math.fround(L.height(x/UNIT,z/UNIT));
        elevations.set(id,h);
      }
      return {x,z,h};
    }
    function plane(a,b,c,x,z) {
      const X=b.x-a.x,Z=b.z-a.z,U=c.x-a.x,V=c.z-a.z;
      const det=X*V-Z*U;
      const dx=((b.h-a.h)*V-(c.h-a.h)*Z)/det;
      const dz=((c.h-a.h)*X-(b.h-a.h)*U)/det;
      return {y:a.h+dx*(x-a.x)+dz*(z-a.z),dx:dx*UNIT,dz:dz*UNIT};
    }
    return function socket(X,Z) {
      const x=X*UNIT,z=Z*UNIT;
      const e=map.stepAt(Math.floor(x),Math.floor(z));
      const a=Math.floor(x/e)*e,b=Math.floor(z/e)*e;
      const west=map.stepAt(a-1,b),east=map.stepAt(a+e,b);
      const south=map.stepAt(a,b-1),north=map.stepAt(a,b+e);
      const u=x-a,v=z-b;
      if(Math.min(west,east,north,south)<e) {
        const cx=u-.5*e,cz=v-.5*e;
        const center=point(a+e*.5,b+e*.5);
        if(cx===0&&cz===0)return {y:center.h,dx:0,dz:0};
        if(Math.abs(cx)>Math.abs(cz)) {
          const step=Math.min(e,cx>0?east:west);
          const along=.5*e*(1+cz/Math.abs(cx));
          const p=a+(cx>0?e:0),q=b+clamp(Math.floor(along/step)*step,0,e-step);
          return plane(center,point(p,q),point(p,q+step),x,z);
        }
        const step=Math.min(e,cz>0?north:south);
        const along=.5*e*(1+cx/Math.abs(cz));
        const p=a+clamp(Math.floor(along/step)*step,0,e-step),q=b+(cz>0?e:0);
        return plane(center,point(p,q),point(p+step,q),x,z);
      }
      const p=point(a,b),q=point(a+e,b),r=point(a+e,b+e),s=point(a,b+e);
      return Math.abs(p.h-r.h)<Math.abs(q.h-s.h)?
        plane(p,r,u>v?q:s,x,z):plane(q,s,u+v>e?r:p,x,z);
    };
  }
  function terrainChunk(scene,mat,map,x0,z0,x1,z1,seams,stations) {
    const g=new Geometry(true,Math.max(256,(x1-x0)*(z1-z0)*4));
    const cache=new Map();
    const d={};
    let currentZ=NaN, section;
    function fieldVertex(x,z) {
      if (z!==currentZ) {
        section=stations.get(z);
        if (!section) {
          section=L.section(z/UNIT); stations.set(z,section);
        }
        currentZ=z;
      }
      const X=x/UNIT, Z=z/UNIT, y=L.surface(X,Z,d,section);
      return g.vertex(X,y,Z,0,0,d.cavity,d.pack,d.wet,d.wind);
    }
    function sharedVertex(x,z) {
      const id=key(x,z);
      let index=cache.get(id);
      if (index===undefined) {
        index=fieldVertex(x,z);
        cache.set(id,index);
      }
      return index;
    }
    function edge(center,a,b,x,z,dx,dz,len,step) {
      if (step>=len) { g.tri(center,a,b); return; }
      let last=a;
      for (let s=step;s<len;s+=step) {
        const k=sharedVertex(x+dx*s,z+dz*s);
        g.tri(center,last,k);
        last=k;
      }
      g.tri(center,last,b);
    }
    let lineA=new Uint32Array(257), lineB=new Uint32Array(257);
    function patch(x0,z0,step,span) {
      const n=span/step;
      // Rows stream straight into the writer. Only perimeter points use a map.
      for (let j=0;j<=n;j++) {
        const z=z0+j*step, zPrev=z-step;
        for (let i=0;i<=n;i++) {
          const x=x0+i*step;
          const border=(j===0 || j===n || i===0 || i===n);
          lineB[i]=border ? sharedVertex(x,z) : fieldVertex(x,z);
          if (!j || !i) continue;
          const a=lineA[i-1], b=lineA[i], c=lineB[i], e=lineB[i-1];
          const xPrev=x-step;
          const left=i===1 ? map.stepAt(xPrev-1,zPrev) : step;
          const right=i===n ? map.stepAt(x,zPrev) : step;
          const back=j===1 ? map.stepAt(xPrev,zPrev-1) : step;
          const front=j===n ? map.stepAt(xPrev,z) : step;
          if (Math.min(left,right,back,front)<step) {
            // Fan around the exact field sample; edges use the denser spacing.
            const m=fieldVertex(x-step*.5,z-step*.5);
            edge(m,a,e,xPrev,zPrev,0,1,step,left);
            edge(m,e,c,xPrev,z,1,0,step,front);
            edge(m,c,b,x,z,0,-1,step,right);
            edge(m,b,a,x,zPrev,-1,0,step,back);
          } else {
            // The lower-curvature diagonal prevents stair-stepped lips in the toe.
            if (Math.abs(g.p[3*a+1]-g.p[3*c+1])<Math.abs(g.p[3*b+1]-g.p[3*e+1]))
              g.quad(b,a,e,c);
            else g.quad(a,e,c,b);
          }
        }
        const tmp=lineA; lineA=lineB; lineB=tmp;
      }
    }
    for (let z=z0;z<z1;z++) for (let x=x0;x<x1;x++) {
      const idx=(z-Z0)*W+(x-X0), fine=map.sub.get(idx);
      if (!fine) patch(x*UNIT,z*UNIT,bits(map.orders[idx]),UNIT);
      else for (let v=0;v<4;v++) for (let u=0;u<4;u++)
        patch(x*UNIT+u*quarter,z*UNIT+v*quarter,bits(fine[v*4+u]),quarter);
    }
    const mesh=g.send(scene,mat,'Snow mantle '+x0+':'+z0);
    const positions=mesh.geometry.attributes.position.array;
    const normals=mesh.geometry.attributes.normal.array;
    const transport=mesh.geometry.attributes.uv.array;
    if(!N.block)enclosure(mesh.geometry,positions,normals,transport);
    for (const [idx,k] of cache) {
      const x=positions[3*k], z=positions[3*k+2];
      if (x!==x0 && x!==x1 && z!==z0 && z!==z1) continue;
      let adjacent=seams.get(idx);
      if (!adjacent) { adjacent=[]; seams.set(idx,adjacent); }
      adjacent.push({normals,k:k*3,transport,at:k*2});
    }
    return mesh;
  }
  function enclosure(geo,p,n,uv) {
    // Opposite rim illumination follows mean curvature, not a derivative
    // across the arbitrary screen axes or the facet of a single triangle.
    // Accumulate the bending of normals on the full one-ring of every
    // compressed vertex, weighted towards the short edges of finer cells.
    const triangles=geo.index.array,history=geo.attributes.landData.array;
    function edge(i,j) {
      const a=i*3,b=j*3;
      const x=p[a]-p[b],y=p[a+1]-p[b+1],z=p[a+2]-p[b+2];
      const q=x*x+y*y+z*z;
      const bend=(n[a]-n[b])*x+(n[a+1]-n[b+1])*y+(n[a+2]-n[b+2])*z;
      const turn=clamp(-bend/(q+.000002),-54,54);
      const w=1/(1+3171*q);
      uv[i*2]+=w*turn; uv[i*2+1]+=w;
      uv[j*2]+=w*turn; uv[j*2+1]+=w;
    }
    for(let k=0;k<triangles.length;k+=3) {
      const a=triangles[k],b=triangles[k+1],c=triangles[k+2];
      if(history[4*a+1]+history[4*b+1]+history[4*c+1]<.047)continue;
      edge(a,b);edge(b,c);edge(c,a);
    }
  }
  function weldSeams(seams) {
    for (const entries of seams.values()) {
      if (entries.length===1) continue;
      let x=0,y=0,z=0,bend=0,sum=0;
      for (const {normals,k,transport,at} of entries) {
        x+=normals[k]; y+=normals[k+1]; z+=normals[k+2];
        bend+=transport[at];sum+=transport[at+1];
      }
      const f=1/(Math.sqrt(x*x+y*y+z*z)||1);
      for (const {normals,k,transport,at} of entries) {
        normals[k]=x*f; normals[k+1]=y*f; normals[k+2]=z*f;
        transport[at]=bend;transport[at+1]=sum;
      }
    }
    seams.clear();
  }
  function hinterland(scene,mat) {
    // The outer moraine is real, undulating terrain, hidden in places under
    // the mountain feet. The inner hoop touches all four terrain borders.
    const g=new Geometry();
    const border=[];
    for (let x=X0;x<X0+W;x++) border.push([x,Z0]);
    for (let z=Z0;z<Z0+H;z++) border.push([X0+W,z]);
    for (let x=X0+W;x>X0;x--) border.push([x,Z0+H]);
    for (let z=Z0+H;z>Z0;z--) border.push([X0,z]);
    const count=border.length, rings=N.block ? 19 : 82;
    let prev;
    for (let j=0;j<=rings;j++) {
      const row=g.count, f=j/rings, radial=1+f*.337+11.982*f*f*f;
      for (const [x,z] of border) {
        const X=x*radial, Z=z*radial;
        const d=Math.abs(X)+Math.abs(Z);
        const valley=3.4+4.12*noise(X*.018,Z*.02,416)+1.67*noise(X*.053,Z*.051,342);
        const distant=smooth(247,1440,d)*(14+10.7*noise(X*.0067,Z*.0042,374));
        // Start on the same till as the surveyed floor. The first drifts
        // beyond it are shallow and displaced from the ring boundary. At
        // the river mouth the receding channel meanders into these bars.
        const inset=Math.hypot(X-x,Z-z);
        const verge=7.41+6.3*noise(.026*X,.031*Z,461);
        const settle=smooth(verge,verge+42.6,inset);
        const initial=settle<1?L.height(X,Z):0;
        const knurl=1.48*noise(.031*X+.017*Z,.017*Z-.021*X,3763)+
          .491*noise(.076*X-.013*Z,.049*Z+.042*X,3761);
        const bias=smooth(0,49,inset)*smooth(288,57,inset);
        const y=L.mix(initial,Math.max(-.05,valley+distant),settle)+knurl*bias;
        g.vertex(X,y,Z,X,Z);
      }
      if (j) g.strip(prev,row,count);
      prev=row;
    }
    const mesh=g.send(scene,mat,'Glacial outwash and terminal moraine');
    mesh.userData.cast=false;
  }
  function snowpack(scene) {
    const orders=mapOrders();
    const seams=new Map(),stations=new Map();
    const mat=L.snow(true);
    const xCuts=[-128,-48,-18,-7,-2,4,10,24,48,128];
    const zCuts=[-192,-97,-55,-41,-34,-28,-24,-19,-14,-9,-4,3,11,25,44,64,86,109,135,155,192];
    for (let j=1;j<zCuts.length;j++) {
      const z=zCuts[j-1];
      // Smaller batches along the path; coarse valley flanks do not pay for
      // the tread subdivisions and need not share their culling bounds.
      const far=z>=25 || z< -55;
      const edges=far ? [-128,-26,-3,14,43,128] : xCuts;
      for (let i=1;i<edges.length;i++)
        terrainChunk(scene,mat,orders,edges[i-1],z,edges[i],zCuts[j],seams,stations);
    }
    weldSeams(seams);
    hinterland(scene,L.snow());
    if (!N.block) {
      const loose=new L.Tiles(8);
      const seat=contacts(orders);
      L.scatterSteps(loose,seat);
      if(!(__STAGE__&&L.noTrench))L.scatterTrench(loose,seat);
      loose.finish(scene,{crumb:L.snow(true)});
      if(!(__STAGE__&&L.noTrench))L.spindrift(scene);
      // Return the same triangle query for the root collars and loose
      // debris. Its vertex cache can be released after planting finishes.
      return seat;
    }
  }
  if(__STAGE__)L.sampleMantle=()=>contacts(mapOrders());
  L.snowpack=snowpack;
})(Land);
