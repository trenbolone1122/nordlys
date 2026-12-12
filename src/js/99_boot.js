window.DURATION=60;
window.ready=(async()=>{
  const canvas=document.getElementById('film');
  const film=new N.Film(canvas);
  const world=await N.world();
  film.bind(world);
  const render=t=>film.renderAt(+t);
  window.renderAt=render;
  if(__STAGE__) {
    window.__stage={N,Land:typeof Land==='undefined'?null:Land,Built:typeof Built==='undefined'?null:Built,
      THREE,scene:world.scene,film};
    console.log('Nordlys',__BUILD__,world.items.length,'drawables',N.lights.length,'practicals',
      film.shadows.bank.ids.length,'lamp projections');
  }
  if(!N.q.has('w')&&!N.q.has('spp')) render(0);
})();
