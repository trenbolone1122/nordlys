// MOUNTAIN BIRCH, WINTER CROWN
// 1 Root flare to furrowed bole    2 Five orders of shoots
// 3 Collar around each fork        4 Old stubs with cicatrised wounds
// 5 Snow held in crotches          6 Leeward pendent water shoots
// 7 Birch catkins and winter buds  8 Curled layers of outer bark
// 9 Raised foliose lichen         10 Individual rime jackets and crystal fans
// 11 Second stems from coppicing  12 Winter water shoots and weeping whips
// 13 Old low laterals held over the ploughed yard and the river
// Thin optical layers and wound anatomy are in 27_periderm.
((L)=>{
  const {v3,TAU,smooth,sat,mix,sq,dice,spine,sweep,route,radial,fruit,caughtSnow}=L;
  function flake(g,frame,a,w,h,r,seed) {
    // Continuous circumferential sheets. The bark remains fused at one
    // vertical edge. Tension raises the other side into a hollow scroll.
    const curl=r(1.07,4.77), hand=r()>.5?1:-1, phi=r();
    const root=frame.base,axis=frame.d;
    const along=r(-.15,.13)*w;
    const sides=11, rows=6;
    const taper=.45*frame.r;
    const crimp=r(.0012,.0057);
    const wrinkle=r(.45,1.7);
    const sheet=g.count;
    for(let j=0;j<=rows;j++) {
      const t=j/rows;
      const vertical=(t-.5)*h+.12*h*L.noise(t*7,1,seed);
      const taperY=1-.2*sq(2*t-1)+r(-.04,.04);
      const radius=frame.r-taper*.055*(t-.5);
      const side=radial(frame,a), across=v3().crossVectors(axis,side);
      let p=root.clone().addScaledVector(side,radius*.957).addScaledVector(axis,vertical);
      for(let i=0;i<=sides;i++) {
        const u=i/sides;
        if(i) {
          const bend=smooth(.16,1,u)*curl-.58*u*w/Math.max(.028,radius)+.13;
          const len=w*taperY/sides;
          const yaw=bend+.18*Math.sin(5*t+.3*u);
          p.addScaledVector(across,hand*len*Math.cos(yaw)).addScaledVector(side,len*Math.sin(yaw));
        }
        const eddy=crimp*Math.sin(TAU*(wrinkle*t+.83*u+phi));
        const split=L.noise(u*7,4*t,seed+10)*h*.08;
        const q=p.clone().addScaledVector(axis,u*along+split*sq(2*t-1))
          .addScaledVector(side,eddy+u*.0027);
        g.point(q,u,t*h,radius,.84,1,phi);
        if(j&&i) {
          const b=sheet+j*(sides+1)+i-1;
          g.quad(b-sides-1,b-sides,b+1,b,hand<0);
        }
      }
    }
  }
  function injury(g,origin,axis,surface,diameter,old,r) {
    // A callus is thicker at its healed lower margin. The small patch of
    // visible heartwood receives a different oxidation state from that ring.
    const shoulder=origin.clone().addScaledVector(axis,surface*.903);
    const outer=origin.clone().addScaledVector(axis,surface*1.122);
    const apex=outer.clone().addScaledVector(axis,r(.009,.027));
    const nodes=[origin,shoulder,outer,apex];
    const radii=[diameter*.84,diameter,diameter*.811,diameter*(old?.54:.632)];
    const age=r(.62,1);
    sweep(g,nodes,radii,old?11:8,{part:2,age,phase:r(),rough:.19,aspect:r(.63,.888)});
    if(old) {
      const heart=apex.clone().addScaledVector(axis,.00165);
      fruit(g,heart,axis,.008,diameter*.53,[.31,.91,1,.717,.28],9,
        {part:3,phase:r(),age,rough:.27});
    }
  }
  function boleDetails(tree,main,parts,r) {
    if(tree.tier>1) return;
    const bark=parts('birch');
    const frames=main.frames;
    for(let i=0;i<(tree.tier?9:31);i++) {
      const F=frames[r.i(3,Math.floor(.63*frames.length))];
      const theta=r(0,TAU),f=radial(F,theta);
      if(i%4===0) {
        const dir=f.addScaledVector(F.d,r(-.1,.28)).normalize();
        injury(bark,F.base,dir,F.r,r(.022,.079),true,r);
      } else {
        const w=r(.031,.14),h=r(.013,.061);
        flake(bark,F,theta,w,h,r,r.i(1,900000));
      }
    }
    // A patch of foliose lichen has overlapping saucers with lifted lips.
    // These clusters matter along the sidelit silhouette under the branch.
    for(let j=0;j<(tree.tier?2:16);j++) {
      const F=frames[r.i(2,Math.floor(.42*frames.length))];
      const at=r(0,TAU);
      const bases=r.i(4,13);
      for(let i=0;i<bases;i++) {
        const a=at+r(-.27,.27),axis=radial(F,a);
        const dy=r(-.037,.037);
        const p=F.base.clone().addScaledVector(axis,F.r*.994).addScaledVector(F.d,dy);
        const width=r(.0041,.017);
        fruit(bark,p,axis,width*.37,width,[.36,.76,1,.84,.381],7,
          {part:4,phase:r(),rough:.23,age:r(.14,.88),aspect:r(.55,1.11)});
      }
    }
  }
  function forkSnow(tree,part,p,d,radius,r,hub=radius) {
    const y=radius*r(.64,1.23),width=radius*r(1.32,1.97);
    const length=radius*r(1.47,2.19);
    const path=part('snow');
    const z=r(-.113,.175);
    const emergence=hub*(.732+z)/Math.max(.359,Math.hypot(d.x,d.z));
    const foot=p.clone().addScaledVector(d,emergence);
    foot.y+=.539*radius;
    caughtSnow(path,foot,d,length*1.913,width*.916,y*1.437,r.i(43,87152),tree.tier);
    if(tree.tier===0&&r()<.58) {
      const tongue=foot.clone().addScaledVector(d,length*.568);
      tongue.y+=.379*y;
      caughtSnow(path,tongue,d,length*1.549,width*.647,y*.856,r.i(3,600000));
    }
  }
  function winterBuds(tree,part,path,radius,r) {
    if(tree.tier>1||r()>(tree.tier?.082:.203)) return;
    const bark=part('birch');
    const last=path[path.length-1],b=path[path.length-2];
    const t=last.clone().sub(b).normalize();
    const tip=last.clone().addScaledVector(t,.0047);
    fruit(bark,tip,t,r(.0031,.0065),.0026,[.54,.953,1,.74,.21],5,
      {age:.149,part:6,phase:r(),periodic:false});
    if(r()>.36) return;
    const family=r.i(1,3);
    for(let i=0;i<family;i++) {
      const at=spine(path,r(.74,.951));
      const axis=v3(r(-.21,.21),-1,r(-.28,.27)).normalize();
      const line=r(.0074,.014);
      const length=r(.014,.031);
      const joint=at.clone().addScaledVector(axis,line);
      const p=joint.clone().addScaledVector(axis,length);
      sweep(bark,[at,joint],[radius*.59,.0011],3,{age:.315,part:6,phase:r(),periodic:false});
      fruit(bark,p,axis,length,r(.0029,.0046),[.19,.71,1,.96,.87,.65,.28],6,
        {age:r(.39,.79),part:5,phase:r(),rough:.13});
      // The terminal strobilus remains visible under a thin, partial coating.
      if(r()<.58) L.frostFans(part('rime'),joint,axis,.0036,r,3);
    }
  }
  function shortSpurs(tree,part,path,seed,exposure) {
    // A birch tip is a small colony of annual short shoots. Their alternating
    // lengths preserve a recognisable joint before the next rimed brush.
    // The dormant bud is enclosed by ice all the way to the end.
    const r=dice(seed),tier=tree.tier;
    const stems=part('birch'),ice=part('rime');
    const final=path.length-1;
    const pivot=path[final],parent=path[final-1];
    const d=pivot.clone().sub(parent).normalize();
    const u=Math.abs(d.y)>.81?v3(0,0,-1):L.up();
    u.cross(d).normalize();
    const v=v3().crossVectors(d,u);
    const n=tier>2?r.i(2,4):r.i(3,7);
    const start=r(0,TAU);
    const bulk=tree.lace*(.74+.47*exposure)*r(.81,1.21);
    const len=Math.min(.197,.64*pivot.distanceTo(path[0])+.037);
    for(let i=0;i<n;i++) {
      const angle=start+i*2.3999632297+r(-.31,.31);
      const f=.429+.564*(i+r(.021,.798))/n;
      const origin=spine(path,f);
      const outward=u.clone().multiplyScalar(Math.cos(angle)).addScaledVector(v,Math.sin(angle));
      const axis=outward.multiplyScalar(r(.46,1.48)).addScaledVector(d,r(.43,1.42));
      axis.y-=r(.031,.484);
      axis.normalize();
      const reach=len*r(.402,1.06);
      const tip=origin.clone().addScaledVector(axis,reach);
      const bend=origin.clone().lerp(tip,.51).addScaledVector(u,reach*r(-.171,.104));
      bend.y+=reach*r(-.049,.179);
      const width=r(.00049,.0013);
      const core=[origin,bend,tip];
      const phi=r();
      sweep(stems,core,[width,width*.86,width*.52],3,
        {part:0,age:.063,phase:phi,periodic:false});
      const coat=Math.min(.161*reach,r(.0039,.0127)*bulk*(tier===0?.374:1+tier*.112));
      const end=tip.clone().addScaledVector(axis,.64*coat);
      if(tier===0) {
        const mid=bend.clone().lerp(end,.642);
        sweep(ice,[origin,bend,mid,end],[coat*.633,coat,.72*coat,coat*r(.084,.264)],6,
          {part:4,age:r(.13,.54),phase:r(),periodic:false,rough:.284,seed:seed+i});
        if(r()<.56)L.feather(ice,bend,end,coat,r);
      } else {
        sweep(ice,[origin,bend,end],[coat*.62,coat,coat*r(.18,.73)],4,
          {part:4,age:r(.13,.54),phase:r(),periodic:false,rough:.193,seed:seed+i});
      }
      if(tier===0&&i===1&&r()<.11)L.frostFans(ice,tip,axis,coat,r,3);
    }
  }
  function twig(tree,part,r,order,path,radius,exposure,droop) {
    const grade=tree.tier;
    const width=radius*mix(.18,.42,order/5);
    const radii=path.map((_,i)=>mix(radius,width,Math.pow(i/(path.length-1),.83)));
    const stem=part('birch');
    const sides=order===1?[12,8,5,4,3][grade]:order===2?[7,5,4,3,3][grade]:
      order===3&&grade===0?5:3;
    const maturity=1-.179*order;
    const phase=r();
    sweep(stem,path,radii,sides,{part:0,age:[maturity,maturity*.67],phase,
      rough:order>2?0:.093,periodic:order<3,closed:grade<2||order<3});
    const wind=sat(exposure+.23*r(-1,1));
    if(order>1) L.hoary(part('rime'),path,radii,tree,order,wind,r);
    if(order===2&&r()<tree.snow*.761) forkSnow(tree,part,path[0],path[1].clone().sub(path[0]).normalize(),radius,r);
    const allowFifth=grade===0&&order===4&&r()<.66;
    if(order>=4&&!allowFifth) {
      winterBuds(tree,part,path,width,r);
      const terminal=path[path.length-1];
      const seed=Math.floor(2147483646*L.hash(terminal.x*661,terminal.z*697,tree.seed+order));
      shortSpurs(tree,part,path,seed,wind);
      return;
    }
    // Alternate the sides of successive buds. The acute little trailing
    // branches are dense at the tips and sparse near the attachment.
    const nbud=[
      [5,5,4,2], [6,5,3,1], [5,4,3,1], [4,3,2,1], [3,3,2,1]
    ][grade][order-1];
    const count=Math.max(1,nbud+r.i(-1,1));
    const parentLength=path[path.length-1].distanceTo(path[0]);
    const hand=r()>.5?1:-1;
    for(let k=0;k<count;k++) {
      const t=(k+.68+r(-.22,.21))/count;
      const f=mix(order===1?.21:.116,.989,Math.sqrt(t));
      const base=spine(path,f);
      const origin=spine(path,Math.max(.0,f-.195));
      const parent=base.clone().sub(origin).normalize();
      let bearing=Math.atan2(parent.z,parent.x);
      const side=(k%2?1:-1)*hand;
      const spread=r(.39,1.38)*mix(1.16,.712,f);
      bearing+=side*spread;
      const axis=v3(Math.cos(bearing),0,Math.sin(bearing));
      const pendulous=order>=2 && (droop||r()<.313);
      const length=parentLength*r(.321,.686)*(order===1?.812:.974);
      const sky=sat((tree.y+tree.h-base.y)/Math.max(.3,tree.h*.34));
      const branchSpan=length*(pendulous?.716:.896);
      const lift=(pendulous?r(-.46,.24):r(.18,.95)*sky)*length;
      const sag=length*(pendulous?r(-.716,-.177):r(-.291,.41));
      const cuts=order===1?(grade<2?5:3):grade===0?3:2;
      const next=route(base,axis,branchSpan,lift,sag,cuts,r,tree,order===1?.094:.149);
      const childRadius=Math.max(.00073,radius*r(.251,.437)*(1-.32*f));
      twig(tree,part,r,order+1,next,childRadius,wind*.735+.182,pendulous);
    }
  }
  // The overhanging leader lost its tip to the river wind. The secondary
  // shoots droop in the shelter of a long lateral, below the flag of the
  // crown. It has separate yearly joints instead of a radial fan.
  function scarpBirch(tree,part,main) {
    const a=main.at(.356);
    const stalk=[
      a,v3(-2.419,4.409,-42.133),v3(-2.254,4.719,-42.212),
      v3(-2.069,4.861,-42.239),v3(-1.729,5.176,-42.373),
      v3(-1.507,5.281,-42.493),v3(-1.317,5.43,-42.521),
      v3(-1.148,5.603,-42.618),v3(-.914,5.657,-42.704)
    ];
    const radii=[.047,.041,.037,.033,.029,.024,.019,.013,.0091];
    sweep(part('birch'),stalk,radii,10,{phase:.184,age:[.87,.371],rough:.072,seed:35157});
    const axis=stalk[1].clone().sub(a).normalize(),r=dice(31489);
    injury(part('birch'),a,axis,.12,.043,false,r);
    forkSnow(tree,part,a,axis,.047,r);
    L.hoary(part('rime'),stalk.slice(3),radii.slice(3),tree,2,.51,r);
    const shoots=[
      [3,-1.58,4.964,-42.934],[4,-1.207,5.629,-41.953],
      [5,-.779,5.498,-42.213],[6,-.749,5.121,-43.056],
      [6,-.581,5.74,-42.363],[7,-.777,5.977,-42.93],
      [7,-.582,5.84,-42.497],[8,-.499,5.774,-42.814],
      [8,-.572,6.101,-42.761],[8,-.629,5.492,-43.144]
    ];
    for(const [k,x,y,z] of shoots) {
      const source=stalk[k],tip=v3(x,y,z);
      const elbow=source.clone().lerp(tip,.61).add(v3(.061,r(.023,.141),r(-.135,.144)));
      const knee=elbow.clone().lerp(tip,.61).add(v3(-.014,r(-.047,.073),r(-.03,.067)));
      twig(tree,part,dice(r.i(1,149241)),2,[source,elbow,knee,tip],
        radii[k]*r(.26,.523),r(.49,.814),true);
    }
  }
  // A tree growing from coppice has frost-killed laterals, then several
  // years of long shoots growing up from below a break. The old stem and
  // the curtain of fine, pendent tips occupy different parts of the crown.
  function pendulous(tree,part,path,radius,seed,level,sky) {
    const r=dice(seed);
    const n=tree.tier===2?r.i(6,9):tree.tier===3?r.i(4,6):r.i(2,4);
    const length=path[0].distanceTo(path[path.length-1]);
    const shoot=Math.min(.913,.091+.687*length);
    const bark=part('birch'),hoar=part('rime');
    const turn=r(.41,1.23);
    const offset=r(0,TAU);
    const balance=r(.37,1.21),age=r(.21,.41);
    const snowAge=tree.snow*(1.-.431*level);
    function whip(from,to,bend,base,coat,bright) {
      const root=from.clone().lerp(to,.47);
      root.y+=bend;
      root.x+=bend*r(-.37,.29);
      const axis=to.clone().sub(root).normalize();
      const u0=base*r(.81,1.03),u1=base*r(.56,.79);
      sweep(bark,[from,root,to],[u0,u1,base*.108],3,
        {phase:r(),age:[age,.131],periodic:false});
      const stem=root.clone().add(v3(-coat*.18,coat*.37,coat*.16));
      const tip=to.clone().addScaledVector(axis,coat*r(.21,.913));
      const cuticle=[u0+coat*.42,u1+coat,coat*r(.107,.496)];
      sweep(hoar,[from,stem,tip],cuticle,tree.tier===2?4:3,
        {phase:r(),age:[.217+.191*snowAge,bright],part:5,periodic:false,
          rough:.243,seed:r.i(32,61984),aspect:r(.659,1.41)});
      return [from,root,to];
    }
    for(let i=0;i<n;i++) {
      const t=.193+.79*Math.sqrt((i+r(.041,.973))/n);
      const joint=spine(path,t);
      const p=spine(path,t-.172);
      const forward=joint.clone().sub(p).normalize();
      const a=Math.atan2(forward.z,forward.x)+(i%2?1:-1)*turn*r(.43,1.23);
      const l=shoot*r(.714,1.362)*tree.stool;
      const extension=l*r(.64,1.23);
      const y=r(.143,.674)*l*(1-.52*level);
      const wind=.086*tree.stool*Math.cos(2.9*level+tree.bearing);
      const high=joint.clone().add(v3(extension*Math.cos(a)+wind,y,extension*Math.sin(a)));
      const low=joint.clone().lerp(high,.54).addScaledVector(forward,l*.088);
      low.y+=r(.03,.31)*l;
      const thick=Math.min(.0183,radius*.53+.0021);
      const sizes=[thick,thick*.57,thick*.218];
      const nodes=[joint,low,high];
      sweep(bark,nodes,sizes,tree.tier===2?5:3,
        {rough:.143,age:[.557,.146],phase:r(),seed,periodic:false});
      L.hoary(hoar,nodes,sizes,tree,3,sky,r);
      const num=tree.tier===2?r.i(10,17):r.i(5,9);
      const family=r(.56,1.17)*balance*tree.lace;
      for(let j=0;j<num;j++) {
        const u=.167+.822*Math.sqrt((j+r(.07,.89))/num);
        const start=spine(nodes,u);
        const av=a+offset+j*2.3999632+r(-.39,.42);
        const reach=l*r(.133,.543)+.086;
        const tilt=r(.43,1.23)*(1.21-.436*u);
        const rise=r(-1.18,.431)+level*.21;
        const Δ=v3(tilt*Math.cos(av)+.32*forward.x,rise,
          tilt*Math.sin(av)+.32*forward.z);
        const tip=start.clone().addScaledVector(Δ,reach);
        const base=r(.0023,.0051);
        const sleeve=r(.0068,.023)*family;
        const fresh=sat(.27+sky*.39+.24*u+r(-.141,.214));
        const rod=whip(start,tip,r(.071,.248)*reach,base,sleeve,fresh);
        if(tree.tier>=3&&r()>.31)continue;
        const angle=av+r(.659,1.86)*(j%2?1:-1);
        const growth=reach*r(.36,.747);
        const elbow=spine(rod,r(.31,.71));
        const last=elbow.clone().add(v3(
          growth*Math.cos(angle),growth*r(-1.36,.137),growth*Math.sin(angle)));
        whip(elbow,last,growth*r(-.071,.213),base*.71,sleeve*r(.57,1.03),sat(fresh+.11));
      }
    }
  }
  function secondStem(tree,part,main) {
    const r=dice(tree.seed+897317);
    const t=tree.crown*r(.18,.92);
    const p=main.at(t);
    const a=tree.bearing+r(-.611,1.119);
    const d=v3(Math.cos(a),0,Math.sin(a));
    const height=(1-t)*tree.h*r(.564,.829);
    const reach=tree.span*r(.39,.816);
    const tilt=r(-.51,.11);
    const path=route(p,d,reach,height,tilt,tree.tier===2?7:4,r,tree,.19);
    const radius=tree.r*r(.41,.664);
    const widths=path.map((_,j)=>radius*Math.pow(1-j/path.length,.79));
    sweep(part('birch'),path,widths,tree.tier===2?8:5,
      {rough:.176,age:[.94,.27],phase:r(),seed:tree.seed});
    forkSnow(tree,part,p,d,radius*1.14,r,tree.r*.84);
    const forks=tree.tier===2?r.i(4,8):r.i(2,4);
    for(let j=0;j<forks;j++) {
      const f=.284+.694*(j+r(.047,.936))/forks;
      const axis=a+(j%2?1:-1)*r(.471,1.656);
      const length=tree.span*r(.271,.641);
      const branch=route(spine(path,f),v3(Math.cos(axis),0,Math.sin(axis)),length,
        length*r(.17,1.28),length*r(-.43,.21),4,r,tree,.141);
      const width=(1-f)*radius*r(.33,.614)+.0043;
      const cuts=branch.map((_,k)=>width*mix(1,.214,k/(branch.length-1)));
      sweep(part('birch'),branch,cuts,4,{age:[.73,.31],phase:r(),seed:tree.seed+671});
      L.hoary(part('rime'),branch,cuts,tree,2,r(.24,.871),r);
      pendulous(tree,part,branch,width,r.i(7,196321),f*.78,.41);
    }
  }
  // The exposed side of the old trees has grown out into the clear air
  // left by people cutting brush and by spring floods. A bough lifts to
  // its first hinge, then sags under the snow. Only the last year's
  // shoots recover towards the light. The stem is dark under its spray.
  const oldWood={
    'white-gate':[[.171,.37,1.77,.782,.61],[.24,2.142,1.47,.631,.764]],
    light:[[.148,2.804,1.564,.713,.497],[.219,1.423,.911,.421,.71]],
    riverside:[[.156,1.106,1.372,.831,.498],[.272,.183,1.534,.851,.867]],
    lean:[[.163,2.763,1.86,.938,.739],[.227,1.561,1.453,.812,.926],
      [.316,3.873,2.124,1.16,1.034],[.449,2.927,2.49,1.369,1.47]],
    icehouse:[[.19,2.816,1.731,.786,.586],[.299,3.73,1.889,.941,1.34]],
    raft:[[.213,.439,1.836,.913,.631],[.367,.117,1.796,.749,.963]],
    'upper-bend':[[.197,3.527,1.37,.812,.764],[.311,2.467,1.559,.781,.827]],
    shore:[[.231,2.717,1.53,.742,.715]],
    granite:[[.157,2.39,1.731,.735,.639]],
    rapids:[[.144,1.971,1.686,.643,.527]],
    'quay-pair-a':[[.184,.813,1.427,.851,.723]],
    'quay-pair-b':[[.119,1.671,1.56,.726,.547]]
  };
  function yearlyArm(tree,part,main,key,joint) {
    const [height,azimuth,reach,lift,drop]=joint;
    const r=dice(tree.seed*57+key*12571+717);
    const radius=tree.r*(1.-height)*r(.37,.517);
    const p=main.at(height),trunk=part('birch');
    const d=v3(Math.cos(azimuth),0,Math.sin(azimuth));
    const v=v3(-d.z,0,d.x);
    const phase=r(0,TAU),wind=r(-.181,.163);
    const path=[p],radii=[1.218*radius];
    const divisions=tree.tier<=1?13:9;
    const recovery=drop*r(.041,.279);
    for(let j=1;j<=divisions;j++) {
      const t=j/divisions;
      const sway=wind*t*t+.052*t*Math.sin(8.371*t+phase)+.041*Math.sin(12.*t);
      const lateral=reach*(.58*t+.42*t*t);
      const q=p.clone().addScaledVector(d,lateral).addScaledVector(v,sway*reach);
      q.y+=lift*(1.-sq(t-1))-drop*t*t+recovery*smooth(.776,.999,t);
      q.y+=.076*reach*Math.sin(12.713*t)*Math.sin(Math.PI*t)+t*r(-.037,.041);
      path.push(L.space(tree,q,.74));
      radii.push(radius*(1.078-.946*Math.pow(t,.654))*r(.91,1.13)+.0019);
    }
    const first=path[1].clone().sub(p).normalize();
    sweep(trunk,path,radii,tree.tier===1?11:7,
      {rough:.091,age:[.94,.38],phase:r(),seed:tree.seed+981});
    injury(trunk,p,first,tree.r*.86,radius*1.23,false,r);
    forkSnow(tree,part,p,first,radius,r,tree.r*.714);
    const shoots=tree.tier===1?r.i(5,8):r.i(3,7);
    for(let k=0;k<shoots;k++) {
      const f=.191+.793*(k+r(.087,.861))/shoots;
      const at=spine(path,f);
      const direction=at.clone().sub(spine(path,f-.122)).normalize();
      const angle=Math.atan2(direction.z,direction.x)+(k%2?-1:1)*r(.53,1.189);
      const axis=v3(Math.cos(angle),0,Math.sin(angle));
      const h=reach*r(.236,.574)*(1.-.21*f);
      const rise=h*r(.196,1.129);
      const bow=-h*r(.211,.976);
      const twiglets=route(at,axis,h,rise,bow,6,r,tree,.091,.753);
      const size=radius*r(.271,.453)*(1.-.64*f)+.0012;
      const ice=sat(.51+.27*axis.z-.149*direction.y+r(-.24,.24));
      twig(tree,part,dice(r.i(1,877222)),2,twiglets,size,ice,true);
      if(k%2===0)pendulous(tree,part,twiglets,size,r.i(31,791141),f*.718,ice);
      if(k===1||k===3) {
        const perch=spine(path,f+.162).sub(at);
        const load=(.228+.42*tree.snow)*radius;
        caughtSnow(part('snow'),at,perch.clone().normalize(),perch.length()*.931,
          load*1.532,load*1.248,tree.seed+3489*k,tree.tier);
      }
    }
  }
  function makeBirch(tree,part) {
    const {tier,seed,h,span}=tree;
    const r=dice(seed*1123+7), trunkBark=part('birch');
    const main=L.trunk(tree,trunkBark,false);
    if(!N.block&&Object.hasOwn(oldWood,tree.id)) {
      oldWood[tree.id].forEach((joint,k)=>yearlyArm(tree,part,main,k,joint));
    }
    if(tree.id==='riverside')scarpBirch(tree,part,main);
    if(tree.stool>.86||tree.stool>.43&&tree.seasonal>.619)secondStem(tree,part,main);
    boleDetails(tree,main,part,dice(seed*131+63));
    const major=[19,16,12,10,8][tier]+r.i(-1,2);
    const lower=tree.crown;
    let bearing=tree.bearing;
    // Several shoots formed on opposing sides of the old break. Those
    // beneath it seek the lighter, river-facing side, while the youngest
    // tip has gone west under a load of rime. The bare fork between them
    // persists as their lateral growth expands across the upper crown.
    const renewal=tree.id==='paper' ?
      {6:-1.13,9:-.86,14:.863,15:.958,16:-.123,17:.34,19:-1.394}:null;
    for(let i=0;i<major;i++) {
      const level=(i+r(.02,.77))/major;
      const t=mix(lower,.977,level);
      const fork=main.at(t);
      const round=Math.pow(Math.sin(level*2.67+.399),.67);
      const spread=mix(.3,1,round)*smooth(1.28,.76,t);
      bearing+=r(1.74,2.76);
      // Ice broke the long, forward-facing lateral on this bole. The upper
      // successor has swept east into the gap instead of growing parallel.
      const broken=tree.id==='paper'&&i===9;
      const turn=bearing+(renewal?.[i]??0);
      const axis=v3(Math.cos(turn),0,Math.sin(turn));
      const density=sat(.34+.36*axis.x-.26*axis.z);
      // The bare side of the overhanging river birch is beaten back to
      // shorter growth by the westerly. The old east fork keeps its span.
      const wear=tree.id==='riverside'?smooth(.096,-.871,axis.x):0;
      const reach=span*spread*r(.593,.957)*(broken?.713:1)*(1-.426*wear);
      // The long house shades the lower bank-facing boughs of this tree.
      // These stems grow up towards the eave light rather than laterally
      // under the slates. Descendant shoots inherit the shorter parent arm.
      const shade=tree.id==='hollow' ?
        smooth(.27,.997,-axis.x*.746-axis.z*.666)*smooth(.644,.274,t):0;
      const height=Math.min(h*(1-t),reach*(r(.44,1.37)+.312*shade));
      const arm=reach*r(.584,.849)*(1-.491*shade);
      const sag=reach*r(-.49,.116)*(1-.39*shade)+level*.116;
      const upward=height-sag*.61;
      const path=route(fork,axis,arm,upward,sag,[9,7,5,4,3][tier],r,tree,.109);
      const baseRadius=(tree.r*.961)*Math.pow(1-t,.805)+.0053;
      const radius=baseRadius*r(.293,.611);
      const branchAxis=path[1].clone().sub(fork).normalize();
      if(tier<3) injury(trunkBark,fork,branchAxis,baseRadius*1.238,radius*1.33,false,r);
      if(r()<.34+tree.snow*.63) forkSnow(tree,part,fork,branchAxis,radius*1.28,r,baseRadius);
      twig(tree,part,dice(8461*i+seed*65),1,path,radius,density,false);
      if(tree.stool>.01)pendulous(tree,part,path,radius,seed+1973*i,level,density);
    }
    return main;
  }
  L.makeBirch=makeBirch;
})(Land);
