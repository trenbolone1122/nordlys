// THE CIRQUE / a continuous folded, radiating mountain surface, not a sky card.
//  1 Three-dimensional spurs, two ranks of peaks and the U-shaped saddle
//  2 Fractured skyline/overhangs       3 Subparallel glacial runnels
//  4 Leeward summit cornices           5 Sweeping avalanche fans
//  6 Granular talus and detached ribs  7 Low moraine / far saddle
//  8 Buried, broad roots beneath the crests   9 Oblique spurs and ice sluices
// 10 Sediment lobes, levees and spring cuts  11 Variable till contact
// 12 Cross-cutting forefield        13 Alternating bare and corniced skyline
// 14 Oblique foliation broken at two scales behind the ridge line
// 15 Southern gneiss buttress         16 Cross-ridge above the fishing cabins
// 17 Ice-split shoulders, nested chimneys and displaced toes on both flanks
// 18 Compound glacial saddles    19 Subordinate hanging combes
// 20 Inclined snouts of resistant rock left projecting between ice streams
// 21 Branching ice runnels crossing the strike, with broken levees and fans
// Mineral and slope-dependent snow deposition are in 19_lithology.
((L) => {
  const {curve,sq,noise,fbm,sat,smooth,mix,Geometry} = L;
  // Bearings about the opening position. As the traveller rounds the spur
  // the eastern crags and a second amphitheatre open up, with real parallax.
  const crest=[
    // bearing, elevation, range, differential erosion of this stratum
    [-155,13.7,2270,.67],[-121,21.4,1780,.64],[-86,15.6,1960,.71],
    [-66,18.7,2180,.53],[-58,22.1,1783,.76],[-51.8,20.6,1566,.87],
    [-48,17.7,1863,.78],[-46.2,20.25,1810,.64],[-42.6,18.6,1670,.51],
    [-40.4,15.6,1730,.86],[-38.7,14.24,1925,.75],[-35.9,13.73,2023,.82],
    [-34,12.97,2290,.51],[-31.7,8.84,2473,.52],[-28,4.23,2490,.61],
    [-25,4.45,2254,.7],[-22.2,4.8,2210,.74],[-19.51,3.72,2250,.63],
    [-16,3.1,2424,.54],[-13.16,2.06,2276,.67],[-10.6,1.01,2041,.45],
    [-8.15,3.84,1853,.74],[-5.1,2.79,1684,.55],[-3.7,2.04,1512,.64],
    [-2.37,3.31,1411,.87],[-.87,5.13,1231,.86],[.39,6.09,1182,.82],
    [1.1,5.54,1209,.93],[3.31,2.86,1276,.81],[4.49,3.29,1412,.63],
    [5.7,4.59,1431,.87],[7.62,5.63,1312,.72],[9.57,5.12,1417,.54],
    [11.9,3.1,1476,.51],[13.4,2.78,1687,.57],[14.89,3.09,1617,.78],
    [16.37,1.16,1499,.86],[18.75,2.18,1587,.65],[19.57,1.73,1851,.94],
    [21.11,2.08,2123,.66],[22.63,2.12,2280,.74],[23.43,2.52,2384,.95],
    [24.24,2.96,2392,.74],[25.29,3.06,2320,.72],[26.83,4.08,2221,.87],
    [28.34,5.56,2245,.59],[29.61,6.35,2180,.67],[31.38,7.94,2064,.48],
    [33.12,10.28,1827,.71],[34.61,11.86,1715,.73],[36.67,14.56,1603,.87],
    [38.06,16.86,1654,.74],[39.37,18.62,1744,.89],[40.49,19.57,1760,.97],
    [42.52,19.12,1835,.72],[43.18,18.83,1851,.84],[45.77,17.95,1773,.78],
    [47.4,17.64,1902,.69],[51.87,16.21,1975,.67],[55.2,16.37,1736,.59],
    [58.7,19.46,1617,.77],[62.32,19.13,1762,.84],[67.52,22.4,1804,.69],
    [75.75,20.04,1733,.87],[81,21.76,1797,.71],[89,16.1,2270,.69],
    [104,12.84,2214,.68],[118,21.3,1873,.86],[144,15.83,1943,.68],
    [167,18.46,2101,.69],[205,13.7,2270,.67]
  ];
  const outlet=[
    [9,-1.2,864,.51],[11.8,.38,831,.46],[13.53,1.92,851,.55],
    [15.1,3.04,847,.78],[17.93,6.96,821,.83],[19.72,10.64,784,.95],
    [20.77,12.53,753,.91],[21.63,14.03,747,.96],[22.46,13.66,739,.76],
    [23.42,12.42,722,.64],[24.42,11.87,699,.78],[25.41,12.09,663,.98],
    [26.76,10.81,645,.89],[27.53,10.35,623,.96],[28.72,9.93,631,.79],
    [30.26,10.74,624,.7],[31.52,10.12,614,.63],[32.47,10.92,608,.84],
    [33.42,10.72,614,.79],[35.17,9.91,662,.77],[37.39,8.62,704,.72],
    [41.15,5.68,654,.62],[45.33,3.72,631,.55],[49,.15,627,.52],[51,-1.71,586,.39]
  ];
  function buriedRoot(teeth,deg,lobe) {
    // Glacial quarrying has cut the skyline into teeth that bear little
    // relation to the buried country beneath them. Erode the *cross section*
    // before lofting. Smoothing the final normals leaves radial grooves.
    let mass=0,height=0,range=0,path=0;
    for(let n=-12;n<=12;n++) {
      const u=n/12;
      const w=sq(1-u*u);
      const a=deg+u*(lobe?4.78:6.71);
      const d=curve(teeth,a,2,.81);
      const el=curve(teeth,a,1,.71);
      mass+=w;
      height+=w*(11.82+d*Math.tan(el*N.rad));
      range+=w*d;
      path+=w*el;
    }
    const elevation=path/mass;
    const strength=smooth(1.2,14.8,elevation);
    const line=noise(deg*.089,.37,26171);
    const run=lobe?.354+.077*line:.358+.069*line;
    return {peak:height/mass,d:range/mass,strength,run};
  }
  function fractureProfile(deg,lobe,mass,elevation,range,drop) {
    // In section, two crossing sets of joints. Each cliff is an actual
    // loft through the strata, not deep vertical grooves copied down from
    // the notches on the skyline. The small fissures end within a metre
    // or two of the crest; the broad delaminated plates survive longer.
    const bend=noise(.357*deg,2.173+.731*drop,4931);
    const tilt=.743+.541*bend;
    const phi=deg-drop*tilt;
    const strike=deg+drop*(.38-.614*bend);
    const lamina=fbm(phi*.69,36.16+1.02*drop,5,4587,.532);
    const sill=noise(.36*phi,6.872+drop*.63,585);
    const stratum=mix(lamina,.291*lamina+.307*sill,smooth(.007,.286,drop));
    const exposed=noise(strike*3.42,.184+drop*2.717,751)*smooth(.779,.03,drop);
    const etched=noise(phi*12.11,9.81+drop*7.1,1902)*smooth(.161,.01,drop);
    const lip=noise(4.21*strike,16+1.37*drop,168);
    const notch=Math.pow(sat(-lip),2.1)*smooth(.497,.051,drop);
    const shards=(.65*stratum+.33*exposed+.14*etched-.25*notch)*(.38+.62*mass);
    const d=range+(lobe?9:32)*stratum;
    const peak=Math.max(lobe?-9:12,11.82+d*Math.tan((elevation+shards*.74)*N.rad));
    return {peak,d};
  }
  function summit(deg,lobe=false) {
    // A mixture of higher outcropping blocks and notches, sharpened at the
    // contact between softer and more competent beds.
    const teeth=lobe?outlet:crest;
    const elevation=curve(teeth,deg,1,.47), range=curve(teeth,deg,2,.91);
    const rock=curve(teeth,deg,3,.51);
    const mass=smooth(1.2,14.8,elevation);
    const {peak,d}=fractureProfile(deg,lobe,mass,elevation,range,0);
    const spine=Math.max(lobe?-9:12,11.82+range*Math.tan(elevation*N.rad));
    const outletDrop=smooth(11.9,8.8,deg)+smooth(48.52,51,deg);
    const toe=(lobe?.443:.383)+.038*noise(deg*.083,5.31,1199);
    const bed=buriedRoot(teeth,deg,lobe);
    return {peak,d,rock,mass,elevation,toe,lobe,outletDrop,bed,spine,range};
  }
  // A bench of coalescing debris fans buries the ends of the individual
  // ridges. It was deposited AFTER the cliff was eroded, so the bases of
  // the ribs must not reach through its surface. Lay out the lower plane in
  // metres, with runnels oblique to both the wall above and the valley axis.
  function forefield(x,z,r,az,shear) {
    const g=x*.893-z*.451;
    const h=x*.451+z*.893;
    const bar=noise(.0161*g,.0137*h,4811);
    const channel=noise(.0714*g,.0572*h,846);
    const basin=noise(.0063*x,.0089*z,179);
    const split=noise(.014*g,.036*h+.237*bar,3516);
    const tongue=fbm(.031*g,.067*h+split*.324,3,3977,.46);
    const thin=noise(.143*g,.178*h,315);
    const neck=smooth(9.69,18.91,az);
    const face=smooth(48.19,26.47,az);
    const crag=smooth(31.1,18.96,az);
    const slope=(.051+.073*face+.019*crag)*neck;
    const edge=237.89+28.43*basin+18.371*bar-23.941*shear;
    const station=r-edge;
    const rise=station*slope;
    const wet=smooth(.043,.491,bar+.21*channel);
    const hill=5.38*basin+3.87*bar+1.95*split+1.84*tongue;
    // Freeze on either side of the active sluice. Fines are deposited in
    // pairs of curving ridges, not in a line straight down from the summit.
    const path=h*.0412+.18*bar+.291*basin+.117*tongue+.24*channel;
    const flow=noise(g*.018,path,2532)+.237*split;
    const bed=smooth(.47,.043,Math.abs(flow))*(.53+.47*wet);
    const side=smooth(.346,.018,Math.abs(Math.abs(flow)-.416));
    const bank=side*(.784+.51*tongue)-1.44*bed;
    const wrinkles=.553*channel+.191*thin+.649*tongue;
    const wash=smooth(-36.4,85.,station);
    // Glacial quarrying left hard screens of gneiss on the upper edge
    // of the apron. Their feet are progressively buried toward the stream.
    const strip=g-.437*h+6.93*basin;
    const trough=fbm(.046*strip,.0141*h,4,9173,.53);
    const joint=noise(.117*strip,.063*h+.47*trough,3137);
    const seam=smooth(.17,.931,trough-.147*joint+.28*channel);
    const teeth=.713*seam+.321*joint+.224*trough-.26*bed;
    const under=3.213*shear+hill+wash*(bank+wrinkles+6.41*teeth);
    const depth=12.31*smooth(23,-43,station);
    return {height:rise+under-depth,cut:sat(.219+.343*bed+.281*wet+.167*tongue),
      cone:sat(.52+.17*bar+.23*wet+.241*side-.212*bed)};
  }
  function fold(deg,u,top) {
    // Up valley, the glacier has dragged the foot of a stratum south of its
    // root. Offsetting the radial distance below creates overhangs and real
    // self-occlusion; a single-valued vertical heightfield would miss them.
    const t=Math.min(1,u);
    const western=smooth(16,1,deg);
    // Ice crossed the strike diagonally, leaving a broad, oblique runout
    // below each spur. The crest, its high roots and its foot are not radial.
    const root=top.bed;
    const chisel=smooth(.637,.993,t);
    const core=mix(root.strength,top.mass,chisel);
    const dip=mix(-6.71,3.85,western)*(.29+.71*core);
    const lineation=noise(.096*deg,2.43*t,8569);
    const bend=noise(.281*deg+.346*lineation,3.47*t,4214);
    const lateral=(.781*lineation+.237*bend)*smooth(.941,.24,t);
    const shear=noise(deg*.073,t*2.17,1034);
    const grounding=.089*lineation+.041*bend+.034*shear;
    const apronJoin=top.lobe?1-smooth(.19+grounding,.482+grounding,t):0;
    const lowerStrike=deg-(6.84*core+1.127*lineation)*(1-t);
    const camber=.63*noise(.217*deg,4.12*t,1937)+.38*shear;
    const rib=camber*4.17*t*(1-t);
    const az=mix(deg+dip*Math.pow(1-t,1.34)+lateral+rib,lowerStrike,apronJoin);
    const dir=az*N.rad;
    const rise=.307*t+.693*Math.pow(t,1.711);
    const base=mix(root.run,top.toe,smooth(.227,.84,t));
    const advance=base+(1-base)*t*(1.54-.54*t);
    // Broad masses are a continuous section; only the last few metres
    // inherit the shattering of the summit itself. Each shoulder breaks
    // away at a slightly different depth under the remaining cornice.
    const rockFall=smooth(.917+.043*shear,.999,t);
    const depthAngle=(1-rise)*Math.max(2.43,top.elevation);
    const ridge=rockFall>0&&t<1 ?
      fractureProfile(deg,top.lobe,top.mass,top.elevation,top.range,depthAngle) : top;
    const peak=mix(root.peak,mix(top.spine,ridge.peak,rockFall),chisel);
    const distance=mix(root.d,mix(top.range,ridge.d,rockFall),smooth(.612,.998,t));
    const vertical=rise*peak;
    const horizontal=distance*advance;
    const line=Math.atan2(vertical,horizontal)/N.rad;
    // Work in an unfolded geological section. Separate frequency bands for
    // buried plutons, joint-block columns and crumbled plates, with lateral
    // drift and cross-strike seams. No noise is extruded straight down.
    const origin=top.lobe?146.7:0;
    const strike=az+origin;
    const grade=.4+.36*noise(strike*.086,line*.095,4701);
    const broad=noise(strike*.213-line*.048,line*.294,617);
    const trend=strike-grade*line+1.04*broad;
    const depth=line+.53*noise(strike*.346,line*.132,773)+.281*strike;
    const block=fbm(trend*.468,depth*.359,4,37,.436);
    const fault=noise(trend*1.28+.43*block,depth*.76+.29*broad,2477);
    const plates=noise(trend*.817+depth*.518,depth*1.89+.667*block,4636);
    const scar=noise(trend*2.94-.128*depth,depth*1.68+.29*plates,4551);
    const crush=fbm(trend*3.74,depth*5.922,3,3193,.51);
    const gully=smooth(.53,.9,Math.abs(fault*.66+block*.54+.18*scar));
    const arete=Math.pow(1-Math.abs(block),1.82);
    const slabs=smooth(-.67,.71,plates-.16*fault);
    const splinter=noise(4.23*strike-3.14*line,3.87*line+1.8*strike,498);
    const taper=4*t*(1-t), uplift=smooth(.13,.75,t);
    const lee=smooth(-.596,.614,block-.36*plates+.33*fault-.5*shear);
    const crown=smooth(.991-.047*lee,.9998,t)*(.091+.816*lee+.09*scar);
    // Streams of debris drain obliquely across the strike. Their heads
    // are confined to narrow ice channels; fans widen towards the scree.
    // The cut is flanked by two broken, slightly raised debris levees.
    const fracture=strike*.238-line*.19+.223*broad+.094*bend;
    const slopeNoise=noise(fracture*.77,1.27+line*.072,413);
    const catchment=noise(fracture+.247*slopeNoise,.114*line,6371);
    const main=catchment+.093*scar+.038*crush;
    const conduit=smooth(.238,.013,Math.abs(main))*(.47+.53*uplift);
    const bifurcation=noise(fracture*3.112+.61*slopeNoise,.34*line,4236);
    const secondary=smooth(.33,.039,Math.abs(bifurcation+.214*main));
    const erosion=sat(.348-.233*block-.174*fault+.146*scar+.217*gully-.119*plates+
      .316*conduit+.161*secondary);
    const runout=smooth(.693,.21,t)*smooth(.012,.166,t);
    const cone=1.-Math.abs(main)/(1.081-.804*uplift);
    const apron=smooth(.19,.794,cone+.134*fault+.119*bifurcation);
    const chute=smooth(.21,.714,erosion+.17*noise(trend*1.17,line*.62,1316));
    const fan=sat(apron*(.72+.38*chute)+.391*chute)*runout;
    const levees=smooth(.196,.023,Math.abs(Math.abs(main)-.333+.11*uplift));
    const dome=.24*broad+.38*block+.492*arete-.239*gully;
    const fractures=.27*fault+.14*scar+.083*plates+.066*crush+.054*splinter;
    const platform=(slabs-.43)*.087+.022*noise(trend*7.23,depth*12.7,1451);
    const scarred=dome+fractures*top.rock+platform;
    const carve=.426*conduit+.174*secondary-.289*levees;
    const gouge=scarred*(.591+.294*uplift)-.396*carve-.243*fan;
    const scale=Math.min(.223*peak,.058*distance)*(.71+.29*top.rock);
    const radial=scale*taper*(.33+.67*uplift);
    const retreat=scale*.013*uplift*(2.45*plates+crush+1.43*crown);
    let r=horizontal-radial*gouge-retreat;
    if(apronJoin>0) {
      const start=174.3+21.8*shear;
      const skirt=mix(start,root.d,t*(1.453-.453*t));
      r=mix(r,skirt,apronJoin);
    }
    const fanHeight=.141*fan+.084*runout*levees;
    let y=vertical+scale*(.251*taper*dome+fanHeight+.064*taper*fractures-.081*taper*carve);
    y+=scale*.0111*(crown+uplift*crush+runout*splinter);
    // The reverse face, exposed at the head of the cirque, falls away sharply.
    if (u>1) {
      const back=(u-1)*8;
      r+=back*scale*(1.17+.18*fault+.128*block);
      y-=back*scale*(.62+.15*top.mass+.078*arete);
    }
    const wash=smooth(.241,.0,t);
    // Colluvium underlies the first metres of snow on the valley floor.
    // Each valley tongue meets it at a different height and setback.
    const scour=2.64*lineation+2.11*bend+1.93*catchment;
    const till=2.89*broad+1.736*block+.713*plates;
    y+=wash*(-10.91+scour+till)+runout*(.879*scour+1.023*till);
    const X=Math.sin(dir)*r, Z=163-Math.cos(dir)*r;
    let cut=erosion,coneMass=fan;
    if(apronJoin>0) {
      const apron=forefield(X,Z,r,az,shear);
      y=mix(y,apron.height,apronJoin);
      cut=mix(cut,apron.cut,apronJoin);
      coneMass=mix(fan,apron.cone,apronJoin);
    }
    if(top.lobe)y-=top.outletDrop*26.4;
    return {x:X,y,z:Z,alt:t,cut,cone:coneMass,rim:crown};
  }
  // Two exposed arms of the same granite mass. The first runs down the
  // valley for over half a kilometre before bending sharply west into the
  // scree. The second, shorter one plunges across the olivine contact in
  // the east. Their roots overlap the quarry floor and the high rampart.
  // Sections: distance along the trough, bearing, altitude, dip on the
  // western and eastern flanks and scale of the largest fractured block.
  const arms=[
    [
      [175,10.4,-18,.51,.69,1.1],[217,13.7,5,.74,.62,4.5],
      [267,18.93,26.2,1.28,.67,7.1],[289,20.23,41.7,1.09,.93,9.14],
      [319,22.51,59.2,1.13,.79,11.6],[341,23.57,71.9,1.57,.88,9.7],
      [367,24.3,83.1,1.71,1.02,8.4],[393,24.22,92.6,1.65,.78,12.91],
      [416,24.03,99.1,1.84,.93,9.63],[439,23.93,103.2,1.63,.81,7.21],
      [466,23.84,110.5,1.26,.65,11.61],[503,23.51,119.3,1.47,.85,12.4],
      [543,23.19,131.4,1.31,.71,13.71],[579,22.69,141.5,1.17,1.21,13.46],
      [615,22.46,151.6,1.27,1.23,11.36],[653,22.31,160.2,1.23,1.26,7.63],
      [693,21.86,174.3,1.63,1.41,5.34],[726,21.91,184.6,1.55,1.23,4.74],
      [752,21.63,183.4,1.57,1.24,5.7],[779,21.1,157,1.43,1.12,6.2],
      [832,21.6,-21,1.23,1.04,4.1]
    ],
    [
      [202,23.7,-13,.48,.59,3.41],[248,26.72,9.3,.65,.72,5.41],
      [296,30.18,23.7,.76,.91,7.48],[327,31.4,37.6,1.19,.86,9.1],
      [368,33.11,61.4,1.53,.83,10.2],[402,34.39,73.7,1.68,.71,8.81],
      [451,35.18,87.9,1.35,.83,11.68],[485,36.21,98.1,1.03,1.14,9.84],
      [530,37.38,110.5,1.28,1.76,13.86],[579,38.62,122.3,1.72,1.98,13.1],
      [609,39.94,128.6,1.52,1.7,9.07],[688,41.93,98.4,1.17,1.16,8.1],
      [773,43.34,-37,.81,.8,6.32]
    ]
  ];
  // Downvalley trough section through a sequence of suspended ice masses.
  // Their coalescing heads have carved a saddle into the leading spur. As
  // the ice advanced, quarrying ran out obliquely along weaker schist beds.
  // The shape left on a flank does not repeat the section at the skyline.
  function trough(keys,s,id) {
    const inner=keys===arms[0];
    const shift=noise(.014*s,.497,id+791);
    const north=noise(.029*s,4.31,id+187);
    const r=s+5.171*shift+1.193*north;
    const start=inner?238:214;
    const end=inner?778:681;
    const mass=smooth(start,start+146,r)*smooth(end+23,end-56,r);
    const shoulder=Math.exp(-sq((r-(inner?561:417))/(inner?152:109)));
    const hollow=Math.exp(-sq((r-(inner?644:519))/(inner?64:81)));
    const retreat=Math.exp(-sq((r-(inner?356:347))/(inner?91:53)));
    const scour=inner?11.33+14.41*shoulder+4.83*retreat+5.18*hollow:
                       5.62+7.244*shoulder+6.21*retreat+1.39*hollow;
    return {depth:mass*scour,shift,north};
  }
  function driftDip(keys,s,i,band) {
    let value=0,weight=0;
    for(let j=-5;j<=5;j++) {
      const a=j/5,w=sq(1-a*a);
      const k=curve(keys,s+band*a,i,.551);
      value+=w*k;
      weight+=w;
    }
    return value/weight;
  }
  function crossSection(keys,s,id) {
    const broad=noise(s*.031,6.44,id+553);
    const joint=fbm(s*.157,1.181,4,id+83,.518);
    const quake=noise(s*.442,2.173,id+627);
    const bed=curve(keys,s,5,.54);
    const angle=curve(keys,s,1,.53)*N.rad;
    const coast=.87*broad+.32*joint+.12*quake;
    const {depth,shift,north}=trough(keys,s,id);
    const H=curve(keys,s,2,.51)+bed*(.23*broad+.18*joint+.066*quake)-depth;
    const width=Math.max(13,H)+32;
    const band=56.83+13.62*shift+4.517*north;
    return {s,H,bed,coast,width,sine:Math.sin(angle),cosine:Math.cos(angle),
      dipW:driftDip(keys,s,3,band),dipE:driftDip(keys,s,4,band+11.1)};
  }
  function avalanche(s,a,H,altitude,flank,id) {
    // A curtain starts at a break in a dipping bed. From there the flow
    // bends down-valley across successive outcrops. Build the tributaries
    // in the catchment above each trunk, not as separate parallel stripes.
    const drop=Math.max(0,H-altitude);
    const t=sat(drop/Math.max(19,H));
    const lobes=smooth(.37,.981,t);
    const meander=noise(s*.0137,drop*.0091+flank,id+13966);
    const run=s+a*(.671+.123*flank)+.487*drop+meander*5.93;
    const bed=noise(run*.035,.83+flank*2.81,id+311);
    const bend=noise(run*.093,.027*drop+.362*bed,id+615);
    const fracture=run*.0287+bed*.184+bend*.071;
    const basin=Math.floor(fracture+.5);
    const shift=noise(basin*.927,flank,id+1276);
    const hit=(fracture-basin)*34.8;
    const axis=hit+3.11*shift+1.21*bend;
    const across=axis+.57*noise(.17*hit,.138*drop,id+31);
    const width=(1.143+1.63*t+6.85*lobes)*(1.+.361*shift);
    const trunk=smooth(width+.79,.249,Math.abs(across));
    const shoulder=smooth(width*2.17+1.2,width*.731,Math.abs(axis));
    const raised=Math.abs(Math.abs(across)-width*1.16);
    const wall=smooth(1.946+.816*t,.234,raised);
    const junction=smooth(.748,.087,t);
    const runnel=axis-(flank*1.571+8.144+2.791*shift)*junction;
    const branch=smooth(3.08+.846*shift,.193,Math.abs(runnel))*junction;
    const talus=noise(.178*axis,.29*drop+.241*bend,id+5671);
    const finger=noise(.369*hit,.022*drop+.31*bed,id+483);
    const channel=Math.max(trunk,branch);
    const thread=smooth(.266,.049,Math.abs(finger));
    const split=sat(.671*channel+.227*thread+.184*shoulder+.117*talus);
    const catchment=lobes*shoulder*(.617+.328*channel+.236*finger);
    const overhang=smooth(3.,19.,H)*smooth(.0,.111,t);
    const grip=overhang*(.614+.386*smooth(.971,.147,t));
    const scour=grip*(.831*channel+.207*shoulder-.146*wall);
    return {scour,catchment:catchment*overhang,split:split*overhang,wall,thread,
      hold:grip*(.41*shoulder+.39*channel+.21*thread)};
  }
  function crossFlank(q,u,id) {
    const {s,H,dipW,dipE,bed,coast,width,sine,cosine}=q;
    const west=u<0, steep=west?dipW:dipE;
    const span=width*(.5+.5*Math.abs(u))/steep;
    const m=u*span;
    const a=Math.abs(m);
    const radius=2.61+.939*coast;
    const ridge=Math.sqrt(radius*radius+a*a)-radius;
    const buried=smooth(.73,1.,Math.abs(u));
    const following=noise(.0134*s,.0177*m,4314+id);
    const bend=coast*4.832+following*3.926;
    const meander=s-.863*m+.358*H+bend;
    const trough=s+.657*m-.219*H-.671*bend;
    const barrier=noise(.0191*meander,.0079*trough,731+id);
    const ledge=fbm(.0847*meander,.0417*trough,3,675+id);
    const tongue=noise(.0433*meander+.183*ledge,.0119*trough,833+id);
    const nick=noise(.246*meander,.137*trough,216+id);
    const axis=tongue+.357*barrier+.143*ledge+.057*nick;
    const central=smooth(.637,.037,Math.abs(axis));
    const shelf=smooth(.818,.097,Math.abs(barrier+.067*coast-.111*ledge));
    const twin=smooth(.333,.038,Math.abs(Math.abs(axis)-.463+.119*ledge));
    const nail=smooth(.256,.661,Math.abs(tongue+.19*ledge));
    const cobble=noise(.378*meander+.233*nick,.261*trough,877+id);
    const wedge=(.652*central+.327*shelf+.143*ledge+.171*nick-.231*twin);
    const flow=bed*sat(.24+H*.012)*(1.-buried);
    const bowl=flow*(wedge*(.869-.513*nail)+.239*ledge+.081*cobble);
    const base=H-steep*ridge;
    const sluice=avalanche(s,a,H,base,west?-1:1,id);
    const erosion=bed*(.094+.306*sq(Math.abs(u)))*sluice.scour;
    const height=base-.427*bowl-erosion;
    const strain=smooth(.341,9.23,a)*(1-buried);
    // Each hanging block slips across the next. Move both the grain
    // direction and the incision according to the dip of the stratum.
    const slope=.461+.31*noise(s*.019,.011*m,id+104);
    const length=s+height*(west?-.832:.629)+m*.321;
    const wide=fbm(.0241*length,.0184*m,3,id+651,.5);
    const fork=noise(.093*length,.041*height+.21*wide,id+167);
    const slip=wide*4.187+fork*1.42+coast*1.87;
    const f=s-(west?.514:-.646)*height+.171*m+slip;
    const line=height+slope*m+.122*s;
    const compression=noise(.061*f,.143*line,id+127);
    const plate=fbm(.196*f+.362*wide,.217*line,3,id+618,.44);
    const block=noise(.108*f+.134*plate,.042*line,id+21);
    const cleft=fbm(.426*f,.209*line,3,id+778,.52);
    const vein=noise(.334*f+.19*line,.624*line,id+729);
    const layer=noise(.091*f,.038*line+.31*block,id+781);
    const stream=noise(f*.0424+.18*wide,.0137*line,id+147);
    const forked=stream+.127*fork+.078*block;
    const split=1-Math.abs(forked);
    const chimney=smooth(.71,.98,split-.134*cleft);
    const trench=smooth(.461,.074,Math.abs(layer+.39*plate));
    const spur=smooth(.063,.682,block+.263*layer+.14*cleft);
    const alcove=smooth(.472,.878,compression+.338*plate);
    const step=.35*wide+.192*fork+.413*block+.347*plate+.183*compression
      +.148*vein+.188*cleft+.25*spur-.241*alcove;
    const slipway=.47*chimney+.314*trench;
    // Preserve a single continuous slope all the way to the outwash.
    // Blocks displace the surface mainly across the beds and upwards.
    // At the toe the deposit smooths the strike and fills its lowest gaps.
    const foot=smooth(63.,11.,height);
    const fill=sat(.731*sluice.hold+.313*foot+.227*sluice.catchment);
    const rib=bed*strain*(step-slipway)*(1.-.841*fill);
    const tilt=bed*(.094*coast+.131*plate+.047*vein)*(1.-.74*fill);
    const snout=flow*nail*(.331+.481*ledge+.117*nick)*strain*(1.-.79*fill);
    const displacement=(west?-1:1)*(.086*rib+strain*(.361*tilt-.119*bowl)+.147*snout);
    const lateral=m+displacement+coast*1.371;
    const radial=s+strain*(.049*rib+.138*tilt-.152*fork+.119*bowl)-.181*snout;
    const x=radial*sine+lateral*cosine;
    const z=163-radial*cosine+lateral*sine;
    const deposit=sluice.catchment*(.317+.146*sluice.wall)*bed;
    const y=height+.341*rib+.714*tilt-buried*27.41+.263*snout+deposit;
    const rim=smooth(3.24,.12,a)*smooth(-.25,.48,wide+.44*plate-.31*fork);
    const rake=sat(.54*chimney+.326*trench+.35*alcove-.14*spur+.117*vein+.163
      +.257*central+.14*shelf-.27*nail-.139*twin);
    const fan=smooth(59.8,9.3,y+6.4*block);
    const cone=fan*(.281+.389*rake+.239*wide)+.453*sluice.catchment;
    const high=sat(.36+.0041*y+.131*wide);
    const cut=sat(.141+.483*rake+.579*sluice.split-.097*sluice.wall-.083*nail);
    return {x,y,z,rim,cut,cone:sat(cone),alt:high};
  }
  function buttresses(scene,mat) {
    for(let k=0;k<arms.length;k++) {
      const keys=arms[k],seed=4911+k*67;
      const s0=keys[0][0],s1=keys[keys.length-1][0];
      const rows=N.block?73:Math.ceil((s1-s0)/1.047);
      const cols=N.block?82:254;
      const g=new Geometry(true,(rows+1)*(cols+1));
      for(let j=0;j<=rows;j++) {
        const s=mix(s0,s1,j/rows);
        const q=crossSection(keys,s,seed);
        const row=g.count;
        for(let i=0;i<=cols;i++) {
          const f=crossFlank(q,i*2/cols-1,seed);
          g.vertex(f.x,f.y,f.z,1,1,f.alt,f.cut,f.cone,f.rim);
        }
        if(j)g.strip(row-cols-1,row,cols,false,false);
      }
      const m=g.send(scene,mat,'Ice-cut headwall '+k);
      if(!N.block)exposure(m,cols,rows);
      m.userData.cast=false;
    }
  }
  function exposure(mesh,cols,rows) {
    // A local skyline query in metre space around each vertex records where a
    // neighbouring buttress interrupts the lunar ray. Peak geometry lies beyond
    // the valley cascades. Close rocks still receive the full live cascades.
    const {position,uv,normal}=mesh.geometry.attributes;
    const points=position.array,n=normal.array,u=uv.array;
    const horizontal=Math.hypot(N.moon.x,N.moon.z);
    const lx=N.moon.x/horizontal,lz=N.moon.z/horizontal,grade=N.moon.y/horizontal;
    const fan=[[-1,0],[1,0],[0,-1],[0,1],[-1,1],[1,1],[-1,-1],[1,-1],[-2,1],[2,1]];
    for (let j=0;j<=rows;j++) for(let i=0;i<=cols;i++) {
      const index=i+(cols+1)*j,k=3*index;
      let block=0, voids=0, solid=0;
      for (let step=1;step<=15;step*=3) {
        for (let arm=0;arm<fan.length;arm++) {
          const a=i+step*fan[arm][0],b=j+step*fan[arm][1];
          if (a<0 || a>cols || b<0 || b>rows) continue;
          const l=3*(a+b*(cols+1));
          const x=points[l]-points[k], y=points[l+1]-points[k+1], z=points[l+2]-points[k+2];
          const projected=x*lx+z*lz;
          if(projected>.24) {
            const off=Math.abs(x*lz-z*lx)/projected;
            const eclipse=smooth(grade-.045,grade+.28,y/projected)*smooth(.511,.088,off);
            block=Math.max(block,eclipse);
          }
          const weight=step===1?1:step===3?.63:.27;
          const slope=(x*n[k]+y*n[k+1]+z*n[k+2])/Math.sqrt(.001+x*x+y*y+z*z);
          voids+=Math.max(0,slope)*weight;
          solid+=weight;
        }
      }
      u[index*2]=1-block;
      u[index*2+1]=sat(1.-1.82*voids/Math.max(solid,.01));
    }
  }
  function mountains(scene) {
    const mat=L.rock(true);
    buttresses(scene,mat);
    // The two centres of attention need roughly a pixel per angular station
    // at final resolution. Side and rear peaks are still physical geometry.
    const zones=[[-155,-65,84],[-65,-27,585],[-27,0,324],
      [0,16,329],[16,35,462],[35,58,536],[58,97,247],[97,205,159],
      [9,51,846,true]];
    const rows=N.block?68:168;
    let prior;
    for (let zone=0;zone<zones.length;zone++) {
      const [a,b,n,lobe]=zones[zone];
      const cols=N.block?Math.ceil(n*.432):n;
      const g=new Geometry(true,(cols+1)*(rows+3));
      const tops=[];
      for (let i=0;i<=cols;i++) tops.push(summit(mix(a,b,i/cols),lobe));
      let prev;
      for (let j=0;j<=rows+2;j++) {
        const u=j<=rows ? j/rows : 1+(j-rows)*.0625;
        const row=g.count;
        for (let i=0;i<=cols;i++) {
          const deg=mix(a,b,i/cols);
          const f=fold(deg,u,tops[i]);
          g.vertex(f.x,f.y,f.z,deg,u,f.alt,f.cut,f.cone,f.rim);
        }
        if(j) g.strip(prev,row,cols,false,false);
        prev=row;
      }
      const mesh=g.send(scene,mat,'Amphitheatre of rock '+a+' to '+b);
      // Match the normals and horizon factors at sector joins, so displacement
      // can be culled in sectors without producing seams in the sunlit snow.
      const att=mesh.geometry.attributes;
      if (prior&&!lobe) {
        for (let row=0;row<=rows+2;row++) {
          const i=prior.cols+row*(prior.cols+1), j=row*(cols+1);
          for (let c=0;c<3;c++) {
            const v=.5*(prior.normal[i*3+c]+att.normal.array[j*3+c]);
            prior.normal[i*3+c]=att.normal.array[j*3+c]=v;
          }
        }
      }
      if(!N.block) {
        exposure(mesh,cols,rows+2);
        if(prior&&!lobe) for(let row=0;row<=rows+2;row++) {
          const i=2*(prior.cols+row*(prior.cols+1)),j=2*row*(cols+1);
          // Each sector sees one half of the same horizon. Occlusion by
          // either sector cuts off the whole direct ray, not half of it.
          const vis=Math.min(prior.sky[i],att.uv.array[j]);
          const fill=.5*(prior.sky[i+1]+att.uv.array[j+1]);
          prior.sky[i]=att.uv.array[j]=vis;
          prior.sky[i+1]=att.uv.array[j+1]=fill;
        }
      }
      prior={cols,normal:att.normal.array,sky:att.uv.array};
      // The distant range is outside the valley's shadow cascades. It has baked
      // differential exposure to the surrounding ribs in its own shader.
      mesh.userData.cast=false;
    }
  }
  Object.assign(L,{summit,fold,mountains});
})(Land);
