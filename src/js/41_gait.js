// Gait in head coordinates. A stride comprises two unequal steps; vertical
// compression is sharp just after loading and extension is softer at midstance.
// This is an explicit trajectory, not integrated vibration. The small cadence
// drift and clavicle counter-roll remain on exactly the same phase at any t.
Built.gait = (() => {
  const {rad,turn,clamp,ease}=Built;
  const sin=Math.sin, cos=Math.cos;
  return (t,walkWeight=1)=>{
    const live=ease(19.35,20.98,t), pace=live*clamp(walkWeight);
    const s=t-21;
    const stride=turn*(.892*s+.028*sin(1.63*s)+.015*sin(.683*s+2.4)+.011*sin(2.51*s-1.2));
    const foot=2*stride+.095*sin(stride+.28);
    const exhale=turn*.255*(t-35)+.065*sin(.84*t);
    const fatigue=1+.052*sin(s*1.84+.2)+.039*cos(s*.712);
    const recoil=cos(foot-.38)-.115*cos(2*foot-.12);
    const shoulder=sin(stride-.36)+.09*sin(3*stride-.69);
    const x=pace*(.0203*shoulder+.0018*cos(foot))+
      live*(.0023*cos(.71*s)+.0018*sin(exhale));
    const y=pace*(.0337*recoil*fatigue+.0016*sin(stride-.57))+
      live*(.0026*sin(exhale+.18)+.00067*cos(2*exhale));
    const z=pace*(.0106*sin(foot-.87)+.0012*sin(2*foot+.2))+
      live*.00275*sin(exhale-.54);
    const pitch=rad*(pace*(.188*sin(foot-1.31)+.038*sin(2*foot-.4))+
      live*(.063*sin(exhale-.44)+.046*sin(.721*t)-.029*cos(2.15*t)));
    const roll=rad*(pace*(-.257*sin(stride-.71)+.046*sin(foot-.59))+
      live*(.031*sin(.64*t)+.019*cos(1.73*t)));
    const yaw=rad*(pace*(.179*sin(stride+.32)+.034*cos(foot+.19))+
      live*(.084*sin(.659*t)+.053*cos(1.32*t-.8)));
    return {x,y,z,pitch,yaw,roll};
  };
})();
