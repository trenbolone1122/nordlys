// Double-reflecting crown glass and ray-traced rooms behind separate panes.
//  1 Warmth by room; 2 back, floor, ceiling and side walls; 3 furniture;
//  4 lamp and shade; 5 objects on the ledge; 6 tied drapery or blinds;
//  7 pelmet, casing and muntin shadow; 8 putty; 9 two glass interfaces;
// 10 draw striae, waviness and distortion; 11 moving sky and ghost reflection;
// 12 branching frost ferns; 13 fog and condensation beads; 14 snow packed into
// each lower meeting rail. 15 continuous six-light registration (flat stock);
// 16 individual wall finish; 17 inside corners; 18 cast shade and table;
// 19 bound lamp silk; 20 pleat gathering and selvedge; 21 warm reveals;
// 22 stems and glazed crock; 23 competing fern colonies; 24 drainage trails.
// 25 Recessed potting soil, fired rim and gravel; 26 candle wick and run wax;
// 27 bound volumes and shelf shade; 28 lamplit polish; 29 draped armchair;
// 30 secondary scrim and dyed lining; 31 green absorption near a thick edge;
// 32 reflected scratch flanks; 33 trapped bubbles and beam deviation;
// 34 curl of dry air above each glazing bar; 35 blown opaline globe;
// 36 brass socket, dark flex and cover. 37 scalloped net and embroidered
// hem; 38 raking light across the folded drop; 39 flowering stems and
// hooked necks; 40 recurved petals and small recessed throat; 41 worked
// buttonholes, projecting fibres and individual turns of the border thread.
// External joinery and snow are built in 52_casement.
(() => {
  const room=/* glsl */`
    struct Apartment {
      vec3 o;
      vec3 ray;
      vec3 inv;
      vec3 lamp;
      vec3 rnd;
      vec2 opening;
      float depth;
      float seed;
      float halfWidth;
      float pixel;
      float heat;
      float dressing;
    };
    struct InteriorHit {
      vec3 dye;
      float t;
      int tag;
    };
    vec3 roomLight(Apartment A,vec3 p,vec3 norm,vec3 dye) {
      vec3 toLamp=A.lamp-p;
      float d2=dot(toLamp,toLamp);
      float incident=.27+.73*sat(dot(norm,toLamp)*inversesqrt(d2+.0001));
      float falloff=incident/(1.27+.77*d2);
      vec3 warmth=vec3(1.45,.622,.144);
      vec3 ceiling=vec3(.487,.279,.104)*(1.+.145*norm.y);
      return dye*(ceiling+warmth*falloff*2.17);
    }
    vec3 roomHit(Apartment A,float t) { return A.o+t*A.ray; }
    float cuboid(Apartment A,vec3 c,vec3 h,out vec3 normal) {
      vec3 b0=(c-h-A.o)*A.inv;
      vec3 b1=(c+h-A.o)*A.inv;
      vec3 lo=min(b0,b1);
      vec3 hi=max(b0,b1);
      float nearT=max(lo.x,max(lo.y,lo.z));
      float farT=min(hi.x,min(hi.y,hi.z));
      normal=-step(vec3(nearT-.00001),lo)*sign(A.ray);
      return nearT<max(.0,farT)&&nearT>.0 ? nearT:1.e4;
    }
    float ceramic(Apartment A,vec3 c,vec3 radii,out vec3 n) {
      vec3 ro=(A.o-c)/radii;
      vec3 rd=A.ray/radii;
      float p=dot(rd,rd),q=dot(rd,ro);
      float det=q*q-p*(dot(ro,ro)-1.);
      if(det<=.0) { n=vec3(0.); return 1.e4; }
      float t=(-q-sqrt(det))/p;
      n=normalize((ro+t*rd)/radii);
      return t>0.? t:1.e4;
    }
    // Integrate the visibility of a small source at three points. A segment
    // ending on the emitter cannot be shadowed by a cabinet behind the light.
    float roomOccluder(vec3 o,vec3 inv,vec3 c,vec3 h) {
      vec3 a=(c-h-o)*inv;
      vec3 b=(c+h-o)*inv;
      vec3 q=max(a,b),p=min(a,b);
      float enter=max(0.,max(p.x,max(p.y,p.z)));
      float leave=min(1.,min(q.x,min(q.y,q.z)));
      return smoothstep(-.017,.009,leave-enter);
    }
    vec2 roomShadows(Apartment A,vec3 p) {
      vec3 side=normalize(A.lamp-p);
      // Shade transmission peaks toward the open upper and lower edges.
      float shade=smoothstep(.36,.76,abs(side.y));
      if(A.dressing==3.) {
        // The milk glass sends a soft return in all directions except
        // under the brass crown, which cuts a cone out of the ceiling.
        float crown=smoothstep(.811,.978,-side.y);
        shade=.887-.836*crown+.044*side.y;
      }
      float cover=0.;
      vec3 top=vec3(A.lamp.x,-.422,A.lamp.z);
      vec3 box=vec3(-sign(A.lamp.x)*(A.halfWidth-.569),-.324,A.depth-.43);
      for(int i=0;i<3;i++) {
        vec3 lamp=A.lamp+vec3(float(i-1)*.078,float(i%2)*.075-.038,0.);
        vec3 delta=lamp-p;
        vec3 inv=sign(delta)/max(vec3(.00004),abs(delta));
        float tabletop=roomOccluder(p,inv,top,vec3(.637,.042,.427));
        float back=A.rnd.z>.46 ? roomOccluder(p,inv,box,vec3(.517,.914,.303)):0.;
        cover+=max(tabletop,back);
      }
      return vec2(1.-shade,cover/3.);
    }
    InteriorHit interiorShell(Apartment A) {
      vec3 limits=vec3(A.halfWidth,1.276,A.depth);
      vec3 side=vec3(sign(A.ray.xy+vec2(.000000001)),1.);
      vec3 distances=(limits*side-A.o)*A.inv;
      float t=min(distances.x,min(distances.y,distances.z));
      vec3 n=step(distances,vec3(t+.000001))*(-side);
      vec3 p=roomHit(A,t);
      vec3 tint=mix(vec3(1.21,.973,.821),vec3(.782,.957,1.03),A.rnd.x);
      vec2 st=abs(n.x)>.5?p.zy:p.xy;
      float vertical=1.-abs(n.y);
      float px=A.pixel*(1.+.52*t);
      // Real corners carry falloff from a plaster cornice and skirting board.
      float clearance=1.276-abs(p.y);
      float skirting=1.-smoothstep(.102,.108+px,clearance);
      float dentil=bSoft(clearance-.144,.009,px);
      float stripe=bWave(st.x*9.+A.seed);
      float weave=bWave(st.x*49.)*bWave(st.y*57.);
      float paper=bBand(st*vec2(8.,12.)+A.seed,px*12.);
      float bead=bSoft(bDiv(st.x,.151),.004,px)*bFade(px,.13);
      vec3 plaster=tint*(.998+.025*paper+.031*stripe+.021*weave-.053*bead);
      float ragged=.14*bBand(st*vec2(2.7,1.17)+A.seed,px*2.7);
      float band=1.-smoothstep(-.295,-.267+px,st.y+ragged);
      float boardVariation=bBand(vec2(floor(st.x/.151),A.seed),px*5.);
      vec3 pine=vec3(.861,.672,.494)*(.973-.23*bead+.083*boardVariation);
      float bloom=bBand(st*vec2(6.,5.)+23.,px*6.);
      float roses=bWave(st.y*14.+sin(st.x*39.))*bWave(st.x*14.+sin(st.y*41.));
      vec3 linen=tint*(1.+.068*paper-.043*weave+.047*roses);
      vec3 lime=mix(tint,vec3(.91,.97,.86),.39)*(.957+.094*bloom+.044*paper);
      float panelling=step(.699,A.rnd.z)*(.76+.24*band);
      vec3 finishCode=vec3(1.-step(.313,A.rnd.z),step(.313,A.rnd.z)*(1.-panelling),panelling);
      if(bAdd(16))
        plaster=mix(mix(lime,linen,step(.313,A.rnd.z)),pine,panelling);
      bRead(16,mix(finishCode*.32,plaster*.66,.76));
      plaster*=1.-.34*skirting-.14*dentil;
      // A framed textile, not an image or a projected reference.
      vec2 frame=abs(st-vec2(-.72+.42*A.rnd.z,.21));
      float outer=max(frame.x-.527,frame.y-.363);
      float rim=bCoverage(outer,px);
      float textile=bCoverage(outer+.043,px);
      float weaveBand=bSoft(bDiv(st.y+.071*sin(6.*st.x),.136),.017,px);
      vec3 hanging=mix(vec3(.427,.241,.114),vec3(.721,.503,.387),weaveBand);
      plaster=mix(plaster,vec3(.57,.412,.318),rim);
      plaster=mix(plaster,hanging,textile);
      vec2 floorP=p.xz+vec2(A.seed*.83,9.6);
      float joint=bSoft(bDiv(floorP.x,.146),.003,px)*bFade(px,.17);
      vec3 floorWood=vec3(.76,.491,.286)*(.9+.17*noise2(floorP*vec2(31.,1.8))-.22*joint);
      vec3 lining=n.y>.0?floorWood:vec3(.896,.901,.836);
      float joist=bSoft(bDiv(p.x,.52),.053,px);
      if(n.y<-.5) lining*=1.-joist*.29;
      vec3 finish=mix(lining,plaster,vertical);
      vec3 radiance=roomLight(A,p,n,finish);
      vec2 obscured=roomShadows(A,p);
      float loss=.216*obscured.x+.53*obscured.y;
      if(bAdd(18)) radiance*=1.-loss;
      bRead(18,vec3(obscured,loss));
      // A broad diffuse return from the rest of a lit room prevents a bright
      // point source from turning every window into a black rectangle.
      radiance+=vec3(.341,.181,.058)*(.91+.11*A.rnd.y)*finish;
      vec3 neighbours=vec3(A.halfWidth,1.276,A.depth)-abs(p);
      neighbours+=abs(n)*19.;
      float corner=min(neighbours.x,min(neighbours.y,neighbours.z));
      float nearLine=1.-smoothstep(.07,.35,corner);
      float secondary=1.-smoothstep(.1,.591,corner);
      float pitchShadow=joist*sat(-n.y)+dentil*.51*vertical;
      float indirect= .26*nearLine+.11*secondary+.14*pitchShadow;
      if(bAdd(17)) radiance*=1.-indirect;
      bRead(17,vec3(nearLine,secondary,pitchShadow));
      return InteriorHit(radiance,t,2);
    }
    void cabinet(inout InteriorHit h,Apartment A,vec3 c,vec3 extent,vec3 wood,int tag) {
      vec3 n;
      float t=cuboid(A,c,extent,n);
      if(t>=h.t) return;
      vec3 p=roomHit(A,t);
      vec3 offset=(p-c)/extent;
      float edge=max(abs(offset.x)*(1.-abs(n.x)),abs(offset.y)*(1.-abs(n.y)));
      float trim=smoothstep(.84,.913,edge);
      float groove=bSoft(edge-.782,.021,A.pixel*(1.+t));
      float varnish=.72+.24*noise2(p.xy*vec2(41.,3.61)+A.seed)-.163*groove+.14*trim;
      vec3 stain=wood*varnish;
      h=InteriorHit(roomLight(A,p,n,stain),t,tag);
    }
    void smallLibrary(inout InteriorHit h,Apartment A,float axis,float y,float z,int row) {
      // Intersect the shelf AABB first. Books are separate, with their own
      // protruding spines and a recess in the shelf behind missing volumes.
      vec3 n;
      float boxT=cuboid(A,vec3(axis,y,z),vec3(.461,.16,.11),n);
      if(boxT>h.t) return;
      vec3 group=bScatter(vec2(A.seed,float(row)),67.2);
      float x=axis-.428;
      for(int i=0;i<17;i++) {
        vec3 ticket=bScatter(vec2(float(i),group.y*148.),A.seed+float(row));
        float width=.0183+.0471*ticket.x;
        float overlap=step(.447,ticket.z)*.0079;
        x+=width*.5+.0017;
        float u=(x-axis)/.861+.5;
        float zone=step(.023+.27*group.y,abs(u-group.x));
        float height=.134+.122*ticket.y+.019*group.z;
        vec3 c=vec3(x,y-.129+height*.5,z-.005*zone+.016*ticket.y);
        float t=cuboid(A,c,vec3(width*.49,height*.5,.066),n);
        if(t<h.t&&x<axis+.416&&zone>.5) {
          vec3 p=roomHit(A,t);
          vec3 local=p-c;
          float px=A.pixel*(1.+t*.57);
          vec3 binding=mix(vec3(.135,.183,.188),vec3(.677,.182,.109),ticket.z);
          if(ticket.x>.62) binding=mix(vec3(.571,.319,.143),vec3(.256,.277,.103),ticket.y);
          float shoulder=height*.5-abs(local.y);
          float cut=1.-smoothstep(.0,.007,width*.5-abs(local.x));
          float seam=bSoft(shoulder-.014,.0031,px)+bSoft(shoulder-.023,.00183,px);
          float joint=bSoft(shoulder-.041,.0044,px);
          float trim=sat(.91*seam+.47*joint)*sat(-n.z)*bFade(px,.052);
          float gilded=sat(trim*(.413+ticket.x));
          vec3 stock=mix(binding,vec3(.967,.703,.315),gilded);
          float pages=bWave(local.y*181.+ticket.z);
          stock=mix(stock,vec3(.856,.757,.573)*(1.+.074*pages),sat(n.y));
          vec3 lit=roomLight(A,p,n,stock);
          float shade=1.-smoothstep(.003,.035,local.y+height*.5);
          lit*=1.-.27*cut-.41*shade;
          h=InteriorHit(lit+gilded*vec3(.096,.033,.004),t,3);
          bRead(27,vec3(.26+.69*ticket.y,gilded,.33+.39*cut));
        }
        x+=width*.5+overlap;
      }
    }
    void polishDesk(inout InteriorHit h,Apartment A,float z) {
      if(h.tag!=3) return;
      vec3 p=roomHit(A,h.t);
      if(abs(p.y+.38)>.00036) return;
      vec2 q=p.xz-vec2(A.lamp.x,z);
      float px=A.pixel*(1.+h.t*.43);
      vec2 area=(q-vec2(.13,-.183))*vec2(4.1,7.6);
      float arm=exp(-dot(area,area));
      float rub=bBand(q*vec2(7.6,114.)+A.seed,px*114.);
      float wipe=sat(.31+.41*arm+.18*rub);
      vec3 flame=normalize(A.lamp-p);
      vec3 reflected=reflect(A.ray,vec3(.0,1.,.0));
      vec2 delta=(reflected-flame).xz;
      float radius=.227+.151*wipe;
      float highlight=exp(-dot(delta,delta)/sq(radius));
      float contact=1.-smoothstep(.081,.224,length(q));
      float spot=exp(-dot(q*vec2(3.2,2.71),q*vec2(3.2,2.71)));
      h.dye*=1.-.11*arm-.43*contact;
      h.dye+=vec3(1.02,.431,.121)*wipe*(.81*highlight+.32*spot);
      bRead(28,vec3(wipe,arm,highlight+.81*spot));
    }
    void woolThrow(inout InteriorHit h,Apartment A,float axis,float z) {
      // Fabric folds over the chair rail and hangs in front of the staves.
      // The unsupported edge is curved. A separate fringe falls across it.
      float t=(z-.316)/A.ray.z;
      if(t>h.t+.31||t<.01) return;
      float wave=0.;
      for(int i=0;i<3;i++) {
        vec3 p=roomHit(A,t);
        float x=p.x-axis;
        wave=sin(79.*x+1.47*p.y)+.29*sin(137.*x-4.6*p.y);
        float fold=.016*wave+.029*pow(sat((-p.y-.481)*6.2),2.);
        t=(z-.316-fold)/A.ray.z;
      }
      if(t>h.t) return;
      vec3 p=roomHit(A,t);
      float px=A.pixel*(1.+t*.41);
      float x=p.x-axis-.059;
      float edge=p.y+.554+.107*x+.017*wave+.036*sin(12.*x+A.seed);
      float fringe=bWave(181.*x+A.seed);
      float warp=bWave(278.*x+.26*wave+A.seed);
      float weft=bWave(293.*p.y+.16*wave);
      float fibre=.034*fringe*bFade(px,.011);
      float drop=bCoverage(-edge-.021-fibre,px);
      float turn=bCoverage(p.y+.107-.014*wave,px);
      float shape=bCoverage(abs(x+.019*p.y)-.153-.003*wave,px);
      float cloth=drop*turn*shape;
      if(cloth<=.0) return;
      float selvedge=bSoft(edge-.032,.009,px)+bSoft(edge-.061,.004,px);
      float diamond=bWave((p.y+x)*12.)*bWave((p.y-x)*12.);
      vec3 wool=mix(vec3(.247,.112,.084),vec3(.924,.773,.58),sat(selvedge+.28*diamond));
      vec3 n=normalize(vec3(.86*cos(79.*x+1.47*p.y),.14,-1.));
      vec3 color=roomLight(A,p,n,wool);
      color*=.921+.19*wave+.057*warp+.057*weft;
      h=InteriorHit(mix(h.dye,color,cloth),t,3);
      bRead(29,vec3(.48+.31*wave,selvedge,.51+.38*diamond)*cloth);
    }
    void furnish(inout InteriorHit h,Apartment A) {
      vec3 oak=vec3(.524,.273,.115);
      vec3 walnut=vec3(.356,.194,.094);
      float signX=sign(A.lamp.x);
      float rear=A.depth-.43;
      float deskX=A.lamp.x;
      float z=A.lamp.z;
      // Table, a drawer, turned-down side panels and a second chair or shelf.
      cabinet(h,A,vec3(deskX,-.422,z),vec3(.637,.042,.427),oak,3);
      if(bAdd(28)) polishDesk(h,A,z);
      cabinet(h,A,vec3(deskX,-.548,z),vec3(.561,.101,.319),walnut,3);
      for(int side=0;side<2;side++) {
        float sg=side==0?-1.:1.;
        cabinet(h,A,vec3(deskX+sg*.533,-.932,z-.261),vec3(.043,.391,.052),oak,3);
      }
      float backX=-signX*(A.halfWidth-.569);
      if(A.rnd.z>.46) {
        cabinet(h,A,vec3(backX,-.324,rear),vec3(.517,.914,.303),walnut,3);
        cabinet(h,A,vec3(backX,.567,rear),vec3(.579,.06,.369),oak,3);
        for(int k=0;k<3;k++) {
          float y=.367-float(k)*.317;
          cabinet(h,A,vec3(backX,y,rear-.312),vec3(.445,.142,.022),oak,3);
          if(bAdd(27)) smallLibrary(h,A,backX,y,rear-.373,k);
        }
      } else {
        float seatZ=1.16+.43*A.rnd.z;
        float chairX=-signX*(.506+.21*A.rnd.y);
        cabinet(h,A,vec3(chairX,-.723,seatZ),vec3(.279,.068,.26),oak,3);
        if(bAdd(29)&&h.tag==3) {
          vec3 p=roomHit(A,h.t);
          float castByBack=1.-smoothstep(-.231,-.052,p.z-seatZ);
          float onSeat=1.-smoothstep(.001,.011,abs(p.y+.655));
          h.dye*=1.-.59*castByBack*onSeat;
          bRead(29,vec3(.09,.191,.76)*castByBack*onSeat);
        }
        cabinet(h,A,vec3(chairX,-.151,seatZ-.238),vec3(.263,.051,.047),oak,3);
        for(int k=0;k<4;k++) {
          float x=chairX-.225+.15*float(k);
          cabinet(h,A,vec3(x,-.457,seatZ-.248),vec3(.019,.286,.022),walnut,3);
          float legX=chairX+(.5-float(k%2))*.433;
          float legZ=seatZ+(.5-floor(float(k)*.5))*.434;
          cabinet(h,A,vec3(legX,-1.019,legZ),vec3(.031,.257,.033),oak,3);
        }
        if(bAdd(29)) woolThrow(h,A,chairX,seatZ);
      }
    }
    void tableLamp(inout InteriorHit h,Apartment A) {
      const vec3 brass=vec3(.639,.437,.187);
      vec3 p=A.lamp;
      vec3 n;
      float stem=ceramic(A,vec3(p.x,(p.y-.361)*.5,p.z),vec3(.019,(p.y+.403)*.5,.019),n);
      if(stem<h.t)
        h=InteriorHit(roomLight(A,roomHit(A,stem),n,brass),stem,4);
      float foot=ceramic(A,vec3(p.x,-.371,p.z),vec3(.144,.059,.144),n);
      if(foot<h.t)
        h=InteriorHit(roomLight(A,roomHit(A,foot),n,brass),foot,4);
      // Solve the conical cloth as a quadratic in ray length. It can occlude
      // the globe and the far wall independently at grazing angles.
      vec3 o=A.o-p,d=A.ray;
      float slope=.373,topR=.201-o.y*slope;
      float aa=dot(d.xz,d.xz)-sq(d.y*slope);
      float bb=dot(o.xz,d.xz)+topR*slope*d.y;
      float cc=dot(o.xz,o.xz)-sq(topR);
      float det=bb*bb-aa*cc;
      if(det>=0.&&abs(aa)>.000001) {
        float t=(-bb-sqrt(det))/aa;
        vec3 pt=o+t*d;
        if(t<h.t&&t>.01&&abs(pt.y)<.185) {
          float angle=atan(pt.z,pt.x);
          float pleat=cos(angle*40.)*bFade(A.pixel*(t+1.),.034);
          float edge=1.-smoothstep(.008,.023,.185-abs(pt.y));
          float lampPower=1.83+.5*cos(pt.y*11.)+.19*pleat;
          float along=angle*(.201-slope*pt.y);
          float warp=bWave(893.*along+pleat*.2);
          float weft=bWave(pt.y*714.+warp*.24);
          float silk=.87+.063*warp+.05*weft-.038*warp*weft;
          float binding=bSoft(abs(pt.y)-.167,.0038,A.pixel*(t+1.));
          float bulb=exp(-sq(pt.y/.097))*pow(.5+.5*cos(angle*2.-A.seed),3.);
          vec3 lamp=vec3(1.94,1.11,.394)*lampPower*(1.-.72*edge);
          if(bAdd(19)) {
            lamp*=silk*(1.-binding*.72);
            lamp+=vec3(1.27,.71,.234)*bulb;
          }
          bRead(19,vec3(silk*.57+bulb,binding+.36*pleat,edge+.21*weft));
          h=InteriorHit(lamp,t,4);
        }
      }
      float projection=dot(A.ray,p-A.o);
      float miss=length(A.o+A.ray*projection-p);
      if(projection>0.&&projection<h.t+.47)
        h.dye+=vec3(1.,.528,.187)*(.405*exp(-5.69*miss)+1.92*exp(-22.*miss));
    }
    // Resolve a short section of the spun socket or its braided supply
    // along the same viewing ray as the room. The cylinder has real front
    // and rear roots, so the close cheek disappears behind the glass.
    void brassSocket(inout InteriorHit h,Apartment A,float lo,float hi,float r,
                     float outboard,bool flex,inout vec3 proof) {
      vec3 base=A.lamp+vec3(outboard,0.,0.);
      vec2 d=A.ray.xz,s=A.o.xz-base.xz;
      float aa=max(1.e-6,dot(d,d));
      float axis=-dot(s,d)/aa;
      float miss=length(s+axis*d);
      float px=A.pixel*(1.+.39*axis);
      if(miss>r+px||axis<0.)return;
      float root=sqrt(max(0.,(r*r-miss*miss)/aa));
      float t=axis-root;
      vec3 q=roomHit(A,t)-base;
      float end=max(lo-q.y,q.y-hi);
      float area=bCoverage(max(end,miss-r),px);
      if(area<=0.||t<=0.||t>=h.t)return;
      float a=atan(q.x,q.z);
      float ribs=sin(9.*a+527.*q.y)*bFade(px,.011);
      float shoulder=bSoft(q.y-lo-.006,.0027,px)+bSoft(q.y-hi+.009,.0028,px);
      float thread=bSoft(bDiv(q.y,.0074),.0017,px)*bFade(px,.0097);
      vec3 n=normalize(vec3(q.x,.0016*(thread-shoulder),q.z));
      vec3 v=reflect(A.ray,n);
      float glint=pow(sat(dot(v,normalize(vec3(-.61,.071,-.47)))),14.);
      float under=sat(-.976*v.y);
      vec3 brass=vec3(.646,.362,.126)*(.367+.71*under+.174*thread-.241*shoulder);
      brass+=vec3(1.423,.834,.245)*glint;
      vec3 black=vec3(.073,.041,.025)*(.91+.26*ribs);
      vec3 dye=flex?black:brass;
      h=InteriorHit(mix(h.dye,dye,area),t,4);
      proof=max(proof,area*vec3(flex?.25:.96,flex?.78:glint+.41*thread,shoulder+.24));
    }
    void opalPendant(inout InteriorHit h,Apartment A) {
      vec3 dir=A.ray,offset=A.lamp-A.o;
      float q=dot(offset,dir);
      float miss=length(offset-dir*q);
      float px=A.pixel*(1.+.41*q);
      const float radius=.169;
      if(q<0.||q>h.t+radius)return;
      float root=sqrt(max(0.,radius*radius-miss*miss));
      float nearT=q-root;
      vec3 local=roomHit(A,nearT)-A.lamp;
      float coverage=bCoverage(max(miss-radius,local.y-.153),px);
      vec3 signal=vec3(0.);
      if(coverage>.0&&nearT<h.t) {
        vec3 normal=normalize(local);
        float viewCos=sat(-dot(dir,normal));
        float angle=atan(normal.x,normal.z);
        float through=sqrt(max(.01,1.-(1.-viewCos*viewCos)/sq(1.49)));
        // Spinning leaves a soft helical stria at the pole and a raised
        // mould join near the heel. Optical depth changes at the fold.
        float wave=cos(14.*angle+local.y*91.)*bFade(px,.048);
        float seam=bSoft(local.y+.093,.0023,px);
        float sand=bBand(vec2(angle*.15,local.y)*174.,px*174.);
        float thickness=.0031+.00017*wave+.00067*seam+.000071*sand;
        vec3 transmission=exp(-vec3(84.,95.,148.)*thickness/through);
        float rim=1.-viewCos;
        float fresnel=.043+.957*pow(rim,5.);
        float crown=smoothstep(.102,.164,local.y);
        float filament=exp(-sq(miss/.051))*.391;
        vec3 milk=vec3(1.39,.891,.527)*transmission;
        milk*=1.19+.278*viewCos-.624*crown+.021*wave;
        vec3 flare=vec3(1.527,.783,.271)*filament;
        vec3 stem=reflect(dir,normal);
        float whiteLine=bSoft(stem.x+.31,.043,px/.113)*sat(-stem.z);
        vec3 outside=vec3(.48,.387,.303)*(.71+.17*stem.y+.94*whiteLine);
        vec3 globe=mix(milk+flare,outside,fresnel);
        h=InteriorHit(mix(h.dye,globe,coverage),nearT,4);
        signal=coverage*vec3(.31+.61*viewCos,2.*fresnel+seam,1.-transmission.b+crown*.63);
      }
      if(q<h.t+.238)
        h.dye+=vec3(.036,.027,.015)*exp(-6.817*max(.0,miss-.162));
      bRead(35,signal);
      vec3 metal=vec3(0.);
      if(bAdd(36)) {
        float end=1.276-A.lamp.y;
        brassSocket(h,A,.138,.162,.078,0.,false,metal);
        brassSocket(h,A,.158,.216,.051,0.,false,metal);
        brassSocket(h,A,.209,.228,.028,0.,false,metal);
        brassSocket(h,A,.222,end,.0051,-.0038,true,metal);
        brassSocket(h,A,.222,end,.0049, .0038,true,metal);
        brassSocket(h,A,end-.061,end,.068,0.,false,metal);
      }
      bRead(36,metal);
    }
    void ledgePiece(inout InteriorHit h,Apartment A,vec3 c,vec3 r,vec3 color) {
      vec3 n;
      float t=ceramic(A,c,r,n);
      if(t<h.t) {
        vec3 p=roomHit(A,t);
        vec3 dye=roomLight(A,p,n,color);
        vec3 delta=normalize(A.lamp-p);
        float glaze=pow(sat(dot(reflect(A.ray,n),delta)),28.);
        h=InteriorHit(dye+vec3(.48,.204,.067)*glaze,t,5);
      }
    }
    // Tapered shoot and broad / lanceolate leaves meet on the stem. Intersection
    // takes place in the leaf plane, in metres, with a raised main vein.
    void indoorLeaf(inout InteriorHit h,Apartment A,vec3 a,vec3 b,float width,float seed) {
      vec3 axis=b-a;
      float span=length(axis);
      vec3 along=axis/span;
      vec3 lateral=normalize(cross(vec3(.1,-.38,-1.),along));
      vec3 normal=normalize(cross(along,lateral));
      float denom=dot(A.ray,normal);
      if(abs(denom)<.001) return;
      float t=dot(a-A.o,normal)/denom;
      if(t<=.0||t>h.t) return;
      vec3 p=roomHit(A,t);
      float s=dot(p-a,along)/span;
      if(s<=.0||s>=1.) return;
      float curve=sin(s*PI);
      bool heart=A.dressing==4.&&width>.01;
      float z=dot(p-a,lateral)/width+(heart?.133:.29)*curve*cos(seed);
      float pixels=A.pixel*(1.+.52*t)/width;
      float teeth=cos(s*38.+seed)*bFade(A.pixel,span*.165);
      float outline=pow(max(.0,curve),.65)*(.86+.14*teeth);
      // The lower shoulders arch away from a notch at the petiole. The
      // silver band lies within the leaf margin, interrupted by the veins.
      float collar=1.;
      if(heart) {
        outline=pow(max(.0,curve),.497)*(1.284-.618*s)*(.986+.031*teeth);
        collar=bCoverage(.148*exp(-sq(z/.276))-s,A.pixel/span);
      }
      float shoot=.122*(1.-s);
      float cover=bCoverage(abs(z)-max(shoot,outline),pixels)*collar;
      if(cover<.03) return;
      float vein=bSoft(z,.039,pixels);
      float lines=bWave(s*10.-abs(z)*.86+seed);
      vec3 colour=mix(vec3(.078,.171,.036),vec3(.194,.351,.082),.5+.5*sin(seed));
      if(heart) {
        float spine=s-.27*abs(z)-.09*z*z;
        float radial=bSoft(bDiv(spine,.136),.008,A.pixel/span)*bFade(A.pixel,span*.116);
        float tooth=.083*lines+.043*sin(19.*z+seed)*bFade(pixels,.32);
        float strip=abs(z)-.616*outline+.138*radial+tooth;
        float silver=bSoft(strip,.092+.053*curve,pixels+.084)*smoothstep(.061,.23,s);
        vec3 blade=mix(vec3(.026,.101,.029),vec3(.069,.197,.084),curve);
        colour=mix(blade,vec3(.413,.503,.363),.68*silver+.23*vein+.09*radial);
      }
      vec3 taperNormal=normalize(normal+lateral*z*.71+along*(s-.52)*.64);
      vec3 response=roomLight(A,p,taperNormal,colour)*(.93+.054*lines+.24*vein);
      response+=vec3(.049,.053,.005)*curve*(1.-.57*abs(z));
      h=InteriorHit(mix(h.dye,response,cover),t,5);
      bRead(22,vec3(vein,.458+.41*curve,.123)*cover);
    }
    // Intersect the tapered stem with an oblique bundle from the pane.
    // The end of one arc extends under the next; the same equations work
    // for the recurved neck above a drooping blossom.
    void flowerStem(inout InteriorHit h,Apartment A,vec3 a,vec3 b,
                    float base,float tip,inout vec3 witness) {
      vec3 w=b-a;
      float len=length(w);
      vec3 axis=w/len;
      vec3 o=A.o-a;
      vec3 transverse=A.ray-axis*dot(axis,A.ray);
      vec3 delta=o-axis*dot(axis,o);
      float norm2=dot(transverse,transverse);
      if(norm2<.00005)return;
      float axisT=-dot(transverse,delta)/norm2;
      if(axisT<.001||axisT>h.t+.047)return;
      vec3 along=axisT*A.ray+o;
      float v=dot(axis,along);
      float u=sat(v/len);
      float radius=mix(base,tip,u);
      float miss=length(transverse*axisT+delta);
      float bundle=A.pixel*(1.+.52*axisT);
      if(miss>radius+bundle||v<-.002-bundle||v>len+.002+bundle)return;
      float tc=axisT-sqrt(max(.0,(radius*radius-miss*miss)/norm2));
      if(tc>h.t||tc<.001)return;
      vec3 p=roomHit(A,tc);
      vec3 n=normalize((p-a)-axis*dot(axis,p-a)+axis*radius*(base-tip)/len);
      float radial=bCoverage(miss-radius,bundle);
      float ends=bCoverage(abs(v-.5*len)-.5*len-.0016,bundle);
      float coverage=radial*ends*min(1.,2.*radius/bundle);
      if(coverage<=.0)return;
      vec3 dye=mix(vec3(.139,.186,.047),vec3(.394,.083,.061),smoothstep(.16,.481,p.y+.602));
      float back=sat(dot(A.ray,normalize(A.lamp-p)));
      float glint=pow(sat(dot(reflect(A.ray,n),normalize(A.lamp-p))),27.);
      vec3 colour=roomLight(A,p,n,dye)+back*dye*.35+glint*vec3(.28,.16,.085);
      h=InteriorHit(mix(h.dye,colour,coverage),tc,5);
      witness=max(witness,vec3(.54+.32*u,.19+.48*back,.276+.53*glint)*coverage);
    }
    // Independent ellipsoidal bounds for the overlapping folded petals.
    // Each has a long tilted axis and a dark root; the backlit edges transmit
    // broad red light. The small lower throat sits inside the five folds.
    void turnedPetal(inout InteriorHit h,Apartment A,vec3 root,vec3 point,
                     float width,vec3 tint,float phase,inout vec3 witness) {
      vec3 W=point-root;
      float span=length(W);
      W/=span;
      vec3 U=normalize(cross(W,vec3(.17,.071,1.)));
      vec3 V=cross(W,U);
      mat3 basis=mat3(U,V,W);
      vec3 radius=vec3(width,width*.52,span*.58);
      vec3 relative=(A.o-.5*(root+point))*basis;
      vec3 derivative=A.ray*basis;
      vec3 o=relative/radius,d=derivative/radius;
      float metric=dot(d,d);
      float centre=-dot(d,o)/metric;
      float miss=length(o+d*centre);
      float pix=A.pixel*(1.+.29*centre)/width;
      if(miss>1.+pix)return;
      float t=centre-sqrt(max(.0,(1.-miss*miss)/metric));
      if(t<0.||t>=h.t)return;
      vec3 p=roomHit(A,t);
      vec3 q=o+d*t;
      float slit=bSoft(q.x+.091*q.z,.074,pix)*bFade(pix,.71);
      float vein=sin(16.7*q.x+.41*q.z+phase)*bFade(pix,.41);
      vec3 n=normalize(basis*(q/radius));
      float through=.28+.72*sat(dot(A.ray,normalize(A.lamp-p)));
      float depth=abs(dot(n,A.ray));
      float clear=exp(-1.63*depth);
      float throat=smoothstep(-.682,.36,q.z);
      vec3 pigment=mix(tint*vec3(.47,.29,.361),tint,throat);
      vec3 warm=roomLight(A,p,n,pigment);
      vec3 red=vec3(1.,.263,.117)*through*clear;
      vec3 shade=(warm+.53*red)*(.971+.043*vein-.18*slit);
      float alpha=bCoverage(miss-1.,pix)*min(1.,2./max(.001,pix));
      if(alpha<=.0)return;
      h=InteriorHit(mix(h.dye,shade,alpha),t,5);
      witness=max(witness,vec3(.38+.53*throat,slit+.27*through,.143+.62*clear)*alpha);
    }
    // Two smoothly joined cubics per peduncle, with more intervals per
    // centimetre at the turn than on the long ascent. Shared control axis
    // at the shoulder. The head of the flower hangs at the end of the turn.
    void peduncle(inout InteriorHit h,Apartment A,vec3 a,vec3 b,vec3 c,vec3 d,
                  float r0,float r1,inout vec3 stalks) {
      float radius=r0;
      vec3 previous=a;
      for(int j=1;j<=7;j++) {
        float v=float(j)/7.,u=1.-v;
        vec3 p=u*u*(u*a+3.*v*b)+v*v*(3.*u*c+v*d);
        float r=mix(r0,r1,v);
        flowerStem(h,A,previous,p,radius,r,stalks);
        previous=p;
        radius=r;
      }
    }
    void cyclamen(inout InteriorHit h,Apartment A,vec3 pot) {
      vec3 stalks=vec3(0.),petals=vec3(0.);
      // Each stalk starts below the earth inside the fired lip. The
      // crook at its tip turns downwards to the mouth of the flower.
      for(int i=0;i<4;i++) {
        float f=float(i);
        vec3 rnd=bScatter(vec2(23.51,f),A.seed);
        float lean=(f-1.62)*.063+.024*(rnd.x-.5);
        vec3 root=pot+vec3(.162*lean,.128,.042*(rnd.y-.5));
        vec3 turn=pot+vec3(.89*lean,.254+.041*rnd.x,.081*(rnd.z-.41));
        vec3 arch=pot+vec3(lean,.354+.152*rnd.y,.081*(rnd.x-.52));
        float side=sign(lean);
        vec3 tangent=normalize(vec3(side*(.22+.19*rnd.z),1.,.42*(rnd.x-.6)));
        vec3 bow=vec3(side*(.029+.015*rnd.z),-.006+.008*rnd.x,.039*(rnd.z-.61));
        vec3 bell=arch+bow;
        vec3 tip=vec3(.14*side+.41*(rnd.y-.5),1.,.23*(rnd.x-.57));
        float lift=.026+.013*rnd.z;
        peduncle(h,A,root,turn,arch-tangent*.078,arch,.0043,.0027,stalks);
        peduncle(h,A,arch,arch+tangent*lift,bell+tip*lift,bell,.0027,.0033,stalks);
        if(!bAdd(40))continue;
        ledgePiece(h,A,bell,vec3(.013,.0087,.013),vec3(.309,.067,.041));
        float spread=.71+.32*rnd.z;
        vec3 tint=mix(vec3(.451,.025,.074),vec3(1.097,.303,.426),rnd.z);
        for(int j=0;j<5;j++) {
          float a=rnd.x*TAU+float(j)*TAU/5.;
          vec3 outer=vec3(sin(a),0.,cos(a));
          vec3 bend=vec3(cos(a),0.,-sin(a))*.0061*side;
          vec3 heel=bell+outer*.0057-vec3(0.,.007,0.);
          vec3 rise=tip*(.048+.013*cos(a+f))+outer*.0215;
          turnedPetal(h,A,heel,bell+spread*rise+bend,.0127*spread,tint,a,petals);
        }
      }
      bRead(39,stalks);
      bRead(40,petals);
    }
    void glazedVessel(inout InteriorHit h,Apartment A,vec3 c,vec3 clay) {
      // Tapered pot with an actual aperture. The near fired edge is in
      // front of the soil, the far edge lies behind it. The rim widens
      // into a toroidal bead approximated by two flared turns.
      vec3 o=A.o-c,d=A.ray;
      for(int i=0;i<4;i++) {
        float y0=i==0?.014:i==1?.115:i==2?.132:.106;
        float y1=i==0?.115:i==1?.132:.153;
        float lo=i==0?.052:i==1?.077:i==2?.087:.064;
        float hi=i==0?.077:i==1?.087:i==2?.08:.071;
        float slope=(hi-lo)/(y1-y0);
        float r0=lo+(o.y-y0)*slope;
        float a=dot(d.xz,d.xz)-sq(d.y*slope);
        float b=dot(d.xz,o.xz)-r0*d.y*slope;
        float det=b*b-a*(dot(o.xz,o.xz)-r0*r0);
        if(det<=.0||abs(a)<.00001) continue;
        float t=(-b+(i==3?1.:-1.)*sqrt(det))/a;
        vec3 q=o+d*t;
        if(t<=0.||t>=h.t||q.y<y0||q.y>y1) continue;
        vec2 axis=normalize(q.xz);
        vec3 n=normalize(vec3(axis.x,-slope,axis.y))*(i==3?-1.:1.);
        vec3 lightDir=normalize(A.lamp-c-q);
        float glaze=pow(sat(dot(reflect(d,n),lightDir)),35.);
        float water=1.-smoothstep(.074,.089,q.y+.007*sin(axis.x*6.));
        vec3 tone=clay*(i==3?.26:i==0?1.:1.36);
        vec3 dye=roomLight(A,c+q,n,tone)*(1.-.37*water);
        h=InteriorHit(dye+glaze*vec3(.561,.267,.109),t,5);
        bRead(25,vec3(.51+.39*water,.28+.31*glaze,i==3?.83:.16));
      }
      if(d.y>=-.01) return;
      float top=(.153-o.y)/d.y;
      float radius=length((o+d*top).xz);
      if(top>.0&&top<h.t&&radius>.071&&radius<.08) {
        h=InteriorHit(roomLight(A,roomHit(A,top),vec3(.0,1.,.0),clay*1.39),top,5);
        bRead(25,vec3(.991,.512,.191));
      }
      float t=(.137-o.y)/d.y;
      vec2 soil=(o+t*d).xz;
      if(t<=.0||t>=h.t||length(soil)>.069) return;
      vec2 cell=soil/.0123;
      vec3 grit=bScatter(floor(cell),A.seed);
      vec2 chip=fract(cell)-.5-.462*(grit.xy-.5);
      float mineral=length(chip*vec2(.84,1.23))-.196;
      float stone=step(.71,grit.z)*bCoverage(mineral,A.pixel/.0123);
      float shade=1.-smoothstep(.023,.07,length(soil));
      vec3 compost=mix(vec3(.079,.046,.016),vec3(.779,.604,.442),stone);
      vec3 colour=roomLight(A,c+vec3(soil.x,.137,soil.y),vec3(0.,1.,0.),compost);
      h=InteriorHit(colour*(.231+.73*shade),t,5);
      bRead(25,vec3(stone,.41+.31*shade,1.));
    }
    void beeswax(inout InteriorHit h,Apartment A,vec3 c,float size,vec3 wax) {
      vec3 p=roomHit(A,h.t)-c;
      float floorSpot=1.-smoothstep(.021,.066,length(p.xz));
      float contact=1.-smoothstep(.0,.022,abs(p.y-.011));
      h.dye*=1.-.59*floorSpot*contact;
      vec3 n;
      float top=cuboid(A,c+vec3(.003,size+.012,.0),vec3(.00168,.016,.00134),n);
      if(top<h.t) {
        h=InteriorHit(vec3(.041,.023,.009),top,5);
        bRead(26,vec3(.817,.325,.071));
      }
      // The rivulets are solid where old wax has frozen to a cooler side.
      for(int i=0;i<5;i++) {
        vec3 rng=bScatter(vec2(float(i),size),A.seed);
        float angle=1.49*float(i)+.53*rng.z;
        vec3 toward=vec3(sin(angle),0.,cos(angle));
        float distance=.023+.043*rng.y;
        vec3 q=c+toward*.024+vec3(0.,size-.41*distance,0.);
        float t=ceramic(A,q,vec3(.0069,.54*distance,.0069),n);
        if(t>h.t) continue;
        vec3 returnLight=roomLight(A,roomHit(A,t),n,wax);
        float scatter=sat(1.-distance*7.3)*A.heat;
        h=InteriorHit(returnLight+.471*scatter*wax,t,5);
        bRead(26,vec3(.41+scatter,.72,rng.y));
      }
    }
    void shelfObjects(inout InteriorHit h,Apartment A) {
      float lower=-.5*A.opening.y;
      float x=(A.rnd.x-.5)*A.opening.x*.61;
      float side=sign(x+.00001);
      float z=.131;
      cabinet(h,A,vec3(0.,lower-.024,.187),vec3(A.opening.x*.583,.034,.218),
        vec3(.512,.391,.225),5);
      bool flower=A.dressing==4.;
      if(A.rnd.z>.44||flower) {
        if(flower)x=.187*A.opening.x;
        vec3 clay=flower?vec3(.179,.303,.318):vec3(.451,.164,.072);
        if(bAdd(25)) glazedVessel(h,A,vec3(x,lower,z),clay);
        else {
          ledgePiece(h,A,vec3(x,lower+.078,z),vec3(.079,.099,.067),clay);
          ledgePiece(h,A,vec3(x,lower+.128,z),vec3(.086,.021,.076),clay*1.37);
        }
        if(bAdd(22)) {
          if(!bAdd(25)) ledgePiece(h,A,vec3(x,lower+.152,z),vec3(.074,.011,.069),clay*.133);
          ledgePiece(h,A,vec3(x,lower+.026,z),vec3(.089,.019,.074),clay*.71);
          if(h.tag==5) {
            vec3 point=roomHit(A,h.t)-vec3(x,lower,z);
            float rim=bSoft(point.y-.111,.003,A.pixel);
            float pot=1.-smoothstep(.151,.171,point.y);
            float rings=bWave(point.y*161.+.063*sin(point.x*93.));
            h.dye*=1.-pot*(rim*.56+.064*rings);
            h.dye+=vec3(.169,.071,.012)*pot*pow(sat(.5+.5*sin(point.x*36.)),8.);
            bRead(22,vec3(pot*.57,rim,rings*.31));
          }
          for(int i=0;i<8;i++) {
            float k=float(i)-3.5;
            vec3 spec=bScatter(vec2(k,17.),A.seed);
            vec3 base=vec3(x+.003*k,lower+.138,z);
            float sway=(.024+.024*A.rnd.z)*k+.032*(spec.z-.5);
            float crest=.231+.107*spec.y-.014*abs(k);
            if(flower) {
              sway*=1.086;
              crest=.196+.063*spec.x;
            }
            vec3 top=vec3(x+sway,lower+crest,z+.052*(spec.x-.56));
            vec3 fork=mix(base,top,.51);
            fork.x-=sway*.17;
            indoorLeaf(h,A,base,fork,.0048,A.seed+k*.33);
            float breadth=flower?.027+.014*spec.z:.011+.014*spec.z;
            indoorLeaf(h,A,fork,top,breadth,A.seed+k);
            vec3 apex=fork+vec3(.035*sign(k),.023+.056*spec.z,.021);
            indoorLeaf(h,A,fork,apex,.014,A.seed+k+17.);
          }
          if(flower&&bAdd(39))cyclamen(h,A,vec3(x,lower,z));
        }
      } else if(A.rnd.z>.146) {
        for(int k=0;k<2;k++) {
          float xx=x+.091*side*float(k);
          float height=.124+.05*float(k);
          vec3 wax=vec3(1.23,.733,.326);
          ledgePiece(h,A,vec3(xx,lower+height*.5,z),vec3(.031,height*.61,.032),wax);
          if(bAdd(26)) beeswax(h,A,vec3(xx,lower,z),height,wax);
          if(A.heat>.5) {
            vec3 n;
            float t=ceramic(A,vec3(xx,lower+height+.033,z),vec3(.007,.019,.006),n);
            if(t<h.t) h=InteriorHit(vec3(3.85,1.34,.122),t,5);
          }
        }
      }
    }
    // Scalloped eyelet work near the foot of a drop. First stretch a
    // unit of the net between two gathering points; work a half round,
    // buttonhole a ring of six piercings, return along the top. The
    // piercings transmit, the thread gathered round their edges absorbs.
    vec3 broderie(vec2 st,float px,float seed) {
      float bias=.0043*sin(17.1*st.x+seed);
      float along=st.x+.011*st.y+.0047*sin(7.9*st.x+seed);
      float repeatLength=.107;
      vec2 q=vec2(bDiv(along,repeatLength),st.y+.059+bias);
      float curve=sqrt(max(0.,sq(.061)-sq(q.x)));
      float scallop=q.y+curve;
      float lowerEdge=bSoft(scallop,.0073,px);
      float second=bSoft(scallop-.011,.00154,px)*bFade(px,.012);
      float top=bSoft(q.y-.048,.0037,px);
      float fly=sin(TAU*along/.0081)*bFade(px,.0081);
      float punched=.0,stitched=.0;
      vec3 yarn=vec3(0.);
      vec2 centre=q-vec2(.0,.003);
      float dist=length(centre);
      float unit=floor(along/repeatLength+.5);
      for(int k=0;k<6;k++) {
        vec3 variation=bScatter(vec2(unit,float(k)),seed);
        float angle=TAU*float(k)/6.+.079*(variation.x-.5);
        vec2 axis=vec2(cos(angle),sin(angle));
        vec2 lozenge=vec2(dot(centre,axis)-.026+.0017*(variation.z-.5),
          dot(centre,vec2(-axis.y,axis.x)));
        vec2 ellipse=lozenge*vec2(.562+.033*(variation.y-.5),1.);
        float r=length(ellipse);
        float ring=r-.0063-.00062*(variation.x-.5);
        float fleck=1.;
        if(bAdd(41)&&abs(ring)<.0062+px) {
          // Count successive buttonhole turns around the elongated cuff.
          // Keep a little slack in the combing of the free ends, not a
          // perfect circle of teeth. Inside the hole is transmitted light.
          float theta=atan(ellipse.y,ellipse.x+.0000001);
          float runs=21.+floor(variation.x*7.);
          float period=TAU*max(.0031,r)/runs;
          float pitch=runs*theta+.47*sin(3.*theta)+TAU*variation.y;
          float fold=.5+.5*cos(pitch)*bFade(px,period);
          float hair=cos(2.*pitch-1348.*ring)*bFade(px,period*.5);
          float skew=.00037*sin(4.*theta+TAU*variation.z);
          float hem=bSoft(ring-.0014,.0028,px+.00083);
          float fuzz=bSoft(ring+.00019,.0011,px+.00061);
          ring+=skew+.00074*(fold-.5)+.00032*hair;
          fleck+=hem*(.67*(fold-.49)+.163*hair)+.32*fuzz;
          yarn=max(yarn,vec3(fold*hem,fuzz,hem*(.53+.463*hair)));
        }
        punched=max(punched,bCoverage(ring,px+.00038));
        stitched=max(stitched,fleck*bSoft(ring-.0021,.0024,px+.00051));
      }
      bRead(41,yarn);
      float heart=bCoverage(dist-.0084,px);
      float halo=bSoft(dist-.0107,.0021,px);
      float bar=bSoft(bDiv(q.x,.02675),.0015,px)*bFade(px,.018);
      float pass=bCoverage(.052-q.y,px)*bCoverage(q.y-.073,px);
      float returnStitch=bSoft(q.y-.074,.0021,px);
      float hems=lowerEdge+second*.71+top+returnStitch+.75*bar*pass;
      float thread=(max(stitched,halo)+hems)*(.924+.076*fly);
      float fillet=bCoverage(-scallop,px)*bCoverage(q.y-.075,px);
      float holes=max(punched,heart)*bFade(px,.034);
      return vec3(holes,thread,fillet);
    }
    // Axis into room = +Z. Keep the nearest point of the net behind the
    // tied cloth. The packet is deeper at one end where the rod bends.
    vec3 muslinDepth(vec2 p,float seed) {
      float u=p.x-.041*p.y;
      vec3 phase=vec3(36.8*u+2.56*p.y+seed,73.6*u+2.71*p.y+2.*seed+.71,
                      12.3*u+.91*p.y+seed*.37);
      vec3 weights=vec3(.031,.0064,.0071);
      vec3 slope=weights*cos(phase);
      float x=dot(slope,vec3(36.8,73.6,12.3));
      float y=dot(slope,vec3(2.56,2.71,.91))-.041*x;
      float depth=.381+dot(weights,sin(phase));
      return vec3(x,y,depth);
    }
    float throughMuslin(Apartment A) {
      // Several crossings are possible on the approach. Bracket the first
      // entry in depth, then bisect that interval, not the whole slab.
      float lo=.336,hi=.426;
      float dz=.09/13.;
      vec2 slant=A.ray.xy/A.ray.z;
      for(int i=1;i<=13;i++) {
        float z=.336+dz*float(i);
        if(z>muslinDepth(A.o.xy+slant*z,A.seed).z) {
          hi=z;
          break;
        }
        lo=z;
      }
      for(int i=0;i<8;i++) {
        float z=(lo+hi)*.5;
        if(z>muslinDepth(A.o.xy+slant*z,A.seed).z) hi=z;
        else lo=z;
      }
      return (lo+hi)*.5/A.ray.z;
    }
    vec2 muslinLight(Apartment A,vec3 cloth,vec3 normal) {
      // Three points across the shade. A higher pleat between the two
      // admits only light already scattered through another thickness.
      float self=.0,direct=.0;
      for(int i=0;i<3;i++) {
        vec3 lamp=A.lamp+vec3(.14*float(i-1),i==1?.083:-.071,.0);
        vec3 light=normalize(lamp-cloth);
        float dip=.0;
        for(int j=1;j<=7;j++) {
          float s=float(j)/7.;
          float z=.005*s+.103*s*s;
          vec3 q=cloth+light*z/max(light.z,.117);
          float raised=muslinDepth(q.xy,A.seed).z-q.z;
          dip=max(dip,raised);
        }
        float shade=smoothstep(.0004,.009,dip);
        self+=shade;
        direct+=sat(dot(normal,light))*(1.-shade*.73);
      }
      return vec2(direct,self)/3.;
    }
    vec3 drape(Apartment A,inout InteriorHit h,out float coverage) {
      // Closing the pleat depth twice tracks it during a side-on fly-by.
      float d0=.288,t=d0/A.ray.z;
      float wave=0.;
      for(int i=0;i<3;i++) {
        vec3 q=roomHit(A,t);
        wave=sin(59.*q.x+1.86*q.y+A.seed);
        float fold=d0+.026*wave+.012*sin(q.x*33.+q.y*.84);
        t=mix(t,fold/A.ray.z,.74);
      }
      vec3 p=roomHit(A,t);
      vec2 unitP=p.xy/A.opening;
      float px=A.pixel*(1.+t*.61);
      float sag=.028*sin(14.*unitP.y+A.seed);
      float tieY=-.091-.184*(unitP.x<0.?A.rnd.y:A.rnd.z);
      float tie=bAdd(20)?tieY:-.173;
      float gathering=exp(-sq(unitP.y-tie)*13.);
      float thickness=.114+.203*A.rnd.y-.086*gathering;
      float lip=.536-thickness+.021*wave+sag;
      float side=unitP.x*(A.rnd.x<.52?1.:-1.);
      float spread=A.rnd.y<.182?side:abs(side);
      float sideCurtain=bCoverage((lip-spread)*A.opening.x,px);
      float valance=bCoverage((.47+.017*wave-unitP.y)*A.opening.y,px);
      float ends=bCoverage((abs(unitP.y)-.73)*A.opening.y,px);
      float amount=max(sideCurtain,valance)*ends;
      float cord=bSoft(unitP.y-tie,.014,px/A.opening.y)*sideCurtain;
      float shadow=.63+.196*wave+.067*cos(2.*wave);
      float edge=bSoft((spread-lip)*A.opening.x,.015,px);
      float yarn=.054*bWave(p.x*722.)+.04*bWave(p.y*824.);
      float hem=1.-.243*edge-.345*cord;
      vec3 cloth=mix(vec3(1.34,.856,.466),vec3(.86,.401,.176),A.rnd.z);
      vec3 color=cloth*hem*(shadow+yarn);
      if(bAdd(20)) {
        float gain=1.+.81*gathering;
        float pleat=bWave((abs(p.x)-.48*A.opening.x)*17.*gain+.54*unitP.y+A.seed);
        float secondary=bWave(p.x*18.+p.y*.7+.46*pleat);
        float thread=bBand(p.xy*vec2(241.,576.)+A.seed,px*576.);
        float fray=bSoft((spread-lip)*A.opening.x+.005*thread,.0036,px);
        float cordFine=bWave(p.x*219.+.37*p.y)*cord;
        color*=1.+.219*pleat-.11*secondary+.053*thread+.052*cordFine;
        color+=cloth*fray*.19+cord*vec3(.171,.081,.018);
        amount=sat(amount+.51*fray);
        bRead(20,vec3((.51+.39*pleat)*amount,cord+fray,gathering*amount));
      }
      if(A.rnd.x>.929) {
        float local=bDiv(p.y+.03*p.x,.071);
        float slat=bSoft(local,.023,px)*bFade(px,.092);
        float head=bCoverage(.12-.52*A.rnd.y-unitP.y,px/A.opening.y);
        float cordLine=bSoft(abs(p.x)-.243,.0026,px);
        amount=max((slat*.463+.37)*head,cordLine);
        color=vec3(.807,.413,.17)*(.951+1.13*local);
      }
      // The workshop's tied cloth ends at a short return on the wall;
      // it cannot extend sideways through the adjacent work bench. At
      // oblique incidence that return matters more than the centre gap.
      float sewing=1.-step(.3,abs(A.dressing-1.));
      float sideHem=bCoverage(abs(p.x)-A.opening.x*.5-.094,px);
      amount*=mix(1.,sideHem,sewing);
      coverage=amount;
      if(bAdd(30)) {
        // The scrim hangs at the back of the rod, with slower pleats. At
        // a steep angle the same ray can cross the scrim but miss the cloth.
        float depth=.347+.024*sin(29.*p.x+2.13*p.y+A.seed);
        float through=depth/A.ray.z;
        if(A.dressing==2.&&bAdd(38))through=throughMuslin(A);
        vec2 r=roomHit(A,through).xy;
        float mesh=bWave(477.*r.x+.17*r.y)*bWave(587.*r.y-.33*r.x);
        float lining=smoothstep(.39,.61,A.rnd.y);
        float fall=sin(35.*r.x+2.23*r.y+A.seed);
        float screenWidth=.14+.291*A.rnd.x+.062*fall;
        float screen=bCoverage((.5-screenWidth)*A.opening.x-abs(r.x),px);
        screen*=bCoverage(abs(r.y)-.776*A.opening.y,px);
        screen*=mix(1.,bCoverage(abs(r.x)-A.opening.x*.5-.081,px),sewing);
        float lightness=(.271+.139*fall+.043*mesh)*screen;
        vec3 chosen=mix(vec3(.927,.853,.69),vec3(.747,.688,.581),lining);
        // The south return of the bay has a full-width muslin. A broad,
        // dim silhouette of the furniture remains visible through it. The
        // two drops overlap unevenly; the hem and the drawn threads lie
        // at real depth, behind the potted plants and in front of the desk.
        float bay=1.-step(.3,abs(A.dressing-2.));
        float clothX=r.x-.043*r.y+.014*fall;
        float drapeEdge=abs(clothX)-.048-.016*sin(13.7*r.y+A.seed);
        float overlap=bCoverage(drapeEdge,px);
        float stitches=bSoft(drapeEdge+.009,.0014,px);
        float lowerHem=bSoft(r.y+.482-.012*fall,.013,px);
        float gauze=bCoverage(abs(clothX)-.973*A.opening.x,px)*
                    bCoverage(abs(r.y-.097)-.599,px)*bay;
        float folds=sat(.54+.263*fall+.126*mesh);
        float seam=.136*overlap+.082*lowerHem+.093*stitches;
        float flax=.457+.179*folds+seam;
        float pale=(.427+.166*folds-.226*seam)*(.97+.043*mesh);
        vec3 backing=vec3(.86,.474,.228)*pale;
        if(A.dressing==2.&&through<h.t) {
          vec3 waveFront=muslinDepth(r,A.seed);
          vec3 normal=normalize(vec3(-waveFront.xy,1.));
          float travel=abs(dot(normal,A.ray));
          float path=1./max(.177,travel);
          // Warp bows with the true fold. A two-term integral of the
          // stretched length keeps the eyelets round on each steep face.
          float phase=36.8*(r.x-.041*r.y)+2.56*r.y+A.seed;
          float s=r.x*1.273+.00342*sin(2.*phase)+.0021*sin(phase+.71);
          float pleatPx=px*min(3.52,path);
          vec3 lace=broderie(vec2(s,r.y+.006*fall),pleatPx,A.seed);
          if(bAdd(37)) {
            float density=.59*lace.y+.15*lace.z;
            flax=1.-(1.-flax)*exp(-density);
            flax*=1.-.81*lace.x;
            backing*=exp(-density*.76);
          }
          bRead(37,lace*gauze);
          if(bAdd(38)) {
            vec3 point=roomHit(A,through);
            vec2 fill=muslinLight(A,point,normal);
            float glow=.31+.69*fill.x;
            float rib=bSoft(abs(clothX)-.061,.0087,pleatPx);
            float amountYarn=(.378+.436*flax+.254*rib+.082*folds);
            float absorption=amountYarn*path*(1.+.292*overlap);
            float lacuna=1.-.93*lace.x;
            float loss=exp(-absorption*(1.+.487*lace.y)*lacuna);
            float scatter=.632*glow+.251*exp(-.49*absorption);
            float shade=.092+.86*scatter;
            backing*=vec3(1.031,.917,.801)*shade*(1.-.361*fill.y);
            flax=mix(flax,1.-loss,.84);
            bRead(38,vec3(fill.x,fill.y,loss)*gauze);
          }
        }
        lightness=mix(lightness,flax,gauze);
        chosen=mix(chosen,backing,gauze);
        screen=max(screen,gauze);
        if(through<h.t) h.dye=mix(h.dye,chosen*(1.+.17*mesh),lightness);
        vec3 extinction=mix(vec3(.374,.431,.464),vec3(2.097,2.36,2.711),lining);
        vec3 transmittance=exp(-extinction*(.89+.43*sat(-wave))/
          max(.187,A.ray.z));
        if(t<h.t) h.dye=mix(h.dye,color,amount*(1.-transmittance));
        bRead(30,vec3(screen*.74,lining*amount,transmittance.b*amount));
      } else if(t<h.t) h.dye=mix(h.dye,color,amount*(.747+.117*A.rnd.x));
      return color;
    }
  `;
  const optics=/* glsl */`
    struct Glaze {
      vec3 normal;
      vec2 p;
      vec2 dims;
      vec2 inner;
      vec2 roomSize;
      vec2 edge;
      float d;
      float pixel;
      float distortion;
      float key;
    };
    vec3 bubble(Glaze w,float seed) {
      // A gas inclusion drawn into a lens by the draw of the glass. Its
      // orientation follows the same rise as the crown and faint striae.
      vec3 rng=bScatter(vec2(w.key,seed),77.);
      vec2 c=(rng.xy-.5)*w.dims*.751;
      float r=.00157+.00265*rng.z;
      vec2 q=w.p-c;
      q.y+=.187*(rng.x-.33)*q.x;
      vec2 elongated=q*vec2(1.,.364+.269*rng.x);
      float theta=length(elongated)/r;
      float cut=bCoverage(theta-1.,w.pixel/r)*bFade(w.pixel,.023);
      float gradient=inversesqrt(max(.108,1.-theta*theta));
      float ring=bSoft(theta-.852,.124,w.pixel/r)*bFade(w.pixel,.021);
      float open=step(.154,rng.y);
      return vec3(elongated/r*cut*gradient*.191,ring)*open;
    }
    vec3 scratchFlanks(Glaze w) {
      // Cleaning cloth draws a group of intermittent hairlines. The flank
      // normals are not the unmarked glass normal, so each can return a
      // thin blue or lunar glint where its neighbour is transmitting.
      vec2 scale=vec2(.091,.082);
      vec2 unitP=w.p/scale;
      vec3 key=bScatter(floor(unitP),w.key+3.16);
      vec2 q=(fract(unitP)-.5)*scale;
      float angle=1.07+.771*key.x;
      vec2 d=vec2(cos(angle),sin(angle));
      vec2 e=vec2(-d.y,d.x);
      float u=dot(d,q),v=dot(e,q);
      float curve=.884*u*u+.000131*bWave(u*103.+w.key);
      float lengthMask=1.-smoothstep(.011,.022+.014*key.x,abs(u));
      float signOfSlope=.0,fringe=.0;
      for(int j=0;j<3;j++) {
        vec3 rng=bScatter(vec2(float(j),key.y),w.key);
        float scratch=v+curve+.024*(rng.z-.5)+.046*u*(rng.y-.62);
        float width=.000034+.000092*rng.x;
        float pair=bCoverage(scratch-width,w.pixel)-bCoverage(scratch+width,w.pixel);
        float split=smoothstep(-.26,.42,bBand(vec2(87.*u,rng.z*14.),w.pixel*87.));
        float strip=pair*split*lengthMask;
        signOfSlope+=sign(scratch)*strip;
        fringe+=strip;
      }
      float keep=smoothstep(.151,.76,key.z)*bFade(w.pixel,.012);
      return vec3(e*signOfSlope,fringe)*keep;
    }
    Glaze paneGeometry(vec3 P,vec3 n) {
      Glaze w;
      w.dims=vDims.xy;
      w.p=(vUv-.5)*w.dims;
      w.edge=w.dims*.5-abs(w.p);
      w.d=min(w.edge.x,w.edge.y);
      w.roomSize=vMark.yz;
      float index=mod(floor(vMark.x+.5),8.);
      vec2 tile=vec2(mod(index,2.)-.5,floor(index/2.)-1.);
      // Before the putty pass, lay the six blanks out edge to edge over
      // the room. The final opening includes the inter-pane timber; 0.35
      // mm on either edge lies below putty so daylight cannot leak.
      w.inner=w.p+tile*(w.dims+(bAdd(15)?vec2(.0383,.0333):vec2(.0)));
      bRead(15,vec3(w.inner/w.roomSize+.5,fract(vDims.w*5.193)));
      w.pixel=bMetres(P);
      w.key=vDims.w+index*6.342;
      float wave1=bBand(w.p*vec2(9.1,7.9)+w.key,w.pixel*9.1);
      float wave2=bBand(w.p*vec2(21.,4.6)+18.+w.key,w.pixel*21.);
      float wave3=bBand(w.p*vec2(69.,14.)+7.8+w.key,w.pixel*69.);
      float pull=1.-smoothstep(.0,.041,w.d);
      float crown=(2.*vUv.x-1.)*.18+(2.*vUv.y-1.)*.089;
      vec2 gradient=vec2(-wave1+.59*wave3,.67*wave2+.81*wave1);
      gradient+=w.p*pull*.63+crown;
      vec3 T=normalize(cross(vec3(0.,1.,0.),n));
      vec3 B=cross(n,T);
      vec3 voidLens=bubble(w,17.)+bubble(w,109.)+bubble(w,691.);
      if(bAdd(33)) gradient+=voidLens.xy*22.;
      bRead(33,vec3(3.*abs(voidLens.xy),voidLens.z));
      w.distortion=length(gradient);
      w.normal=normalize(n+.0121*(T*gradient.x+B*gradient.y));
      return w;
    }
    float crownFresnel(float cosO) {
      const float ir=1.518;
      float cosI=sqrt(max(.0,1.-(1.-cosO*cosO)/(ir*ir)));
      float p=(ir*cosO-cosI)/max(.0001,ir*cosO+cosI);
      float s=(cosO-ir*cosI)/max(.0001,cosO+ir*cosI);
      return .5*(p*p+s*s);
    }
    Apartment throughPane(Glaze w,vec3 Ng,vec3 V) {
      Apartment A;
      A.heat=max(.0,vMark.w);
      A.dressing=floor(vMark.x*.125);
      A.opening=w.roomSize;
      A.pixel=w.pixel;
      A.seed=vDims.w;
      A.rnd=bScatter(vec2(A.seed,9.1),2.813);
      A.halfWidth=1.81+.49*A.rnd.x;
      A.depth=3.29+1.48*A.rnd.z;
      vec3 r=bScatter(vec2(A.seed,747.),61.);
      float side=r.x>.483?-1.:1.;
      A.lamp=vec3(side*(.11+.533*r.y),.108+.217*r.z,1.11+1.46*A.rnd.y);
      if(A.dressing==1.) {
        // Deep light table set against a wall below a low ceiling. Move
        // the support, light, shadow and angle-dependent shade together.
        // Neither the mantle power nor the exterior area light changes.
        float height=.013+.119*r.z;
        A.lamp=vec3(1.378+.299*r.y,height,.549+.063*A.rnd.y);
        A.halfWidth=max(A.halfWidth,A.lamp.x+.704);
      } else if(A.dressing==3.) {
        A.lamp=vec3(.527+.061*r.y,.411+.051*r.z,.907+.112*A.rnd.y);
      }
      vec3 T=normalize(cross(vec3(0.,1.,0.),Ng));
      vec3 B=cross(Ng,T);
      vec3 n=bAdd(10)?w.normal:Ng;
      vec3 I=-V;
      vec3 through=refract(I,n,1./1.518);
      float stepT=vDims.z/max(.06,-dot(through,Ng));
      vec3 offset=through*stepT;
      A.o=vec3(w.inner,0.);
      if(bAdd(9)) {
        A.o.xy+=vec2(dot(offset,T),dot(offset,B));
        vec3 exitRay=refract(through,Ng,1.518);
        if(dot(exitRay,exitRay)>.86) I=exitRay;
      }
      A.ray=normalize(vec3(dot(I,T),dot(I,B),max(.031,-dot(I,Ng))));
      vec3 safe=sign(A.ray+vec3(.000000001));
      A.inv=safe/max(abs(A.ray),vec3(.000001));
      return A;
    }
    float fernTrunk(Glaze w,bool vertical,float stepAlong,float y,out float white) {
      // Crystal trunks begin at a cold bar; daughter fronds fill the spaces
      // between neighbouring colonies. A trunk can cross its original cell.
      float across=vertical?w.p.y:w.p.x;
      float which=vertical?sign(w.p.x):sign(w.p.y)+4.;
      float spacing=.037+.043*hash12(vec2(w.key,which));
      float index=floor(across/spacing)+stepAlong;
      vec3 pr=bScatter(vec2(index,which),w.key+95.42);
      vec3 bud=bScatter(vec2(index,which+31.),w.key*.29);
      float x=across-(index+.5)*spacing+spacing*(pr.x-.5)*.64;
      float height=(.012+.104*sq(pr.z))*(.74+.27*step(w.p.y,0.));
      float direction=bAdd(23)?1.23*(bud.x-.5):.0;
      float reach=clamp(y/height,0.,1.);
      float rx=x+direction*y+.16*y*(pr.y-.5)+.061*y*sin(pr.y*TAU+y*69.);
      rx+=.0006*sin(y*302.+pr.z*13.);
      float base=(.00072+.00113*bud.z)*(1.-.81*reach);
      float main=bSoft(rx,base,w.pixel)*(1.-smoothstep(.81,1.,reach));
      float spear=0.,frond=0.;
      for(int j=0;j<6;j++) {
        float k=float(j);
        vec3 split=bScatter(vec2(k+which,index),w.key+sign(rx)*.65);
        float start=height*(.051+.145*k+.087*split.x);
        float len=min(height*.61,.034+.023*pr.y)*(.49+.69*split.y)*(1.-.114*k);
        vec2 ori=vec2(abs(rx),y-start);
        vec2 branch=vec2(.61-.34*bud.y,.58-.19*pr.z+.16*reach+.12*split.z)*len;
        float off=bSegment(ori,vec2(0.),branch);
        float a=bCoverage(off-(.00024+.00036*(1.-reach)),w.pixel);
        spear=max(spear,a);
        float u=sat(dot(ori,branch)/max(.000001,dot(branch,branch)));
        float crossDist=ori.x*branch.y-ori.y*branch.x;
        float normal=crossDist/max(.0001,length(branch));
        float lateral=bDiv(u*len+abs(normal)*.39,.00231+.00166*pr.y);
        float barb=bSoft(lateral,.00029,w.pixel);
        float taper=(1.-smoothstep(.0006,.008*split.z+.001,abs(normal)))*sin(PI*u);
        frond=max(frond,barb*taper);
      }
      float tip=sat(main+spear*.91+frond*.89)*bFade(w.pixel,.0081);
      float feather=exp(-abs(rx)*118.)*(1.-smoothstep(.56,1.,reach));
      white=tip*(.46+.54*bud.y);
      return sat(white+.33*feather)*bFade(w.pixel,.069);
    }
    float fern(Glaze w,out float white) {
      // Wind and furnace gradients govern deposition, not cell boundaries.
      float cove=bBand(w.p*vec2(23.,17.)+w.key,w.pixel*23.);
      float granules=bBand(w.p*vec2(419.,378.)+w.key*7.,w.pixel*419.);
      float cloudy=bBand(w.p*vec2(109.,122.)+11.7*w.key,w.pixel*122.);
      float cold=w.d+.018*cove+.009*cloudy;
      float altitude=1.-smoothstep(.003,.078,cold);
      float dust=smoothstep(.26,.79,.52*altitude+.19*cloudy+.27*granules);
      float crystalline=0.;
      white=0.;
      if(w.pixel<.026&&w.d<.143) for(int e=0;e<2;e++) {
        if(!bAdd(23)&&((e==0)!=(w.edge.x<w.edge.y))) continue;
        if(w.edge[e]>.143) continue;
        for(int i=-1;i<=1;i++) {
          if(!bAdd(23)&&i!=0) continue;
          float glint;
          float dendrite=fernTrunk(w,e==0,float(i),w.edge[e],glint);
          white=max(white,glint);
          crystalline=max(crystalline,dendrite);
        }
      }
      bRead(23,vec3(crystalline,altitude*.51,white+.7*dust));
      float paint=altitude*(.14+.084*cove)+dust*.52+crystalline;
      return sat(paint)*bFade(w.pixel,.094);
    }
    float droplets(Glaze w,out vec2 lens) {
      vec2 cell=vec2(.0068,.0083);
      vec2 id=floor(w.p/cell);
      vec3 bead=bScatter(id,w.key);
      vec2 p=(fract(w.p/cell)-.5-.56*(bead.xy-.5))*cell;
      float radius=.00036+.00131*bead.z;
      p.y*=.81;
      float cover=bCoverage(length(p)-radius,w.pixel)*bFade(w.pixel,.0071);
      float wisps=bBand(w.p*vec2(72.,56.)+w.key,w.pixel*72.);
      float band=1.-smoothstep(.002,.084,w.p.y+w.dims.y*.5+.018*wisps);
      float vertical=w.p.y+.5*w.dims.y;
      float row=floor(w.p.x/.059);
      vec3 flow=bScatter(vec2(row,41.92),w.key);
      float trail=.093+.148*flow.z;
      float y=vertical-.026-.118*flow.x;
      float wander=bBand(vec2(flow.z*123.,w.p.y*42.),w.pixel*42.);
      float center=(row+.5+.61*(flow.y-.5))*.059+.00176*wander;
      float x=w.p.x-center;
      float pen=bSoft(x,.0013+.0014*flow.x,w.pixel)*smoothstep(.0,.007,y)*
        (1.-smoothstep(.007,trail,y));
      float clarity=pen*bFade(w.pixel,.015)*step(.448,flow.z);
      float drop=bCoverage(length(vec2(x,y*.71))-(.0019+.00137*flow.y),w.pixel)*
        bFade(w.pixel,.014)*step(.448,flow.z);
      bRead(24,vec3(drop,clarity,band));
      lens=(p/radius)*cover*band;
      if(bAdd(24)) {
        lens=mix(lens,vec2(x,y)*298.,drop);
        band=band*(1.-.79*clarity)+.38*drop;
      }
      // The lower bar is colder than the room. The warm return above its
      // leading edge desiccates the wet surface in thin, asymmetric curls.
      float cellNo=floor(w.p.x/.067);
      vec3 rise=bScatter(vec2(cellNo,3.),w.key);
      float horizontal=w.p.x-.067*(cellNo+.47+.23*(rise.x-.31));
      float height=.031+.075*rise.y;
      float t=vertical/height;
      float twist=.011*sin(5.*t+TAU*rise.z)+.0038*sin(11.*t+.75*rise.z);
      float drift=.016*t*(rise.x-.5);
      float offset=horizontal-twist-drift;
      float dry=bSoft(offset,.0023+.0039*rise.x,w.pixel);
      float margin=bSoft(abs(offset)-.0068,.0019,w.pixel);
      float taper=smoothstep(.03,.21,t)*(1.-smoothstep(.67,1.1,t));
      vec2 plume=vec2(dry,margin)*taper*bFade(w.pixel,.044)*(.31+.69*rise.z);
      if(bAdd(34)) {
        band*=1.-.67*plume.x+.34*plume.y;
        lens*=1.-.84*plume.x;
      }
      bRead(34,vec3(plume,.074*band));
      return band*(.58+.28*wisps+.41*cover);
    }
  `;
  const panes=/* glsl */`
    // The cut perimeter of the 11 mm slab remains visible behind failed putty.
    if(abs(s.Ng.y)>.6||vCut.z<.8) {
      s.emissive=vec3(.063,.071,.053);
      return;
    }
    Glaze w=paneGeometry(P,s.Ng);
    Apartment A=throughPane(w,s.Ng,V);
    float energy=bAdd(1)?A.heat:.2;
    vec3 lampTint=mix(vec3(.973,.86,.728),vec3(1.,1.,1.09),A.rnd.x);
    // The occupied rooms have a second source overhead. As a mantle is
    // turned down the tungsten contribution falls first, leaving redder
    // light from the stove. These live in the apartments, not camera space.
    float lit=smoothstep(.423,.847,energy);
    vec3 overhead=mix(vec3(.81,.974,.863),vec3(1.456,1.682,1.046),lit);
    // Correct the common furnace spectrum by the colour of the source
    // shade. This changes illumination in the room, not reflections of
    // outside air, putty or frost growing over the pane.
    vec3 envelope=linearRGB(vInk)/linearRGB(vec3(255.,214.,147.)/255.);
    if(bAdd(1)) lampTint*=overhead*envelope;
    bRead(1,vec3(A.heat,.51*A.heat,.126*A.heat)*envelope);
    InteriorHit h=interiorShell(A);
    bRead(2,h.dye);
    if(!bAdd(2)) h.dye=vec3(1.07,.528,.164);
    if(bAdd(3)) furnish(h,A);
    bRead(3,h.tag==3?h.dye*3.:vec3(.0));
    if(A.dressing==3.) {
      if(bAdd(35)) opalPendant(h,A);
    } else if(bAdd(4)) tableLamp(h,A);
    bRead(4,h.tag==4?h.dye:vec3(.0));
    if(bAdd(5)) shelfObjects(h,A);
    bRead(5,h.tag==5?h.dye*4.:vec3(.0));
    float opaque=.0;
    vec3 curtainColor=vec3(0.);
    if(bAdd(6)) curtainColor=drape(A,h,opaque);
    bRead(6,curtainColor*opaque);
    vec2 reveal=max(A.opening*.5-abs(w.inner),vec2(0.));
    float shade=smoothstep(.0,.066,min(reveal.x,reveal.y));
    float grate=.76+.24*smoothstep(.0,.029,w.d);
    if(bAdd(7)) h.dye*=grate*(.81+.19*shade);
    bRead(7,vec3((1.-grate*shade)));
    float chalky=bBand(w.p*173.+w.key,w.pixel*173.);
    float mastic=bCoverage(w.d-.0046-.0017*chalky,w.pixel);
    bRead(8,vec3(mastic,.879*mastic,.562*mastic));
    float angle=sat(dot(w.normal,V));
    float R=crownFresnel(angle);
    float transmitted=1.-R;
    float total=R*(1.+transmitted*transmitted);
    vec3 stain=exp(-vec3(1.27,.27,1.42)*vDims.z/max(.71,angle));
    float refractedCos=sqrt(max(.0,1.-(1.-angle*angle)/sq(1.518)));
    float thickened=1.-smoothstep(.001,.033+.009*chalky,w.d);
    float drawn=vDims.z+.0071*thickened;
    float depth=drawn/max(.3,refractedCos);
    vec3 ferric=exp(-vec3(5.1,.574,3.25)*depth*(.47+.68*thickened+.51*R));
    if(bAdd(31)) stain*=ferric;
    bRead(31,vec3((1.-ferric.r)*5.,thickened,(1.-ferric.b)*5.));
    float diffuse=.74+.26*exp(-dot(w.inner,w.inner)*1.3);
    // The room contains broad luminous plaster behind the local objects.
    vec3 hearth=h.dye*vec3(1.51,1.408,1.338);
    vec3 scatter=vec3(.17,.087,.027)*(.64+.36*shade);
    vec3 col=(hearth*diffuse+scatter)*lampTint*energy;
    vec3 fire=vec3(1.21,.514,.18)*(1.-shade)*sat(dot(s.Ng,V))*energy*overhead;
    if(bAdd(21)) col+=fire*.132;
    bRead(21,fire);
    if(bAdd(9)) col*=stain*(1.-total*.89);
    bRead(9,vec3(1.-R,R,.12+R*.7));
    bRead(10,vec3(w.distortion,abs(w.normal.xy)*18.));
    vec3 reflected=reflect(-V,w.normal);
    vec3 ghost=reflect(-V,s.Ng);
    vec3 reflectedRadiance=bSkyReflection(reflected,.025);
    vec3 innerReflection=bSkyReflection(ghost,.047);
    vec3 reflection=R*(reflectedRadiance+innerReflection*transmitted*transmitted*stain);
    if(bAdd(11)) col+=reflection;
    bRead(11,reflection*11.);
    vec3 scratches=scratchFlanks(w);
    vec3 paneU=normalize(cross(vec3(0.,1.,0.),s.Ng));
    vec3 paneV=cross(s.Ng,paneU);
    vec3 raked=normalize(w.normal+.41*(paneU*scratches.x+paneV*scratches.y));
    vec3 gouge=bSkyReflection(reflect(-V,raked),.149);
    float polished=crownFresnel(sat(dot(V,raked)));
    if(bAdd(32)) {
      col=mix(col,gouge+.11*vec3(.56,.811,1.),scratches.z*(.31+.61*polished));
    }
    bRead(32,vec3(abs(scratches.xy),scratches.z)*4.);
    float frostGlints=0.;
    float fronds=fern(w,frostGlints);
    vec3 frostTint=vec3(.258,.321,.386)+.32*sky(reflected,.34);
    if(bAdd(12)) {
      col=mix(col,vec3(.41,.32,.172)*energy*overhead+frostTint,fronds*.63);
      col+=frostGlints*.144*max(.0,dot(V,s.Ng))*vec3(.83,.913,1.);
    }
    bRead(12,vec3(fronds*.56,fronds,fronds+frostGlints));
    vec2 lens;
    float fog=droplets(w,lens);
    vec3 beaded=normalize(reflected+vec3(lens*.37,.0));
    vec3 dropletLight=bSkyReflection(beaded,.024)*length(lens);
    if(bAdd(13)) {
      col=mix(col,vec3(.77,.461,.202)*energy*overhead+.71*frostTint,fog*.411);
      col+=dropletLight*.162;
    }
    bRead(13,vec3(fog,abs(lens)));
    float bottom=w.p.y+w.dims.y*.5;
    float rim=1.-smoothstep(.003,.019+.008*chalky,bottom);
    if(bAdd(14)) col=mix(col,frostTint*.944+vec3(.056,.036,.01)*energy,rim*.627);
    bRead(14,vec3(rim));
    if(bAdd(8)) {
      vec3 putty=vec3(.082,.073,.052)*(1.+chalky*.29);
      col=mix(col,putty+energy*vec3(.107,.049,.017),mastic*.948);
    }
    s.emissive=max(vec3(.001),col);
  `;
  Built.glazing=()=>Built.stock({
    name:'Six lights / blown glass and occupied interiors',
    study:'window',cast:false,unlit:true,
    fragmentPars:Built.prelude+room+optics,surface:panes
  });
})();
