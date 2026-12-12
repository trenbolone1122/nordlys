// RIPARIAN MEADOW / rooted, finite-thickness vegetation at snow level
//  1 Individual thermal wells                 2 Root discs, hummocks and shade
//  3 Bent, rolled and twisted leaves           4 Shattered stubble
//  5 Inflorescence and awns                    6 Frost fans along the cut margin
//  7 Alternate dwarf birch and willow stools   8 Rimed first, second and third years
//  9 Winter catkins and bud scales            10 Intercepted powder and fallen twigs
// 11 Needles, flakes and litter below the trees
// 12 Progressive blade flexion and a bent, crystalline neck at the knot
// 13 Buried generations and two wind channels through the bank
// 14 Permanent hinges, leaning spikes and combed tufts after a thaw
// The stalk and shrub cuticle have separate optical descriptions in 32.
((L)=>{
  const {TAU,v3,dice,mix,sat,smooth,sq,noise,Stamps,Tiles,spine,sweep,fruit}=L;
  function barePatch(x,z,r) {
    for(const q of L.moor.at(x,z)) {
      const d=sq(q.x-x)+sq(q.z-z);
      if(d<sq((q.root+r)*.631))return false;
    }
    return true;
  }
  function lodging(x,z) {
    // A venturi at the fence scours a tongue through last year's stems.
    // On the lee side, drift buries their feet. Only the stiffer tussocks
    // on the projecting noses stand clear of the load. The field varies
    // across one tuft as well as between neighbouring groups.
    const swing=.467*noise(.72*x,.683*z,10715);
    const run=x+.42*z+swing;
    const beam=noise(.963*run,.279*z,593)+.573*noise(1.87*run,.613*z,133);
    const loss=smooth(-.717,.279,beam);
    const lane=smooth(2.66,3.691,x)*smooth(7.1,5.561,x)*
      smooth(6.61,2.18,z)*smooth(-13.78,-11.19,z);
    const opening=smooth(-11.47,-8.65,z)*smooth(-4.35,-5.51,z);
    const bare=smooth(.77,.17,Math.abs(z+9.429-.34*x+.17*beam));
    const gap=smooth(.87,.197,Math.abs(z+6.473-.49*x+.23*beam));
    const lee=smooth(-14.041,-17.434,z)*smooth(-23.1,-21.47,z)*smooth(1.41,-.571,x);
    const bank=smooth(-26.,-24.24,z)*smooth(-21.7,-22.88,z)*smooth(1.597,.413,x);
    const drift=noise(x*2.917,z*1.613,38461);
    const pocket=smooth(-.47,.318,drift-.13*x+.27*swing);
    const trapped=lane*sat(.287+.53*loss+.176*opening-.923*bare-.836*gap);
    return sat(trapped+lee*(.39+.541*loss)+bank*(.097+.586*pocket));
  }
  function establish(id,species,x,z,h,tier,seed,config={}) {
    const r=dice(seed*13+714);
    const graminoid=species==='sedge';
    const root=config.r??(graminoid?r(.071,.179):r(.088,.199));
    const depth=r(.021,.052)*(graminoid?.8:1.23);
    const shrink=graminoid?.56:.87;
    const scale=root*shrink;
    if(!config.fixed) {
      if(L.distance(x,z)<.328||!L.clearOfHouse(x,z,root+.23)||
         !L.clearOfStreet(x,z,.042+scale)||!L.clearOfTrack(x,z,.038+scale)||
         !L.clearOfTree(x,z,.083+scale)||!barePatch(x,z,root)) return;
    }
    const load=species==='willow'?.743:species==='dwarf'?.621:.392;
    // Blades caught in the dense lee of the bank fold under the slough
    // while their sparse seed tips still project through its lower edge.
    if(graminoid&&z< -23&&z> -24.9) {
      const fold=smooth(.574,.156,Math.abs(x+1.53))*smooth(-23.06,-23.526,z);
      h*=1-.811*fold;
    }
    // Near the north end, each year's deposit buries the lowest shoots
    // as it builds around them; they cannot stand on top of the snow.
    // Some young stems remain visible where the hard cap is eroded.
    if(x>.31&&x<1.66&&z< -24.13&&z> -26.27) {
      const apron=smooth(-24.13,-25.13,z)*smooth(-26.27,-25.69,z);
      const bud=smooth(.31,.817,x)*smooth(1.66,1.31,x);
      const cover=smooth(.151,.696,apron*bud);
      const crown=.157+.031*noise(9.811*x,7.368*z,971);
      h=mix(h,Math.min(h,graminoid?.091:crown),cover);
    }
    const q={
      id,species,x,z,h,root,seed,tier:N.block?2:tier,depth,
      stems:config.stems,expose:r(),lean:r(-.086,.118),bend:r(-.083,.106),
      snow:config.snow??r(.411,.82),year:r(.14,.926),
      lace:config.lace??load*r(.34,1.041),frost:config.frost??r(.36,.861),
      span:config.span??r(.21,.517),shelter:!!config.shelter,
      damp:r(.173,.732),phase:r(0,TAU)
    };
    if(graminoid) {
      const lodge=lodging(x,z);
      const anchor=smooth(.021,.211,root);
      q.h*=1.-lodge*(.943-.271*anchor-.067*q.expose);
      q.frost=sat(q.frost+.173*lodge+.033*anchor);
    } else if(!q.shelter&&z> -22.34&&z< -13.91&&x<1.67) {
      q.h*=1.-.41*lodging(x,z);
    }
    // The actual rooting radius is wider than any individual stem. The
    // newly displaced shoulder of the well is shared by the terrain mesh.
    L.root(x,z,root*1.13,depth);
    return L.moor.add(q,x,z,Math.max(.59,root*2.3));
  }
  function specimen(id,kind,x,z,h,seed,shape) {
    return establish(id,kind,x,z,h,0,seed,{...shape,fixed:true});
  }
  function colony(x,z,rx,rz,h,n,gd,seed,guild='sedge',frost=.69) {
    const r=dice(seed+725917);
    let ready=0;
    for(let i=0;i<n*4&&ready<n;i++) {
      const theta=r(0,TAU),d=Math.sqrt(r());
      const a=x+rx*d*Math.cos(theta),b=z+rz*d*Math.sin(theta);
      const shape=1-.16*d+.17*noise(a*1.26,b*.89,5203);
      const cohabit=guild==='shrub'?(r()<.67?'willow':'dwarf'):guild;
      const site=establish('clump-'+seed+'-'+i,cohabit,a,b,
        h*r(.718,1.17)*shape,gd,r.i(47,600000),{frost:frost*r(.631,1.156)});
      if(site)ready++;
    }
  }
  function rootingPlan() {
    // Two islands of straw on the river's pale front edge. Each has its own
    // seed count, snow collection, shade and height against the dark water.
    specimen('gold','sedge',3.128,-22.49,.598,48012,
      {r:.227,stems:51,frost:.444,span:.391});
    specimen('bank','willow',3.521,-22.533,.916,180714,
      {r:.164,stems:7,lace:.473,span:.596,snow:.47});
    specimen('pale','sedge',3.014,-26.732,.649,9031,
      {r:.247,stems:101,frost:.937,span:.482});
    specimen('pale-end','sedge',3.316,-26.584,.607,50014,
      {r:.194,stems:83,frost:.951,span:.45});
    specimen('red','dwarf',3.574,-17.874,.783,20948,
      {r:.166,stems:9,lace:.432,span:.64,snow:.231});
    specimen('left-twig','willow',.714,-17.776,.689,56128,
      {r:.147,stems:8,lace:.456,span:.617,snow:.31});
    specimen('edge','sedge',3.814,-22.296,.684,87112,
      {r:.211,stems:41,frost:.961,span:.469});
    // Two generations of stems at the high side of the rail. The broken
    // stalks and narrow inflorescences interrupt the spruce's cast shape.
    specimen('rail-gold','sedge',3.411,-11.759,.423,77041,
      {r:.166,stems:47,frost:.41,span:.322});
    specimen('rail-stubble','sedge',3.283,-11.463,.297,81584,
      {r:.14,stems:22,frost:.34,span:.319});
    colony(2.958,-26.196,.359,.329,.32,5,1,48261,'sedge',.9);
    colony(2.884,-29.2,.363,.495,.196,4,1,8711,'sedge',.814);
    colony(1.146,-27.837,.21,.256,.259,3,1,4772);
    // The snow-loaded stool on the high side catches a strongly asymmetric
    // drift. Two discontinuous generations grew there; the older perimeter
    // has bare, pithy branches below the new, much finer growth.
    const bank=dice(51294);
    for(let layer=0;layer<2;layer++)for(let i=0;i<7;i++) {
      const x=-1.849+.312*i+.132*layer+bank(-.108,.136);
      const z=-24.107+.396*layer+.137*Math.sin(i*2.15)+bank(-.13,.107)+.67*smooth(-.54,-1.34,x);
      const windward=smooth(.071,.67,x);
      const clearing=smooth(-.116,-1.916,x);
      const h=bank(.783,.963)-.151*layer-.416*clearing-.351*windward;
      establish('willow-crest-'+layer+'-'+i,i%3?'willow':'dwarf',
        x,z,h,1,bank.i(112,600000),{
          r:bank(.109,.19),stems:bank.i(6,11),span:bank(.399,.622),
          lace:bank(.384,.68),shelter:true,snow:bank(.473,.861)
        });
    }
    colony(-.901,-23.53,1.259,.473,.384,16,1,83572,'sedge',.736);
    colony(-1.53,-23.32,1.21,.39,.388,2,1,6523,'shrub');
    // Low, much-branched shoots occupy the top of the arched root stock.
    // The last is scoured short; the wood behind it is a stout winter screen.
    for(let k=0;k<6;k++) {
      const x=-.341+.251*k+bank(-.041,.039);
      const z=-24.005-.619*sq(x+.473)+bank(-.097,.108);
      const lace=bank(.621,.848);
      const shelter=smooth(1.057,-.17,x);
      establish('raised-'+k,k===4||k===1?'dwarf':'willow',x,z,
        bank(.298,.396)+.496*shelter,1,bank.i(1000,800000),
        {r:bank(.115,.181),stems:bank.i(8,13),span:bank(.463,.635),
          lace,shelter:true,snow:bank(.651,.902)});
    }
    colony(.476,-24.62,.615,.318,.527,6,1,21345,'shrub');
    specimen('outer-willow','willow',1.061,-25.408,.414,896127,
      {r:.133,stems:11,lace:.83,span:.617,snow:.894,shelter:true});
    specimen('outer-dwarf','dwarf',1.212,-25.659,.481,54713,
      {r:.104,stems:9,lace:.771,span:.514,snow:.691,shelter:true});
    // A mostly buried strip of winter stubble survives in the wind scoops.
    // There is a clear stretch before the longer stems of the thicket.
    colony(.431,-22.947,.32,.376,.215,4,1,96214,'sedge',.91);
    colony(.813,-24.021,.269,.187,.257,3,1,481635,'sedge',.87);
    colony(.953,-25.273,.239,.268,.298,4,1,65327,'sedge',.739);
    // A grass floor in the opening between the two trees. Shorter tongues
    // follow the runnels left beside the trodden lane but do not enter it.
    colony(-.676,-17.97,1.882,1.163,.576,46,1,64163,'sedge',.411);
    colony(.172,-19.22,1.04,1.19,.497,19,1,6159,'sedge',.547);
    colony(3.472,-17.02,.791,1.49,.566,21,1,61958,'sedge',.516);
    colony(3.323,-14.216,.728,.91,.516,14,1,8165,'sedge',.397);
    colony(3.011,-18.62,.41,.62,.494,6,1,2263,'sedge',.698);
    colony(-1.832,-18.173,1.13,1.66,.974,6,1,1318,'shrub');
    colony(-.422,-17.85,.792,1.09,.932,3,1,9036,'shrub');
    colony(4.116,-15.131,.841,2.14,1.14,6,1,58371,'shrub');
    colony(4.14,-18.76,.627,1.787,.742,5,1,37270,'shrub');
    colony(-1.361,-12.262,1.326,.817,.591,15,1,61877);
    colony(.329,-13.63,.552,.86,.482,6,1,63907);
    colony(-1.532,-12.334,1.144,.722,.683,3,1,6153,'shrub');
    // The long scoured service track, with a thicket on its river shoulder.
    // The upper margins are much sparser than the young stand by the bank.
    const r=dice(38104);
    for(let i=0;i<14;i++) {
      const q=5.81-i*1.281+r(-.413,.327);
      const x=L.path(q)+r(1.72,3.367);
      const scrub=smooth(2.81,-5.31,q);
      colony(x,q,.913,1.123,r(.231,.421)+.184*scrub,r.i(4,8),1,r.i(125,315917));
      if(i%3!==2)colony(x,q,.95,.86,r(.351,.661)+.163*scrub,r.i(1,3),1,r.i(173,327611),'shrub');
    }
    colony(-.726,-5.546,1.37,2.16,.623,14,1,7014);
    colony(-.443,-7.337,1.076,1.862,.75,4,1,40201,'shrub');
    colony(-.632,-4.821,1.26,.66,.685,3,1,31934,'shrub');
    // Fringes on the opposite bank and the cream house's picket fence.
    for(let i=0;i<27;i++) {
      const z=r(-76,-17),side=i%6===0?-1:1;
      const x=L.bank(z,side)+side*r(.47,2.471);
      colony(x,z,.68,1.81,r(.46,1.171),r.i(1,4),2,r.i(311,97271),'shrub');
      colony(x,z,.83,1.16,r(.354,.626),r.i(2,7),2,r.i(99,909782));
    }
    for(let i=0;i<23;i++) {
      const z=r(5,147);
      const side=i%3===0?-1:1;
      const x=L.bank(z,side)+side*r(.64,3.17);
      colony(x,z,.91,1.723,r(.571,1.171),r.i(1,4),2,r.i(179,781041),'shrub');
    }
    colony(-4.061,17.69,3.366,.718,.46,17,2,71261);
    colony(-6.27,18.967,2.107,1.471,.742,4,2,63875,'shrub');
    colony(-1.867,-41.438,2.394,3.711,.503,21,1,6226);
    // At the turning birches, two colonised fingers of the former bank
    // run across the shade of the cottage. The dune ridges and the
    // exposed stands of wood do not occupy quite the same elevations.
    colony(-2.341,-45.781,.797,1.174,.718,5,1,45237,'shrub',.936);
    colony(-2.697,-44.181,.633,.713,.468,8,1,813765,'sedge',.641);
    colony(-1.109,-45.388,.499,1.371,.874,4,1,102715,'shrub',.871);
    colony(-.686,-44.162,.529,1.083,.411,7,1,17271,'sedge',.71);
    colony(-3.821,-46.287,.617,1.341,.528,8,1,38136,'sedge',.513);
    colony(-2.517,-48.781,.97,1.173,.953,3,2,27476,'shrub',.739);
    // Between the landings the old fence posts trap a few short whips.
    // Taller stems grow on the downhill side. At the path to the steps,
    // their margin turns away from the house toward the exposed bank.
    const landing=[
      [-4.514,71.16,.271,.693,.824,3,38139],
      [-4.791,72.783,.522,.398,.782,5,37215],
      [-5.721,73.89,.582,.561,.571,3,31462],
      [-3.688,67.71,.343,.681,.693,4,135781],
      [-3.354,66.22,.736,.59,.543,3,54783],
      [-5.037,56.654,.491,.604,.841,4,31427],
      [-4.812,57.54,.621,.521,.584,3,17138],
      [-3.89,53.977,.483,.687,.692,3,97513],
      [-6.185,19.753,1.452,.47,.608,3,13874],
      [-2.317,18.381,.69,.337,.571,3,46791]
    ];
    for(const [x,z,w,d,h,n,seed] of landing) {
      colony(x,z,w,d,h,n,1,seed,'shrub',.817);
      colony(x+.136,z+.317,w*1.13,d*1.16,h*.573,n+3,1,seed+9327,'sedge',.658);
    }
    colony(-4.047,69.337,.261,.93,.346,8,1,65123,'sedge',.62);
    colony(-4.41,70.197,.56,.617,.603,2,1,71412,'shrub',.883);
    colony(-3.613,71.766,.68,.66,.32,6,1,39132,'sedge',.531);
    colony(-5.68,58.719,.571,.841,.434,6,1,73646,'sedge',.471);
    colony(-2.461,15.14,1.344,.924,.393,8,2,150437,'sedge',.63);
    // The edge of the old high water is not the edge of the present river.
    // Winter shoots follow a former shallow braid curving through the gravel;
    // a few tall stools rise through a broken field of wind-felled sedge.
    const scoured=[
      [15.39,138.54,1.42,1.33,1.18,9,52137],
      [14.36,134.48,1.01,1.17,1.43,8,36117],
      [15.63,131.39,1.71,1.46,1.37,7,2513],
      [17.04,126.71,1.34,2.46,.87,6,23514],
      [-23.86,120.18,1.91,1.13,.739,5,85142],
      [-15.32,117.29,1.77,.51,.61,5,76421],
      [-13.21,95.29,1.17,2.11,1.07,7,65173],
      [-6.29,78.61,1.33,1.32,.73,4,77301],
      [-6.14,51.91,1.71,.71,.684,4,16921],
      [2.61,38.51,1.124,.714,.654,3,28714],
      [-2.44,34.42,1.74,.84,.729,3,82651],
      [2.83,32.09,1.06,.783,.528,4,9774],
      [2.83,24.57,1.27,1.11,.416,3,67149]
    ];
    for(const [x,z,w,d,h,n,seed] of scoured) {
      colony(x,z,w,d,h,n,2,seed,'shrub',.758);
      colony(x-w*.19,z+d*.37,w*1.23,d*.94,h*.426,n+5,2,seed+190417,'sedge',.67);
    }
    const bankGrass=dice(611377);
    for(let i=0;i<21;i++) {
      const z=bankGrass(52.7,119.7);
      const x=L.bank(z,1)+bankGrass(2.93,18.24);
      const open=noise(.13*x,.111*z,1937);
      const h=.67+.33*open;
      colony(x,z,1.271,1.14,h,bankGrass.i(2,5),2,bankGrass.i(1147,973611),'shrub');
      if(open>.021)colony(x,z,1.71,1.35,h*.616,bankGrass.i(4,8),2,bankGrass.i(7246,89227));
    }
    // Young willow advancing from the well at the foot of the lamp tree.
    // Low black arms on the sheltered side have a much wider reach than
    // the wiry stems from the same stool out in the wind.
    const fringe=[
      [-.754,13.616,1.312,.791,.875,41171],
      [.488,13.349,.824,.713,.719,142719],
      [-1.137,12.264,.681,.596,.751,12811],
      [-6.74,13.184,1.149,.916,.721,256722],
      [-6.027,12.661,.807,.849,.601,38942],
      [-7.517,13.067,.961,.649,.672,13347],
      [-5.474,73.314,1.163,.864,.919,19361],
      [-5.742,72.781,1.413,.976,.849,61386],
      [-4.139,69.971,.941,.814,.881,41372],
      [-4.649,57.155,1.041,.791,.904,16537],
      [-4.317,57.841,.804,.831,.911,91264]
    ];
    for(const [x,z,h,span,lace,seed] of fringe) {
      establish('sheltered-'+seed,'willow',x,z,h,1,seed,
        {span,lace,r:.158,stems:9,snow:.718});
      colony(x+.136,z+.109,.504,.387,h*.481,4,2,seed+36,'sedge',.719);
    }
  }
  function setTundra() {
    L.moor=new Stamps(.87);
    rootingPlan();
    for(const q of L.moor.items)q.y=L.height(q.x,q.z);
  }
  // A broken joint in an old stem has exposed fibres. Extend several
  // spicules above an irregular break instead of ending in a saw-cut cap.
  function fray(g,tip,direction,w,phase,r,part=5) {
    const cross=Math.abs(direction.y)>.74?v3(0,0,1):L.up();
    cross.cross(direction).normalize();
    const breadth=v3().crossVectors(direction,cross);
    const n=r.i(2,5);
    for(let i=0;i<n;i++) {
      const angle=(i+r(-.11,.27))*TAU/n;
      const radial=cross.clone().multiplyScalar(Math.cos(angle)).addScaledVector(breadth,Math.sin(angle));
      const p=tip.clone().addScaledVector(radial,w*.51);
      const d=r(.0028,.0151);
      const q=p.clone().addScaledVector(direction,d).addScaledVector(radial,r(-.14,.34)*d);
      sweep(g,[p,q],[w*r(.127,.327),.000057],3,{part,age:1,phase,periodic:false});
    }
  }
  function spike(q,part,path,phase,r) {
    const stalk=part('grass'),frost=part('rime');
    const tip=path[path.length-1],pre=path[path.length-2];
    const axis=tip.clone().sub(pre).normalize();
    const cross=Math.abs(axis.y)>.86?v3(0,0,-1):L.up();
    cross.cross(axis).normalize();
    const inward=v3().crossVectors(axis,cross);
    const bend=dice(q.seed+Math.floor(phase*91351));
    const length=r(.051,.127)*(.756+.38*q.year)*(.413+.587*smooth(.079,.372,q.h));
    const bottom=tip.clone().addScaledVector(axis,-.002);
    const twist=bend(-.743,.621);
    const weight=r(.077,.36)+bend(.104,.689)*q.frost;
    const neap=bend(.251,.711);
    const ca=bend(.17,.81);
    const breeze=v3(-.814,0,.579).multiplyScalar(ca);
    const rachis=[bottom],radii=[.00147],knot=q.tier===2?3:6;
    for(let i=1;i<=knot;i++) {
      const t=(i-.5)/knot;
      const joint=smooth(neap-.173,neap+.117,t);
      const d=axis.clone().addScaledVector(breeze,t*t).addScaledVector(cross,twist*joint);
      d.y-=weight*(.299+.71*joint);
      const p=rachis[i-1].clone().addScaledVector(d.normalize(),length/knot);
      rachis.push(p);
      radii.push(.00147-.00114*sq(i/knot));
    }
    sweep(stalk,rachis,radii,q.tier?4:7,{age:[.68,1],phase,part:1});
    const seeds=q.tier===2?r.i(3,5):q.tier===1?r.i(4,7):r.i(8,13);
    const first=r(0,TAU);
    for(let j=0;j<seeds;j++) {
      const k=(j+r(.041,.763))/seeds;
      const t=.067+.911*k;
      const at=spine(rachis,t),past=spine(rachis,t-.061);
      const radial=at.clone().sub(past).normalize();
      const a=j*2.399963+first+r(-.317,.38);
      const lateral=cross.clone().multiplyScalar(Math.cos(a)).addScaledVector(inward,Math.sin(a));
      const d=radial.addScaledVector(lateral,r(.13,.58)).normalize();
      const h=r(.007,.017),w=r(.0017,.0031);
      const germ=at.clone().addScaledVector(d,h);
      const shape=q.tier===2?[.43,1,.13]:[.23,.796,1,.719,.116];
      fruit(stalk,germ,d,h,w,shape,q.tier===0?6:4,
        {phase:r(),age:.689+.25*k,part:3,rough:.178,aspect:.711,periodic:false});
      if(q.tier<2&&r()<.851) {
        const top=germ.clone().addScaledVector(d,h*.876);
        const point=top.clone().addScaledVector(d,r(.0047,.0222)).addScaledVector(lateral,.0037);
        sweep(stalk,[top,point],[.00041,.000055],3,{part:2,phase,age:1,periodic:false});
      }
      if(q.tier===0&&r()<.43*q.frost)L.frostFans(frost,germ,d,w,r,r.i(2,4));
      if(q.tier===1&&bend()<q.frost*.429) {
        const bead=germ.clone().addScaledVector(lateral,w*.518);
        fruit(frost,bead,d,h*bend(.411,.817),w*bend(.79,1.21),[.29,1,.82,.21],5,
          {phase:bend(),age:.271,part:3,rough:.18,periodic:false});
        if(bend()<.277)L.frostFans(frost,bead,d,w,bend,2);
      }
    }
  }
  function brokenGlass(g,base,tangent,width,r) {
    // Fragments of supercooled water freeze around the exposed pith.
    // The outer hook hangs free of the torn stem at its end.
    const outside=v3(-.82,.023,.57);
    outside.addScaledVector(tangent,-outside.dot(tangent)).normalize();
    const lower=base.clone().addScaledVector(tangent,-width*1.46);
    const neck=base.clone().addScaledVector(tangent,width*.87)
      .addScaledVector(outside,width*.831);
    const tip=neck.clone().addScaledVector(outside,width*r(1.74,2.619));
    tip.y-=width*r(.49,1.44);
    const hook=tip.clone().addScaledVector(outside,width*.327);
    hook.y-=width*r(.93,2.67);
    const w=width*.878;
    sweep(g,[lower,base,neck,tip,hook],[w*.78,w,w*1.05,w*.496,w*.084],6,
      {phase:r(),age:[.53,.29],part:0,rough:.17,periodic:false});
    L.frostFans(g,neck,tangent,w,r,3);
  }
  function rolledBlade(nodes,widths,tier,fold) {
    // The reactions are evaluated at the integration knots. These are
    // not straight panel edges: round the spring between each pair by
    // fitting matching tangents in space. Retain all original knots for
    // locating spikes, splinters and ice; refine where curvature is high.
    const out=[],n=nodes.length-1;
    for(let i=0;i<n;i++) {
      const a=nodes[i],b=nodes[i+1],w=widths[i];
      out.push({p:a,w,at:i,seed:true});
      if(tier===2)continue;
      const prev=nodes[Math.max(0,i-1)],after=nodes[Math.min(n,i+2)];
      const ta=b.clone().sub(prev).multiplyScalar(i===0?1:.5);
      const tb=after.clone().sub(a).multiplyScalar(i+1===n?1:.5);
      const chord=ta.distanceTo(tb)*.125;
      if(chord<(tier?.00099:.00037))continue;
      const steps=tier===0&&chord>.0024?4:2;
      for(let j=1;j<steps;j++) {
        const f=j/steps,m=1-f;
        const point=a.clone().lerp(b,f*f*(3-2*f))
          .addScaledVector(ta,m*m*f).addScaledVector(tb,-m*f*f);
        const dent=smooth(.098,.0,Math.abs((i+f)/n-fold));
        const width=mix(w,widths[i+1],f)*(1.-.043*dent*f*m*4.);
        out.push({p:point,w:width,at:i+f,seed:false});
      }
    }
    out.push({p:nodes[n],w:widths[n],at:n,seed:true});
    return out;
  }
  function dryBlade(q,part,root,axis,span,length,w,r,broken,phase,load,downslope,lodged) {
    const blade=part('grass'),ice=part('rime');
    const t=q.tier;
    const cuts=t===0?r.i(11,15):t===1?r.i(6,9):r.i(4,6);
    const twist=r(-3.77,3.86),quarter=r(-.86,.86);
    const bend=r(.061,.311)*(1+span*.373);
    const hinge=r(.563,.861),brokenFold=broken?r(.67,1.861):0;
    const lace=r(.3,.914)*q.frost*(1+.397*load);
    const e1=v3(-axis.z,0,axis.x);
    const draught=r(-.201,.309);
    const nodes=[root],widths=[w*.611];
    // Integrate a unit tangent, rather than shearing all the tips in X.
    // A horizontal blade reaches the ground again without stretching or
    // growing taller than its stiffer neighbours. Fractures add a sudden
    // change of angle after a displaced knuckle at the bend.
    const reach=span*.623+.494*load;
    const release=.2+.71*phase;
    const front=v3(axis.x+.243*downslope.x,0,axis.z+.243*downslope.z).normalize();
    const bendSeed=dice(q.seed+Math.floor(17117*phase));
    const kink=bendSeed(.317,.838);
    const breakSide=bendSeed(-.951,1.047)*(.327+.549*load+.649*lodged);
    const spring=bendSeed(-.361,.715)*(1.-lodged);
    const shared=bendSeed(.236,.619)+.887*lodged;
    const grain=bendSeed(.241,.929);
    const flap=smooth(.098,.841,phase+.336*load);
    for(let i=1;i<=cuts;i++) {
      const f=i/cuts;
      const u=f-.5/cuts;
      const shattered=brokenFold*smooth(hinge-.119,hinge+.093,u);
      const spread=reach*(.28+1.49*u);
      const weight=(.337+.744*release+.982*load+1.24*bend)*u*u;
      const crimp=smooth(kink-.084,kink+.109,u);
      const recover=smooth(kink+.021,kink+.341,u);
      const hingeLoad=flap*(.731*crimp-spring*recover);
      const pull=.341*lodged+.376*load*(.714-grain);
      const angle=Math.min(2.951,spread+weight+shattered+hingeLoad+pull);
      const draughtAngle=draught*u*(.82+.63*Math.sin(phase*TAU+6.29*u));
      const tangent=front.clone().multiplyScalar(Math.sin(angle))
        .addScaledVector(e1,draughtAngle+breakSide*(crimp-.451*recover));
      tangent.y=Math.cos(angle);
      const ride=shared*(.617*u+.386*crimp);
      tangent.x+=(q.lean-.141*q.frost)*u-.814*ride;
      tangent.z+=(q.bend+.079*q.frost)*u+.579*ride;
      tangent.y-=lodged*(.429+.781*crimp)*grain;
      const next=nodes[i-1].clone().addScaledVector(tangent.normalize(),length/cuts);
      nodes.push(next);
      const taper=1-(broken?.33:.843)*Math.pow(f,1.923);
      const pinch=1.-.319*flap*smooth(.168,.017,Math.abs(f-kink));
      widths.push(w*taper*(.611+.398*smooth(0,.311,f))*pinch);
    }
    // Cross section: bottom arc, rolled lip, inner furrow, opposite lip.
    // This is a stitched leaf with a raised midrib and its own underside.
    const contour=t<2?
      [[-1,.39],[-.61,.064],[-.15,-.264],[0,-.397],[.2,-.239],[.71,.123],[1,.39],
       [.97,.481],[.53,.181],[.17,.062],[0,.147],[-.17,.064],[-.543,.207],[-.96,.49]]:
      [[-1,.37],[0,-.41],[1,.37],[.97,.49],[0,.011],[-.97,.49]];
    const solid=t===0||t===2?contour:contour.filter((p,i)=>i!==2&&i!==4&&i!==9&&i!==11);
    const count=solid.length;
    let previous,arc=0,end;
    const zAxis=v3(),u=v3(),v=v3();
    const leaf=rolledBlade(nodes,widths,t,broken?hinge:kink);
    for(let k=0;k<leaf.length;k++) {
      const {p:point,w,at:j,seed}=leaf[k],f=j/cuts;
      if(k)arc+=point.distanceTo(leaf[k-1].p);
      const yaw=quarter+twist*(.287*f+.713*f*f)+breakSide*smooth(kink-.129,kink+.153,f);
      zAxis.subVectors(leaf[Math.min(leaf.length-1,k+1)].p,leaf[Math.max(0,k-1)].p).normalize();
      u.copy(e1).addScaledVector(zAxis,-e1.dot(zAxis)).normalize().applyAxisAngle(zAxis,yaw);
      v.crossVectors(zAxis,u);
      const index=blade.count;
      const flex=.57+.43*Math.sin(f*TAU*.51+phase);
      for(const [x,y] of solid) {
        const right=x*w;
        const lip=w*y*flex;
        const tear=broken&&j===cuts?.0032*r(-1,1):0;
        const p=point.clone().addScaledVector(u,right).addScaledVector(v,lip).addScaledVector(zAxis,tear);
        blade.point(p,x*.5+.5,arc,w,f,broken?4:0,phase);
      }
      if(j)blade.strip(previous,index,count);
      if(!j||j===cuts) for(let k=1;k<count-1;k++)blade.tri(index,index+k,index+k+1,!j);
      previous=index;
      if(!seed)continue;
      if(t===0&&j>3&&r()<lace*.829||t===1&&j===cuts&&r()<lace*.669) {
        const rim=point.clone().addScaledVector(u,w*(r()>.5?1:-1)).addScaledVector(v,w*.41);
        L.frostFans(ice,rim,zAxis,.00071,r,t===0?r.i(2,4):2);
      }
      if(!t&&j===cuts-1&&r()<lace*.729) {
        const base=point.clone().addScaledVector(u,w*.8);
        L.feather(ice,base,nodes[j+1],w*.24,r);
      }
      end=point;
    }
    if(broken&&t<2) {
      const fibres=dice(q.seed+Math.floor(phase*81333));
      fray(blade,end,zAxis,widths[cuts]*.737,phase,fibres);
      if(fibres()<.267+.491*q.frost)
        brokenGlass(ice,end,zAxis,widths[cuts],fibres);
    }
    return nodes;
  }
  function meadow(q,part,substrate=L.height) {
    const r=dice(q.seed*7+13);
    const stalk=part('grass');
    const num=q.stems??(q.tier===0?r.i(66,116):q.tier===1?r.i(32,68):r.i(16,37));
    const spikelets=Math.max(1,Math.floor(num*r(.037,.106)));
    const sheath=q.tier===0?1.29:q.tier===1?1.367:1.491;
    const radius=q.root*.94;
    const dropX=substrate(q.x-radius,q.z)-substrate(q.x+radius,q.z);
    const dropZ=substrate(q.x,q.z-radius)-substrate(q.x,q.z+radius);
    const slope=v3(dropX,0,dropZ).multiplyScalar(1/(2*radius));
    if(slope.lengthSq()>1)slope.normalize();
    const loadBearing=smooth(.2,.87,q.snow+.351*q.year-.117*q.expose);
    const lean=v3(q.lean,0,q.bend).addScaledVector(slope,.287);
    for(let i=0;i<num;i++) {
      const a=q.phase+Math.PI*(3.-Math.sqrt(5))*i+r(-.47,.47);
      const axis=v3(Math.sin(a),0,Math.cos(a));
      const distance= Math.sqrt(r())*.94;
      const x=q.x+q.root*axis.x*distance,z=q.z+q.root*axis.z*distance*.773;
      const depth=r(.035,.063);
      const root=v3(x,substrate(x,z)-depth,z);
      const d=r(.651,1.18)-distance*.151;
      const phase=r(.027,.947);
      const sweepLoad=lodging(x,z);
      const span=q.span*(.341+.784*distance)*r(.461,1.179);
      const laden=smooth(.097,.93,distance+.194*slope.dot(axis)+.21*(phase-.5));
      const load=laden*(.21+.681*loadBearing+.134*q.frost)+.21*sweepLoad;
      if(i<spikelets) {
        const reach=(d+.123)*q.h+depth;
        const brokenNeck=smooth(.29,.921,phase+.179*load);
        const w=r(.0016,.00261);
        const sections=[root],widths=[w];
        const n=q.tier===0?11:q.tier===1?8:6;
        const front=axis.clone().addScaledVector(lean,.861).normalize();
        const shift=phase*.877+.709*load+.53*sweepLoad;
        const cross=v3(front.z,0,-front.x);
        const wind=v3(-.813,0,.579);
        const press=1.-.31*q.expose;
        const broken=smooth(.67,.867,phase);
        for(let j=1;j<=n;j++) {
          const f=(j-.5)/n;
          const bend=.077+span*(.31+f)+f*f*(.169+.79*load)
            +smooth(.63,.971,f)*brokenNeck*.943+broken*.469*smooth(.427,.549,f);
          const flex=smooth(.48,.891,f);
          const tangent=front.clone().multiplyScalar(Math.sin(bend))
            .addScaledVector(lean,f).addScaledVector(wind,press*flex*shift)
            .addScaledVector(cross,.279*Math.sin(phase*16.2)*flex);
          tangent.y=Math.cos(bend);
          sections.push(sections[j-1].clone().addScaledVector(tangent.normalize(),reach/n));
          widths.push(w*(1-.44*sq(j/n)));
        }
        const tip=sections[n];
        sweep(stalk,sections,widths,q.tier?5:8,{age:[0,1],phase,part:1});
        const node=spine(sections,.534);
        if(q.tier<2)fruit(stalk,node,tip.clone().sub(root).normalize(),.0031,w*1.157,
          [.711,1,.893,.713],6,{age:.53,phase,part:6,periodic:false});
        spike(q,part,sections,phase,r);
      } else {
        const broken=r()<.137+.361*sweepLoad+.081*load;
        const length=(q.h*d*(broken?r(.33,.82):1)+depth)*1.056;
        const w=r(.00171,.00511)*sheath;
        dryBlade(q,part,root,axis,span,length,w,r,broken,phase,load,slope,sweepLoad);
      }
    }
  }
  function bud(q,part,point,direction,order,r) {
    const twig=part('willow');
    const phase=r(),age=q.species==='willow'?.327:.866;
    const axis=direction.clone().addScaledVector(L.up(),r(-.129,.352)).normalize();
    const size=r(.0021,.0043);
    const centre=point.clone().addScaledVector(axis,size*.794);
    fruit(twig,centre,axis,size*1.784,size,[.43,.91,1,.729,.293],q.tier?4:6,
      {part:2,age,phase,rough:.147,periodic:false});
    if(q.tier===0&&r()<.476)L.frostFans(part('rime'),centre,axis,size*.6,r,2);
    if(order<2||r()>.136)return;
    const pendant=q.species==='dwarf';
    const down=v3(r(-.37,.37),pendant?-1:1,r(-.39,.39)).normalize();
    const span=r(.011,.021),w=r(.0032,.0068);
    const mid=centre.clone().addScaledVector(down,span);
    fruit(twig,mid,down,span,w,[.37,.743,1,.816,.471],q.tier?5:8,
      {part:3,age,phase,rough:.213,periodic:false});
    if(!q.tier) {
      let az=q.phase;
      for(let i=0;i<11;i++) {
        const side=v3(Math.cos(az),0,Math.sin(az));
        const lip=mid.clone().addScaledVector(side,w*.91).addScaledVector(down,(i-5)*span*.153);
        fruit(twig,lip,side,.00143,.00172,[.571,1,.312],4,
          {part:4,age,phase:r(),periodic:false});
        az+=2.399963;
      }
    }
  }
  function damagedBud(q,part,stem,branch,tip,width,phase,age) {
    // Last year's terminal bud broke, exposing the lighter pith. Some
    // sides have already regrown a soft lateral whip with a rim of ice.
    // The other sides are still fractured across the hollow cambium.
    const r=dice(q.seed+Math.round(phase*46771));
    const towards=v3(-branch.z,.031,branch.x).normalize();
    const length=r(.027,.093)*(.71+.61*q.year);
    const one=tip.clone().addScaledVector(branch,-.84*width);
    const two=tip.clone().addScaledVector(branch,.61*width)
      .addScaledVector(towards,r(-.26,.239)*width);
    const three=two.clone().addScaledVector(towards,.292*width)
      .addScaledVector(branch,.52*width);
    sweep(stem,[one,two,three],[width*.914,width*.631,width*.342],7,
      {phase,age:1,rough:.227,part:7,periodic:false});
    fray(stem,two,branch,width*.816,phase,r,7);
    if(r()<.271+q.frost*.651)brokenGlass(part('rime'),two,branch,width*.712,r);
    if(r()<.164)return;
    const cross=v3().crossVectors(branch,towards);
    const lean=r(-.74,.69);
    const a=one.clone().addScaledVector(branch,-width*1.62);
    const b=a.clone().addScaledVector(branch,length*.341)
      .addScaledVector(towards,.207*length).addScaledVector(cross,lean*.314*length);
    const c=b.clone().addScaledVector(branch,length*.629)
      .addScaledVector(towards,.39*length).addScaledVector(cross,lean*.627*length);
    c.y+=length*r(-.33,.194);
    const stalk=[a,b,c],radii=[width*.413,width*.291,.00053];
    sweep(stem,stalk,radii,5,{phase,age,rough:.117,part:1,periodic:false});
    L.hoary(part('rime'),stalk,radii,q,2,r(.34,.94),r);
    bud(q,part,c,c.clone().sub(b).normalize(),1,r);
  }
  function colonise(q,part,start,direction,span,w,order,r) {
    const isRed=q.species==='dwarf';
    const n=order===0?(q.tier?6:10):order===1?(q.tier?4:6):q.tier?2:4;
    const right=v3(-direction.z,0,direction.x).normalize();
    const offset=r(-.237,.326)*span,crook=r(-.26,.22);
    const slack=r(-.071,.241)*span;
    const nodes=[start],radii=[w];
    const narrow=order===0?.321:.218;
    const phase=r();
    const age=isRed?.792:.281;
    const sap=part('willow');
    for(let i=1;i<=n;i++) {
      const f=i/n;
      const outward=offset*f*f+.052*span*Math.sin(f*6.817+phase)*f;
      const arc=start.clone().addScaledVector(direction,span*f).addScaledVector(right,outward);
      arc.y+=span*crook*sq(f)-slack*f*(1-f);
      arc.x+=q.lean*f*f/(order+1);
      arc.z+=q.bend*f*f/(order+1);
      if(order===0&&!q.shelter) {
        const down=q.snow*smooth(.17,.77,phase);
        const bend=span*f*f*down;
        arc.addScaledVector(right,bend*(q.expose-.49)*.894);
        arc.y-=bend*(.227+.154*q.year);
        arc.x-=bend*.216;
      }
      nodes.push(arc);
      radii.push(w*mix(1,narrow,f)+.00021);
    }
    sweep(sap,nodes,radii,q.tier===0?7:order===0?6:4,{
      part:isRed?1:0,phase,age,rough:.14,periodic:order<2,seed:q.seed
    });
    if(order>0)L.hoary(part('rime'),nodes,radii,q,order+1,r(.19,.94),r);
    let deposit=null;
    if(q.tier<2&&(order===0||order===1&&r()<.57*q.snow)) {
      const station=r(.368,.917);
      const size=w*r(1.17,2.741);
      const burden=(q.shelter?2.176:1.369)*q.snow*size;
      deposit={station,size,burden,seed:r.i(173,85126),wind:r(0,TAU)};
    }
    const branch=nodes[n].clone().sub(nodes[n-1]).normalize();
    if(order===0&&q.tier<2)
      damagedBud(q,part,sap,branch,nodes[n],radii[n],phase,age);
    const terminal=order>=2+(q.tier===0&&r()<.347?1:0);
    if(q.tier<2&&r()<.58)bud(q,part,nodes[n],branch,order,r);
    if(terminal)return;
    const offspring=order===0?r.i(q.tier===2?3:4,q.tier===2?4:7):r.i(2,q.tier===2?3:4);
    for(let child=0;child<offspring;child++) {
      const f=.124+.853*(child+r(.24,.91))/offspring;
      const anchor=spine(nodes,f),last=spine(nodes,sat(f-.179));
      const dir=anchor.clone().sub(last).normalize();
      const angle=Math.atan2(dir.z,dir.x)+(child%2?1:-1)*r(.38,1.67);
      const newDir=v3(Math.cos(angle),r(.5,2.36),Math.sin(angle)).normalize();
      newDir.addScaledVector(dir,r(.16,.63)).normalize();
      const fraction=r(.231,.499)*(1-.247*f);
      const size=Math.max(.00082,w*r(.293,.514)*(1-.37*f));
      // Only a real fork can catch a load. Put it over the actual child
      // and bind its length to the first season of lateral growth.
      if(deposit&&child===Math.floor(deposit.station*offspring)) {
        const length=Math.min(.669*fraction*span,4.13*deposit.size);
        const foot=anchor.clone().addScaledVector(dir,.453*w);
        L.caughtSnow(part('snow'),foot,newDir,length,deposit.size*.913,
          deposit.burden,deposit.seed,q.tier,deposit.wind);
      }
      colonise(q,part,anchor,newDir,fraction*span,size,order+1,r);
    }
  }
  function bentOsier(q,part,substrate) {
    // Two old arms of the high stool have laid over to the south. A wide
    // fork holds a deep saddle of windblown snow. Only the tips, black
    // buds and the underside of each arm emerge below the sintered cap.
    const r=dice(4511);
    const wood=part('willow'),frost=part('rime'),snow=part('snow');
    const heel=v3(q.x,substrate(q.x,q.z)-.102,q.z);
    const elbow=v3(.941,2.559,-24.652);
    const frame=[heel,v3(.87,2.526,-24.628),elbow,
      v3(1.031,2.564,-24.69),v3(1.139,2.517,-24.701),
      v3(1.267,2.436,-24.704),v3(1.367,2.367,-24.69),
      v3(1.438,2.319,-24.634),v3(1.466,2.314,-24.611)];
    const rail=[elbow,v3(1.002,2.504,-24.581),v3(1.154,2.479,-24.548),
      v3(1.249,2.41,-24.559),v3(1.336,2.393,-24.594),
      v3(1.412,2.305,-24.58)];
    const limbs=[frame,rail];
    for(const arm of limbs) {
      const girth=arm.map((p,j)=>.0048+(arm===frame?.029:.017)*Math.pow(1-j/(arm.length-1),.87));
      sweep(wood,arm,girth,9,{age:[.93,.273],rough:.139,phase:r()});
      L.hoary(frost,arm,girth,q,3,.679,r);
      for(let j=arm===frame?2:1;j<arm.length;j++) {
        const p=arm[j];
        const ray=v3(r(.37,.71),r(-.16,.81),(j%2?.83:-.71)).normalize();
        colonise(q,part,p,ray,r(.049,.119),girth[j]*.38,1,r);
        L.frostFans(frost,p,ray,girth[j]*.6,r,4);
      }
    }
    const bedding=[
      [frame[1],frame[5],.134,.164],
      [frame[3],frame[7],.113,.167],
      [rail[1],rail[5],.091,.127],
      [frame[5],frame[8],.086,.101],
      [rail[4],frame[7],.061,.081]
    ];
    for(const [a,b,w,h] of bedding) {
      const axis=b.clone().sub(a),length=axis.length();
      L.caughtSnow(snow,a,axis.normalize(),length,w,h,r.i(11,78411),0,2.374);
    }
  }
  function tundraWoody(q,part,substrate=L.height) {
    const r=dice(q.seed*9+167);
    if(q.id==='clump-21345-0')bentOsier(q,part,substrate);
    const count=q.stems??(q.tier===2?r.i(4,6):r.i(5,9));
    for(let i=0;i<count;i++) {
      const a=q.phase+2.39996*i+r(-.361,.41);
      const spread=q.span*r(.361,1.147);
      const outward=r(.021,.81)*q.root;
      const x=q.x+Math.cos(a)*outward,z=q.z+Math.sin(a)*outward;
      const root=v3(x,substrate(x,z)-.073,z);
      const axis=v3(spread*Math.cos(a),1,spread*Math.sin(a)).normalize();
      const length=q.h*r(.694,1.073);
      const w=r(.0067,.0173)*(q.shelter?1.391:1.);
      colonise(q,part,root,axis,length,w,0,r);
    }
  }
  function casting(tree,part,substrate) {
    // A thaw freed last year's needles and old, forked twig segments. They
    // rest on the locally displaced surface, not on a common horizontal mat.
    const r=dice(tree.seed*41+83);
    const conifer=tree.species==='spruce';
    const count=tree.tier===0?72:tree.tier===1?18:7;
    const bark=part('willow');
    for(let k=0;k<count;k++) {
      const a=r(0,TAU);
      const dist=r(.21,1.093)*tree.span;
      const x=tree.x+dist*Math.cos(a),z=tree.z+dist*Math.sin(a);
      if(L.distance(x,z)<.27||!L.clearOfHouse(x,z,.1))continue;
      const y=substrate(x,z);
      const needle=conifer&&r()<.783;
      const mark=needle?6:5;
      const length=needle?r(.018,.034):r(.044,.217);
      const w=needle?r(.00069,.00131):r(.00171,.00521);
      const angle=r(0,TAU),dx=Math.cos(angle)*length,dz=Math.sin(angle)*length;
      const nodes=[];
      for(let i=0;i<=4;i++) {
        const f=i*.25;
        const twist=.173*f*(1-f)*r(-1,1);
        const X=x+f*dx-dz*twist,Z=z+f*dz+dx*twist;
        const Y=i===0?y:substrate(X,Z);
        nodes.push(v3(X,Y+w*(.13+.723*Math.sin(f*Math.PI)),Z));
      }
      sweep(bark,nodes,[w,.92*w,.94*w,.861*w,w*(needle?.09:.559)],
        needle?4:6,{part:mark,age:1,phase:r(),periodic:false,rough:.139});
      if(!needle&&r()<.416) {
        const point=nodes[2],X=point.x+.31*dz,Z=point.z-.31*dx;
        const tip=v3(X,substrate(X,Z)+w*.76,Z);
        sweep(bark,[point,tip],[w*.627,w*.21],4,{part:mark,age:1,phase:r(),periodic:false});
      }
      if(r()<.141)L.frostFans(part('rime'),nodes[2],nodes[3].clone().sub(nodes[1]).normalize(),w,r,2);
      if(__STAGE__&&tree.id==='brush'&&k===13)L.wrack=nodes[2].toArray();
    }
  }
  function tundra(scene,seat) {
    const substrate=seat?(x,z)=>seat(x,z).y:L.height;
    const materials={grass:L.grass(),willow:L.willow(),rime:L.rime(),snow:L.snow()};
    const tiles=new Tiles(5.47);
    const field=new THREE.Group();
    field.name='Sedge and winter brushwood';
    const keys=['gold','bank','red','pale'];
    for(const site of L.moor.items) {
      const specimen=keys.includes(site.id);
      const batch=specimen?new Tiles(1.8):tiles;
      const part=kind=>batch.get(site.x,site.z,kind,kind!=='snow');
      if(site.species==='sedge') meadow(site,part,substrate);
      else tundraWoody(site,part,substrate);
      if(specimen) {
        const display=new THREE.Group();
        display.name='Meadow · '+site.id;
        batch.finish(display,materials);
        field.add(display);
        if(__STAGE__)site.object=display;
      }
    }
    for(const tree of L.grove.items) {
      if(tree.tier>2)continue;
      const part=kind=>tiles.get(tree.x,tree.z,kind,kind!=='snow');
      casting(tree,part,substrate);
    }
    tiles.finish(field,materials);
    scene.add(field);
  }
  Object.assign(L,{setTundra,meadow,tundraWoody,tundra});
})(Land);
