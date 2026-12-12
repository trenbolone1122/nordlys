// RADIATION FROST AND WIND RIME / a shell in its own right
//  1  Continuous milk-white sheath           2  Extra deposition on the upwind face
//  3  Nucleating nodes                       4  Radial bouquets of plate and needle ice
//  5  Milky inclusions                       6  Late transparent basal growth
//  7  Six-fold prismatic grain               8  Dendritic side branches
//  9  Micro-pits and internal shadow        10  Anisotropic plate-face reflections
// 11  A transmitted edge                   12  Pore-scale normal field
// 13  Discrete lunar glints                 14  Sky and aurora in the clearest tips
// 15  Contact stain near wet wood           16  Granular fall-back on small twigs
// 17  Warm reflections from the village     18  Feathered tip and secondary spines
// 19  Extinction by dark wood under the thin new ice of weeping shoots
((L)=>{
  const {TAU,v3,up,sat,mix,smooth,noise,spine,sweep,fruit}=L;
  const wind=v3(-.774,.456,.439).normalize();
  function crossWind(axis) {
    const u=wind.clone().addScaledVector(axis,-wind.dot(axis));
    if(u.lengthSq()<.013) u.crossVectors(v3(.32,.91,-.26),axis);
    return u.normalize();
  }
  // Hexagonal ice columns taper from a dirt particle near the woody surface.
  // A broad plate on a short stalk and a long narrow prismatic spike have
  // different axial profiles. No plane is repeated or turned towards the eye.
  function prism(g,p,d,length,w,r,plate) {
    const u=crossWind(d),v=v3().crossVectors(d,u);
    const spin=r(0,TAU), phase=r(),age=r(.14,.96),kind=plate?2:1;
    const profile=plate?
      [[0,.37],[.68,.61],[.757,.98],[.91,1],[1,.61]]:
      [[0,.43],[.187,.883],[.802,1],[1,.312]];
    let old;
    for(const [t,rho] of profile) {
      const j=g.count;
      const a=p.x+d.x*length*t,b=p.y+d.y*length*t,c=p.z+d.z*length*t;
      const radius=rho*w;
      for(let k=0;k<6;k++) {
        const theta=TAU*k/6+spin;
        const x=Math.cos(theta)*radius,y=Math.sin(theta)*radius;
        g.vertex(a+u.x*x+v.x*y,b+u.y*x+v.y*y,c+u.z*x+v.z*y,
          k/6,t*length,radius,age,kind,phase);
      }
      if(old!==undefined) g.strip(old,j,6);
      if(!t||t===1) for(let k=1;k<5;k++) g.tri(j,j+k,j+k+1,!t);
      old=j;
    }
  }
  function frostFans(g,joint,axis,radius,r,count=5) {
    const u=crossWind(axis),v=v3().crossVectors(axis,u);
    const θ=r(-.87,.87);
    const spread=r(.44,2.91);
    const origin=joint.clone().addScaledVector(u,radius*.55);
    for(let n=0;n<count;n++) {
      const angle=θ+spread*((n+r(-.38,.36))/count-.5);
      const tilt=r(-.76,.794);
      const d=u.clone().multiplyScalar(Math.cos(angle))
        .addScaledVector(v,Math.sin(angle)).addScaledVector(axis,tilt).normalize();
      const plate=r()<.266;
      const h=r(.0028,.0154)+Math.min(.011,.55*radius);
      const w=h*(plate?r(.147,.373):r(.058,.127));
      const p=origin.clone().addScaledVector(axis,r(-1.19,1.29)*radius);
      prism(g,p,d,h,w,r,plate);
    }
  }
  function feather(g,base,tip,radius,r) {
    // Hoar feathers grow out from alternating points on the needle, with
    // a directional preference for the cold, exposed side. Faceting a
    // quadrilateral root to one point leaves a genuinely sharp silhouette.
    const direction=tip.clone().sub(base);
    const span=direction.length();
    if(span<.003)return;
    direction.normalize();
    const u=crossWind(direction),v=v3().crossVectors(direction,u);
    const teeth=r.i(6,13),spin=r(-.91,.91);
    for(let i=0;i<teeth;i++) {
      const t=(i+r(.03,.83))/teeth;
      const a=spin+(i%2?1:-1)*r(.53,1.67);
      const side=u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v,Math.sin(a));
      const axis=side.clone().addScaledVector(direction,r(.14,.87)).normalize();
      const orth=v3().crossVectors(axis,direction).normalize();
      const length=r(.0034,.0156)*(.62+.38*Math.sin(t*Math.PI))+radius*.71;
      const p=base.clone().lerp(tip,t).addScaledVector(side,.293*radius);
      const width=Math.min(span/teeth*.427,r(.00059,.00213));
      const start=g.count,phase=r();
      for(let j=0;j<4;j++) {
        const angle=j*TAU/4;
        const corner=p.clone().addScaledVector(direction,width*Math.cos(angle))
          .addScaledVector(orth,.491*width*Math.sin(angle));
        g.point(corner,j/4,0,width,.263,4,phase);
      }
      const peak=p.clone().addScaledVector(axis,length);
      const end=g.point(peak,.5,length,.00009,.169,4,phase);
      g.quad(start,start+1,start+2,start+3,true);
      for(let j=0;j<4;j++)g.tri(start+j,start+(j+1)%4,end);
      if(phase<.29&&width>.00068&&length>.0068) {
        // Secondary bevels grow from the face of the blade rather than
        // pointing radially away like another set of conifer needles.
        const attachment=p.clone().lerp(peak,.403+phase);
        const sideStep=direction.clone().multiplyScalar(i%2?1:-1);
        const rho=width*(.14+.49*phase);
        const q=g.count;
        g.point(attachment.clone().addScaledVector(axis,-rho),0,0,rho,.193,4,phase);
        g.point(attachment.clone().addScaledVector(orth,rho),.333,0,rho,.193,4,phase);
        g.point(attachment.clone().addScaledVector(axis,rho),.667,0,rho,.193,4,phase);
        const spur=attachment.clone().addScaledVector(sideStep,.247*length)
          .addScaledVector(axis,length*(.239+.381*phase));
        g.point(spur,1,.36*length,.000062,.13,4,phase);
        g.tri(q,q+2,q+1);g.tri(q,q+1,q+3);g.tri(q+1,q+2,q+3);g.tri(q+2,q,q+3);
      }
    }
  }
  function hoary(g,path,radii,tree,order,exposure,r) {
    // Longitudinal ridges are spun around the actual growth axis.
    // The eccentric centre of the jacket builds up with the wind. Keep
    // a thin continuous lee skin on fine twigs. On old, thicker forks the
    // sleeve is eccentric; splinters of the windward shoulder can be bare.
    const grade=tree.tier;
    const n=path.length;
    const nodes=[],sizes=[];
    const load=tree.lace*(.673+.457*exposure);
    const axis=v3();
    const fine=order>2;
    const coats=(fine?r(.0063,.0146):r(.0037,.0091))*(grade===0?(fine?.427:.489):1+.136*grade);
    const branchIce=coats*load;
    const stochastic=r(.42,.87);
    const sides=fine?[7,5,4,3,3][grade]:[9,6,4,3,3][grade];
    const scabrous=r(.13,.241);
    const azimuth=r();
    for(let i=0;i<n;i++) {
      const p=path[i],t=i/(n-1);
      axis.subVectors(path[Math.min(i+1,n-1)],path[Math.max(i-1,0)]).normalize();
      const deposition=smooth(.22,.83,t);
      const lee=1-.61*Math.abs(wind.dot(axis));
      const grain=noise(p.x*4.54+p.y*1.72,p.z*5.56,tree.seed+order*137);
      const amount=branchIce*(.795+.212*deposition+grain*.236)*(.684+.409*lee);
      const growth=crossWind(axis);
      const age=tree.species==='birch'?smooth(.0034,.015,radii[i]):0;
      const exposure=smooth(-.381,.713,axis.x-.461*axis.z-.26*axis.y);
      const scour=smooth(.41,.03,t)*(.594+.406*exposure)+.55*exposure;
      const recess=age*smooth(.327,1.026,scour+.31*grain);
      const base=p.clone().addScaledVector(growth,amount*(.29-1.396*recess));
      nodes.push(base);
      sizes.push(radii[i]+amount*(1-(grade?.676:.862)*smooth(.67,1.,t))*(1.-.447*recess));
    }
    sweep(g,nodes,sizes,sides,{part:0,age:[stochastic,stochastic*.633],
      rough:grade>2?.102:scabrous,phase:azimuth,seed:tree.seed+order,
      periodic:false,twist:r(-.47,.57),closed:grade<2||!fine});
    if(grade>=2)return;
    if(!grade&&fine) {
      const last=nodes.length-1;
      const seed=Math.floor(1e9*L.hash(783*path[0].x,836*path[0].z,tree.seed));
      feather(g,nodes[last-1],nodes[last],sizes[last-1],L.dice(seed));
    }
    const twigCount=grade===0?(fine?.36:.77):(fine?.054:.152);
    if(r()<twigCount) {
      const f=r(.179,.991);
      const here=spine(nodes,f),a=spine(nodes,sat(f-.14));
      const dir=here.clone().sub(a).normalize();
      const thick=mix(sizes[0],sizes[n-1],f);
      const nucleus=here.clone().addScaledVector(crossWind(dir),thick*.71);
      fruit(g,nucleus,dir,r(.0039,.0141),thick*r(.541,.914),[.31,.96,1,.451],5,
        {part:3,phase:r(),age:r(.31,.87),rough:.22,periodic:false});
      if(r()<.782) frostFans(g,nucleus,dir,thick*.619,r,r.i(2,6));
    }
  }
  const frost=/* glsl */`
    // The hoar grain is a stack of nested hexagonal growth fronts. A long
    // central spine has shorter arms at sixty degrees; their length decreases
    // towards the apex. Its cross-section controls both shading and relief.
    vec3 hoarHabit(vec2 coordinate,float pixel,float angle) {
      vec2 xy=coordinate/.0125;
      vec2 id=floor(xy);
      vec3 h=landHash(id,679u);
      vec2 q=cSpin(angle+h.x*1.04719755)*(fract(xy)-.5);
      float d=length(q);
      float bearing=atan(q.y,q.x);
      float sector=mod(bearing+PI/6.,PI/3.)-PI/6.;
      vec2 v=d*vec2(cos(sector),sin(sector));
      float span=.22+.186*h.y;
      float column=max(v.x,.8660254*abs(v.y)+v.x*.5);
      float edge=column-span;
      float blur=pixel*80.;
      float enclosed=1.-cRamp(.015,.017+blur,edge);
      float rim=cBand(edge,.043,.019+blur);
      vec2 sectorVec=vec2(v.x,abs(v.y));
      float trunk=cBand(sectorVec.y,.019,.017+blur);
      float step=sectorVec.x-sectorVec.y*.57735;
      float stemLines=abs(fract(11.*step+.53)-.5);
      float arms=cBand(stemLines,.126,.093+blur*7.);
      arms*=1.-smoothstep(.01,.13+.052*h.z,sectorVec.y);
      float resolution=cBW(blur*1.8);
      return vec3(enclosed,rim,enclosed*max(trunk,arms))*resolution;
    }
    float hoarStars(vec2 q,vec3 N,vec3 V,float phase) {
      // Rare, coherent crystal glints remain attached to the same cluster.
      // Derivatives are evaluated on unwrapped chart coordinates.
      vec2 field=q/.0056;
      vec3 h=landHash(floor(field),47883u);
      vec2 point=fract(field)-(.217+.566*h.xy);
      float subpixel=cFacetFilter(point,dFdx(field),dFdy(field),.094);
      vec3 T=cTangent(N),B=cross(T,N);
      float angle=TAU*phase+h.z*1.04719755;
      vec3 axis=normalize(N*.372+uMoon*.44+T*cos(angle)+B*sin(angle));
      float ca=abs(dot(normalize(uMoon+V),axis));
      float glitter=smoothstep(.834,1.,ca);
      return subpixel*(glitter*glitter+.057)*smoothstep(.231,.91,h.y);
    }
    void shadeRime(inout Surface s,vec3 P,vec3 V) {
      float radius=vPlant.x;
      float mature=vPlant.y;
      float partIndex=floor(.5+vPlant.z);
      float needle=float(partIndex==1.);
      float plate=float(partIndex==2.);
      float nucleus=float(partIndex==3.);
      float phase=vPlant.w;
      float blossom=float(partIndex==4.);
      float branch=1.-sat(plate+needle+nucleus);
      float pixel=cMetres(P);
      float side=sat(.35-.626*s.Ng.x+.393*s.Ng.y+.432*s.Ng.z);
      vec2 q=plantCoord(vUv,radius)+vec2(1.07,.939)*phase;
      vec3 T=axialFibre(P,vUv,s.Ng);
      float blur=1.-cBW(pixel/.0091);
      float h=0.;
      s.albedo=vec3(.141);
      if(passVisible(1.)) {
        s.albedo=vec3(.667,.728,.766);
        s.F0=vec3(.018);
        s.rough=.54;
        s.wrap=.247;
        s.trans=.193;
        s.transColor=vec3(.61,.79,.961);
      }
      markPass(1.,s.albedo*branch);
      float plume=side*(.69+.31*noise3(P*13.61));
      if(passVisible(2.)) {
        s.albedo+=vec3(.158,.149,.121)*plume;
        s.rough+=.147*plume;
        s.emissive+=vec3(.054,.071,.082)*(.83+plume*.37)*branch;
      }
      markPass(2.,vec3(.61,.782,1.)*plume);
      if(passVisible(3.)) {
        s.albedo*=1.-.076*nucleus;
        s.ao*=1.-.136*nucleus;
        s.rough+=.083*nucleus;
      }
      markPass(3.,vec3(.97,.622,.21)*nucleus);
      if(passVisible(4.)) {
        s.rough=mix(s.rough,.268,plate+.78*needle);
        s.coat+=.27*needle+.421*plate;
        s.coatRough=.102;
      }
      markPass(4.,vec3(needle+.16*plate,.63*plate,plate));
      float air=smoothstep(.47,.768,noise3(P*241.+phase*12.77));
      float scatter=sat(air*.64+.47*mature+.094*plume);
      if(passVisible(5.)) {
        s.albedo=mix(s.albedo,vec3(.75,.799,.845),.52*scatter);
        s.trans*=1.-.286*scatter;
      }
      markPass(5.,vec3(scatter));
      float core=(1.-mature)*(.63+.37*(1.-side));
      float clearIce=sat(core+.31*plate+.21*needle-.276*air);
      if(passVisible(6.)) {
        s.rough=mix(s.rough,.14,.521*clearIce);
        s.trans+=.214*clearIce;
        s.albedo*=1.-clearIce*vec3(.157,.119,.083);
      }
      markPass(6.,vec3(.36,.796,1.)*clearIce);
      vec3 habit=hoarHabit(q,pixel,TAU*phase);
      if(passVisible(7.)) {
        h+=.00039*habit.x+.00021*habit.y;
        s.albedo+=.076*habit.y;
      }
      markPass(7.,vec3(.041,.27,.4)*habit.x+vec3(.413,.658,.712)*habit.y);
      if(passVisible(8.)) {
        s.albedo+=.074*habit.z;
        h+=.00041*habit.z;
      }
      markPass(8.,vec3(habit.z));
      float hole=smoothstep(.541,.86,noise3(P*162.07)+.129*air);
      hole*=1.-blur;
      if(passVisible(9.)) {
        h-=.0013*hole;
        s.ao*=1.-.226*hole;
      }
      markPass(9.,vec3(hole));
      float inLight=moonShadow(P,s.Ng);
      float spark=plantLongLobe(T,s.Ng,V,uMoon,.217,.471);
      float scatterPlate=spark*(.19+.812*clearIce)*inLight;
      if(passVisible(10.)) s.emissive+=uMoonColor*.011*scatterPlate;
      markPass(10.,vec3(scatterPlate));
      float edge=1.-sat(abs(dot(s.Ng,V)));
      float broadHalo=pow(edge,1.76)*sat(.528+.47*dot(-V,uMoon));
      if(passVisible(11.)) {
        s.trans+=.117*broadHalo;
        float glittering=1.-smoothstep(.22,.739,1.+dot(V,uMoon));
        s.emissive+=vec3(.123,.166,.192)*broadHalo;
        s.emissive+=vec3(.102,.124,.139)*blossom*(.45+.55*glittering);
      }
      markPass(11.,vec3(broadHalo));
      float crystals=cField3(P*291.16);
      vec3 newNormal=cBump(s.Ng,P,h+.00024*crystals,.53);
      if(passVisible(12.)) s.N=newNormal;
      markPass(12.,vec3(.41)+(newNormal-s.Ng)*1.26);
      float points=hoarStars(q,newNormal,V,phase);
      if(passVisible(13.)) s.emissive+=vec3(4.16,5.87,6.62)*points*(.091+inLight*.909);
      markPass(13.,vec3(11.4*points));
      vec3 mirror=reflect(-V,newNormal);
      vec3 spectrum=sky(mirror,.31)*clearIce*sat(.44+.56*mirror.y);
      if(passVisible(14.)) s.emissive+=spectrum*(.16+.33*edge);
      markPass(14.,spectrum*4.);
      float trapped=branch*mature*(1.-side)*smoothstep(.002,.013,radius);
      if(passVisible(15.)) s.albedo*=1.-trapped*vec3(.314,.298,.271);
      markPass(15.,vec3(.8,.436,.21)*trapped);
      float diffuse=blur*(.346+.654*sat(.7-radius*17.));
      if(passVisible(16.)) {
        s.rough=mix(s.rough,.708,.71*diffuse);
        s.emissive+=vec3(.039,.052,.062)*diffuse;
        s.wrap+=.074*diffuse;
      }
      markPass(16.,vec3(diffuse));
      vec3 lamplight=warmReflection(P,mirror,.176);
      float polished=sat(.21+plate+.44*needle+.377*clearIce-.211*scatter);
      vec3 warmCatch=lamplight*(.01+.043*polished)*(.28+.72*edge);
      if(passVisible(17.)) s.emissive+=warmCatch;
      markPass(17.,warmCatch*6.1);
      float comb=blossom*(.36+.64*pow(edge,2.1))*(.7+.3*side);
      if(passVisible(18.)) {
        s.albedo=mix(s.albedo,vec3(.827,.891,.928),.43*comb);
        s.emissive+=sky(normalize(mirror+vec3(0.,.86,0.)),.261)*comb*.39;
        s.trans+=.137*comb;
      }
      markPass(18.,vec3(.743,.891,.97)*comb);
      float whips=float(partIndex==5.);
      // Near the young, narrow shoot the frost is thin enough to see the
      // dark cuticle beneath it. Its concentration falls on the windward edge.
      float iceDepth=radius*(.227+mature+.33*side);
      float collar=whips*exp(-iceDepth*38.7)*(.746+.24*(1.-side));
      if(passVisible(19.)) {
        s.albedo=mix(s.albedo,vec3(.102,.076,.064),collar);
        s.ao*=1.-.43*collar;
        s.emissive*=1.-.913*collar;
        s.trans*=1.-.742*collar;
      }
      markPass(19.,vec3(.71,.48,.24)*collar);
    }
  `;
  L.rime=()=>L.plantMaterial('rime','Milky rime and hoar platelets',frost,
    'shadeRime(s,P,V);','vec3(.768,.8,.845)');
  Object.assign(L,{frostFans,feather,hoary});
})(Land);
