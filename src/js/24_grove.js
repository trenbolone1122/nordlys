// RIPARIAN SUCCESSION
// 1 Hydrological exclusion     2 Root-collar wells before the snow mesh
// 3 Lee/sun variation          4 Trunk and root clearance
// 5 Curated near specimens     6 Seeded families on the valley floor
// 7 Snow and ice growing on wood share the same optics as elsewhere
// 8 Spatial baking; the tessellation of a plant never changes between frames.
((L)=>{
  const {sq,smooth,sat,mix,noise,dice,Stamps,Tiles}=L;
  function segmentDistance(x,z,a,b) {
    const dx=b[0]-a[0],dz=b[1]-a[1],rx=x-a[0],rz=z-a[1];
    const t=sat((rx*dx+rz*dz)/(dx*dx+dz*dz+.00000001));
    return sq(rx-t*dx)+sq(rz-t*dz);
  }
  function clearOfStreet(x,z,clearance) {
    for(const [a,b] of Built.lights||[])
      if(sq(x-a)+sq(z-b)<sq(.31+clearance)) return false;
    for(const [, ,nodes] of Built.fences||[]) {
      for(let i=1;i<nodes.length;i++) {
        if(segmentDistance(x,z,nodes[i-1],nodes[i])<sq(clearance)) return false;
      }
    }
    const s=Built.bridge;
    if(s&&Math.abs(x-s.x)<s.w*.5+clearance&&Math.abs(z-s.z)<s.d*.5+clearance) return false;
    return true;
  }
  function clearOfTrack(x,z,margin) {
    if(x> -15 && x<3.72 && z< -23.81 && z>-43.5) {
      const q={};
      if(L.trenchCoord(x,z,q)&&q.distance<margin+.92) return false;
      if(sq(x-N.sled.x)+.291*sq(z-N.sled.z)<sq(.81+margin))return false;
    }
    if(z<15&&z>-49) {
      if(Math.abs(x-L.path(z))<margin+.373) return false;
      const traffic=L.steps.at(x,z);
      for (let i=0;i<traffic.length;i++) {
        const p=traffic[i];
        if(sq(x-p.x)+sq(z-p.z)<sq(.21+margin)) return false;
      }
    }
    return true;
  }
  function clearOfTree(x,z,d) {
    const wood=L.grove.at(x,z);
    for (let i=0;i<wood.length;i++) {
      const t=wood[i];
      if(sq(t.x-x)+sq(t.z-z)<sq(d+t.r)) return false;
    }
    return true;
  }
  function placeTree(id,species,x,z,h,tier,seed,form={}) {
    const r=dice(seed), evergreen=species==='spruce';
    const barkRadius=form.r||h*(evergreen?r(.015,.022):r(.017,.026));
    const span=form.span||h*r(evergreen?.193:.205,evergreen?.282:.339);
    const q={
      id,species,x,z,h,tier:N.block?Math.max(tier,3):tier,seed,r:barkRadius,span,
      lean:form.lean??r(-.36,.26), bend:form.bend??r(-.38,.28),
      snow:form.snow??r(.56,1), patina:form.patina??r(.27,.98),
      lace:form.lace??r(.68,1.13), crown:form.crown??r(.248,.352),
      stool:form.stool??(!evergreen&&tier>1?.413+.471*L.hash(seed,367,41):0),
      bearing:r(0,L.TAU), seasonal:r(), slant:r(.11,.27),
      shape:r(.55,.77), name:(species==='spruce'?'Norway spruce':'Mountain birch')+' · '+id
    };
    const wellRadius=barkRadius*r(2.21,3.14);
    L.root(x,z,wellRadius,mix(.078,.171,sat(barkRadius*4.8)));
    return L.grove.add(q,x,z,Math.max(3.1,span+2));
  }
  function surveyed() {
    // The leaning trees mark a broken line on the high-water bank. The one
    // branch over the lane has a separate, world-registered release tip.
    placeTree('paper','birch',-.231,-15.38,7.38,0,33017,{
      lean:.41,bend:.093,span:2.35,r:.146,crown:.193,snow:.749,lace:1.134
    });
    placeTree('brush','spruce',3.12,-15.61,6.68,0,13372,{
      lean:-.116,bend:.04,span:1.592,r:.127,crown:.306,snow:.857
    });
    placeTree('hollow','birch',-4.85,-16.29,6.68,1,7184,{
      lean:-.371,bend:-.48,span:2.05,crown:.24,lace:1.062
    });
    placeTree('glade','birch',5.588,-13.49,4.71,1,22603,{
      lean:-.342,bend:.63,span:1.45,crown:.31
    });
    placeTree('white-gate','birch',-7.12,12.38,7.14,1,51833,{
      span:2.34,crown:.245,lean:.43,bend:.165
    });
    placeTree('light','birch',-.234,12.79,6.65,1,55261,{
      span:1.83,crown:.27,lean:-.761,bend:.19,snow:.79
    });
    placeTree('cold-gate','birch',-11.89,5.54,6.36,2,8895,{span:1.56});
    placeTree('copse','birch',6.344,1.93,5.43,2,25811,{lean:.47,span:1.29});
    placeTree('south','birch',-18.47,21.17,6.4,2,99371);
    placeTree('upland','spruce',-20.1,33.29,7.21,2,5673);
    placeTree('riverside','birch',-2.112,-41.89,6.78,1,64495,{
      r:.151,lean:-1.71,bend:-.37,span:1.93,crown:.266,lace:1.15
    });
    placeTree('estuary','birch',-7.459,-46.37,5.77,2,18463,{lean:-.798});
    placeTree('raft','birch',-3.13,-52.59,4.97,2,25166,{span:1.73});
    placeTree('lean','birch',18.16,-49.33,7.15,1,54483,{
      lean:-1.85,bend:-.271,span:1.91,crown:.201,r:.159,snow:.91,lace:1.03
    });
    placeTree('icehouse','birch',18.88,-36.03,7.52,2,51119,{lean:-.727,span:1.69});
    placeTree('upper-bend','birch',14.67,-60.81,5.75,2,34283,{lean:-.46,span:1.26});
    placeTree('topple','birch',14.02,-74.48,6.4,2,13926,{lean:.97,span:1.88});
    placeTree('timber','spruce',20.04,-77.23,8.36,2,35549,{span:1.27});
    placeTree('skerry','birch',14.74,-92.75,4.89,2,65227,{span:1.22});
    // Trees framing the opening flight: clustered, and a broad lane of clear
    // snow between their shadows and the line of the cut bank.
    placeTree('quay-pair-a','birch',-24.55,120.29,5.53,2,87321,
      {span:2.19,lean:-.147,crown:.189,r:.13,stool:1.28});
    placeTree('quay-pair-b','birch',-22.31,119.14,5.44,2,89128,
      {span:1.87,lean:.31,crown:.219,stool:1.13});
    placeTree('quay-pair-c','birch',-31.51,119.69,4.78,2,60411,
      {span:1.713,stool:1.14});
    placeTree('quay','birch',-13.63,93.38,6.14,2,23841,{lean:-.62,span:2.12,stool:1.14});
    // Spray settles on the exposed bank beside the stony reach.
    placeTree('rapids','birch',17.4,134.5,5.36,2,44901,
      {span:2.13,lace:1.13,stool:1.38,r:.121,crown:.172,lean:-.41});
    placeTree('granite','birch',20.04,137.57,5.88,2,53281,
      {span:2.47,lace:1.31,stool:1.47,r:.15,crown:.229,lean:.417});
    placeTree('shore','birch',16.81,126.17,4.76,2,86251,
      {span:1.99,lace:1.17,stool:1.16,crown:.193});
    placeTree('flood','birch',15.74,132.09,3.28,2,61438,
      {span:1.44,stool:1.37,crown:.117,lean:.31,lace:.87});
    placeTree('silt','birch',19.33,133.92,5.37,2,73887,
      {span:2.05,stool:1.22,crown:.16,lean:-.284,lace:.83});
    placeTree('boulders','birch',15.87,136.06,2.18,3,41127,
      {span:1.172,stool:1.18,crown:.111,r:.057});
    placeTree('reedbed','birch',17.3,138.22,2.38,3,79418,
      {span:1.198,stool:1.33,crown:.12,lean:.712});
    placeTree('stonewall','birch',-13.63,55.45,5.28,2,91571,{lean:-.38});
    placeTree('slab','birch',-6.14,23.24,5.64,2,42308,{span:1.39});
  }
  function shelterbelts() {
    // Leave open pasture above the boulder field. The groves farther up are
    // dispersed along both banks with a more continuous tree line beyond.
    const r=dice(115037);
    const valleys=[
      [-72,-19,-43,135,17], [41,68,10,112,9], [29,50,-78,8,16],
      [-29,39,-170,-70,32], [-60,-19,-174,-40,14],
      [39,77,-159,-48,17], [-105,128,-209,-165,39]
    ];
    for(const [a,b,c,d,count] of valleys) {
      let planted=0;
      for(let i=0;i<count*5&&planted<count;i++) {
        const x=r(a,b), z=r(c,d);
        if(L.distance(x,z)<1.41 || !L.clearOfHouse(x,z,2.41) ||
          !clearOfTree(x,z,3.01) || !clearOfStreet(x,z,1.31)) continue;
        if(noise(x*.04,z*.035,577)<-.47) continue;
        const pine=r()<.176, height=pine?r(6.03,8.96):r(3.61,7.88);
        const tier=Math.abs(x)<35&&z>-97?3:4;
        placeTree('windbreak-'+L.grove.items.length,pine?'spruce':'birch',x,z,height,tier,r.i(2,640000));
        planted++;
      }
    }
    // Flood debris is highest on the outside of a bend. Broken birch
    // stems struck root there at different times. Leave large empty
    // snow fields between these coppices, rather than covering the plain.
    const colonies=[
      [-3.8,-56.2,3.56,5.28,6,1.32],[-9.1,-75.1,5.62,8.27,9,1.56],
      [-9.8,-91.3,5.1,8.42,7,1.33],[-12.7,-110.8,4.32,6.92,7,1.48],
      [-18.,-124.8,6.16,7.14,7,1.35],[-24.3,-161.6,7.37,11.62,14,1.51],
      [36.1,69.4,6.03,9.06,8,1.31],[41.8,36.1,8.73,4.87,8,1.44],
      [32.6,12.8,8.12,7.72,9,1.32],[38.6,-6.9,5.66,8.29,7,1.34]
    ];
    for(const [x,z,w,d,n,space] of colonies) {
      const characteristic=r(3.58,6.32), pull=r(-.713,.47);
      let live=0;
      for(let i=0;i<n*6&&live<n;i++) {
        const theta=r(0,L.TAU),rad=Math.sqrt(r());
        const a=x+w*rad*Math.cos(theta),b=z+d*rad*Math.sin(theta);
        if(!clearOfTree(a,b,space)||!clearOfStreet(a,b,.78)||
          !L.clearOfHouse(a,b,2.18)||L.distance(a,b)<.893||!clearOfTrack(a,b,1.04))continue;
        const height=characteristic*(1.132-.243*rad)*r(.53,1.24);
        const pine=height>4.97&&r()<.132;
        const id='coppice-'+L.grove.items.length;
        placeTree(id,pine?'spruce':'birch',a,b,pine?height+1.32:height,
          b> -67?3:4,r.i(51,901871),{
            crown:r(.133,.269),lean:pull+r(-.313,.39),lace:r(.68,1.22),stool:r(.71,1.01)
          });
        live++;
      }
    }
  }
  function setGrove() {
    L.grove=new Stamps(5.2);
    surveyed(); shelterbelts();
    if(L.setTundra) L.setTundra();
    for(const q of L.grove.items) q.y=L.height(q.x,q.z);
  }
  function treeMaterials() {
    return {birch:L.birch(),spruce:L.spruce(),needle:L.needle(),
      rime:L.rime(),snow:L.snow(),tip:L.icicle()};
  }
  // A solid fir needle is a separate, tiny, closed volume. Foliage can
  // dominate the frame's vertex budget even if only the base of the bole
  // is in shot. Keep the branch hierarchy during baking. Neighbouring sprays
  // within a branch are close enough to submit as one tight spatial cluster.
  // No vertex, facet or shadow silhouette is discarded.
  function enclosure(geo) {
    const existing=geo.boundingSphere;
    const p=geo.attributes.position.array;
    const centre=existing.center.clone();
    let extent=existing.radius;
    // Diameter seed from the farthest pair of extremal points. A second
    // sphere, grown about this seed, wins only if it fits the full set.
    const bounds=[0,0,0,0,0,0];
    for(let i=3;i<p.length;i+=3) {
      for(let j=0;j<3;j++) {
        if(p[i+j]<p[bounds[j]+j])bounds[j]=i;
        if(p[i+j]>p[bounds[j+3]+j])bounds[j+3]=i;
      }
    }
    let width=0,u=0,v=0;
    for(let x=0;x<6;x++)for(let z=0;z<x;z++) {
      const i=bounds[x],j=bounds[z];
      const d=sq(p[i]-p[j])+sq(p[i+1]-p[j+1])+sq(p[i+2]-p[j+2]);
      if(d>width){width=d;u=i;v=j;}
    }
    let a=(p[u]+p[v])*.5,b=(p[u+1]+p[v+1])*.5,c=(p[u+2]+p[v+2])*.5;
    let r=Math.sqrt(width)*.5;
    for(let i=0;i<p.length;i+=3) {
      const x=p[i]-a,y=p[i+1]-b,z=p[i+2]-c;
      const d=x*x+y*y+z*z;
      if(d>r*r) {
        const t=Math.sqrt(d),scale=(t-r)*.5/t;
        a+=scale*x;b+=scale*y;c+=scale*z;r=(r+t)*.5;
      }
    }
    if(r<extent) {centre.set(a,b,c);extent=r;}
    existing.center.copy(centre);
    existing.radius=extent+.00012;
    geo.computeBoundingBox();
  }
  function treeParts(tree) {
    const clusters=new Map();
    function spatial(kind,c) {
      const dx=kind==='needle'?.56:kind==='snow'?.87:1.13;
      const dy=kind==='needle'?.517:kind==='snow'?.874:1.22;
      const address=c?[Math.floor((c.x-tree.x)/dx),Math.floor((c.y-tree.y)/dy),
        Math.floor((c.z-tree.z)/dx)].join(','):'leader';
      const name=kind+':'+tree.id+':'+address;
      let batch=clusters.get(name);
      if(!batch) {
        batch={kind,baker:new L.Geometry(kind!=='tip'&&kind!=='snow')};
        clusters.set(name,batch);
      }
      return batch.baker;
    }
    spatial.finish=(group,materials)=>{
      for(const [name,{kind,baker}] of clusters) {
        const mesh=baker.send(group,materials[kind],name);
        if(mesh)enclosure(mesh.geometry);
      }
      clusters.clear();
    };
    return spatial;
  }
  function forest(scene) {
    const stand=new THREE.Group(); stand.name='Taiga and river birches';
    const materials=treeMaterials();
    const meadow=new Tiles(21);
    for(const tree of L.grove.items) {
      const separate=tree.tier<=1||tree.id==='paper'||tree.id==='brush';
      const batch=separate?new Tiles(17):meadow;
      const dissect=tree.id==='brush'&&!(__STAGE__&&N.q.has('wholeFir'));
      const part=dissect?treeParts(tree):kind=>batch.get(tree.x,tree.z,kind,!['tip','snow'].includes(kind));
      if(tree.species==='spruce') L.makeSpruce(tree,part);
      else L.makeBirch(tree,part);
      if(separate) {
        const group=new THREE.Group();
        group.name=tree.name;
        if(dissect)part.finish(group,materials);
        else batch.finish(group,materials);
        stand.add(group);
        if(__STAGE__) tree.object=group;
      }
    }
    meadow.finish(stand,materials);
    scene.add(stand);
  }
  Object.assign(L,{clearOfStreet,clearOfTree,clearOfTrack,setGrove,forest});
})(Land);
