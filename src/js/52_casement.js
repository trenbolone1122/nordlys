// Casements: 1 recessed casing & reveal, 2 architrave and head trim with a
// folded drip cap, 3 splayed timber sill, apron, side horns and cornice, 4 the
// two sashes and three meeting rails, 5 six quarter-inch lights in putty,
// 6 snow all along horizontal projections and the roots of the vertical bars.
// Threshold: 1 stiles, rails and fielded panels, 2 handles and knuckle hinges,
// 3 worn kick strip, 4 threshold, 5 hanging wall lantern. Deck is in 53.
Object.assign(Built, (() => {
  const {stream,keyToSeed,finish}=Built;
  function windowUnit(f,h,r) {
    const center=f.shift(r.x,r.sill+r.h*.5,0);
    const rng=stream(r.seed*374);
    const detailed=h.tier===0;
    const bevel=amount=>detailed?amount:0;
    const dye=stock=>({...stock,seed:keyToSeed(r.seed,++serial),gain:-r.heat});
    let serial=83;
    const half=r.w*.5, height=r.h*.5;
    const casing=()=>dye(h.P.casing), sash=()=>dye(h.P.sash);
    const origin=keyToSeed(r.seed,4);
    if(__STAGE__) f.shop.section='casement:1';
    for(const side of [-1,1]) {
      const C=side*(half+.046);
      center.box('wood',[C,0,.057],[.109,r.h+.087,.076],casing(),bevel(.0043));
      center.box('wood',[side*(half-.006),0,-.004],[.037,r.h,.141],dye(h.P.soffit),bevel(.003));
      center.box('wood',[side*(half-.019),0,.046],[.022,r.h,.092],dye(h.P.reveal),bevel(.0026));
      if(detailed) {
        const reed=center.shift(C+side*.036,0,.097);
        reed.pin('wood',[0,-height,0],[0,height,0],.0067,casing(),7);
        reed.box('wood',[-side*.022,0,0],[.011,r.h,.009],casing(),.003);
      }
    }
    const H=height;
    if(__STAGE__) f.shop.section='casement:2';
    center.box('wood',[0,H+.034,.06],[r.w+.215,.098,.09],casing(),bevel(.0038));
    center.box('wood',[0,H+.096,.084],[r.w+.273,.036,.144],dye(h.P.trim),bevel(.0062));
    const drip=center.shift(0,H+.114,.091).pitch(.128);
    drip.box('iron',[0,0,0],[r.w+.303,.009,.193],h.P.iron,bevel(.0023));
    drip.box('iron',[0,-.012,.092],[r.w+.303,.025,.009],h.P.iron,bevel(.0017));
    if(detailed)
      center.box('wood',[0,H+.068,.108],[r.w+.241,.019,.065],casing(),.0034);
    if(__STAGE__) f.shop.section='casement:3';
    const apron=casing();
    center.box('wood',[0,-H-.084,.055],[r.w+.142,.097,.075],apron,bevel(.0037));
    center.box('wood',[0,-H-.125,.082],[r.w+.086,.032,.059],apron,bevel(.0041));
    const nose=r.nose??.171;
    const end=nose-.205,cut=Math.max(.0,-end);
    center.shift(0,-H-.026,.07+.5*end).pitch(.121)
      .box('wood',[0,0,0],[r.w+.284-1.41*cut,.065-.29*cut,.271+end],dye(h.P.trim),bevel(.0046));
    for(const side of [-1,1]) {
      const horn=center.shift((half+.036)*side,-H-.063,.114+end*.64);
      horn.box('wood',[0,-.014,0],[.064,.085,.08],casing(),bevel(.0055));
      if(detailed) horn.pitch(-.53).box('wood',[0,-.04,0],[.058,.106,.043],casing(),.0041);
    }
    if(__STAGE__) f.shop.section='casement:4';
    // The front of the glass is 16 mm forward of the stud plane. Bars stand
    // well proud of this surface; their sides and shadow lines are real.
    const innerW=r.w-.116,innerH=r.h-.116;
    const liteW=(innerW-.039)/2,liteH=(innerH-2*.034)/3;
    const railZ=.027;
    for(const sg of [-1,1]) {
      center.box('wood',[sg*(half-.035),0,railZ],[.046,r.h-.014,.073],sash(),bevel(.004));
      center.box('wood',[0,sg*(height-.035),railZ],[innerW,.046,.073],sash(),bevel(.004));
      const y=sg*(liteH+.034)/2;
      center.box('wood',[0,y,.031],[innerW,.034,.048],sash(),bevel(.0037));
      if(detailed) {
        center.box('wood',[0,y,.056],[innerW,.015,.0084],sash(),.0019);
        const pivot=center.shift(sg*(half-.011),sg*(height-.128),.074);
        pivot.pin('iron',[0,-.041,0],[0,.041,0],.0098,h.P.iron,8);
        pivot.pin('iron',[0,-.054,0],[0,.054,0],.0056,h.P.brass,7);
        pivot.box('iron',[-sg*.018,0,-.011],[.031,.077,.005],h.P.iron,.0012);
      }
    }
    center.box('wood',[0,0,.032],[.039,innerH,.052],sash(),bevel(.0038));
    if(detailed) center.box('wood',[0,0,.057],[.018,innerH,.009],sash(),.0019);
    if(__STAGE__) f.shop.section='casement:5';
    // The little weaving room uses a milk-glass task shade; older paraffin
    // shades in the gate lodge and porch house have an amber reflector.
    const ivory=[0xffcc87,0xffe3a9,0xffd191,0xffce99,0xffdfa2];
    const copper=[0xffb672,0xffc484,0xffbd75,0xfaca87,0xffcb83];
    const sample=(r.seed*23+Math.round(origin*37))%5;
    const source=h.id==='low'?(r.channel===0?0xffecd7:0xffdcc4):h.id==='gate'?0xffc47a:
      h.id==='garnet'||h.id==='lantern'&&r.level>0?copper[sample]:ivory[sample];
    // Each six-light assembly shares a room, including its dressing.
    // Leave the low bits of the stock role to the individual glass.
    const dressing=r.dressing==='counter'?1:r.dressing==='muslin'?2:
      r.dressing==='pendant'?3:r.dressing==='cyclamen'?4:0;
    for(let j=0;j<3;j++) {
      for(let k=0;k<2;k++) {
        const x=(k-.5)*(liteW+.039),y=(j-1)*(liteH+.034);
        const light=finish(source,8*dressing+j*2+k,innerW,innerH,r.heat,origin);
        center.box('window',[x,y,.0105],[liteW+.0007,liteH+.0007,.011],light);
      }
    }
    if(__STAGE__) f.shop.section='casement:6';
    const less=h.tier>0;
    const snow=rng(.038,.082)*(h.wind*.72+.69);
    const crest=center.shift(0,-H+.011,.127+.5*end).pitch(.123);
    const wrap=h.tier===1;
    crest.cap([0,0,0],r.w+.29-1.41*cut,.183+end,snow*(1.-2.06*cut),
      {nu:wrap?12:less?5:23,nv:wrap?5:less?2:9,slump:.12,soft:true,returned:wrap});
    drip.cap([0,.003,0],r.w+.329,.184,snow*rng(.87,1.4),
      {nu:wrap?13:less?5:22,nv:wrap?5:less?2:8,soft:true,returned:wrap});
    for(const sg of [-1,1]) {
      const y=sg*(liteH+.034)/2;
      center.cap([0,y+.013,.041],innerW+.013,.043,snow*rng(.176,.285),
        {nu:less?4:17,nv:less?2:6,slump:.19,soft:true,
          height:(sx,sz)=>.64+.29*Math.abs(sx)+.53*Math.exp(-sx*sx*29.)+.069*Math.cos(16.*sx+sz)});
    }
    for(const sign of [-1,1]) {
      const y=-H+.058;
      center.cap([sign*liteW*.5,y-.004,.044],liteW+.043,.056,snow*.31,
        {nu:less?3:11,nv:less?2:6,slump:.156,soft:true});
    }
    Built.windowLight(f,h,r);
  }
  function ward(g,h) {
    // Screwed plate, lever collar and mounting rosette. The lever itself is a
    // formed tube with a swell at its end and an undercut at the turn.
    g.box('iron',[0,-.037,0],[.044,.151,.011],h.P.brass,.005);
    g.pin('iron',[0,0,.004],[0,0,.027],.026,h.P.brass,15,.018);
    g.pin('iron',[0,0,.024],[0,0,.064],.013,h.P.iron,10);
    g.pipe('iron',[[0,0,.042],[-.003,-.002,.061],[-.015,-.003,.07],
      [-.058,.003,.074],[-.091,.001,.072],[-.109,-.004,.068],[-.112,-.009,.063]],
      [.011,.012,.012,.013,.016,.01,.006],h.P.brass,9);
    g.pin('iron',[0,-.074,.005],[0,-.074,.018],.017,h.P.brass,12,.013);
    g.pin('iron',[0,-.074,.016],[0,-.074,.019],.006,h.P.reveal,8,.004);
    if(!h.tier) for(const y of [.027,-.098])
      g.pin('iron',[0,y,.005],[0,y,.008],.0038,h.P.iron,6);
  }
  function fielded(g,h,w,b,seed) {
    const dye={...h.P.door,seed};
    g.box('wood',[0,0,.018],[w+.009,b+.009,.021],dye,.005);
    g.box('wood',[0,0,.027],[w-.055,b-.053,.027],dye,.011);
    if(h.tier===2) return;
    for(const sg of [-1,1]) {
      g.box('wood',[sg*(w-.015)/2,0,.038],[.024,b+.002,.031],dye,.0047);
      g.box('wood',[0,sg*(b-.014)/2,.038],[w-.038,.023,.031],dye,.0054);
      if(h.tier===0) {
        g.box('wood',[sg*(w-.045)/2,0,.033],[.009,b-.058,.017],dye,.003);
        g.box('wood',[0,sg*(b-.046)/2,.033],[w-.056,.009,.017],dye,.003);
      }
    }
  }
  // Doors are assembled by the local joiner from several cutting lists.
  // Each entry is one horizontal rail and the number of panels between this
  // rail and the next. Muntins stop at the rail; no stacked faces running
  // through the rail and no fictitious centre stile across the broad fields.
  function cuttingList(h,r) {
    const shore=h.id==='east-railing';
    const style=h.id==='gate'?1:h.id==='courtyard'?2:h.id==='lantern'?0:
      h.id==='pearl'?3:h.id==='garnet'?4:shore?(r.x>0?1:3):
      (h.seed+Math.floor(r.seed/30))%5;
    const rules=[
      [[.003,.147,2],[.696,.824,2],[1.275,1.388,2],[1.883,1.996]],
      [[.003,.173,2],[.837,.983,1],[1.316,1.413,3],[1.873,1.996]],
      [[.003,.148,1],[.552,.658,2],[.914,1.06,2],[1.871,1.996]],
      [[.003,.164,1],[.624,.715,1],[.957,1.092,1],[1.559,1.642,1],[1.882,1.996]],
      [[.003,.185,3],[.647,.781,1],[1.032,1.154,2],[1.866,1.996]]
    ];
    // Different stock widths, sane clearance for the mortises and the lock.
    const stock=stream(r.seed*1151+41);
    const rails=rules[style].map(([lo,hi,fields],i)=>{
      const allow=i>0&&fields?stock(-.022,.021):0;
      return [lo+allow,hi+allow,fields];
    });
    return {rails,style,stile:stock(.106,.126),muntin:stock(.061,.083)};
  }
  function raisedFields(d,h,r,half,b,color) {
    const {rails,stile,muntin}=cuttingList(h,r);
    const inner=2*(half-stile);
    for(const sg of [-1,1]) {
      const dye={...color(h.P.door),role:sg>0?5.16:5};
      d.box('wood',[sg*(half-stile*.5),1,.031],[stile,2,.055],dye,b);
    }
    for(let i=0;i<rails.length;i++) {
      const [lo,hi,count]=rails[i];
      const rail={...color(h.P.door),role:i===1?5.23:5};
      d.box('wood',[0,.5*(lo+hi),.031],[inner,hi-lo,.055],rail,b);
      if(!count)break;
      const rise=rails[i+1][0]-hi,mid=hi+.5*rise;
      const bar=count===3?.714*muntin:muntin;
      const opening=(inner-(count-1)*bar)/count;
      for(let k=0;k<count;k++) {
        const x=-inner*.5+opening*.5+k*(opening+bar);
        fielded(d.shift(x,mid,0),h,opening,rise,keyToSeed(r.seed,73+i*9+k));
        if(k+1<count)
          d.box('wood',[x+(opening+bar)*.5,mid,.03],[bar,rise,.051],color(h.P.door),b);
      }
    }
  }
  // A worn ring pivots through two eyes; the lower face of the ring lands
  // against a proud anvil. The upper fixing goes through a cross rail rather
  // than the thin field. Both screws and the pivot carry peened ends.
  function ringPull(d,h,r) {
    const {rails,style}=cuttingList(h,r);
    if(h.tier!==0||style===0||style===2)return;
    const Y=(rails[2][0]+rails[2][1])*.5;
    const g=d.shift(0,Y,.058);
    const metal=style===4?h.P.iron:h.P.brass;
    const lo=.068,depth=.033;
    g.box('iron',[0,.001,.002],[.084,.071,.009],h.P.iron,.003);
    g.pin('iron',[0,-.136,-.024],[0,-.136,depth-.009],.026,metal,16,.018);
    for(const sg of [-1,1]) {
      g.box('iron',[.022*sg,0,.019],[.011,.026,.036],metal,.0037);
      for(const y of [-.024,.024])
        g.pin('iron',[.029*sg,y,.006],[.029*sg,y,.011],.0049,metal,8,.003);
      g.pin('iron',[.028*sg,0,depth],[.041*sg,0,depth],.009,metal,12,.006);
    }
    g.pin('iron',[-.033,0,depth],[.033,0,depth],.006,h.P.iron,10);
    const points=[],radii=[];
    for(let i=0;i<=34;i++) {
      const theta=i*2*Math.PI/34,t=Math.cos(theta);
      points.push([.044*Math.sin(theta),lo*(t-1),depth+.0012*(1.-t)]);
      radii.push(.0067+.0039*Math.pow(.5-.5*t,4));
    }
    g.pipe('iron',points,radii,metal,10);
  }
  function doorUnit(f,h,r) {
    const face=f.shift(r.x,r.sill,0);
    const deep=h.id==='gate'?.116:h.id==='lantern'?.073:h.kind==='cabin'?.089:.024;
    const d=face.shift(0,0,.012-deep),hw=r.w*.5;
    const detail=h.tier===0;
    const b=detail?.005:0;
    let seq=2001;
    const color=stock=>({...stock,seed:keyToSeed(r.seed,seq++)});
    if(__STAGE__) f.shop.section='porch:1';
    for(const side of [-1,1]) {
      d.box('wood',[side*(hw+.055),1,.017+deep*.5],[.123,2.014,.131+deep],color(h.P.casing),b);
      d.box('wood',[side*(hw+.082),1,.084+deep],[.039,2,.035],color(h.P.trim),b);
      if(deep>.035) {
        const end=d.shift(side*(hw-.007),1,.079+deep*.5);
        end.box('wood',[0,0,0],[.021,1.997,deep],color(h.P.reveal),.003);
        end.box('wood',[side*.011,0,.5*deep],[.023,1.993,.033],color(h.P.strut),.004);
        end.pin('iron',[-.009*side,-.994,-.29*deep],[-.009*side,.994,-.29*deep],.008,h.P.iron,8);
      }
    }
    d.box('wood',[0,2.063,.042+deep*.5],[r.w+.24,.127,.106+deep],color(h.P.casing),b);
    d.box('wood',[0,2.134,.084+deep],[r.w+.327,.042,.131],color(h.P.trim),b);
    d.box('wood',[0,1,-.008],[r.w+.005,2,.039],h.P.reveal);
    const half=(r.w-.009)*.5;
    raisedFields(d,h,r,half,b,color);
    if(__STAGE__) f.shop.section='porch:2';
    ringPull(d,h,r);
    ward(d.shift(half-.061,1.001,.06),h);
    for(const y of [.239,1.111,1.857]) {
      const k=d.shift(-hw,y,.063);
      k.box('iron',[0,0,0],[.087,.082,.011],h.P.iron,.003);
      for(let j=0;j<3;j++) {
        k.pin('iron',[0,-.053+j*.036,.011],[0,-.019+j*.036,.011],.013,h.P.iron,10);
        if(detail) {
          for(const side of [-1,1]) {
            const delta=side*.028,level=(j-1)*.028;
            k.pin('iron',[delta,level,0],[delta,level,.008],.005,h.P.brass,6);
          }
        }
      }
    }
    if(__STAGE__) f.shop.section='porch:3';
    const kick=finish(0x725638,4,.84,h.y+h.base,0,keyToSeed(r.seed,142));
    d.box('iron',[0,.076,.062],[r.w-.063,.109,.009],kick,.003);
    for(const x of [-half+.064,-.131,.131,half-.064])
      d.pin('iron',[x,.074,.065],[x,.074,.071],.005,h.P.brass,7);
    if(__STAGE__) f.shop.section='porch:4';
    d.box('stone',[0,-.046,.055+deep*.5],[r.w+.19,.136,.251+deep],h.P.stone,.016);
    d.box('iron',[0,.018,.133+deep*.5],[r.w+.05,.024,.106+deep],kick,.004);
    for(const x of [-1,1]) d.cap([x*.467,.025,.176+deep],.205,.101,.034,{nu:5,nv:4});
    if(__STAGE__) f.shop.section='porch:5';
    // The wall fixture illuminates the jamb, not just the snow in front.
    const gallery=h.id==='steps',hall=h.id==='lantern';
    const lodge=h.id==='east-railing',fisher=h.id==='east-low';
    const returnLight=lodge&&r.x>0;
    const shed=h.kind==='cabin',quay=h.id==='quay',garnet=h.id==='garnet';
    const left=hall||gallery||fisher||garnet?1:-1;
    // The close gallery and cabin lamps hang clear of the capitals. Their
    // arms sit higher than the low-mounted lamp on the open quay; otherwise
    // the top edge of the blind bisects the panel rather than grazing it.
    const high=gallery?1.811:fisher?1.847:returnLight?1.838:lodge?1.821:quay?1.623:1.775;
    const lp=face.shift(left*(hall?1.281:garnet?.948:.797),high,0);
    const reach=hall?.218:gallery?.234:lodge?.199:fisher?.174:garnet?.136:0;
    lp.box('iron',[0,.018,.075],[.103,.276,.094],h.P.iron,.013);
    lp.pipe('iron',[[0,.071,.092],[0,.163,.159],[0,.204,.231+.51*reach],[0,.224,.308+reach],
      [0,.207,.364+reach],[0,.174,.383+reach]],[.02,.019,.016,.014,.013,.012],h.P.iron,8);
    lp.pipe('iron',[[0,-.085,.095],[0,-.037,.211+.32*reach],[0,.128,.244+.53*reach],[0,.204,.262+.71*reach]],
      .009,h.P.iron,7);
    // Mount the brightest pane across the jamb, not straight out into
    // the wind. Fold an actual brass blind around the two outer cheeks
    // to throw the filament's light along the door. Its vertical axis
    // remains plumb and its photometric frame turns with the shade.
    const gate=h.id==='gate';
    const shield=gallery||shed||hall||gate||quay||garnet||h.id==='upper';
    const bearing=gate?.529:hall?.613:gallery?.659:returnLight?.632:
      lodge?.449:fisher?.741:garnet?.591:quay?.165:shed?.156:.318;
    const g=lp.shift(0,-.021,.383+reach).yaw(-left*bearing);
    const scale=(h.kind==='cabin'?.711:.768);
    const mantle=h.porch==='gable'?1.68:gallery?2.02:returnLight?1.54:lodge?.813:
      fisher?1.412:garnet?1.713:quay?.983:h.porch==='gallery'?1.46:1.19;
    Built.lantern(g,scale,mantle*h.intensity,h.seed+179);
    if(shield) {
      const edge=(u,t)=>{
        const a=(u-.5)*1.473,r=scale*(.146+t*.064);
        return [r*Math.sin(a),scale*(-.157+.317*t),-r*Math.cos(a)];
      };
      g.grid('iron',10,4,edge,h.P.brass,{size:[.19,.228,.005]});
      for(const t of [0,1]) {
        const bend=Array.from({length:11},(_,i)=>edge(i/10,t));
        g.pipe('iron',bend,.0044,h.P.iron,6);
        for(const u of [0,1]) {
          const a=edge(u,t);
          g.pin('iron',a,[a[0],a[1],a[2]-.0064],.0061,h.P.brass,8);
        }
      }
      if(hall||garnet) {
        // On the open cream stoop and the south gallery the lamp faces
        // the street. A sprung brass cheek inside the inboard glass keeps
        // light out of the upstairs room. Its two rolled lips turn toward
        // the burner. These four stops hold it clear of the pane.
        const pane=g.yaw(-left*Math.PI*.5);
        const bend=(u,t)=>{
          const w=.086+.047*t,x=2.*u-1.;
          return [scale*x*w,scale*(-.151+.295*t),scale*(w-.008-.013*x*x)];
        };
        pane.grid('iron',14,3,bend,h.P.brass,{size:[.214,.295,.0024]});
        for(const u of [0,1]) {
          pane.pin('iron',bend(u,0),bend(u,1),.0027,h.P.brass,8);
          for(const t of [.026,.978]) {
            const s=bend(u,t);
            pane.pin('iron',s,[s[0],s[1],s[2]+.017],.0038,h.P.iron,7);
          }
        }
      }
    }
    // Within a covered return the lamp points down the jamb; the
    // opening under the reflector is narrower than on an open porch.
    const power=(hall?4.651:gate?4.21:gallery?5.811:quay?3.627:garnet?5.06:
      returnLight?4.917:lodge?2.431:fisher?3.871:h.id==='upper'?2.196:4.71)*h.intensity**2;
    const dip=returnLight?.581:lodge?.762:fisher?.626:gallery?.75:
      quay?1.41:garnet?.658:hall?.582:gate?.702:h.id==='upper'?1.158:.51;
    const dir=shield?g.normal(0,-dip,1):g.normal();
    const shade=hall?0xffcb89:gallery?0xffb867:returnLight?0xffc579:lodge?0xffd499:
      fisher?0xffcb91:garnet?0xffb263:h.id==='upper'?0xffda98:0xffbd74;
    // There are four tapered panes. On an extended arm the inboard one
    // is clear of the wall plate, almost square to the return through the
    // jamb. It sees the top rail where the far cheek of the brass blind
    // cuts off the forward lobe. Split the existing flux, not the bulb.
    const across=gallery||lodge||fisher?power*(.233+.119*reach/.234):0;
    N.light({kind:'door',p:g.xyz(0,-.034,.031),dir,power:power-across,range:9.6,
      color:shade,width:.207,height:.3});
    if(across>0) {
      const pane=g.xyz(-left*.118*scale,.009*scale,-.006*scale);
      // Inclination of the glass is the rise in half-width divided by
      // the pane height. The shade has a small roll at the folded edge.
      const slope=(.139-.09)/(.164+.165);
      const aim=g.normal(-left,-slope,.024);
      N.light({kind:'door',p:pane,dir:aim,power:across,range:9.6,
        color:shade,width:.222*scale,height:.328*scale});
    }
  }
  return {windowUnit,doorUnit};
})());
