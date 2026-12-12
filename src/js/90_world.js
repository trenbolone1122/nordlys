// Staging order is significant. Occupancy and all fixed emitter registrations
// precede the air simulation, shadow culling and the first exposure.
N.world=async function world() {
  const scene=new THREE.Scene();
  scene.name='Nordlys';
  const ground=typeof Land==='undefined'?{}:Land;
  const village=typeof Built==='undefined'?{}:Built;
  await ground.init?.();
  // Optical bench: retain the terrain grade and eye trajectory, remove
  // occluders. Never used for comparison, ship, or the official G7 locks.
  if(__STAGE__ && N.q.has('planetarium'))
    return {scene,items:[],pose(){},air:null};
  await village.init?.();
  await ground.build?.(scene);
  await village.build?.(scene);
  const air=N.buildAir&&!N.block?N.buildAir(scene):null;
  const items=N.prepare(scene);
  function pose(t,camera) {
    ground.pose?.(t,camera);
    village.pose?.(t,camera);
    air?.pose(t,camera);
  }
  return {scene,items,pose,air};
};
