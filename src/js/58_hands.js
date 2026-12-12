// A single inspection. The feet, the rest of the walker and his shadow do
// not exist in this scene. Each wrist has its own rise, supination and fall,
// expressed in the eye's undithered frame. No screen-space pose or overlay.
(() => {
  const {v,rad,turn,ease,lerp}=Built;
  const {sin,cos}=Math;
  const lift=(t,delay)=>ease(35.922+delay,37.234+delay,t);
  const lower=(t,delay)=>ease(40.644+delay,41.572+delay,t);
  const raised=(t,delay)=>lift(t,delay)*(1.-lower(t,delay*.41));
  function articulation(t,joint) {
    const {side,shoulder,glove,sleeve,curl}=joint;
    const left=side<0;
    const delay=left?.057:-.013;
    const high=raised(t,delay);
    const up=lift(t,delay),down=lower(t,delay*.41);
    const palm=ease(38.232+delay,39.421+delay,t);
    const returnBack=ease(40.036+delay,40.821+delay,t);
    const turnOver=palm*(1.-returnBack);
    const settle=turnOver*turnOver;
    const twist=side*turnOver;
    const outward=sin(turnOver*Math.PI);
    const u=t-37.43;
    // Tremor is predominantly in the wrist after the effort of holding the
    // arms in air; tiny higher-frequency components are not step noise.
    const muscle=.612*sin(turn*7.829*u+side*1.37)+.331*sin(turn*9.241*u+side)+
      .212*cos(turn*11.14*u+side*2.173);
    const slow=.61*sin(turn*.716*u+.51*side)+.39*sin(turn*.423*u+side*1.43);
    const breath=sin(1.84*u+.382);
    const rebound=sin(Math.PI*up)*up*(1.-down);
    const lag=(up-.5)*.007*(1.-up);
    const rest=(left?.0017:-.0012)+.0022*slow+.0013*breath+.00019*muscle;
    const span=.176+.003*slow+.0097*outward+.009*turnOver+side*.0029*settle;
    const x=side*lerp(.226,span,high)+.0022*sin(2.47*u)+lag;
    const y=lerp(-.542,-.096,high)+rest+.037*rebound+.0039*turnOver-.013*outward+.0067*side*settle;
    const z=lerp(-.291,-.485,high)-.0074*slow-.0037*side+.021*turnOver-.007*outward-.0084*side*settle;
    shoulder.position.set(x,y,z);
    const lay=(left?-.45:.32)+.33*slow+.124*muscle;
    const roll=side*(lerp(29.1,20.23,high)-6.47*turnOver+.84*slow)+.68*slow+.34+2.28*settle;
    const pitch=lerp(-71.6,-21.8,high)+2.7*slow+.93*side+3.4*turnOver+lay-2.41*side*settle;
    const yaw=side*(5.37-3.76*turnOver)+1.22*breath-2.47*settle;
    shoulder.rotation.set(pitch*rad,yaw*rad,roll*rad,'ZXY');
    // The sleeve slips on the wrist instead of winding through half a turn.
    const spin=twist*(174.7+1.45*slow)+side*(2.27*slow+.41*muscle)+5.87*settle;
    glove.rotation.set(rad*(.511*slow+.187*muscle),spin*rad,rad*(.547*slow),'YXZ');
    sleeve.rotation.set(-.066+slow*.014,.216*spin*rad,side*.061,'ZXY');
    const flex=.049+.038*turnOver+.023*slow+.047*outward+.0045*muscle+(left?.091:.029)*settle;
    const thumb=.043+.082*turnOver+.19*outward+.027*cos(3.97*u+side*.5)+.102*side*settle;
    const thenar=.041+.123*turnOver+.063*outward+.011*slow+(left?.061:.128)*settle;
    curl.value.set(flex,thumb,thenar,side);
  }
  let root;
  const arms=[];
  function pose(t) {
    if(!root) return;
    root.visible=t>35.831&&t<41.747;
    if(!root.visible) return;
    const view=N.head(t);
    root.position.copy(view.pos);
    root.rotation.set(view.el,-view.az,view.roll,'YXZ');
    for(const joint of arms) articulation(t,joint);
    root.updateMatrixWorld(true);
  }
  function build(scene) {
    root=new THREE.Group();
    root.name='Wool / inspection';
    root.userData.dynamic=true;
    root.userData.cast=false;
    for(const side of [-1,1]) arms.push(Built.knitPair(root,side));
    scene.add(root);
    if(__STAGE__) {
      root.userData.built=true;
      Built.handStudy={root,arms};
    }
    pose(0);
  }
  Built.hands=build;
  Built.handsPose=pose;
})();
