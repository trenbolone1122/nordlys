// WATERWAY / mesh velocities, depths, convergences and eddy shedding.
// A 1:1 river section grid follows the bank spline. Obstacles, water and the
// shelf edges share their exact bathymetry; there is no flow texture.
((L)=>{
  const {smooth,noise,sq,dice,mix,Stamps,Geometry,pebble,TAU,clamp}=L;
  function setBoulders() {
    const shoals=new Stamps(3),r=dice(417129);
    function obstacle(z,u,rx,rz,ry,top,cap) {
      const {x,w}=L.section(z);
      const core={x:x+w*.5*u,y:top-ry,z,rx,rz,ry,cap,seed:r.i(1,2999999),az:r(-.62,.68)};
      const tail=rz+3.2*rx;
      shoals.add(core,core.x,z+tail*.53,rx*3.78+.5,tail+rz*2+.62);
    }
    // Offset from the middle as a fraction of the semiwidth. The opening
    // cutbank has a resistant cluster of metre-wide amphibolite blocks.
    obstacle(134.89,.884,2.52,2.17,1.64,1.196,.579);
    obstacle(130.77,.338,.87,1.04,.731,.448,.354);
    obstacle(126.91,.731,2.17,1.706,1.89,1.937,.703);
    obstacle(121.82,.567,1.56,2.067,1.18,1.216,.485);
    obstacle(118.19,.728,1.766,1.692,1.61,1.582,.514);
    obstacle(127.12,-.945,.731,1.48,.57,.535,.311);
    obstacle(121,.926,.54,1.28,.49,.32,.27);
    obstacle(110,-.894,.84,.75,.52,.31,.27);
    obstacle(96.85,.53,.63,.57,.39,.096,.14);
    obstacle(89.1,.75,.49,.64,.39,.14,.136);
    obstacle(84.26,-.83,1.21,1.52,1.15,.51,.39);
    obstacle(81.21,-.21,.83,.69,.76,.106,.176);
    obstacle(79.3,.28,.52,.69,.41,.083,.131);
    obstacle(70,.824,1.58,1.46,.91,.98,.58);
    obstacle(67.7,.283,.74,.63,.47,.15,.18);
    obstacle(57.94,.812,1.39,1.02,.89,.409,.381);
    obstacle(55.7,-.832,.88,1.47,.85,.201,.261);
    obstacle(47.81,-.847,1.43,1.26,1.36,.213,.308);
    obstacle(42.55,.18,.75,1.28,.77,.31,.27);
    obstacle(-11.28,.847,1.33,.95,.68,.54,.39);
    obstacle(-42.94,.886,1.26,.81,.88,.65,.39);
    obstacle(-52.77,-.785,.84,.63,.63,.52,.32);
    // Scoured crests hide below the surface but pinch the passing flow
    // into a short steep train across the deep part of the opening bend.
    obstacle(131.45,-.132,.731,.842,.57,-.031,0);
    obstacle(128.316,-.31,.67,.74,.32,-.096,0);
    obstacle(133.28,-.237,.519,.781,.937,-.058,0);
    obstacle(103.13,-.56,.82,.662,.573,-.092,0);
    obstacle(91.28,-.13,.517,.722,.363,-.116,0);
    obstacle(58.721,.147,1.393,.841,.816,.267,.247);
    obstacle(57.84,-.186,.574,.518,.412,.214,.168);
    obstacle(58.32,-.337,.587,.657,.397,.193,.168);
    obstacle(53.52,.178,.439,.337,.392,.078,.093);
    obstacle(48.155,.371,.476,.704,.414,.215,.129);
    // The remaining coarse fraction mostly lies under water. Small submerged
    // obstacles disturb the flow but leave no improbable cap above the surface.
    for (let i=0;i<194;i++) {
      const z=r(-135,163),x=r(0,1),sgn=r()<.5?-1:1,k=r(.136,.536);
      const wash=z< -14 && z>-44;
      const u=sgn*mix(.16,1,1-sq(1-x));
      const highBar=z>46&&z<104;
      const lift=highBar?.144:.32;
      const top=(wash || Math.abs(u)<.66 ? r(-.53,-.047) : r(-.36,lift))*k/.42;
      obstacle(z,u,k*r(.6,1.1),k*r(.7,1.42),k*r(.59,1.28),top,top>.096 ? k*.4+.04:0);
    }
    // The broad submerged shelf at the foot of the porch. A smooth glacial
    // erratic sits just clear of the west bank and divides the flood.
    obstacle(69.304,-.443,2.287,1.487,1.127,.814,.582);
    obstacle(64.112,-.574,.936,1.417,.512,.003,.0);
    obstacle(54.01,.232,.226,.389,.167,.041,.054);
    obstacle(48.75,.442,.184,.31,.27,.018,.0);
    // A cleft parallel to the bedding leaves a lower, wet shoulder
    // supporting each of these two large slabs. Both shoulders enter
    // the hydraulic solve; a stopped surface crest cannot pass through
    // the stone or hang in mid-stream beyond its actual waterline.
    function shoulder(x,z,rx,rz,ry,top) {
      const s=L.section(z);
      obstacle(z,2*(x-s.x)/s.w,rx,rz,ry,top,0);
    }
    shoulder(1.232,-52.691,.367,.421,.529,.443);
    shoulder(1.145,-52.417,.287,.283,.374,.324);
    shoulder(4.276,69.831,.674,.69,.687,.561);
    shoulder(4.643,70.066,.353,.517,.531,.367);
    // The submerged train along the upper bend is sorted into small
    // discontinuous bars. Water boils up where two wakes overlap, then
    // glides through a clear pool before meeting the next obstruction.
    obstacle(-48.451,.116,.483,.462,.394,-.142,0);
    obstacle(-51.537,-.278,.517,.691,.472,-.107,0);
    obstacle(-53.213,.192,.361,.434,.528,-.116,0);
    obstacle(-55.883,-.264,.791,.571,.641,-.035,0);
    obstacle(-56.478,-.123,.294,.367,.316,-.079,0);
    obstacle(-58.167,.284,.538,.644,.412,-.083,0);
    obstacle(-61.297,-.318,.433,.358,.416,-.079,0);
    obstacle(-62.016,-.196,.364,.487,.327,-.134,0);
    obstacle(-66.724,.261,.413,.637,.51,-.073,0);
    obstacle(-69.39,-.363,.627,.539,.617,-.043,0);
    obstacle(-72.593,-.147,.813,.612,.568,-.083,0);
    obstacle(-74.34,.153,.526,.611,.413,-.061,0);
    obstacle(-76.851,.276,.353,.318,.284,-.118,0);
    obstacle(-79.268,-.319,.431,.594,.396,-.116,0);
    obstacle(-84.356,.117,.429,.381,.376,-.086,0);
    if(!N.block)for(const block of shoals.items) {
      if(block.y+block.ry<-.073)continue;
      block.waterline=shoreContour(block,anatomy(block));
    }
    L.shoals=shoals;
  }
  function shoreContour(q,body) {
    // Intersect the water plane with the *same* faceted profile as the
    // stone mesh. Correct for the relief on each face and the small change
    // of bearing as a tall tilted block narrows into its submerged foot.
    const steps=128;
    const span=new Float32Array(steps+1);
    const submerged=smooth(-.073,.043,q.ry+q.y);
    for(let i=0;i<steps;i++) {
      const target=i*TAU/steps;
      const direct=(.031-q.y)/q.ry;
      let h=clamp(direct,-.979,.991),angle=target;
      for(let j=0;j<4;j++) {
        const p=body.profile(angle,h);
        const delta=Math.atan2(-p.z,p.x)-target;
        angle-=.74*Math.atan2(Math.sin(delta),Math.cos(delta));
        h=clamp(h+.676*(direct-p.y),-.979,.995);
      }
      const p=body.profile(angle,h);
      span[i]=Math.max(.044,Math.hypot(p.x,p.z));
    }
    span[steps]=span[0];
    return {c:Math.cos(q.az),s:Math.sin(q.az),steps,span,submerged};
  }
  function bendAround(q,dx,dz,margin) {
    const {c,s,steps,span,submerged}=q.waterline;
    const localX=(dx*c-dz*s)/q.rx,localZ=(dz*c+dx*s)/q.rz;
    const angle=Math.atan2(-localZ,localX);
    const phase=(angle<0?angle+TAU:angle)*steps/TAU;
    const i=Math.min(steps-1,phase|0);
    const radius=mix(span[i],span[i+1],phase-i);
    const gap=Math.hypot(localX,localZ)-radius;
    const slope=(span[i+1]-span[i])*steps/TAU/Math.max(.123,radius);
    const u=Math.cos(angle),v=-Math.sin(angle);
    const nx=(u-slope*v)/q.rx,nz=(v+slope*u)/q.rz;
    const scale=1/Math.hypot(nx,nz);
    const distance=gap*scale;
    if(distance>=margin.d)return;
    margin.d=distance;
    margin.x=(c*nx+s*nz)*scale;
    margin.z=(c*nz-s*nx)*scale;
    margin.flood=submerged;
  }
  function hydro(x,z,s,tangent) {
    const bank=Math.min(x-s.l,s.r-x);
    const distance=s.shores ? Math.min(x-s.l-s.shores[0],s.r-x-s.shores[1]) : bank-s.ice;
    const confinement=smooth(12.64,8.7,s.w-s.ice*1.18);
    const bed= .49*noise(x*.283,z*.24,138)+.32*noise(x*.69,z*.543,444);
    const narrowing=L.sat(.16+.5*confinement+.44*bed);
    const depth=.19+.44*smooth(.05,3.7,distance)-.157*bed;
    const riffle=.58+.35*noise(x*.062,z*.087,75);
    const speed=(.81+.236*confinement+.14*riffle)*(1-.24*bed)*smooth(-.2,2.71,bank);
    const f=1/Math.sqrt(1+tangent*tangent),a=tangent*f,b=f;
    let longitudinal=speed,lateral=0,shock=0,foam=0,swirl=0;
    const wall={d:1.16,x:0,z:0,flood:0};
    const shoals=L.shoals.at(x,z);
    for (let j=0;j<shoals.length;j++) {
      const q=shoals[j],dx=x-q.x,dz=z-q.z;
      const near=smooth(-.41,.084,q.y+q.ry);
      if (near===0) continue;
      const u=(dx*b-dz*a)/q.rx,v=(dx*a+dz*b)/q.rz;
      const d=u*u+v*v;
      if (d>68) continue;
      if(q.waterline&&d<8.17)bendAround(q,dx,dz,wall);
      // Potential flow past a rounded obstruction; a stall just behind it
      // lets bubbles accumulate in two pinched, oscillating foam lines.
      const d2=Math.max(1,d*d);
      const fade=near*smooth(13.5,5.4,d);
      lateral-=speed*2*u*v*fade/d2;
      longitudinal+=speed*(u*u-v*v)*fade/d2;
      const pitch=Math.atan2(v,u);
      const swallow=1.56+.281*Math.cos(2*pitch+q.az)+.183*Math.sin(5*pitch+q.seed);
      const breakup=.77+.18*Math.sin(3.41*u+5.38*v+q.seed)
        +.166*noise(dx*2.738,dz*3.08,q.seed);
      const front=smooth(1.413,.229,Math.abs(d-swallow))*fade;
      const impinge=front*breakup*(.546+.431*smooth(.97,-.876,v));
      const lee=smooth(.29,1.5,v)*smooth(7.3,1.6,v)*near;
      const slide=1+.132*Math.sin(v*3.51+q.seed)-.061*v;
      const lane=lee*Math.exp(-sq((Math.abs(u)-slide)/(.114+.067*v)));
      const divergence=smooth(1.77,.03,Math.abs(u))*lee;
      longitudinal-=.605*speed*divergence;
      lateral+=.18*divergence*Math.sin(3.84*v+q.seed);
      swirl+=divergence*.72+impinge*.47;
      const thin=smooth(.85,.02,Math.abs(d-swallow-.066))*front;
      const run=thin*smooth(.43,-.21,v)*smooth(-.91,-.37,q.y+q.ry);
      foam+=lane*.717+impinge*.211+run*.48;
      shock+=impinge*.123+.03*lane-.036*divergence+run*.059;
    }
    const across=Math.min(1.54,Math.max(-1.54,lateral));
    const along=Math.min(1.83,Math.max(-.21,longitudinal));
    const turbulent=L.sat(narrowing*.47+swirl+.16*riffle);
    return {bank,distance,depth,wall,dx:along*a+across*b,dz:along*b-across*a,
      turbulence:turbulent,foam:L.sat(foam),lift:.179*Math.tanh(shock/.179)};
  }
  function smoothCrests(g,rows,cols) {
    // Area normals vary with the diagonal of each tessellated quadrilateral.
    // Reconstruct uniform metre-space gradients at vertices instead. The
    // centreline curves, so the two adjacent rows are laterally sheared.
    // The two ghost rows are actual flow values on the adjoining ribbon.
    const p=g.p,stride=cols+1;
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++) {
      const k=(j*stride+i)*3;
      const left=k-(i?3:0),right=k+(i===cols?0:3);
      const slope=(p[right+1]-p[left+1])/(p[right]-p[left]);
      let grade;
      if(j===0||j===rows) {
        const x=p[k],z=p[k+2];
        const sample=at=>{
          const s=L.section(at);
          const tangent=(L.river(at+.41).x-L.river(at-.41).x)/.82;
          return hydro(x,at,s,tangent).lift;
        };
        grade=(sample(z+.036)-sample(z-.036))/.072;
      } else {
        const up=k-stride*3,down=k+stride*3;
        const run=p[down+2]-p[up+2];
        const shift=p[down]-p[up];
        grade=(p[down+1]-p[up+1]-shift*slope)/run;
      }
      g.normal(k/3,-slope,1,-grade);
    }
  }
  function riverShelter() {
    // Metre-space transects, not a rendered image. Position and height of
    // each cover sample are regenerated from the river, snow field and
    // plate builder. Branches of the river far beyond the last lamp need
    // no warm ray, but the whole valley is included for the aerial view.
    const rows=3073,cols=4,a=new Float32Array(rows*cols*4);
    for(let i=0;i<rows;i++) {
      const z=(i-1536)*.125;
      const s=L.section(z);
      const w=L.frozenEnvelope(L.icePoint(z,-1,s));
      const e=L.frozenEnvelope(L.icePoint(z,1,s));
      a.set([w.x,e.x,s.l,s.r,w.tip,e.tip,w.middle,e.middle,
        w.root,e.root,L.height(s.l-.716,z),L.height(s.r+.716,z),
        L.height(s.l-1.941,z),L.height(s.r+1.941,z),
        L.height(s.l-3.767,z),L.height(s.r+3.767,z)],16*i);
    }
    const t=new THREE.DataTexture(a,cols,rows,THREE.RGBAFormat,THREE.FloatType);
    t.magFilter=t.minFilter=THREE.NearestFilter;
    t.generateMipmaps=false;
    t.needsUpdate=true;
    return t;
  }
  function ribbon(scene,z0,z1,mat,bedMat) {
    const step=N.block?.38:z1< -80?.159:z0>42&&z0<144?.0477:.083;
    // A shared bank-to-bank count also closes the transition to the much
    // smaller distant channel. Stripe boundaries never leave a T-junction.
    const cols=N.block?44:196,rows=Math.ceil((z1-z0)/step);
    const count=(cols+1)*(rows+1),g=new Geometry(true,count);
    const sand=!N.block ? new Geometry(false,count) : null;
    const banks=new Float32Array(count*4);
    const boundary=new Float32Array(count*4);
    let prev;
    for (let j=0;j<=rows;j++) {
      const z=mix(z0,z1,j/rows),s=L.section(z),row=g.count;
      const tangent=(L.river(z+.41).x-L.river(z-.41).x)/.82;
      s.shores=[L.icePoint(z,-1,s).width,L.icePoint(z,1,s).width];
      const hLeft=L.height(s.l-2.4,z),hRight=L.height(s.r+2.4,z);
      for (let i=0;i<=cols;i++) {
        const x=mix(s.l-.53,s.r+.53,i/cols);
        const flow=hydro(x,z,s,tangent);
        banks.set([x-s.l+2.4,s.r-x+2.4,hLeft,hRight],4*g.count);
        const wall=flow.wall;
        boundary.set([wall.d,wall.x,wall.z,wall.flood],4*g.count);
        g.vertex(x,flow.lift,z,flow.distance,flow.depth,flow.dx,flow.dz,flow.turbulence,flow.foam);
        if(sand) {
          const bar=.021*noise(x*3.13,z*4.36,1352)+.009*noise(z*7.11,x*11.17,1142);
          sand.vertex(x,-Math.min(.574,flow.depth)+bar,z,x,z);
        }
      }
      if(j) {
        g.strip(prev,row,cols,true,false);
        if(sand) sand.strip(prev,row,cols,true,false);
      }
      prev=row;
    }
    if(!N.block)smoothCrests(g,rows,cols);
    const mesh=g.send(scene,mat,'Snowmelt and current '+z0);
    mesh.geometry.setAttribute('marginSight',new THREE.BufferAttribute(banks,4));
    mesh.geometry.setAttribute('wetShore',new THREE.BufferAttribute(boundary,4));
    mesh.userData.cast=false;
    mesh.geometry.boundingSphere.radius+=.157;
    if(sand) sand.send(scene,bedMat,'Shingle bed '+z0).userData.cast=false;
  }
  // Keep the geometric fact of each break over the entire rock, including
  // its top. Each edge is an oblique cut from a glacial block, not spherical
  // noise. The same angular profile is sampled under the accumulated snow.
  function anatomy(f) {
    const r=dice(f.seed+77739);
    const planes=[];
    const major=r.i(4,7);
    const strength=r(.93,1.17),shelter=r(-.081,.134);
    const grain=r(.067,.137),crown=r(.17,.38),tilt=r(-.21,.26);
    const fault=r(0,TAU),weld=r(.016,.051);
    const scour=r(.043,.127),rows=r(.18,.403);
    for(let i=0;i<major;i++) {
      const a=TAU*(i+r(-.294,.267))/major;
      planes.push({x:Math.cos(a),z:Math.sin(a),
        tilt:r(-.178,.214),d:r(.76,1.074),broken:r(.09,.69)});
    }
    function profile(a,h) {
      const u=Math.cos(a),v=-Math.sin(a);
      let mask=1.39,edge=0;
      for(let j=0;j<major;j++) {
        const p=planes[j];
        const facing=u*p.x+v*p.z;
        if(facing<=.43)continue;
        const limit=(p.d+p.tilt*h)/facing;
        const lip=Math.min(.082,Math.max(0.,mask-limit+.041));
        if(limit<mask)edge=p.broken;
        mask=Math.min(mask,limit)-lip*(.082-lip)*3.456;
      }
      const top=smooth(.334,1,h);
      const plunge=smooth(-.214,-.94,h);
      const round=1-.113*top-.109*plunge;
      const taper=Math.pow(Math.max(0.,1-Math.pow(Math.abs(h),2.82)),.401);
      const broad=noise(1.213*u+.62*h,1.513*v+.54*h,f.seed+12);
      const flake=noise(5.236*u+3.42*h,3.814*v+4.81*h,f.seed+13);
      const bands=.021*Math.sin(h*31.58+5.1*u-3.34*v+edge);
      const strike=Math.abs(h+.269*u-.243*v+shelter+.17*broad);
      const erosion=smooth(.064,.009,strike)*edge*grain*1.32;
      const oval=1+.117*broad+.043*flake+bands-erosion;
      const wall=taper*round*(.31+.68*mask)*oval;
      const x=u*wall+.113*tilt*h+.069*edge*h*taper;
      const z=v*wall-.091*tilt*h+.077*taper*(1-h)*edge;
      const y=h+tilt*x*.431-crown*sq(z)*.116
        +(.064*broad+.027*flake)*taper+.126*edge*sq(h)*taper;
      return {x,y,z,edge,broad,flake};
    }
    return {profile,strength,shelter,grain,crown,tilt,fault,weld,scour,rows};
  }
  function boulder(g,f,body,sides,rings) {
    const c=Math.cos(f.az),s=Math.sin(f.az);
    let last;
    for(let j=0;j<=rings;j++) {
      const t=j/rings;
      const h=Math.sin(Math.PI*(t-.5)),row=g.count;
      for(let i=0;i<sides;i++) {
        const p=body.profile(TAU*i/sides,h);
        const x=p.x*f.rx,z=p.z*f.rz;
        g.vertex(f.x+x*c+z*s,f.y+f.ry*p.y,f.z+z*c-x*s,i/sides,t);
      }
      if(j)g.strip(last,row,sides);
      last=row;
    }
  }
  function hangingEdge(f,body,sides,c,s) {
    // A wind slab bridges gaps between the stone's protruding corners.
    // Only the low underside climbs into deep re-entrants. Smooth angularly
    // here, once, and then blend the ceiling onto a wind-warped paraboloid.
    const rim=[];
    const shore=-L.distance(f.x,f.z);
    const contact=smooth(2.16,.236,shore/Math.max(.16,f.rx));
    const bank=Math.sign(f.x-L.river(f.z).x);
    const turn=body.fault;
    const low=smooth(.411,.101,f.y+f.ry);
    const mid=clamp(f.cap/f.ry,.121,.804);
    const cold=.26-.171*body.crown;
    const shoulder=noise(f.x*.328,f.z*.274,21734);
    const spread=.829+.116*shoulder;
    for(let i=0;i<sides;i++) {
      const a=TAU*i/sides,dx=Math.cos(a),dz=-Math.sin(a);
      const east=dx*c+dz*s,north=dz*c-dx*s;
      const wind=.761*east-.611*north;
      const cover=contact*smooth(.07,.917,bank*east);
      const rough=noise(dx*1.42,dz*1.36,f.seed+773);
      const slash=noise(dx*3.31-.16,dz*3.47,f.seed+144);
      const flood=body.rows*noise(dx*.93,dz*.77,f.seed+21);
      const field=body.scour*smooth(.76,.17,Math.abs(Math.cos(a+body.fault)))*
        smooth(-.27,.77,slash+.31*rough);
      const flute=Math.cos(a-turn+.42*rough);
      const mouth=smooth(.574,.987,flute);
      const draw=mouth*(.76+.274*slash);
      const grip=Math.cos(2.*a-turn+.327*rough);
      const cornice=clamp(.353+.216*wind+flood+.31*rough+.086*slash+field+.341*draw,
        .067,.917);
      const bare=smooth(-.83,.2,-wind-.51*north+.31*rough);
      const strake=smooth(.137,.714,grip*.314-.718*rough+bare*.379-.261*draw);
      const bareRock=clamp(.537*strake+.613*bare-.376*cornice+.12*slash,0,1);
      const loosen=low*smooth(.12,.81,-flute+.317*rough);
      const pitch=clamp(.678+body.shelter-.319*cornice+.217*bareRock-.243*cover
        -.131*draw+.127*strake-.139*loosen,.228,.937);
      const rock=body.profile(a,pitch);
      const eave=Math.hypot(rock.x,rock.z);
      const swell=spread+.159*cornice+.052*rough+.043*slash+.14*cover
        +.073*draw-.091*strake+.187*mid-.086*loosen;
      const depth=body.weld*slash-.064*rough-.37*cover+cold*.36*strake
        -.106*draw-.043*grip+.054*shoulder;
      // The rock can come right through a wind-scoured patch. On the far
      // side a thicker tongue wraps around it, sometimes all the way down
      // to the water where spray has frozen against the stone.
      const y=rock.y+depth;
      const load=cornice+.22*draw-.13*bareRock;
      rim.push({r:eave*swell,y,load,lee:cover,draw,bare:bareRock,loosen});
    }
    // A large flake is supported by a wider area than one settled on an
    // isolated pebble. Its rounded edge lies beyond the centre of support.
    const steps=Math.max(2,Math.round(sides*.064));
    return rim.map((segment,i)=>{
      let radius=0,elevation=0,total=0,snow=0,over=0,wear=0,wet=0;
      for(let j=-steps;j<=steps;j++) {
        const w=Math.exp(-2.17*sq(j/steps));
        const q=rim[(i+j+sides)%sides];
        radius+=w*q.r;elevation+=w*q.y;total+=w;snow+=w*q.load;
        over+=w*q.draw;wear+=w*q.bare;wet+=w*q.loosen;
      }
      const roll=mix(radius/total,segment.r,.236);
      const y=mix(elevation/total,segment.y,.181);
      return {r:roll,y,load:snow/total,lee:segment.lee,draw:over/total,
        bare:wear/total,loosen:wet/total};
    });
  }
  function slabCrown(f,body) {
    // Within the top of the slab, transport follows the wind, not the radii
    // of the supporting rock. A drift that starts on one face can continue
    // all the way across the top without leaving a pinched central fan.
    const r=dice(f.seed+756337);
    const x0=r(-.584,-.262),z0=r(.041,.34);
    const slope=r(-.169,.166),direction=body.fault+.914;
    const c=Math.cos(direction),s=Math.sin(direction);
    const variance=r(.357,.821),gouge=r(.083,.237),delta=r(.016,.273);
    const peak=f.y+f.ry+f.cap*(1.027+.213*body.crown);
    return (x,z)=>{
      const u=x*c-z*s,w=z*c+x*s;
      const sum=noise(.864*u+.161*w,2.429*w,f.seed+57);
      const ripple=noise(5.734*u,5.297*w,f.seed+796);
      const crinkle=noise(8.746*u-.19*w,14.312*w,f.seed+416);
      const division=w+.161*sum+slope*u;
      const bed=smooth(.573,.027,Math.abs(division-z0));
      const scarp=smooth(.461,.053,Math.abs(division+.493));
      const head=smooth(.29,.942,u-x0+.39*sum);
      const front=smooth(.986,.382,u-.11*sum);
      const turn=head*bed*front*variance;
      const wear=scarp*gouge*smooth(.119,1.11,u+.72);
      const shell=sq(x)*.071+sq(z)*.087+u*slope*.423;
      const ridge=.093*sum+.029*ripple+.012*crinkle+.137*turn-wear;
      return peak+(ridge-shell-delta*division)*f.cap;
    };
  }
  function cap(g,f,body,sides,rings) {
    const c=Math.cos(f.az),s=Math.sin(f.az);
    const n=Math.max(32,Math.ceil(rings*1.39));
    const boundary=hangingEdge(f,body,sides,c,s);
    const width=1.043+body.shelter*.37;
    const middleX=.127*body.strength-.082*body.shelter;
    const middleZ=-.144*body.strength-.291*body.tilt;
    const pressure=noise(f.x*.418,f.z*.483,81863);
    const slump=noise(f.x*.497,f.z*.689,52824);
    const buried=f.y+f.ry*.09-.076*f.cap;
    const low=smooth(.43,.021,f.y+f.ry);
    const crown=slabCrown(f,body);
    let last;
    // A single meridian passes through the buried support, the projecting
    // shoulder and the summit. Its slope is continuous at the outermost
    // point. The position of that turn changes along the circumference.
    for(let j=0;j<=n;j++) {
      const turn=Math.PI*(j/n-.5);
      const t=Math.sin(turn);
      const h=Math.cos(turn);
      const folded=smooth(-.066,-.86,t);
      const displacement=smooth(-.716,.972,t);
      const row=g.count;
      for(let i=0;i<sides;i++) {
        const a=TAU*i/sides,dx=Math.cos(a),dz=-Math.sin(a);
        const edge=boundary[i];
        const reach=mix(.879,edge.r*width,smooth(.084,.853,h));
        const round=.116+.157*pressure+.131*edge.draw+.15*slump;
        const under=smooth(-.04,-.672,t);
        const crownRadius=h*(1+round*t*t)*(1-.42*under);
        const r=reach*crownRadius;
        const X=dx*r+middleX*displacement;
        const Z=dz*r+middleZ*displacement;
        const cliff=f.y+f.ry*edge.y;
        const slip=edge.lee*(.164*f.cap+.139*f.ry);
        const shelf=cliff+f.cap*(.413-.162*edge.load-.202*edge.loosen)-slip;
        const wave=.289+.497*edge.bare-.277*edge.draw;
        const flood=smooth(.181,.917,edge.load+edge.draw);
        const submerged=mix(-.037,.083,wave)-.096*flood;
        const terminal=mix(shelf,submerged,low*(.339+.313*edge.loosen));
        const top=crown(X,Z);
        const minimum=f.y+.47*f.ry+(.071-.197*edge.lee)*f.cap;
        const bounded=minimum+Math.log1p(Math.exp((terminal-minimum)*12.7))/12.7;
        const seat=Math.min(bounded,top-.083*f.cap);
        const bloom=.134-.086*pressure+.167*body.crown-.092*edge.bare;
        // Preserve the first derivative as the underside starts curling in.
        const blend=t*(1.+bloom*(1.-t))/(1.+6.39*sq(Math.min(0,t)));
        const mantle=mix(seat,top,blend);
        const y=mix(mantle,buried,folded);
        // The sheltered edge wets and freezes against the actual stone.
        // Back-project through the faceted meridian, rather than drawing
        // a sharp circular cutoff below a free-standing mound of snow.
        let east=X*f.rx,north=Z*f.rz;
        if(t<.27&&t>-.877) {
          const direct=clamp((y-f.y)/f.ry,-.041,.983);
          const host=body.profile(a,direct);
          const second=clamp(direct+.816*(direct-host.y),-.16,.989);
          const fit=body.profile(a,second);
          const slide=noise(dx*4.3,dz*4.73,f.seed+281);
          const weight=smooth(.264,-.244,t)*smooth(-.877,-.523,t);
          const smear=smooth(.741,.18,edge.bare+.286*slide);
          const contact=weight*(.487+.477*smear);
          const film=.947+.043*flood+.064*slide+.029*edge.lee;
          east=mix(east,fit.x*film*f.rx,contact);
          north=mix(north,fit.z*film*f.rz,contact);
        }
        if(t>-.386&&t<.716) {
          // Bound the part of a snow pillow beyond a re-entrant of wet
          // rock by its available shear strength. A narrow lip can curl
          // past a corner. The unsupported middle of a broad hook fails.
          // Measure both positions in metres; an angularly smoothed radius
          // is not the contact radius of a faceted or eccentric boulder.
          const host=body.profile(a,clamp((seat-f.y)/f.ry-.183,.04,.814));
          const reach=Math.hypot(east,north);
          const solid=Math.hypot(host.x*f.rx,host.z*f.rz);
          const grip=.062+f.cap*(.114+.146*edge.lee+.159*edge.load);
          const over=reach-solid-grip;
          const limit=smooth(-.386,-.019,t)*smooth(.716,.168,t);
          const excess=limit*Math.max(.0,over)*smooth(-.029,.127,over);
          const extent=1.-excess/Math.max(.031,reach);
          east*=extent;
          north*=extent;
        }
        g.vertex(f.x+east*c+north*s,y,f.z+north*c-east*s,i/sides,j/n);
      }
      if(j)g.strip(last,row,sides);
      last=row;
    }
  }
  function splashRind(g,q,body,sides) {
    // Rafts catch against the upstream nose. Water climbs the rough
    // stone there and a crescent of spray freezes above the mean level.
    // In the wake it breaks into little overhanging shelves which meet
    // the lower flake on the supporting shoulder, not the raised crown.
    const {x,y,z,rx,ry,rz,az,seed}=q;
    const c=Math.cos(az),s=Math.sin(az);
    const height=smooth(.056,.473,y+ry);
    const rimeAge=noise(x*.417,z*.513,7197);
    const oldest=smooth(-.52,.63,rimeAge+.29*body.crown);
    const slope=(L.river(z+.417).x-L.river(z-.417).x)/.834;
    const sweep=[];
    for(let i=0;i<sides;i++) {
      const angle=TAU*i/sides;
      const u=Math.cos(angle),v=-Math.sin(angle);
      const east=u*c+v*s,north=v*c-u*s;
      const wave=noise(1.338*u,1.669*v,seed+64271);
      const cusp=noise(4.819*u,4.113*v,seed+3749);
      const crack=noise(12.614*u,12.68*v,seed+9117);
      const fetch=smooth(.741,-.81,north+.29*wave);
      const sill=smooth(-.43,.671,wave+.716*cusp+.33*crack+.43*fetch);
      const jam=smooth(-.19,.719,-east+.291*wave+.59*fetch);
      const fluted=smooth(-.771,.319,cusp+.416*crack-.31*wave);
      const pressed=height*(.411+.371*fetch+.217*jam);
      // Sample *outside* the actual waterline rather than on a unit
      // ellipse. A stalled nose accumulates a much thicker collar than
      // either dry side. A vigorous stream also peels back older ledges
      // in the wake, so the outside shoulder need not wear an unbroken
      // blue band. Keep the full skirt present below the free surface.
      const profile=q.waterline;
      const sector=(i*profile.steps)/sides;
      const k=sector|0;
      const extent=mix(profile.span[k],profile.span[k+1],sector-k);
      const dx=u*(extent*rx+.089),dz=v*(extent*rz+.089);
      const a=x+dx*c+dz*s,b=z+dz*c-dx*s;
      const flow=hydro(a,b,L.section(b),slope);
      const strike=smooth(-.014,.129,flow.lift+.067*flow.foam+.061*fetch-.018);
      const jet=smooth(.241,1.089,Math.hypot(flow.dx,flow.dz));
      const saltation=.37*strike+.236*oldest+.184*fluted+.281*sill;
      const dry=smooth(.41,.834,saltation+.193*wave+.113*cusp-.127*jet);
      const inWash=smooth(-.041,.243,flow.lift+.049*flow.foam-.37*flow.wall.d);
      const immersed=smooth(.124,.637,flow.foam+.237*jet-.117*wave);
      const crust=dry*(.518+.396*strike+.17*oldest);
      const bead=(.036+.113*pressed+.047*sill)*(.363+.639*crust);
      const wet=.121*(1.-fluted)*(1.-sill)+.061*jet*(1.-strike);
      const tilt=(.014+.046*cusp+.019*wave)*sill;
      const foot=(.043+.151*sill*height+.073*pressed+.023*crack)*(.271+.713*crust);
      const lip=(.029+.037*jam+.031*crack+.083*fluted)*(.212+.817*dry);
      const washed=.143*(1.-dry)+.037*immersed-.028*inWash;
      const top=bead+tilt+.319*flow.lift-wet-washed;
      sweep.push({angle,u,v,cusp,bead,foot,lip,top,crack});
    }
    // Columns are outward distance as a fraction of the collar, height as
    // a portion of the rise and the additional projection of its lip.
    const keys=[
      [.194,-1.21,0],[.774,-.81,0],[.984,-.437,.01],
      [1.,-.191,.19],[.917,-.037,.47],[.779,.142,.313],
      [.587,.287,.117],[.516,.413,.19],[.39,.596,.537],
      [.263,.663,.81],[.17,.728,.73],[.108,.896,.39],
      [.031,.977,.19],[-.013,1.,.076],[-.386,.949,.0]
    ];
    let last;
    for(const [span,rise,ledge] of keys) {
      const row=g.count;
      for(const h of sweep) {
        const cross=noise(h.u*8.61+rise*.816,h.v*8.397-rise*.918,seed+318);
        const wear=.019*cross+.011*h.crack-.008*h.cusp;
        const vertical=h.top+(rise-1.)*h.bead+wear*ledge;
        // Follow the true 3D joint upwards rather than lofting the same
        // horizontal contour. A fold near the nose can be cut twice.
        const desired=clamp((vertical-y)/ry,-.946,.934);
        let at=desired;
        let stone=body.profile(h.angle,at);
        for(let j=0;j<3;j++) {
          at=clamp(at+.729*(desired-stone.y),-.979,.973);
          stone=body.profile(h.angle,at);
        }
        const reach=span*h.foot+ledge*(h.lip+.031*cross);
        const dx=stone.x*rx+h.u*reach,dz=stone.z*rz+h.v*reach;
        const ice=.043+.74*h.bead+.391*h.foot;
        g.vertex(x+dx*c+dz*s,vertical,z+dz*c-dx*s,ice,h.top-vertical);
      }
      if(last!==undefined)g.strip(last,row,sides);
      last=row;
    }
  }
  function snowPockets(g,f,body) {
    // Remnants of an older, lower crust cling to wet joints and sloping
    // shelves. Follow the same displaced surface as the rock itself. A
    // pointed beginning and end tuck under the profile, not off in space.
    const r=dice(f.seed+4875),c=Math.cos(f.az),s=Math.sin(f.az);
    const n=r.i(7,13);
    for(let k=0;k<n;k++) {
      const az=TAU*(k+r(.043,.911))/n;
      const root=r(.272,.743);
      const drop=r(-.196,.258);
      const run=r(.151,.743);
      const width=r(.026,.073);
      const frost=r(.036,.078);
      const phase=r(0,TAU);
      const steps=Math.ceil(11+17*run);
      const low=(.043-f.y)/f.ry;
      if(low>root+.231) continue;
      let last;
      for(let j=0;j<=steps;j++) {
        const u=j/steps,angle=az+(u-.5)*run;
        const v=u-.5,shape=Math.sin(Math.PI*u);
        const groove=noise(u*3.43,phase,f.seed+k);
        const bend=drop*v+.031*groove+.027*Math.sin(7.1*u+phase);
        const h=root+bend;
        const buried=smooth(low-.013,low+.142,h);
        const lip=(.72+.274*groove)*shape*buried;
        const row=g.count;
        for(let m=0;m<=8;m++) {
          const z=m*.125,a=z*2-1;
          const spread=width*lip*(1+.21*noise(u*7.24,z*1.68,f.seed+k));
          const abscissa=angle+.029*spread*a;
          const p=body.profile(abscissa,clamp(h+spread*a,.127,.976));
          const bump=(Math.sqrt(Math.max(0,1-a*a))+.12*a)*lip;
          const skin=1.+bump*frost-.02-.047*(1.-lip);
          const X=p.x*f.rx*skin,Z=p.z*f.rz*skin;
          g.vertex(f.x+X*c+Z*s,f.y+f.ry*p.y+.021*bump,f.z+Z*c-X*s,u,z);
        }
        if(j)g.strip(last,row,8,true,false);
        last=row;
      }
    }
  }
  function shingle(tiles) {
    const r=dice(590738);
    for(const q of L.shoals.items) {
      if(q.z< -88||q.z>153||q.ry<.19||q.y+q.ry<-.116)continue;
      const count=Math.ceil(r(36,91)*(q.rx+.34));
      const g=tiles.get(q.x,q.z,'gravel');
      for(let j=0;j<count;j++) {
        const a=r(0,TAU),step=r(.813,1.94);
        const x=q.x+Math.cos(a)*(q.rx+.149)*step;
        const z=q.z+Math.sin(a)*(q.rz+.147)*step;
        const s=L.section(z);
        if(x<s.l||x>s.r)continue;
        const tan=(L.river(z+.41).x-L.river(z-.41).x)/.82;
        s.shores=[L.icePoint(z,-1,s).width,L.icePoint(z,1,s).width];
        const bed=hydro(x,z,s,tan);
        const width=.014+r()**2*.069;
        const h=width*r(.36,.748);
        const y=-Math.min(.574,bed.depth)+h*.23+.007;
        pebble(g,x,y,z,width,h,width*r(.52,1.27),r.i(1,90073),9,5,r(-.72,.69),.23);
      }
    }
  }
  function waterway(scene) {
    const water=L.water(),rock=L.rock();
    for (let i=-8;i<8;i++) ribbon(scene,i*24,(i+1)*24,water,rock);
    const stone=new L.Tiles(23);
    for (const f of L.shoals.items) {
      const g=stone.get(f.x,f.z,'rock');
      const exposed=f.rx>.86||f.rz>1.23;
      const sides=N.block?12:exposed?108:f.cap?64:22;
      const rings=N.block?8:exposed?67:f.cap?38:17;
      const body=anatomy(f);
      boulder(g,f,body,sides,rings);
      if(!N.block&&f.ry>.28&&f.y+f.ry>.167&&f.y-f.ry<-.047)
        splashRind(stone.get(f.x,f.z,'rind'),f,body,Math.max(59,sides));
      if(f.cap>0) {
        const cushion=stone.get(f.x,f.z,'pillow');
        cap(cushion,f,body,sides,rings);
        if(!N.block&&f.ry>.51)snowPockets(cushion,f,body);
      }
    }
    if(!N.block)shingle(stone);
    stone.finish(scene,{rock,gravel:rock,pillow:L.snow(),rind:L.ice()});
  }
  Object.assign(L,{hydro,setBoulders,waterway,riverShelter});
})(Land);
