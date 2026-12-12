// NORWAY SPRUCE / old wood, flexed boughs and compacted loads
//  1  Fluted, plate-rooted leader              2  Irregular whorls of recurved boughs
//  3  Bare skirt of dead wood                  4  Split and broken stubs
//  5  Drops of amber resin                     6  Pendent cones and overlapping scales
//  7  Flattened and pendent side sprays        8  Solid helically arranged needle bundles
//  9  Needle birth years and tips             10  Thick snow shoulders and sagging toes
// 11  True through-holes in overburden        12  Broken margins and small secondary loads
// 13  Pendant tip ice and frost fans          14  Testa at the registered shedding point
// 15  The cradle under the breaking load, its drooping first- and second-year needles
// 16  Eroded eyelets in the pad with rounded rims and internal ice walls
// 17  Directional storm scars truncate whole limbs and their subsequent shoots
// Bark, needle cuticle, resin and cone scale optics live in 29.
((L)=>{
  const {TAU,v3,up,smooth,sat,sq,dice,mix,noise,spine,radial,sweep,fruit,pebble}=L;
  function woodResin(g,p,axis,roughWidth,r) {
    // A gummy bead elongates below the wound. The upper end follows the
    // plate down; the lower one steps away. Older beads are less transparent.
    const length=r(.013,.064);
    const w=r(.0024,.0076);
    const shape=[.31,.52,.693,.615,.49,.46,.87,1,.72,.12];
    const nodes=[],radii=[];
    for(let i=0;i<shape.length;i++) {
      const t=i/(shape.length-1);
      const spread=roughWidth+.47*w*Math.sin(t*2.7)+.39*w*t;
      const q=p.clone().addScaledVector(axis,spread);
      q.y-=t*length;
      nodes.push(q);
      radii.push(shape[i]*w);
    }
    sweep(g,nodes,radii,8,{part:2,phase:r(),age:r(.16,.93),rough:.063});
  }
  function stormBreak(g,tree,origin,az,height,length,R,r) {
    const axis=v3(Math.cos(az),height,Math.sin(az)).normalize();
    const side=v3(-Math.sin(az),0,Math.cos(az));
    const collar=origin.clone().addScaledVector(axis,R*1.21);
    const stub=origin.clone().addScaledVector(axis,length);
    const p=stub.clone().addScaledVector(axis,.01);
    let w=R*r(.191,.472);
    const rr=w*r(.48,.81);
    const nodes=[origin,collar,stub,p],radii=[w*1.62,w*1.36,rr,.91*rr];
    sweep(g,nodes,radii,tree.tier===0?10:5,
      {part:1,phase:r(),age:r(.61,.99),rough:.141,aspect:r(.77,1.12)});
    if(tree.tier>1)return;
    const spot=p.clone().addScaledVector(axis,.0035);
    fruit(g,spot,axis,.008,rr,[.412,.833,.929,.71,.431],9,
      {part:3,phase:r(),age:r(.2,.99),rough:.27});
    // Several splinters give each snap its own cut silhouette.
    const n=r.i(2,6);
    for(let i=0;i<n;i++) {
      const d=r(-.47,.47);
      const start=p.clone().addScaledVector(side,rr*d).addScaledVector(up(),rr*r(-.69,.56));
      const length=rr*r(.33,1.91);
      const point=start.clone().addScaledVector(axis,length).addScaledVector(side,.42*d*rr);
      sweep(g,[start,point],[rr*r(.093,.273),.00041],4,
        {part:3,age:r(.1,.64),phase:r(),periodic:false});
    }
    if(r()<.661)woodResin(g,p,axis,rr*.071,r);
    return {axis,length,w,collar};
  }
  function spruceBole(tree,main,parts,r) {
    if(tree.tier>2)return;
    const wood=parts('spruce'),h=tree.h,bark=main.frames;
    const skirt=tree.tier?r.i(3,7):r.i(9,14);
    let a=r(0,TAU);
    for(let i=0;i<skirt;i++) {
      a+=r(1.6,3.13);
      const f=mix(.05,tree.crown+.096,r());
      const arm=r(.16,.742)*(i%4?.733:1.);
      const radius=tree.r*(1-f);
      const start=main.at(f);
      const stub=stormBreak(wood,tree,start,a,r(-.74,.32),Math.max(radius*1.8,arm),radius,r);
      if(tree.tier===0&&r()<.367) {
        const p=stub.collar.clone().addScaledVector(stub.axis,-radius*.434);
        p.y+=.84*stub.w;
        const length=Math.min(stub.length-.895*radius,5.72*stub.w+.054);
        L.caughtSnow(parts('snow'),p,stub.axis,length,stub.w*1.86,
          stub.w*1.476,r.i(43,8814),0,a);
      }
    }
    if(tree.tier===0) {
      // Thicker plates lift off the older part of the trunk. Alternate
      // oblong and scalloped scales, with fine separations in the shader.
      const k=Math.floor(.584*bark.length);
      for(let i=0;i<187;i++) {
        const F=bark[r.i(2,k)];
        const d=radial(F,r(0,TAU));
        const w=r(.012,.037),l=r(1.27,2.55)*w;
        const p=F.base.clone().addScaledVector(d,F.r*r(.948,1.037))
          .addScaledVector(F.d,r(-.081,.086));
        const u=v3().crossVectors(d,F.d).normalize();
        const t=[-.95,-.63,-.24,.47,.827,1.],nodes=[];
        for(const s of t)nodes.push(p.clone().addScaledVector(F.d,s*l).addScaledVector(d,w*.139*(s+.6)));
        const b=[.29,.795,1,.89,.639,.13].map(x=>w*x);
        sweep(wood,nodes,b,7,{age:r(.61,.99),part:4,u,phase:0,rough:.188,
          aspect:r(.19,.42),twist:r(-.156,.231),seed:r.i(1,9104)});
        if(r()<.13)woodResin(wood,p,d,w*.159,r);
      }
    }
  }
  function cone(tree,part,at,r) {
    const wood=part('spruce');
    const axis=v3(r(-.267,.27),-1,r(-.14,.32)).normalize();
    const span=r(.061,.139),w=r(.013,.0234);
    const centre=at.clone().addScaledVector(axis,span*.52);
    const age=r(.32,.94);
    fruit(wood,centre,axis,.526*span,w,[.18,.74,.948,1,.944,.848,.64,.39,.121],
      tree.tier?6:10,{age,part:5,phase:r(),rough:.184});
    if(tree.tier===0) {
      const u=v3().crossVectors(axis,v3(1,0,0)).normalize();
      const v=v3().crossVectors(axis,u);
      const scales=r.i(48,67);
      let a=r(0,TAU);
      for(let i=0;i<scales;i++) {
        a+=2.3999632297+r(-.034,.034);
        const t=(i+.48)/scales;
        const f=.057+.876*t;
        const radius=(.56+.39*Math.sin(3.315*f))*w;
        const d=u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v,Math.sin(a));
        const stem=at.clone().addScaledVector(axis,span*f).addScaledVector(d,radius*.79);
        const plate=stem.clone().addScaledVector(axis,w*.37).addScaledVector(d,w*.173);
        const lip=plate.clone().addScaledVector(axis,w*.273).addScaledVector(d,w*r(.08,.284));
        const side=v3().crossVectors(axis,d).normalize();
        const drift=.041*Math.sin(9*t);
        lip.addScaledVector(side,drift*w);
        sweep(wood,[stem,plate,lip],[.14*w,.412*w,.31*w],5,
          {age,part:6,phase:0,u:side,twist:r(-.47,.47),rough:.132,aspect:r(.13,.28)});
      }
    }
    if(r()<.5)L.frostFans(part('rime'),at,axis,w*.417,r,r.i(2,5));
  }
  // A four-sided needle is a folded, nearly diamond-shaped solid with a
  // bent midrib, pointed tip and a brown stipule where it leaves the spray.
  function needle(g,p,d,side,len,w,age,part,phase,bend,fine) {
    const u=v3().crossVectors(d,side);
    if(u.lengthSq()<.00001)u.crossVectors(d,up());
    u.normalize();
    const v=v3().crossVectors(d,u).normalize();
    const root=g.count;
    const crown=fine?.623:.559;
    const rings=fine?3:2;
    for(let j=0;j<rings;j++) {
      const f=!j?0:(j===1?crown:.849);
      const width=w*(j===1?1.:j===2?.72:.57);
      const depth=width*(.58+.145*phase);
      const x=p.x+len*f*d.x;
      const y=p.y+len*f*d.y+len*f*f*bend;
      const z=p.z+len*f*d.z;
      const row=g.count;
      g.vertex(x+u.x*width,y+u.y*width,z+u.z*width,0,len*f,width,age,part,phase);
      g.vertex(x+v.x*depth,y+v.y*depth,z+v.z*depth,.25,len*f,width,age,part,phase);
      g.vertex(x-u.x*width,y-u.y*width,z-u.z*width,.5,len*f,width,age,part,phase);
      g.vertex(x-v.x*depth,y-v.y*depth,z-v.z*depth,.75,len*f,width,age,part,phase);
      if(j)g.strip(row-4,row,4);
      else g.quad(root,root+1,root+2,root+3,true);
    }
    const tip=g.vertex(p.x+len*d.x,p.y+len*(d.y+bend),p.z+len*d.z,.16,len,
      .00008,age,part,phase);
    for(let k=0;k<4;k++)g.tri(tip-4+k,tip-4+(k+1)%4,tip);
  }
  function pinCushion(g,tree,path,r,age,count,tuft=false) {
    const small=tree.tier>=2;
    const fine=tree.tier===0;
    const twist=2.3999632297;
    let a=r(0,TAU);
    const hand=r()>.5?1:-1;
    const longest=r(.023,.036)*(small?1.86:tuft?1.412:1.233);
    const countRank=Math.max(5,Math.floor(count*r(.83,1.15)));
    const bunch=r(.549,.856);
    const period=r(.17,.479);
    const C=path.length-1;
    for(let j=0;j<countRank;j++) {
      const f=.041+.951*((j+r(.06,.91))/countRank);
      const i=Math.min(C-1,Math.floor(f*C));
      const base=path[i],end=path[i+1],axis=end.clone().sub(base).normalize();
      const p=base.clone().lerp(end,f*C-i);
      let u=Math.abs(axis.y)>.913?v3(0,0,-1):up();
      u.cross(axis).normalize();
      const v=v3().crossVectors(axis,u);
      a+=hand*twist+r(-.176,.176);
      const φ=a+.116*Math.sin(f*TAU/period);
      const ray=u.clone().multiplyScalar(Math.cos(φ)).addScaledVector(v,Math.sin(φ));
      const direction=ray.clone().multiplyScalar(mix(.972,bunch,f))
        .addScaledVector(axis,r(.15,.71)+.92*f*f).normalize();
      direction.y-=tuft?.217:.116;
      direction.normalize();
      // The bases of two or three adjoining ranks grow out of the same
      // folded sheath. They fill the dark interior; the newest terminal
      // rank is as thin as the solitary needles along the young stem.
      const sheath=(1-smooth(.614,.937,f))*(tuft?1.:.69);
      const len=longest*(1-.436*f*f)*r(.629,1.19);
      const width=r(.000927,.001371)*(small?2.51:1.164+1.216*sheath);
      const old=sat(age+r(-.126,.131)-.26*f);
      needle(g,p,direction,axis,len,width,old,tuft?1:0,r(),r(-.24,.126),fine);
    }
  }
  function closedBud(g,path,year,seed) {
    // The whorl hides a smaller, darker set of folded side leaves. The
    // longest grow beside the main axis, the rest are swept down or back,
    // creating three to five uneven teeth instead of one thin, straight ray.
    const r=dice(seed),axis=path[2].clone().sub(path[0]).normalize();
    const side=Math.abs(axis.y)>.913?v3(0,0,-1):up();
    side.cross(axis).normalize();
    const cross=v3().crossVectors(axis,side);
    const n=r.i(7,13);
    const crown=path[0].distanceTo(path[2]);
    const lean=r(.31,.73);
    let a=r(0,TAU);
    for(let j=0;j<n;j++) {
      const f=.134+.529*(j+r(.02,.853))/n;
      const p=spine(path,f);
      a+=2.3999632297+r(-.21,.27);
      const swing=side.clone().multiplyScalar(Math.cos(a)).addScaledVector(cross,Math.sin(a));
      const normal=axis.clone().addScaledVector(swing,lean*r(.52,1.14));
      normal.y-=r(.017,.19);
      normal.normalize();
      const len=Math.min(.074,crown*.54)*r(.67,1.098);
      needle(g,p,normal,axis,len,r(.00223,.00306),year,1,r(),r(-.143,-.021),false);
    }
  }
  function curtain(tree,part,branch,level,length,r) {
    const {tier}=tree;
    const stem=part('spruce',spine(branch,.61));
    // Lower whorls carry a fringe of dead brown needles under the green tips.
    const year=sat(.679-.439*level+r(-.219,.23));
    const count=[13,9,7,5,4][tier]+r.i(-1,2);
    const fall=length*r(.189,.362)+.027;
    const last=branch[branch.length-1];
    for(let k=0;k<count;k++) {
      const t=.174+.819*(k+r(.041,.95))/count;
      const p=spine(branch,t),before=spine(branch,Math.max(0,t-.164));
      const d=p.clone().sub(before).normalize();
      const side=v3(-d.z,0,d.x).normalize();
      const left=k%2?-1:1;
      const fringe=.89+.191*Math.sin(k*1.481+branch[1].x*11.733)+.106*Math.sin(k*3.73);
      const span=fall*(1-.47*t*t)*r(.737,1.12)*fringe;
      const out=d.clone().multiplyScalar(.57+.33*t)
        .addScaledVector(side,left*r(.673,1.09)).normalize();
      const q=p.clone().addScaledVector(out,.58*span);
      q.y+=.028*span;
      const tail=p.clone().addScaledVector(out,span*.89);
      const drain=span*r(.815,1.434);
      tail.y-=drain*.48;
      const tip=tail.clone().addScaledVector(d,.17*span);
      tip.y-=drain*.51;
      tip.x+=r(-.12,.172)*span;
      const path=[p,L.space(tree,q),L.space(tree,tail),L.space(tree,tip)];
      const stout=.0076*(1-.61*t)+.0005;
      const radii=[stout,stout*.711,stout*.44,.00121];
      sweep(stem,path,radii,tier===0?5:3,{age:[year,.21],phase:r(),periodic:false});
      pinCushion(part('needle',tail),tree,path,r,year,[57,33,25,14,9][tier]);
      if(tier<=2) {
        // Alternating buds grow hanging mop-like tips. A year of radial
        // needles shades the next year's shorter, more pointed spire.
        const pinlets=tier===0?r.i(4,7):r.i(2,3);
        for(let j=0;j<pinlets;j++) {
          const e=(j+r(.147,.78))/pinlets;
          const start=spine(path,.18+.72*e);
          const d2=side.clone().multiplyScalar((j%2?1:-1)*r(.22,.577));
          d2.addScaledVector(out,r(.22,.622));
          d2.y-=r(.65,1.25);
          d2.normalize();
          const len=r(.089,.193)*(.79+.21*length)*(.87+.137*fringe);
          const mid=start.clone().addScaledVector(d2,len*.65);
          const terminal=start.clone().addScaledVector(d2,len);
          terminal.y-=.19*len;
          const detail=[start,L.space(tree,mid),L.space(tree,terminal)];
          sweep(stem,detail,[.0023,.00167,.0008],3,{age:.19,part:7,phase:r(),periodic:false});
          const shoot=part('needle',mid);
          pinCushion(shoot,tree,detail,r,sat(year*.76-.06),tier===0?31:14,true);
          if(tier===0&&j%2===0&&level<.753)
            closedBud(shoot,detail,sat(year+.062),tree.seed+Math.round(mid.x*48791+mid.z*1721));
        }
      }
      const drip=r();
      if(tier<2&&drip<.256) {
        const ice=part('tip'),w=r(.0051,.0113);
        const len=r(.023,.118)*(.82+.18*tree.snow);
        L.pendant(ice,tip.x,tip.y+.012,tip.z,len,w,r.i(22,58419),r(-.092,.079));
      }
      if(tier<2&&drip>.71) {
        const down=tip.clone().sub(tail).normalize();
        L.frostFans(part('rime'),tip,down,.0023,r,r.i(2,5));
      }
      if(tier<2&&r()<.027)cone(tree,part,spine(path,.568),r);
    }
    if(tier<=2)pinCushion(part('needle',spine(branch,.57)),tree,branch,r,year,tier===0?127:42,true);
    if(tier===0&&r()<.331) {
      L.pendant(part('tip'),last.x,last.y+.013,last.z,r(.052,.159),r(.008,.016),
        r.i(614,13158),r(-.113,.107));
    }
  }
  function holes(r,tier,n,m,crown) {
    const through=[];
    if(tier>1||crown>.899)return through;
    const count=r()<.296?2:1;
    for(let k=0;k<count;k++) {
      const a=Math.floor(r(.273,.83)*n)+.5;
      const b=Math.floor(r(.21,.79)*m)+.5;
      const ra=r(1.07,2.13),rb=r(.963,2.08);
      through.push([a,b,ra,rb,r(-.66,.66)]);
    }
    return through;
  }
  function eyelets(g,first,n,m,tears,seed) {
    // Both faces have the same parameter domain. Intersect every triangle
    // with the union of tears in that domain. Share cut points between
    // cells and run the walls through the thickness, not in screen space.
    const stride=m+1,under=(n+1)*stride;
    const field=new Float32Array(under);
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++) {
      let s=9;
      for(const [x,z,a,b,slant] of tears) {
        const dy=j-z,dx=i-x+slant*dy;
        const weather=noise(i*.684+.21,j*.796+.62,seed)*.183;
        s=Math.min(s,Math.hypot(dx/a,dy/b)-1-weather);
      }
      // Leave a supporting rim if a blister nearly reaches a free edge.
      field[i*stride+j]=!i||!j||i===n||j===m?Math.max(.31,s):s;
    }
    const cuts=new Map(),lips=new Map();
    function cut(u,v) {
      const key=Math.min(u,v)*under+Math.max(u,v);
      if(cuts.has(key))return cuts.get(key);
      const f=Math.max(.021,Math.min(.979,field[u]/(field[u]-field[v])));
      const a=first+u,b=first+v;
      const blend=(k)=>mix(g.p[3*a+k],g.p[3*b+k],f);
      const x=blend(0),y=blend(1),z=blend(2);
      const lo=blend(3*under+1),h=y-lo;
      const U=mix(g.uv[2*a],g.uv[2*b],f),V=mix(g.uv[2*a+1],g.uv[2*b+1],f);
      // The upper rim slumps inwards. Keep the bevel inside the hole,
      // even where two tears merge at a narrow neck.
      let nearest=Infinity,dx=0,dz=0;
      for(const [i,j,ra,rb,slope] of tears) {
        const d=V*m-j,c=U*n-i+d*slope;
        const q=sq(c/ra)+sq(d/rb);
        if(q>nearest)continue;
        nearest=q;
        const k=first+Math.floor(i)*stride+Math.floor(j);
        const centre=(axis)=>(g.p[k*3+axis]+g.p[(k+1)*3+axis]
          +g.p[(k+stride)*3+axis]+g.p[(k+stride+1)*3+axis])*.25;
        dx=centre(0)-x;dz=centre(2)-z;
      }
      const r=Math.hypot(dx,dz);
      const slide=Math.min(.203,.018/(r+.00001),.173*h/(r+.00001));
      dx*=slide;dz*=slide;
      const lobe=noise(U*19,V*15,seed+779);
      const top=g.vertex(x,y-h*(.084+.031*lobe),z,U,V);
      g.vertex(x+dx,y-h*(.241+.046*lobe),z+dz,U,V);
      g.vertex(x+.58*dx,lo+h*(.197+.027*lobe),z+.58*dz,U,V);
      g.vertex(x,lo+.043*h,z,U,V);
      cuts.set(key,top);
      lips.set(top,top+3);
      return top;
    }
    const low=i=>lips.get(i)??i+under;
    function wall(a,b) {
      if(lips.has(a)&&lips.has(b)) {
        for(let row=0;row<3;row++)g.quad(b+row,a+row,a+1+row,b+1+row);
      } else g.quad(b,a,low(a),low(b));
    }
    function face(u,v,w) {
      const poly=[];
      const join=(a,b)=>{
        const here=field[a]>=0;
        if(here)poly.push(first+a);
        if(here!==(field[b]>=0))poly.push(cut(a,b));
      };
      join(u,v);join(v,w);join(w,u);
      for(let k=1;k<poly.length-1;k++) {
        const a=poly[0],b=poly[k],c=poly[k+1];
        g.tri(a,b,c);
        g.tri(low(a),low(b),low(c),true);
      }
      for(let k=0;k<poly.length;k++) {
        const a=poly[k],b=poly[(k+1)%poly.length];
        if(lips.has(a)&&lips.has(b))wall(a,b);
      }
    }
    for(let i=0;i<n;i++)for(let j=0;j<m;j++) {
      const u=i*stride+j;
      const a=first+u,b=a+1,c=b+stride,d=a+stride;
      if(field[u]>=0&&field[u+1]>=0&&field[u+stride]>=0&&field[u+stride+1]>=0) {
        g.quad(a,b,c,d);
        g.quad(a+under,b+under,c+under,d+under,true);
      } else {
        face(u,u+1,u+stride);
        face(u+1,u+stride+1,u+stride);
      }
      if(i===0)wall(a,b);
      if(j===m-1)wall(b,c);
      if(i===n-1)wall(c,d);
      if(j===0)wall(d,a);
    }
  }
  function pad(g,tree,path,level,length,width,r) {
    // Parametric two-sided load, fully stitched along the outer edge AND
    // each internal tear. The moving chunk is NOT part of this mesh.
    const tier=tree.tier;
    const n=[24,17,10,7,6][tier],m=[14,11,8,6,5][tier];
    const seed=r.i(1,1600004);
    const drop=length*r(.041,.137),pitch=r(3.47,6.23);
    const toes=smooth(.53,.077,level);
    const release=toes*smooth(.21,.86,noise(seed*.0037,length*7.1,241));
    const depth=tree.snow*mix(.183,.118,level)*r(.87,1.276)*(1-.251*release);
    const overburden=depth*(1+.13*tree.patina);
    const phase=r(0,TAU),twist=r(-.27,.29);
    const tears=holes(r,tier,n,m,level);
    const first=g.count,stride=m+1,other=(n+1)*(m+1);
    const dir=path[path.length-1].clone().sub(path[0]);
    const side=v3(-dir.z,0,dir.x).normalize();
    for(let sheet=0;sheet<2;sheet++)for(let i=0;i<=n;i++) {
      const t=i/n;
      const f=.103+.826*t;
      const centre=spine(path,f);
      const crown=Math.pow(Math.max(.0063,Math.sin(Math.PI*t)),.317);
      const belly=1.01-.32*t+.174*Math.sin(6.1*t+phase);
      const heel=smooth(.289,.031,t)*toes;
      const toeFall=smooth(.469,.967,t)*toes;
      const fissile=smooth(.13,.87,noise(t*6.2+.61,level*5.17,seed+391));
      const scalloping=1-.32*release*fissile-.119*toeFall-.062*heel;
      const apron=width*crown*belly*scalloping;
      const scroll=.39+.36*Math.sin(phase+pitch*t);
      const spread=apron*scroll;
      for(let j=0;j<=m;j++) {
        const phi=Math.PI*(j/m-.5),v=Math.sin(phi);
        const rad=Math.max(.017,Math.cos(phi));
        const ripple=noise(t*6.71,v*3.94,seed);
        const grain=noise(t*14.72,v*8.94,seed+11);
        const comb=.101*Math.cos(v*7.8+phase+.91*t);
        const lobe=.106*Math.sin(22.13*t+.39*v+.762*phase)+.109*ripple+.052*grain;
        const tear=noise(t*3.761+.62,Math.sign(v)+.363,seed+17);
        const bent=v*(1+lobe+.154*tear);
        const w=apron*(bent+twist*sq(t))+.086*spread;
        const sway=crown*(.041*ripple+.07*comb);
        const p=centre.clone().addScaledVector(side,w);
        p.x+=dir.x*sway;
        p.z+=dir.z*sway;
        const sag=drop*sq(v)*crown*(.737+.631*scroll+.37*tear);
        const lip=depth*(.074+.216*ripple+.118*grain+comb);
        const interior=overburden*crown*Math.pow(rad,.78)*(.854+.196*ripple+.093*grain);
        const top=.009+interior;
        const bottom=-.013-interior*.187;
        p.y+=depth*.197+crown*lip-sag+(sheet?bottom:top);
        p.y-=depth*.57*sq(t)*Math.abs(v)*Math.sin(Math.PI*t);
        p.y+=depth*release*toeFall*(.47+.29*tear);
        g.point(p,t,j/m);
      }
    }
    function wall(a,b) {g.quad(b,a,a+other,b+other);}
    if(tears.length)eyelets(g,first,n,m,tears,seed);
    else for(let i=0;i<n;i++)for(let j=0;j<m;j++) {
      const a=first+i*stride+j,b=a+1,c=b+stride,d=a+stride;
      g.quad(a,b,c,d);
      g.quad(a+other,b+other,c+other,d+other,true);
      if(i===0)wall(a,b);
      if(j===m-1)wall(b,c);
      if(i===n-1)wall(c,d);
      if(j===0)wall(d,a);
    }
    // Clods collect on the low lobes, never on a detached imaginary plane.
    if(tier===0) {
      const k=r.i(2,5);
      for(let i=0;i<k;i++) {
        const f=r.i(4,n-3),j=r()<.47?0:m;
        const index=3*(first+stride*f+j);
        const x=g.p[index],y=g.p[index+1],z=g.p[index+2],w=r(.012,.051);
        pebble(g,x,y,z,w,w*r(.77,1.6),w*r(.941,1.777),seed+37*i,8,5,r(0,TAU),.154);
      }
    }
  }
  function bough(tree,part,main,level,angle,whorl,arm,r) {
    const tier=tree.tier,near=tier<=1;
    const n=[10,8,6,5,4][tier];
    const f=mix(tree.crown,.981,level);
    const fork=main.at(f);
    const axis=v3(Math.cos(angle),0,Math.sin(angle));
    const cross=v3(-axis.z,0,axis.x);
    const reach=tree.span*Math.pow(1-level,.628)*r(.734,1.13)+.096;
    // Foot traffic prunes dormant buds on the lane side. Set the whole
    // branch's growth allowance before its individual sprays, ice and load;
    // projecting vertices outside a corridor produces stretched sheets.
    const winterGap=smooth(5.44,3.97,fork.y)*smooth(2.617,3.61,fork.y);
    const hazard=Math.max(.01,-axis.x+.331*Math.abs(axis.z));
    const permission=sat((fork.x-2.573)/(reach*hazard));
    const trim=tree.id==='brush'?mix(1.,permission,.983*winterGap):1.;
    // One windthrow event left old stubs and restricted the following
    // years of growth. The exposed west-southwest side suffered most;
    // younger upper shoots recover gradually above the gap. The live
    // branch which sheds its load is separate and rooted below this.
    const event=dice(tree.seed+whorl*4121+arm*179+2967);
    const storm=smooth(-.59,.82,-axis.x*.795+axis.z*.604);
    const exposure=storm*(.79+.21*noise(whorl*.64,tree.seasonal*4.17,tree.seed));
    const gap=1.-smooth(.189,.596,level);
    const ageLoss=tree.snow*gap*(.483+.581*exposure);
    if(near&&event()<ageLoss*.615) {
      const R=Math.max(.041,tree.r*(1-f*.496));
      const brokenLength=Math.max(1.47*R,event(.141,.467)*reach*trim);
      const pitch=event(-.48,.33);
      stormBreak(part('spruce',fork),tree,fork,angle,pitch,brokenLength,R,event);
      const direction=axis.clone();
      direction.y=pitch;
      if(event()<.769)L.caughtSnow(part('snow',fork),fork,direction.normalize(),
        .617*brokenLength,.517*R,.647*R,tree.seed+761*whorl+arm,tier);
      return;
    }
    const shortened=near?(.091+.218*exposure+.104*gap)*(.762+event(-.133,.341)):0;
    const length=reach*trim*(1.-shortened);
    // The lower skirt has alternating years of exposure. Older loaded
    // arms droop furthest. The younger, outer shoots recoil and leave a
    // jagged, needle-filled slit between successive horizontal snow loads.
    const skirt=smooth(.542,.091,level);
    const recoil=skirt*(.5+.5*Math.cos(whorl*2.847+arm*2.046+tree.bearing));
    const rise=length*r(.072,.221)+.214*level+.083*recoil*length;
    const pitch=length*r(.169,.413)*(.677+.327*tree.snow);
    const sag=length*r(.137,.275)*(.64+.36*tree.snow)*(1+.227*skirt-.637*recoil);
    const drift=length*r(-.177,.189);
    const radius=Math.max(.007,tree.r*(1-f)*r(.242,.418));
    const nodes=[fork],radii=[1.34*radius];
    for(let i=1;i<=n;i++) {
      const t=i/n;
      const step=length*(t-.109*t*t*t);
      const lateral=drift*t*t+length*.032*t*Math.sin(TAU*t+angle)+r(-.018,.018);
      const p=fork.clone().addScaledVector(axis,step).addScaledVector(cross,lateral);
      p.y+=rise*t-pitch*sq(t)-sag*t*t*t+r(-.021,.021);
      nodes.push(p);radii.push(radius*mix(.98,.129,t)+.0014);
    }
    const old=r(.42,.83);
    const centre=spine(nodes,.562);
    sweep(part('spruce',centre),nodes,radii,[8,6,5,4,3][tier],
      {age:[old,.23],phase:r(),rough:.127,twist:r(-.29,.39),periodic:near});
    const seed=tree.seed+13177*whorl+861*arm;
    const width=Math.max(.071,length*r(.139,.239))*(1-.164*skirt-.118*recoil);
    pad(part('snow',centre),tree,nodes,level,length,width,dice(seed+14222));
    curtain(tree,part,nodes,level,length,dice(12109+seed));
    if(near&&r()<.389)cone(tree,part,spine(nodes,r(.367,.857)),r);
  }
  function cradle(tree,part,branch,r) {
    // The wetted base of the loose load rests on a fork. New growth hangs
    // under the fork and a little beyond it, exposed when the snow rolls
    // to the north. Do not carry the live tips through the path of its core.
    const wood=part('spruce'),leaves=part('needle'),hoar=part('rime');
    const arms=[
      [branch[6],v3(2.279,3.824,-14.43),v3(2.204,3.809,-14.364),
        v3(2.136,3.771,-14.326),v3(2.097,3.702,-14.302)],
      [branch[5],v3(2.446,3.848,-14.468),v3(2.513,3.811,-14.343),
        v3(2.611,3.762,-14.274),v3(2.683,3.716,-14.271)],
      [spine(branch,.943),v3(2.367,3.818,-14.439),v3(2.323,3.789,-14.341),
        v3(2.302,3.734,-14.29),v3(2.307,3.695,-14.259)]
    ];
    for(let k=0;k<arms.length;k++) {
      const path=arms[k];
      const end=path[path.length-1];
      const stout=[.0064,.0077,.0046][k];
      const sizes=[1.16*stout,.953*stout,.741*stout,.47*stout,.0014];
      const age=r(.46,.648);
      sweep(wood,path,sizes,7,{age:[age,.153],rough:.089,phase:r(),twist:.427});
      L.hoary(hoar,path,sizes,tree,4,.243,r);
      pinCushion(leaves,tree,path,r,age,k===2?89:143,true);
      // One stable sliver of bonded snow behind the actual fracture plane.
      const run=path[2].clone().sub(path[0]);
      const length=run.length();
      if(k<2)L.caughtSnow(part('snow'),path[0],run.normalize(),length*.81,
        .027,.022,tree.seed+7613+k);
      // Sunken older sprays hang lowest. They share a root, but not pitch,
      // tip depth or direction with the brighter new bundle above them.
      const count=[8,9,5][k];
      for(let i=0;i<count;i++) {
        const f=.097+.874*(i+r(.113,.861))/count;
        const p=spine(path,f);
        const axis=spine(path,f+.113).sub(spine(path,f-.094)).normalize();
        const side=v3(-axis.z,0,axis.x).normalize();
        const hand=i%2?1:-1;
        const out=axis.clone().multiplyScalar(r(.36,.889))
          .addScaledVector(side,hand*r(.459,.974)).normalize();
        out.z=Math.max(.061,out.z);
        const stretch=(1-.291*f)*(k===2?.797:1.);
        const len=r(.074,.142)*stretch;
        const weight=r(.071,.157)*stretch;
        const p1=p.clone().addScaledVector(out,len*.553);
        const p2=p.clone().addScaledVector(out,len*.889);
        const tip=p.clone().addScaledVector(out,len).addScaledVector(side,r(-.037,.041));
        p1.y-=weight*.072;p2.y-=weight*.492;tip.y-=weight;
        const twig=[p,p1,p2,tip];
        const old=sat(age+r(-.156,.119)-f*.163);
        sweep(wood,twig,[.00311,.00261,.00171,.0008],5,
          {age:[old,.156],part:7,phase:r(),periodic:false});
        pinCushion(leaves,tree,twig,r,old,r.i(38,58),true);
        const bud=tip.clone().addScaledVector(side,hand*r(.013,.036));
        bud.y+=r(-.019,.026);
        sweep(wood,[p2,bud],[.00161,.00086],4,
          {age:.123,part:7,phase:r(),periodic:false});
        closedBud(leaves,[p1,p2,bud],old*.643,tree.seed+719*k+i*2327);
        if(i%3===k%3) {
          const d=tip.clone().sub(p2).normalize();
          L.frostFans(hoar,tip,d,.0022,r,r.i(4,8));
        }
      }
      if(k!==2)L.pendant(part('tip'),end.x,end.y+.009,end.z,
        k?.057:.081,.0064,tree.seed+8393*k,.051-.12*k);
    }
  }
  function releaseBranch(tree,part,main,r) {
    // World register shared with the air solver. The final twig is in the
    // lower third of the clump and remains visible after the breaking event.
    const rest=v3(2.35,3.84,-14.5);
    const nodes=[main.at((4.193-tree.y)/tree.h),v3(3.021,4.181,-15.304),
      v3(2.863,4.137,-15.059),v3(2.699,4.047,-14.875),
      v3(2.543,3.933,-14.655),v3(2.431,3.878,-14.572),rest];
    const radii=[.036,.032,.023,.017,.013,.009,.0055];
    sweep(part('spruce'),nodes,radii,9,{age:[.77,.218],phase:r(),rough:.061});
    for(let i=0;i<6;i++) {
      const f=i*.139+.164;
      const point=spine(nodes,f),sign=i%2?1:-1;
      const mid=point.clone().add(v3(sign*.089,-.027,.072*sign));
      const end=mid.clone().add(v3(.035*sign,-.089,.11));
      sweep(part('spruce'),[point,mid,end],[.0061,.0038,.0014],5,{age:.291,phase:r()});
      pinCushion(part('needle'),tree,[point,mid,end],r,.352,49,true);
    }
    const rime=part('rime');
    L.hoary(rime,nodes.slice(-3),radii.slice(-3),tree,3,.37,r);
    L.frostFans(rime,rest,v3(-.398,-.27,.88).normalize(),.0055,r,7);
    const small=nodes.slice(0,4);
    pad(part('snow'),tree,small,.71,.642,.111,dice(34148));
    // A streak of old, frozen-through material still plugs the crotch after
    // the loose load detaches. Stop before the exposed end of the twig.
    const bank=spine(nodes,.372);
    const lip=spine(nodes,.773);
    const tilt=lip.clone().sub(bank);
    const run=tilt.length();
    bank.y+=.019;
    L.caughtSnow(part('snow'),bank,tilt.normalize(),run,.094,.082,63158);
    pinCushion(part('needle'),tree,nodes,r,.45,142);
    cradle(tree,part,nodes,dice(tree.seed+485171));
    if(__STAGE__)tree.release={base:nodes[0],rest};
  }
  function leader(tree,part,main,r) {
    const base=main.at(.968),tip=main.at(1);
    const count=tree.tier<2?5:3;
    for(let i=0;i<count;i++) {
      const a=i*TAU/count+tree.bearing+r(-.36,.31);
      const direction=v3(Math.cos(a),r(.69,1.191),Math.sin(a)).normalize();
      const root=base.clone().lerp(tip,(i+r(.03,.81))/count);
      const stem=root.clone().addScaledVector(direction,r(.079,.116));
      const end=stem.clone().addScaledVector(direction,r(.019,.083));
      end.y+=r(.037,.103);
      const nodes=[root,stem,end];
      sweep(part('spruce',root),nodes,[.009,.005,.0027],5,
        {phase:r(),part:7,age:.31,periodic:false});
      pinCushion(part('needle',stem),tree,nodes,r,.21,tree.tier<2?47:16,true);
      if(i%2===0) {
        const q=stem.clone().sub(root);
        const reach=q.length();
        L.caughtSnow(part('snow',root),root,q.normalize(),reach+.019,
          tree.snow*r(.056,.081),tree.snow*r(.052,.079),r.i(2,89591),tree.tier,a);
      }
    }
  }
  function makeSpruce(tree,part) {
    const r=dice(tree.seed*17+36267);
    const main=L.trunk(tree,part('spruce'),true);
    spruceBole(tree,main,part,dice(tree.seed*497+27));
    let bearing=tree.bearing;
    const whorls=[14,12,10,9,8][tree.tier]+r.i(-1,1);
    for(let k=0;k<whorls;k++) {
      const level=(k+r(.06,.59))/whorls;
      const n=[7,6,5,5,5][tree.tier]+r.i(-1,1)-(level>.82?1:0);
      const count=Math.max(3,n);
      bearing+=r(.39,1.78);
      for(let i=0;i<count;i++) {
        const a=bearing+TAU*(i+r(-.331,.346))/count;
        const f=sat(level+r(-.33,.32)/whorls);
        bough(tree,part,main,f,a,k,i,dice(tree.seed*77+k*4113+i*63));
      }
    }
    if(tree.id==='brush')releaseBranch(tree,part,main,dice(93713));
    leader(tree,part,main,dice(tree.seed+87277));
    return main;
  }
  L.makeSpruce=makeSpruce;
})(Land);
