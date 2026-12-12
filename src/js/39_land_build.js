// The same world feeds both the hero camera and the independent material stages.
((L)=>{
  function build(scene) {
    const seat=L.snowpack(scene);
    L.mountains(scene);
    L.waterway(scene);
    L.shoreline(scene);
    L.forest(scene);
    L.tundra(scene,seat);
  }
  L.build=build;
})(Land);
