// Survey points for fixed buildings. x,z are the centres of the ground-floor plates;
// the first dimension follows the front gable, the second follows the ridge. Each
// house keeps its plan, fenestration, paint and damage for the entire journey.
const Built = (() => {
  const rad = Math.PI / 180, turn = 2 * Math.PI;
  const clamp = (x,a=0,b=1) => Math.max(a,Math.min(b,x));
  const lerp = (a,b,t) => a+(b-a)*t;
  const ease = (a,b,t) => {
    const w = clamp((t-a)/(b-a));
    return w*w*w*(10+w*(-15+6*w));
  };
  const v = (x=0,y=0,z=0) => new THREE.Vector3(x,y,z);
  // Counter-stable, independent streams. Adding a new latch to one door cannot
  // alter the lighting or ornamentation of any other building.
  function salt(s) {
    s=Math.imul(s^(s>>>16),0x7feb352d);
    s=Math.imul(s^(s>>>15),0x846ca68b);
    return (s^(s>>>16))>>>0;
  }
  function stream(seed) {
    let i=0;
    const rnd=(a=0,b=1) => lerp(a,b,salt(seed+Math.imul(++i,0x9e3779b1))/4294967296);
    rnd.int=(a,b)=>Math.floor(rnd(a,b+1));
    rnd.one=list=>list[Math.floor(rnd(0,list.length))];
    rnd.fork=n=>stream(salt(seed+Math.imul(n,0x1b873593)));
    return rnd;
  }
  const houses=[];
  // tier affects only the tessellation of curved and weathered edges. There is
  // no viewer-dependent switching of models and no proxy for the hamlet.
  function site(id,kind,seed,x,z,w,d,deg,tier=0,options={}) {
    const r=stream(seed);
    const low=kind==='long'||kind==='cabin'||kind==='cottage';
    const base=r(.31,.46), storey=low?r(2.36,2.60):r(2.32,2.48);
    const floors=low?1:2;
    const rise=w*r(low?.31:.32,low?.415:.39);
    const eave=base+storey*floors+.08;
    const plan={id,kind,seed,x,z,w,d,yaw:deg*rad,tier,floors,storey,base,eave,rise,
      pack:r(.31,.44), porch:kind==='red'?'gallery':kind==='cabin'?'loggia':'canopy',
      entrance:0, wind:r(.18,.88), intensity:r(.82,1.14), ...options};
    // Where bedrooms occupy the roof space, the upstairs joists stay level
    // with a full storey but the rafters bear on a lower knee wall.
    if(options.snowCourse) {
      // An extra masonry course holds the lower floor above a rising yard.
      // Preserve ridge level where the joist spacing permits it.
      plan.base+=options.snowCourse;
      plan.storey=Math.max(2.25,plan.storey-options.snowCourse/floors);
    }
    plan.eave=plan.base+plan.storey+(floors-1)*(plan.knee??plan.storey)+.08;
    houses.push(plan);
    return plan;
  }

  // Twelve buildings along the west bank. The first and second face both the
  // road and river; the last is seen across the track from the water's edge.
  site('quay','red',121,-22.8,105.1,7.48,9.49,66,0,{porch:'canopy',base:.52});
  site('upper','grey',122,-38.2,99.8,7.03,8.71,9,1,{porch:'gallery'});
  site('slope','red',123,-26.1,72.8,6.98,9.35,-11,1,{porch:'gable'});
  site('garnet','red',131,-14.39,69.1,6.95,8.57,46,0,{porch:'gallery',base:.66,rise:2.25});
  site('pearl','grey',132,-12.11,46.05,6.58,8.46,-1,0,{porch:'canopy',rise:2.44});
  site('annex','cream',133,-27.6,49.5,6.61,8.17,40,1,{porch:'loggia'});
  site('gate','red',134,-12.02,27.1,6.52,8.58,54,0,{porch:'gable',base:.39,rise:2.13,snowCourse:.572});
  site('lantern','cream',135,-2.95,2.34,7,8.91,-12,0,
    {porch:'square',bay:true,rise:3.21,storey:2.54,knee:1.67,pack:.35});
  site('courtyard','red',136,-20.5,2.9,6.49,9.78,63,1,{porch:'canopy'});
  site('low','long',137,-8.68,-19.72,3.94,5.12,98,0,
    {entrance:2,intensity:.677,rise:1.184,storey:2.29,pack:.362});
  site('steps','red',138,-9.02,-30.8,6.16,7.27,5,0,
    {entrance:1,porch:'gallery',intensity:.66,rise:1.86,storey:2.30,knee:1.87});
  site('bank','cottage',139,-8.83,-55.2,4.62,7.14,81,0,
    {entrance:3,porch:'loggia',intensity:.53,base:.52,rise:2.02,openLoft:true});

  // The strand across the water: gables are deliberately staggered between
  // courts. The setback row is visible in the opening aerial, then obliquely
  // again at the end of the take.
  site('boathouse','cabin',202,35.7,-27.7,5.38,8.45,-19,1);
  site('store','grey',204,45.8,-42.3,6.95,9.1,-32,1,{intensity:.53});
  site('east-low','cabin',205,25.7,-61.4,4.97,7.33,-17,1,{intensity:.56});
  site('east-grey','grey',207,26.46,-17.6,5.37,7.39,-23,1,{intensity:.41});
  site('east-railing','cabin',208,31.0,-49.3,5.58,9.19,8,0,
    {intensity:.69,entrance:3,landing:0});
  site('east-stove','cabin',209,32.9,-68.6,5.04,7.51,9,0,{intensity:.66});
  site('east-loft','cabin',211,46.8,-63.74,6.15,8.43,-18,1,{intensity:.53});
  site('east-jetty','cabin',212,17.8,-84.46,6.18,9.29,34,1,
    {intensity:.41,storey:2.457,rise:1.931,pack:.421});
  site('east-ridge','cabin',215,44.42,-82.9,5.42,7.55,29,1,{intensity:.48});

  // The high hamlet. This is the same joinery as on the river houses, not a
  // scattering of bright dots. Independent seeds govern roof loads and rooms.
  site('upper-red','long',311,-21.88,-52.64,4.97,6.92,35,1,{intensity:.63});
  site('upper-east','cottage',312,28.1,-89.3,5.4,8.8,-28,1,{intensity:.41});
  site('upper-west','cabin',313,-18.0,-77.2,5.9,8.1,-17,1,{intensity:.56});
  site('upper-hill','long',314,-23.5,-99.3,5.7,9.0,74,2,{intensity:.44,snowCourse:.248});
  site('upper-wall','grey',315,20.8,-107.2,6.48,8.32,-18,2,{intensity:.62,rise:2.931});
  site('upper-court','cream',316,-24.0,-116.3,6.54,8.92,9,2,{intensity:.51});
  site('upper-river','cabin',317,27.2,-128.6,6.4,9.5,41,2,{intensity:.51,snowCourse:.396});
  site('upper-cold','red',318,3.2,-150.5,6.18,8.89,-19,2,{intensity:.33,snowCourse:.487});
  site('upper-end','cottage',319,17.4,-162.2,7.2,9.4,-21,2,{intensity:.50});

  // The two bridge shoes are levelled at build time against the banks. The
  // bearings are not perpendicular to the river; this spans a frozen side run.
  const bridge={x:.25,z:36,w:2.6,d:8.32,yaw:-.035};
  const lights=[
    [-16.87,109.13],[-10.67,81.4],[-7.5,58.0],[-1.75,35.67],[1.65,16.1]
  ];
  const fences=[
    ['quay-left','picket',[[-29,112],[-22.8,111.87],[-17.7,111.24]]],
    ['quay-bank','picket',[[-14.72,109.65],[-14.15,105.5],[-13.91,101.1],[-13.28,97]]],
    // A way down to the landing breaks this run at the gallery steps.
    ['garnet-bank','rail',[[-5.02,71.27],[-4.49,69.51],[-4.12,67.46]]],
    ['grey-bank','picket',[[-5.94,57.1],[-4.39,53],[-2.92,47.3],[-2.24,41.1]]],
    ['gate-left','picket',[[-9.73,22.6],[-6.25,22.05],[-2.26,22.24],[-1.93,24.56]]],
    ['garden','picket',[[-12.74,17.2],[-9.8,18.18],[-5.47,18.94],[-2.82,19.06],[-1.09,18.96]]],
    ['garden-gap','picket',[[2.82,18.91],[5.81,18.34],[6.54,16.78],[6.73,13.1],[6.41,9.33],[6.26,6]]],
    ['lane','rail',[[6.26,6],[5.88,2.12],[5.51,-1.95],[5.21,-4.31]]],
    ['grove','rail',[[4.67,-7.03],[4.51,-10.56],[4.12,-13.75],[3.86,-16.31]]],
    ['east','rail',[[24.36,-41.66],[23.52,-44.18],[23.24,-47.04]]],
    ['jetty','rail',[[14.7,-69.6],[17.42,-70.24],[20.77,-70.44],[23.89,-71.95]]],
    ['orchard','picket',[[-14.1,-46.28],[-12.93,-42.9],[-10.07,-42.4],[-7.44,-42.71]]],
    ['east-return','rail',[[23.24,-49.45],[23.44,-53.9]]]
  ];
  const materials=Object.create(null);
  const part=(id)=>houses.find(h=>h.id===id);
  const assembly={houses,bridge,lights,fences,part,materials,rad,turn,clamp,lerp,ease,v,salt,stream};
  return assembly;
})();
