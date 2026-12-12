// Painted pine, cut stock and uncoated rails.
//  1 Separate board dimensions and seed; 2 bevel and reveal shadow; 3 battens;
//  4 longitudinal growth, 5 knot eyes and bent latewood, 6 nails and weeping
//  oxide, 7 drawn brush ridges and film build, 8 checking and peeled primer,
//  9 upper-wall bleaching, 10 rain beneath projections, 11 wet splash and algae,
//  12 hoar frost, 13 snow lodged in seams, 14 warm leakage at casings, 15 batch
//  colour differences, 16 independent limewash wear on white corner and sill
//  boards. 17 shellac stain and buried eyes; 18 resin bleed; 19 torn fibre;
// 20 crushed grain; 21 lost pins; 22 buried crowns and glints; 23 loaded brush
// stops; 24 water wicking into end grain; 25 open-bank return; 26 door varnish.
// 27 Aged sap ring; 28 spiral runout; 29 mineral ribbons; 30 splinter fins;
// 31 chipped fastener sockets; 32 curling paint and its contact shadow;
// 33 branching mildew; 34 light at panel stops; 35 latch and mitten scuffs;
// 36 cold slot shading under a projecting sill; 37 zinc bloom in the brush
// grooves; 38 marine snow's blue return into exposed, white pigment;
// 39 cross-grain saw hollows and exposed vessels on rough and painted stock.
// All stock is modelled in 42_joinery and 51_cladding.
(() => {
  const pine=/* glsl */`
    struct StockFace {
      vec3 p;
      vec3 sawn;
      vec2 cheeks;
      vec3 size;
      vec3 q;
      float stamp;
      float wear;
      float px;
      float edge;
      float end;
      float root;
      float nearPane;
      float trim;
      float batten;
      float bare;
      float isBoard;
    };
    StockFace pineFace(vec3 P) {
      StockFace f;
      vec3 size=vDims.xyz;
      // The longitudinal axis is a property of the stock, not world-up. At a
      // scarf joint the radial rings turn naturally onto the cut end.
      if(size.y>=size.x && size.y>=size.z) {
        f.size=size;
        f.q=vCut;
        if(size.x<size.z*.62) { f.size=size.zyx; f.q=vCut.zyx; }
      } else if(size.x>=size.z) {
        f.size=size.yxz;
        f.q=vCut.yxz;
        if(size.z>size.y) { f.size=size.zxy; f.q=vCut.zxy; }
      } else {
        f.size=size.xzy;
        f.q=vCut.xzy;
        if(size.y>size.x) { f.size=size.yzx; f.q=vCut.yzx; }
      }
      f.p=f.q*f.size*.5;
      f.stamp=vDims.w;
      f.wear=clamp(vMark.y,.023,1.25);
      f.px=bMetres(P);
      f.edge=max(0.,.5*f.size.x-abs(f.p.x));
      f.end=max(0.,.5*f.size.y-abs(f.p.y));
      f.root=P.y-vMark.z;
      f.nearPane=clamp(-vMark.w,0.,1.6);
      f.trim=1.-step(.6,min(min(abs(vMark.x-3.),abs(vMark.x-4.)),abs(vMark.x-8.)));
      f.batten=1.-step(.4,abs(vMark.x-2.));
      f.bare=step(8.65,vMark.x);
      f.isBoard=1.-step(2.45,vMark.x);
      // The outer coat is put on after sawing. Continue the axial figure
      // through the whole billet, but give the brush a second tangent on
      // narrow edges and cut ends. Otherwise paint cracks and minute checks
      // project as continuous stripes across every end face of a deep sill.
      // Work in the cut frame, not world axes or perturbed shading normals.
      f.sawn=f.p;
      vec3 plane=abs(cross(dFdx(f.sawn),dFdy(f.sawn)));
      vec3 faces=plane/max(1.e-15,dot(plane,vec3(1.)));
      f.cheeks=faces.xy;
      float oblique=dot(f.cheeks,vec2(1.));
      f.p.xy=f.sawn.xy*(1.-oblique)+f.sawn.zy*f.cheeks.x+f.sawn.xz*f.cheeks.y;
      float sideEdge=.5*f.size.z-abs(f.sawn.z);
      f.edge=mix(f.edge,max(0.,sideEdge),f.cheeks.x);
      return f;
    }
    struct CutFibre {
      float growth;
      float veins;
      float pit;
      float heart;
      float shake;
      float endgrain;
      float relief;
      vec2 fibre;
      vec2 pitch;
      float shell;
      float torn;
      float crush;
      float collar;
      float helix;
      vec2 mineral;
      vec2 splinter;
      vec3 kerf;
    };
    CutFibre cutFibre(StockFace f) {
      CutFibre k;
      vec3 ticket=bScatter(vec2(f.stamp,53.),1.31);
      vec3 p=f.p;
      // Pitch knots grow off a branch axis. The adjoining radial bands
      // accelerate around the swollen centre and compress on the far side.
      float interval=.49+1.03*ticket.y;
      float row=floor(p.y/interval+ticket.x);
      vec3 key=bScatter(vec2(f.stamp,row),8.5);
      vec2 origin=vec2((key.x-.5)*.84*f.size.x,
        interval*(row+.24+.52*key.y-ticket.x));
      float radius=(.0059+.0183*key.z)*mix(.53,1.,1.-f.batten);
      vec2 delta=p.xy-origin;
      delta.x+=delta.y*(key.z-.42)*.6;
      float ratio=.49+.26*ticket.z;
      vec2 eye=delta*vec2(1.,ratio);
      float r=length(eye);
      float reach=smoothstep(.252,.459,key.x+ticket.y*.33);
      float bend=radius*reach*exp(-r/(radius*1.42))*1.38;
      float knotWave=1.+.237*noise2(eye*69.+f.stamp)+
        .115*bBand(delta*vec2(216.,101.)+key.xy*19.,f.px*216.);
      float core=bCoverage(r*knotWave-radius*.83,f.px);
      float rim=bSoft(r*knotWave-radius*.96,.00174,f.px);
      k.heart=reach*(.79*core+.56*rim)*bFade(f.px,radius*3.);
      float knotCrack=abs(delta.x-.00083*sin(delta.y*164.+f.stamp));
      k.shake=reach*bCoverage(knotCrack-.00075,f.px)*
        (1.-smoothstep(radius*.85,radius*2.97,r))*bFade(f.px,.010);
      float wavering=bBand(vec2(p.x*8.7,p.y*2.1)+ticket.xy*70.,f.px*8.7);
      float warp=bend*delta.x/max(.003,r)+.0039*wavering;
      // Drying opens a fissure; fibres jam against its banks at an angle.
      float neck=reach*exp(-r/(radius*1.47));
      float stress=neck*(1.-smoothstep(.001,.009,abs(delta.x+.007*wavering)));
      float kink=stress*.0026*sign(delta.x)*(1.+.49*wavering);
      if(bAdd(20)) warp+=kink;
      float centreX=(ticket.z-.54)*.35, centreZ=.081+.28*ticket.x;
      // A twisting stem: the old pith winds past this face and back. Use the
      // actual z coordinate as well so the drift continues around an arris.
      float runPhase=f.sawn.y*(1.61+ticket.z*2.07)+TAU*ticket.y;
      float spiral=.019*sin(runPhase)+.0056*sin(2.07*runPhase+.53*ticket.x);
      vec2 span=vec2(f.sawn.x+warp-centreX,f.sawn.z+centreZ);
      vec2 pith=.0031*vec2(cos(runPhase-.47),sin(runPhase*.887));
      vec2 spiralOffset=vec2(span.y*spiral,-span.x*spiral*.724)+pith;
      k.helix=spiralOffset.x;
      vec2 radiusVector=span;
      if(bAdd(28)) {
        radiusVector+=spiralOffset;
        warp+=mix(spiralOffset.x,spiralOffset.y,f.cheeks.x);
      }
      float width=.0025+.00373*ticket.y;
      float ring=length(radiusVector)/width;
      ring+=.43*bBand(p.xy*vec2(15.,2.8)+f.stamp,f.px*15.);
      float late=bWave(ring);
      float early=bWave(ring*.438+ticket.z);
      float line=.46+.35*late+.19*early;
      float crossCut=smoothstep(.96,.999,abs(f.q.y));
      // A saw skips periodically across harder latewood, stripping the
      // porous bands in between. The last wet coat sinks into the open
      // ends of tracheids there. Distinct fields for tool tracks, pores
      // and the longer streak left as the plane exits the narrow arris.
      vec2 face=f.sawn.xz;
      float arc=face.y+face.x*(ticket.x-.41)*.267+.171*sq(face.x);
      float stroke=bWave(arc*438.+.13*late+.079*wavering);
      float grain=bBand(face*1163.+ticket.xy*19.91,1163.*f.px);
      float open=smoothstep(.086,.71,grain-.43*late)*bFade(f.px,.0029);
      vec2 flank=f.sawn.zy+vec2(.00137*late,.0);
      float planeMark=bBand(flank*vec2(313.,13.)+f.stamp,313.*f.px);
      float skid=smoothstep(.16,.671,planeMark-.31*late);
      k.kerf=vec3(f.cheeks.y*stroke,f.cheeks.y*open,f.cheeks.x*skid);
      vec2 strands=vec2(p.x+warp,p.y);
      float broad=bBand(strands*vec2(87.,1.41)+f.stamp,f.px*87.);
      float fine=bBand(strands*vec2(542.,4.7)+f.stamp,f.px*542.);
      float rays=bBand(strands*vec2(1048.,74.)+f.stamp,f.px*1048.);
      k.pitch=vec2(p.x-origin.x,p.y-origin.y);
      k.crush=stress*(.69+.31*late);
      k.shell=reach*exp(-sq(r/(radius*1.41)))*(.89+.11*late);
      float bark=r*knotWave-radius*(1.393+.109*early);
      float lost=1.-smoothstep(-.71,.7,fine-.311*late);
      k.collar=reach*lost*bSoft(bark,.0012+.098*radius,f.px)*bFade(f.px,4.*radius);
      // Broad pigment in adjacent vessels, with a sharply feathered margin
      // where iron salts have displaced the earlywood.
      vec2 veinAt=strands*vec2(19.8,1.87)+vec2(9.1,21.49)*ticket.x;
      float cloud=bBand(veinAt+vec2(1.41*wavering,0.),f.px*20.);
      float fog=bBand(veinAt*vec2(2.61,.61)+.413*late,f.px*52.);
      float loading=.62*cloud+.27*fog+.16*broad;
      k.mineral=vec2(smoothstep(.111,.688,loading),smoothstep(.271,.629,-loading));
      // A splinter is anchored at the close of the growing season. Its
      // oblique root is broad; the free end is dry, thin and casts a shade.
      vec2 splitCell=vec2(strands.x/.0033,strands.y/.073);
      vec3 sliver=bScatter(floor(splitCell),f.stamp+74.31);
      vec2 tip=fract(splitCell)-vec2(.5,.13);
      float twig=tip.x-(sliver.x-.5)*.78*tip.y;
      float thickness=.149*(1.-smoothstep(.01,.714,tip.y));
      float tipShape=smoothstep(.0,.12,tip.y)*(1.-smoothstep(.56,.81,tip.y));
      float spine=tipShape*smoothstep(.226,.871,late+.41*fine);
      float caught=spine*smoothstep(.36,.97,sliver.z)*bFade(f.px,.006);
      float shadow=bSoft(twig+.199,.142,f.px/.0033);
      k.splinter=vec2(bSoft(twig,thickness,f.px/.0033),shadow)*caught;
      float runout=smoothstep(-radius,.003,delta.x*(key.z>.5?1.:-1.));
      float comb=bBand(strands*vec2(748.,42.)+ticket.zy*26.,f.px*748.);
      float split=smoothstep(.114,.737,comb-.46*fine+.32*late);
      k.torn=neck*1.68*runout*split*(1.-.54*core);
      k.growth=line-.46;
      k.veins=.53*broad+.33*fine+.14*rays;
      k.pit=smoothstep(.51,.79,-fine-.37*rays);
      k.endgrain=crossCut*(.45+.55*late);
      k.relief=.00028*k.growth+.00039*k.veins-.00011*k.pit-.00037*k.heart;
      k.fibre=strands;
      return k;
    }
    struct HardwareSpot {
      float oxide;
      float iron;
      float dimple;
      float slit;
      float drip;
      float welt;
      float hole;
      float exposed;
      float crown;
      float fracture;
      float primer;
    };
    HardwareSpot hardwareSpot(StockFace f) {
      HardwareSpot a;
      vec3 billet=bScatter(vec2(f.stamp,1.97),47.21);
      float space=(f.trim>.5?.495:.742)*(.974+.071*billet.g);
      float phase=(billet.r-.5)*(f.isBoard>.5?.12:.55);
      float row=floor(f.p.y/space+.5+phase);
      vec3 ran=bScatter(vec2(f.stamp,row),41.);
      float lane=step(.093,f.size.x);
      float side=sign(f.p.x);
      float x=(lane*.64*side+(.5-ran.x)*.08)*.5*f.size.x;
      vec2 p=f.p.xy-vec2(x,(row-phase)*space+(ran.y-.4)*.052);
      float enabled=step(.031,f.size.x)*step(.141,f.size.y)*(1.-step(9.55,vMark.x));
      enabled*=step(.83,abs(f.q.z));
      float r=.00262+ran.z*.00102;
      float d=length(p);
      float fine=bFade(f.px,.018);
      vec3 history=bScatter(vec2(f.stamp+12.5,row+.44*side*lane),7.15);
      float gone=step(.936-.127*f.wear,history.x)*f.isBoard;
      if(bAdd(21)) enabled*=step(.077+.29*f.trim+.16*(1.-f.batten)*f.isBoard,history.y);
      a.iron=bCoverage(d-r,f.px)*enabled*fine;
      a.hole=a.iron*gone;
      a.exposed=smoothstep(.36,.99,history.z+.49*f.wear);
      a.crown=sqrt(max(0.,1.-sq(d/r)))*a.iron;
      if(bAdd(21)) a.iron*=1.-gone;
      a.dimple=(1.-smoothstep(r,r+.0048,d))*enabled*bFade(f.px,.031);
      a.welt=bSoft(d-r*1.33,.00083,f.px)*enabled*fine;
      float angle=ran.y*PI;
      a.slit=bSoft(dot(p,vec2(cos(angle),sin(angle))),.00042,f.px)*
        a.iron*step(.63,ran.x);
      float pepper=bBand(p*141.+f.stamp,f.px*141.);
      vec2 tool=vec2(cos(angle),sin(angle));
      float rimAt=d-r*(1.59+.331*pepper+.13*bWave(dot(p,tool)*414.));
      float crescent=smoothstep(-.003,.003,dot(p,tool)-.0011*pepper);
      float chip=crescent*enabled*fine*smoothstep(.124,.684,history.x+.3*f.wear);
      a.fracture=bCoverage(rimAt-.00021,f.px)*chip*(1.-a.iron);
      a.primer=bSoft(rimAt-.0004,.00059,f.px)*chip;
      a.oxide=enabled*(1.-smoothstep(r*.66,.016,d+.005*pepper))*(1.-a.iron);
      float down=max(0.,-p.y),span=.054+ran.z*.16;
      float dd=p.x+.0025*bBand(vec2(down*27.,f.stamp),f.px*27.);
      float feather=1.-smoothstep(.0015,.008+f.px,abs(dd)+.028*down);
      float bloom=1.-smoothstep(.025,span,down);
      a.drip=enabled*smoothstep(.001,.017,-p.y)*feather*bloom*bFade(f.px,.044);
      float fresh=.16+.84*smoothstep(.28,1.,history.z+.41*f.wear);
      a.drip*=fresh*(.33+.69*f.wear);
      a.oxide*=bFade(f.px,.046)*(.14+.71*f.wear)*fresh;
      return a;
    }
    struct PaintFilm {
      float ridges;
      float cover;
      float thickness;
      float check;
      float blister;
      float flakes;
      float primer;
      float chalk;
      float height;
      vec2 curl;
    };
    PaintFilm paintFilm(StockFace f,CutFibre k) {
      PaintFilm paint;
      vec2 st=k.fibre;
      float seed=f.stamp;
      float coatDirection=.73*bBand(st*vec2(37.,3.5)+seed,f.px*37.);
      float strokePitch=.00274+.00132*hash12(vec2(f.stamp,3.));
      float trail=.324*bBand(st*vec2(129.,5.)+seed,f.px*129.);
      float bristles=bWave(st.x/strokePitch+coatDirection+trail);
      float lap=bBand(st*vec2(44.,2.96)+vec2(seed,15.),f.px*44.);
      float draw=bBand(st*vec2(370.,15.)+seed,f.px*370.);
      paint.ridges=(.174+.19*lap+.043*trail)*bristles+.50*draw+.25*lap;
      float wetEdge=.34*(1.-smoothstep(.001,.0078,f.edge));
      float oil=.6+.11*lap+.17*noise2(st*vec2(11.,4.33)+seed)+wetEdge;
      paint.thickness=clamp(oil+.086*draw,.4,1.3);
      // Long shrinkage checks cross shorter capillaries when a stiff second
      // coat splits. Derivatives grow the hairline before the pattern fades.
      vec2 phase=st*vec2(56.,12.7)+seed;
      float vein=bBand(phase*.47,f.px*27.);
      float shift=bBand(phase*1.74,f.px*97.);
      float fault=bBand(phase*vec2(.33,1.12)+13.3,f.px*18.);
      float longLine=bDiv(phase.x+.215*vein+.067*shift+.186*fault,1.)/56.;
      float crossLine=bDiv(phase.y+.25*vein+.154*shift+.33*fault,1.)/12.7;
      float open=smoothstep(.04,.53,vein*.87+k.veins*.39+lap*.28);
      float longitudinal=bSoft(longLine,.00034+.00041*f.wear,f.px)*bFade(f.px,.016);
      float transverse=bSoft(crossLine,.0003,f.px)*bFade(f.px,.021);
      paint.check=clamp((longitudinal+.72*transverse)*open*(.3+f.wear),0.,1.);
      float border=1.-smoothstep(.0014,.023,f.edge);
      float butt=1.-smoothstep(.0004,.079,f.end);
      float island=bBand(st*vec2(117.,53.)+vec2(9.,seed),f.px*117.);
      float crackle=bBand(st*vec2(361.,155.)+vec2(seed,49.),f.px*361.);
      float peels=.37*border+.524*butt+.30*vein+.17*island+.13*crackle;
      float wear=f.wear*(.74+.49*hash12(vec2(seed,13.)));
      paint.blister=smoothstep(.224,.61,peels+.18*wear)*bFade(f.px,.096);
      float dry=peels+wear*.39+paint.check*.13;
      paint.flakes=smoothstep(.773,.887,dry)*bFade(f.px,.087);
      paint.primer=(1.-smoothstep(.041,.105,abs(dry-.768)))*bFade(f.px,.038);
      // Estimate a metric distance to the torn film boundary. Do not let a
      // derivative across two pieces of stock grow a macroscopic ridge.
      float edgeScale=clamp(fwidth(dry)/max(.00001,f.px),7.3,89.);
      float toward=(dry-.776)/edgeScale;
      float curl=bSoft(toward+.000317,.00104,f.px);
      float occluded=bSoft(toward-.00131,.0017,f.px);
      float bridge=smoothstep(-.17,.41,vein+.3*island)*bFade(f.px,.019);
      paint.curl=vec2(curl,occluded)*bridge;
      paint.chalk=pow(max(0.,.44*lap+.27*vein+.29*island),2.);
      paint.cover=1.-paint.flakes;
      paint.height=.000086*paint.ridges+.00029*paint.thickness+
        .00063*paint.blister-.00094*paint.flakes-.00048*paint.check;
      return paint;
    }
    // Small beads of resin are clear at the apex, grey where bark particles
    // have settled. Flow follows a vessel until the next annual band is met.
    vec3 pitchFlow(StockFace f,CutFibre k) {
      vec3 run=bScatter(vec2(f.stamp,47.),5.12);
      float down=-k.pitch.y;
      float travel=.013+.109*run.z;
      float u=down/travel;
      float bend=bBand(vec2(f.stamp+1.,down*39.),f.px*39.);
      float path=k.pitch.x+.0024*bend+.008*(run.y-.5)*u;
      float root=bSoft(path,.00047+.00119*run.x,f.px);
      float tail=bCoverage(length(vec2(path,down-travel)*vec2(1.31,.78))-.0037,f.px);
      float bead=max(tail,root*smoothstep(-.02,.08,u)*(1.-smoothstep(.963,1.01,u)));
      float meniscus=bead*(.88+.12*clamp(bend,-1.,1.));
      float amber=exp(-sq(path/.0046))*(1.-smoothstep(.07,1.16,abs(u)));
      float flow=step(.427,run.x)*(f.bare+.41*(1.-f.bare))*bFade(f.px,.023);
      return vec3(bead,meniscus,amber)*flow;
    }
    vec2 strokeEnds(StockFace f,CutFibre k,PaintFilm paint) {
      vec3 lap=bScatter(vec2(f.stamp,915.),31.9);
      float l=.52+.54*lap.z;
      float lip=bBand(k.fibre*vec2(16.,4.)+f.stamp,f.px*16.);
      float tooth=bBand(k.fibre*vec2(146.,12.)+f.stamp,f.px*146.);
      float line=bDiv(f.p.y+.018*lip+.0043*tooth+lap.x*l,l);
      float stop=bSoft(line,.00128+.00062*tooth,f.px);
      stop*=smoothstep(-.39,.17,lip-.32*tooth)*paint.cover*bFade(f.px,.023);
      float draw=smoothstep(-.03,-.006,line)*(1.-smoothstep(-.005,.003,line));
      return vec2(stop,draw*(.33+.27*lip));
    }
    float endVessels(StockFace f,CutFibre k,PaintFilm paint) {
      float height=.012+.035*sat(.5+.67*k.veins+.43*k.growth);
      float wick=1.-smoothstep(.0,height,f.end);
      float seal=mix(paint.cover,0.,f.bare);
      return wick*(1.-.63*seal)*(.58+.42*sat(k.growth+.5));
    }
    vec2 mildew(StockFace f,float wash,float tide) {
      // The colonies grow sideways from thaw paths. New shoots are lifted
      // off the main thread, with a second generation of tiny dark spores.
      vec2 p=vec2(f.p.x,f.root);
      vec2 scale=vec2(.047,.064);
      vec2 zone=p/scale;
      vec3 live=bScatter(floor(zone),f.stamp+18.3);
      vec2 q=(fract(zone)-vec2(.5,.31+.38*live.y))*scale;
      float side=sign(q.x);
      float run=abs(q.x);
      float wave=.0017*bWave(run*47.+TAU*live.x)+.00063*bWave(q.x*173.+live.z);
      float axis=q.y-.263*side*q.x-.11*run-wave;
      float arm=bDiv(run+.011*live.x,.0077);
      float seed=step(.21,live.x);
      float a=bSoft(axis,.00081,f.px)*(1.-smoothstep(.008,.021,run));
      float b=bSoft(arm-.49*axis,.00039,f.px)*(1.-smoothstep(.001,.006,abs(axis)));
      float spores=bSoft(length(vec2(arm,abs(axis)-.0037)),.00086,f.px);
      float viable=(1.-smoothstep(.72,1.74,f.root))*(.19+.81*wash);
      viable*=sat(.63+tide)*bFade(f.px,.013)*seed;
      return vec2(a+.64*b,spores)*viable;
    }
    vec2 wearAtLatch(StockFace f) {
      // A swinging ring of keys scores arcs below the brass cylinder. Hand
      // marks on the broad middle cross rail are parallel to its long grain.
      float keeper=1.-step(.035,abs(vMark.x-5.16));
      float rail=1.-step(.035,abs(vMark.x-5.23));
      vec2 p=vec2(f.p.x+.0065,f.root-.927);
      float angle=atan(p.x,-p.y);
      float radius=length(p);
      float abrasion=0.;
      for(int i=0;i<6;i++) {
        vec3 r=bScatter(vec2(f.stamp,float(i)),83.2);
        float arc=.021+.094*r.x;
        float activeArc=1.-smoothstep(.147,.68,abs(angle-.47*(r.y-.5)));
        float scratch=bSoft(radius-arc,.00027+.00038*r.z,f.px);
        abrasion=max(abrasion,activeArc*scratch);
      }
      vec2 q=vec2(f.p.y-.181,f.p.x);
      float strip=bDiv(q.y+.00153*bWave(q.x*16.)+.047*q.x,.004);
      float yarn=1.-smoothstep(.0002,.00113+f.px,abs(strip));
      float film=exp(-dot(q*vec2(7.4,25.),q*vec2(7.4,25.)));
      float dragged=film*(.5+.5*bBand(q*vec2(79.,521.)+f.stamp,f.px*521.));
      return vec2(keeper*abrasion*bFade(f.px,.014),
                  rail*dragged*(.53+.47*yarn*bFade(f.px,.007)));
    }
    struct Exposure {
      float sun;
      float rain;
      float splash;
      float lichen;
      float ice;
      float halo;
      float snow;
      float frostSpark;
      float shade;
      vec2 hypha;
    };
    Exposure winterAge(StockFace f,vec3 P,vec3 N,vec3 V) {
      Exposure e;
      // Wash paths follow gravity on all faces. Vertical-board coordinates
      // determine their head; world height connects the wet line at a corner.
      vec2 run=vec2(f.p.x,P.y);
      float wide=bBand(run*vec2(17.1,1.65)+f.stamp,f.px*17.1);
      float medium=bBand(run*vec2(81.1,5.4)+f.stamp,f.px*81.1);
      float fine=bBand(run*vec2(249.,23.)+f.stamp,f.px*249.);
      float stain=.58*wide+.28*medium+.14*fine;
      float uphill=sat(.5+.5*dot(-N,normalize(vec3(.64,.2,-.74))));
      e.sun=smoothstep(.81,6.96,f.root+.7*wide)*(.33+.67*uphill);
      float underSill=smoothstep(1.35,1.62,vMark.w);
      float below=1.-smoothstep(.065,.85,(1.-f.q.y)*f.size.y*.5);
      float wet=smoothstep(-.17,.43,stain);
      e.rain=wet*(.17+.42*underSill+.22*below+.19*uphill);
      vec2 bank=vec2(P.x*.88+P.z*.81,P.y);
      float tide=bBand(bank*vec2(6.7,5.5),f.px*6.7);
      float band=f.root+.151*tide+.043*medium;
      e.splash=(1.-smoothstep(.219,1.005,band))*(.47+.28*wet+.25*uphill);
      e.lichen=e.splash*smoothstep(.01,.57,.7*tide+.4*wide+.43*medium);
      e.hypha=mildew(f,wet,tide);
      float belowTop=(1.-f.q.y)*f.size.y*.5;
      float overhang=.179;
      float ratio=overhang*inversesqrt(sq(overhang)+sq(belowTop));
      float slots=1.-smoothstep(.002,.028,f.edge);
      e.shade=ratio*underSill*f.isBoard*(.42+.58*slots)*(1.-.59*f.batten);
      float lip=1.-smoothstep(.0014,.0137,f.edge);
      float veil=.21+.33*wide+.27*medium+.19*fine;
      float localCold=sat(.41*lip+.39*(1.-smoothstep(.22,1.09,band))+
                         .23*sat(N.y)+.25*(1.-uphill)-.35*f.nearPane);
      float coarse=.51*veil+.75*localCold;
      e.ice=smoothstep(.52,.84,coarse)*(.73+.27*uphill);
      vec2 frostP=f.p.xy*229.;
      vec2 cell=floor(frostP);
      vec3 crystal=bScatter(cell,f.stamp+28.7);
      vec2 loc=fract(frostP)-.5;
      vec3 normal=normalize(N+vec3(crystal.xy-.5,crystal.z-.5)*.41);
      float glint=pow(max(0.,dot(normal,normalize(V+uMoon))),64.);
      float edge=bCoverage(abs(loc.x+loc.y*.56)-.116,f.px*229.);
      float rind=e.ice*(.43+.57*edge*bFade(f.px,.0094));
      e.frostSpark=rind*(.24+.76*glint)*(.49+.51*crystal.z)*bFade(f.px,.009);
      e.halo=rind*max(0.,1.-dot(N,V));
      float crack=smoothstep(.29,.84,.66*lip+.4*wet+.37*veil);
      e.snow=clamp(crack*(.048+.39*localCold)+sat(N.y)*localCold*.47,0.,.81);
      return e;
    }
  `;
  const boards=/* glsl */`
    StockFace f=pineFace(P);
    CutFibre k=cutFibre(f);
    PaintFilm coat=paintFilm(f,k);
    HardwareSpot fastener=hardwareSpot(f);
    Exposure climate=winterAge(f,P,s.Ng,V);
    vec3 run=bScatter(vec2(f.stamp,317.),5.);
    vec3 film=linearRGB(vInk);
    vec3 spruce=vec3(.222,.148,.091)*(1.+.094*(run.r-.5));
    float visible=1.-f.bare;
    float build=.0;
    s.albedo=bAdd(1)?film:vec3(.22);
    bRead(1,vec3(fract(f.stamp),fract(f.stamp*.751),fract(f.stamp*.483)));
    float gap=(1.-smoothstep(.0004,.0085+f.px*.38,f.edge))*f.isBoard;
    float cut=1.-smoothstep(0.,.019,f.end);
    if(bAdd(2)) {
      s.ao*=1.-.31*gap-.16*cut;
      s.albedo*=1.-gap*.13;
    }
    bRead(2,vec3(gap+.52*cut));
    if(bAdd(3)) {
      s.albedo*=1.+.067*f.batten;
      s.ao*=1.-.091*f.batten*cut;
    }
    bRead(3,vec3(f.batten,.53*f.batten,.21*f.batten));
    if(bAdd(4)) {
      float textureAmount=mix(1.,.213,visible);
      float grain=textureAmount*(.39*k.growth+.48*k.veins-.32*k.pit);
      s.albedo*=clamp(1.+grain-.11*k.endgrain,.59,1.47);
      build+=k.relief*(.221+.779*f.bare);
    }
    bRead(4,vec3(.36+.61*k.growth+.37*k.veins-.39*k.pit));
    float buried=visible*coat.cover*smoothstep(.16,.84,coat.thickness+.22-.41*f.wear);
    if(bAdd(5)) {
      float eye=sat(k.heart*.77+k.shake)*(bAdd(17)?1.-.86*buried:1.);
      s.albedo=mix(s.albedo,s.albedo*vec3(.42,.31,.22),eye);
      build-=.00032*k.shake*(bAdd(17)?1.-.69*buried:1.);
    }
    bRead(5,vec3(k.heart+k.shake,.41*k.heart,.22*k.heart));
    float showing=fastener.iron*(bAdd(22)?1.-(1.-fastener.exposed)*buried:1.);
    if(bAdd(6)) {
      float oxide=sat(.92*fastener.oxide+.68*fastener.drip);
      s.albedo=mix(s.albedo,vec3(.162,.051,.011),oxide);
      s.albedo=mix(s.albedo,vec3(.251,.227,.193)*(1.-.76*fastener.slit),showing);
      build+=.00067*fastener.iron+.00023*fastener.welt-.00054*fastener.dimple;
      s.metal=showing*.79;
    }
    bRead(6,vec3(fastener.oxide+fastener.drip,fastener.iron,fastener.dimple));
    if(bAdd(7)) {
      s.albedo*=1.+visible*(.057*coat.ridges+.085*(coat.thickness-.8));
      build+=visible*coat.height;
    }
    bRead(7,vec3(.38+.32*coat.ridges,coat.thickness*.53,.23+.32*coat.ridges));
    if(bAdd(8)) {
      vec3 revealed=mix(spruce,vec3(.196,.173,.152),.67+climate.rain*.2);
      revealed*=1.+.33*k.veins+.16*k.growth-.21*k.heart;
      float face=visible*(1.-fastener.iron);
      s.albedo=mix(s.albedo,vec3(.45,.352,.252),face*coat.primer*.43);
      s.albedo=mix(s.albedo,revealed,face*coat.flakes);
      s.albedo*=1.-face*coat.check*.49;
      s.ao*=1.-.28*coat.check*face;
    }
    bRead(8,vec3(coat.flakes+coat.check,coat.primer*.72,coat.blister*.81));
    if(bAdd(9)) {
      float chalk=climate.sun*(.081+f.wear*.147)+coat.chalk*.22;
      vec3 bleach=film*.935+vec3(.092,.076,.056);
      s.albedo=mix(s.albedo,bleach,chalk*visible);
    }
    bRead(9,vec3(climate.sun,.47*climate.sun,.21*climate.sun));
    if(bAdd(10)) {
      s.albedo*=1.-.18*climate.rain;
      s.F0+=.006*climate.rain;
    }
    bRead(10,vec3(climate.rain*.81,climate.rain*.9,climate.rain));
    if(bAdd(11)) {
      s.albedo*=1.-.32*climate.splash;
      s.albedo=mix(s.albedo,vec3(.041,.06,.021),climate.lichen*.56);
      build+=climate.lichen*.00064;
    }
    bRead(11,vec3(climate.splash*.21,climate.lichen,climate.splash));
    if(bAdd(12)) {
      s.albedo=mix(s.albedo,vec3(.554,.628,.674),.31*climate.ice);
      build+=climate.ice*.00078;
      s.emissive+=uSkyFill*(.133*climate.halo+.43*climate.frostSpark);
      s.trans+=climate.ice*.102;
    }
    bRead(12,vec3(climate.ice*.7,climate.ice,climate.ice+climate.frostSpark));
    if(bAdd(13)) {
      s.albedo=mix(s.albedo,vec3(.747,.813,.858),climate.snow);
      build+=.00117*climate.snow;
    }
    bRead(13,vec3(climate.snow*2.));
    float nearGap=max(1.-smoothstep(.007,.094,f.edge),1.-smoothstep(.02,.17,f.end));
    if(bAdd(14)) {
      float inset=1.-smoothstep(.0,.011,abs(f.p.z));
      float spill=.008+.025*nearGap+.041*inset;
      s.emissive+=vec3(1.,.479,.169)*f.nearPane*spill*
        (f.trim*.67+.33)*(1.-.64*climate.snow);
    }
    bRead(14,f.nearPane*vec3(1.,.44,.112)*(.34+.66*nearGap));
    vec3 hue=(run-.5)*vec3(.058,.047,.037);
    float batch=.912+.176*run.x;
    if(bAdd(15)) s.albedo*=vec3(batch)+hue;
    bRead(15,vec3(.42)+2.24*hue+1.86*(batch-1.));
    float arris=(.32*cut+.45*gap+.52*coat.blister)*f.trim;
    if(bAdd(16)) {
      s.albedo=mix(s.albedo,vec3(.338,.298,.247),.63*arris);
      s.albedo*=1.-.114*climate.rain*f.trim;
    }
    bRead(16,vec3(f.trim*.26+arris,f.trim*.44+arris*.48,f.trim*.67));
    float cured=visible*coat.cover*(1.-climate.snow);
    float moisture=sat(.36*climate.rain+.57*climate.splash);
    float shellac=k.shell*buried*.199;
    if(bAdd(17)) {
      s.albedo*=vec3(1.)-vec3(.41,.693,.916)*shellac;
      build-=.000058*shellac;
    }
    bRead(17,vec3(k.shell*buried,k.shell,buried*k.shake));
    vec3 amber=pitchFlow(f,k);
    if(bAdd(18)) {
      s.albedo=mix(s.albedo,vec3(.397,.191,.057),.67*amber.x+.19*amber.z);
      build+=.0015*amber.y;
    }
    bRead(18,vec3(amber.x+amber.z,amber.y,.41*amber.z)*2.);
    float feather=k.torn*(1.-.71*buried);
    if(bAdd(19)) {
      s.albedo*=1.-.44*feather;
      build-=feather*.000583;
    }
    bRead(19,vec3(k.torn*4.,feather*3.,k.torn*1.25));
    if(bAdd(20)) {
      s.albedo*=1.-.13*k.crush;
      build-=.00021*k.crush;
    }
    bRead(20,vec3(k.crush,k.crush*k.growth,k.crush*.57));
    if(bAdd(21)) {
      build-=.00248*fastener.hole;
      s.ao*=1.-.79*fastener.hole;
      s.albedo*=1.-.81*fastener.hole;
    }
    bRead(21,vec3(fastener.hole,fastener.dimple,.24*fastener.oxide));
    if(bAdd(22)) {
      build+=showing*(fastener.crown*.00139-.00024*fastener.slit);
      s.F0+=showing*.056;
    }
    bRead(22,vec3(showing,fastener.crown,fastener.iron-showing));
    vec2 bead=strokeEnds(f,k,coat)*visible;
    if(bAdd(23)) {
      s.albedo*=1.+.034*bead.x-.074*bead.y;
      build+=bead.x*.000436+bead.y*.00015;
    }
    bRead(23,vec3(bead,bead.x+bead.y));
    float capillary=endVessels(f,k,coat);
    if(bAdd(24)) {
      s.albedo*=1.-.39*capillary;
      moisture=sat(moisture+.54*capillary);
    }
    bRead(24,vec3(.48,.67,1.)*capillary*2.);
    // Approximate the hemisphere subtended by the snow. Open sides see the
    // broad blue sky in the bank. Returns fade under sheltered porch soffits.
    float viewBank=(1.-s.Ng.y)*.5;
    float exposed=.41+.59*sat(s.Ng.x*.67+.5);
    float openBank=viewBank*exposed*(.73+.27*exp(-max(.0,f.root)*.641))*(1.-gap*.8);
    if(bAdd(25))
      s.emissive+=vec3(.034,.071,.112)*openBank*s.albedo*s.ao;
    bRead(25,vec3(.41,.72,1.)*openBank);
    // Central hall doors are oiled and sheltered. vMark.w gives the measured
    // indirect term from the nearby lantern; the directional emitter, atlas
    // and power in the snow are untouched.
    float hall=1.-step(.4,abs(vMark.x-5.));
    float underLight=.63+.37*exp(-sq((f.root-1.64)/.636));
    float lacquer=hall*underLight*(1.-.43*coat.blister);
    if(bAdd(26)) {
      float shoulder=.87+.271*(1.-abs(dot(s.Ng,V)))+.153*cut;
      vec3 light=vec3(1.,.546,.207)*max(.0,vMark.w);
      s.emissive+=lacquer*s.albedo*shoulder*light;
      s.F0+=lacquer*.011;
    }
    bRead(26,vec3(1.,.54,.29)*lacquer);
    float duramen=k.collar*(1.-.57*buried);
    if(bAdd(27)) {
      s.albedo*=vec3(1.)-vec3(.183,.269,.387)*duramen;
      moisture*=1.-.83*duramen;
      build+=.00013*duramen;
    }
    bRead(27,vec3(1.,.61,.18)*k.collar);
    bRead(28,vec3(.47+29.*k.helix,.51+.47*k.growth,.48-31.*k.helix));
    float bareStock=max(f.bare,coat.flakes);
    float lean=bareStock+(1.-bareStock)*(.069+.17*(1.-buried));
    if(bAdd(29)) {
      s.albedo*=vec3(1.)-lean*(k.mineral.x*vec3(.18,.212,.237)+
        k.mineral.y*vec3(.195,.137,.084));
    }
    bRead(29,vec3(k.mineral.x,.34*k.mineral.x,k.mineral.y));
    vec2 shard=k.splinter*bareStock;
    if(bAdd(30)) {
      s.ao*=1.-.5*shard.y;
      s.albedo=mix(s.albedo,vec3(.362,.233,.133),.63*shard.x);
      build+=.00147*shard.x;
    }
    bRead(30,vec3(shard.x,shard.y,.63*shard.x)*2.6);
    float socket=fastener.fracture*(1.-f.bare);
    float lining=fastener.primer*(1.-f.bare);
    if(bAdd(31)) {
      s.albedo=mix(s.albedo,spruce,.74*socket);
      s.albedo=mix(s.albedo,vec3(.533,.398,.272),.69*lining);
      build+=.00049*lining-.00118*socket;
      s.ao*=1.-.34*socket;
    }
    bRead(31,vec3(socket,lining,.44*lining));
    vec2 peel=coat.curl*visible;
    if(bAdd(32)) {
      s.ao*=1.-.58*peel.y;
      s.albedo*=1.+.33*peel.x-.23*peel.y;
      build+=.00131*peel.x;
    }
    bRead(32,vec3(peel,.5*peel.x));
    if(bAdd(33)) {
      float mould=sat(.66*climate.hypha.x+.91*climate.hypha.y);
      s.albedo=mix(s.albedo,vec3(.034,.048,.011),mould);
      build+=.00048*climate.hypha.y;
    }
    bRead(33,vec3(climate.hypha.y,climate.hypha.x,.27*climate.hypha.x)*3.1);
    float nearStop=1.-smoothstep(.003,.061,min(f.edge,f.end));
    float centre=exp(-sq(f.p.x/max(.014,.33*f.size.x)));
    float rim=hall*nearStop*underLight;
    if(bAdd(34)) {
      float lamp=max(vMark.w,0.)*hall;
      float blend=.19*centre+.43*nearStop;
      float soften=.52+.41*underLight;
      s.emissive*=1.-.41*centre*hall;
      s.emissive+=lamp*soften*blend*vec3(.39,.133,.024);
      s.ao*=1.-.34*rim;
      s.F0+=.017*rim;
    }
    bRead(34,vec3(rim,.32*rim,centre*hall));
    vec2 rubbed=wearAtLatch(f);
    if(bAdd(35)) {
      s.albedo=mix(s.albedo,vec3(.39,.235,.11),rubbed.x*.79);
      s.albedo*=1.-.12*rubbed.y;
      build-=.00066*rubbed.x+.00018*rubbed.y;
      s.F0+=.031*rubbed.y;
    }
    bRead(35,vec3(rubbed.x,rubbed.y,.53*rubbed.x));
    if(bAdd(36)) {
      s.ao*=1.-.48*climate.shade;
      s.albedo*=vec3(1.)-climate.shade*vec3(.29,.194,.052);
      s.emissive+=climate.shade*vec3(.004,.007,.014);
    }
    bRead(36,vec3(.137,.48,1.)*climate.shade*1.28);
    // Zinc white remains milkier on the cool side of the house. Pigment
    // crystals in a sheltered brush trough take up moisture, then reflect
    // under a chalky skin. Their dispersion dies at a scraped arris.
    // Fractional stock code distinguishes zinc-oil work from lead white
    // and chalk of similar sRGB value. A worn local gap in the top coat
    // reveals a warmer lower film even on a brightly painted course.
    float pigment=1.-step(.035,abs(fract(vMark.x)-.16));
    float whiting=smoothstep(.49,.745,min(film.b,film.g));
    float zinc=mix(whiting,.977,pigment)*f.isBoard*cured;
    float glaze=smoothstep(.43,1.04,coat.thickness-.13*coat.ridges+.18*climate.rain);
    float bloom=zinc*glaze*(1.-.67*climate.splash)*(1.-.83*coat.check);
    float iceView=smoothstep(.17,.986,dot(s.Ng,normalize(vec3(1.,-.17,.23))));
    float lake=zinc*iceView*pigment;
    float chalkDepth=.86*coat.thickness+.114*coat.chalk+.149*climate.ice;
    float body=sat(1.-exp(-2.76*chalkDepth));
    if(bAdd(37)) {
      vec3 chalk=vec3(.74,.838,.889)*(1.+.051*k.veins+.049*coat.ridges);
      s.albedo=mix(s.albedo,chalk,.61*bloom);
      // Blue shadows penetrate a moist layer of grains differently from
      // the thin dry primer. Preserve the underlying board figure and wear.
      vec3 wetWhite=s.albedo*vec3(.733,.986,1.21);
      vec3 filled=min(vec3(.968),wetWhite*(.977+.053*coat.ridges+.044*glaze));
      s.albedo=mix(s.albedo,filled,body*lake);
      s.F0+=bloom*vec3(.002,.007,.012);
      build+=.000213*bloom;
    }
    bRead(37,vec3(.64*bloom,.47*zinc,bloom+.42*lake*body));
    // An open flank sees the ice through the underside of the eaves.
    // Integrate the sloping horizon along the normal, with an extra loss
    // under the sill where the fitting shades the recessed plank.
    float slot=(1.-gap*.82)*(1.-.71*climate.shade)*(1.-.36*cut);
    float baseAngle=.34+.66*smoothstep(.04,1.54,f.root);
    float upward=zinc*slot*baseAngle*iceView*(.78+.31*bloom)*s.ao;
    // Two broad lobes: the level frozen reach and the higher white shoulder
    // beyond. Integrate over their projected intervals; a batten or the top
    // of a casing sees less ice but more of the sunlit shoulder.
    float exposedHeight=max(.0,f.root-.18);
    float nearPlane=exposedHeight*inversesqrt(sq(exposedHeight)+sq(2.67));
    float farPlane=exposedHeight*inversesqrt(sq(exposedHeight)+sq(15.1));
    float polarShelf=1.-.67*nearPlane+.19*farPlane;
    float farSlope=.36+.67*nearPlane-.51*farPlane;
    if(bAdd(38)) {
      vec3 returnLight=vec3(.012,.043,.092)*upward*(.86+f.batten*.21);
      vec3 sky=uSkyFill*vec3(.192,.617,.869);
      vec3 ice=uMoonColor*vec3(.0038,.0117,.0261);
      vec3 azimuthal=sky*polarShelf+ice*farSlope*(1.+.26*f.batten);
      returnLight+=azimuthal*lake*body*slot*s.ao*(.91+.14*glaze);
      s.emissive+=s.albedo*returnLight;
      s.trans+=.081*upward;
    }
    bRead(38,vec3(.11,.52,1.)*upward+vec3(farSlope,polarShelf,.07)*lake*.273);
    if(bAdd(39)) {
      float sink=.46+.54*sat(coat.blister+coat.flakes+k.endgrain*.66);
      float dent=.071*k.kerf.x-.291*k.kerf.y-.147*k.kerf.z;
      s.albedo*=1.+dent*sink;
      s.ao*=1.-.116*k.kerf.y;
      build+=sink*(.000081*k.kerf.x-.000169*k.kerf.y-.000092*k.kerf.z);
    }
    bRead(39,vec3(.41*f.cheeks.y+.399*k.kerf.x,k.kerf.y,k.kerf.z));
    s.N=bHeight(P,s.Ng,build,.42);
    s.coat=(.075+.22*moisture)*cured;
    s.coatRough=.27+.21*coat.blister-.12*moisture;
    if(bAdd(18)) {
      s.coat=sat(s.coat+.8*amber.x);
      s.coatRough=mix(s.coatRough,.112,amber.x);
    }
    if(bAdd(26)) {
      s.coat=sat(s.coat+.443*lacquer);
      s.coatRough=mix(s.coatRough,.18, .77*lacquer);
    }
    if(bAdd(35)) {
      s.coat=sat(s.coat+.217*rubbed.y-.34*rubbed.x);
      s.coatRough=mix(s.coatRough,.098,rubbed.y);
    }
    s.rough=clamp(.67+.18*f.bare-.155*moisture+.057*k.veins+
      .104*coat.flakes-.41*showing+.115*climate.snow,.1,.94);
    s.wrap=.034+.084*climate.ice;
    s.transColor=vec3(.71,.791,.866);
    if(vMark.x>9.5&&vMark.x<10.5) {
      s.ao*=.39;
      s.albedo*=.35;
      s.emissive*=.23;
    }
  `;
  Built.pineMaterial=()=>Built.stock({
    name:'Pine / cut grain, oxide paint, moisture and rime',
    study:'pine',fragmentPars:Built.prelude+pine,surface:boards
  });
})();
