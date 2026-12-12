// SHORE-FAST ICE / cross sections curl under, drop, and return into the bed.
//  1 Cut bank with undercut powder cornice.     2 Slab of white, porous snow ice.
//  3 Freezing water laminae at the lower lip.  4 Windblown snow, absent in places.
//  5 Thin radial fingers in separated pans.    6 Pancakes with raised frozen rims.
//  7 Rafts of frazil accreted at their edges.  8 Loose slush in shore shadows.
//  9 Scallops, sheared ends and flooded joints.
// 10 Compression and buoyancy of independent tabs of ice.
// 11 Undercut tide line, snow avalanches and broken pressure toes.
// 12 A welded field of raft ice divided by pressure cuts.
// 13 Crescent of open water immediately downstream of a projecting block.
((L)=>{
  const {smooth,noise,dice,mix,sq,Geometry,Tiles,TAU,pebble,clamp}=L;
  // The narrowing seen at oblique angles down the walker's reach is caused by
  // the advancing ice front. The underlying glacial channel stays wide.
  const front=[
    // z, west additional width, east additional width
    [-150,.15,.35],[-90,1.15,1.79],[-68,1.38,2.21],[-59,.04,2.91],
    [-53,.19,2.26],[-49,.08,2.41],[-46,.84,1.14],[-43,.07,2.03],
    [-39.4,.41,3.24],[-36.2,.05,2.53],[-34.1,-.04,2.74],[-32.,.39,3.11],
    [-29.36,1.01,3.47],[-27.4,2.88,.78],[-24.94,1.7,1.79],[-22.7,2.03,1.24],
    [-19,1.88,1.71],[-15,2.39,.27],[-9,2.06,.53],[1,2.24,.91],[8,1.87,.64],[21,.53,.9],
    [38,.38,.25],[47,.18,.14],[54,.44,.23],[61,.33,1.09],[69,.17,.02],[82,.12,.09],[109,.11,.21],
    [124,.11,.17],[144,.09,.18],[200,.07,.09]
  ];
  function faultCourse(z,side) {
    // Each raft is captured at two differently spaced pressure faults.
    // Relative translation is lost in the slush between them. A shallow
    // embayment occurs where water has pumped into the newly opened gap.
    const width=side<0?3.712:4.157;
    const seed=side<0?791:2579;
    const front=i=>width*(i+.621*L.hash(i,side,seed));
    let id=Math.floor(z/width);
    if(z<front(id))id--;
    const j=front(id),k=front(id+1);
    const rate=(z-j)/(k-j);
    const df=Math.min(z-j,k-z);
    const split=smooth(.451,.059,df);
    const capture=smooth(.012,.623,df);
    const exposure=noise(z*.487,side*11.7,3051);
    const damage=noise(z*.813,side*3.59,5061);
    const refreeze=noise(z*1.502,side*.943,409);
    const notch=split*smooth(-.74,.426,refreeze-.295*exposure);
    const load=L.hash(id,side,seed+91);
    const bed=L.hash(id,side,seed+218);
    const compress=(load-.51)*capture;
    const rotation=(2*L.hash(id,side,seed+633)-1)*(rate-.5)*capture;
    const drift=exposure*.46+damage*.28+refreeze*.073+.493*compress+.317*rotation;
    const folded=smooth(-.29,.347,drift+.179*rotation-.087*notch);
    const sag=smooth(-.14,.351,-.24*damage-.61*exposure-.42*compress);
    const raft=(bed-.5)*capture;
    const shear=rotation+.61*raft;
    const lead=notch+.381*sag;
    const fracture=.314*shear+.102*damage-.243*lead+.114*refreeze;
    return {lead,folded,sag,compress,notch,shear,fracture,drift,refreeze};
  }
  // Several consecutive pans can fuse if the reach stays still long
  // enough. Each line is a piece of one longer shear plane, running
  // from a grounded head to the tip that hangs out over the tailrace.
  // The ends overlap in z. Where the main current reaches between them,
  // the intersection of the two sheets is cut out as a short water lead.
  // [toe z, head z, lateral run at both ends, camber, freeboard,
  //  thickness, snow load, distance to the last fracture]
  const eastBank=[
    [-73.56,-59.23,3.141,4.11,.487,.018,.203,.16,1.73],
    [-61.72,-52.54,3.743,3.943,-.247,.046,.287,.223,1.621],
    [-54.16,-44.89,3.174,2.774,.699,.071,.229,.139,1.423],
    [-46.37,-39.772,1.975,3.644,.516,.025,.316,.161,1.809],
    [-40.881,-32.71,4.667,3.127,-.173,.067,.304,.203,1.181],
    [-35.09,-27.86,3.445,4.164,.377,.042,.266,.144,1.617],
    [-29.124,-21.426,2.496,3.17,.697,.013,.227,.187,.944],
    [-22.81,-14.109,3.097,1.21,.411,.076,.218,.178,1.061]
  ];
  const westBank=[
    [-76.77,-61.79,3.21,1.979,.351,.026,.189,.134,2.413],
    [-63.01,-54.49,1.817,.974,.367,.051,.231,.19,1.153],
    [-55.93,-46.72,1.133,1.694,-.28,.036,.213,.131,1.71],
    [-47.97,-42.43,1.803,.941,.31,.024,.296,.208,.941],
    [-43.83,-37.04,1.113,1.203,.447,.062,.291,.177,.728],
    [-38.83,-30.71,.972,1.663,.086,.051,.207,.166,1.487],
    [-32.76,-28.671,1.232,2.58,.089,.043,.21,.213,.629],
    [-29.576,-23.09,2.445,2.242,.779,.069,.319,.257,1.382],
    [-24.571,-16.49,2.731,3.219,.241,.046,.248,.177,1.27]
  ];
  function bondedSheet(z,side) {
    const lines=side<0?westBank:eastBank;
    if(z<=lines[0][0]||z>=lines[lines.length-1][1])return null;
    const frost=noise(.819*z,side*1.38,391);
    const edge=noise(2.713*z,.783*side,5922);
    const north=noise(.147*z,side*7.1,1746);
    let width=0,rise=0,thickness=0,fresh=0,spall=0,weld=0,total=0;
    for(const [a,b,run,end,bow,datum,h,load,crack] of lines) {
      if(z<a||z>b)continue;
      const t=(z-a)/(b-a);
      const gap=Math.min(b-z,z-a);
      const blend=smooth(0,crack,gap);
      const face=1.-smooth(.019,crack,gap);
      const arch=t*(1.-t)*4;
      const rotation=(t-.391)*(bow*.139-.037);
      width+=(mix(run,end,t)+bow*arch-.43*face)*blend;
      rise+=(datum+rotation-.041*face)*blend;
      thickness+=h*blend;
      fresh+=load*blend;
      spall+=smooth(crack,.017,Math.abs(gap-.294*crack))*blend;
      total+=blend;
      weld=Math.max(weld,blend);
    }
    if(total<.000001)return null;
    const seam=spall/total;
    const bond=smooth(0,.844,total);
    const breaking=smooth(-.363,.219,.584*north-.296*frost+.187*edge);
    const shear=seam*(.491+.39*breaking);
    const arc=.059*frost+.037*edge+.073*north;
    const spur=.223*breaking*seam;
    const hook=smooth(-.823,.243,-north+.31*frost);
    // At thin broken ends the loading remains quite uneven. In the
    // middle of a raft the long vertical bending radius rules the height.
    return {weld:bond*(.537+.391*weld),
      width:width/total+arc-spur,thickness:thickness/total+.016*frost,
      rise:rise/total+.014*north+.009*frost-.057*shear,
      fresh:fresh/total+.017*frost+.027*north-.024*seam,
      undercut:bond*(.376+.479*hook+.141*breaking),shear};
  }
  function sweepStone(x,z,side,s,reach) {
    // A protruding rock catches the current and protects its leeward
    // shoulder. The accelerated bypass pares the ice back along its
    // outside, reaching furthest into the old bank behind the stone.
    const stones=L.shoals.at(x-side*reach,z);
    let open=0,width=reach;
    for(const q of stones) {
      if(q.y+q.ry<.123||Math.abs(z-q.z)>q.rz*2.63||!q.waterline)continue;
      const lateral=(x-q.x)*side;
      if(lateral<-.51||lateral>reach+1.69*q.rx||lateral>s.w*.53)continue;
      const dz=(z-q.z)/q.rz;
      const plume=smooth(1.574,-.241,Math.abs(dz-.489))*smooth(-1.18,-.36,dz);
      const contact=smooth(1.69,.61,Math.abs(lateral-reach)/q.rx);
      const strike=smooth(.107,.434,q.y+q.ry);
      const gain=contact*strike*plume*smooth(-.51,.236,lateral)*smooth(.53,.401,lateral/s.w);
      const crown=lateral-.571*q.rx+.111*q.rx*dz;
      const limit=Math.max(.261,crown);
      width=Math.min(width,mix(reach,limit,gain));
      open=Math.max(open,gain);
    }
    return {open,width};
  }
  function icePoint(z,side,s=L.section(z)) {
    const x=side===-1?s.l:s.r;
    const broad=smooth(59,-4,z);
    const field=.72*noise(z*.293,side*4.8,1007)+.27*noise(z*1.36,side*.473,728)
      +.071*noise(z*3.42,side*.482,1172);
    const notch=Math.max(0,noise(z*.81,side*16.8,512));
    const cut=smooth(.51,.94,notch);
    const push=L.curve(front,z,side===-1?1:2,.38);
    const lee=(side<0?1.:.231)*smooth(96,114,z)*smooth(166,139,z);
    const fault=faultCourse(z,side);
    const extent=s.ice+push+((.39+.51*broad)*field-.27*cut+fault.fracture)*(1-.84*lee);
    const sheet=bondedSheet(z,side);
    const weld=sheet?sheet.weld:0;
    const growth=sheet?mix(extent,sheet.width,weld):extent;
    const slack=smooth(34,45,z)*smooth(62,50,z);
    const crossbar=.78+.429*noise(.217*z,side*1.3,8677)+.169*fault.folded;
    const base=clamp(growth+slack*crossbar,.237,Math.min(4.92,s.w*.415));
    const {open,width}=sweepStone(x,z,side,s,base);
    const bare=.105+.143*broad+.047*noise(z*.229,side,549)+.022*noise(z*.714,side,141);
    const tegument=bare*(.89+.241*fault.folded+.312*fault.shear-.361*fault.notch);
    const bonded=sheet?mix(tegument,sheet.thickness,weld):tegument;
    const thickness=clamp(bonded*(1.-.41*open),.068,.347);
    const freeboard=.034+.035*noise(z*.199,side,712)+.021*noise(z*.962,side,813);
    // Strata older than the current flow level are tucked into the cut.
    // Snow pressing on a weak tab brings its surface down through the
    // waterline. The next tab, tilted by the current, can be clear of it.
    const flood=smooth(.11,.856,.73*fault.sag+.49*fault.notch-.24*fault.shear+.26*cut)*(1.-.71*weld);
    const weight=.037+.133*broad;
    const grounded=side<0?lee:smooth(.47,.91,lee);
    const level=freeboard+.069*fault.shear+.058*fault.compress-weight*flood
      -grounded*(thickness*.78+.127);
    const rise=(sheet?mix(level,sheet.rise,weld):level)-.073*open;
    const wind=.46+.19*noise(z*.303,side,1493)+.3*noise(z*.72,side,844)+.1*noise(z*1.78,side,528);
    const icy=smooth(.19,.72,wind);
    const deposit=.072+.109*broad+.07*field-.056*cut;
    const fresh=clamp((sheet?mix(deposit,sheet.fresh,weld):deposit)*(1.-.71*open),.031,.26);
    const undercut=sheet?sheet.undercut*weld:0;
    const shear=sheet?sheet.shear*weld:0;
    return {x,z,width,thickness,rise,icy,fresh,broad,side,cut,field,lee,fault,flood,
      grounded,weld,open,undercut,shear};
  }
  function wing(g,station,profile,spice=0,slab=false) {
    const {x,z,side}=station;
    for (let i=0;i<profile.length;i++) {
      const p=profile[i],world=x-p[0]*side;
      const irregular=.72*noise(world*4.92,z*3.09,176)+.25*noise(world*12.73,z*7.36,183);
      const scallop=spice*(p[2]||0);
      const y=p[1]+scallop*irregular;
      // In a plate the cross section supplies an actual optical thickness
      // and a local contact height. Pendants have their own angular UVs.
      const air=station.rise+.61*station.thickness;
      g.vertex(world,y,z,slab?station.thickness:i/(profile.length-1),slab?air-y:z);
    }
  }
  function footdrift(s) {
    const {x,z,side,field,icy,flood}=s;
    const bank=noise(.271*z,side*1.39,4429);
    const transfer=noise(.713*z,side*9.21,715);
    const spall=noise(1.896*z,side*.64,7618);
    const slide=.58*bank+.37*transfer-.23*field+.29*flood;
    const drift=smooth(-.356,.386,slide+.14*spall);
    const eave=L.height(x+.169*side,z)+.037*drift-.006;
    const incline=L.height(x+.412*side,z)-eave;
    const root=eave-.527*incline+.041*transfer+.046*icy;
    const runout=.47+.817*drift+.196*bank+.23*field;
    const fall=clamp(runout,.226,1.743);
    return {drift,root,fall,incline};
  }
  function snowCornice(s) {
    // Positive u is measured across the water; negative u back into the snow.
    const {x,z,side,broad,icy,field,lee}=s;
    const snag= .098*noise(z*.868,side*4,217);
    const foot=s.foot;
    const lip=.444-.147*broad+.058*field+.033*icy+.46*snag;
    const toe=clamp(.174+.201*icy+.153*field+.36*snag+.143*foot.drift,.117,.671);
    const face=.19+.068*icy-.032*broad;
    const a=L.height(x+.7*side,z)-.113;
    const b=L.height(x+.37*side,z)-.01;
    const profile=[
      [-2.741,L.height(x+2.741*side,z)-.293,0],
      [-1.97,L.height(x+1.97*side,z)-.185,0],
      [-1.31,L.height(x+1.31*side,z)-.184,0],
      [-.956,L.height(x+.956*side,z)-.143,0],
      [-.7,a,0],[-.37,b,.31],[-.184,.33*b+.67*(lip+face),.38],
      [-.036,lip+face,.39],[.22*toe,lip+.94*face,.57],[.56*toe,lip+.8*face,.61],
      [.8*toe,lip+.626*face,.51],[.94*toe,lip+.39*face,.48],
      [toe,lip+.09*face,.4],[.942*toe,lip-.175*face,.38],
      [.742*toe,lip-.365*face,.32],[.39*toe,lip-.51*face,.21],[-.173,lip-.94*face,0]
    ];
    // At intervals the lip has failed and compressed the hollow at the
    // margin. The same face value feeds both sides of this snow-to-snow
    // join. The underwater plate remains free to rise and sink at its edge.
    const drift=foot.drift;
    const shoulder=(u,t,base)=>{
      const grade=foot.root-u*foot.incline*3.28;
      const y=grade-t*(.391+.139*broad);
      return mix(base,y,drift);
    };
    for(let j=6;j<profile.length;j++) {
      const [u,y]=profile[j];
      const turn=(j-6)/(profile.length-7);
      profile[j][1]=shoulder(u,turn*turn,y);
    }
    // A vertical wall forms only at the sites of recent erosion. At the
    // quiet point the bank has buried the old cut and carried a rolled,
    // shallow lip almost to the end of the shore-fast ice.
    const wooded=(side<0?1:0)*smooth(-21.04,-17.81,z)*smooth(9.01,-4,z);
    const weight=Math.max(lee,wooded);
    if(weight>.0001) {
      const swell=.147*noise(.139*z,.36*side,596)+.061*noise(.31*z,1.76,371);
      const width=lee>.001?.817+swell:.783+swell+.281*s.icy;
      const height=1.417+swell+.164*wooded;
      const tongue=[
        [-2.741,profile[0][1]],[-1.97,height+.27],[-1.31,height+.159],
        [-.956,height+.119],[-.7,height+.083],[-.37,height+.039],[-.184,height],
        [0.,height-.061],[width*.29,height-.126],[width*.58,height-.206],
        [width*.759,height-.303],[width*.906,height-.411],
        [width,height-.588],[width*.969,height-.746],[width*.759,height-.879],
        [width*.33,.384],[-.283,.213]
      ];
      if(side<0&&lee>0) {
        // Upper points meet the snow-depth field before turning through
        // and past the vertical. The last two return beneath the crest
        // into the eroded foundation and close the deep blue underside.
        const rolled=[
          [-2.741,-.184],[-1.97,-.092],[-1.31,-.037],[-.956,-.008],
          [-.7,.003],[-.37,.007],[-.184,.005],[0,-.011],
          [width*.31,-.062],[width*.616,-.167],[width*.827,-.309],
          [width*.971,-.499],[width,-.712],[width*.917,-.906],
          [width*.693,-1.069],[width*.271,-1.317],[-.329,-1.871]
        ];
        for(let i=0;i<rolled.length;i++) {
          const [u,gap]=rolled[i];
          // Carry the same wind relief onto the extended slab. Its top
          // intersects the undisturbed field while the tangent is nearly
          // level, well before the buried support turns down and under.
          const point=L.orchardPoint(z,-u);
          const height=u<-.31?mix(point,L.height(x+u,z),lee):point;
          tongue[i]=[u,height+gap];
        }
      }
      for(let i=0;i<profile.length;i++) {
        const p=profile[i];
        p[0]=mix(p[0],tongue[i][0],weight);
        p[1]=mix(p[1],tongue[i][1],weight);
        p[2]*=1-.82*weight;
      }
    }
    return profile;
  }
  function clearLamella(s) {
    const {z,side,width:w,rise:a,thickness:h,cut,fault:f,flood}=s;
    // Ridges advance at slightly different dates. A submerged toe can
    // persist beyond an older broken upper face and the reverse happens
    // where a fresh skin has formed over a newly cut water gap.
    const crust=noise(z*.731,side*4.93,7531);
    const toe=noise(z*1.863,side*8.71,1197);
    const chips=noise(z*3.461,side*3.731,217);
    const step=.021+.056*toe+.076*f.shear-.061*f.notch;
    const bevel=Math.min(.137*w,.037+.018*noise(z*5.29,side*.4,215));
    const indent=.04*cut+.022*noise(z*4.58,side*.77,117)+.046*f.lead;
    const v=a+h*.61,base=Math.min(-.039,a-.57*h);
    const crest=.024*f.shear+.011*chips;
    const under=-.071*flood+.047*crust-.046*f.folded;
    const older=w+under-.052*indent;
    const gouge=f.notch*h*.28;
    const edge=Math.min(.32*w,.144+.041*toe);
    const setback=w-edge;
    return [
      [-.26,v+.053,0],[.05*w,v+.023,.39],[.31*w,v+.01+.018*toe,.51],
      [.55*w,v+crest*.36,.62],[setback,v+.719*crest-.063*h,.65],
      [w-.63*edge,v+crest-.027*h,.56],[w-.361*edge,v+crest-.043*h,.51],
      [w-.31*bevel,v+.69*crest-.081*h,.43],[w,v+.327*crest-.174*h,.47],
      [w-.29*bevel,a+.304*h,.46],[w-.76*bevel,a+.203*h,.41],
      [w-.81*bevel-indent,a+.147*h-gouge*.319,.45],
      [older+.54*step-indent,a+.027*h-gouge*.43,.36],
      [older+step,a-.087*h-gouge*.371,.63],
      [older+.82*step,a-.193*h-gouge*.212,.38],[older+.24*step,a-.319*h,.46],
      [older-.032,base+.09*h,.33],[older-.08,base,.41],[.53*w,base-.011,.14],
      [-.218,base-.03,0]
    ];
  }
  function powderPlate(s) {
    const {z,width:w,side,thickness:h,rise:a,fresh,icy,field,cut,fault:f,flood}=s;
    const bed=a+.61*h;
    const exposure=noise(.311*z,side*.172,1913);
    const braid=noise(.683*z,side*6.427,7456);
    const fall=noise(1.479*z,side*6.389,7726);
    const snow=smooth(-.243,.344,.41*field+.347*braid+.289*exposure+.21*f.folded);
    const apron=smooth(-.216,.176,.51*exposure+.31*braid-.317*f.shear+.292*f.folded);
    const deeper=smooth(.11,.69,f.drift+.313*braid);
    const depth=fresh*(.546+.419*icy+.276*snow+.223*deeper);
    // Bridge over a projecting shelf only where it can carry the snow.
    // Where water is forcing its way upward, break the blanket and leave
    // wet blue ice exposed along a short oblique edge of a single raft.
    const fracture=clamp(.02+.063*field+(.071+.252*cut+.058*f.notch)*(1.-icy)*w,
      .003,.391*w);
    const reach=.104+.143*apron+.089*fall+.067*f.shear+.077*deeper;
    const buried=smooth(.049,.759,.193+.71*apron+.26*snow-.337*f.notch);
    const white=buried*(1.-.913*s.undercut)*(1.-.69*s.open);
    const skim=(.113+.096*fall+.143*s.shear)*s.undercut;
    const cover=mix(fracture,.014+.037*cut,s.weld);
    const toe=Math.max(.17,w+mix(-cover,reach,white)-skim);
    const wash=.067*noise(z*.393,side*4,452);
    const h0=bed+depth+.036*noise(z*.567,side*10,377);
    const load=depth*(.83+.2*icy)+.028*fall+.037*deeper;
    const h1=bed+mix(load,fresh*(1.11+.121*exposure-.267*s.shear),s.weld);
    const edge=clamp(.183*toe+.142*white,.049,Math.min(.487,.366*toe));
    const spill=white*(.073+.091*apron+.046*fall+.079*flood);
    const overhang=bed-spill*(.686+.271*white)-.043*deeper*(1.-s.weld);
    const exposed=Math.max(.052,h1-overhang);
    const stones=L.shoals.at(s.x,z);
    const foot=s.foot;
    const centre=foot.root+.013;
    const depthBias=clamp(foot.incline,-.114,.191);
    const rake=.417*braid+.583*exposure+.264*field;
    const twist=.427*side+.43*rake;
    const w1=icePoint(z+.397*twist,side);
    const w2=icePoint(z+1.32*twist,side);
    const ahead=q=>q.rise+.61*q.thickness+.66*q.fresh;
    const deep=ahead(w2)-ahead(s);
    const raised=ahead(w1)-ahead(s);
    const footHeight=(d,fallback)=>{
      const u=smooth(.0,Math.min(.788*toe,foot.fall),d);
      const root=centre-.193*depthBias*d-.024*d+.013*fall*d;
      const y=mix(root,fallback,u);
      return mix(fallback,y,foot.drift);
    };
    // Sink the rear edge under the heel of the cornice while the two
    // surfaces are still nearly tangent. A steep heel immediately behind
    // the junction would bias the area-weighted normals along the entire
    // snow line, even though that side is not itself visible.
    const seat=(landward,reset,fluff)=>{
      const u=-landward;
      const grade=s.foot.root-u*depthBias*3.28;
      const bank=L.height(s.x+side*landward,z);
      const heel=mix(centre,grade,smooth(0,.191,landward));
      const form=mix(heel,bank,smooth(.136,.479,landward));
      const held=Math.max(bed+.022,form-reset);
      const ice=bed+.074+.193*(.31-landward);
      return [u,mix(ice,held,foot.drift),fluff];
    };
    const top=(u,curve)=>{
      const X=s.x-side*u*toe;
      let settled=.0;
      for(const rock of stones) {
        if(rock.cap<=.0||Math.abs(rock.z-z)>2.41*rock.rz)continue;
        const d=sq((rock.x-X)/rock.rx)+sq((rock.z-z)/rock.rz);
        const blanket=smooth(4.73,.073,d)*smooth(.0,1.18,rock.y+rock.ry+rock.cap);
        const mould=(rock.ry*.319+rock.cap*.51)*blanket;
        settled=Math.max(settled,mould);
      }
      const slump=wash*smooth(.1,.54,u)*s.broad+.058*noise(.61*z,X*1.78,762);
      const wind=noise(X*.69+z*.774,z*.516-X*.343,734);
      const bar=noise(z*.278-X*.173,X*.416+z*.149,4318);
      const hold=smooth(.51,.054,u);
      const swell=hold*(.074+.079*wind+.059*bar+.072*apron);
      const collapse=.148*hold*flood;
      const h=h0+curve*depth+.042*field+.037*noise(z*.85,u*side,272)+settled+slump;
      const edgeHeight=h1+.276*settled+.031*wind+.022*bar;
      const onLip=smooth(.341,.964,u);
      const blend=smooth(.79,.21,u);
      // A pressure fracture divides the actual ice. The powder roof is
      // compacted obliquely across it and snow fills the low side first.
      // It is not a constant-height terrace running across the whole raft.
      const bridged=mix(raised,deep,blend)*smooth(.914,.414,u);
      const hollows=.064*noise(.729*X+.397*z,.69*z-.587*X,558)
        +.021*noise(2.91*X+1.396*z,2.5*z-.753*X,4167);
      const fill=mix(h+swell+collapse,edgeHeight,onLip);
      const uplift=bridged*(.931+.144*wind)+hollows*(1-onLip);
      const y=footHeight(u*toe,fill+uplift);
      return [u*toe,Math.max(bed+.011,y),.63];
    };
    const station=fraction=>fraction*(toe-edge)/toe;
    return [
      [-.691,bed+.039,0],seat(.538,.216,0),seat(.389,.083,.08),
      seat(.277,.037,.127),seat(.196,.016,.179),seat(.127,.006,.201),
      seat(.069,.003,.254),seat(.029,.001,.371),
      [.013*toe,footHeight(.013*toe,h0+.084+.143*apron),.43],
      [.041*toe,footHeight(.041*toe,h0+.057+.13*apron),.45],
      top(station(.113),.206),top(station(.179),.23),top(station(.244),.29),
      top(station(.313),.311),top(station(.383),.263),top(station(.457),.205),
      top(station(.536),.189),top(station(.609),.121),top(station(.68),.061),
      top(station(.743),.026),top(station(.819),.037),top(station(.881),.067),
      top(station(.931),.029),top(station(.968),.024),top(station(1),.016),
      [toe-edge*.763,h1-.023*exposed,.73],[toe-edge*.552,h1-.074*exposed,.69],
      [toe-edge*.367,h1-.147*exposed,.64],[toe-edge*.211,h1-.236*exposed,.61],
      [toe-edge*.101,h1-.358*exposed,.57],[toe-edge*.032,h1-.487*exposed,.51],
      [toe,h1-.622*exposed,.55],[toe-edge*.024,overhang+.219*exposed,.49],
      [toe-edge*.143,overhang+.077*exposed,.31],
      [toe-edge*.326,overhang-.016*exposed,.42],
      [toe-edge*.517,overhang-.052*exposed,.36],
      [toe-edge*.849,bed-.301*spill-.19*depth,.28],
      [.44*toe,bed-.249*depth,.22],[-.15,bed-.068,0]
    ];
  }
  function lockedShore(scene,side,z0,z1,materials) {
    const step=N.block?.23:(z1< -76?.17:z1<7?.038:.096);
    const n=Math.ceil((z1-z0)/step);
    const forms=[
      [snowCornice,materials.snow,.023,'cutbank'],
      [clearLamella,materials.ice,.016,'slab'],
      [powderPlate,materials.snow,.018,'mantle']
    ];
    const stations=Array.from({length:n+1},(_,j)=>{
      const q=icePoint(mix(z0,z1,j/n),side);
      q.foot=footdrift(q);
      return q;
    });
    for (const [profile,ink,k,name] of forms) {
      const g=new Geometry(false,19*(n+1));
      let prev;
      for (let j=0;j<=n;j++) {
        const s=stations[j],p=profile(s);
        const row=g.count;
        wing(g,s,p,k,name==='slab');
        if(j) g.strip(prev,row,p.length-1,side<0,false);
        prev=row;
      }
      g.send(scene,ink,'Freeze-up '+name+' '+z0+' '+side);
    }
  }
  function frozenEnvelope(s) {
    // Return a reduced upper envelope of the actual two folded snow
    // meshes. The light-transport query uses the shelf tip, the crown half
    // way across it and the heel over the attached bank independently.
    s.foot=footdrift(s);
    const roof=powderPlate(s);
    const core=s.rise+.61*s.thickness;
    const near=roof.filter(p=>p[0]>.82*s.width);
    const front=Math.max(s.width,...near.map(p=>p[0]));
    const tip=Math.max(core,...near.map(p=>p[1]));
    const valley=roof.filter(p=>p[0]>.31*front&&p[0]<.77*front);
    const middle=Math.max(core,...valley.map(p=>p[1]));
    const root=Math.max(s.foot.root,...snowCornice(s).filter(p=>p[0]>-.226).map(p=>p[1]));
    return {x:s.x-s.side*front,tip,middle,root};
  }
  function pancake(g,x,y,z,rx,rz,thickness,angle,seed,complex) {
    // Pans thicken by colliding and rafting. The characteristic rolled-up rim
    // sits higher than the chalky centre. Three bevels lie above, two below.
    const ring=complex?23:10;
    const cy=Math.cos(angle),sy=Math.sin(angle);
    const crossSection=complex?
      [[.01,-.56],[.71,-.59],[.91,-.48],[.99,-.31],[1.,.05],[.994,.39],
        [.964,.57],[.872,.64],[.762,.384],[.57,.274],[.34,.24],[.14,.233],[.008,.224]]:
      [[.01,-.61],[.86,-.53],[1.,-.08],[.92,.48],[.74,.31],[.01,.29]];
    let last;
    for (const [r,h] of crossSection) {
      const row=g.count;
      for (let i=0;i<ring;i++) {
        const a=i*TAU/ring,dx=Math.cos(a),dz=-Math.sin(a);
        const large=noise(dx*1.46,dz*1.46,seed);
        const splinter=noise(dx*5.116,dz*5.116,seed+1);
        const rho=r*(1+.173*large+.064*splinter);
        const X=dx*rx*rho,Z=dz*rz*rho;
        const Y=thickness*(h+.084*r*large+.061*r*splinter);
        g.vertex(x+X*cy+Z*sy,y+Y,z+Z*cy-X*sy,thickness,thickness*.64-Y);
      }
      if(last!==undefined) g.strip(last,row,ring);
      last=row;
    }
  }
  function brokenEdge(tiles,z,side,r) {
    let s=icePoint(z,side);
    // Plates collect at recent fracture exits and separate around the
    // upstream shoulder of a rock. Under the orchard lip the current
    // sweeps them below the overhang until they find the next opening.
    if(s.grounded>.351) {
      const south=s.z>133;
      z=(south?155.34:105.17)+r(-5.176,3.34);
      s=icePoint(z,side);
    } else {
      const centre=s;
      for(let k=0;k<5;k++) {
        const q=icePoint(centre.z+r(-1.836,1.729),side);
        if(q.fault.notch+.263*q.cut>s.fault.notch+.263*s.cut)s=q;
      }
      z=s.z;
    }
    const border=s.x-side*s.width;
    const fractured=r()<.53;
    const rays=r.i(2,6),span=r(.237,1.071),width=r(.101,.413);
    const seed=r.i(1000,3171839);
    if (fractured) {
      const x=border+side*r(.06,.91)*width;
      const bearing=r(-.43,.379);
      const height=r(.063,.189);
      const y=.026+.183*s.rise+.037*s.fault.shear;
      pancake(tiles.get(x,z,'ice'),x,y,z,width,span,height,bearing,seed,true);
      if(r()<.42) {
        pebble(tiles.get(x,z,'pocket'),x,y+height*.21,z,.86*width,height*.471,span*.689,
          seed+91,16,11,bearing+r(-.049,.043),.11);
      }
    }
    for (let i=0;i<rays;i++) {
      const zz=z+r(-span,span);
      const shore=icePoint(zz,side);
      const px=shore.x-(shore.width+r()**2*.56)*side;
      const size=r(.029,.144);
      const waterrise=.025+.029*r()-.051*size;
      pancake(tiles.get(px,z,'floe'),px,waterrise,zz,size,size*r(.54,1.78),size*r(.38,.71),
        r(0,TAU),seed+144+13*i,size>.1);
      const clumps=r.i(5,16);
      const g=tiles.get(px,z,'brash');
      for (let k=0;k<clumps;k++) {
        const a=r(0,TAU),scatter=r(.91,2.45)*size;
        const w=r(.013,.047);
        L.frazilCluster(g,px+scatter*Math.cos(a),r(.0,.058),zz+scatter*Math.sin(a),
          w*r(.61,1.83),w*r(.43,1.12),w*r(.74,1.51),seed+i*18+k,a);
      }
    }
  }
  function shoreline(scene) {
    const mat={snow:L.snow(),ice:L.ice()};
    for (const side of [-1,1]) for(let i=-7;i<7;i++)
      lockedShore(scene,side,i*24,(i+1)*24,mat);
    if(N.block) return;
    const tiles=new Tiles(24);
    const r=dice(81928);
    for (const side of [-1,1]) {
      for (let z=-96;z<152;z+=r(1.36,4.72)) brokenEdge(tiles,z,side,r);
    }
    tiles.finish(scene,{ice:mat.ice,floe:L.floe(),pocket:mat.snow,brash:L.slush()});
  }
  Object.assign(L,{icePoint,shoreline,pancake,frozenEnvelope});
})(Land);
