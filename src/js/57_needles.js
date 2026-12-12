// A knitted tube is grown in courses from wrist to fingertip. Chart units
// are stitches, never pixels. The same garment can be seen from either side.
// 1 mitten and shaped thumb; 2 narrow knitted wrist; 3 heavy sleeve and turn;
// 4 carried black yarn; 5 ecru star and palm floats; 6 raised nap; 7 pills;
// 8 caught crystals. 56_wool supplies the optical response of those fibres.
Object.assign(Built, (() => {
  const {turn,stream,clamp,lerp,ease,keyToSeed,finish,Workshop}=Built;
  const {add,mad,mul,sub,len,dot,unit,cross,interp,X,Y,Z}=Built.vec;
  const tau=turn;
  const mm=.001;
  const wrap=(x,period)=>x-Math.floor(x/period+.5)*period;
  const bell=x=>Math.exp(-x*x);
  const range=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
  const section=(g,index)=>{if(__STAGE__) g.shop.section='knit:'+index;};

  // Standing stitches on the two leaves of an eight-spoked rosette. Each
  // petal is a stepped lozenge with a narrow neck at the shared centre.
  function selbu(x,y) {
    // Offset the radial needles by half a sector. This preserves a black
    // channel along the two axes instead of making four touching diamonds.
    const a=Math.abs(x),b=Math.abs(y)*1.221;
    if(a<.7&&b<.7) return true;
    const step=Math.PI/4;
    const ray=(Math.floor(Math.atan2(b,a)/step)+.5)*step;
    const u=a*Math.cos(ray)+b*Math.sin(ray);
    const v=Math.abs(b*Math.cos(ray)-a*Math.sin(ray));
    if(a<.5||b<.5||u<1.14||u>10.27) return false;
    const root=u<3.75?.633:1.448;
    const width=Math.min(root,.358*(u-.41),.393*(10.58-u));
    return v<=width&&!(u>5.543&&u<6.791&&v<.349);
  }
  function backPanel(x,y) {
    const dx=Math.abs(x),dy=Math.abs(y);
    if(selbu(x,y)) return true;
    if(dx>12.6) {
      const band=Math.abs(wrap(y,6));
      return Math.abs(band-1.73)<.43&&dx<14.47;
    }
    if(Math.abs(dy-9.7)<2.43) {
      const border=8.42+Math.abs(wrap(x,5));
      return Math.abs(border-dy)<.454&&(x%5!==0||y>0);
    }
    if(dy<9&&dx>9.52) {
      const lozenge=Math.abs(wrap(y-2.,6));
      return Math.abs(dx-11.3)+lozenge<1.13;
    }
    // Four little geometric florets fill the space between the stars.
    if(Math.abs(dx-8.)+Math.abs(dy-6.)<.72) return true;
    if(dy>13&&y>0) {
      const a=Math.abs(wrap(x,8));
      return Math.abs(a+Math.abs(y-15.6)-2.1)<.55;
    }
    return false;
  }
  function palmPanel(x,y) {
    const a=Math.abs(wrap(x+y,7)),b=Math.abs(wrap(x-y,7));
    const core=Math.abs(wrap(x,7))+Math.abs(wrap(y-.2,7));
    if(Math.abs(y)>13) return Math.abs(y)<14.4&&Math.abs(wrap(x,4))<1.1;
    if(a<.62||b<.62) return true;
    return Math.abs(core-3.3)<.39&&Math.abs(wrap(x,7))>1.05;
  }
  function chart(role,col,row,cols,inner) {
    const x=col-cols/2;
    if(role===0) {
      if(row<7||row>38) return false;
      const y=row-19;
      if(Math.abs(x)<=cols*.25) return backPanel(x*inner,y);
      return palmPanel(wrap(col,cols),y);
    }
    if(role===1) {
      const a=Math.abs(x),funnel=2+row*.48;
      return row<10&&Math.abs(a-funnel)<.55||row>9&&row<14&&
        Math.abs(wrap(x+row*inner,6))<.51&&Math.abs(x)>3;
    }
    return false;
  }

  // Each row is [axial distance, two radii, bias across, bias front] in mm.
  // Knot spacing is the distance over the cloth, not axial distance: courses
  // continue around the fingertip, the thumb crown and the turned-back welt.
  function profile(points) {
    const axis=[0];
    for(let i=1;i<points.length;i++) {
      const p=points[i],q=points[i-1];
      const rise=p[0]-q[0],bore=.48*(p[1]-q[1])+.52*(p[2]-q[2]);
      axis.push(axis[i-1]+Math.hypot(rise,bore,p[3]-q[3],p[4]-q[4]));
    }
    const end=axis.at(-1);
    const tangent=points.map((row,i)=>{
      const left=Math.max(0,i-1),right=Math.min(points.length-1,i+1);
      return row.map((x,j)=>(points[right][j]-points[left][j])/(axis[right]-axis[left]));
    });
    function shape(v) {
      const d=clamp(v)*end;
      let i=1;
      while(i<axis.length-1&&d>axis[i]) i++;
      const span=axis[i]-axis[i-1];
      const u=(d-axis[i-1])/span;
      const s=1-u;
      const a=s*s*(1+2*u),b=u*u*(1+2*s);
      const e=u*s*s*span,f=-s*u*u*span;
      const left=points[i-1],right=points[i];
      return left.map((x,j)=>mm*(a*x+b*right[j]+e*tangent[i-1][j]+f*tangent[i][j]));
    }
    return {shape,arc:end*mm};
  }
  function cuts(inner) {
    const glove=[
      [-29,37,28,1,0],[-7,39.6,30,1,0],[9,42.8,31,1,0],
      [27,48.1,31.3,2,1],[43,50.8,30.2,1,1],[62,50.2,29.4,.1,1.4],
      [84,50.4,29.8,-.5,1.9],[105,50.1,28.8,-1,1.8],
      [132,48.7,26.3,-1.7,.3],[148,46.2,25.,-1.4,-1.6],
      [162,41.2,23.7,-.9,-4.2],[172,33.4,20.9,.2,-6.4],
      [179,23.1,15.2,1.1,-8.6],[183.2,11.5,8.4,1.5,-9.8],
      [184.3,3.1,2.7,1.3,-10.2],[184.5,.08,.08,1.3,-10.25]
    ];
    const thumb=[
      [-18,11,13,-.3,-1],[-8,20.4,21.4,-1.,0],[9,22.4,22.1,1.1,.3],
      [27,20.1,19.7,3.1,-.3],[39,17.33,18.4,3.87,-.87],
      [48,15.93,16.81,3.63,-1.51],[57,16.17,16.91,2.71,-2.22],
      [68,15.93,16.39,1.79,-2.47],[79,14.38,14.84,.41,-2.7],
      [88,10.3,11.8,-1.3,-3.6],[93.1,5.9,6.6,-2.6,-4.6],
      [94.6,.08,.08,-2.9,-5.2]
    ];
    const wrist=[
      [-89,41,31,0,0],[-74,43,32,0,.5],[-59,41,33,.2,1.1],
      [-40,43.1,32.5,.1,.9],[-27,42.8,31.4,0,1.2],[-16,41.5,32.1,0,.6],
      [-3,41.9,31.2,0,.45],[2.7,42.1,31.1,.5,.5],[6.7,41.2,30.9,.5,.2]
    ];
    const turnBack=[
      [-118,56,51,-2.,1.7],[-116,68.8,64.4,-1.,.5],
      [-111,75.4,70.5,-.8,.21],[-103,78.4,72.3,-.5,.21],
      [-87,79.1,73.8,-.73,.5],[-68,79.7,74.1,-.21,.31],
      [-51,78.8,72.7,-.6,-.31],[-39,77.3,70.7,-1,-.39],
      [-31.4,74.3,67.1,-1.5,-.47],[-23.9,66.7,59.3,-1.18,-.47],
      [-18.3,53.4,46,-.71,-.47],[-16.6,44.1,36,-.31,-.47],
      [-18.3,40.,30.,0,-.45]
    ];
    const sleeve=[
      [-325,78,75,-27,6],[-288,79,75,-23,5],[-251,77.5,72.5,-19,.5],
      [-211,76.6,72.3,-13,-1],[-191,75.1,71.3,-8,-1.1],
      [-166,75.7,70.,-5,-1.6],[-141,72.8,69,-3.5,0],
      [-118,69.2,65,-2,1.2],[-103,63,58,0,1],[-78,60,55,.3,-1]
    ];
    const table=[
      {name:'hand',points:glove,cols:58,rows:44,diameter:.0021,origin:[0,0,0],turn:0},
      {name:'thumb',points:thumb,cols:24,rows:22,diameter:.00197,
        origin:[.028*inner,.034,-.0083],turn:-inner*(inner===1?.612:.553)},
      {name:'wrist',points:wrist,cols:50,rows:19,diameter:.00221,origin:[0,0,0],turn:0},
      {name:'turnback',points:turnBack,cols:88,rows:26,diameter:.0024,origin:[0,-.004,0],turn:0},
      {name:'arm',points:sleeve,cols:78,rows:44,diameter:.00263,origin:[0,0,0],turn:0}
    ];
    return table.map((spec,role)=>({...spec,role,inner,...profile(spec.points)}));
  }

  function mould(spec,phase) {
    const {role,cols,shape,inner,origin}=spec;
    const cosine=Math.cos(spec.turn),sine=Math.sin(spec.turn);
    const transpose=(x,y,z)=>[origin[0]+cosine*x-sine*y,origin[1]+sine*x+cosine*y,origin[2]+z];
    function sample(u,v) {
      const form=shape(v);
      const [y,w,d,bx,bz]=form;
      const a=(u-.5)*tau;
      const asymmetry=(w-d)/Math.max(w+d,.001);
      const angle=a-.492*asymmetry*Math.sin(2*a)+.013*Math.sin(a*2.+v*5.44+phase);
      let sx=Math.sin(angle),sz=Math.cos(angle);
      // A broad flat back, rounder palm and softer gusset than a cylinder.
      if(role===0) {
        const plateau=ease(.12,.28,v)*(1.-ease(.69,.94,v));
        sx*=(1+.091*sz*sz*plateau)*(.954-.062*ease(.04,.394,v));
        sz*=1+.229*sx*sx*plateau;
      }
      let x=sx*w+inner*bx,z=sz*d+bz;
      let Y=y;
      const local=tau*u*cols;
      const alongY=y*(role>=3?68:99);
      const waviness=.54*Math.sin(a*5+alongY*.38+phase)+
        .34*Math.sin(a*7.0-alongY*.681-phase*.5)+.12*Math.sin(a*12+alongY*1.28);
      let relief=.00076*waviness;
      let fold=.14+.08*waviness;
      if(role===0) {
        const bend=bell((y-.047-.007*Math.cos(2*a))/.009);
        const tuck=bell((y-.006-.002*Math.sin(4*a+phase))/.0085);
        const valley=bell((y-.104-.008*sx)/.008)*Math.max(0,-sz);
        relief-=.00123*bend+.0014*tuck+.0019*valley;
        fold+=.261*bend+.35*tuck+.46*valley;
        // A continuous round on circular needles has a whole number of
        // waves. Change the local pitch with strain instead of a fractional
        // last wave that would leave the two edges of the web apart.
        const heave=2*a-.04*Math.sin(a);
        Y+=.00247*Math.sin(heave+phase)*ease(.06,.29,v)*(1-ease(.71,.98,v));
        // At the decreases every angular draw must collapse with the bore.
        // Keep only the centre-line translation at the binding stitch. In
        // particular the side dart must not fold one side across the pole.
        const taper=ease(.00008,.021,Math.min(w,d));
        const distal=ease(.47,.88,v);
        x+=distal*(.0023*inner+.00156*sx*taper+.00234*Math.sin(phase));
        Y+=distal*(.00245*inner+.00389*sx*Math.sin(phase)*taper);
        z+=distal*.0017*Math.sin(a*2+phase)*taper;
        const dart=bell((Math.abs(sx)-.87)/.075)*ease(.57,.912,v)*taper;
        x-=Math.sign(sx)*.0022*dart;
        z*=1.-.127*dart;
        fold+=.378*dart;
        // A slight diagonal pull in the row at the palm heel. The broad
        // crease tapers into two small gusset gathers. This changes the
        // pitch of the actual strands, not just their darkening.
        const outside=inner*sx;
        const palm=clamp(.33-sz);
        const arc=y-.064-.017*outside+.0062*Math.cos(a*2+phase*.5);
        const joint=bell(arc/.0059)*palm*ease(-.881,.573,outside);
        const ridge=bell((arc+.009)/.0061)*palm*ease(-.882,.539,outside);
        const corner=bell((outside-.68)/.292)*ease(.002,.023,y)*(1.-ease(.057,.09,y));
        const hollow=corner*bell((y-.024-.027*(outside-.48))/.0047);
        relief+=.00163*ridge-.0024*joint-.0021*hollow;
        fold+=.371*joint+.531*hollow;
        Y+=.00219*ridge-.00274*joint-.00151*hollow;
        x*=1.-.064*palm*bell((y-.027)/.031);
      } else if(role===1) {
        const saddle=bell((y-.015+.007*inner*sx)/.013);
        relief-=.0014*bell((y-.041)/.008)+.00156*saddle;
        fold+=.47*bell((y-.041)/.009)+.43*bell(y/.033)+.24*saddle;
        const cleft=bell((y-.033+.0061*sz-.004*inner*sx)/.0043);
        const pleated=bell((y-.026+.008*sz)/.0059);
        const ridge=bell((y-.053+.0024*sx)/.0117);
        const loaded=.69+.31*clamp(-sz+.31);
        relief+=loaded*(.00113*pleated-.00168*cleft+.00079*ridge);
        fold+=.39*cleft+loaded*.14;
        // The pale float on the underside of the thumb passes *over* the
        // knuckle. Its soft, oblique tuck shortens a few rows on the palm
        // and fans them on the outside instead of a hinge all the way round.
        const hook=y-.051-.0031*inner*sx-.0027*Math.cos(2.*a+phase);
        const pocket=ease(-.471,.79,-sz)*(.68+.32*inner*sx);
        const hollow=bell(hook/.0052)*pocket;
        const rise=bell((hook-.0082)/.008)*pocket;
        relief+=.00128*rise-.00144*hollow;
        Y+=.00114*rise-.00093*hollow;
        fold+=.249*hollow;
        x*=inner<0?.936:1.0;
        Y*=inner<0?1.025:1.064;
      } else if(role===2) {
        const rib=Math.cos(local*.5)-.21*Math.cos(local);
        relief+=.00173*rib+.0003*Math.sin(y*201+phase);
        fold+=.21-.175*rib;
        const pull=y+.012+.0047*inner*sx-.0041*Math.sin(3.*a+phase);
        const seam=bell(pull/.0047);
        const roll=bell((pull-.006)/.0057);
        relief+=.00131*roll-.00212*seam;
        Y+=.0019*(roll-.763*seam)+.00121*Math.cos(4*a+.1*Math.sin(a)+phase);
        fold+=.34*seam;
      } else if(role===3) {
        const lip=bell((y+.099+.004*Math.sin(a*3))/ .013);
        const hollow=bell((y+.037+.006*sx)/.017);
        const rib=Math.cos(local*.25+.164*Math.sin(3*a+y*49.));
        relief+=.00129*rib-.00171*lip-.00123*hollow+.00083*waviness;
        x*=.957;
        z*=.981;
        Y+=.0041*Math.sin(2*a+phase)+.0027*Math.sin(5*a-2*phase);
        fold+=.14-.061*rib+.39*lip+.27*hollow;
        const palm=clamp(.47+.46*inner*sx+.12*sz);
        const bias=y+.058+.017*inner*sx+.012*Math.cos(2*a-phase);
        const crush=bell(bias/.0093)*palm;
        const puff=bell((bias-.014)/.0137)*palm;
        relief+=.00337*puff-.00407*crush;
        Y+=.00217*crush-.0038*puff;
        fold+=.39*crush;
        // Uneven gathering of the doubled cloth under tension from the
        // wrist. Push a broad buckle off axis; local puckers are much
        // shorter than the rib and die away before reaching the arm seam.
        const buckle=bell((y+.029+.009*inner*sx)/.022);
        const rolled=.61*Math.cos(5*a+.26*phase)+.29*Math.cos(9*a-phase)+
          .16*Math.sin(12*a-111*y+phase);
        const gathered=bell((.68*inner*sx+.41*sz-.392)/.236);
        const bind=bell((y+.046-.019*sz)/.0084)*gathered;
        const turn=bell((y+.057-.019*sz)/.0097)*gathered;
        relief+=.00246*rolled*buckle-.0027*bind+.00132*turn;
        Y+=.0037*buckle*rolled+.00182*(bind-turn);
        fold+=.27*bind+.14*buckle*clamp(-rolled);
      } else {
        const trough=y+.171+.026*sx+.008*Math.cos(3*a-phase);
        const crease=bell(trough/.011);
        const raised=bell((trough+.021)/.015);
        const second=bell((trough-.048-.018*Math.cos(2*a))/.008);
        relief+=-.0063*crease+.0051*raised-.0036*second+.00281*waviness;
        fold+=.61*crease+.43*second;
        const elbow=1-ease(-.234,-.106,y);
        x+=elbow*(-.014*inner+.012*sx);
        z+=elbow*.007*sz;
      }
      const cap=clamp(Math.min(w,d)/.0077);
      x+=relief*cap*sx;
      z+=relief*cap*sz;
      const raw=transpose(x,Y,z);
      const capLine=raw[1]-.143-.0119*Math.cos(phase+71*x)-.0059*Math.sin(174*x);
      const pale=bell(capLine/.0167);
      const cold=phase*.133+raw[0]*71+raw[1]*119;
      const salt=.492+.307*Math.sin(cold)+.253*Math.sin(raw[1]*291.-raw[0]*341.+phase);
      const back=ease(.004,.019,z)*(.67+.33*clamp(sz));
      let dust=0;
      if(role===0) {
        // Individual rafts in the troughs on the back, not an unbroken
        // band. Keep the stitched dark crown above the wet patches bare.
        const track=inner*x-.0093*Math.sin(83*raw[1]+phase);
        const slope=raw[1]-.142-.009*inner*x/.041;
        const wash=bell((track+.013*inner)/.0191)*bell((slope-.004)/.0161);
        const patch=bell((track-.023*inner)/.012)*bell((slope+.007)/.0182);
        const edge=bell((track+.029*inner)/.0101)*bell((slope+.013)/.0122);
        const slip=bell((track+.005*inner)/.0137)*bell((slope+.023)/.0077);
        // The two hands brushed different limbs. The leading edge of the
        // left carries a swept raft; on the right it broke at the decrease
        // and left a narrow split with two smaller grains above it.
        const peel=bell((track+.003+.16*slope)/.0094)*bell((slope-.004)/.024);
        const ridge=bell((slope-.008+.29*track)/.0093)*bell((track+.015)/.019);
        const load=inner>0?
          .071*pale+.88*wash+.57*patch+.74*edge+.13*slip+.12*ridge:
          (.052*pale+.61*wash+.84*patch+.32*edge+.12*slip+.34*ridge)*(1.-.83*peel);
        const burst=clamp(.55+.35*Math.sin(367*x+56*raw[1]+phase)+.37*Math.cos(397*raw[1]+109*x));
        const crest=1.-ease(inner>0?.162:.165,.181,raw[1]);
        dust=back*load*(.31+.86*salt+.57*burst)*crest;
      }
      if(role===1) dust=bell((y-.073)/.011)*back*(.081+salt*.61);
      if(role===3) {
        // Deposits lie in isolated grooves on the folded welt. Follow a
        // raised ridge around to the side, and let a few crumbs lodge in
        // the lower fold. A ring of random flecks belies the fall direction.
        const wind=inner*sx;
        const slope=y+(inner<0?.033:.044)+.016*wind+.004*Math.cos(5*a+phase);
        const pocket=bell((wind-(inner<0?.39:.536))/.16)*bell(slope/.0107);
        const heel=bell((wind+.33)/.116)*bell((slope+.011)/.0123);
        const trace=bell((wind-.183)/.119)*bell((slope+.026)/.0093);
        const grain=clamp(.66+.45*Math.cos(771*x+phase)+.36*Math.sin(349*y-331*z));
        const foldLoad=.284*pocket+(inner<0?.108:.039)*heel+.091*trace;
        dust=back*foldLoad*(.53+.34*salt+.25*fold)*(.37+.81*grain);
      }
      return {p:raw,fold:clamp(fold),dust:clamp(dust),cap};
    }
    function frame(u,v) {
      const s=sample(u,v);
      const u0=sample(u-.00032,v).p,u1=sample(u+.00032,v).p;
      const v0=sample(u,v-.00029).p,v1=sample(u,v+.00029).p;
      const x=unit(sub(u1,u0)),b=unit(sub(v1,v0));
      const n=unit(cross(x,b));
      const y=cross(n,x);
      return {...s,x,y,n,pitch:len(sub(u1,u0))/(.00064*cols)};
    }
    return {sample,frame};
  }
  function cloth(g,spec,field,key,colour) {
    const {cols,rows,role,arc}=spec;
    const steep=role===2||role===3;
    const nu=cols*(steep?4:2),nv=rows*2;
    const lot=g.shop.lot('worsted'),n0=lot.n;
    for(let row=0;row<=nv;row++) for(let col=0;col<=nu;col++) {
      const u=col/nu,v=row/nv;
      const patch=field.frame(u,v);
      const item=finish(colour,role,0,patch.fold,patch.dust,key);
      const dimensions=[.00071,arc,0,key];
      const n=lot.vertex(g,patch.p,patch.n,u,v*arc,item,dimensions,patch.y);
      if(row&&col) lot.quad(n-nu-2,n-nu-1,n,n-1);
    }
    // Closed tips. The sleeve extends under the unseen elbow, away from the
    // lens. Only the outer stitch rows are bunched towards the narrow tip.
    if(role<2) {
      const i=n0+(nu+1)*nv;
      // Wind the cap opposite the exposed final edge of each body quad.
      for(let j=1;j<nu-1;j++) lot.tri(i,i+j,i+j+1);
    }
  }

  // One continuous loop with a crossover hidden in the course below. Profile
  // samples are [needle steps, course steps, distance in yarn radii]. The
  // strand exits behind the next loop; there are no exposed cut ends here.
  const knit=[
    [-.56,.38,-.14],[-.483,.515,.49],[-.397,.456,.941],[-.329,.256,1.112],
    [-.258,.043,1.23],[-.179,-.183,1.13],[-.113,-.371,.741],[-.109,-.542,.176],
    [.015,-.639,-.327],[.123,-.524,.136],[.121,-.369,.736],[.188,-.179,1.117],
    [.262,.038,1.188],[.34,.251,1.062],[.411,.451,.89],[.481,.526,.461],[.552,.386,-.148]
  ];
  function tube(g,kind,points,radii,sides,item,dim,normal) {
    const lot=g.shop.lot(kind);
    let side,previous=points[0],arc=0;
    const end=points.length-1;
    for(let i=0;i<=end;i++) {
      const p=points[i],q=points[Math.min(i+1,end)];
      const T=unit(sub(q,previous));
      const projected=side||normal;
      side=unit(mad(projected,T,-dot(T,projected)));
      const up=unit(cross(T,side));
      arc+=len(sub(p,previous));
      const radius=radii[i];
      for(let j=0;j<=sides;j++) {
        const u=j/sides;
        const n=mad(mul(side,Math.cos(tau*u)),up,Math.sin(tau*u));
        const k=lot.vertex(g,mad(p,n,radius),n,u,arc,item,dim,T);
        if(i&&j) lot.quad(k-sides-2,k-sides-1,k,k-1);
      }
      previous=p;
    }
  }
  function seatedStitch(g,spec,field,o) {
    const {cols,rows,role}=spec;
    const {site,u,v,r,lean,skew,item,tension}=o;
    const points=[],diameter=[];
    const density=Math.min(1.,site.pitch/(r*3.29));
    for(let i=0;i<knit.length;i++) {
      const [along,step,rise]=knit[i];
      const localU=u+(along*lean+skew*step)/cols;
      const localV=v+(step+.037*along+tension*along*(.39+.39*rise))/rows;
      const q=field.sample(localU,localV);
      const seated=(rise-.154*site.fold+.127*item.wear+.31*tension)*density;
      points.push(mad(q.p,site.n,r*seated));
      const swell=.917+.071*Math.sin(item.seed*1.672+i*.719)-.063*site.fold-.071*tension;
      diameter.push(r*swell*density);
    }
    const sides=role===4?5:6;
    tube(g,'worsted',points,diameter,sides,item,[r,spec.arc,1,item.seed],site.n);
    // Keep the actual V path on the workbench until its loose yarn, pills
    // and caught platelets are seated. At a decrease the contact altitude
    // has fallen by several diameters relative to a full-width stitch.
    o.points=points;
    o.radii=diameter;
  }
  function yarnSeat(o,rng) {
    const {site,points,radii}=o;
    const t=rng()<.5?rng(.194,.376):rng(.627,.811);
    const u=t*(points.length-1),i=Math.floor(u),s=u-i;
    const tangent=unit(sub(points[i+1],points[i]));
    const binormal=unit(cross(tangent,site.n));
    const radial=cross(binormal,tangent);
    const angle=rng(-.873,.873);
    const n=mad(mul(radial,Math.cos(angle)),binormal,Math.sin(angle));
    const centre=interp(points[i],points[i+1],s);
    const radius=lerp(radii[i],radii[i+1],s);
    return {p:centre,n,radius,x:binormal,y:tangent};
  }
  function freeEnd(g,o,rng) {
    const {site,item}=o;
    const seat=yarnSeat(o,rng),z=seat.n,x=seat.x,y=seat.y;
    const angle=rng(.0,tau),curl=rng(-1.17,1.17);
    const guard=rng()<.13;
    const radius=guard?rng(.000041,.000068):rng(.000031,.000093);
    const rubbed=item.role===1||item.role===2;
    const length=(guard?rng(.0054,.0097):rng(.00173,.00577))*(.57+.43*site.cap)*
      (rubbed?.83:1.)*(1.-.163*site.fold);
    const rooted=mad(seat.p,z,seat.radius*.46);
    const direction=mad(mul(x,Math.cos(angle)),y,Math.sin(angle));
    const side=cross(z,direction);
    const height=rng(.61,1.31),bark=rng(.45,1.26);
    // An end with very little curl still has the natural crimp of the
    // fleece. The staple rises in an arc and bends back; at the root its
    // whole first section disappears into the parent loop. No hair card.
    const phase=item.seed*2.091;
    const bends=guard?9:6;
    const path=range(bends+1,i=>{
      const t=i/bends;
      const wave=Math.sin(phase+(guard?15.15:10.21)*t);
      const twist=Math.cos(phase+(guard?18.13:11.76)*t);
      const damp=t*(1.-.29*t);
      let p=mad(rooted,z,seat.radius*.53*bark*t+length*(height*(1.63*t-1.19*t*t)+.071*wave*damp));
      p=mad(p,direction,length*(t-.27*t*t+.04*damp*twist));
      return mad(p,side,length*(curl*(.414*t*t+.062*Math.sin(tau*t))+.081*damp*wave));
    });
    const shape=path.map((p,i)=>radius*(1.-.87*Math.pow(i/bends,1.73)));
    const fur={...item,seed:rng(.01,411)};
    tube(g,'fuzz',path,shape,3,fur,[radius,length,2,fur.seed],side);
  }
  function snarl(g,o,rng) {
    const {site,item}=o;
    const seat=yarnSeat(o,rng);
    const radius=Math.min(1.38*seat.radius,rng(.00049,.00139));
    const center=mad(seat.p,seat.n,seat.radius*.57);
    const pieces=range(15,i=>{
      const f=i/14.;
      const a=f*tau*1.71;
      const m=.48+.32*Math.sin(a*3.17);
      const taper=.15+.85*Math.sin(Math.PI*f);
      const p=mad(mad(center,site.x,radius*m*Math.sin(a)*taper),site.y,radius*.9*Math.cos(a)*taper);
      return mad(p,seat.n,radius*Math.sin(Math.PI*f)*1.1);
    });
    const sizes=pieces.map((p,i)=>radius*(.263+.106*Math.sin(i*1.97)));
    const slub={...item,seed:rng(12,497)};
    tube(g,'worsted',pieces,sizes,5,slub,[radius*.21,radius*7,3,slub.seed],site.n);
  }
  // A pressed grain is an uneven clump with a thin glass neck leading
  // into the next grain. Bound the radial displacement at the poles so
  // their latitude contracts to a single point rather than a torn fan.
  function packedGrain(body,key,radius,rng,contact) {
    const phase=rng(0,tau),eccentricity=rng(.647,1.036);
    const h=radius*rng(.537,.864)*(1.-.18*contact);
    const z=radius*rng(.947,1.326);
    const x=radius*eccentricity;
    const arms=rng.int(3,5);
    const grain=(frame,c,r,count,seed)=>{
      frame.ellipsoid('flocks',c,r,seed,count,6,(u,v,w,s,t)=>{
        const arclength=Math.hypot(u,w);
        const side=Math.sin(tau*arms*s+.81*v+phase);
        const skew=Math.cos(17.34*v+3.11*u+4.27*w+phase);
        const crush=.143*Math.sin(5.27*w+2.34*u+phase)*v;
        return 1.+arclength*(.149*side+.076*skew)+crush-.097*v*v;
      });
    };
    grain(body,[0,-.084*radius,0],[x,h,z],12,key);
    // A neck is wider at both ends than at its waist. The flanks are
    // pressed down into the yarn, with one upstream lobe on a dry grain
    // and two or three on the partly sintered margins of an older patch.
    const lobes=1+Number(rng()<.45+.47*contact)+Number(rng()<.34*contact);
    const start=rng(0,tau);
    for(let j=0;j<lobes;j++) {
      const bearing=start+tau*(j+rng(-.17,.17))/lobes;
      const f=body.yaw(bearing);
      const r=radius*rng(.362,.711);
      const reach=Math.hypot(x*Math.cos(bearing),z*Math.sin(bearing));
      const end=reach*.656+r*.731;
      const length=reach*.584;
      const y=rng(-.24,.36)*h;
      const salt={...key,seed:rng(.001,472)};
      const neck=f.align([0,-.097*h,0],[end,y,0]);
      neck.lathe('flocks',[[length*.54,.59*r],[length,.47*r],[end,.68*r]],salt,7,false);
      grain(f,[end,y,0],[r,r*rng(.58,.882),r*rng(.676,1.053)],9,salt);
    }
  }
  function fernPlate(body,key,radius,rng,outer) {
    // Six sectors originate on one basal lattice. Most surviving arms
    // terminate early where the plate hit the wool. The cold exposed
    // branches keep the long axis of the original crystal.
    const phase=rng(0,tau);
    const intact=rng()<.114;
    const nose=[],depth=[],rib=[],angle=[];
    for(let j=0;j<6;j++) {
      const a=tau*j/6;
      const exposed=.5+.5*dot(body.vector([Math.cos(a),0,-Math.sin(a)]),outer);
      const broken=!intact&&rng()<.269+.683*(1.-exposed);
      nose.push(broken?rng(.286,.657):rng(.822,1.151));
      depth.push(rng(-.061,.091));
      rib.push(rng(.297,.487));
      angle.push(a+rng(-.047,.047));
    }
    const shape=[0,.151,.37,.87,1.,.88,.64,.39,.16,0];
    const height=[-.379,-.358,-.291,-.174,.0,.149,.209,.271,.323,.342];
    const spokes=36;
    body.grid('flocks',spokes,shape.length-1,(u,t,i,j)=>{
      const k=Math.floor((i%spokes)/6),l=(k+1)%6;
      const v=(i%6)/6;
      const a=lerp(angle[k],angle[l]+(l===0?tau:0),v);
      // Abrasion leaves a narrow indentation beside the tip and a small
      // widened shoulder. The sintered centre keeps a continuous rim.
      const slope=[1.,.634,.436,.349,.421,.661][i%6];
      const branches=v<.5?nose[k]:nose[l];
      const fork=Math.max(.175,slope*branches);
      const side=lerp(rib[k],rib[l],v);
      const base=slope>.89?branches:lerp(side,fork,.626);
      const r=radius*shape[j]*lerp(.693,base,shape[j]);
      const relief=lerp(depth[k],depth[l],v)+.048*Math.sin(3.*a+phase);
      return [r*Math.cos(a),height[j]*radius+r*relief,-r*Math.sin(a)];
    },key,{wrapU:true,size:[2*radius,.721*radius,2*radius],
      cut:(u,t,p)=>[p[0]/radius,t*2-1,p[2]/radius]});
    // The opaque wet heart bridges any tips that have lifted from the
    // yarn. A lateral sinter on the side toward the parent stitch.
    const piece={...key,seed:rng(.001,472)};
    body.ellipsoid('flocks',[0,-.201*radius,0],
      [radius*rng(.226,.397),radius*.318,radius*rng(.25,.413)],piece,9,5,
      (x,y,z)=>.93+.171*Math.sin(3.197*x+phase)*Math.cos(4.21*z+2.31*y));
  }
  function floret(g,o,rng) {
    const {site,item}=o;
    const seat=yarnSeat(o,rng);
    const plate=rng(0,1)>.63;
    const radius=rng(.000287,.000893)*(plate?1.53:.974);
    const tilt=unit(mad(mad(site.n,site.x,rng(-.98,.98)),site.y,rng(-.89,.89)));
    const normal=unit(interp(tilt,seat.n,.377));
    const axis=unit(cross(normal,site.x));
    const contact=clamp(.176+.54*site.dust+.24*site.fold);
    const p=mad(seat.p,seat.n,seat.radius*rng(.782,.95)+radius*((plate?.089:.147)-.136*contact));
    const body=g.shift(...p).axes(axis,normal,cross(axis,normal)).yaw(rng(0,tau));
    const key={...item,seed:rng(0,469)};
    const scatter=stream(Math.floor(key.seed*1e6));
    if(plate)fernPlate(body,key,radius,scatter,seat.n);
    else packedGrain(body,key,radius,scatter,contact);
  }
  function panel(g,spec,seed) {
    const {role,inner,cols,rows,diameter}=spec;
    const rng=stream(seed),field=mould(spec,rng(-4,4));
    const shade=role===3?0x33363a:role===4?0x292d32:role===2?0x121418:0x0b0e13;
    const key=keyToSeed(seed,role);
    section(g,role<=1?1:role===2?2:3);
    cloth(g,spec,field,key,shade);
    const wool=[],fleece=[];
    for(let j=0;j<rows;j++) for(let i=0;i<cols;i++) {
      const strand=stream(seed+Math.imul(j*cols+i+1,41347));
      const u=(i+strand(-.038,.038)+.061*Math.sin(j*.57+seed))/cols;
      const v=(j+.5+strand(-.034,.034)+.053*Math.sin(i*.68-j*.53))/rows;
      const site=field.frame(u,v);
      if(site.cap<.21) continue;
      const decreases=role<2&&site.pitch<.00329;
      if(decreases&&i%2===1) continue;
      if(decreases&&site.pitch<.00144&&i%4!==0) continue;
      const pale=chart(role,i,j,cols,inner);
      const ink=pale?strand.one([0xdaddd6,0xe4e3d7,0xd5ddd9,0xd8d9cc]):shade;
      const item=finish(ink,role,pale?1:0,site.fold,site.dust,keyToSeed(seed,404+j*cols+i));
      const button=role===2?.89+.14*Math.cos(i*Math.PI):role===0?.963:1.061;
      const r=diameter*.5*strand(.931,1.071)*button*(pale&&role===0?.911:1.);
      const right=chart(role,i+1,j,cols,inner),left=chart(role,i-1,j,cols,inner);
      const tension=pale?.081:(Number(right)-Number(left))*.237;
      const lean=strand(.961,1.08)*(decreases?1.674:1)-.057*Math.abs(tension);
      const skew=strand(-.163,.163)+.041*inner-tension*.42;
      const stitch={site,item,r,lean,skew,tension,u,v};
      (pale?fleece:wool).push(stitch);
    }
    section(g,4);
    for(const s of wool) seatedStitch(g,spec,field,s);
    section(g,5);
    for(const s of fleece) seatedStitch(g,spec,field,s);
    const live=wool.concat(fleece);
    section(g,6);
    for(const s of live) {
      const count=role===4?rng.int(0,1):rng.int(1,3);
      for(let k=0;k<count;k++) freeEnd(g,s,rng);
    }
    section(g,7);
    for(const s of live) {
      const [x,y,z]=s.site.p;
      const rub=.53*Math.cos(151.*x-42.*y+key)+.41*Math.sin(137.*y+37.*z-key);
      const snag=s.site.fold*.053+.027+.166*ease(.44,.798,rub);
      if(rng()<snag) {
        snarl(g,s,rng);
        if(rub>.773) {
          freeEnd(g,s,rng);
          snarl(g,s,rng);
        }
      }
    }
    section(g,8);
    for(const s of live) {
      const affinity=s.item.wear>.5?.451:1.1;
      const density=s.site.dust*(.39+1.31*rng())*affinity;
      const count=Math.floor(density*12.37+rng()*.97);
      for(let i=0;i<count;i++) floret(g,s,rng);
    }
    return {stitches:live.length,white:fleece.length};
  }
  function knitPair(parent,side) {
    const inner=-side;
    const seed=811416+side*86571;
    const name=side<0?'Left':'Right';
    const curl={value:new THREE.Vector4(0,0,0,side)};
    const materials=Built.woolMaterials(curl);
    Object.assign(Built.materials,materials);
    const parts=cuts(inner);
    const mound=new Workshop('Mitten '+name,seed);
    const jersey=new Workshop('Sweater '+name,seed+9);
    const spec=[];
    for(const cut of parts) {
      const shop=cut.role<3?mound:jersey;
      const count=panel(shop.frame(),cut,seed+cut.role*15343);
      if(__STAGE__) spec.push({pattern:cut.name,...count});
    }
    const shoulder=new THREE.Group();
    shoulder.name='Wrist '+name;
    parent.add(shoulder);
    const glove=mound.join(shoulder),sleeve=jersey.join(shoulder);
    if(__STAGE__) shoulder.userData.courses=spec;
    return {shoulder,glove,sleeve,curl,side};
  }
  return {knitPair};
})());
