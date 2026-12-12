// DEPTH FIELD / terrain and deposition before anybody came through here.
//  1 Fluvial channel with variable section, frozen verge and undercut banks.
//  2 Glacial terraces running up into the scree; knolls and buried boulders.
//  3 Wind transport from the southwest; long sastrugi and eroded lips.
//  4 Service lane, old sled incisions, rising shoulders and churned scallops.
//  5 Wall plinths, windward heaps, sheltered hollows, eave drips.
//  6 Gravitating snow at trees, tussocks and the mouths of small streams.
//  7 Positive distance outside the river; bank distance and camera grade are
//    available to other systems without having to read any triangles back.
((L) => {
  const {smooth,sq,noise,curve,Stamps,sat,clamp,mix} = L;
  // The control retains the same parking grade, micromesh and root exclusions.
  // Only the cut into that grade, the dismount trail and loose snow disappear.
  if(__STAGE__)L.noTrench=N.q.get('noTrench')==='1';
  const bed = [
    // northing (z), thalweg (x), bank-to-bank width, extra ice at either shore
    [-360,-42,13.5,1.5], [-197,-25,10.8,1.3], [-143,-8.4,11.9,1.17],
    [-118,-1.64,10.34,1.6], [-99,2.98,10.8,1.17], [-85,4.12,10.12,1.42],
    [-74,3.79,11.74,1.36], [-64,4.23,11.87,1.39], [-57,4.35,10.27,1.54],
    [-53,4.77,10.49,1.47], [-47,6.71,10.45,1.25], [-43,8.04,10.35,1.08],
    [-39,9.15,11.34,1.22], [-34,9.86,12.3,1.31], [-29,9.66,11.4,.96],
    [-25,9.86,11.8,1.07], [-21,10.68,12.5,1.15], [-17,11.12,11.7,1.13], [-12,11.97,10.4,.77],
    [-4,14.5,10.7,1.24], [4,16.2,11.5,1.08], [15,17.4,12.1,1.65],
    [27,18.2,12.9,1.62], [39,15.9,11.9,1.04], [48,8.4,11.2,1.1],
    [55,4.81,12.3,.49], [61,4.77,12.77,.44], [69,5.21,13.3,.36],
    [78,6.15,12.7,.52], [86,2.55,12.8,.35], [96,-1.8,13.7,.49],
    [105,-.79,13.99,.28], [112,.68,13.97,.32], [121,3.51,13.79,.36],
    [127,6.24,13.61,.28],[133,7.03,12.37,.43], [136,6.57,12.38,.31],
    [143,3.2,13.98,.34], [155,1.05,11.25,.79], [170,1.85,12,.62],
    [194,6.6,10.5,.68], [250,15.2,14,.92]
  ];
  function river(z) {
    const x = curve(bed,z), w=curve(bed,z,2);
    return {x,w};
  }
  function bank(z,side) {
    const r=river(z);
    return r.x+side*(r.w*.5+shoreVariation(z,side));
  }
  function shoreVariation(z,side) {
    // Erosion of an outside bend is uncorrelated with deposition across the water.
    const f=.43*noise(z*.27,side*7.1,583) + .155*noise(z*.81,side*3.14,716)
      + .063*noise(z*2.4,side*.37,152);
    // A protected lee behind the tongue takes a long blanket of new snow.
    // The flood scour at the quay widens the west cove below the ordinary
    // channel without moving the hydraulic axis or the east bank trees.
    const bend=smooth(89,106,z)*smooth(127,111,z);
    const cove=bend*(side<0?2.361:.617);
    const lee=smooth(95,115,z)*smooth(164,139,z);
    const quiet=side<0?lee:.53*lee;
    const lateral=f*mix(1.6,.73,smooth(7,-17,z));
    return lateral*(1-.877*quiet)+cove+.17*quiet*noise(z*.104,side*1.03,977);
  }
  function path(z) {
    // The tracks extend out of sight at both ends of the walking shot. Do not
    // extrapolate the camera spline outside its measured, walkable segment.
    const foot=N.pathX(clamp(z,-36,0));
    if (z>0) return foot+.29*Math.sin(z*.33)-smooth(4,17,z)*1.9;
    if (z< -36) return foot-.43*smooth(-36,-40,z)-3.1*smooth(-42,-59,z);
    return foot;
  }
  function section(z) {
    const {x,w}=river(z);
    const l=x-w*.5-shoreVariation(z,-1), r=x+w*.5+shoreVariation(z,1);
    return {x,w,l,r,ice:curve(bed,z,3),lane:path(z)};
  }
  const distance=(x,z,s=section(z)) => Math.max(s.l-x,x-s.r);
  function gradeWall(x,z) {
    // Houses over a foundation bed compact the primary deposit. Stabilise the
    // base, but do not flatten the mounds beyond the buried part of the wall.
    const houses=L.buildings.at(x,z);
    let exposure=1;
    for (let i=0;i<houses.length;i++) {
      const h=houses[i], X=x-h.x, Z=z-h.z;
      const u=X*h.c-Z*h.s, v=X*h.s+Z*h.c;
      const d=Math.max(Math.abs(u)-h.hw,Math.abs(v)-h.hd);
      exposure=Math.min(exposure,smooth(-.12,3.8,d));
    }
    return exposure;
  }
  function valleyFloor(x,z) {
    // The coarsest stratum of the terrace lies well under the snow. The valley
    // is flatter where the river regularly changes channel.
    const across=smooth(16,136,Math.abs(x-2)+noise(x*.014,z*.014,999)*10);
    const along=smooth(65,240,-z);
    const knobs=.54*noise(x*.046,z*.052,670)+.22*noise(x*.123,z*.103,91);
    const terrace=across*(2.5+3.2*noise(x*.016,z*.012,330))+
      along*(1.08+1.3*noise(x*.017,z*.011,750));
    const human=(.72*smooth(6,36,Math.abs(x))+.28);
    return 1.545+human*knobs + Math.max(-.27,terrace);
  }
  function laneMask(x,z,s) {
    const w=smooth(-15.1,-9.9,z)*smooth(18,12,z);
    if(!w||Math.abs(x-s.lane)>2.1)return 0;
    // The stock sleds have cut slightly different routes around the
    // bend. The oldest weight has settled into a shallow, much wider
    // impression; the narrow iron marks in the surface are younger.
    const travelled=smooth(-14,-9.3,z)*smooth(-.3,-2.94,z);
    const dir=x<s.lane?-1:1;
    const outer=noise(.317*z,dir*14.2,3986);
    const reach=.183+.137*outer+.056*dir;
    const span=mix(.63,1.05,smooth(-10,9,z))+reach*travelled;
    const dist=Math.abs(x-s.lane)/span;
    return w*mix(smooth(.98,.36,dist),smooth(1.16,.42,dist),travelled);
  }
  function roadGrade(x,z,s) {
    // Decimetre undulations under both feet; no centimetre frequency in the
    // camera trajectory. Only the history of traffic produces the depression.
    const undulation=.035*noise(z*.165,1.8,83)+.04*noise(z*.072,1.81,63);
    return 1.544+undulation - .073*laneMask(x,z,s);
  }
  let cream;
  function easternRise(x,z) {
    // A hanging tributary left a train of stepped deltas. The cabin plots on
    // the lower tread and hamlet on the upper are spread in elevation, not on
    // a level field. House plinths have been levelled into the till.
    const north=smooth(-43,-88,z);
    const shift=.84*noise(x*.085,z*.083,3521)+.21*noise(x*.19,z*.24,564);
    const lower=smooth(11.5,24,x+3*shift)*(.53+1.22*north);
    const upper=smooth(28,53,x+5*shift)*(1.21+1.35*north);
    const cone=smooth(-62,-106,z)*smooth(5,19,x)*(.93+.5*shift);
    return smooth(-18,-42,z)*(lower+upper+cone+.21*shift);
  }
  function easternPlots(x,z,s) {
    if (z> -18 || x<=s.r) return 0;
    const field=easternRise(x,z);
    const houses=L.buildings.at(x,z);
    let stabilised=0,weight=0;
    for (let i=0;i<houses.length;i++) {
      const h=houses[i], dx=x-h.x,dz=z-h.z;
      const du=Math.abs(dx*h.c-dz*h.s)-h.hw;
      const dv=Math.abs(dx*h.s+dz*h.c)-h.hd;
      const edge=Math.max(du,dv);
      const blend=smooth(3.97,.68,edge);
      if(blend>0) {
        stabilised+=h.elevation*blend;
        weight+=blend;
      }
    }
    const mantle=weight===0?field:mix(field,stabilised/weight,sat(weight));
    const backwash=.53*noise(z*.13,1.71,4531)+.24*noise(z*.31,3.591,8527);
    const reach=mix(4.94+1.03*backwash,2.6,smooth(3.69,.48,gradeWall(x,z)*3.69));
    return mantle*smooth(.3,reach,x-s.r);
  }
  function terraceRise(x,z,s) {
    // A broad outwash bench carries the west houses high enough above spring
    // flood. The tumble at its edge creates a second, shorter drop to the ice.
    if(z>53 && x<s.l) return 1.45*smooth(53,64.5,z)*smooth(.8,8.1,s.l-x);
    if(z< -18 && x>s.r) return easternPlots(x,z,s);
    // The yellow house occupies its own low mound beside the last descending
    // lane. The eastern slope has been pared back by traffic through the gap.
    if(!cream || z< -13 || z>24 || x>3.41) return 0;
    const dx=x-cream.x,dz=z-cream.z;
    const u=dx*cream.c-dz*cream.s,v=dx*cream.s+dz*cream.c;
    const side=smooth(-cream.hw-5.47,-cream.hw-.9,u)*
      smooth(cream.hw+1.52,cream.hw+.18,u);
    const ends=smooth(-cream.hd-3.49,-cream.hd-.31,v)*
      smooth(cream.hd+7.4,cream.hd+2.01,v);
    return .49*side*ends*smooth(s.lane-.19,s.lane-1.04,x);
  }
  function spillway(x,z,s) {
    // Floods throw gravel and willow roots against the path's river side.
    // An ice lens holds this bank higher through spring. It is this one
    // fixed deposit, not a camera cut, that hides the river on the approach.
    const span=smooth(19,3,z)*smooth(-20,-15.31,z);
    const east=x-s.lane, setback=s.l-x;
    if(span<=0 || east<.59 || setback<.04) return 0;
    const billow=noise(x*.31,z*.246,1453);
    const corrugation=noise(x*.93,z*.67,516);
    const line=2.04+Math.max(0,setback-1)*.298+.13*billow;
    const lip=smooth(.59,line+.12*billow,east);
    const slope=smooth(.07,1.54+.21*corrugation,setback);
    const ridge=smooth(2.42,.13,Math.abs(east-line-.14*billow));
    const scour=.22*billow+.063*corrugation+.111*Math.cos(.41*z+.6*billow);
    return span*lip*slope*(.83+ridge*.451+scour+.22*smooth(-6,-15,z));
  }
  function frozenBraid(x,z,s) {
    // A series of ice-cored knolls and buried glacial erratics cut the
    // apparent shore into coves and high islands.
    if(z< -90 || z> -14 || x<s.r-.1 || x>s.r+8) return 0;
    let u=x-s.r;
    const inland=noise(z*.168,.617,1933);
    const high=mix(2.64,4.33,.49+.51*inland);
    const up=smooth(.31,high,u)*smooth(7.79,3.11,u);
    const drifts=.39*noise(x*.39,z*.26,813)+.11*noise(x*.94,z*.82,816);
    const mound=.47+.22*Math.cos(.72*z+u*.38)+.09*Math.sin(z*.94-u);
    return up*smooth(-88,-71,z)*smooth(-14,-21,z)*(mound+drifts);
  }
  function highWater(x,z,s,bank) {
    // Silt islands stand above the worn spring bank. The distant side is
    // steep enough to slip in steps; on the travelled side the snow is a
    // cantilever over roots and a shallow stone bench. Keep complex detail
    // in the shore, not in the compacted strip under the walker.
    if(z> -12||z< -94||bank<.03||bank>4.8) return 0;
    const east=x>s.r, lane=x-s.lane;
    if(!east&&lane<.27)return 0;
    let e=smooth(.03,.79,bank)*smooth(4.8,2.09,bank)*smooth(-93,-70,z)*smooth(-12,-18,z);
    if(!east)e*=smooth(.27,.86,lane);
    const u=bank+.193*noise(z*.51,bank*.93,895);
    const line=.11*noise(z*1.317,u*1.01,1233);
    const roll=noise(z*.264+.18*u,u*.74,1711);
    const outwash=noise(z*.566-.18*u,u*1.271,1709);
    const ripples=.53*noise(z*1.4+line,u*1.57,187)+.29*noise(z*2.51,u*3.08,9988);
    const exposure=smooth(-.427,.68,noise(z*.137,u*.34,313));
    const scour=roll*.334+outwash*.197+ripples*(.044+.092*exposure);
    const joint=smooth(.64,.09,Math.abs(u+.28*roll-1.73));
    const ledge=smooth(.79,.06,Math.abs(u+.34*outwash-.89));
    const iceLine=east?1.32:.51;
    let shift=e*(scour*(.46+.33*iceLine)+joint*(.146+line)+ledge*(.097+.019*roll));
    if(east) {
      const gust=.671*noise(z*.193,bank*.36,481)+.183*noise(z*.316,bank*.69,1793);
      shift+=e*(gust*.18+.121)*smooth(.63,.14,exposure);
      // Broad bars of trapped gravel run at a shallow diagonal to the
      // shore. Their rolled leading faces overrun the older slipping toe;
      // with a head-on current there is an intervening backwater instead.
      const split=1.33+.41*roll+.317*gust+.27*noise(z*.19,.51,7593);
      const fence=smooth(.51,-.61,noise(.155*z,.17*u,3097));
      const freshet=smooth(1.603,.063,Math.abs(u-split+.184*outwash));
      const recess=smooth(.846,.024,Math.abs(u-split-.958+.167*roll));
      const striated=noise(z*.916-.517*u,u*1.35,5761);
      const debris=(.211+.27*fence+.103*striated)*freshet;
      const pool=(.151+.033*outwash)*recess*fence;
      shift=mix(shift,shift*(.45+.273*exposure),smooth(2.83,.53,u));
      shift+=e*(debris-pool);
    }
    if(!east) {
      // The rooting terrace over the open river is wider than the little
      // trail. Its edge rises under two wind-swept, ice-bound tussocks.
      const step=smooth(-20.1,-22.36,z)*smooth(-25.01,-23.21,z);
      const cheek=smooth(.01,.64,bank)*smooth(1.92,1.31,bank);
      shift+=step*cheek*smooth(.27,.74,lane)*(.34+.07*roll);
    }
    return shift;
  }
  function oldWillowLine(x,z) {
    if(x< -5.67||x>.61||z< -49.9||z> -41.337)return 0;
    // The old curve walked by the water is broken by mats of roots.
    // A pair of converging spill channels divides the former bank into
    // short individual hummocks, rather than a ridge running house to ice.
    const lobe=noise(.68*x,.541*z,17408);
    const gully=noise(x*1.541-z*.46,z*.73,3093);
    const arm=noise(x*2.731,.84*z+gully,5817);
    const major=z+45.714-.366*(x+2.282)-.373*lobe-.226*gully;
    const minor=z+44.09+.617*(x+1.44)+.316*lobe+.131*arm;
    const old=smooth(1.938,.103,Math.abs(major+.157*arm));
    const young=smooth(1.216,.021,Math.abs(minor));
    const patch=smooth(-5.67,-3.271,x)*smooth(.61,-.273,x)*
      smooth(-49.9,-48.27,z)*smooth(-41.337,-42.971,z);
    const island=old*(.217+.139*lobe+.122*gully);
    const tongue=young*(.183+.163*arm+.071*lobe);
    const crease=-.073*smooth(.57,.12,Math.abs(major-.812+.196*gully))*young;
    return patch*(island+tongue+crease);
  }
  function orchardPoint(z,b) {
    // The overhanging cap and the buried snow inland are one continuous
    // profile. Their shared tangent is almost horizontal, then rolls off
    // slowly with distance. This is the wind-sheltered face of the point.
    const billow=.19*noise(.098*z,7.7,1634)+.092*noise(.258*z,4.4,3174);
    const powder=.066*noise(z*.184+b*.169,.168*b,5917);
    const grad=.141-.041*billow+.025*noise(.137*z,3.4,2201);
    return 1.913+billow+powder+grad*b+.183*smooth(1.443,5.733,b);
  }
  function glacialKnolls(x,z,e,bank,pathWeight) {
    // Outcrops in the crest of the plain produce paired scoured and buried
    // hummocks. The broader, flattened windward faces merge into the shoulders.
    const virgin=e*(1-pathWeight)*smooth(.39,3.8,bank);
    if(virgin<.0001) return 0;
    const shift=noise(x*.066,z*.091,353);
    const lee=noise(x*.117+.4*shift,z*.143-.64*shift,355);
    const cap=noise(x*.247-.37*lee,z*.281+.16*shift,1079);
    const crag=noise(x*.467+.17*shift,z*.565+.16*lee,156);
    const mantle=.77*sq(smooth(-.16,.94,lee+.13*cap))+
      .236*sq(smooth(-.08,.96,cap+.27*crag))+.063*crag;
    const inland=smooth(4,24,bank);
    const aspect=smooth(3,14,Math.abs(x))*.57+inland*.52+.36;
    return (mantle-.113*shift)*virgin*aspect;
  }
  // Annual snow trap behind the grove. Each cross section has a lip,
  // fetch length on the windward face and a longer leeward slope. A single
  // curved divide, not a set of overlapping cones, connects the summits.
  const willows=[
    // easting, crest, load, windward, leeward
    [-4.94,-23.74,0.,1.4,1.51],[-3.19,-23.55,.247,1.33,1.93],
    [-2.54,-23.42,.423,1.114,2.36],[-2.03,-23.174,.536,1.031,2.72],
    [-1.61,-23.023,.684,.829,2.79],[-1.361,-23.095,.734,.838,2.93],
    [-1.067,-23.443,.802,.971,3.21],[-.584,-23.793,.946,1.242,3.44],
    [-.197,-23.975,1.011,1.233,3.37],[.27,-24.18,.916,1.108,2.91],
    [.76,-24.67,.56,.95,2.76],[1.481,-25.58,0.,.694,1.94]
  ];
  function frozenWhorl(x,z) {
    if(x<.281||x>1.543||z< -25.696||z> -23.714)return 0;
    // Finer snow, dropped into the gap between this year's shoots and the
    // old willow stool. The top wraps around the stems, then tapers across
    // the lee slope. Thaw cuts two small notches out of the raised bead.
    const U=x-.951,V=z+24.947;
    const gust=noise(2.02*x,3.14*z,1483);
    const wind= .634*U-.773*V;
    const normal=.773*U+.634*V;
    // The oldest crust is nearly saturated on the west side. Deposit
    // across the eastern spur rather than on top of the old summit.
    // Once the flow clears the projecting twigs the tongue broadens and
    // descends at a much lower angle to the still-warm southern flank.
    const lee=smooth(-.142,.271,V-.11*U);
    const ridge=V+.171*U+.113*U*U-.041*gust;
    const tail=mix(.268,.716,lee)+.023*gust;
    const width=.422-.046*lee+.026*gust;
    const skew=U+.084*V+.079*V*V+.015*gust;
    const spread=sq(skew/width)+sq(ridge/tail);
    const bounds=smooth(.281,.584,x)*smooth(1.543,1.184,x)*
      smooth(-25.696,-25.332,z)*smooth(-23.714,-24.213,z);
    const clumps=noise(7.91*normal,4.28*wind,7519);
    const cap=smooth(1.21,.021,spread-.011*clumps);
    const side=smooth(.479,.033,Math.abs(spread-.467+.039*clumps));
    const face=.143+.013*gust+.007*clumps;
    const scour=smooth(.146,.776,clumps)*side;
    return bounds*(cap*face+.017*side-.023*scour);
  }
  function returnBench(x,z,column) {
    // The eddy behind the willow stool can lift the exposed, porous first
    // crop of snow. It cannot excavate the hard core of the divide. Cut a
    // tilted bench in the old apron; a low tongue of what was cut out rests
    // just under it. Not a second smooth mound laid over the first one.
    if(x<-.811||x>1.411||z< -24.176||z> -20.164)return column;
    const gust=noise(x*.961-z*1.37,z*1.638+.131*x,42832);
    const cross=noise(x*3.27-.517*z,z*3.17+1.79*x,846);
    const chips=noise(6.74*x-z*7.161,z*10.61+x*6.899,5649);
    const low=smooth(.799,.372,column)*smooth(.016,.109,column);
    const span=smooth(-24.176,-23.602,z)*smooth(-20.164,-21.39,z)*
      smooth(-.811,-.168,x)*smooth(1.411,1.13,x);
    const bend=x+.273*(z+22.64)+.074*gust-.041*cross+.013*chips;
    const end=smooth(-.193,.562,bend)*smooth(1.416,.933,bend);
    const step=smooth(.243,.018,Math.abs(bend-.917-.024*cross));
    const scuff=smooth(-.26,.61,cross+.34*chips+.16*gust);
    const lee=span*low*end;
    const shelf=.054+.034*gust+.017*cross+.008*chips+.033*scuff;
    const excess=Math.max(0,column-shelf);
    const carried=excess*(.716+.151*scuff);
    const returnLip=step*(.024+.011*gust+.016*scuff+.009*chips);
    return column+lee*(returnLip-carried);
  }
  function shoulderDrift(x,z) {
    if(z> -18.7 || z< -28.5 || x>2.16 || x< -5.5)return 0;
    const wave=noise(x*.73-z*.124,z*.574,671);
    const fold=noise(x*1.149+.25*wave,z*1.02,672);
    const wear=.044*wave+.018*fold+.008*noise(x*3.61,z*1.74,145);
    // Beyond the verge, the branches funnel a second current of air along
    // the glade. This cuts into the long lee side without changing the old
    // high divide over the denser willow stools.
    const returnWind=smooth(-19,-21.67,z)*smooth(-24.81,-23.34,z);
    const setback=smooth(-.563,.547,x)*returnWind*(.331+.064*fold-.038*wave);
    const shoulder=x+setback;
    const across=shoulder-.033*wave-.061*(z+23.94);
    const signed=z-curve(willows,across)+.043*wave+.021*fold;
    const bankHeight=Math.max(0,curve(willows,across,2));
    const fetch=curve(willows,across,signed<0?3:4);
    const run=Math.abs(signed)/fetch;
    const shelf=smooth(1.044,.012,run);
    const toe=smooth(1.17,.32,run)*smooth(.34,.761,run);
    const old=bankHeight*((1+wear)*shelf+(.046+.021*fold)*toe);
    // Around the end, the up-river side of the old stool is bent into a
    // half-buried arc. A continuous ridge of wind-packed snow forms against
    // it, with a rounded root, a rounded summit and sharply scoured throat.
    // Project down the local gradient of the curved crest to keep an even
    // width from its head on the west side to its downstream point.
    const sweep=Math.max(0,shoulder+.477);
    const tangent=1.238*sweep;
    const horizon=-24.009-.62*sweep*sweep-.041*wave-.012*fold;
    const inv=1/Math.sqrt(1+tangent*tangent);
    const normal=(z-horizon)*inv;
    const along=shoulder-tangent*normal*inv;
    const narrowing=smooth(.221,1.135,along);
    const scour=normal<0?mix(.934,.65,narrowing):mix(1.476,.814,narrowing);
    const face=smooth(1.012,.012,Math.abs(normal)/scour);
    const hook=smooth(-.592,.256,along)*smooth(1.36,.658,along);
    const load=hook*(1.009+.049*narrowing+.66*wear);
    const tongue=load*face;
    // A young stool stands apart at the downstream end. The shorter,
    // narrower cushion against it is lapped by the terminal wind hook.
    const az=.877*(x-1.093)+.481*(z+25.402);
    const bz=-.481*(x-1.093)+.877*(z+25.402);
    const neckWidth=mix(.392,.593,smooth(-.47,.221,bz));
    const bulge= Math.sqrt(sq((az+.023*wave+.014*fold)/neckWidth)+sq(bz/.674));
    const stool=smooth(1.08,.167,bulge)*(.844+.031*fold+.049*wave);
    const drift=mix(tongue,stool,smooth(-.113,.116,stool-tongue));
    // Melt into the earlier divide over the span of the rolling crest.
    // This continuous fillet is tangent on both sides even at a saddle.
    const join=smooth(-.22,.223,drift-old);
    const merge=mix(old,drift,join)+.056*4*join*(1-join)*smooth(0,.49,old+drift);
    // A nearly flat, faintly scored reach separates this from the worn
    // lane. A downwind ripple broadens into a smoothed diagonal cut.
    const runnel=smooth(2.714,.164,Math.abs(z+22.29));
    const neck=smooth(.972,.071,Math.abs(x-.841+.14*(z+22.28)-wear));
    const crossgrain=noise(x*1.1+z*.541,z*2.39-x*2.781,7203);
    const skirt=runnel*neck*(.016*crossgrain+.023*fold-.011);
    // Alternating scoured troughs and the undercut cheeks of re-deposited
    // powder have discontinuous, tapered ends. The small steps are displaced.
    const comb=noise(1.52*x-z*1.89,4.73*x+3.31*z+.36*fold,27586);
    const bead=noise(2.51*x-4.69*z,12.27*x+7.76*z+.41*comb,20691);
    const dust=smooth(.316,.82,comb+.271*bead);
    const wake=smooth(-.37,-.85,comb+.13*bead);
    const windSlab=returnWind*smooth(-.684,.01,x)*smooth(1.59,.841,x);
    const fluting=.029*crossgrain+.013*comb+.0081*bead+.039*dust-.014*wake;
    // An eroding apron sweeps back from the heavy stool, in the direction
    // of the secondary wind. The fetch broadens and the snow thins toward
    // the meadow. Unlike a second superimposed crest, the old snow it cuts
    // away is transported into the thicker margin underneath the blades.
    const lip=noise(x*.835-z*1.491,.625*z+.339*fold,5748);
    const curveLine=-23.523-.27*x+.181*wave-.046*fold;
    const age=z-curveLine;
    const scoured=smooth(-.17,1.19,age)*smooth(-19.17,-20.83,z);
    const valley=smooth(-1.577,-.263,x)*smooth(1.713,1.416,x);
    const span=1.719+.316*smooth(.14,2.497,age);
    const shore=(x+.091*wave-.063*fold+.047*lip-.021*crossgrain+.329)/span;
    const fan=smooth(.921,.116,shore);
    const brim=smooth(.476,.027,Math.abs(shore-.572+.051*lip));
    const mantle=.308+.041*wave+.019*fold+.058*smooth(-22.94,-20.93,z);
    const tail=mantle*fan+(.027*lip+.043)*brim;
    const abrasion=scoured*valley;
    const apron=mix(merge,tail,abrasion);
    const fall=apron+(skirt+windSlab*fluting)*(1-.66*abrasion);
    const dusting=abrasion*(.0064*lip+.0026*bead+.0039*comb+.009*crossgrain);
    return returnBench(x,z,fall+dusting)+frozenWhorl(x,z);
  }
  function meadowTongue(h,x,z,s,side,bank) {
    // Two oblique sets of low overlapping tongues shelter the bent blades.
    // The outer edge of the compacted walk dissolves inside them, instead
    // of cutting a parallel ridge through every plant along the shore.
    if(side<.17||side>2.5||bank<=.13||z> -17.01||z< -37.8)return h;
    const length=smooth(-17.01,-20.74,z)*smooth(-37.8,-31.46,z);
    const wave=noise(.49*z-.283*side,.42*x,4631);
    const shift=noise(.927*z+.52*side,.8*x-.413*z,7685);
    const shoulder=noise(1.94*z-.49*side,2.218*x+.16*z,1785);
    const spur=noise(3.51*x-1.226*z,3.97*z+2.84*side,8594);
    const fetch=.886+.318*wave+.179*shift+.147*shoulder;
    const carried=side-fetch;
    const taper=smooth(.794,-.27,carried-.079*spur);
    const extent=smooth(.13,.71,bank)*smooth(.17,.497,side)*smooth(2.5,1.96,side);
    if(!taper||!extent)return h;
    const sill=runningGrade(s.lane,z,s);
    const returnGrade=sill-side*(.042+.029*wave+.041*side);
    const jaw=smooth(.66,.054,Math.abs(carried+.227*shift+.047*spur));
    const wisp=smooth(.12,.92,shift+.6*shoulder+.223*spur);
    const counter=smooth(.46,.09,Math.abs(side-.65-.089*shift));
    const rise=jaw*(.029+.033*shoulder+.052*wisp)+.018*shift+.009*spur;
    const crease=counter*smooth(-.19,-.68,shoulder-.172*spur);
    return mix(h,returnGrade+rise-.024*crease,length*extent*taper);
  }
  function slideTerrace(h,x,z,s,b,e) {
    // The frozen bars do not all emerge through the new fall. Short
    // runouts pass diagonally across them, spreading snow over the bottom
    // of the next gully. Model the undisturbed column and this youngest
    // mobile part separately. In particular the line of maximum slope no
    // longer runs at constant distance along the bank spline.
    if(x<=s.r||b<.06||b>8.92||z> -26.1||z< -69)return h;
    const reach=smooth(-69,-53,z)*smooth(-26.1,-35,z)*smooth(.06,.78,b)*
      smooth(8.92,5.07,b)*smooth(.03,.78,e);
    const along=z-.61*b;
    const fold=noise(x*.271-z*.17,along*.186,7134);
    const slip=noise(x*.47+z*.34,z*.69-x*.371,7143);
    const rough=noise(z*1.731-x*.813,1.477*x+.417*z,5173);
    const rib=noise(z*2.381-x*1.328,x*3.14+z*1.63,801);
    const channel=smooth(.11,.79,slip-.39*fold-.191*rough);
    const creep=fold*.49+.221*slip+.096*rough-.311*channel;
    // Three fans run down from the breaks in the old terrace. Their
    // off-centre crests overlap. Profiles are tangent at the feet rather
    // than composing into the squared outlines of the underlying bars.
    const reachA=z+50.92+.37*(x-13.64)+.58*slip+.173*rough;
    const reachB=z+44.27-.71*(x-14.32)+.78*fold-.146*rib;
    const reachC=z+38.843+.34*(x-18.41)+.63*slip+.279*rough;
    const first=smooth(6.31,1.27,Math.abs(reachA));
    const second=smooth(4.87,.417,Math.abs(reachB));
    const third=smooth(5.093,.784,Math.abs(reachC));
    const lobe=smooth(2.644,.38,Math.abs(b-2.68-.73*fold+.24*slip));
    const inward=.193*first+.41*second+.239*third;
    const hollow=smooth(.78,.21,Math.abs(b-2.31-.61*first+.33*third+.14*rough));
    const roll=smooth(-.183,5.614,b+creep+.77*inward);
    const shoulder=smooth(1.876,.313,Math.abs(b-4.317-.57*slip-.56*fold));
    const foot=smooth(1.976,.113,Math.abs(b-1.057+.196*rough));
    const deposit=.606+.189*foot+roll*(1.349+.121*slip+.217*fold)+
      shoulder*(.207+.224*first+.231*third-.296*channel+.111*fold)+
      lobe*(inward+.18+.084*rough+.193*slip)-hollow*.214*channel+
      .041*rough+.018*rib;
    return mix(h,deposit,reach*(.941-.233*channel));
  }
  function runningGrade(x,z,s) {
    // Drainage cut parallel to the walk, spilling east towards the channel.
    const trough=z-36.18+.25*Math.sin(x*.73)-.1*x;
    const ditch=smooth(4.14,2.05,Math.abs(trough))*smooth(-4.8,-1,x)*smooth(13,8,x);
    const approach=smooth(4.6,2.3,Math.abs(x-.25))*smooth(6,4,Math.abs(z-36));
    const bank=distance(x,z,s);
    const laneDist=Math.abs(x-s.lane);
    const pathWeight=smooth(17,9,z)*smooth(-53,-36,z)*smooth(3.03,.28,laneDist);
    const e=gradeWall(x,z);
    let h=valleyFloor(x,z);
    // Smooth, irregular cushions of snow, much less relief in the lane itself.
    const gust=.128*noise(.47*x+.17*z,.58*z-.13*x,110)+.087*noise(.95*x,.68*z,213);
    const west=1-.41*smooth(6,58,-x);
    h += west*e*(gust+.08*noise(x*.225,z*.21,992));
    h = mix(h,1.54+.04*noise(x*.037,z*.034,84),.74*(1-e));
    h=mix(h,roadGrade(x,z,s),pathWeight);
    h=mix(h,1.536,approach*.83);
    h+=glacialKnolls(x,z,e,bank,pathWeight)*(1-approach);
    h+=terraceRise(x,z,s)+shoulderDrift(x,z)+oldWillowLine(x,z);
    h+=e*(spillway(x,z,s)+frozenBraid(x,z,s));
    if(z>97&&z<178&&x<s.l&&x>-41) {
      const reach=smooth(97,124,z)*smooth(178,154,z);
      const depth=smooth(-41,-14,x)*e;
      const fill=smooth(.07,1.46,bank);
      const mantle=1.671+1.021*smooth(.37,8.31,bank)+
        .223*noise(.113*x,.129*z,7171)+.047*noise(.313*x,.31*z,6717);
      h=mix(h,mantle,depth*reach*(.771+.173*fill));
    }
    // A stopped sled packs a horizontal patch; the uncompressed terrain must
    // already be close to the suspension datum before its weight is applied.
    if (N.sled) {
      const dx=x-N.sled.x, dz=z-N.sled.z;
      const patch=smooth(4.2,.96,sq(dx)*2.2+sq(dz)*.46);
      h=mix(h,1.535,patch);
    }
    h-=ditch*(.65+.11*noise(x*.4,z*.4,184));
    // Raise a lip over the scoured channel then pare away its underside. The
    // negative slope under the lip is a separate folded surface, not a decal.
    const rocky=smooth(-7,64,z);
    const shelf= .29 + .22*rocky+.095*noise(x*.57,z*.43,214);
    let width=mix(2.65,1.66,rocky);
    if(z>89&&x<s.l) {
      const crest=smooth(89,121,z)*smooth(171,146,z);
      width+=crest*(.471+.217*noise(z*.122,bank*.21,7129));
    }
    if(x>s.r && z< -14 && bank<8.5) {
      const bar=.36*noise(z*.39,4.12,2313)+.184*noise(z*.91,7.77,613);
      const hollow=noise(z*.087,3.53,4859);
      const spur=noise(z*.217,1.336,6811);
      const outwash=2.373+1.279*hollow+.721*spur;
      const worn=smooth(-14,-27,z)*smooth(-121,-88,z);
      // Keep the actual foundation bed free of the bank's cut, including
      // at the landing of the lower east cabin.
      const setback=smooth(.04,.86,e);
      width+=worn*(bar+setback*outwash+.18*noise(z*.273,bank*.73,2117));
    }
    h=mix(shelf,h,smooth(-.01,width,bank));
    h+=highWater(x,z,s,bank)*smooth(.05,.77,e);
    const eddy=x<s.l?smooth(96,117,z)*smooth(161,138,z):0;
    h+= .125*(1-.79*eddy)*smooth(.7,.31,bank)*smooth(-.14,.065,bank);
    if(eddy>0&&bank<7.04) {
      // Carry the high mantle down to its folded extension without a
      // second ridge projecting through. The buried overlap is tangent
      // at the seam; farther under the lip the support recedes rapidly.
      const inner=orchardPoint(z,bank)-1.573*smooth(.313,-.136,bank);
      const feather=smooth(7.04,2.63,bank);
      h=mix(h,inner,eddy*feather*smooth(.28,.81,e));
    }
    if(z< -19 && z> -33 && laneDist<1.12 && bank>0) {
      // A shallow ledge is worn into the willow face below the long track.
      // The snowmobile's shoulder remains high, but soles do not climb its
      // steep crossfall. Pin the crown to the natural ground on the worn
      // centre line. The centre sample never calls this branch recursively.
      const side=x-s.lane;
      const landward=smooth(.21,-.16,side);
      const breadth=mix(.68,1.033,landward);
      const clear=smooth(breadth,.317,laneDist);
      const stretch=smooth(-19,-22.84,z)*smooth(-33,-26.84,z);
      if(laneDist>.00001&&clear*stretch>.0001) {
        const sill=runningGrade(s.lane,z,s);
        const wear=.008*noise(z*2.19,x*2.74,875)*side;
        const grade=sill-.081*side+.027*sq(side)+wear;
        h=mix(h,grade,clear*stretch*smooth(.06,.51,bank));
      }
    }
    h=slideTerrace(h,x,z,s,bank,e);
    h=meadowTongue(h,x,z,s,x-s.lane,bank);
    return mix(-.65-.16*noise(x*.4,z*.4,480),h,smooth(-.29,.03,bank));
  }
  function grade(x,z) { return runningGrade(x,z,section(z)); }
  // Swept snow must meet the three faces of the projecting lantern bay.
  // Signed distance to the actual covered foundation returns continuously
  // to the long straight wall at its two corners, including the lower sill.
  const bay=[[.38,3.49],[1.70,3.01],[2.03,1.46],[1.02,.48]];
  function projectionSnow(x,z,d) {
    if(!cream || x<-.23||x>2.91||z<-.44||z>4.17)return 0;
    let nearest=4,face=0;
    for(let i=1;i<bay.length;i++) {
      const a=bay[i-1],b=bay[i];
      const xx=b[0]-a[0],zz=b[1]-a[1],dx=x-a[0],dz=z-a[1];
      const u=sat((xx*dx+zz*dz)/(xx*xx+zz*zz));
      const k=sq(dx-u*xx)+sq(dz-u*zz);
      if(k<nearest){nearest=k;face=zz*dx-xx*dz;}
    }
    if(nearest>.81)return 0;
    const outer=face<0;
    const radial=Math.sqrt(nearest);
    const step=outer?radial:-radial;
    const strip=smooth(-.343,-.037,step)*smooth(.814,.048,step);
    const base=smooth(.317,.041,radial);
    const gust=.51*noise(x*1.47,z*1.36,514)+.48*noise(x*4.7,z*3.39,713);
    const toe=smooth(2.85,2.12,x)*smooth(-.23,.79,x)*smooth(.11,.83,z)*smooth(4.16,3.47,z);
    const cap=smooth(.356,.09,Math.abs(step-.153-.055*gust));
    d.cavity=Math.max(d.cavity,base*toe*.56);
    d.wind=Math.max(d.wind,.529*cap*toe);
    // Wind accelerates around the end face. The tightly pressed layer
    // against the stone survives; stripped snow settles several hand
    // spans farther into the path. Keep a dark return below the first
    // clapboard instead of banking up to it at the corner.
    const curl=smooth(1.27,.117,Math.abs(z-3.18+.33*(x-1.7)+.11*gust));
    const worn=outer?smooth(.659,.021,step):1;
    const scrape=curl*worn*(.146+.033*gust);
    const roll=curl*smooth(.32,.043,Math.abs(step-.441+.071*gust));
    d.pack=Math.max(d.pack,toe*curl*worn*.273);
    return toe*(strip*(.197+.073*gust)+.049*cap-scrape+.041*roll);
  }
  function wallAndWind(x,z,d) {
    const houses=L.buildings.at(x,z);
    let deposit=0;
    for (let i=0;i<houses.length;i++) {
      const h=houses[i], X=x-h.x, Z=z-h.z;
      const u=X*h.c-Z*h.s, v=X*h.s+Z*h.c;
      const du=Math.abs(u)-h.hw, dv=Math.abs(v)-h.hd;
      const delta=Math.max(du,dv);
      if (delta>2.72 || delta<-.45) continue;
      const cx=du>dv ? Math.sign(u) : 0, cz=dv>=du ? Math.sign(v) : 0;
      const normalX=cx*h.c+cz*h.s, normalZ=-cx*h.s+cz*h.c;
      const windward=sat(.5-.54*(normalX*.822-normalZ*.57));
      const away=Math.max(0,delta);
      const doorway=(v>0 ? smooth(1.73,.72,Math.abs(u)) : 0);
      const hump=smooth(1.46,.035,away);
      const drift=hump*(.58+.53*windward)*(.226+.107*noise(x*1.47,z*1.31,112));
      const lee=.12*(1-windward)*smooth(.85,.2,away);
      const back=.084*(1-windward)*smooth(1.32,.19,Math.abs(away-1.18));
      const blowing=.04*Math.sin(3.43*u+1.66*v)*hump;
      const bayFace=h===cream && u>2.61 ? smooth(-2.43,-1.17,v)*smooth(2.13,1.39,v) : 0;
      const edgeBreak=.049*noise(x*2.07,z*1.39,114)+.027*noise(x*4.81,z*4.93,799);
      const creamCorner=h===cream?smooth(1.837,3.41,u)*smooth(3.39,.631,Math.abs(v-1.24)):0;
      const bare=creamCorner*smooth(1.23,.126,away);
      deposit+=(1.-.57*bayFace)*smooth(-.39,-.05,delta)*
        ((drift-lee+back+blowing+hump*edgeBreak)*(1-doorway)*(1-.71*bare)-doorway*hump*.051);
      // On a low wall the upper part of the corner is warm and bare.
      // Formerly a uniform strip ran around both sides. Transport from
      // two adjoining faces instead makes a wedge reaching downwind
      // beyond the corner, punctured by individual drip wells below.
      if(h!==cream&&dv> -2.37&&du> -1.84) {
        const corner=smooth(-2.37,-.381,dv)*smooth(-1.84,-.147,du);
        const wind=noise(v*.534-u*.371,v*.431+u*.853,h.seed);
        const side=du-.71*dv+.174*wind+edgeBreak;
        const track=smooth(1.37,.166,Math.abs(side));
        const advance=smooth(2.694,.443,Math.max(du,dv));
        const reserve=smooth(-.41,.036,delta)*(1.-.81*doorway);
        const blade=track*advance*corner*reserve;
        deposit+=blade*(.106+.113*wind+.061*windward+.29*edgeBreak);
        d.wind=Math.max(d.wind,.441*blade);
      }
      d.cavity=Math.max(d.cavity,(1.-.63*bayFace)*.83*smooth(.66,.02,away));
      d.wind=Math.max(d.wind,.78*windward*hump);
      // Along the gable's two eaves, thermal drips form a raised refrozen ring
      // with a dark shaft at its centre. The rim is neither emissive nor alpha.
      if (Math.abs(du-.448)<.19 && dv<.27 && bayFace<.54) {
        const n=Math.floor(v*4.12), k=Math.sign(u);
        const off=(n+.2+.6*L.hash(n,k,h.seed))/4.12;
        const rx=.424+.122*L.hash(n,k,h.seed+18), radial=Math.sqrt(sq(du-rx)+sq(v-off));
        if (radial<.09) {
          const drip=smooth(.044,.008,radial), ice=smooth(.078,.023,radial);
          deposit += .019*ice-.053*drip;
          d.cavity=Math.max(d.cavity,drip);
          d.pack=Math.max(d.pack,ice);
          d.wet=Math.max(d.wet,.68*ice);
        }
      }
    }
    return deposit+projectionSnow(x,z,d);
  }
  function windCrust(x,z,d) {
    // SW wind sweeps suspended grains past the rough substrate. Converging
    // fillets leave broad lees and a scalloped, slightly raised windward lip.
    const s=.82*x-.573*z, t=.573*x+.82*z;
    const phase=noise(.91*s,.68*t,686)+.27*noise(2.47*s,1.78*t,214);
    const flat=noise(.56*s,.525*t,383);
    const streak=noise(.72*s+.13*flat,3.4*t+.74*phase,138);
    const ridge=smooth(.18,.68,streak);
    const exposure=smooth(-.44,.51,flat+.32*streak);
    const lee=smooth(96,119,z)*smooth(169,145,z)*smooth(9,-2,x);
    d.wind=(.19+.65*exposure)*(1-.81*lee);
    // Wind creates asymmetric relief. Higher frequencies are the material's
    // responsibility; this field is resolved in actual geometry down to 1 cm.
    return ((.011+.018*exposure)*(.63*streak+.37*ridge)+.016*phase)*(1-.826*lee);
  }
  function oldRunners(x,z,s,d) {
    const u=x-s.lane;
    if(z< -17.3||z>13.77||Math.abs(u)>1.39)return 0;
    const course=smooth(-17.3,-10,z)*smooth(13.77,9.12,z);
    const dip=noise(z*.259,6.14,2641);
    const wander=noise(z*.146,.517,2639);
    const dogleg=noise(z*.31,2.643,761);
    const debris=noise(x*7.69+z*8.43,z*10.132-x*4.13,344);
    const streak=noise(x*4.74-z*.65,z*2.718+x*.439,7661);
    const fill=noise(x*1.8+z*1.287,z*.896-x*.631,3561);
    let depression=0,crust=0,furrow=0;
    for(const dir of [-1,1]) {
      // The runner spacing is fixed, the drift of the two sets is
      // not. In the older set, an oval indentation merges with the soft
      // outer shoulder. The newer blade skids over a few transverse drifts.
      const fresh=u-.308*dir-.075*dip-.081*wander-.007*streak;
      const old=u-.371*dir+.163*dogleg+.069*wander-.023*fill;
      const slot=.079+.037*smooth(-.381,.429,fill+.091*debris);
      const exposed=smooth(.791,-.517,fill-.376*streak-.183*debris);
      const guide=smooth(slot,.019,Math.abs(fresh));
      const bite=smooth(.051,.006,Math.abs(fresh-dir*.052+.009*debris));
      const ice=smooth(.171,.009,Math.abs(old+.023*streak));
      const spray=smooth(.132,.021,Math.abs(old-.149*dir));
      const worn=exposed*(guide+.591*bite);
      const trench=ice*(.73+.28*fill-.156*streak);
      const scoop=worn*(.018+.004*streak)+trench*.024;
      const gather=spray*(.013+.009*debris)*smooth(.07,.83,fill+.61*streak);
      const splints=smooth(.068,.017,Math.abs(fresh+.093*dir))*
        smooth(.19,.87,streak-.412*debris+.245*dip);
      depression=Math.max(depression,scoop);
      crust=Math.max(crust,gather+splints*(.012+.007*debris));
      furrow=Math.max(furrow,worn+.417*trench);
    }
    d.cavity=Math.max(d.cavity,.264*course*furrow);
    d.pack=Math.max(d.pack,.476*course*furrow);
    d.wet=Math.max(d.wet,.071*course*furrow*smooth(-.2,.56,fill+debris));
    return course*(crust-depression);
  }
  function treads(x,z,s,d) {
    const pass=smooth(-23.14,-20.91,z)*smooth(-9.19,-12.415,z);
    const side=x-s.lane;
    if(!pass||Math.abs(side)>.934)return 0;
    // Sliding motion of the next boot pulls grains across the snow left
    // behind the toe of the previous impression. The shallow fan of
    // compacted crumbs comes in and out of the lee of individual plants.
    const kink=noise(z*.817,side*.583,3178);
    const broken=noise(z*4.13+x*2.44,x*8.177-z*3.12,716);
    const blade=noise(z*7.91-x*10.74,z*12.93+x*9.361,986);
    const skim=noise(z*1.941+x*.777,x*4.63-z*.869,1944);
    const heel=smooth(-15.1,-20.5,z);
    const xfer=side+.157*heel+.093*kink+.046*skim;
    const row=smooth(.447,.067,Math.abs(xfer));
    const coverage=smooth(-.64,.136,skim+.467*broken+.214*kink);
    const yaw=noise(z*1.531,x*.913,771);
    const furrow=smooth(.091,.017,Math.abs(Math.abs(xfer+.043*broken)-.154+.053*yaw));
    const rim=smooth(.127,.022,Math.abs(Math.abs(xfer+.03*blade)-.229+.076*skim));
    const lump=rim*smooth(.03,.819,broken+.41*blade);
    d.pack=Math.max(d.pack,pass*row*(.14+.132*furrow+.081*coverage));
    d.cavity=Math.max(d.cavity,pass*furrow*(.067+.126*coverage));
    const drag=row*(.009+.013*coverage+.006*broken+.008*skim);
    const toes=furrow*(.009+.013*skim)*coverage;
    return pass*(lump*(.023+.011*blade)+row*blade*.004-drag-toes);
  }
  function compactLane(x,z,s,d,y) {
    const w=smooth(-16.4,-8.8,z)*smooth(17,12,z);
    if (!w) return 0;
    const span=mix(.59,.94,smooth(-9,7,z));
    const u=(x-s.lane)/span;
    if (Math.abs(u)>3.74) return 0;
    const rough=noise(3*x,4.47*z,812), scallop=noise(10.4*x,8.1*z,723);
    const creep=.084*rough+.048*scallop+.07*noise(1.7*x,1.81*z,292);
    // Two generations of loading. The shallow older swept trough has
    // partially refilled. Irregular kicked tongues overlie the shoulders;
    // they lengthen, sink or end independently of the opposite edge.
    const side=u<0?-1:1;
    const oldSnow=noise(z*.339,side*4.47,8436);
    const swell=noise(z*.711,side*6.49,7102);
    const churn=noise(z*2.06+.277*swell,u*1.89,399);
    const broad=smooth(-14.7,-9.3,z)*smooth(4.2,-1.6,z);
    const width=1.082+.143*swell+.089*oldSnow+broad*(.151+.071*side);
    const shoulder=Math.abs(u)+.48*creep;
    const lane=smooth(1.044,.537,shoulder/width);
    const inner=shoulder-width;
    const low=smooth(.11,.77,oldSnow+.27*swell+.19*churn);
    const bevel=inner<0?.691+.177*swell:.926+.291*oldSnow;
    const mound=smooth(bevel,.012,Math.abs(inner));
    const outside=width+.459+.247*oldSnow+.18*swell;
    const shelf=(shoulder-outside-.137*churn-.068*rough);
    const thrown=smooth(1.016+.246*swell,.086,Math.abs(shelf));
    const flat=smooth(.57,1.18,shoulder)*smooth(3.66,2.87,shoulder);
    // Broken clods spread from a partly filled rut along a southwest
    // gust. The old slot is still compressed even where visually buried.
    const fork=shoulder-.61*width+.107*oldSnow;
    const ruts=smooth(.279,.028,Math.abs(fork+.071*swell));
    const scar=noise(x*8.817-z*8.169,x*4.014+z*4.772,7177);
    const flakes=noise(x*15.961+z*17.697,z*23.916-x*14.29,1921);
    const fresh=smooth(.109,.721,scar+.312*flakes+.294*churn);
    const pile=smooth(-.687,.294,swell-.19*side+.46*churn);
    const off=.031*noise(z*1.4,u*.7,509);
    const runners=smooth(.144,.037,Math.abs(Math.abs(u+off)-.492));
    const old=smooth(.36,.015,Math.abs(shoulder-.676));
    const traffic=.65*rough+.35*scallop;
    const dent=.067+.033*noise(z*.86,2,636);
    d.pack=Math.max(d.pack,w*(.29*lane+.214*runners+.19*old+.134*ruts));
    d.cavity=Math.max(d.cavity,w*(.19*runners+.147*old+.084*ruts));
    d.wind*=1-.71*w*lane;
    // A thin compacting foot of traffic spills over the displaced wall.
    // It is widest in front of the bay. On the concave side of the bend
    // compact white ribbons survive in between diagonal scars; on the
    // outside they are rounded by slough from the much higher bank.
    const westWind=noise(x*.827-z*.893,z*1.36+x*1.84,7611);
    const returnWind=noise(z*2.91-x*2.82,z*1.181+x*2.317,136);
    const slab=smooth(-.63,.34,westWind+.346*returnWind+.174*traffic);
    const crushed=smooth(-.31,.548,-.63*westWind+.19*swell+.73*churn);
    const embankment=smooth(.261,1.133,shoulder)*smooth(2.86,1.432,shoulder);
    const infill=smooth(.711,.047,Math.abs(u-.144*westWind+.17*returnWind));
    const run=noise(z*.48,1.717,6183);
    const fan=smooth(.647,.074,Math.abs((x-s.lane)+.431*run-.251*westWind));
    const sheets=smooth(-.07,.862,westWind+.494*returnWind+.166*scar);
    const mantle=slab*.013*infill+.021*fan*sheets+.013*embankment*returnWind;
    const scraped=lane*(.011*traffic+.0043*scar)-.007*runners-.008*old-.009*ruts*(1-.41*fresh);
    const pad=mound*(dent*(.528-.303*low)+.017*traffic+.016*churn);
    const blown=thrown*(.009+.029*pile+.013*scar+.022*oldSnow);
    const splashes=(.356+.655*pile)*(.52*mound+.76*thrown)*(.041*fresh+.011*flakes);
    const peel=mound*(.008-.004*slab)*noise(19*x,19*z,55);
    const damage=flat*(blown+splashes)*(.46+.63*crushed);
    // Settle the small repeated impacts into denser under-snow. This
    // grade is separate from the fixed pedestrian bearing; no displacement
    // is fed back into the walker's eyes or the adjoining foundations.
    const bedding=roadGrade(s.lane,z,s);
    const left=x<s.lane;
    const lantern=left?smooth(-5.21,-2.31,z)*smooth(6.97,3.161,z):0;
    const verge=smooth(.22,.98,shoulder)*smooth(1.989,1.121,shoulder);
    const weight=(.211+.189*slab+.074*westWind+lantern*.137)*verge;
    const sill=.056+.029*westWind+.083*lantern;
    const settle=(bedding+verge*sill-y)*weight;
    return w*(scraped+pad+peel+damage+mantle+settle);
  }
  function windBurial(x,z,s,d,y) {
    // The oldest furrows have seen a second fall. From the west the wind
    // drags loose snow off the shoulder into the cuts. Track the settling
    // surface and the old compact floor separately: where they meet, chips
    // still show, elsewhere only the pressure under the drift survives.
    // The narrow runner edges and the toe of the east bank remain exposed.
    const cross=x-s.lane;
    if(z< -14.4||z>4.97||Math.abs(cross)>1.159)return 0;
    const free=smooth(-14.4,-10.66,z)*smooth(4.97,.187,z);
    const wind=noise(x*.812-z*1.36,1.492*z+.683*x,4872);
    const roll=noise(x*1.417+z*.779,2.784*z-1.536*x,4873);
    const breakUp=noise(x*2.947-z*4.761,z*5.367+x*4.681,6337);
    const pebble=noise(9.46*x+6.17*z,13.76*z-6.86*x,17335);
    const lateral=cross-.048*wind-.016*roll;
    const west=smooth(.619,-.349,lateral);
    const extent=.698+.067*wind+.047*roll+.034*breakUp+.23*west;
    const cover=smooth(extent,.304,Math.abs(cross));
    if(cover===0)return 0;
    // There are two interrupted, rounded, partly rolled-over outer tracks.
    // The filled centre is still lower than both shoulders, varying softly
    // with the longitudinal pressure of the buried slab.
    const two=Math.abs(lateral+.014*breakUp);
    const shoulder=smooth(.231,.694,two);
    const lip=smooth(.119,.019,Math.abs(two-.537-.038*roll));
    const score=smooth(.144,.019,Math.abs(two-.413+.019*roll));
    const blown=smooth(-.57,.387,wind+.427*roll+.196*breakUp);
    const scab=smooth(.116,.68,breakUp+pebble*.367);
    const slab=.019+.009*wind+.004*roll+.011*blown;
    const crust=lip*(.006+.012*scab+.0047*pebble);
    const cut=score*(.008+.019*(1.-blown)+.003*pebble);
    const drift=slab+shoulder*(.059+.017*roll+.018*scab)+crust-cut;
    const recess=roadGrade(s.lane,z,s)+drift-y;
    const settle=smooth(-.015,.02,recess);
    const leeward=.475+.187*west+.172*blown+.129*(1-shoulder);
    const scour=smooth(.168,.518,two)*(.246+.201*blown+.17*west);
    // Eroded parts have joined the new bank; keep small protruding clods
    // and the most recent marks. The colour field records the same burial.
    const layer=cover*free;
    const fill=layer*mix(scour,leeward,settle);
    const packed=layer*sat(.411+.293*west+.173*blown+.31*settle);
    d.cavity*=1.-.863*packed;
    d.pack=mix(d.pack,.079+.067*score+.031*roll,packed);
    d.wind=mix(d.wind,.211+.247*blown+.073*lip,packed);
    d.wet*=1.-.918*packed;
    return recess*fill;
  }
  function ironKicks(x,z,s,d) {
    // A surviving iron mark and the dirt kicked across the older tracks
    // are younger than the wind-packed cover. The shoe pivots about the
    // runner edge in each skid. The uphill and downhill kicks do not
    // share a pitch or even start in the same place.
    if(z< -15.26||z>5.86)return 0;
    const cross=x-s.lane;
    if(Math.abs(cross)>.931||Math.abs(cross)<.103)return 0;
    const dir=cross>0?1:-1;
    const start=smooth(-15.26,-10.331,z)*smooth(5.86,1.19,z);
    const wind=noise(z*.627,1.769*dir,921);
    const age=noise(z*1.216,x*1.137,763);
    const scurf=noise(z*7.231+x*4.511,x*9.11-z*2.987,671);
    const grit=noise(z*18.61+x*18.19,z*17.48-x*13.19,5731);
    const surface=smooth(-.439,.761,.65*age+.42*scurf+.319*wind+.14*grit);
    const lateral=Math.abs(cross)-.394-.041*wind-.08*age-.012*scurf;
    const site=smooth(.103,.297,Math.abs(cross))*smooth(.93,.774,Math.abs(cross));
    const iron=smooth(.093,.023,Math.abs(lateral+.012*scurf+.026*wind));
    const blade=smooth(.05,.009,Math.abs(lateral-.033+.007*grit));
    const bed=smooth(.194,.053,Math.abs(lateral+.013*grit));
    const travelled=start*site;
    const denser=travelled*iron*(.64+.36*surface);
    const trough=denser*(.018+.011*blade+.003*grit);
    const mark=travelled*bed*(.005+.009*surface);
    const axis=z*6.919+age*.41+wind*.73+2.617*dir;
    const sector=Math.floor(axis);
    let slash=0,pile=0;
    for(let k=sector-1;k<=sector+1;k++) {
      const chance=L.hash(k,dir,13479);
      const bias=L.hash(k,dir,4276);
      const heel=L.hash(k,dir,1161);
      const width=.087+.133*heel;
      const shear=.379+.47*bias-.13*age;
      const offset=lateral-.123-.051*age-.031*wind;
      const run=(axis-k-.217-.54*chance)*.14453;
      const tilt=run+shear*offset+.018*scurf-.011*grit;
      const shoulder=smooth(width,.034,Math.abs(offset+.193*tilt));
      const scrape=smooth(.052+.02*heel,.013,Math.abs(tilt));
      const release=smooth(.046+.034*bias,.013,Math.abs(tilt-.061-.014*age));
      const retain=smooth(.317,.79,chance+.24*heel+.131*scurf);
      const shelter=shoulder*retain*(.264+.749*surface);
      const shearLine=shelter*scrape;
      const wave=shelter*release*(.47+.529*heel+.217*scurf);
      slash=Math.max(slash,shearLine);
      pile=Math.max(pile,wave);
    }
    const slip=travelled*slash,rap=travelled*pile;
    const lift=rap*(.039+.016*grit)-slip*(.023+.009*scurf);
    d.pack=Math.max(d.pack,.511*denser+.214*slip);
    d.cavity=Math.max(d.cavity,.281*denser+.173*slip);
    d.wet=Math.max(d.wet,.123*denser*blade);
    return lift-mark-trough;
  }
  const windbreak=[];
  function railWind(x,z,s,d,y) {
    // Air spills from the river back through the lower rail and around
    // the two end posts. Trace the upstream ray to a segment of the
    // actual fence. Pressure builds against an intact span, falls to
    // almost nothing in the gap and forms a narrow tongue past each end.
    if(z>7.93||z< -16.6||windbreak.length===0)return 0;
    const u=x-s.lane;
    if(u<.68||u>4.19)return 0;
    const flow=noise(x*.714+z*.39,z*.569-x*.46,819);
    const ripple=noise(x*2.431+z*.88,z*1.837-.53*x,438);
    const skew=.471+.16*flow+.037*ripple;
    let hit=0,dist=10,post=10,pressure=0;
    for(const q of windbreak) {
      const bx=q.x-x,bz=q.z-z;
      const shadow=bz+skew*bx;
      const t=-shadow/(q.dz+skew*q.dx);
      const at=sat(t);
      const depth=bx+at*q.dx;
      const sep=Math.abs(shadow+(q.dz+skew*q.dx)*at);
      const spread=.43+.369*Math.max(0,depth);
      const extent=smooth(spread,.043,sep);
      const adjacent=Math.min(Math.abs(shadow),Math.abs(shadow+q.dz+skew*q.dx));
      const wing=smooth(.42+.256*Math.max(0,depth),.03,adjacent);
      const bottom=Math.hypot(bx+q.dx,bz+q.dz);
      post=Math.min(post,Math.hypot(bx,bz),bottom);
      pressure=Math.max(pressure,wing*extent);
      if(extent>hit) { hit=extent;dist=depth; }
    }
    const patch=smooth(7.93,4.31,z)*smooth(-16.6,-12.311,z)*
      smooth(.68,1.34,u)*smooth(4.19,2.374,u);
    const shield=pressure*smooth(-.36,.24,dist)*smooth(2.614,.539,dist);
    const fume=smooth(.164,.823,.641*flow+.228*ripple+.451*shield);
    const centre=1.969+.241*flow+.119*ripple;
    const toe=smooth(.713,.037,Math.abs(u-centre+.137*shield));
    const talus=smooth(1.83,.23,Math.abs(u-centre+.693-.141*flow));
    const curl=smooth(.72,.117,Math.abs(u-1.294-.209*ripple));
    const loose=Math.max(0,y-roadGrade(s.lane,z,s)-.163);
    const undercut=smooth(.091,.436,post)*(.123+.203*(1.-hit)+.156*(1.-pressure));
    const strip=loose*undercut*(.816+.223*ripple+.194*flow);
    const knob=toe*(.05+.09*fume+.128*shield+.061*flow);
    const spur=talus*(.027+.047*flow+.027*ripple+.076*pressure);
    const tongue=curl*(.037+.041*shield+.021*ripple+.031*fume);
    d.wind=Math.max(d.wind,.553*patch*toe*(1.-shield));
    return patch*(knob+spur+tongue-strip);
  }
  function alderWakes(x,z,s,d,y) {
    if(z> -12.3&&z<29.3&&x>-10&&x<6) {
      // A transverse swale on the inside of the pickets carries a
      // bank away from the two trees. The cut to the porch is open.
      const u=x+.234,v=z-12.79;
      const ear=noise(x*.473,z*.513,2756);
      const chop=noise(x*1.317,z*1.663,1721);
      const centre=u+.547*v+.39*ear+.443;
      const drift=smooth(2.943,.147,Math.abs(centre));
      const head=smooth(6.771,1.03,Math.abs(v-1.43));
      const cheek=smooth(1.107,.113,Math.abs(centre+.978+.187*chop));
      const bare=smooth(.613,1.267,Math.abs(x-s.lane));
      const bend=z-18.257-.14*x-.44*ear-.22*chop;
      const cross=smooth(1.871,.097,Math.abs(bend))*smooth(-9.6,-2.317,x)*smooth(5.64,2.17,x);
      const weight=smooth(6.89,10.3,z)*smooth(24.48,18.48,z)*bare;
      const creep=drift*(.282+.057*ear+.041*chop)+cheek*(.063+.037*ear);
      const face=smooth(2.97,.471,Math.abs(centre-1.39))*smooth(3.53,.823,Math.abs(v));
      d.wind=Math.max(d.wind,.617*head*drift*weight);
      return weight*(head*creep+cross*(.17+.083*ear+.043*chop)-.05*face);
    }
    if(z> -23.319&&z< -18.133&&x> -3.92&&x<.912) {
      // Only the early windward edge slumps. The mature stool and its
      // crown are above the break. A lower wave of debris reconciles
      // their root plate with the small raised apron along the trail.
      const kink=noise(.57*x-.296*z,z*.946+.373*x,477);
      const eddy=noise(x*1.153,z*2.181,1218);
      const reach=smooth(-23.319,-22.126,z)*smooth(-18.133,-20.66,z)*
        smooth(-3.92,-2.49,x)*smooth(.912,-.33,x);
      const reserve=1.767+.053*kink+.041*eddy+.134*smooth(-21.317,-22.854,z);
      const crest=z+20.473-.26*x+.24*kink+.131*eddy;
      const lower=smooth(1.744,.117,Math.abs(crest));
      const talus=lower*(.087+.062*kink+.017*eddy);
      const excess=smooth(.021,.313,y-reserve)*Math.max(0,y-reserve);
      return reach*(talus-.731*excess);
    }
    if(z>36.1&&z<106.91&&x<s.l) {
      const b=s.l-x;
      if(b>6.96||b<.13)return 0;
      const crest=noise(.411*x+.294*z,.297*z-.283*x,831);
      const trough=noise(.273*x-.922*z,z*.196,832);
      const swing=.679*crest+.272*trough;
      const lee=smooth(.13,.693,b)*smooth(6.956,3.841,b);
      const shore=smooth(36.1,47.3,z)*smooth(106.91,93.44,z);
      const cove=smooth(53.33,49.23,z);
      const slip=smooth(.31,.814,trough-.49*crest);
      const gouge=.183*slip*smooth(1.783,.039,Math.abs(b-.937+.43*crest));
      const incline=b-2.17+swing-.613*cove;
      const lobe=smooth(2.39,.237,Math.abs(incline));
      const after=smooth(1.089,.117,Math.abs(incline-.817-.313*trough));
      const well=smooth(1.863,.37,Math.hypot(x+5.293,z-71.44));
      const load=lobe*(.173+.141*crest+.073*trough)+after*(.084+.036*trough);
      return shore*lee*(load-gouge-.211*well);
    }
    if(z>119&&z<154&&x<s.l-3.27&&x> -31) {
      // Deposited by a second storm. The crescent coming from the
      // wooded side overrides the earlier smooth flank of the point.
      const line=noise(x*.117,z*.163,3805);
      const dust=noise(x*.41,z*.317,8471);
      const bend=x+16.23+.46*(z-133)+.037*sq(z-133)+.781*line;
      const tongue=smooth(8.741,.473,Math.abs(bend));
      const fall=smooth(3.577,.193,Math.abs(bend-4.38+.379*dust));
      const cross=smooth(-31,-23,x)*smooth(3.27,6.78,s.l-x);
      const length=smooth(119,130,z)*smooth(154,141,z);
      const tail=fall*(.193+.17*line+.071*dust);
      const load=tongue*(.753+.213*line+.081*dust);
      return cross*length*(load+tail);
    }
    return 0;
  }
  function well(x,z,d) {
    let shift=0;
    const roots=L.roots.at(x,z);
    for (let i=0;i<roots.length;i++) {
      const root=roots[i], dx=x-root.x,dz=z-root.z;
      const radius=root.r;
      const len2=(dx*dx+dz*dz)/(radius*radius);
      if (len2>3.8) continue;
      const wind=(dx*.82-dz*.57)/radius;
      const cross=(dx*.57+dz*.82)/radius;
      const flank=noise(wind*1.54,cross*1.73,root.seed);
      const notch=noise(wind*5.61,cross*6.47,root.seed+31);
      const ledge=.063*notch+.119*flank;
      const t=(wind-.094)/1.147,u=cross+.088*flank*wind;
      const distance=Math.max(0,Math.sqrt(t*t+u*u)+ledge);
      const inner=smooth(.982,.39,distance);
      const rim=smooth(.537,.061,Math.abs(distance-1.117));
      const reach=smooth(3.8,2.16,len2);
      const cornice=smooth(-.7,1.271,wind+.29*flank)*smooth(.916,.311,Math.abs(cross));
      const lower=smooth(1.291,1.812,root.r*4);
      const wall=smooth(.52,.013,Math.abs(distance-.687));
      const build=.072*(1+.81*notch)+(.14+.27*lower)*cornice;
      shift+=root.depth*reach*(rim*build-inner*(.91+.17*flank)+wall*.067*notch);
      d.cavity=Math.max(d.cavity,reach*sat(.79*inner+.26*wall));
      d.wind=Math.max(d.wind,rim*(.39+.41*cornice)*reach);
      d.wet=Math.max(d.wet,reach*inner*(.14+.156*lower));
      d.pack=Math.max(d.pack,reach*wall*(.07+.13*cornice));
    }
    return shift;
  }
  function surface(x,z,d,s=section(z)) {
    d.cavity=0; d.pack=0; d.wet=0; d.wind=0;
    let y=runningGrade(x,z,s);
    const bank=distance(x,z,s);
    if (bank<-.3) return y;
    if (bank<.28) d.wet=smooth(.31,-.16,bank);
    if (Math.abs(x)<90 && z>-140 && z<188) {
      y+=windCrust(x,z,d);
      y+=compactLane(x,z,s,d,y);
      y+=oldRunners(x,z,s,d);
      y+=treads(x,z,s,d);
      if (L.stepRelief) y+=L.stepRelief(x,z,d);
      y+=windBurial(x,z,s,d,y);
      y+=ironKicks(x,z,s,d);
      y+=railWind(x,z,s,d,y);
      y+=wallAndWind(x,z,d);
      y+=alderWakes(x,z,s,d,y);
      y+=well(x,z,d);
      if (!(__STAGE__&&L.noTrench)) y+=L.trenchRelief(x,z,d);
    }
    return y;
  }
  function height(x,z) {
    return surface(x,z,{});
  }
  function house(x,z,w,depth,yaw=0) {
    const c=Math.cos(yaw),s=Math.sin(yaw), hw=w*.5,hd=depth*.5;
    const seed=Math.floor((x+z*37)*91);
    const elevation=easternRise(x,z);
    return L.buildings.add({x,z,c,s,hw,hd,seed,elevation},x,z,
      Math.abs(c)*hw+Math.abs(s)*hd+4,Math.abs(c)*hd+Math.abs(s)*hw+4);
  }
  function clearOfHouse(x,z,buffer=0) {
    const houses=L.buildings.at(x,z);
    for (let i=0;i<houses.length;i++) {
      const h=houses[i], X=x-h.x,Z=z-h.z;
      if (Math.abs(X*h.c-Z*h.s)<h.hw+buffer && Math.abs(X*h.s+Z*h.c)<h.hd+buffer)
        return false;
    }
    return true;
  }
  function root(x,z,r,depth) {
    const seed=Math.floor(L.hash(x*413.,z*389.,87)*47311);
    return L.roots.add({x,z,r,depth,seed},x,z,2*r);
  }
  function init() {
    L.buildings=new Stamps(5);
    L.roots=new Stamps(1.5);
    windbreak.length=0;
    if (typeof Built!=='undefined' && Built.houses) {
      for(const [name,,points] of Built.fences||[]) {
        if(name!=='grove'&&name!=='lane')continue;
        for(let i=1;i<points.length;i++) {
          const [x,z]=points[i-1];
          windbreak.push({x,z,dx:points[i][0]-x,dz:points[i][1]-z});
        }
      }
      for (const h of Built.houses) {
        const parcel=house(h.x,h.z,h.w,h.d,h.yaw);
        if(h.id==='lantern') cream=parcel;
      }
    }
    if (L.setBoulders) L.setBoulders();
    if (L.setTrench) L.setTrench();
    if (L.setTrail) L.setTrail();
    if (L.setGrove) L.setGrove();
  }
  Object.assign(L,{grade,height,section,path,distance,surface,river,bank,orchardPoint,house,root,clearOfHouse,init});
})(Land);
