// At the landing. Six separate assemblies per object:
// Faering: 1 keel and stems, 2 clinker shell with turned laps, 3 ribs and rails,
//          4 thwarts, rowlocks and oars, 5 rivets, painter and thole pins,
//          6 snow load, scantlings under the bilge, raised drift at the stems.
// Hjell:   1 splayed feet, 2 tension and diagonal braces, 3 hung drying poles,
//          4 split cod bound tail to tail, 5 through bolts and cordage,
//          6 snow to lee of the ridge and along the footings.
// Creel:   1 weighted sole, 2 bent willow hoops, 3 woven ribs, 4 net funnel,
//          5 locking gate, staple, float line and leader, 6 settled powder.
((Q)=>{
  const {A,mark,at,foot,pin,tie,ringCap}=Q;
  const {turn,clamp,lerp,stream,finish,vec:{add,mad,sub,unit,interp}}=Built;
  const {sin,cos,pow,sqrt,abs,PI,hypot}=Math;
  const sides=[-1,1];
  const steps=(n,fun)=>Array.from({length:n+1},(_,j)=>fun(j/n,j));
  function dinghy(f,q,r) {
    const span=4.128,beam=.696;
    const middleZ=t=>span*(t-.5);
    const breadth=t=>.023+beam*pow(Math.max(0,4*t*(1.-t)),.797)*(.96+.074*cos(PI*t));
    const lift=t=>.013+.104*pow(2*t-1,2);
    const shear=t=>.608+.191*pow(2*t-1,2)+.105*pow(t,6);
    // Keel to sheer. The lands of two adjoining streaks overlap, so the
    // distinct planks throw a thin, straight shadow even close to the stems.
    const shell=(t,v,s=1,offset=0)=>{
      const phi=1.397*v;
      const x=breadth(t)*sin(phi)+offset;
      const y=lift(t)+(shear(t)-lift(t))*(1.-cos(phi))/.827;
      const z=middleZ(t)+(.06*v-.028)*(2*t-1);
      return [s*x,y,z];
    };
    const g=f.shift(0,-.027,0);
    mark(g,1);
    const under=steps(38,t=>shell(t,0));
    for(let j=0;j<under.length-1;j++) {
      const [x,y,z]=under[j],[u,v,w]=under[j+1];
      g.bar('wood',[x,y-.009,z],[u,v-.009,w],.101,.12,A.tar,.008,[1,0,0]);
    }
    for(const sign of sides) {
      const stern=sign<0;
      const t=stern?0:1;
      const points=steps(9,v=>{
        const [x,y,z]=shell(t,v);
        return [0,y,z+sign*(.006+.015*v*v)];
      });
      const end=points.at(-1);
      points.push([0,end[1]+.113,end[2]+sign*.017]);
      for(let j=0;j<points.length-1;j++)
        g.bar('wood',points[j],points[j+1],.067,.056,A.aged,.006);
      g.pin('iron',end,add(end,[0,.122,.016*sign]),.041,A.iron,12,.034);
    }
    mark(g,2);
    const strakes=7, increments=44;
    for(const s of sides)for(let i=0;i<strakes;i++){
      const base=i/strakes,top=(i+1)/strakes;
      const red=i===5;
      const ink=red?0x853b2a:i===6?0x908369:i<2?0x523728:r.one([0x774735,0x805238,0x72412d]);
      const finishCoat=finish(ink,red||i===6?1:9,r(.57,.923),f.o[1],0,r(.54,413));
      const point=(u,v,skin)=>{
        const h=lerp(base-.017,top+.004,v);
        const offset=.007+.018*(1-v)-skin*.023;
        const p=shell(u,h,s,offset);
        p[1]-=.009*(1-v);
        return p;
      };
      for(const skin of [0,1]) {
        g.grid('wood',increments,4,(u,v)=>point(u,v,skin),finishCoat,{
          size:[span,.158,.023],flip:skin?s<0:s>0,
          cut:(u,v)=>[2*u-1,2*v-1,1-2*skin]
        });
      }
      for(const edge of [0,1]) {
        g.grid('wood',increments,1,(u,v)=>point(u,edge,v),finishCoat,{
          flip:(edge===0)===(s<0),size:[span,.159,.023],
          cut:(u,v)=>[2*u-1,edge*2-1,1-2*v]
        });
      }
    }
    mark(g,3);
    for(const s of sides) {
      const rail=steps(51,t=>shell(t,1,s,.013));
      g.pipe('wood',rail,.038,A.tar,10);
      const gunwale=steps(38,t=>add(shell(t,.966,s,-.028),[0,.027,0]));
      g.pipe('wood',gunwale,.023,A.birch,10);
      for(let i=1;i<16;i++){
        const t=i/16;
        const ribs=steps(14,v=>add(shell(t,v,s,-.02),[0,.022,0]));
        g.pipe('wood',ribs,.027,A.wood,8);
      }
    }
    mark(g,4);
    const benches=[.142,.386,.663,.861];
    for(const t of benches) {
      const [x,y,z]=shell(t,.848);
      const row=g.shift(0,y,z);
      for(const end of sides){
        row.box('wood',[end*(x-.046),-.056,0],[.073,.067,.324],A.tar,.007);
        row.box('wood',[0,.002,end*.077],[2*x-.029,.057,.149],A.wood,.005);
      }
    }
    const rowlocks=[];
    for(const t of [.447,.724])for(const s of sides){
      const p=shell(t,1,s);
      const axle=g.shift(...p);
      rowlocks.push({s,t,p,axle});
      axle.box('wood',[0,.03,0],[.134,.073,.211],A.birch,.008);
      axle.pin('iron',[0,0,0],[0,.105,0],.017,A.iron,10);
      const fork=steps(15,v=>[0,.151-.059*cos((v-.5)*3.87),.056*sin((v-.5)*3.87)]);
      axle.pipe('iron',fork,.011,A.cold,9);
    }
    for(const s of sides){
      const oar=g.shift(s*.173,.493+(s+1)*.032,.021).pitch(.011).yaw(s*.027);
      oar.pin('wood',[0,0,-1.382],[0,0,.821],.033,A.birch,13,.026);
      oar.pin('wood',[0,0,-1.543],[0,0,-1.374],.021,A.pale,13,.024);
      oar.pin('iron',[0,0,-.321],[0,0,-.147],.036,A.iron,16);
      oar.pitch(PI*.5).prism('wood',[[-.025,.77],[.025,.77],[.081,1.158],
        [.073,1.471],[.045,1.515],[-.044,1.515],[-.075,1.462],[-.086,1.133]],
        0,.036,A.aged);
    }
    mark(g,5);
    for(const s of sides) {
      for(let j=1;j<32;j++){
        const t=j/32;
        for(let i=1;i<strakes;i++) {
          const v=(i+.048)/strakes;
          const p=shell(t,v,s,.026);
          const axis=[s*sin(v*1.47),-cos(v*1.47),0];
          pin(g,p,axis,.0073,A.brass);
        }
      }
    }
    for(const {axle} of rowlocks)for(const dir of sides)
      pin(axle,[dir*.032,.068,dir*.074],[0,1,0],.009,A.cold);
    for(const t of benches)for(const s of sides) {
      const [x,y,z]=shell(t,.848,s);
      for(const k of sides)pin(g,[x-.048*s,y+.031,z+.072*k],[0,1,0],.0096,A.cold);
    }
    const bow=shell(1,1);
    const painter=[.061,bow[1]+.009,bow[2]-.013];
    g.pin('iron',[-.059,painter[1],painter[2]],painter,.013,A.cold,10);
    const painterPoints=[painter,[.086,.765,2.068],[.121,.445,2.044],[.182,.129,1.967],
      [.274,.03,1.879],[.392,.012,1.757],[.449,.044,1.588]];
    g.pipe('tow',painterPoints,.012,A.hemp,9);
    const stake=g.shift(.45,0,1.58).roll(.123);
    stake.pin('wood',[0,-.25,0],[0,.196,0],.042,A.aged,11,.057);
    tie(stake,[0,.01,0],[0,.157,0],.057,A.hemp);
    // A slipped reef knot. Follow a single length of painter under the thole.
    g.pipe('tow',steps(93,t=>{
      const a=turn*3.32*t;
      return [.108+.071*cos(a),bow[1]-.028+.117*t,1.883+.222*sin(a)];
    }),.009,A.hemp,8);
    mark(g,6);
    // Snow settles in the boat rather than stretching like a sail between
    // the gunwales. The weight presses it down over each exposed seat.
    const fill=(u,t)=>{
      const width=breadth(t),v=2*u-1;
      const x=width*v*.948;
      const recess=.063*pow(1.-v*v,2)+.038*cos(12*t+3*v);
      const dip=.147*pow(sin(PI*t),4)*pow(1.-v*v,2);
      const y=shear(t)-.012-recess-dip;
      const cut=.012*cos(33*t+1.81*v)+.021*sin(4*v+29*t);
      return [x,y+cut,middleZ(t)+.018*(2*t-1)];
    };
    g.grid('snow',24,76,fill,undefined,{flip:true});
    for(const s of sides) {
      const point=(u,t)=>{
        const p=shell(t,1,s,.006);
        p[0]+=.091*cos(PI*u)*s;
        p[1]+=.118*sin(PI*u)*(.91+.119*cos(t*22+u)+.125*cos(t*33))+ .01;
        return p;
      };
      g.grid('snow',10,68,point,undefined,{flip:s<0});
      const edge=s<0?0:1;
      g.grid('snow',3,76,(u,t)=>interp(fill(edge,t),point(1,t),u),undefined,{flip:s>0});
      for(const t of [.181,.305,.58,.727,.872]){
        const p=shell(t,.294,s,0);
        const x=p[0]*.863;
        foot(g,x,p[2],.246,.427,.127,q.seed+t*71+s);
      }
    }
    for(const t of benches) {
      const [x,y,z]=shell(t,.848);
      g.cap([0,y+.023,z],2*x-.041,.347,.117,{nu:19,nv:8,slump:.199,soft:true});
    }
    for(const {axle} of rowlocks)
      axle.cap([0,.067,0],.167,.186,.067,{nu:6,nv:8,slump:.211});
    stake.cap([0,.192,0],.126,.124,.048,{nu:6,nv:5});
    foot(g,.45,1.58,.183,.162,.068,739);
    return {detail:[g,shell(.397,.714,1,.019),77,12,.5,38],
      stem:[g,[0,.859,2.046],36,19,.5,39],
      rowlock:[rowlocks[1].axle,[0,.087,0],39,14,.5,42]};
  }
  // Desiccation draws the flanks in against the spine. A thin fork at the
  // tail remains locked above the lashing; each pair is sun-bleached unevenly.
  function stockfish(g,h,r,seed) {
    const radius=h*r(.096,.131);
    const twist=r(-.823,.774), sag=r(-.067,.067);
    const skin=finish(r.one([0xa08256,0x90714b,0x8c7053,0x997857]),1,r(.33,.84),sag,twist,seed);
    const flesh={...skin,role:2,ink:r.one([0xcfb079,0xb1905e,0xb99768])};
    const side=(u,t)=>{
      const phi=turn*u;
      const angle=twist*sin(t*PI)+.17*cos(7*t);
      const R=radius*(.31+.69*pow(1.-t,.702)+.271*sin(PI*t));
      const tail=clamp((t-.84)/.16);
      const doublet=.67*cos(phi*2)+.24*cos(phi*3);
      const wing=R*(1.+tail*2.9+.041*doublet);
      const x=wing*cos(phi);
      const bite=.49*pow(Math.max(0,sin(phi)),4)*pow(1.-t,2);
      const z=-R*sin(phi)*(.583-bite)*(1.-.719*tail);
      const height=t*h-h-.028*tail**3*(1.-abs(cos(phi)));
      return [x*cos(angle)-z*sin(angle)+sag*(1.-t),height,
        x*sin(angle)+z*cos(angle)+.023*sin(6.8*t)];
    };
    g.grid('fish',14,23,side,skin,{wrapU:true,size:[radius*2,h,radius*1.3],
      cut:(u,v)=>[cos(u*turn),v*2-1,-sin(u*turn)]});
    for(const end of [0,1]){
      const c=side(0,end);
      const spine=[sag*(1.-end),c[1],.021*sin(6.8*end)];
      g.grid('fish',14,2,(u,v)=>interp(spine,side(u,end),v),flesh,
        {wrapU:true,flip:!!end,size:[radius*2,h,radius*1.3]});
    }
    const fin=g.shift(sag*.54,-h*.507,.018).roll(.127);
    fin.prism('fish',[[radius*.43,-.073],[radius*1.39,-.058],
      [radius*1.29,.051],[radius*.51,.081]],0,.011,flesh);
  }
  function flake(f,q,r) {
    const a=q.w*.423,b=q.d*.389,H=q.h-.19;
    const trusses=[-a,.0,a];
    const lean=y=>b-(b+.043)*y/H;
    mark(f,1);
    for(const x of trusses) for(const sign of sides){
      const g=f.shift(x+.038*sign,0,0);
      const low=at(g,0,sign*b)-.217;
      g.pin('wood',[0,low,sign*lean(low)],[0,H,-sign*.043],.059,A.aged,12,.045);
      g.box('iron',[0,low+.182,sign*lean(low+.182)],[.104,.117,.116],A.iron,.007);
    }
    mark(f,2);
    for(const sign of sides) {
      for(let i=0;i<2;i++){
        const x=trusses[i],other=trusses[i+1];
        const low=[x,.27,sign*(lean(.27)-.037)];
        const high=[other,H-.137,sign*(lean(H-.137)-.037)];
        f.bar('wood',low,high,.054,.047,A.tar,.005);
        f.bar('wood',[other,.131,sign*lean(.131)],[x,.135,sign*lean(.135)],.082,.071,A.aged,.006);
      }
    }
    for(const x of trusses) {
      f.bar('wood',[x,.37,b*.87],[x,.37,-b*.87],.102,.057,A.wood,.005);
      f.bar('wood',[x,1.19,lean(1.19)],[x,1.19,-lean(1.19)],.083,.093,A.wood,.005);
    }
    mark(f,3);
    const rail=q.w*.468;
    f.pin('wood',[-rail,H-.103,0],[rail,H-.111,0],.052,A.wood,12,.046);
    const bars=[];
    for(const sign of sides)for(const factor of [.474,.812]){
      const y=H*factor,z=sign*(lean(y)+.042);
      const wood=r()>.5?A.wood:A.aged;
      f.pin('wood',[-rail,y,z],[rail,y,z],.041,wood,11,.046);
      bars.push({y,z,sign});
    }
    const pairs=[];
    mark(f,4);
    for(const {y,z,sign} of bars){
      const pitch=r(.261,.34);
      for(let i=-6;i<=6;i++){
        const x=(i+r(-.17,.17))*pitch;
        if(abs(x)>rail-.105||trusses.some(a=>abs(a-x)<.151)||r()<.144)continue;
        const length=r(.37,.554);
        const p=f.shift(x,y+.012,z);
        for(const s of sides) {
          const g=p.shift(.029*s,-.019,s*.063).roll(r(-.077,.076)).yaw(r(-.45,.447));
          stockfish(g,length*r(.87,1.014),r,r(.13,441));
        }
        pairs.push({x,y,z,sign});
      }
    }
    mark(f,5);
    for(const x of trusses) {
      f.pin('iron',[x-.14,H-.122,0],[x+.139,H-.122,0],.016,A.iron,9);
      for(const s of sides) {
        pin(f,[x+.132*s,H-.122,0],[s,0,0],.023);
        for(const y of [.131,.369,1.189])
          pin(f,[x+s*.041,y,s*(lean(y)+.041)],[0,0,s],.016);
      }
      for(const bar of bars) {
        const g=f.shift(x,bar.y,bar.z);
        tie(g,[-.071,0,0],[.073,0,0],.052,A.cord);
      }
    }
    for(const {x,y,z} of pairs){
      const g=f.shift(x,y,z);
      g.pipe('tow',[[-.04,-.083,-.064],[-.024,.007,-.071],[-.017,.049,-.037],
        [.006,.056,.005],[.026,.039,.043],[.03,.01,.064],[.027,-.081,.064]],
        .006,A.hemp,6);
      for(const s of sides){
        const p=g.shift(.031*s,-.078,s*.061);
        p.pipe('tow',steps(13,t=>[.027*cos(turn*t),.003*sin(3*turn*t),-.026*sin(turn*t)]),
          .007,A.cord,6,{caps:false});
      }
    }
    mark(f,6);
    for(const x of trusses){
      f.cap([x,H-.016,0],.189,.186,.106,{nu:6,nv:6,slump:.161});
      for(const s of sides)foot(f,x+.034*s,s*b,.243,.264,.147,q.seed+x+s);
    }
    for(const {y,z} of bars){
      f.cap([0,y+.031,z],2*rail+.042,.123,r(.036,.091),{
        nu:34,nv:5,slump:.268,height:(sx,sz,x)=>.56+.34*cos(.68*x+1.6*z)+.13*cos(5*x+17*z)
      });
    }
    f.cap([0,H-.068,0],2*rail+.076,.161,r(.113,.162),{nu:38,nv:6,slump:.184});
    if(q.name==='Cove') {
      // Here, in the wind shadow of the first boatshed, the last thaw
      // refroze wet snow across one or two pairs of tails. Each such
      // shelf catches dry powder but breaks off asymmetrically where the
      // next tie is missing. Use the actual tying points as supports.
      for(const {y,z,sign} of bars) {
        const lower=y<.6*H,exposed=sign<0;
        const load=lower?.165:.104;
        const ties=pairs.filter(p=>p.y===y&&p.sign===sign);
        for(const [i,p] of ties.entries()) {
          if(exposed&&r()>.39||!lower&&r()>.63)continue;
          const before=ties[i-1],after=ties[i+1];
          const left=before?Math.min(.32,(p.x-before.x)*.67):.11;
          const right=after?Math.min(.32,(after.x-p.x)*.77):.103;
          const over=exposed?.143:r(.213,.417);
          const phase=r(0,turn);
          const trough=f.shift(p.x+.5*(right-left),y+.021,z+.037*sign)
            .yaw(r(-.19,.186)).roll(r(-.154,.151));
          trough.cap([0,0,0],left+right+.066,over,load*r(.817,1.37),{
            nu:11,nv:8,soft:true,slump:.185,height:(sx,sz,x)=>{
              const roll=.937+.189*sign*sz+.111*sin(11.6*x+phase);
              const loaded=.833+.24*cos(1.55*sz+1.71*sx);
              return roll*loaded;
            }
          });
          if(!exposed&&r()>.53) {
            const hang=r(.038,.101);
            trough.ellipsoid('snow',[.012,.024-hang*.43,.361*over],
              [r(.057,.139),hang,r(.042,.071)],undefined,13,9);
          }
        }
      }
      for(const side of sides){
        const root=f.shift(side*.511*a,.153,.604);
        root.cap([0,0,0],1.086*a,.397,r(.119,.199),{
          nu:32,nv:9,slump:.211,soft:true,
          height:(sx,sz,x)=>.681+.237*cos(3.62*x+side)+.15*sin(13.16*x-.59*sz)
        });
      }
    }
    const study=pairs.find(p=>p.sign===1&&p.y>H*.6&&abs(p.x)<a*.81)||pairs[0];
    return {detail:[f,[study.x+.019,study.y-.21,study.z+.062],23,4,.5,51],
      knot:[f,[a,H-.101,0],26,12,.5,41]};
  }
  function creel(f,q,r) {
    const W=.422,D=.299,H=.548;
    const hoops=[-W,-W*.5,0,W*.5,W];
    // The willow hoops are steamed and bent into a high elliptical crown.
    const curve=(t,x,R=0)=>{
      const a=PI*t;
      return [x,.037+(H+R)*sin(a),(D+R)*cos(a)];
    };
    mark(f,1);
    for(let i=0;i<6;i++) {
      const z=(i-2.5)*.101;
      f.box('wood',[0,.014,z],[.904,.061,.091],A.tar,.005);
    }
    for(const s of sides)
      f.box('iron',[0,.059,s*D],[.91,.061,.047],A.iron,.004);
    mark(f,2);
    for(const x of hoops) {
      f.pipe('wood',steps(28,t=>curve(t,x)),.016,A.birch,9);
      for(const s of sides) {
        const pad=f.shift(x,.087,s*D);
        pad.box('iron',[0,0,.014*s],[.051,.087,.014],A.cold,.004);
        pin(pad,[0,0,.019*s],[0,0,s],.011);
      }
    }
    mark(f,3);
    for(let j=1;j<24;j++){
      const t=(j+.14*sin(j*3.22))/24;
      const x0=(j%2?W:-W);
      f.pipe('wood',steps(24,v=>curve(t,(2*v-1)*x0,.017*cos(4*PI*v+PI*j))),
        .011,r()>.45?A.wood:A.aged,7);
    }
    for(let j=1;j<12;j+=2) {
      const x=-W+W*j/6;
      f.pipe('tow',steps(30,t=>curve(t,x,.016)),.008,A.hemp,7);
    }
    mark(f,4);
    for(const s of sides) {
      const hoop=(t,v)=>{
        const rim=curve(t,s*W);
        const neck=[.162*s,.268+.095*sin(turn*t),.118*cos(turn*t)];
        return interp(rim,neck,v);
      };
      for(let j=0;j<=18;j++)
        f.pipe('tow',steps(9,v=>hoop(j/18,v)),.0048,A.cord,6);
      for(let j=1;j<=6;j++)
        f.pipe('tow',steps(28,t=>hoop(t,j/6)),j===6?.009:.004,A.hemp,6);
      for(let j=0;j<5;j++)
        f.catenary('tow',[s*W,.039,(j-2)*.125],[s*.172,.236,(j-2)*.048],
          .045,.006,A.cord,6,10,.016);
    }
    mark(f,5);
    const hasp=f.shift(.019,.417,.23).pitch(-.679);
    hasp.box('iron',[0,0,0],[.163,.041,.016],A.cold,.004);
    hasp.box('iron',[0,0,.017],[.038,.092,.019],A.iron,.005);
    pin(hasp,[-.053,0,.008],[0,0,1],.009);
    pin(hasp,[.053,0,.008],[0,0,1],.009);
    hasp.pipe('iron',[[-.011,-.033,.014],[-.009,-.03,.053],[.011,-.021,.061],
      [.016,-.008,.057],[.016,-.005,.019]],.006,A.brass,8);
    const lead=steps(108,t=>{
      const a=turn*3.87*t;
      return [.153+.177*cos(a),.567+.046*t,.128*sin(a)];
    });
    f.pipe('tow',lead,.008,A.lashing,8);
    f.catenary('tow',lead[0],[-.282,.358,.237],.077,.009,A.lashing,7,16,.064);
    mark(f,6);
    for(const x of [-.29,.32])foot(f,x,0,.343,.453,.092,q.seed+x);
    f.cap([-.051,.527,.005],.837,.32,.137,{nu:19,nv:9,slump:.186,soft:true});
    for(const s of sides)ringCap(f,s*.41,.546,.0,.049,.119,.059,q.seed+s);
    return {detail:[f,[.013,.369,.223],16,17,.5,37]};
  }
  Object.assign(Q.makers,{dinghy,flake,creel});
})(Built.quay);
