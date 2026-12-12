// HUMAN AND ANIMAL TRAFFIC / signed relief in the continuous snowpack.
//  1 Toe-out and stride irregularity; a trail that predates this walk.
//  2 Heel strike, arch and toe shape, asymmetric drag at toe-off.
//  3 Tread blocks, chevrons, heel key, channels and packed granular bed.
//  4 Sloped shear wall, rolled lip, fractured chunks and forward spray.
//  5 Old ruts and trails filling back in, and the rider's walk to the porch.
//  6 A smaller crossed trail of toes in groups, not a texture on the snow.
//  7 Irregular broken edge, scuffed toes and clods tumbled over the instep.
//  8 Short swipe trailing the planted foot, with broken transverse chips.
//  9 Gravity sorting and broken, sintered clods on their supporting planes.
// 10 Raked forefoot fracture and asymmetric entry beneath a soft crust.
// 11 Pivot out of the machine groove and a shortened turn at the stair.
((L) => {
  const {sq,clamp,mix,noise,dice,smooth,sat,TAU} = L;
  const roundedRect=(x,z,r) => Math.sqrt(sq(Math.max(x,0))+sq(Math.max(z,0)))+
    Math.min(Math.max(x,z),0)-r;
  function boot(x,z,angle,side,fill,r,source) {
    const fwdX=Math.sin(angle), fwdZ=-Math.cos(angle);
    const len=r(.309,.338), width=r(.139,.167);
    const toeBias=r(-.029,.027);
    const density=1-fill;
    const depth=r(.078,.101)*Math.pow(density,.96);
    const stamp={
      type:'sole', source, x,z,side,len,width,fwdX,fwdZ,toeBias,fill,density,depth,
      roll:r(-.008,.012),pitch:r(-.011,.004),rake:r(.87,1.2),seed:r.i(123,927132)
    };
    const crust=dice(2953+stamp.seed);
    stamp.fracture={
      v:crust(-.078,.137), span:crust(.064,.201), strike:crust(.23,1.053),
      bias:crust(-.019,.024), skid:crust(.011,.048), toeShear:crust(-.59,.62)
    };
    // There are two surfaces to walk on. On the busy part of the lane
    // the boot stops in the firm crust. In the soft, sheltered neck this
    // layer can bridge a few centimetres of depth hoar. Where the arch
    // fails, the bottom falls away but the plan shape of the tread stays.
    // Keep this stream apart from the stride and ejecta streams.
    const shelter=source==='fresh'?smooth(-16.58,-20.77,z)*smooth(-26.19,-24.77,z):0;
    const hoar=crust(.041,.077)+.017*noise(z*.713,2.147,3115);
    const neck=noise(x*.831,z*.911,101);
    const rattle=crust(.22,.86)+.321*neck;
    const direction=crust()>.5?-1:1;
    stamp.failure={
      fall:shelter*hoar*sq(density),weight:shelter,dir:direction,
      run:crust(-.122,.099),span:crust(.072,.196),tilt:crust(-.839,.647),
      throw:crust(.021,.081), give:sat(rattle)*density,
      claw:crust(.039,.137),spread:crust(.094,.271), roll:crust(-.31,.391)
    };
    const driver=source==='driver';
    const force=driver?1-fill:shelter*density;
    const lift=dice(107993+stamp.seed*7);
    stamp.lift={
      force,
      distance:lift(.093,.144)*stamp.rake,
      skew:lift(-.361,.492)*side,
      blade:lift(-.371,.361),
      tilt:lift(-.28,.49),
      rim:lift(.008,.031),entrance:lift(.016,.043)
    };
    // The outermost curl can land beyond the axial extent of the sole on
    // either axis. Use the swept envelope even when the foot turns sideways.
    const bounds=force>0?.478:.433;
    L.steps.add(stamp,x,z,bounds,bounds);
    // Geometry debris velocities follow the contact normal. A few larger pieces
    // rotate halfway over the edge, with a trail of grains nearer the ground.
    const flies=source==='fresh' ? r.i(21,32) : Math.round(r(9,19)*density);
    for (let c=0;c<flies;c++) {
      const a=r(0,TAU), u=Math.cos(a), v=Math.sin(a);
      const ejection=Math.pow(r(),2.4);
      const dist=(1.01+.61*ejection)*r(.91,1.164);
      const X=(width*.5+.069)*dist*u;
      const Z=(len*.5+.057)*dist*v+.027*ejection;
      const twist=sat((u*side+.31*v+.69)*.73);
      const size=r(.0054,.0227)*(1-.509*ejection)*Math.sqrt(density)*(.56+.69*twist);
      L.kickings.push({source,
        x:x-fwdZ*X+fwdX*Z, z:z+fwdX*X+fwdZ*Z, yaw:a+angle,
        w:size*r(.7,1.7),h:size*r(.45,1.28),d:size*r(.77,1.8), seed:r.i(10,1000000)
      });
    }
    if(source==='fresh') {
      // A plate breaking on the inner edge is dragged back down into the
      // impression. The largest fragment rests on the sloping wall. The
      // splinters slide farther and can mask a piece of the tread itself.
      const cut=stamp.fracture;
      const count=crust.i(2,8),shift=crust(-.049,.037);
      for(let i=0;i<count;i++) {
        const collapse=crust(.0,1.);
        const across=-side*(.51*width+.052-.083*collapse);
        const along=cut.v+shift*collapse+crust(-.031,.026);
        const radius=(.007+.011*cut.strike)*(1.-.48*collapse)*density*crust(.57,1.27);
        L.kickings.push({
          source,x:x-fwdZ*across+fwdX*along,z:z+fwdX*across+fwdZ*along,
          seed:crust.i(13,163317),yaw:angle+crust(-.811,1.19),
          w:radius*crust(.793,1.47),h:radius*crust(.48,.917),d:radius*crust(.874,1.601)
        });
      }
    }
    if(force>0) {
      // The top of the broken wedge continues forward as a tilted strip,
      // breaking into smaller, descending flakes as its edge loses support.
      const count=lift.i(4,11);
      const normal=stamp.lift.blade;
      const split=lift(-.051,.066);
      for(let i=0;i<count;i++) {
        const t=(i+lift(.064,.879))/count;
        const d=lift(-.018,.017)+.16*(t-.5)+split*.69;
        const run=stamp.lift.distance*force+d*normal+lift(.016,.079);
        const v=len*.5+run;
        const u=d+run*stamp.lift.skew;
        const scale=lift(.0051,.0189)*force*(1-.41*Math.abs(t-.5));
        if(scale<.0037)continue;
        L.kickings.push({source,x:x-fwdZ*u+fwdX*v,z:z+fwdX*u+fwdZ*v,
          seed:lift.i(342,89733),yaw:angle+Math.atan(normal)+lift(-.244,.219),
          w:scale*lift(.98,1.79),h:scale*lift(.48,.918),d:scale*lift(.511,.99)});
      }
    }
    return stamp;
  }
  function toeTransfer(a,b) {
    // A shallow broken swipe bridges the short interval between full
    // steps. Its leading edge heads a little past the toe, not straight
    // towards the inside of the other foot. The lifted foot rises early
    // on the longer strides; debris then travels farther than the track.
    const start=a.len*.5+.051;
    const x=a.x+a.fwdX*start,z=a.z+a.fwdZ*start;
    const end=b.len*.5+.039;
    const dx=b.x-b.fwdX*end-x,dz=b.z-b.fwdZ*end-z;
    const length=Math.hypot(dx,dz);
    if(length<.094||length>.725)return;
    const r=dice(a.seed+130485);
    const extent=length*r(.693,1.12);
    const load=(.814+.186*a.rake)*r(.526,1.179)*a.density;
    const swing=(r(.017,.064)+a.fracture.skid)*a.side;
    const arc={x,z,fx:dx/length,fz:dz/length,extent,load,swing,
      breadth:r(.056,.104),seed:r.i(484,900179)};
    const half=.5*extent;
    L.swipes.add(arc,x+arc.fx*half,z+arc.fz*half,
      .356+Math.abs(arc.fx)*half,.356+Math.abs(arc.fz)*half);
    const count=r.i(3,10);
    const leeward=r()>.67?-1:1;
    const landing=r(.341,.92);
    for(let i=0;i<count;i++) {
      const t=clamp(landing+r(-.178,.213),.197,1.044);
      const throwSide=leeward*r(.022,.097)*(1.+.31*t);
      const u=4*swing*t*(1-t)+throwSide;
      const v=t*extent;
      const radius=r(.004,.015)*load*(1.-.4*t);
      L.kickings.push({
        source:'fresh',x:x-arc.fz*u+arc.fx*v,z:z+arc.fx*u+arc.fz*v,
        seed:r.i(74,89175),yaw:Math.atan2(arc.fx,-arc.fz)+r(-.31,.71),
        w:radius*r(.739,1.231),h:radius*r(.471,.911),d:radius*r(.877,1.629)
      });
    }
  }
  function priorTraveller(r) {
    let z=12.72, which=1;
    let previous=null;
    while (z>= -49) {
      const old=smooth(-17.4,-11,z);
      const fade=smooth(-33,-44,z);
      // The packed way narrows the gait. In undisturbed snow the traveller
      // deliberately widens the stance and steps across each older trough.
      const through=smooth(-15,-21,z);
      const offset=which*r(.062+.062*through,.094+.057*through);
      const path=L.path(z);
      const theta=Math.atan2(L.path(z-.21)-L.path(z+.21),.42);
      const x=path+offset+r(-.018,.021)+.023*Math.sin(1.1*z)-.173*through;
      const angle=theta+which*r(.033,.29+.102*through)+r(-.076,.079);
      const settled=smooth(-20,-14,z)*smooth(-8,-14,z);
      const drifting=smooth(-25.9,-31.3,z);
      const fill=clamp(old*r(.51,.84)+fade*.23+r(.026,.135)+.19*settled+.286*drifting,0,.86);
      const type=old>.38 ? 'worn' : 'fresh';
      if (L.distance(x,z)>.65 && L.clearOfHouse(x,z,.1)) {
        const here=boot(x,z,angle,which,fill,r,type);
        if(previous && z< -10.79 && z> -25.9)toeTransfer(previous,here);
        previous=here;
      } else previous=null;
      z-=r(.507,.633)+.193*smooth(-17.2,-19.71,z)*smooth(-29.7,-25.36,z);
      which=-which;
    }
  }
  function packedLane(r) {
    for (let pass=0;pass<3;pass++) {
      let z=13+r(0,1.4), which=r()>.5 ? 1 : -1;
      const span=r(.255,.365)*(pass===0 ? -1 : 1);
      while (z> -13.6) {
        const x=L.path(z)+span+.067*Math.sin(.887*z+pass)+which*r(.057,.098);
        const theta=Math.atan2(L.path(z-.29)-L.path(z+.29),.58);
        if (r()>.09) boot(x,z,theta+which*r(.05,.27),which,r(.68,.879),r,'worn');
        z-=r(.39,.64);
        which=-which;
      }
    }
    // A fainter fork into the red house's entrance, interrupted at the lane.
    let last=null;
    for (let i=0;i<8;i++) {
      const t=(i+.13)/8;
      const x=mix(1.44,-2.03,t),z=-9.63-2.18*t;
      if (last && L.clearOfHouse(x,z,.03))
        boot(x,z,Math.atan2(x-last.x,last.z-z),(i%2)*2-1,r(.6,.81),r,'worn');
      last={x,z};
    }
  }
  function winterPassage(r) {
    // One older walk strays out of the cart rut to avoid the lowest branches
    // on the west side. Much of the lee side has filled in. The next person
    // breaks the old crust with the inside edge of the boot in places.
    let z=-10.136,which=-1;
    while(z> -21.884) {
      const step=smooth(-11.416,-15.667,z);
      const depth=smooth(-21.884,-17.09,z);
      const reach=.537-.276*step+.069*Math.sin(.766*z+.69);
      const x=L.path(z)-reach+which*r(.083,.128)+r(-.043,.031);
      const angle=Math.atan2(L.path(z-.26)-L.path(z+.26),.52);
      const wear=.963-depth*r(.229,.518)*(.47+.53*step);
      if(L.distance(x,z)>.5&&L.clearOfHouse(x,z,.085))
        boot(x,z,angle+which*r(.139,.293)+r(-.113,.184),which,wear,r,'worn');
      z-=r(.478,.631);
      which=-which;
    }
    // A few spatters of dry snow fall from the tread into the toe channel.
    // The tallest pile sits to the outside of the arc at release; the last
    // two tiny fragments can be partly buried in the softer leading edge.
    for(const q of L.steps.items) {
      if(q.source!=='fresh'||q.density<.411)continue;
      const debris=dice(q.seed*3+793);
      const feet=debris.i(1,5);
      const tangent=debris(-.24,.49);
      for(let k=0;k<feet;k++) {
        const progress=(k+debris(.113,.827))/feet;
        const drag=.109*progress+.012;
        const u=(.011+tangent*drag+debris(-.037,.029))*q.side;
        const v=q.len*.5+drag;
        const radius=debris(.0037,.0147)*q.density*(1.23-.51*progress);
        L.kickings.push({
          source:q.source,seed:debris.i(103,753031),yaw:debris(-3.14,3.14),
          x:q.x+u*-q.fwdZ+v*q.fwdX,z:q.z+u*q.fwdX+v*q.fwdZ,
          w:radius*debris(.71,1.47),h:radius*debris(.51,1.13),d:radius*debris(.79,1.64)
        });
      }
    }
  }
  function crosswindPass(r) {
    // Across the preceding week's bent tracks, a walker came down from
    // the old porch to the water. A fading arc of outside heel strikes
    // survives the snow that filled most of the holes, especially the
    // sheltered one beside the willow. No intersection with the sled.
    let last=null;
    for(let i=0;i<15;i++) {
      const u=i/14;
      const x=-3.747+6.903*u+.41*Math.sin(u*3.6);
      const z=-19.574+2.13*u+.587*Math.sin(u*3.76)-.77*u*u;
      const side=i%2?1:-1;
      if(last) {
        const heading=Math.atan2(x-last.x,last.z-z);
        const east=x+.127*side*Math.cos(heading);
        const north=z+.127*side*Math.sin(heading);
        const cover=.789+.078*noise(x*2.1,z,1489)+r(-.073,.075);
        if(L.distance(east,north)>.741&&L.clearOfHouse(east,north,.11))
          boot(east,north,heading+side*r(.064,.173),side,cover,r,'worn');
      }
      last={x,z};
    }
  }
  function dismount(r) {
    // A step off the right running board, a wide arc round the churned
    // turnaround, then a shorter stride to pass the exposed first tread.
    // The last planted toe stops on the snow, one riser before the door.
    const s=N.sled, h=Built.part('steps');
    const start=L.trenchPoint(.094,.986);
    const reach=h.w*.5+1.91+.313*2+.327;
    const c=Math.cos(h.yaw),b=Math.sin(h.yaw);
    const footX=h.x+reach*c+.5*b,footZ=h.z-reach*b+.5*c;
    const poses=[
      [start.x,start.z,-1.296],
      [s.x-1.384,s.z-.223,-1.469],
      [s.x-1.846,s.z-.656,-.798],
      [s.x-2.471,s.z-.853,-.863],
      [s.x-2.504,s.z-1.416,-.176],
      [s.x-2.86,s.z-1.918,-.141],
      [s.x-2.497,s.z-2.421,.232],
      [footX-.204,footZ+1.575,.12],
      [footX+.262,footZ+1.126,.481],
      [footX+.292,footZ+.594,-.037],
      [footX+.492,footZ+.139,-.59],
      [footX,footZ,-Math.PI/2-h.yaw]
    ];
    for(let i=0;i<poses.length;i++) {
      const [x,z,heading]=poses[i];
      const side=i%2? -1:1;
      const fill=r(.023,.117)*(i===0?.59:1);
      const foot=boot(x,z,heading,side,fill,r,'driver');
      foot.depth*=i===0?1.508:i===4||i===9?1.347:1.173;
      foot.lift.force*=i===poses.length-1?.316:.687;
    }
  }
  function ptarmigan(r,x,z,heading,n) {
    // A short, slightly wandering pair of runs. Each track is one main pad
    // and three diverging toes. Its mass does not excavate the entire powder.
    for (let i=0;i<n;i++) {
      const side=(i%2)*2-1;
      const X=x+Math.cos(heading)*.032*side, Z=z+Math.sin(heading)*.032*side;
      const angle=heading+side*.17+r(-.11,.11);
      L.steps.add({type:'bird',x:X,z:Z,fwdX:Math.sin(angle),fwdZ:-Math.cos(angle),
        depth:r(.013,.036)},X,Z,.112);
      heading+=r(-.075,.069);
      const advance=r(.119,.194);
      x+=advance*Math.sin(heading);
      z-=advance*Math.cos(heading);
    }
  }
  function setTrail() {
    L.steps=new L.Stamps(.5);
    L.swipes=new L.Stamps(.5);
    L.kickings=[];
    priorTraveller(dice(42517));
    packedLane(dice(10374));
    winterPassage(dice(79174));
    crosswindPass(dice(21643));
    dismount(dice(9269));
    ptarmigan(dice(807),-.48,-4.3,1.26,19);
    ptarmigan(dice(202),3.59,-23.87,-1.14,7);
    ptarmigan(dice(613),-3.2,12.61,.74,15);
  }
  function birdPad(u,v,f) {
    const center=Math.hypot(u,v+.012)-.0195;
    const sway=Math.abs(u);
    const toes=Math.min(
      roundedRect(sway-.001,Math.abs(v-.023)-.019,.006),
      roundedRect(Math.abs(sway*.766-v*.643)-.001,Math.abs(sway*.643+v*.766-.024)-.022,.006)
    );
    const heel=roundedRect(sway,Math.abs(v+.032)-.009,.0055);
    return Math.min(center,toes,heel);
  }
  function tread(u,v,foot) {
    // Four gripping shoulders, a central broken spine and recessed rows that
    // change orientation at the instep. This varies geometric Y, not UV relief.
    const radial=Math.abs(u), w=foot.width*.5;
    const outer=Math.abs(radial-w*.74);
    const heel=1-smooth(-.094,-.058,v), toe=smooth(.07,.126,v);
    const phase=v+radial*mix(-.43,.58,heel)+toe*.011;
    const pitch=.0365;
    const a=Math.abs(phase-pitch*Math.floor(phase/pitch+.5));
    const wing=smooth(.016,.008,a)*smooth(.019,.007,outer);
    const b=Math.abs(phase+.009-pitch*Math.floor((phase+.009)/pitch+.5));
    const arrow=smooth(.015,.005,b)*smooth(w*.63,w*.49,radial);
    const spine=smooth(.008,.002,radial);
    const tread=Math.max(wing,arrow*(1-.5*spine));
    const heelSlot=smooth(.009,.002,Math.abs(v+.105))*smooth(w*.88,w*.75,radial);
    return clamp(tread-.33*heelSlot,0,1);
  }
  function peelForefoot(foot,U,run,span,coarse,chips) {
    // The boot rolls forward on the last two bars. It wedges a slab
    // ahead of the toe, leaving a shallower, oblique continuation of the
    // opening. This changes the wall only; the actual lug field stops at
    // the toe. Rake and the direction of crack propagation need not agree.
    const f=foot.lift;
    const travel=clamp(run,0,.184);
    const lateral=U-travel*f.skew+.004*coarse+.0027*chips;
    const breadth=span+.119*travel+.009*coarse;
    const front=run-f.distance*f.force-lateral*f.blade+.008*coarse+.0041*chips;
    const flank=Math.abs(lateral)-breadth;
    const plane=roundedRect(flank+.019,front+.019,.019);
    const neck=smooth(-.099,.019,run)*smooth(.236,.184,run);
    const weight=neck*f.force*smooth(.214,.14,Math.abs(U));
    const dish=smooth(.044,-.016,plane);
    const face=smooth(.049,.007,Math.abs(plane-.034));
    const ramp=smooth(-.027,.146,run+f.tilt*lateral);
    const notch=smooth(.062,.014,Math.abs(front-.021));
    const folded=face*(.53+.47*notch);
    const cut=weight*dish*(.97-.603*ramp);
    const curl=weight*folded*(f.rim+.013+.009*coarse+.003*chips);
    return {cut,curl};
  }
  function sole(u,v,foot,x,z,d) {
    const toe=smooth(-.03,.108,v);
    const heel=1-smooth(-.11,-.055,v);
    const inspring=.012*smooth(.059,.012,Math.abs(v+.039))*smooth(.004,.048,-u*foot.side);
    const halfWidth=foot.width*(.5+.03*toe-.027*heel)-inspring;
    const U=u-v*foot.toeBias-.0045*foot.side*toe;
    const fore=v-.007*toe;
    const round=.034+.018*toe;
    const soleEdge=roundedRect(Math.abs(U)-halfWidth+round,Math.abs(fore)-.5*foot.len+round,round);
    const run=v-.5*foot.len;
    const pry=foot.lift.force>0&&run>-.099;
    if (soleEdge>(pry?.267:.178)) return 0;
    const fractures=noise(x*29.1,z*31.2,foot.seed);
    const coarse=noise(x*9.86,z*11.17,foot.seed+8);
    const rubble=noise(x*56,z*48,foot.seed+5713);
    const fill=foot.fill;
    const brokenness=fractures*.42+coarse*.58;
    const drift=sat(.54+U*.53/halfWidth+.22*coarse);
    const lateral=1.0+.111*U*foot.side/halfWidth;
    const shed=smooth(-.051,.08,U*foot.side+.029*coarse-.024*fractures);
    const fault=foot.fracture;
    const inside=smooth(-.019,.067,-U*foot.side);
    const strike=v-fault.v+fault.bias*coarse+.017*fractures+.008*rubble;
    const window=smooth(fault.span,.017,Math.abs(strike));
    const reach=fault.strike*window*foot.density;
    const snap=smooth(.128,.035,Math.abs(U))*inside*reach;
    const detachment=inside*reach*(.792+.187*coarse+.107*rubble);
    // A sloping crack starts in one side of the crust. A plate tips
    // inwards there, interrupting the lip and leaving a rubble ramp
    // against one portion of the scoured wall. The far side stays steep.
    const split=foot.failure;
    const offset=split.dir*U-halfWidth;
    const fibre=v-split.run+split.tilt*offset+.013*fractures+.021*coarse;
    const span=smooth(split.span,.012,Math.abs(fibre));
    const flank=smooth(-.081,-.017,offset)*smooth(.171,.107,offset);
    const chute=span*flank*split.give;
    const crust=split.weight*sat(.737+.297*drift-.273*chute+.073*brokenness);
    const shellWidth=(.059+.015*toe+.012*heel+.027*fill+.024*drift+.008*shed)*
      lateral*(1.-.287*crust)+.022*chute;
    const outward=smooth(-.071,.042,U*foot.side+.008*coarse);
    const flare=foot.lift.entrance*foot.lift.force*heel*(.379+.621*outward);
    const wallWidth=shellWidth+detachment*.031+flare;
    // The bed is clean where the boot sheared through the top crust. A little
    // farther up, voids and slump widen the impact, especially on toe release.
    const ramp=smooth(-.019,wallWidth,soleEdge);
    const edge=soleEdge+ramp*(.014*coarse+.006*fractures+.0024*rubble
      -detachment*(.014+.003*rubble));
    const attack=smooth(-.061,.069,v);
    const pried=pry?peelForefoot(foot,U,run,halfWidth,coarse,fractures):null;
    const open=pried?pried.cut:0;
    const pocket=Math.max(1-smooth(-.006-fill*.028,wallWidth,edge),open);
    const bed=1-smooth(-.011,.006+fill*.016,edge);
    const wall=sat(pocket-bed);
    const chevron=tread(U,fore,foot);
    const heelPitch=foot.pitch*(1-attack)+foot.roll*U/halfWidth;
    // Downward travel of the heel packs the bed first. At the toe the boot
    // rolls, drags and lets a portion of displaced powder fall back down.
    const heelStrike=heel*(1+.082*coarse+.106*foot.side*U/halfWidth);
    const sinking=split.fall*(.92+.079*heelStrike+.043*coarse-.116*toe);
    const compression=foot.depth*(.8+.249*heelStrike-.045*toe)+heelPitch*foot.density+sinking;
    const soleY=-compression*pocket;
    const preserved=smooth(-.56,.613,coarse+.273*fractures+.381*heel);
    const indentation=(.0049-.0097*chevron+.0021*fractures)*bed*sq(foot.density)*
      (.589+.411*preserved);
    const fallen=.003+.013*smooth(-.53,.57,coarse+.569*fractures);
    const ledge=smooth(.03,.683,wall)*smooth(1.25,.614,wall);
    const fallenEdge=fallen*ledge*(1-.511*shed)*(.41+.59*toe);
    const sideBreak=wall*(.004*fractures+.0027*rubble+.009*coarse)*foot.density+
      fallenEdge*foot.density;
    const band=(edge-wallWidth*.915)/(.052+.017*brokenness);
    const roll=1-smooth(.02,1.18,Math.abs(band));
    // The outside of the heel rolls powder into a broken collar. A softer
    // inner wall sheds grains back into the toe instead of making a torus.
    const load=sat(.53+.41*U*foot.side/halfWidth+.41*heel-.18*toe);
    const cuff=noise(x*5.47+v*1.88,z*4.18-U*2.86,foot.seed+197);
    const protrusion=smooth(.16,.79,cuff+.27*coarse);
    const slump=smooth(-.046,-.693,cuff-.39*fractures);
    const folded=.009*smooth(.12,.74,coarse+.462*fractures)*(.671+.329*heel);
    const ridge=roll*(.012+.013*brokenness+.006*rubble+.011*heel+folded+.169*sinking)*
      (.231+.871*load)*Math.pow(foot.density,1.3)*(.891+.311*protrusion-.639*slump);
    const avalanche=smooth(.017,.064,edge)*smooth(.157,.086,edge);
    const spill=avalanche*.0118*smooth(.08,.68,coarse+.271*fractures)*drift*foot.density;
    // Short, oblique forefoot drag, not a symmetrical trench at both ends.
    const kick=smooth(-.004,.049,run)*smooth(.135,.061,run);
    const channel=smooth(.061,.025,Math.abs(u-.22*run*foot.side));
    const dragged=kick*channel*.026*foot.rake*foot.density*(1.-.627*split.weight);
    const dredged=kick*(1-channel)*smooth(.125,.063,Math.abs(u))*foot.density*.017;
    // Transient pressure-melt at the heel collects in the open part of the
    // instep. A broken rivulet crosses the adjacent webs of the tread. The
    // colder toe has no source for its own continuous reflecting sheet.
    const neck=(U+.006*foot.side+.0097*fractures)/halfWidth;
    const runnel=(v+.044+.014*coarse-.013*neck)/(.108+.017*shed);
    const meniscus=smooth(1.22,.471,sq(neck*.87)+sq(runnel));
    const breakage=.53*fractures+.317*coarse+.147*rubble;
    const under=smooth(-.052,-.118,v);
    const polish=sat(.092+.557*heelStrike+.86*meniscus+.073*shed+.19*breakage);
    const heelFilm=polish*(.862+.138*chevron)*(1-.177*under);
    d.pack=Math.max(d.pack,sat((bed*(.612+.276*polish)+wall*.21+.068*pocket)*foot.density));
    d.cavity=Math.max(d.cavity,sat((.617*pocket+.156*wall+.046*chevron*bed)*foot.density));
    d.wet=Math.max(d.wet,bed*(.047+.917*heelFilm)*foot.density);
    d.wind*=1-.94*pocket;
    // Fractured pieces are displaced down the slope. Break the projecting
    // edge in the same section and partially occlude the compacted toe.
    const fracture=smooth(.19,.88,detachment+.433*snap);
    const bank=smooth(.109,.019,Math.abs(edge-.029))*(.711+.243*coarse+.197*fractures);
    const deposit=fracture*bank*(.009+.009*foot.density+.003*rubble);
    const subsidence=.0066*slump*heel*wall*foot.density+.008*roll*fracture;
    const skirt=(.641+.239*protrusion+.236*brokenness);
    const slip=smooth(.018,.091,run)*smooth(.167,.111,run);
    const torn=slip*smooth(.131,.024,Math.abs(u-fault.toeShear*run));
    const broken=torn*smooth(-.32,.62,coarse+.631*fractures-.21*rubble);
    const backfill=broken*(.007+.008*fractures+.009*teethDeposit(foot,v,u));
    const slide=(edge+.021*coarse+.009*rubble+.004*fractures)/(.047+.029*split.give);
    const apron=smooth(1.19,.073,Math.abs(slide+.164));
    const scarp=smooth(.753,.183,Math.abs(slide-1.063));
    const rubbleFace=smooth(.316,.761,rubble-.374*fractures+.71*coarse);
    const scoop=chute*scarp*(.013+.006*fractures+.181*sinking);
    const fallenSlab=chute*apron*(split.throw+.023*rubbleFace+.013*brokenness);
    // The rear corner brushes the surface before reaching the bed.
    // Individual cleats trace discontinuous scores inside the fan, not
    // a second complete outline around the heel.
    const arrive=-v-.5*foot.len;
    const width=halfWidth*(.93+.141*foot.side+.273*brokenness)+split.spread*Math.max(arrive,0);
    const angle=(U+split.roll*arrive+.017*coarse)*foot.side;
    const heelFan=smooth(split.claw,.021,arrive)*smooth(.001,.038,arrive)*
      smooth(width,.012,Math.abs(angle+.023))*sq(foot.density);
    const flute=(angle+.074*coarse*arrive+.008*fractures)/.039;
    const bar=smooth(.441,.079,Math.abs(flute-Math.floor(flute+.5)));
    const clear=smooth(-.41,.76,fractures+.51*coarse-.17*rubble);
    const scrape=heelFan*(.014+.021*bar)*(.24+.76*clear);
    const grit=heelFan*(1.-bar)*(.004+.018*rubbleFace);
    const veil=sat(chute*apron*1.129);
    d.pack*=1.-.48*fracture*bank;
    d.wet*=1.-.77*fracture*bank;
    d.pack=Math.max(.41*heelFan,d.pack*(1.-.591*veil));
    d.wet*=1.-.89*veil;
    d.cavity=Math.max(d.cavity,.218*heelFan*bar);
    d.cavity*=1.-.24*veil;
    // The advancing toe pushes through an existing collar before
    // depositing a new one. The fragments of the old rib remain either
    // side of the wider mouth, not as a bar across its open centre.
    const collapse=smooth(.063,.73,open);
    const rollOff=ridge*(1-.85*fracture)*(1-.97*chute)*(1.-collapse);
    return soleY+indentation+sideBreak-subsidence+rollOff+(pried?pried.curl:0)
      +fallenSlab-scoop+grit-scrape
      +deposit+spill-dragged*(1-.73*broken)+dredged*skirt*(1-.71*broken)
      +foot.density*backfill;
  }
  function teethDeposit(foot,v,u) {
    const rake=(u-.21*foot.side*v)*29.3;
    const step=Math.abs(rake-Math.floor(rake+.5));
    return smooth(.42,.13,step)*smooth(.149,.189,v);
  }
  function swipeRelief(x,z,d) {
    const arcs=L.swipes.at(x,z);
    let relief=0;
    for(const arc of arcs) {
      const rx=x-arc.x,rz=z-arc.z;
      const t=(rx*arc.fx+rz*arc.fz)/arc.extent;
      if(t<=0||t>=1)continue;
      const side=-rx*arc.fz+rz*arc.fx-4*arc.swing*t*(1.-t);
      if(Math.abs(side)>.227)continue;
      const wind=noise(x*12.174-z*7.671,x*6.441+z*9.187,arc.seed);
      const grains=noise(x*32.734+z*16.1,z*29.37-x*16.043,arc.seed+109);
      const tip=smooth(.0,.237,t)*smooth(1.,.479,t)*arc.load;
      const blank=smooth(-.427,.236,wind+.414*grains+.193*(1.-t));
      const centre=Math.abs(side+.008*wind+.004*grains);
      const swipe=smooth(arc.breadth+.033*wind,.014,centre);
      const shoulder=smooth(.052,.013,Math.abs(centre-arc.breadth-.012*wind));
      const spill=smooth(.079,.781,grains+.331*wind)*shoulder;
      const cut=tip*swipe*(.28+.72*blank);
      d.pack=Math.max(d.pack,.236*cut);
      d.cavity=Math.max(d.cavity,.079*cut);
      relief+=tip*(.014*spill+.005*shoulder*(1.-blank))-
        cut*(.013+.007*wind+.004*grains);
    }
    return relief;
  }
  function stepRelief(x,z,d) {
    let deepest=0, maximum=0;
    const items=L.steps.at(x,z);
    for (let i=0;i<items.length;i++) {
      const f=items[i], a=x-f.x, b=z-f.z;
      if(__STAGE__&&L.noTrench&&f.source==='driver')continue;
      const u=-a*f.fwdZ+b*f.fwdX, v=a*f.fwdX+b*f.fwdZ;
      if (Math.abs(u)>.262 || Math.abs(v)>.414) continue;
      if (f.type==='bird') {
        const j=birdPad(u,v);
        if (j>.021) continue;
        const depression=smooth(.008,-.003,j);
        deepest=Math.min(deepest,-f.depth*depression);
        maximum=Math.max(maximum,.004*smooth(.015,.002,Math.abs(j-.008)));
        d.cavity=Math.max(d.cavity,depression*.41);
        d.pack=Math.max(d.pack,depression*.19);
      } else {
        const h=sole(u,v,f,x,z,d);
        deepest=Math.min(deepest,h);
        maximum=Math.max(maximum,h);
      }
    }
    const swept=z> -26.4&&z< -9.84?swipeRelief(x,z,d):0;
    return deepest+(maximum+swept)*smooth(-.034,0,deepest);
  }
  function settle(e,contact,seat) {
    // Unsupported powder on a steep cut breaks free and rolls down to a
    // ledge. A wing of heavier, wetter pieces stops sooner, depending on
    // size and how far into the slush it sank. Follow the actual displaced
    // surface, not the differentiable design field or an ideal boot shape.
    let x=e.x,z=e.z,ground=contact;
    const start=ground.y;
    const material=dice(e.seed+7451);
    const friction=material(.481,.823)+.153*sat(e.h/.024);
    const jump=clamp(.31*Math.min(e.w,e.d)+.002,.0033,.0074);
    let path=0;
    if(e.source&&e.source!=='worn') {
      for(let i=0;i<27;i++) {
        const slope=Math.hypot(ground.dx,ground.dz);
        if(slope<=friction||path>.108)break;
        const yaw=.291*material(-1,1);
        const a=x-jump*(ground.dx-ground.dz*yaw)/slope;
        const b=z-jump*(ground.dz+ground.dx*yaw)/slope;
        const next=seat(a,b);
        if(next.y>=ground.y-.00019)break;
        path+=jump;
        x=a;z=b;ground=next;
      }
    }
    return {x,z,ground,descent:start-ground.y,path};
  }
  // A broken piece contains a glazed compressed core and the more loosely
  // packed material dragged off with it. The buried half is flattened. The
  // exposed rim breaks up into ridges, an occasional split, and finer ejecta.
  function snowChip(g,e,contact,seat,large) {
    const {x,z,ground,descent}=settle(e,contact,seat);
    const {w,h,d,yaw,seed}=e;
    const r=dice(seed+33812);
    const n=large?15:9,m=large?8:6;
    const cy=Math.cos(yaw),sy=Math.sin(yaw);
    const twist=r(-.47,.26),tilt=r(-.24,.39);
    const skirt=r(-.241,.196),press=r(.67,.937);
    const split=r(.37,1.6),cut=r(.086,.313);
    const grain=r(.117,.31);
    // A rigid rotation takes the undeformed local +Y to the substrate
    // normal. A vertical shear would overhang the face like a square peg.
    const scale=1/Math.hypot(1,ground.dx,ground.dz);
    const nx=-ground.dx*scale,nz=-ground.dz*scale;
    const inv=1/(1+scale);
    const contactData={};
    L.surface(x,z,contactData);
    const rubble=smooth(.016,.117,descent);
    const depth=sat(contactData.cavity+.21*rubble);
    const pack=sat(.073+.114*rubble+.311*contactData.pack);
    const wet=contactData.wet*(.137+.159*rubble);
    const crust=.211+.73*contactData.wind;
    let before;
    for(let j=0;j<=m;j++) {
      const t=j/m,arc=Math.PI*(t-.5);
      const radius=Math.pow(Math.max(.001,Math.cos(arc)),press);
      const rise=Math.sin(arc);
      const center=.234*rise+.18*sq(rise);
      const row=g.count;
      for(let i=0;i<n;i++) {
        const a=TAU*i/n+t*twist;
        const u=Math.cos(a)*radius,v=-Math.sin(a)*radius;
        const out=noise(u*2.364+.837*t,v*2.71,seed);
        const edge=.108*Math.sin(4*a+split+1.2*t)*radius;
        const seam=smooth(.37,.023,Math.abs(u+v*.41-skirt))*smooth(.31,.91,t);
        const far=1+grain*out+edge-.32*cut*seam;
        const X=(u*far+tilt*center)*w,Z=(v*far+skirt*rise)*d;
        const crack=seam*cut*1.64;
        const loft=rise*(1+.167*out)+.19*tilt*u+.104*edge-crack;
        const rx=X*cy+Z*sy,rz=Z*cy-X*sy;
        const stand=h*(loft-.127-.19*rubble);
        const cross=rx*nx+rz*nz;
        const aX=x+rx+nx*(stand-cross*inv),aZ=z+rz+nz*(stand-cross*inv);
        const y=ground.y+stand*scale-cross;
        const throat=smooth(.71,.063,t),shell=smooth(.123,.839,t);
        const cavity=sat(depth*(1.-.229*shell)+(.178+.119*depth)*throat);
        const polish=sat(pack*(1.-.384*shell)+.083*seam);
        g.vertex(aX,y,aZ,0,0,cavity,polish,wet*(1.-.739*shell),sat(crust+.107*shell));
      }
      if(j)g.strip(before,row,n);
      if(!j||j===m)for(let k=1;k<n-1;k++)g.tri(row,row+k,row+k+1,!j);
      before=row;
    }
    if(!large)return;
    const count=r.i(2,5);
    for(let k=0;k<count;k++) {
      const angle=r(0,TAU),span=r(.918,1.28);
      const X=w*span*Math.cos(angle),Z=d*span*Math.sin(angle);
      const a=x+X*cy+Z*sy,b=z+Z*cy-X*sy;
      const diam=Math.min(w,h,d)*r(.137,.476);
      const at=g.count;
      L.pebble(g,a,seat(a,b).y-.179*diam,b,diam,diam*r(.71,1.18),
        diam*r(.76,1.47),seed+k+73,8,5,angle,.249);
      if(g.q)for(let i=at;i<g.count;i++) {
        const key=i*4;
        g.q[key]=depth*.861+.034;
        g.q[key+1]=pack*.691;
        g.q[key+2]=wet*.492;
        g.q[key+3]=crust;
        g.uv[i*2]=g.uv[i*2+1]=0;
      }
    }
  }
  function scatterSteps(tiles,seat) {
    for (const e of L.kickings) {
      if(__STAGE__&&L.noTrench&&e.source==='driver')continue;
      const contact=seat(e.x,e.z);
      if (contact.y<0) continue;
      const g=tiles.get(e.x,e.z,'crumb',true);
      snowChip(g,e,contact,seat,e.source!=='worn'&&Math.max(e.w,e.d)>.0131);
    }
  }
  Object.assign(L,{setTrail,stepRelief,scatterSteps,snowChip,settle});
})(Land);
