// The five principal forms share a construction grammar but not a fixed mesh.
// Wall zero is the sunward gable; wall one is at local +X overlooking the water.
// Opening coordinates place the actual rough cuts; glass never covers a board.
Object.assign(Built, (() => {
  const {stream,finish,Workshop,keyToSeed,lerp}=Built;
  const swatches={
    red:[0x903c33,0x843331,0x8e3932,0x91302a],
    long:[0x7e2c27,0x83342e,0x80302b],
    grey:[0xaaa79e,0x9caaa9,0xb5b5ad,0x9b9fa4],
    cream:[0xdad0b9,0xe1d1ad,0xd3be95,0xcdbb9d],
    cottage:[0x88908d,0x909695,0x867f72],
    cabin:[0x593728,0x623d2f,0x69422c,0x714630]
  };
  function palette(h,ground) {
    const r=stream(h.seed*2143);
    const log=h.kind==='cabin';
    const white=h.id==='lantern';
    const board=white?0xe4dfca:r.one(swatches[h.kind]);
    // A milk-white zinc second coat over the yellow oil primer. Keep
    // pigment identity separate from the overall colour of a brush run.
    const mineral=white?.16:0;
    const trim=log?r.one([0x775a43,0x95755a,0x8d6b4d]):r.one([0xd6d1c7,0xe2d8c4,0xd3cfc2,0xdcd9cb]);
    const shutter=r.one([0x853e2c,0x955a39,0x714126,0x63362c]);
    const oiled=white?0x8a5334:h.porch==='gable'?0x995727:h.kind==='cream'?0x996035:
      h.id==='steps'?0x83502e:h.id==='east-railing'?0x66533d:
      h.id==='east-low'?0x785237:shutter;
    const jambReturn=white?.197:h.porch==='gable'?.295:h.id==='steps'?.138:
      h.id==='upper'?.094:h.porch==='gallery'?.352:log?.052:.165;
    const age=r(.21,.7),seed=n=>keyToSeed(h.seed,n);
    return {
      coat:finish(board,1+mineral,age,ground,h.wind,seed(1)),
      fillet:finish(board,2+mineral,age+.015,ground,h.wind,seed(2)),
      trim:finish(trim,3,age*.8,ground,0,seed(3)),
      casing:finish(trim,4,age*.84,ground,0,seed(4)),
      door:finish(oiled,5,age*.63,ground+h.base,jambReturn*h.intensity,seed(5)),
      soffit:finish(log?0x674a37:0xb5a389,6,age*.69,ground,0,seed(6)),
      strut:finish(log?0x714730:trim,7,age*.82,ground,0,seed(7)),
      sash:finish(log?0x8e6e57:0xc7b999,8,age*.5,ground,0,seed(8)),
      deck:finish(0x816349,9,age+.18,ground,0,seed(9)),
      bond:finish(0x69605a,2,r(.4,.85),ground,0,seed(10)),
      stone:finish(0x625d5b,1,r(.43,.85),ground,0,seed(11)),
      roof:finish(r.one([0x55555b,0x403e40,0x404849]),log?2:1,age,ground,0,seed(12)),
      brick:finish(r.one([0x724434,0x643833,0x824d3c]),3,r(.48,.92),ground+h.eave+h.rise,0,seed(13)),
      iron:finish(0x373535,1,r(.16,.5),ground,0,seed(14)),
      reveal:finish(0x271d1b,10,.9,ground,0,seed(15)),
      brass:finish(0xb07b40,2,.24,ground,0,seed(16))
    };
  }
  function opening(h,face,level,channel,x,sill,w,height,seed,r,isAttic=false) {
    // Neighbouring panes see one light source. Occupancy choices are per room.
    const nearFront=h.id==='quay'||h.id==='garnet'||h.id==='pearl'||h.id==='gate'||h.id==='lantern';
    const dark=isAttic?.46:nearFront?.021:.18;
    const sample=r();
    let flux=sample<dark?.008:sample<dark+.19?r(.32,.7):r(.82,1.2);
    if(h.id==='quay'&&isAttic&&face===0) flux=.93;
    if(h.id==='upper'&&face===0) flux=isAttic?.121:level?(channel?.37:.764):flux*.542;
    if(h.id==='low'&&face===3) flux=[.319,.732,.835][channel];
    if(h.id==='low'&&face===0) flux=isAttic?.021:r(.48,.69);
    if(h.id==='steps'&&face===0) flux=isAttic?.03:channel===0?.44:r(.85,1.0);
    if(h.id==='steps'&&face===1) flux=level?(channel?.61:.117):channel?.792:1.238;
    if(h.id==='gate'&&isAttic) flux=.012;
    if(h.id==='gate'&&face===0&&!isAttic) flux=(level?1.061:1.142)*r(.94,1.045);
    if(h.id==='lantern'&&face<=1) flux=level? r(.85,1.04):r(.81,1.2);
    if(h.id==='lantern'&&face===0) flux=isAttic?(channel?.962:.878):
      level?(channel?.741:.69):channel?.486:1.015;
    if(h.id==='lantern'&&face===1) flux=level?(channel?.49:.957):.983;
    if(h.id==='pearl'&&face===0) flux=isAttic?.564:level?(channel?.618:.77):channel?.891:1.006;
    if(h.id==='garnet'&&face===0&&!isAttic) flux=level?(channel?.743:1.012):channel?.91:1.13;
    if(h.id==='bank'&&face===3) flux=channel?.31:1.07;
    if(h.id==='bank'&&face===0) flux=channel?.89:.21;
    // The breakwater buildings have a cold net loft and an intermittently
    // occupied row of stores. A much smaller warm room faces the landing.
    if(h.id==='east-railing'&&face===0) flux=isAttic?.014:channel?.713:1.109;
    if(h.id==='east-railing'&&face===3) flux=channel?.913:.257;
    if(h.id==='east-stove'&&face===0) flux=isAttic?.261:channel?.741:.27;
    if(h.id==='east-low'&&face===0) flux=isAttic?.087:channel?.657:1.13;
    if(h.id==='east-jetty'&&face===3) flux=[.848,.038,.329][channel];
    if(h.id==='upper-wall'&&face===0) flux=isAttic?.031:level?(channel?.88:.017):channel?.219:.692;
    const heat=h.intensity*flux;
    return {type:'window',x,sill,w,h:height,level,channel,seed,heat,isAttic};
  }
  function wallLayout(h,i) {
    const gable=i%2===0;
    const length=gable?h.w:h.d, setback=(gable?h.d:h.w)/2;
    const entry=i===h.entrance||i===h.landing, bay=h.bay&&i===1;
    const r=stream(h.seed*811+i*1061), rooms=[];
    const low=h.floors===1, log=h.kind==='cabin';
    const lintel=low?1.84:1.99;
    const mill=h.id==='low', shop=h.id==='gate'&&i===0;
    const rw=mill?(gable?r(.587,.657):r(.698,.787)):shop?r(1.068,1.147):
      log?r(.71,.88):low?r(.8,.94):r(.87,.99);
    const rh=mill?r(.853,.942):shop?r(1.301,1.397):
      log?r(.89,1.07):low?r(.98,1.13):r(1.14,1.29);
    const doorPos=h.id==='steps'?-.5:h.id==='gate'?-.168:h.landing===i?.19:0;
    const skinId=h.seed*402+i*30;
    if(entry) rooms.push({type:'door',x:doorPos,sill:h.base,w:1.01,h:2,seed:skinId});
    for(let floor=0;floor<h.floors;floor++) {
      const count=(length>7.5||h.id==='low')&&!entry&&!gable&&!bay&&h.id!=='quay'&&h.id!=='pearl'?3:2;
      const left=length*(count===3?.32:entry?.289:.252);
      const lowSash=floor>0&&h.knee&&!gable;
      const loft=floor>0&&gable&&h.id==='steps';
      const height=lowSash?.677:loft?1.087:rh;
      const width=lowSash?rw*.819:rw;
      const bottom=lowSash?h.eave-.397-height:loft?h.eave-.172-height:
        h.base+floor*h.storey+lintel-rh;
      for(let j=0;j<count;j++) {
        let x=lerp(-left,left,j/(count-1));
        if(bay&&floor===0&&j!==0) continue;
        if(bay&&floor===0) x=-2.31;
        if(entry&&floor===0) {
          const clear=mill?1.309:shop?1.927:1.42;
          if(Math.abs(x-doorPos)<clear) x=doorPos+clear*Math.sign(x-doorPos);
          if(shop&&j>0)x=length*.36;
        }
        const seed=skinId+floor*8+j+1;
        // The pantry window over the cold granite tub has a higher sill
        // than the two parlour sashes. The upper room has a narrower horn.
        const lift=mill&&floor===0&&i===3&&j===0?.174:0;
        const nose=h.id==='low'?(.167+.023*j):h.id==='lantern'?(floor?.158:.187):
          h.kind==='cabin'?.173:.201;
        const aperture=opening(h,i,floor,j,x,bottom+lift,width,height-.37*lift,seed,r);
        aperture.nose=nose+.01*Math.sin(3.73*seed);
        // The sewing benches run across the two east end windows. This
        // determines where the task lamp and tied drape fit in each room.
        if(mill&&i===0) aperture.dressing='counter';
        // The workroom above the gate has a suspended opaline globe in
        // place of the cloth shade on the reading table downstairs.
        if(shop&&floor===1&&j===0)aperture.dressing='pendant';
        // The two parlour sashes stacked above each other hold different
        // plants. The flower stems upstairs reach across the meeting rail;
        // the lower pot grows a low fan of lanceolate leaves.
        if(h.id==='steps'&&i===0&&floor===1&&j===1)aperture.dressing='cyclamen';
        rooms.push(aperture);
      }
    }
    if(gable&&!h.openLoft&&(h.rise>1.72||!low||mill)) {
      const count=h.id==='lantern'&&i===0?2:1;
      for(let k=0;k<count;k++) {
        const x=(k-(count-1)*.5)*1.61;
        const clearance=h.knee?.452:0;
        const bottom=h.eave+.135+clearance;
        const ah=Math.min(.96,h.rise*(1-(Math.abs(x)+.52)*2/h.w)-.275-clearance);
        if(ah>.51)
          rooms.push(opening(h,i,h.floors,k,x,bottom,mill?.51:.72,ah,skinId+21+k,r,true));
      }
    }
    return {i,gable,length,setback,entry,bay,rooms,doorPos};
  }
  function plan(h) {
    const y=Land.grade(h.x,h.z);
    const P=palette(h,y);
    const walls=[0,1,2,3].map(i=>wallLayout(h,i));
    const r=stream(h.seed*4141);
    const stack={x:r(-.87,.79),z:r(-.19,.19)*h.d,w:r(.535,.66),d:r(.59,.73),
      top:h.eave+h.rise+h.pack+r(.54,.85)};
    // The corner stove is at the deep end of the bay rather than across
    // the load-bearing ridge beam. Use the same vent for apron, bricks,
    // hot-snow pocket and smoke.
    if(h.id==='lantern') Object.assign(stack,{x:1.328,z:-3.577,top:stack.top-.317});
    if(h.id==='low') Object.assign(stack,{x:.542,z:-1.34,top:stack.top-.127});
    return {...h,y,P,walls,stack};
  }
  function windowLight(f,h,room) {
    if(room.heat<.06) return;
    const width=room.w-.105,height=room.h-.096;
    const {x,sill}=room;
    const shade=room.heat*room.heat*(room.level===0?1:.73);
    N.light({kind:'window',p:f.xyz(x,sill+room.h/2,.208),dir:f.normal(),
      color:room.heat<.48?0xffb062:0xffc577,power:shade*.99,
      range:5.1+2.8*room.heat,width,height});
  }
  // Keep the workshop construction under its own compile-time guard.
  // A guarded call alone still leaves local helpers inside this closure.
  if(__STAGE__) {
    function blockWindow(f,h,room) {
      const {x,sill,w,h:height}=room;
      const y=sill+height*.5;
      f.box('wood',[x,y,.055],[w+.175,height+.177,.12],h.P.casing);
      f.box('window',[x,y,.128],[w,height,.024],finish(0xffbd6e,1,.5,0,room.heat));
      f.box('wood',[x,y,.15],[.044,height,.038],h.P.sash);
      for(const a of [-1,1]) f.box('wood',[x,y+a*height/6,.151],[w,.038,.037],h.P.sash);
      f.box('wood',[x,sill-.094,.119],[w+.24,.074,.224],h.P.trim);
      windowLight(f,h,room);
    }
    function blockDoor(f,h,room) {
      const {x,sill,w}=room;
      f.box('wood',[x,sill+1,.09],[w+.18,2.14,.143],h.P.casing);
      f.box('wood',[x,sill+1,.171],[w,2,.078],h.P.door);
      const lp=f.shift(x-.853,sill+1.78,.31);
      lp.box('wick',[0,0,0],[.144,.222,.147],finish(0xffbb6b,1,.1,0,5*h.intensity));
      N.light({kind:'door',p:lp.xyz(0,-.04,.123),dir:lp.normal(),power:4.4*h.intensity**2});
    }
    function blockPorch(f,h,W) {
      const full=h.porch==='gallery'||h.porch==='loggia';
      const d=full?1.93:1.18,w=full?W.length-.41:2.76;
      const x=full?0:W.doorPos,y=h.base;
      const tall=h.porch==='gable';
      const r=f.shift(x,y,0);
      r.box('wood',[0,-.11,d/2],[w,.2,d],h.P.deck);
      const n=Math.ceil(y/.17);
      for(let k=0;k<n;k++)
        r.box('wood',[W.doorPos-x,-(k+1.5)*y/n,d+.17+.29*k],[1.95,y/n,.345],h.P.deck);
      for(const side of [-1,1]) {
        r.box('wood',[side*(w/2-.19),1.19,d-.15],[.124,2.38,.124],h.P.strut);
        if(full) r.box('wood',[side*(w/2-.19),.82,d*.48],[.105,.10,d*.9],h.P.trim);
      }
      if(tall) {
        for(const sign of [-1,1]) {
          const g=r.shift(0,3.03,d*.53).roll(-sign*.397);
          g.box('wood',[sign*w*.29,0,0],[w*.58,.11,d+.22],h.P.soffit);
          g.box('snow',[sign*w*.29,.14,0],[w*.59,.22,d+.25]);
        }
      } else {
        const g=r.shift(0,2.445,0).pitch(.153);
        g.box('wood',[0,0,d*.56],[w+.26,.142,d+.25],h.P.soffit);
        g.box('snow',[0,.19,d*.54],[w+.32,.27,d+.34]);
      }
    }
    function blockRoof(f,h) {
      const half=h.w*.5;
      const slope=Math.atan(h.rise/half), span=(half+.47)/Math.cos(slope);
      for(const sign of [-1,1]) {
        const g=f.shift(0,h.eave+h.rise,0).roll(-sign*slope);
        g.box('roof',[sign*span*.5,0,0],[span,.19,h.d+.74],h.P.roof);
        g.box('snow',[sign*span*.5,.08+h.pack*.5,0],[span+.24,h.pack,h.d+.86]);
      }
      const {x,z,top,w,d}=h.stack;
      f.box('stone',[x,top-.97,z],[w,1.94,d],h.P.brick);
      f.box('snow',[x,top-.005,z],[w+.09,.13,d+.09]);
      N.chimney(f.xyz(x,top+.07,z),w);
    }
    function blockHouse(f,h) {
      f.box('stone',[0,h.base*.5-.39,0],[h.w+.08,h.base+.78,h.d+.08],h.P.stone);
      f.box('wood',[0,(h.base+h.eave)*.5,0],[h.w,h.eave-h.base,h.d],h.P.coat);
      f.prism('wood',[[-h.w*.5,h.eave],[h.w*.5,h.eave],[0,h.eave+h.rise]],0,h.d,h.P.coat);
      for(const W of h.walls) {
        const g=f.yaw(W.i*Math.PI*.5).shift(0,0,W.setback);
        for(const room of W.rooms) {
          if(room.type==='window') blockWindow(g,h,room);
          else blockDoor(g,h,room);
        }
        if(W.entry) blockPorch(g,h,W);
        if(W.bay) {
          g.box('wood',[1.06,1.52,.62],[2.95,3.06,1.24],h.P.coat);
          g.box('snow',[1.06,3.23,.67],[3.25,.37,1.43]);
          blockWindow(g.shift(1.06,0,1.24),h,{x:0,sill:1,w:.91,h:1.28,heat:1,level:0});
          blockWindow(g.shift(-.415,0,.65).yaw(-Math.PI*.5),h,{x:0,sill:1,w:.81,h:1.28,heat:.95,level:0});
        }
      }
      blockRoof(f,h);
    }
    Built.blockHouse=blockHouse;
  }
  function buildHouses(scene) {
    for(const h0 of Built.houses) {
      const h=plan(h0);
      const yard=new Workshop('House '+h.id,h.seed,h.tier);
      const root=yard.frame([h.x,h.y,h.z],h.yaw);
      if(__STAGE__&&(N.block||!Built.house)) Built.blockHouse(root,h);
      else Built.house(root,h);
      yard.join(scene);
    }
  }
  return {plan,windowLight,buildHouses};
})());
