// Assembly after all chimneys, windows, street lamps and engine outlets have
// registered. Animation functions are absolute in time and do not integrate dt.
N.buildAir=function buildAir(scene) {
  const A=N.Air;
  if(__STAGE__) {
    A.studyLayer=i=>{
      const control=N.airStudy.value;
      return i<=control.y && Math.abs(i-control.x)>.25;
    };
  }
  const animate=[];
  A.stoves(scene);
  A.wisps(scene);
  A.lanterns(scene);
  A.exhales(scene,animate);
  A.spindrift?.(scene,animate);
  A.engine?.(scene,animate);
  A.cascade?.(scene,animate);
  A.dust?.(scene,animate);
  return {
    exposure(t,camera,plate) {
      A.integrateFields?.(t,camera,plate);
    },
    radiance(plate) {
      A.illuminateFields?.(plate);
    },
    pose(t,camera) {
      for(const update of animate) update(t,camera);
    }
  };
};
