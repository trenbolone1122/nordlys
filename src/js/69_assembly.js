// Emitters must be registered before sky/air construction. All site-space
// positions are baked in metres; only the clothed hands and sprung parts move.
(() => {
  const M=Built.materials;
  Built.init=()=> {
    M.snow=Land.snow();
    M.ice=Land.icicle();
    const surface=Built.stockFinish(), radiance=Built.lightFinish();
    for(const kind of ['wood','roof','stone','iron']) M[kind]=surface;
    for(const kind of ['window','wick','glass']) M[kind]=radiance;
    if(!N.block) {
      M.wood=Built.pineMaterial();
      Built.foundry();
      M.window=Built.glazing();
      M.roof=Built.sheeting();
      M.pack=Built.roofSnow();
      Built.masonry();
    }
  };
  Built.build=scene=>{
    Built.buildHouses(scene);
    if(Built.street) Built.street(scene);
    if(!N.block&&Built.sled) Built.sled(scene);
    if(!N.block&&Built.quay&&!(__STAGE__&&N.q.has('noYard'))) {
      Built.quay.materials();
      Built.quay.make(scene);
    }
    if(!N.block&&Built.hands) Built.hands(scene);
  };
  Built.pose=(t,camera)=>{
    if(Built.handsPose) Built.handsPose(t,camera);
    if(Built.sledPose) Built.sledPose(t);
  };
})();
