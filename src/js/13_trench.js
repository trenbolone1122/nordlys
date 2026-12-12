// THE PARKED MACHINE'S APPROACH / belt and runners cut the actual field.
//  1 Two-radius turn solved in arc length; path ends under the stopped machine.
//  2 Twin skis, separate polished carbide cuts and split powder curls.
//  3 Track pans, interrupted lugs and drive-window stamps at the sled's pitch.
//  4 Pushed-up banks with a deep outside fan, then smaller thrown clods.
//  5 Stationary footprint under the loaded rear suspension and skis.
//  6 Independently settling grains, with a closed-form gust/drag clock.
//  7 Release of ski shavings after the runner; fractured banks under bogies.
//  8 A final short, raked plume and loose fractured pieces on the toe slope.
//  9 Runner-edge extrusion and scalloped shear line under the front arm.
((L) => {
  const {sq,clamp,smooth,noise,dice,sat,mix} = L;
  const pitch=.073;
  function direction(s) {
    const yaw=N.sled.yaw;
    // Reverse integration from rest. Straight through the drive section,
    // then turn from the drainage shelf into a tighter braking hook before
    // reaching the lane. Minimum turning radius is 1.31 m at the track and
    // 1.84 m at the outside ski. The previous bend is more widely spaced.
    return yaw +
      (1.47*smooth(.86,3.74,s)-1.09*smooth(3.8,7.48,s)
        +1.48*smooth(11.16,15.84,s));
  }
  // Most of the mass is driven in front of the ski, carried forward with
  // the machine, then peels away on the outside. Directing it exactly along
  // the local normal would pile all the deposition on one artificial ring.
  // Evaluate speed from distance left to stop, lateral force from the turn,
  // and time of flight from the height of the tip above the uncut surface.
  function plume(s,turn,launch,friction) {
    const speed=Math.min(3.87,Math.sqrt(Math.max(0,3.51*(s-.361))));
    const slip=1-Math.exp(-sq(speed)*Math.abs(turn)*.362);
    const weight=launch*launch;
    const vertical=(.219+.334*weight)*speed*(.49+.57*slip);
    const cross=(.139+.611*weight)*speed*(.23+.77*slip);
    const forward=(.298+.244*friction)*speed;
    const time=(vertical+Math.sqrt(sq(vertical)+.087*19.62))/9.81;
    const drag=(1-Math.exp(-2.36*time))/2.36;
    return {across:cross*drag,along:forward*drag,slip};
  }
  function setTrench() {
    const segments=new L.Stamps(1.5);
    const nodes=[];
    const size=.1025;
    let s=-16*size, x=N.sled.x+s*Math.sin(N.sled.yaw),z=N.sled.z+s*Math.cos(N.sled.yaw);
    // s increases backwards in time; (cx,cz) is the local right of the sled.
    for (let i=-16;i<172;i++) {
      const start=direction(s), middle=direction(s+.5*size), end=direction(s+size);
      const dx=Math.sin(middle), dz=Math.cos(middle);
      const turn=(end-start)/size;
      const curved={s,x,z,dx,dz,cx:dz,cz:-dx,turn,size,i};
      const reach=(s< -1 ? 1.52 : 1.04+.89*smooth(.03,.24,Math.abs(turn)));
      segments.add(curved,x+dx*size*.5,z+dz*size*.5,reach+size*.76);
      nodes.push(curved);
      x+=dx*size; z+=dz*size; s+=size;
    }
    L.trench={nodes,size,segments,stop:s};
    const sprays=[];
    const r=dice(42181);
    const minTravel=1.24;
    for (let i=0;i<820;i++) {
      const fan=i<298, track=i>=530, braked=i>=720;
      const offset=r(-.98,.98);
      const s=fan ? r(1.28,3.68) : braked ? r(-1.31,.93) : r(minTravel,L.trench.stop-.76);
      // The right-hand hook ploughs on the east. A hard crust lip carries
      // a necklace of sloughed clods; larger chunks land close to that lip.
      const side=fan ? -1 : Math.sign(offset);
      const travel=fan?plume(s,(direction(s+.05)-direction(s-.05))*10,r(),Math.abs(offset)):null;
      const radius=fan ? .693+.062*offset+travel.across : track && !braked ? r(.16,.34) : r(.62,.84);
      const q=trenchPoint(s,side*radius);
      if(fan) {
        const theta=direction(s);
        q.x-=travel.along*Math.sin(theta);
        q.z-=travel.along*Math.cos(theta);
      }
      const vol=r()**2;
      const brake=braked?smooth(.29,-.54,s):0;
      const near=smooth(2.461,.856,s)*smooth(.357,.637,radius);
      const scale=(.0048+.052*vol)*mix(1,.668,brake)*(fan?1:.77)*(1-.338*near)*
        mix(1,.54,smooth(.78,1.47,radius));
      sprays.push({x:q.x,z:q.z,yaw:r(0,6.28),seed:r.i(1234,999913),
        w:scale*r(.72,1.68),h:scale*r(.46,1.35)*(1-.283*near),d:scale*r(.79,1.45)});
    }
    shedBrake(sprays);
    splitCurls(sprays);
    L.trench.sprays=sprays;
  }
  function splitCurls(sprays) {
    const r=dice(810917);
    for(const side of [-1,1])for(const flank of [-1,1]) {
      // Along the last bearers the edges of the shovel peel the new crust
      // into strips. Fragments rotate out of these strips onto the loose
      // bank, with a diminishing forward component as the runner comes to rest.
      for(let j=0;j<11;j++) {
        const s=-1.428+(j+r(.067,.873))*.101;
        const wedge=runout(s,side,flank);
        const size=r(.009,.024)*(.51+.49*wedge.split);
        const az=r(.11,.94)*side*flank;
        const length=r(.026,.137);
        const n=r.i(3,8);
        for(let i=0;i<n;i++) {
          const t=(i+r(.09,.86))/n;
          const land=s+t*length+r(-.019,.027);
          const tumble=wedge.axis+r(.013,.069)*t+r(-.009,.027);
          const offset=Math.max(.128,tumble);
          const u=side*(.535+flank*offset);
          const {x,z}=trenchPoint(land,u);
          const scale=size*r(.516,1.236)*(1.17-.713*t);
          sprays.push({x,z,yaw:N.sled.yaw+az+r(-.241,.369),
            seed:r.i(129,392681),w:scale*r(.52,1.091),
            h:scale*r(.492,.983),d:scale*r(.787,1.592)});
        }
      }
    }
  }
  function shedBrake(sprays) {
    const r=dice(673119);
    const push=(s,u,diameter,phi,long,high)=>{
      const q=trenchPoint(s,u);
      const width=diameter*r(.621,1.167);
      sprays.push({x:q.x,z:q.z,yaw:N.sled.yaw+phi,
        seed:r.i(319,702683),w:width,d:diameter*long,h:diameter*high});
    };
    for(const side of [-1,1]) {
      // In the furrow BEHIND each runner, narrow curls have lost their
      // support. Some fall down the inside wall and slide obliquely across
      // the polished bottom, with shorter fragments at the end of the skid.
      const rows=r.i(9,15);
      for(let j=0;j<rows;j++) {
        const start=-.369+(j+r(.08,.916))/rows*1.631;
        const inside=r()>.321?1:-1;
        const offset=inside*r(.067,.121);
        const depth=r(.039,.137);
        const az=r(-1.37,-.41)*side*inside;
        const length=r(.041,.143);
        const chips=r.i(3,10);
        const base=r(.008,.021);
        for(let k=0;k<chips;k++) {
          const t=(k+r(.03,.947))/chips;
          const across=.535-offset+inside*depth*t+r(-.019,.019);
          const along=start+length*t+r(-.009,.011);
          const size=base*r(.51,1.047)*(1.-.519*t);
          push(along,across*side,size,az+r(-.763,.534),r(.746,1.929),r(.447,.979));
        }
      }
      // A narrow wedge breaks into fragments off the outside of the
      // leading shovel. Its nose at s=-1.50 is bent clear of the surface.
      // No new grain is placed inside the stationary flat bearing patch.
      for(let i=0;i<97;i++) {
        const v=r(),lead=.099+.474*sq(v);
        const offset=r(-.166,.234)*(.53+.761*v);
        const s=-1.349-lead+r(-.029,.039);
        const u=side*(.549+offset);
        const vol=r(.005,.032)*(1.-.437*v)*r(.67,1.24);
        push(s,u,vol,r(-2.16,1.87),r(.653,1.61),r(.69,1.41));
      }
      // Dry flakes were thrown ahead during the hard portion of braking.
      // A small amount reached the rising ground ahead of the machine,
      // where it rests tilted, with its angular sides in the low beam.
      for(let i=0;i<54;i++) {
        const reach=r(.0,1.);
        const load=r(.004,.027)*r(.59,1.38);
        const s=-2.064-.986*reach;
        const u=side*(.593+r(-.346,.459)*(.631+.369*reach));
        push(s,u,load,r(-.681,.911)*side,r(.53,1.74),r(.479,1.16));
      }
      // Chunks accompany the five strongest scallops in the wall
      // next to the compressed outside track. Stay off the rubber itself.
      for(const wheel of [.248,.483,.739,.992,1.146]) {
        for(let i=0;i<11;i++) {
          const size=r(.004,.015);
          push(wheel+r(-.073,.101),side*r(.213,.319),size,
            r(-1.14,1.483),r(.63,1.419),r(.54,1.11));
        }
      }
    }
  }
  function trenchPoint(s,u) {
    const t=L.trench;
    const k=clamp(Math.floor(s/t.size)+16,0,t.nodes.length-1);
    const p=t.nodes[k];
    return {x:p.x+p.cx*u+p.dx*(s-p.s), z:p.z+p.cz*u+p.dz*(s-p.s)};
  }
  function coordinates(x,z,out) {
    const items=L.trench.segments.at(x,z);
    let best=4.5, found=false;
    for (let i=0;i<items.length;i++) {
      const seg=items[i], rx=x-seg.x, rz=z-seg.z;
      const delta=rx*seg.dx+rz*seg.dz;
      const q=clamp(delta,0,seg.size);
      const dst=sq(rx-seg.dx*q)+sq(rz-seg.dz*q);
      if (dst<best) {
        found=true;
        best=dst;
        out.s=seg.s+q;
        out.u=rx*seg.cx+rz*seg.cz;
        out.turn=seg.turn;
      }
    }
    out.distance=Math.sqrt(best);
    return found;
  }
  function modulo(v,size) { return v-size*Math.floor(v/size); }
  function lugs(s,u) {
    // Alternating split chevrons roll off the tread into a pressure-rounded
    // edge. The drive windows leave two broken positive rails in the belt.
    const cross=Math.abs(u);
    const centre=smooth(-.013,.013,u)*2-1;
    // The transition between successive grousers has finite width. A sign
    // flip in either coordinate leaves vertical, pixel-stepped shear faces.
    const phase=Math.sin(Math.PI*(s-.026)/pitch);
    const right=smooth(.39,-.39,phase);
    function row(hand) {
      const k=s+.171*cross+.014*hand*centre;
      const rib=Math.abs(modulo(k+.0365,pitch)-.0365);
      const recess=smooth(.019,.009,rib);
      const cut=smooth(.025,.009,Math.abs(hand*u-.064));
      const secondary=smooth(.012,.005,Math.abs(rib-.029))*smooth(.093,.131,cross);
      const clip=smooth(.016,.006,Math.abs(cross-.086))*smooth(.029,.01,rib);
      const split=smooth(.025,.012,cross)*smooth(.018,.01,rib);
      return .008*clip+.003*split-.022*recess*(1-.88*cut)-.009*secondary;
    }
    if(right===0) return row(-1);
    if(right===1) return row(1);
    return mix(row(-1),row(1),right);
  }
  function forwardSpray(s,u,d) {
    // Use true longitudinal distance here. A closest-point projection
    // onto the trench polyline would clamp everything to its endpoint.
    if(s< -3.137||s> -1.361||Math.abs(u)>1.281)return 0;
    const side=u<0?-1:1;
    const cross=Math.abs(u);
    const shove=noise(7.38*s-1.87*u,8.33*u+4.19*s,73591);
    const clump=noise(13.67*u+11.82*s,s*14.73-u*9.79,73763);
    const chip=noise(19.37*s-u*28.417,u*17.31+s*31.72,94687);
    const onset=smooth(-1.361,-1.456,s);
    const entry=cross-.539-.113*(s+1.519)*side-.014*clump;
    const arc=s+1.516-.843*sq(entry)-.033*shove;
    const fan=smooth(.223,.041,Math.abs(arc))*smooth(.246,.014,Math.abs(entry));
    const leading=smooth(.148,.017,Math.abs(arc+.213-.041*clump));
    const heap=fan*(.056+.022*shove+.013*clump+.007*chip);
    const fall=leading*smooth(.294,.053,Math.abs(entry))*(.022+.011*clump);
    const front=cross-.513-.094*side-.082*shove;
    const wash=smooth(-3.137,-2.866,s)*smooth(-1.716,-2.169,s);
    const spread=smooth(.557,.018,Math.abs(front-.086*clump));
    const split=smooth(-.19,.77,shove+.641*clump+.354*chip);
    const toes=wash*spread*split*(.043+.009*chip+.019*shove);
    d.wind=Math.max(d.wind,.749*onset*fan);
    d.pack=Math.max(d.pack,.239*onset*fan);
    return onset*(heap+fall+toes);
  }
  function collapseAtRest(s,u,pattern,small) {
    const across=Math.abs(u);
    if(s<-.405||s>1.649||across>.839||across<.173)return 0;
    const serration=noise(18.43*u+5.46*s,s*13.729-7.613*u,24983);
    const shift=noise(4.932*s-.617*u,u*6.981+.741*s,30537);
    const fresh=noise(22.436*u-9.647*s,4.173*u+24.39*s,4713);
    const side=u<0?-1:1;
    const run=smooth(-.405,-.282,s)*smooth(1.649,1.419,s);
    const inside=smooth(.173,.213,across)*smooth(.412,.278,across);
    const loose=smooth(-.416,.39,serration+.471*shift+.369*fresh);
    const tread=smooth(.017,.111,s)*smooth(1.482,1.316,s);
    const imprint=s+.019*pattern+.011*serration+.019*side*(across-.213);
    let punch=0;
    for(const hub of [.248,.483,.739,.992,1.146]) {
      const offset=Math.abs(hub-imprint);
      punch=Math.max(punch,smooth(.134,.023,offset));
    }
    const lug=smooth(.034,.008,Math.abs(modulo(imprint-.14,pitch)-.0365));
    const packed=tread*inside*(.014+.027*punch+.011*loose+.005*lug);
    const split=inside*run*(.006*serration+.005*fresh+.004*small);
    const groove=across-.535;
    const width=.049+.028*(1.-shift*side);
    const deep=smooth(.122,.043,Math.abs(groove));
    const ledge=smooth(width,.016,Math.abs(Math.abs(groove+.009*serration)-.101));
    const lips=smooth(.177,.121,Math.abs(groove));
    const shear=smooth(-.343,.623,shift+.316*pattern);
    const chipped=ledge*(.014*serration+.007*fresh-.019*shear);
    const slide=smooth(.126,.036,Math.abs(s+.49*groove+.219));
    const drift=deep*(slide*(.022+.007*fresh)+.021*loose*shear);
    const tumble=lips*loose*(.012+.007*small)*(.41+.59*shear);
    return split-packed+run*(chipped+drift+tumble);
  }
  function runout(s,side,flank) {
    // The runner flexes as the tip leaves and re-enters the crust.
    // Long folds with a sharp, irregular buckle at the last point of
    // pressure are interrupted by small ruptures at the shaving width.
    const seed=73031+11*side+19*flank;
    const roll=noise(5.387*s,1.77,seed);
    const scuff=noise(14.41*s+3.71*roll,2.97,seed+1);
    const waves=noise(31.638*s+.741*scuff,3.418,seed+2);
    const split=smooth(-.371,.684,scuff+.469*waves-.213*roll);
    const pivot=smooth(.394,.087,Math.abs(s+1.187+.026*roll));
    const axis=.141+.014*roll+.009*scuff+.012*pivot-.007*split;
    const plough=.032+.013*roll+.014*split+.019*pivot;
    return {axis,plough,split,waves};
  }
  function skiSill(s,u,d) {
    const rim=Math.abs(u)-.535;
    const offset=Math.abs(rim);
    if(s< -1.487||s>-.213||offset<.089||offset>.242)return 0;
    const side=Math.sign(u),flank=Math.sign(rim);
    const q=runout(s,side,flank);
    const blade=smooth(-1.487,-1.309,s)*smooth(-.213,-.518,s);
    const skirt=smooth(.089,.127,offset)*smooth(.242,.186,offset);
    const snag=noise(19.33*u-9.29*s,17.49*s+13.88*u,56337);
    const fleck=noise(53.816*s+18.811*u,35.029*u-23.573*s,56339);
    const push=offset-q.axis-.013*snag-.004*fleck;
    const trough=smooth(.038,.011,Math.abs(push+.018+.008*snag));
    const shear=smooth(.061,.014,Math.abs(push-.012));
    const face=smooth(.099,.011,Math.abs(push+.004));
    const uplift=blade*skirt;
    const compression=uplift*trough*(.71+.29*q.split);
    const grain=uplift*face*(.012*snag+.005*fleck+.008*q.waves);
    const curb=uplift*shear*q.plough*(.893+.217*flank);
    const drop=compression*(.011+.014*q.split);
    d.cavity=Math.max(d.cavity,.307*compression);
    d.pack=Math.max(d.pack,.387*compression);
    d.wet=Math.max(d.wet,.142*compression);
    d.wind*=1.-.417*uplift;
    return grain+curb-drop;
  }
  function trenchRelief(x,z,d) {
    if (z> -22.81 || z< -41.7 || x>2.51 || x< -11.5) return 0;
    const dx=x-N.sled.x,dz=z-N.sled.z;
    const yaw=N.sled.yaw;
    const co=Math.cos(yaw),si=Math.sin(yaw);
    const longitudinal=dx*si+dz*co;
    const lateral=dx*co-dz*si;
    const tossed=forwardSpray(longitudinal,lateral,d)+skiSill(longitudinal,lateral,d);
    if(z> -24.45)return tossed;
    const tr={};
    if (!coordinates(x,z,tr) || tr.distance>1.98) return tossed;
    const {s,u,turn}=tr;
    const dust=smooth(-1.55,-1.18,s)*smooth(L.trench.stop-.05,L.trench.stop-1.83,s);
    if (dust===0) return tossed;
    const loose=noise(x*17.32,z*15.22,854), large=noise(x*5.15,z*5.18,361);
    const splinter=noise(x*53,z*50,159);
    const locked=smooth(2.131,.79,s);
    const pattern=.612*large+.273*loose+.115*splinter*(1-.67*locked);
    const side=Math.sign(u), ac=Math.abs(u);
    const turnWeight=sat(Math.abs(turn)*2.6);
    const slid=turnWeight*.047*side*large;
    const belt=smooth(-.066,.07,s)*smooth(.237,.177,ac-.014*pattern);
    const compact=smooth(.21,.155,ac);
    const lug=lugs(s,u);
    const shear=smooth(.265,.173,ac)-smooth(.195,.152,ac);
    const ridge=smooth(.079+.037*locked,.009,Math.abs(ac-.264+.023*pattern));
    const rear=smooth(.92,.56,Math.abs(s-.61));
    const sunken=smooth(.87,.39,ac)*smooth(1.7,1.36,Math.abs(s+.058));
    const pan=-belt*(.082+.038*rear+.013*turnWeight+.007*loose);
    // The stopped patch under the two idlers compresses another few cm. The
    // material inside it has been crushed and refrozen, unlike the rough edges.
    const hard=facingRunner(s,u,slid,pattern);
    const carbide=hard.carbide, ski=hard.ski;
    const footprint=smooth(.71,.43,Math.abs(s+.903));
    const runner=-ski*(.043+.012*footprint+.011*pattern)-.022*carbide;
    const skiRim=hard.rim*(.024+.021*pattern+.028*turnWeight)*(1-.516*locked);
    const stop=.022*sunken*(.52+.48*rear);
    const shoulderLip=smooth(.143,.183,ac);
    const beltFill=belt*(.49+.51*smooth(.73,1.12,s))*compact*lug;
    const groove=hard.scrape*(.0037+.0021*loose)*(.684+.316*turnWeight);
    const tumbling=.013*shear*(loose+splinter);
    const berm=(.057+.039*pattern+.011*splinter*(1-.86*locked))*ridge*(1-.643*locked);
    const shoulder=smooth(.193,.017,Math.abs(ac-.704+.032*pattern));
    const piled=smooth(.91,.67,ac)*smooth(.45,.68,ac);
    const outside=turnWeight*sat(.5-.5*side*Math.sign(turn));
    const bend=plume(s,turn,.624,.51);
    const route=smooth(.65,1.43,s)*smooth(3.89,3.15,s);
    const flow=.719+bend.across+.091*large;
    const reach=.247+.23*bend.slip+.141*turnWeight;
    const fan=smooth(reach,.084,Math.abs(ac-flow))*smooth(.39,.68,ac);
    const thrust=.042*large+.016*loose+.018*splinter*(1-.776*locked);
    const spray=(.085+thrust)*fan*outside*(.49+.79*route)*(1-.604*locked);
    // As the ski settles to rest it ceases ploughing. The two narrow cuts
    // stay intact but the last banks contain a dwindling mass of powder.
    const deceleration=smooth(-1.12,.537,s+.142*large);
    const crest=((.057+thrust)*shoulder+.017*piled)*(.209+.791*deceleration)*(1-.608*locked);
    const polished=hard.scrape*sat(.63+.42*loose);
    d.cavity=Math.max(d.cavity,dust*(.55*belt+.36*ski+.19*carbide+.09*sunken+.11*polished));
    d.pack=Math.max(d.pack,dust*sat(.72*belt+.51*ski+.16*sunken+.135*polished));
    d.wet=Math.max(d.wet,dust*(.21*rear*belt+.43*carbide+.183*ski+.18*polished));
    d.wind=mix(d.wind,.14,sat(ski+belt));
    const scallop=.39*shoulderLip*shear*lug;
    const collapsed=collapseAtRest(longitudinal,lateral,pattern,splinter);
    return tossed+dust*(pan+runner-groove+skiRim-stop+beltFill+scallop+
      tumbling+berm+crest+spray+collapsed);
  }
  function facingRunner(s,u,slid,pattern) {
    const stance=.535;
    const carve=Math.abs(Math.abs(u)-stance+slid+.01*pattern);
    const wide=smooth(.118,.061,carve);
    const steel=smooth(.025,.005,carve);
    const rim=smooth(.047,.006,Math.abs(carve-.123));
    const launch=smooth(-1.47,-1.13,s);
    // The rough steel combs two converging lines into the runner channel.
    // Occasional cross-ridges are left behind by interrupted longitudinal slip.
    const bias=.0037*Math.sin(s*4.21+.63*u)+.003*pattern;
    const gouge=smooth(.012,.002,Math.abs(carve-.047+bias));
    const outer=smooth(.011,.003,Math.abs(carve-.071+.53*bias));
    const flakes=smooth(.015,.004,Math.abs(modulo(s+u*.21,.079)-.041));
    const scrape=wide*launch*(gouge+.63*outer)*(.69+.31*flakes);
    return {ski:launch*wide,carbide:launch*steel,rim:launch*rim,scrape};
  }
  function scatterTrench(tiles,seat) {
    for (const e of L.trench.sprays) {
      const g=tiles.get(e.x,e.z,'crumb',true);
      L.snowChip(g,e,seat(e.x,e.z),seat,e.h>.0173);
    }
  }
  function spindrift(scene) {
    const g = new L.Geometry(true);
    const r=dice(86305);
    for (let i=0;i<754;i++) {
      const u=r(-1.1,.55),s=r(.65,5.4);
      const {x,z}=trenchPoint(s,u);
      const y=L.height(x,z);
      const radius=r(.0009,.0038);
      const phase=r(0,1),velocity=r(.165,.44),loft=r(.11,.63);
      // Octahedral crystals with a distinct long axis; low in the beam.
      const base=g.count;
      for (let j=0;j<6;j++) {
        const dx=j===4?0:j===5?0:Math.cos(j*Math.PI/2);
        const dz=j<4 ? -Math.sin(j*Math.PI/2) : 0;
        const dy=j===4 ? 1 : j===5 ? -1 : 0;
        g.vertex(x+dx*radius,y+dy*radius*1.46,z+dz*radius,dx,dz,phase,velocity,loft,s);
      }
      for (let j=0;j<4;j++) {
        const k=(j+1)%4;
        g.tri(base+j,base+k,base+4);
        g.tri(base+k,base+j,base+5);
      }
    }
    const powder=N.mat({
      name:'Drifting belt snow',
      vertexPars:'in vec4 landData;',
      varyings:'varying vec2 vFall;',
      vertex:/* glsl */`
        float seed=landData.x;
        float age=fract(seed+landData.y*uTime);
        float gust=sin(uTime*1.23+landData.w*1.98);
        float drop=(1.-age*age)*landData.z;
        p.y+=drop+.016*sin(TAU*age+seed*4.);
        p.x+=.21*age*age-.07*gust+.021*sin(age*TAU*1.7+seed*41.);
        p.z+=.04*sin(age*TAU*1.2+seed*64.)-.085*age;
        vFall=vec2(age,seed);
      `,
      surface:/* glsl */`
        s.albedo=vec3(.78,.89,.98);
        s.rough=.29;
        s.trans=.27;
        s.wrap=.41;
        s.transColor=vec3(.66,.91,1.);
        float floating=smoothstep(.015,.195,vFall.x)*(1.-smoothstep(.72,.982,vFall.x));
        s.alpha=floating*.72;
        float glint=pow(max(0.,cos(17.*vFall.x+TAU*vFall.y)),19.);
        s.emissive+=vec3(.66,.84,1.)*glint*.43;
      `,
      transparent:true,depthWrite:false,cast:false
    });
    const mesh=g.send(scene,powder,'Last powder from the outside ski');
    mesh.userData.cast=false;
    mesh.geometry.boundingSphere.radius+=1;
  }
  Object.assign(L,{setTrench,trenchRelief,trenchPoint,trenchCoord:coordinates,scatterTrench,spindrift});
})(Land);
