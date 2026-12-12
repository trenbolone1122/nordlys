// Tools of a working harbour, freely standing in the snow. Members are cut in
// their own grain frame. In each case the sequence is six separate mesh ranges:
// Woodpile  1 sleepers   2 crib       3 firewood  4 boards   5 dogs   6 snow
// Sawbuck   1 legs       2 long brace 3 crossbar  4 billet   5 iron   6 snow
// Kicksled  1 runners    2 stanchions 3 seat      4 steering 5 stays  6 snow
// Salt cask 1 heads      2 staves     3 hoops     4 bung     5 rivets 6 snow
// Fish box  1 sole       2 uprights   3 slats     4 handles  5 nails  6 snow
// Bench     1 feet       2 mortises   3 seat      4 back     5 pins   6 snow
// Moisture, wear, iron oxide and frost: 44 and 46. End-grain and rind: 68.
Built.quay=(()=>{
  const {finish,stream,vec:{sub,unit,mid,interp,add},turn,clamp}=Built;
  const {sin,cos,PI,hypot,abs}=Math;
  const A={
    aged:finish(0x72503b,9,.81),
    wood:finish(0xa68561,9,.694),
    tar:finish(0x4b382e,9,.716),
    pale:finish(0xc6a681,9,.526),
    birch:finish(0xa47643,9,.415),
    haematite:finish(0x893933,7,.621),
    blue:finish(0x486879,7,.653),
    slate:finish(0x3f4948,7,.744),
    linen:finish(0x989483,7,.57),
    iron:finish(0x423937,1,.74),
    cold:finish(0x73787c,3,.68),
    brass:finish(0x987244,2,.407),
    galvanized:finish(0x8f9695,3,.437),
    seam:finish(0x2f2a28,1,.854),
    hemp:finish(0xb99f74,0,.51,.09,.71),
    cord:finish(0x716153,0,.75,.12,.68),
    lashing:finish(0x4b6364,0,.62,.12,.92)
  };
  // x, z, bearing in degrees, outer footprint, top of load, film study and seed.
  // Layout is solved off-line and is never conditional
  // on vegetation density, eye location, projection or visibility.
  const sites=[];
  function plot(name,type,x,z,yaw,w,d,h,t,seed){
    sites.push({name,type,x,z,yaw,w,d,h,t,seed});
  }
  plot('Alder','crib',-7.77,7.65,8,1.98,.86,1.21,17,1731);
  plot('Beech','crib',-15.65,74.59,-44,1.34,.91,1.2,5.3,4319);
  plot('Bucking','buck',-5.69,28.21,14,1.35,.77,.81,14,73471);
  plot('Spark','kick',-7.66,8.88,81,.71,1.86,.966,17,23488);
  plot('Salt','cask',-8.87,67.90,20,.918,.856,.96,7.5,4827);
  plot('Portage','crate',8.20,27.03,-8,1.31,.85,1.148,13.7,51039);
  plot('Northseat','seat',-9.24,53.23,1,2.96,.881,.84,10,39137);
  plot('Landing','dinghy',6.56,30.96,-137,1.66,4.36,1,13.7,33761);
  plot('Fjord','flake',27.82,-27.80,-38,4.39,1.83,2.35,17,55621);
  plot('Cove','flake',16.59,-58.41,8,4.28,1.86,1.709,59.5,913477);
  plot('Keel','dinghy',15.68,-64.98,81,1.79,4.86,1.19,59.5,98443);
  plot('Split','crib',18.59,-62.55,-4,3.3,1.04,1.35,59.5,691151);
  plot('Wicker','creel',9.1,28.79,-23,1.01,.86,.756,13.7,10383);
  const makers=Object.create(null);
  // Height of the local snow surface including roots, troughs, boot and ski
  // imprints. Tilted frames use fixed point iteration in local coordinates.
  function at(f,x,z) {
    let h=0;
    for(let i=0;i<3;i++){
      const [X,Y,Z]=f.point([x,h,z]);
      const step=(Land.height(X,Z)-Y)/f.y[1];
      h+=step;
      if(abs(step)<.0003)break;
    }
    return h;
  }
  function levelFrame(shop,q) {
    let f=shop.frame([q.x,Land.height(q.x,q.z),q.z],q.yaw*N.rad);
    if(['kick','dinghy','creel'].includes(q.type)){
      // Long runners follow the ground slope rather than floating above it.
      const a=q.w*.381,b=q.d*.412;
      const slopeX=clamp((at(f,a,0)-at(f,-a,0))/(2*a),-.132,.132);
      const slopeZ=clamp((at(f,0,b)-at(f,0,-b))/(2*b),-.139,.139);
      f=f.roll(Math.atan(slopeX)).pitch(-Math.atan(slopeZ));
    }
    const heights=[];
    const support=q.type==='kick'?.31:.41;
    for(const x of [-support*q.w,0,support*q.w])
      for(const z of [-.389*q.d,-.16*q.d,.113*q.d,.392*q.d])
        heights.push(at(f,x,z));
    heights.sort((a,b)=>a-b);
    const bearing=q.type==='kick'?4:q.type==='dinghy'?6:7;
    // Preserve x,z. A global vertical rise is a pure shift of the zero plane.
    const h=f.o[1]+heights[bearing]/f.y[1];
    return new Built.Frame(shop,[q.x,h,q.z],f.x,f.y,f.z);
  }
  // A compacted annulus and wind pillow with its outer edge sewn below the
  // sampled snow surface. The crust grows round each actual leg or stake.
  function foot(f,x,z,a,b,y,seed) {
    const phase=seed%turn;
    f.grid('snow',18,7,(u,t)=>{
      const theta=turn*u;
      const lobe=1.+.159*sin(3*theta+phase)+.065*cos(5*theta-.2*phase);
      const radius=.28+.94*t*lobe;
      const U=x+a*radius*cos(theta),V=z-b*radius*sin(theta);
      const snow=at(f,U,V);
      const high=y*(.78+.26*cos(theta-.7)+.134*cos(5*theta+phase));
      const pressed=high*(.53+.47*sin(PI*t))*Math.pow(1.-t*t,1.2);
      return [U,snow+pressed-.016-.007*cos(2*theta+t*3+phase),V];
    },undefined,{wrapU:true,flip:true});
  }
  function ringCap(f,x,y,z,a,b,h,seed,rows=8) {
    const phase=seed%turn;
    f.grid('snow',28,rows+4,(u,t)=>{
      const phi=turn*u,cut=rows/(rows+4);
      const d=clamp(t/cut),l=clamp((t-cut)/(1.-cut));
      const e=.037*cos(5*phi+phase)+.021*cos(9*phi-.41*phase)+.097*sin(phi);
      const r=(.97+.173*e)*Math.sin(1.571*d)+.083*sin(PI*l);
      const X=x+a*r*cos(phi),Z=z-b*r*sin(phi);
      const H=1.-.206*r*r-.184*r**8+r*e+.076*sin(11*X+6*Z+phase);
      const depth=h*H*(1.-l*l*(3.-2*l))-.013*l;
      return [X,y+depth,Z];
    },undefined,{wrapU:true,flip:true});
  }
  function pin(f,p,dir=[0,0,1],r=.012,coat=A.cold) {
    const point=t=>p.map((n,k)=>n+dir[k]*t);
    f.pin('iron',point(-.018),point(.0027),r,coat,8);
    f.pin('iron',point(.002),point(.009),r*.72,A.iron,6,r*.61);
  }
  function tie(f,p,q,r,material=A.hemp) {
    const g=f.align(p,q);
    const long=Math.hypot(...sub(q,p));
    for(let i=0;i<3;i++){
      const wrap=Array.from({length:15},(_,j)=>{
        const a=(j/14+.036*i)*turn;
        return [r*cos(a),long*.5+(i-1)*.013+.003*sin(2*a),-r*sin(a)];
      });
      g.pipe('tow',wrap,.0065,material,6,{caps:false});
    }
    const knot=mid(p,q);
    f.ellipsoid('tow',add(knot,[0,0,r]),[.016,.023,.016],material,9,6);
    f.catenary('tow',add(knot,[0,0,r]),add(knot,[.043,-.09,r+.032]),.019,
      .0052,material,6,10,.016);
  }
  function mark(f,k) {
    if(__STAGE__) f.shop.section='yard:'+k;
  }
  // Split, sawn billets. The same angular split, offset heart and radiating
  // wedge continue down to both ends. The cap fragment sees cartesian
  // coordinates for the sawn rings; the rind uses a periodic peel surface.
  function billet(f,length,radius,rand,seed,split=0) {
    const phase=rand(0,turn),rough=rand(.24,.88);
    const grade=rand.one([0xb89b70,0xa87f4e,0xb6946f,0xb8935e,0xa27847]);
    const bare=finish(grade,1,rough,0,radius,seed);
    const rind=finish(rand.one([0x735947,0x665347,0x75634d,0x746052]),2,rough,0,radius,seed);
    const warp=rand(-.039,.034);
    const point=(u,t)=>{
      const a=turn*u;
      const radiusAt=radius*(1.+.065*sin(5*a+phase)+.039*cos(9*a-.3*phase)+warp*(2*t-1));
      const x=cos(a)*radiusAt;
      const y=Math.min(sin(a)*radiusAt,radius*(1.15-split+.072*cos(4*a+phase)));
      return [x,y,(t-.5)*length+radius*(.06*x/radius+.027*sin(3*a+phase))];
    };
    const cut=(u,v,p)=>[p[0]/radius,p[1]/radius,2*v-1];
    f.grid('billet',22,3,point,rind,{
      wrapU:true,size:[2*radius,2*radius,length],cut,
      uv:(u,v)=>[u,v]
    });
    for(const back of [0,1]){
      const p=(u,v)=>{
        const [x,y,z]=point(u,back);
        return [v*x,v*y,(back-.5)*length+v*(z-(back-.5)*length)];
      };
      f.grid('billet',22,4,p,bare,{
        wrapU:true,flip:!!back,size:[2*radius,2*radius,length],
        uv:(u,v,q)=>[.5+.5*q[0]/radius,.5+.5*q[1]/radius],
        cut:(u,v,q)=>[q[0]/radius,q[1]/radius,2*back-1]
      });
    }
  }
  function crib(f,q,r) {
    const w=q.w-.13,d=q.d-.22,h=q.h-.209;
    const side=w*.5-.059;
    const shelf=Array.from({length:3},(_,k)=>(k-1)*(d*.5-.069));
    mark(f,1);
    for(const z of shelf) {
      f.box('wood',[0,.039,z],[w,.139,.097],A.tar,.007);
      for(const k of [-1,1]) {
        const x=k*(side-.038);
        const low=at(f,x,z)-.136;
        f.box('wood',[x,(low+.053)*.5,z],[.124,.053-low,.127],A.tar,.009);
      }
    }
    mark(f,2);
    for(const k of [-1,1]){
      for(const z of [-1,1]){
        const x=k*side;
        f.box('wood',[x,h*.473,z*d*.43],[.076,h*1.027,.066],A.aged,.004);
      }
      f.bar('wood',[k*side,.166,-k*d*.404],[k*side,h-.053,k*d*.404],.056,.082,A.wood,.004);
    }
    f.bar('wood',[-side,.107,-d*.459],[side,h-.024,-d*.459],.052,.039,A.aged,.002);
    mark(f,3);
    const rows=6,rowH=(h-.132)/rows, count=Math.floor((2*side-.092)/rowH);
    const spacing=(2*side-.092)/count;
    const ends=[];
    for(let i=0;i<rows;i++) {
      const n=count-(i%2);
      for(let j=0;j<n;j++){
        const x=(j+.5-n/2)*spacing+r(-.004,.004);
        const y=.104+(i+.49)*rowH+r(-.004,.004);
        const z=r(-.016,.042);
        const length=r(d*.683,d*.912);
        const rr=.5*Math.min(spacing,rowH)*r(.923,1.082);
        const split=i===rows-1?r(.24,.756):r(0,.423);
        billet(f.shift(x,y,z).roll(r(-1.14,.97)).yaw(r(-.027,.027)),
          length,rr,r,r(.61,511),split);
        if(z+length*.5>.406*d)ends.push([x,y+rr*.61,z+length*.5]);
      }
    }
    mark(f,4);
    const roof=f.shift(0,h,0).pitch(.042);
    for(let i=0;i<5;i++)
      roof.box('wood',[0,.015,(i-2)*(q.d-.118)/5],
        [q.w-.066+r(-.018,.013),.054,(q.d-.138)/5],A.wood,.004);
    mark(f,5);
    for(const k of [-1,1]) for(const z of [-1,1]){
      const g=f.shift(k*side,0,z*.43*d);
      for(const y of [.066,h-.041]) {
        g.box('iron',[k*.04,y,0],[.012,.123,.061],A.iron,.002);
        pin(g,[k*.045,y,0],[k,0,0],.016);
      }
      g.pin('iron',[0,h-.02,0],[0,h+.044,0],.007,A.cold,7);
    }
    mark(f,6);
    roof.cap([0,.036,0],q.w,q.d-.026,.17,{soft:true,slump:.113,nu:24,nv:11});
    for(const k of [-1,1])for(const z of shelf)foot(f,k*side,z,.19,.164,.095,q.seed+z+k);
    for(const p of ends) if(r()>.63)
      f.ellipsoid('snow',p,[r(.023,.062),.013,r(.011,.028)],undefined,9,5);
    return {detail:[f,[.111,.648,d*.417],11,3,.5,39]};
  }
  function buck(f,q,r) {
    const a=.446,b=.272;
    mark(f,1);
    for(const k of [-1,1])for(const s of [-1,1]) {
      const x=k*a+s*.038,z=s*b;
      f.bar('wood',[x,at(f,x,z)-.092,z],[x,.711,-s*.144],.064,.073,A.aged,.005);
    }
    mark(f,2);
    for(const s of [-1,1]){
      const z=s*.16;
      f.box('wood',[0,.184,z],[1.093,.066,.054],A.tar,.004);
      f.bar('wood',[-.437,.469,.003],[.427,.183,z],.047,.039,A.wood,.004);
    }
    mark(f,3);
    f.box('wood',[0,.413,0],[1.16,.118,.079],A.wood,.005);
    for(const k of [-1,1])
      f.box('wood',[a*k,.469,0],[.226,.047,.092],A.aged,.006);
    mark(f,4);
    const log=f.shift(.019,.614,.019).yaw(PI*.5).roll(-.424);
    billet(log,1.263,.116,r,r(1,464),.33);
    mark(f,5);
    for(const k of [-1,1]) {
      f.pin('iron',[k*a-.099,.439,0],[k*a+.099,.439,0],.013,A.cold,10);
      for(const s of [-1,1]){
        pin(f,[k*a+.094*s,.439,0],[s,0,0],.023);
        pin(f,[k*a+s*.041,.184,s*.189],[0,0,s],.012);
      }
    }
    mark(f,6);
    f.cap([0,.682,.013],1.324,.267,r(.107,.147),{slump:.184,soft:true,nu:22,nv:8});
    for(const s of [-1,1]){
      for(const k of [-1,1])foot(f,k*a+s*.038,s*b,.124,.117,.074,q.seed+k+s);
      f.cap([0,.209,s*.16],1.08,.076,.038,{nu:11,nv:4});
    }
    return {detail:[f,[.492,.562,-.006],67,9,.5,47]};
  }
  function kick(f,q,r) {
    const axle=.193;
    const sides=[-1,1];
    const legZ=.123;
    const railPath=t=>{
      const u=clamp((t-.814)/.186);
      const z=-.887+1.682*Math.min(.814,t)+.362*sin(u*1.91);
      const y=.017+.011*cos(5*t)+.224*(1-cos(u*1.91));
      return [0,y,z];
    };
    mark(f,1);
    for(const s of sides){
      const g=f.shift(s*axle,0,0);
      for(let i=0;i<43;i++){
        const a=railPath(i/43),b=railPath((i+1)/43);
        g.bar('iron',a,b,.018,.042,A.cold,.002,[1,0,0]);
        g.bar('iron',add(a,[0,-.015,0]),add(b,[0,-.015,0]),.018,.006,A.seam,.001,[1,0,0]);
      }
      g.box('wood',[.016*s,.037,-.429],[.087,.039,.389],A.aged,.008);
      for(let j=0;j<8;j++){
        g.box('iron',[.016*s,.058,-.575+j*.041],[.078,.009,.007],A.iron,.003);
      }
      const tip=railPath(1);
      g.pin('iron',add(tip,[-.028,0,0]),add(tip,[.028,0,0]),.021,A.brass,12);
      g.pipe('iron',[tip,[0,.317,.787],[0,.303,.752],[0,.282,.727],[0,.216,.71],
        [0,.089,.632],[0,.032,.574]],.011,A.cold,9);
    }
    mark(f,2);
    for(const s of sides) {
      const g=f.shift(s*axle,0,legZ);
      g.bar('wood',[0,.058,.0],[s*.032,.887,-.199],.045,.047,A.birch,.005);
      g.bar('wood',[0,.033,.313],[0,.387,.244],.041,.043,A.birch,.004);
      g.box('iron',[0,.059,.004],[.054,.083,.061],A.iron,.005);
      g.box('iron',[0,.046,.314],[.055,.052,.062],A.iron,.004);
      g.bar('wood',[0,.372,-.089],[0,.374,.268],.037,.041,A.aged,.005);
    }
    mark(f,3);
    for(let j=0;j<5;j++) {
      const t=j/4;
      f.box('wood',[0,.396+.016*t,.073+.077*j],[.514,.031,.072],A.haematite,.006);
    }
    for(const y of [.597,.682,.758])
      f.box('wood',[0,y,legZ-.221*y+.027],[.436,.058,.022],A.haematite,.005);
    mark(f,4);
    const handle=f.shift(0,.887,legZ-.199);
    handle.pin('wood',[-.327,0,0],[.327,0,0],.019,A.wood,15);
    for(const s of sides) {
      const grip=handle.shift(s*.197,0,0).roll(-s*PI*.5);
      grip.lathe('wood',[[0,.024],[.011,.029],[.019,.025],[.031,.02],
        [.086,.021],[.111,.027],[.124,.027],[.137,.024],[.141,.013]],A.birch,18);
      grip.lathe('iron',[[.013,.031],[.024,.031],[.028,.026]],A.brass,16);
    }
    mark(f,5);
    for(const s of sides){
      const x=s*axle;
      f.bar('iron',[x,.042,.682],[x,.361,.391],.016,.01,A.cold,.002);
      f.bar('iron',[x,.039,-.273],[x,.332,.052],.018,.008,A.cold,.001);
      f.bar('iron',[x,.054,.436],[-x,.329,.036],.012,.009,A.seam,.001);
      for(const [y,z] of [[.065,.133],[.383,.051],[.379,.364],[.883,-.077]]) {
        const bias=y>.6?.062:y>.2?.031:.024;
        pin(f,[x+s*bias,y,z],[s,0,0],.012);
      }
      for(let j=0;j<5;j++)pin(f,[x,.412+.004*j,.072+.077*j],[0,1,0],.006,A.brass);
      for(const y of [.597,.682,.758])pin(f,[s*.198,y,legZ-.221*y+.041],[0,0,1],.006);
    }
    const strap=[[-.191,.288,.749],[-.17,.186,.589],[-.083,.139,.48],
      [.046,.138,.466],[.147,.178,.563],[.193,.289,.756]];
    f.pipe('tow',strap,.007,A.cord,9);
    mark(f,6);
    f.cap([0,.409,.226],.531,.408,r(.062,.108),{nu:14,nv:12,slump:.148,soft:true});
    for(const s of sides) {
      const x=s*axle;
      for(const z of [-.647,.114,.392])foot(f,x,z,.089,.226,.034,q.seed+z*26+s);
      f.cap([x,.058,-.49],.101,.24,.036,{soft:true,nu:5,nv:6});
      f.cap([x,.339,.813],.066,.095,.019,{nu:5,nv:6});
    }
    f.cap([0,.786,-.018],.451,.055,.036,{nu:13,nv:5});
    handle.cap([0,.013,.004],.457,.049,.031,{nu:14,nv:5});
    return {detail:[f,[.212,.433,.229],54,22,.5,42],
      runner:[f,[.187,.129,.706],77,12,.5,38]};
  }
  function cask(f,q,r) {
    const staves=r.int(16,20),h=.826,rad=.343;
    const radius=t=>rad*(.922+.117*Math.sin(PI*t));
    mark(f,1);
    f.lathe('wood',[[-.098,.294],[-.062,.307]],A.tar,staves);
    for(let n=-3;n<=3;n++){
      const x=n*.081;
      const span=Math.sqrt(.305**2-(abs(x)+.035)**2);
      f.box('wood',[x,h-.037,0],[.079,.041,span*2],A.wood,.003);
    }
    mark(f,2);
    for(let i=0;i<staves;i++) {
      const g=f.yaw(turn*i/staves),height=h+r(-.008,.008);
      const a=PI/staves-.003;
      const coat=finish(r.one([0xa48563,0x986c40,0x816044,0x896848]),9,r(.51,.817),f.o[1]);
      const edge=(u,t,inset=0)=>{
        const R=radius(t)-inset;
        return [R*sin((2*u-1)*a),t*(height+.127)-.127,R*cos((2*u-1)*a)];
      };
      g.grid('wood',3,18,(u,t)=>edge(u,t),coat,
        {size:[rad*2*a,h,.029],cut:(u,t)=>[2*u-1,2*t-1,1]});
      for(const side of [0,1])g.grid('wood',1,18,(u,t)=>edge(side,t,.029*u),coat,
        {size:[rad*2*a,h,.029],flip:side===0});
      g.plate('wood',[edge(0,1),edge(1,1),edge(1,1,.029),edge(0,1,.029)],coat);
      g.grid('wood',3,2,(u,t)=>edge(u,.873+.127*t,.029),coat,{flip:true});
    }
    const hoops=[.156,.322,.722,.938];
    mark(f,3);
    for(const t of hoops){
      const tt=[t-.019,t-.018,t+.018,t+.019];
      f.lathe('iron',tt.map((v,i)=>[v*(h+.127)-.127,radius(v)+((i===0||i===3)?.002:.008)]),
        t>.88?A.cold:A.iron,54,false);
    }
    mark(f,4);
    const b=f.yaw(.64);
    b.pin('iron',[0,.517,.312],[0,.517,.373],.047,A.brass,19);
    b.pin('wood',[0,.517,.373],[0,.517,.414],.027,A.pale,14,.031);
    mark(f,5);
    for(const t of hoops){
      const joint=f.yaw(r(-.529,.312));
      const y=t*(h+.127)-.127;
      joint.box('iron',[0,y,radius(t)+.009],[.079,.036,.008],A.iron,.002);
      for(const x of [-.021,.021])
        pin(joint,[x,y,radius(t)+.012],[0,0,1],.008,A.cold);
    }
    mark(f,6);
    ringCap(f,0,h-.019,0,.361,.354,.133,q.seed);
    foot(f,0,0,.497,.503,.143,q.seed);
    return {detail:[b,[0,.502,.357],11,17,.5,42]};
  }
  function crate(f,q,r) {
    const levels=[];
    for(let i=0;i<3;i++) {
      const w=1.02-i*.066,d=.624-i*.04,H=.301;
      const g=f.shift(r(-.042,.04),-.031+H*i,r(-.029,.027)).yaw(r(-.101,.096));
      const color=finish(r.one([0xa28263,0x8d6d51,0x95734f,0x8d8167]),9,r(.51,.854));
      levels.push({w,d,H,g,color});
    }
    for(const {w,d,H,g,color} of levels) {
      mark(f,1);
      for(let i=0;i<6;i++)
        g.box('wood',[0,.014,d*((i+.5)/6-.5)],[w,.028,d/6-.007],color,.003);
      mark(f,2);
      for(const k of [-1,1])for(const s of [-1,1])
        g.box('wood',[k*(w*.5-.049),.158,s*(d*.5-.052)],[.051,.284,.058],A.aged,.005);
      mark(f,3);
      for(let i=0;i<3;i++)for(const k of [-1,1]){
        const y=.073+i*.092;
        g.box('wood',[0,y,k*(d*.5-.014)],[w-.052,.083,.027],color,.003);
        const end=g.shift(k*(w*.5-.012),y,0);
        if(i===2){
          end.box('wood',[0,.029,0],[.023,.026,d],color,.004);
          for(const s of [-1,1])
            end.box('wood',[0,-.012,s*(d*.25+.047)],[.023,.057,d*.5-.094],color,.004);
        }else end.box('wood',[0,0,0],[.023,.083,d],color,.003);
      }
      mark(f,4);
      for(const k of [-1,1]) {
        const g0=g.shift(k*w*.5,H-.071,0).yaw(k*PI*.5);
        g0.catenary('tow',[-.129,.004,-.012],[.129,.004,-.012],.075,.009,A.hemp,8,14,.061);
        for(const x of [-.129,.129])
          g0.pin('iron',[x,.004,0],[x,.004,.012],.019,A.cold,12);
      }
      mark(f,5);
      for(const k of [-1,1])for(const s of [-1,1])for(let i=0;i<3;i++){
        pin(g,[k*(w*.5-.047),.072+i*.092,s*d*.5],[0,0,s],.0058);
        pin(g,[k*w*.5,.083+i*.092,s*(d*.5-.047)],[k,0,0],.0067);
      }
    }
    mark(f,6);
    const {g,w,d,H}=levels.at(-1);
    g.cap([0,H-.041,0],w+.044,d+.072,.192,{nu:22,nv:13,soft:true,slump:.167});
    for(const x of [-.423,.423])for(const z of [-.237,.237])foot(f,x,z,.267,.211,.092,x+z);
    return {detail:[g,[w*.5,.185,0],66,8,.5,43]};
  }
  function seat(f,q,r) {
    const rails=[-.851,.851],w=2.32;
    mark(f,1);
    for(const x of rails){
      for(const s of [-1,1]) {
        const z=s*.235;
        f.bar('wood',[x,at(f,x,z)-.112,z],[x,.383,s*.164],.089,.083,A.aged,.008);
      }
      f.box('wood',[x,.361,0],[.101,.064,.532],A.wood,.007);
    }
    mark(f,2);
    f.box('wood',[0,.208,0],[1.934,.112,.059],A.tar,.007);
    for(const x of rails){
      f.box('wood',[x,.213,0],[.089,.088,.438],A.tar,.008);
      f.box('wood',[x*1.08,.211,0],[.028,.136,.027],A.birch,.006);
      f.bar('wood',[x,.17,-.194],[x,.78,-.333],.079,.058,A.wood,.006);
    }
    mark(f,3);
    for(let i=0;i<4;i++)
      f.box('wood',[r(-.009,.009),.419,.121*(i-1.5)],[w-r(.0,.036),.057,.117],A.aged,.007);
    mark(f,4);
    for(let i=0;i<2;i++) {
      const b=f.shift(0,.592+i*.132,-.25-i*.031).pitch(-.214);
      b.box('wood',[0,0,0],[w-r(.044,.107),.126,.041],A.blue,.007);
    }
    mark(f,5);
    for(const x of rails){
      for(let i=0;i<4;i++)pin(f,[x,.446,(i-1.5)*.121],[0,1,0],.008);
      for(let i=0;i<2;i++)pin(f,[x,.595+i*.132,-.232-i*.031],[0,0,1],.011);
      pin(f,[x,.199,.231],[0,0,1],.014);
    }
    mark(f,6);
    for(const x of rails)for(const z of [-.243,.243])foot(f,x,z,.217,.142,.111,x+z);
    f.cap([0,.441,.009],w+.054,.532,.128,{soft:true,slump:.147,nu:32,nv:12});
    f.cap([0,.772,-.293],w-.011,.099,.061,{soft:true,nu:29,nv:4});
    return {detail:[f,[.865,.62,-.238],-14,17,.5,43]};
  }
  Object.assign(makers,{crib,buck,kick,cask,crate,seat});
  function make(scene) {
    const reg=new Map();
    for(const q of sites) {
      const shop=new Built.Workshop('Yard '+q.name,q.seed,0);
      const f=levelFrame(shop,q),r=stream(q.seed);
      const details=makers[q.type](f,q,r);
      const group=shop.join(scene);
      if(__STAGE__){
        const span=hypot(q.w,q.d,q.h);
        const range=Math.max(q.h*1.85,span*1.051);
        group.userData.built=true;
        group.userData.fixture={
          frame:[f,[0,q.h*.45,0],27,16,range,44],
          ...details
        };
        reg.set(q.name,{group,f,q,range});
      }
    }
    if(__STAGE__) Built.quay.study=reg;
  }
  return {make,makers,sites,A,at,foot,mark,ringCap,pin,tie};
})();
