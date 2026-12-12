// POLYCRYSTALLINE SNOW / same finite-volume material on every mound and cap.
//  1 Physical grain bed       2 Wind transport       3 Sastrugi and ice lenses
//  4 Blown laminations        5 Metamorphism         6 Early sintering
//  7 Fresh powder grains      8 Bump hierarchy       9 Compressed foot bed
// 10 Wall and hollow AO      11 Blue transmission   12 Soft multiple scattering
// 13 Wet refrozen plugs      14 Grazing crust       15 Dielectric facet counting
// 16 Fresh broken plates     17 Packed glints       18 Hollow backscatter
// 19 Sail light at edges     20 Aurora on crust     21 Loose edge crumbs
// 22 Micro-pore occlusion    23 Layer cracks        24 Warm practical response
// 25 Crust horizon masking   26 Dendrite arms       27 Tubular surface hoar
// 28 Compression fissures    29 Bowl irradiance     30 Cleaved reflector plates
// 31 Included forest dust    32 Melt-film scoring   33 Shear whitening
// 34 Wetted necks between adjoining grains          35 Edge diffusion
// 36 Dome bounce in cuts     37 Powder transferred  38 Cleavage rafts
// 39 Entrained air lenses    40 Dispersed menisci   41 Suspended fines
// 42 Hoar wind shadows       43 Recrystallisation   44 Dry crystal infall
// 45 Scour-face return       46 Skylit frost facets in sheltered snow
// 47 Refracted light from sunk facets beneath the polished foot bed
// Shape, history, lane, soles, drag, berms and debris are geometry in 11–14.
((L) => {
  const cache=new Map();
  const granular=/* glsl */`
    struct SnowColumn {
      float voids;
      float pressure;
      float glaze;
      float wind;
      float crust;
      float layering;
      float sparkle;
      float grains;
      float rockFlour;
      float horizon;
      float deep;
      float age;
      float ripples;
      vec3 N0;
      vec3 N1;
      vec3 ice;
    };
    vec2 plateProjection(vec3 P) {
      // Oblique film: even a vertical drift has 2D structure.
      return vec2(.945*P.x+.329*P.z+.169*P.y,.945*P.z-.329*P.x+.382*P.y);
    }
    vec2 driftProjection(vec3 P) {
      vec2 primary=vec2(.81915*P.x-.57358*P.z,.57358*P.x+.81915*P.z);
      return primary+.41*P.y*vec2(-.161,.434);
    }
    vec3 snowOpticalDepth(float lengthMM,float pack) {
      // Weak absorption per collision becomes blue over a long zig-zag path.
      // A squeezed grain network has fewer excursions through air pockets.
      vec3 extinction=mix(vec3(.055,.031,.016),vec3(.115,.061,.024),pack);
      return exp(-extinction*lengthMM);
    }
    vec3 crackRibbon(float offset,vec2 slope,float width,vec2 taper,float pen) {
      // Integrate the two walls independently against a compact parabolic
      // response. A narrow slit then has the correct area as it closes.
      // Its relief follows the same integral's derivative, not a difference
      // of the two covered areas at neighbouring pixel centres.
      vec2 distanceToLip=offset+vec2(width,-width);
      float halfRange=pen+.52*(abs(slope.x)+abs(slope.y));
      vec2 t=clamp(.5+.5*distanceToLip/halfRange,0.,1.);
      vec2 volume=t*t*(3.-2.*t);
      vec2 lateral=3.*t*(1.-t)/halfRange;
      vec2 wall=(lateral.x-lateral.y)*slope+(lateral.x+lateral.y)*taper;
      return vec3(volume.x-volume.y,wall);
    }
    vec3 snowFissure(vec3 P,SnowColumn s,vec2 bending,float dx) {
      // Thermal cracks start at a point of weakness. A metre-long contour
      // is not appropriate on a rail, a mitten or a small seat cushion;
      // terminate each cut in its own grain bed, tapering into the intact
      // mantle. Wind loading still correlates neighbouring cracks.
      float ground=step(.0001,bending.y);
      float span=mix(.078,.187,ground);
      vec2 a=driftProjection(P)+P.y*vec2(.71,.29);
      vec3 strain=P*vec3(3.127,8.814,3.619);
      float expansion=cField3(strain);
      float hard=smoothstep(.133,.821,.43*s.wind+.48*s.crust+.27*s.pressure);
      float bend=sat(abs(bending.x)/max(2.,bending.y)*.178);
      float load=sat(.19+.39*hard+.31*bend+.43*s.pressure+.26*expansion);
      vec2 q=a/span;
      q+=vec2(.17*cField3(strain*1.71),.13*expansion);
      vec3 origin=landHash(floor(q),64841u);
      float turn=mix(-.497,.683,origin.y)+.378*expansion;
      vec2 body=fract(q)-.5-.159*(origin.xy-.5);
      mat2 axis=cSpin(turn);
      vec2 crack=axis*body;
      float run=.143+.191*origin.z;
      float slim=1.-smoothstep(run*.437,run,abs(crack.x));
      float warp=.0127*cField3(P*53.17)+.0064*cField3(P*167.48);
      float edge=crack.y+.103*abs(crack.x)+.129*abs(crack.x+.14)+warp;
      float aperture=(.00048+.00073*load)*(.36+.64*slim)/span;
      // Project the tangent BEFORE taking the fractional part of the
      // bed coordinates. The neighbouring crack has its own random
      // azimuth and cannot contribute to the local tangent.
      vec2 spin=.378*vec2(crack.y,-crack.x);
      vec2 alongX=axis*dFdx(q)+spin*dFdx(expansion);
      vec2 alongY=axis*dFdy(q)+spin*dFdy(expansion);
      vec2 lengthRate=vec2(alongX.x,alongY.x);
      float fold=.103*sign(crack.x)+.129*sign(crack.x+.14);
      vec2 crossRate=vec2(alongX.y,alongY.y)+fold*lengthRate;
      crossRate+=vec2(dFdx(warp),dFdy(warp));
      float retreat=sat((abs(crack.x)-run*.437)/(run*.563));
      vec2 slimRate=lengthRate*sign(crack.x)*(-6.*retreat*(1.-retreat)/(run*.563));
      vec2 loadRate=vec2(dFdx(load),dFdy(load));
      vec2 taper=(.00073*loadRate*(.36+.64*slim)+
        (.00048+.00073*load)*.64*slimRate)/span;
      float pen=.0013+.083*dx/span;
      vec3 line=crackRibbon(edge,crossRate,aperture,taper,pen);
      float split=crack.x+.011-.097*origin.z;
      float feather=1.-smoothstep(.03,.171,split);
      vec3 fork=crackRibbon(edge+.48*split,crossRate+.48*lengthRate,
        .553*aperture,.553*taper,pen);
      float twig=.69*feather*smoothstep(.0,.06,split)*origin.x;
      fork.yz=fork.yz*twig+fork.x*vec2(dFdx(twig),dFdy(twig));
      fork.x*=twig;
      vec3 cut=line.x>fork.x?line:fork;
      float outside=1.-smoothstep(.306,.374,max(abs(body.x),abs(body.y)));
      float activeCut=smoothstep(.118,.639,load+.61*origin.x-.363);
      float head=activeCut*outside*cBW(dx*19.38);
      cut.yz=cut.yz*slim+cut.x*slimRate;
      cut.x*=slim;
      return cut*head;
    }
    // A sample of the aeolian column carries three numbers: a height (or
    // a pressure) and its two tangents in the projected pixel. Evaluate
    // each gradient analytically before wrapping into the next cell. In
    // particular the derivative of a spatial antialias filter is NOT
    // relief: it varies with viewing distance and facet subdivision.
    vec3 snowJet(vec2 p,vec2 dx,vec2 dy) {
      vec2 cell=floor(p),w=fract(p);
      vec2 blend=w*w*(3.-2.*w);
      vec2 rate=6.*w*(1.-w);
      float a=hash12(cell);
      float b=hash12(cell+vec2(1.,0.));
      float c=hash12(cell+vec2(0.,1.));
      float d=hash12(cell+vec2(1.));
      float deck=mix(a,b,blend.x);
      float crown=mix(c,d,blend.x);
      vec2 slope=rate*vec2(mix(b-a,d-c,blend.y),crown-deck);
      float projection=sqrt(max(dot(dx,dx),dot(dy,dy)));
      vec3 result=vec3(mix(deck,crown,blend.y)-.5,dot(slope,dx),dot(slope,dy));
      return result*(2.*cBW(projection));
    }
    vec3 snowEase(float lo,float hi,vec3 height) {
      float u=sat((height.x-lo)/(hi-lo));
      return vec3(u*u*(3.-2.*u),height.yz*(6.*u*(1.-u)/(hi-lo)));
    }
    vec3 brittleWindSlab(vec2 p,float exposure,out float ripples) {
      // A lobe of sand-like powder accretes downstream of each roughness
      // maximum. Streak lengths exceed widths by an order of magnitude.
      vec2 dx=dFdx(p),dy=dFdy(p);
      vec2 across=vec2(1.14,.82),along=vec2(3.12,5.98);
      vec3 cloud=snowJet(p*.87+vec2(13.3,8.1),dx*.87,dy*.87);
      vec3 crossWind=snowJet(p*across+vec2(-2.6,7.1),dx*across,dy*across);
      vec3 wrinkle=snowJet(p*along+.79*crossWind.x,
        dx*along+.79*crossWind.y,dy*along+.79*crossWind.z);
      vec3 shelter=.711*cloud+.488*crossWind+.216*wrinkle;
      vec2 downwind=vec2(.78,9.43),lip=vec2(2.58,1.82);
      vec2 wake=p*downwind+vec2(0.,shelter.x);
      vec2 stretchX=dx*downwind+vec2(0.,shelter.y);
      vec2 stretchY=dy*downwind+vec2(0.,shelter.z);
      vec3 base=snowJet(wake,stretchX,stretchY);
      vec3 curl=snowJet(wake*lip+vec2(21.,12.),stretchX*lip,stretchY*lip);
      // Sharper windward shoulder; rounded lee face.
      vec3 rib=snowEase(-.031,.672,base-.137*curl);
      vec3 backslope=snowEase(-.83,.33,base+curl*.127);
      ripples=.42*backslope.x+.58*rib.x;
      return (.00178*backslope+.00271*rib+.00073*wrinkle)*(.45+.55*exposure);
    }
    vec3 freshGrainHeight(vec2 p,out float pores) {
      // Loose units and their smaller welded grains. Integrate the unresolved
      // tail into roughness. The second and third generations landed on
      // top of an older uneven crust, so their own footprints are warped
      // by the TWO derivatives of the surface that they drape over.
      mat2 spin=cSpin(.817);
      vec2 dx=dFdx(p),dy=dFdy(p);
      vec2 a=spin*p,ax=spin*dx,ay=spin*dy;
      vec3 p0=snowJet(a*36.+vec2(4.33,2.74),ax*36.,ay*36.);
      vec3 p1=snowJet(a*88.+p0.x*.24,ax*88.+p0.y*.24,ay*88.+p0.z*.24);
      vec3 p2=snowJet(p*212.+vec2(.13*p0.x,.26*p1.x),
        dx*212.+vec2(.13*p0.y,.26*p1.y),dy*212.+vec2(.13*p0.z,.26*p1.z));
      vec3 p3=snowJet(p*619.+vec2(-6.62,7.15),dx*619.,dy*619.);
      vec3 pits=snowEase(.27,.68,-p2+.16*p1);
      vec3 rims=snowEase(.18,.74,p3+.23*p1);
      pores=.071*pits.x+.026*rims.x;
      return .00053*p0+.000316*p1+.000159*p2+.000074*p3
        -.000109*pits+.000038*rims;
    }
    float firnBands(vec3 P,vec3 Ng,float wind,out float fault) {
      // Storm layers become visible only where an edge cuts through successive
      // deposits. They distort around gravity-settled mounds and folded eaves.
      float edge=smoothstep(.29,.831,1.-abs(Ng.y));
      vec2 p=plateProjection(P);
      float warp=.019*cField(p*1.47)+.006*cField(p*5.31);
      float depth=P.y+warp+.023*sin(p.x*2.07+p.y*.78);
      float xx=TAU*(depth*11.27+.074*cField(p*2.14));
      float yy=TAU*depth*27.7;
      float longBand=cos(xx)*cBW(fwidth(xx)/TAU);
      float shortBand=cos(yy)*cBW(fwidth(yy)/TAU);
      float hardLens=smoothstep(.52,.994,.79*longBand+.21*shortBand);
      fault=edge*hardLens*smoothstep(-.21,.79,cField(p*4.7)+wind*.24);
      return edge*(.57*longBand+.21*shortBand-.65*hardLens);
    }
    float pressureGloss(vec2 p,float pack,float wet) {
      float grind=cField(cSpin(.67)*p*vec2(53.,141.));
      float fractured=cField(p*318.+7.3);
      float smoothness=sat(.16+pack*.82+wet*.11+.23*grind+.16*fractured);
      return smoothness*max(pack,wet);
    }
    float icePlateCell(vec2 p,vec2 shift,vec3 N,vec3 H,vec2 dx,vec2 dy,
                       float radius,float habit,uint salt) {
      vec2 id=floor(p)+shift, q=fract(p)-shift;
      vec3 seed=landHash(id,salt);
      vec3 orient=landHash(id,salt+319u);
      // Leave enough distance to a cell boundary to integrate the entire
      // facet kernel. Position and orientation are immutable as time advances.
      vec2 center=.236+.528*seed.xy;
      float size=radius*mix(.48,1.86,seed.z*seed.z);
      float footprint=cFacetFilter(q-center,dx,dy,size);
      float azimuth=TAU*orient.x;
      float slope=sqrt(orient.y/(1.08-orient.y))*habit;
      vec3 tangent=cTangent(N);
      vec3 binormal=cross(N,tangent);
      vec3 tilt=cos(azimuth)*tangent+sin(azimuth)*binormal;
      vec3 face=normalize(N+tilt*slope);
      float d=1.-sat(dot(face,H));
      // A plate has a narrow specular cone and a softer internal lobe.
      float hard=exp2(-d*483.);
      float halo=exp2(-d*81.);
      float acceptance=.861*hard+.139*halo;
      float area=mix(.225,2.31,orient.z*orient.z);
      return footprint*acceptance*area;
    }
    float inverseGrainArea;
    float glintPopulation(vec2 p,float spacing,float radius,vec3 N,vec3 H,
                          float habit,uint salt) {
      // Integrate a finite population per pixel. Once a projected footprint
      // covers several cells the count tends continuously to the mean BRDF.
      vec2 q=p/spacing;
      vec2 dx=dFdx(q), dy=dFdy(q);
      float number=abs(dx.x*dy.y-dx.y*dy.x);
      float span=max(length(dx),length(dy));
      // Projected grain area divided by the true surface differential.
      // A map almost parallel to the cut would turn a millimetre flake
      // into a long white slash. Neither a grazing eye nor a narrow
      // screen footprint alone means the embedding is degenerate.
      float jacobian=number*spacing*spacing*inverseGrainArea;
      float occupancy=smoothstep(.121,.512,jacobian);
      float ms=(1.-smoothstep(.205,.58,span))*occupancy;
      float rs=radius/spacing;
      float projected=2.*PI*rs*rs;
      float orient=cDistribution(sat(dot(N,H)),habit);
      float expected=projected*min(.16,.00688*orient);
      float selected=0.;
      if(ms>.00001) {
        selected=icePlateCell(q,vec2(0.),N,H,dx,dy,rs,habit,salt);
        // The largest cleaved pieces can throw a highlight outside the
        // parent cell. Integrate those tails across its boundary and fade
        // them only near the *far* centre, not underneath a moving eye.
        vec2 edge=min(fract(q),1.-fract(q));
        if(rs>.066) {
          vec2 other=2.*step(vec2(.5),fract(q))-1.;
          float reach=clamp(rs*4.14+span*.42-.138,.144,.491);
          vec2 share=1.-smoothstep(vec2(reach-.127),vec2(reach),edge);
          if(share.x>0.)selected+=share.x*icePlateCell(q,vec2(other.x,0.),N,H,dx,dy,rs,habit,salt);
          if(share.y>0.)selected+=share.y*icePlateCell(q,vec2(0.,other.y),N,H,dx,dy,rs,habit,salt);
          if(share.x*share.y>0.)selected+=share.x*share.y*icePlateCell(q,other,N,H,dx,dy,rs,habit,salt);
        } else {
          float trim=smoothstep(0.,.051,min(edge.x,edge.y));
          selected=mix(expected,selected,trim);
        }
      }
      float confidence=ms/(1.+number*.42);
      return mix(expected,selected,confidence);
    }
    vec3 freshFracture(vec3 P,SnowColumn s,vec3 V,vec3 H,float resolved) {
      // Windward platelets carried into a cut face do not lie flat.
      // These two populations live on vertical sheets. Integrate each
      // at its own solid angle and cross-fade by the exposed wall area.
      vec3 n=s.N0;
      vec2 face=n.xz*n.xz;
      vec2 exposure=face*face;
      vec3 side=normalize(s.N1+vec3(-.12,.318,.054));
      vec3 other=normalize(V+normalize(vec3(.178,.791,-.371)-.413*n));
      vec2 low=cSpin(.973)*vec2(P.z,P.y);
      vec2 high=cSpin(-.361)*vec2(P.x,P.y);
      float narrow=glintPopulation(low,.0121,.000721,side,H,.427,18629u);
      float wide=glintPopulation(high,.0162,.00112,side,other,.619,54679u);
      float friability=cField3(P*vec3(32.67,47.13,34.719));
      float groups=smoothstep(-.493,.534,friability+.241*s.wind-.17*s.glaze);
      vec2 wall=exposure*vec2(narrow,wide)*(.181+.819*groups);
      vec3 ambient=vec3(.48,.659,.882)+.771*uSkyFill;
      vec3 lunar=vec3(.711,.821,1.04)*(.169+.831*sat(dot(uMoon,s.N0)));
      return (wall.x*lunar+wall.y*ambient)*resolved;
    }
    vec3 edgeLight(vec3 V,vec3 N,float voids,float wind,float pressure) {
      float grazing=cPow5(1.-sat(dot(N,V)));
      float toward=pow(sat(dot(-V,uMoon)),5.);
      float profile=sat(.8-N.y*.54);
      float thickness=mix(.42,1.09,wind)*(1.-.72*pressure);
      vec3 source=vec3(.224,.387,.53)*(.33+.67*toward);
      return grazing*source*profile*thickness*(1.-.86*voids);
    }
    vec3 backDiffusion(vec3 N,vec3 V,float deep,float compressed,float shadow) {
      // Spectral diffusion tapers at the bottom of a hole without making a
      // neutral black cutout. Blue light is returned by the opposite wall.
      float opposed=.45+.55*sat(dot(-N,uMoon));
      float upper=1.-sat(dot(N,V));
      float transmission=deep*(.6+.4*opposed)*(.69+.31*shadow);
      float path=2.8+6.9*deep+3.4*upper;
      vec3 transmitted=snowOpticalDepth(path,compressed);
      vec3 blue=mix(vec3(.059,.124,.166),vec3(.073,.11,.139),compressed);
      return transmitted*blue*transmission;
    }
    float poreScatter(vec3 N,vec3 V,float age) {
      float toward=sat(dot(V,uMoon));
      float retro=.013*exp2(-16.*(1.-toward));
      float phase=.004*(1.+sq(toward));
      return (retro+phase)*mix(1.,.57,age)*sat(.36+N.y);
    }
    float hoarClusters(vec2 p,float wind) {
      // Holes in an exposed bed interrupt the spacing. Some floaters are
      // caught together behind a broken crust; others are stripped before
      // they sinter. The colony is still fixed to the world, not the eye.
      vec2 r=cSpin(.617)*p;
      float growth=cField(r*18.77);
      float shelter=cField(r*vec2(8.47,26.67)+.47*growth);
      vec2 cell=p*49.6+.37*vec2(growth,shelter);
      vec2 i=floor(cell);
      vec3 seed=landHash(i,181u);
      vec3 colony=landHash(i,7315u);
      mat2 turn=cSpin(TAU*seed.z);
      vec2 q=(fract(cell)-.25-.5*seed.xy)*turn;
      vec2 a=abs(q);
      float hexagon=max(.866025*a.x+.5*a.y,a.y);
      float width=.057+.052*seed.z+.021*colony.x;
      // Project the unwrapped differential onto the active facet. A
      // difference of two independently oriented hexagons in adjacent
      // cells has no physical meaning; treating it as the footprint drew
      // false, dark ridges between grains when passed to the bump field.
      vec2 facet=a.y>1.73205*a.x?vec2(0.,1.):vec2(.866025,.5);
      vec2 axis=turn*(facet*sign(q));
      float gx=dot(dFdx(cell),axis),gy=dot(dFdy(cell),axis);
      float footprint=.691*sqrt(gx*gx+gy*gy);
      float aa=min(.066,footprint);
      float fill=1.-cRamp(width,max(.001,aa),hexagon);
      float cavity=cBand(hexagon-width*.82,width*.17,max(.002,aa));
      float fraction=1.-smoothstep(.063,.223,footprint);
      float habit=smoothstep(-.421,.558,growth+.541*shelter+.861*colony.z);
      float attached=smoothstep(.043,.493,colony.y+.173*shelter);
      float flake=fill*.425+cavity*.575;
      vec2 offset=abs(q-vec2(.047+.063*colony.y,.046*colony.x));
      float edge=max(.866025*offset.x+.5*offset.y,offset.y);
      float secondary=cBand(edge-width*.381,width*.132,max(.003,aa));
      float clip=1.-smoothstep(.157,.209,max(a.x,a.y));
      return cBW(cAA(cell))*fraction*wind*habit*clip*max(flake,secondary*attached);
    }
    // Powder is a porous medium. A grazing eye behind a succession of
    // unresolved ridges sees predominantly their blue interstices rather
    // than the specular underside of a continuous, smooth ice interface.
    float mantleOcclusion(float nv,float projected,float pressure) {
      float sigma=.347*(1.-pressure*.73);
      float visible=2.*nv/(nv+sqrt(nv*nv+sigma*sigma*max(.0,1.-nv*nv))+.0001);
      float mixed=smoothstep(.029,.493,projected);
      return (1.-visible)*mixed;
    }
    float dendrite(vec2 p,float habit) {
      // Fold light around the local six-fold axis. The secondary arms branch
      // toward the point of growth at sixty degrees to the main spine.
      vec2 cell=p*62.4;
      vec3 seed=landHash(floor(cell),34773u);
      vec2 offset=fract(cell)-.283-.434*seed.xy;
      vec2 q=cSpin(TAU*seed.z)*offset;
      float radius=length(q);
      float sector=TAU/6.;
      float phase=mod(atan(q.y,q.x+.00000001)+sector*.5,sector)-.5*sector;
      vec2 uv=vec2(cos(phase),abs(sin(phase)))*radius;
      float span=mix(.082,.267,seed.y);
      float aa=.49*cAA(cell)+.00016;
      float b=cBand(uv.y,.011,aa);
      float stem=uv.x-.57735*uv.y;
      float shoot=(fract(stem*21.+.5)-.5)/21.;
      float ribs=cBand(shoot,.005,aa);
      float taper=1.-cRamp(.214*uv.x+.028,aa,uv.y);
      float reach=1.-cRamp(span,aa,radius);
      return max(b,taper*ribs)*reach*smoothstep(.28,.87,habit)*cBW(aa*6.9);
    }
    float hollowPrism(vec2 p,float aa,vec3 seed,float incidence) {
      // A thin-walled, six-sided cup grows out of a buried grain.  The
      // diameter changes along the growth axis; the closed end disappears
      // into the bed.  Seen at grazing incidence the near side hides much
      // of the far side. Only an aligned facet shows the whole bright edge.
      float radius=.017+.026*seed.y;
      float span=.034+.112*seed.x;
      float lengthwise=sat(.5+.5*p.y/span);
      float taper=.37+.63*sqrt(lengthwise);
      float w=radius*taper;
      float rim=.0037+.0076*seed.z;
      float across=abs(p.x)-w;
      float shell=cBand(across,rim,aa);
      float root=smoothstep(.07,.49,lengthwise);
      float side=root*(1.-cRamp(span,aa,p.y));
      float facing=mix(.19,1.,seed.x);
      float shine=mix(facing,1.11-facing,cRamp(.0,aa,p.x));
      float lean=.243+.637*seed.z;
      vec2 mouth=vec2(p.x,(p.y-span)/lean);
      vec2 cap=abs(mouth);
      float hex=max(cap.y,dot(cap,vec2(.8660254,.5)));
      float edge=cBand(hex-radius,rim,aa/lean);
      float foil=smoothstep(-.411,.08,-mouth.y/radius);
      float top=edge*mix(.21,1.,foil);
      float spine=cBand(p.x+.274*w,.43*rim,aa);
      float body=side*(shell*shine+.273*spine*incidence);
      float fill=min(1.,1.81*rim/aa);
      return sat(top+body)*fill;
    }
    float columnHoar(vec2 q,float wind,vec3 V,vec3 N) {
      vec2 field=cSpin(-.719)*q*41.62;
      float aa=max(.001,.548*cAA(field));
      if(aa>.337)return 0.;
      vec3 seed=landHash(floor(field),841u);
      vec3 brood=landHash(floor(field),45307u);
      vec2 home=fract(field)-.29-.42*seed.xy;
      float turn=TAU*brood.x+.41*seed.z;
      vec2 p=cSpin(turn)*home;
      float retour=1.-sat(dot(N,V));
      float tube=hollowPrism(p,aa,brood,retour);
      // Small colonies radiate from a common nucleus. One empty cell
      // and two crowded cells no longer draw the same repeating comb.
      vec2 stem=p+vec2(.013,.013+.043*brood.y);
      vec2 arm=cSpin(-.86+1.92*seed.z)*stem-vec2(.042,.071);
      float twin=hollowPrism(arm*1.43,aa*1.43,seed.zxy,retour);
      float pair=.74*smoothstep(.34,.68,seed.x);
      float colony=smoothstep(.18,.836,brood.y+.176*seed.x-.13*wind);
      float truncated=1.-smoothstep(.247,.291,max(abs(home.x),abs(home.y)));
      float habit=colony*(1.-wind)*truncated;
      return max(tube,twin*pair)*habit*(.19+.81*retour)*cBW(aa*3.2);
    }
    vec3 scouredBed(vec3 normal,float wind,float cover,float powder,float pressure) {
      // The wind removes branched, high-albedo surface crystals from a
      // convex shoulder. On the other side of the same crest the shorter
      // photon paths through a new deposit wash out the darker old stratum.
      float aspect=dot(normal,vec3(.82,.037,-.568));
      float reach=sat(.49+.72*aspect+.19*wind);
      float loft=smoothstep(.32,.83,cover+.44*reach-.21*powder);
      float exposed=sat(.41*reach+.69*loft)*wind;
      float burial=(1.-loft)*sat(powder-.19*reach);
      float hold=(1.-.72*pressure);
      vec3 loss=snowOpticalDepth(1.36*exposed*hold,.19+.33*pressure);
      vec3 veil=vec3(.043,.038,.032)*burial*hold;
      return (1.-.034*wind)*loss+veil;
    }
    vec3 powderFaces(float height,float age,float glaze,float incidence) {
      // Short forward returns at the tops of individual grains flank a
      // darker strip where successive faces interrupt a longer path through
      // ice. This is the scattering path within a grain; the open pore
      // below the grain contributes separately to geometric occlusion.
      float air=1.-.69*age-.31*glaze;
      float peak=smoothstep(.000074,.000481,height);
      float flank=smoothstep(.000041,.000466,-height);
      vec3 crest=vec3(.127,.119,.107)*peak*(1.-.34*incidence);
      vec3 base=vec3(.111,.094,.071)*flank;
      return vec3(1.)+(crest-base)*air;
    }
    float fissures(vec2 p,float glaze,float pressure) {
      float bands=abs(cField(p*vec2(86.,138.))+.31*cField(p*273.));
      float aa=max(.029,.53*fwidth(bands));
      float thread=cBand(bands,.043,aa);
      float chip=smoothstep(.27,.82,pressure+glaze*.37);
      return thread*cBW(cAA(p)*133.)*chip;
    }
    float reflectedBowl(vec2 integratedBend,float pressed,float footprint) {
      float curve=integratedBend.x/max(1.,integratedBend.y);
      float bowl=smoothstep(.71,14.,curve);
      return bowl*pressed*cBW(footprint*7.);
    }
    float cleavage(vec2 p,vec3 N,vec3 V,float area) {
      vec3 skyHalf=normalize(V+normalize(vec3(.052,.563,-.832)));
      vec3 wallHalf=normalize(V+normalize(vec3(-.136,.891,-.428)));
      vec3 axis=normalize(mix(vec3(0.,1.,0.),N,.167));
      // Large centimetre-scale fragments face the diffuse, sunless sky and
      // the rim of the fresh cut; much smaller flakes retain random tilt.
      float a=glintPopulation(cSpin(.961)*p,.0121,.00196,axis,skyHalf,.174,621u);
      float b=glintPopulation(cSpin(-.171)*p,.0186,.00255,axis,wallHalf,.247,3711u);
      float c=glintPopulation(cSpin(.317)*p,.0077,.00083,N,skyHalf,.216,741u);
      // The pressure layer fractures along the tread. Local groups of
      // plates retain a common cleavage angle and flash as a broken raft.
      float cleavageFace=.5+.5*cField(p*vec2(31.,42.));
      vec3 splitHalf=normalize(V+normalize(vec3(-.391,.677,-.838)));
      float shard=glintPopulation(cSpin(.627)*p,.0229,.00191,axis,splitHalf,.117,90837u);
      float packet=smoothstep(.113,.81,cleavageFace);
      // The shallow meniscus above a deeply compressed tread is nearly
      // horizontal even over the sides of a pressing rib. Its youngest
      // plates have frozen in small, tilted domains. Each domain sweeps
      // across a different part of the bright rim as the observer walks.
      vec2 grain=vec2(cField(p*vec2(13.,31.)),cField(p*vec2(21.,24.)+8.51));
      vec3 raft=normalize(vec3(.125*grain.x,1.,.143*grain.y)+.067*N);
      vec3 front=normalize(V+normalize(vec3(-.149,.688,-.791)));
      vec3 side=normalize(V+normalize(vec3(.135,.557,-.855)));
      float plate=glintPopulation(cSpin(.247)*p,.0137,.00212,raft,front,.097,92684u);
      float chips=glintPopulation(cSpin(-.597)*p,.0216,.00257,raft,side,.134,26317u);
      float raftLight=mix(.48,1.,packet)*(.947*plate+1.47*chips);
      return (.52*a+1.11*b+.45*c+3.07*packet*shard+raftLight)*area;
    }
    float rockDust(vec2 p,float old) {
      vec2 grid=p*34.42;
      vec3 seed=landHash(floor(grid),221173u);
      vec2 q=(fract(grid)-.186-.628*seed.xy)*cSpin(TAU*seed.z);
      float fleck=length(q*vec2(.6,1.33));
      float diameter=.017+.027*seed.z;
      float mask=1.-cRamp(diameter,.61*cAA(grid)+.001,fleck);
      float deposit=smoothstep(.1,.85,old)*smoothstep(.41,.92,seed.y);
      return mask*cBW(cAA(grid)*1.49)*deposit;
    }
    float scoring(vec2 p,float pressure) {
      float warp=.32*cField(p*vec2(17.7,11.6))+.17*cField(p*vec2(64.,31.));
      float band=p.x*188.+warp;
      float gap=.5+.5*cos(TAU*band);
      float rake=pow(gap,5.)*cBW(fwidth(band));
      float lengthwise=.5+.5*cField(p*vec2(91.,13.));
      return rake*lengthwise*smoothstep(.22,.78,pressure);
    }
    float liquidBridges(vec2 p,float wetness,vec3 N,vec3 V) {
      vec2 grid=p*232.;
      vec3 seed=landHash(floor(grid),1502u);
      vec2 local=fract(grid)-.271-seed.xy*.458;
      float aa=max(.003,.61*cAA(grid));
      float r=mix(.068,.232,seed.z);
      float join=1.-cRamp(r,aa,length(local));
      vec3 tangent=cTangent(N);
      vec3 axis=normalize(N-.63*(tangent*local.x+cross(N,tangent)*local.y)/r);
      vec3 ray=reflect(-V,axis);
      float hot=cCelestial(ray,V,.104)+.18*cDielectric(dot(axis,V),.75);
      return join*hot*wetness*cBW(aa*2.8);
    }
    // Thin deposits show blue skylight at the side opposite their brightest
    // exposure. The hemispheres of a curved edge have unequal sky access.
    // A local diffusion profile approximates the curved path through firn,
    // rather than treating the whole mound as a glowing translucent surface.
    vec3 lipDiffusion(SnowColumn s,vec3 V,float visible) {
      float up=s.N0.y;
      float edge=1.-smoothstep(.061,.779,up);
      float corner=sat(.74+.39*dot(-s.N0,uMoon));
      float nearRim=sat(1.-abs(dot(s.N0,V)));
      float thin=edge*(.51+.47*corner)*(.64+.36*nearRim);
      float optical=1.16+.69*s.wind+2.39*s.glaze+4.21*s.voids;
      vec3 trans=snowOpticalDepth(optical,s.pressure);
      vec3 diffuse=vec3(.068,.094,.116)*(.683+.317*visible);
      vec3 internal=vec3(.019,.027,.041)*(.87-.63*up);
      return thin*(diffuse+internal)*trans*(1.-.81*s.pressure);
    }
    vec3 bowlDiffuse(SnowColumn s,vec3 V,float open) {
      // Approximate the integral of the reflection from an opposing wall
      // by a widening cone around the open hemisphere. Two long bounces
      // preserve less red than a single shallow, directly visible return.
      float slope=1.-sat(s.N0.y);
      float side=smoothstep(.057,.617,slope);
      float area=sat(s.voids*1.429+s.pressure*.318);
      float powder=1.-smoothstep(.249,.91,s.pressure);
      float shape=area*(.23+.77*side)*(.48+.52*powder);
      float canopy=sat(.49-.384*dot(uMoon,s.N0)+.11*V.y);
      vec3 white=snowOpticalDepth(3.4+3.13*slope,s.pressure);
      vec3 green=snowOpticalDepth(4.67+.91*canopy,s.pressure);
      vec3 rebound=vec3(.109,.16,.193)*white+vec3(.059,.108,.124)*green;
      return rebound*shape*(.69+.314*canopy)*(.856+.144*open);
    }
    vec3 bankReturn(SnowColumn s,vec2 p,vec3 V,float shadow) {
      // An unpressed bank can face a sunken patch of bright, undisturbed
      // snow. The steep wall intercepts it at a low angle; the downwind
      // edge of a ripple intercepts substantially more than its floor.
      float slope=length(s.N0.xz);
      float tilt=smoothstep(.06,.726,slope)*smoothstep(-.08,.34,s.N0.y);
      float ruffle=cField(p*vec2(1.96,6.81));
      float overfall=cField(p*vec2(3.11,11.41)+.67*ruffle);
      float aspect=dot(s.N1,vec3(-.319,.031,-.945));
      float bevel=dot(s.N1-s.N0,vec3(-.268,.712,-.418));
      float face=smoothstep(-.046,.097,bevel-.023*(1.-sat(dot(V,s.N1))));
      float lip=sat(.73*s.ripples+.314*ruffle+.224*overfall);
      float gain=tilt*(.49+.511*face+.472*lip)*(.741-.226*aspect);
      float unpressed=(1.-s.voids)*(1.-.93*s.pressure);
      vec3 ice=snowOpticalDepth(1.79+2.13*s.crust,s.pressure);
      vec3 slopeFill=.331*uSkyFill+.039*uMoonColor;
      float escape=.671+.31*sat(dot(V,s.N0));
      return slopeFill*ice*gain*escape*unpressed*shadow;
    }
    vec3 reflectedRime(SnowColumn s,vec2 p,vec3 V,float shadow,float resolution) {
      // The lunar source is below the local horizon of a bank. A second,
      // much wider lobe points at the strip of open sky on its other side.
      // The ear-like crystals settle at an intermediate angle to the wall.
      vec3 zenith=vec3(0.,1.,0.);
      vec3 slope=normalize(vec3(s.N0.x,.66,s.N0.z)+.137*s.N1);
      vec3 broad=normalize(V+normalize(slope+vec3(-.18,.079,-.73)));
      vec3 bed=normalize(mix(zenith,s.N1,.476));
      float facets=glintPopulation(cSpin(-.731)*p,.0193,.00118,bed,broad,.367,761349u);
      float hoar=smoothstep(-.291,.746,cField(p*vec2(7.94,19.26))+.219*s.ripples);
      float incidence=.316+.688*sat(dot(bed,broad));
      float margin=smoothstep(-.04,.21,s.N0.y)*(1.-.77*s.pressure);
      vec3 colour=vec3(.601,.779,1.03)+.864*uSkyFill;
      return colour*(.84+5.87*hoar)*facets*shadow*resolution*margin*incidence;
    }
    vec2 looseShear(vec2 p,SnowColumn s) {
      float side=1.-smoothstep(.514,.957,s.N0.y);
      float stain=smoothstep(.063,.41,s.voids)*(1.-smoothstep(.161,.73,s.pressure));
      // The little dry plough piles grow preferentially on one side of the
      // cut, with upward white tear marks and a short occluded lower lip.
      float shoulder=sat(.53-.52*s.N0.x+.127*s.N0.z);
      float shear=cField(p*vec2(79.,26.)+s.ripples*.193);
      float fray=cField(p*vec2(267.,98.)+.376*shear);
      float grown=smoothstep(-.36,.69,shear+.341*fray);
      float extent=side*stain*(.23+.77*shoulder);
      return vec2(.44+.56*grown,.53+.47*fray)*extent;
    }
    vec2 pressedRafts(vec2 p,SnowColumn s,vec3 V) {
      // Creases in the cast of a moving heel follow the stroke. Fragments
      // caught on adjacent faces form colonies several centimetres across.
      vec2 tangential=cSpin(-.131)*p;
      float split=cField(tangential*vec2(58.7,21.3));
      float crosscut=cField(tangential*vec2(117.,63.1)+split*.314);
      float chip=smoothstep(-.347,.71,split+.41*crosscut);
      float rank=smoothstep(.287,.934,s.pressure)*s.voids;
      float smoothBed=smoothstep(.38,.94,s.N0.y)*(.47+.53*s.glaze);
      float amount=rank*smoothBed;
      vec3 axis=normalize(mix(vec3(0.,1.,0.),s.N1,.381));
      vec3 neighbour=normalize(V+vec3(.254,.794,-.553));
      float flash=glintPopulation(tangential*vec2(1.31,.739),.0131,.00161,
        axis,neighbour,.237,17281u);
      float dull=(1.-chip)*amount;
      return vec2(flash*(.17+.83*chip)*amount,dull);
    }
    vec2 buriedCell(vec2 p,mat2 axes,vec2 pixelX,vec2 pixelY,
        vec3 N,vec3 inside,float load,float weave,float depth,uint salt) {
      // A closed void is a remnant of a group of intercommunicating pores.
      // The inner cusp of a paired pore survives a little longer than its
      // wall. Shear flattens and advects the trailing end preferentially.
      // All distances inside the ellipsoid below are in carrier cells.
      vec2 address=floor(p);
      vec3 scale=landHash(address,salt);
      vec3 loss=landHash(address,salt+873u);
      vec3 shape=landHash(address,salt+307u);
      float spin=TAU*shape.z*(.163+.837*(1.-load))+.489*weave;
      mat2 rotate=cSpin(spin);
      vec2 center=.264+.472*scale.xy;
      vec2 local=rotate*(fract(p)-center);
      float longRadius=.042+.142*scale.z*scale.z;
      float aspect=mix(.831,.267,load*shape.x)+.131*shape.y;
      float pressureAxis=.057+.211*loss.y;
      float ridge=local.x/longRadius;
      float taper=1.-.219*clamp(ridge,-1.,1.)*(shape.y-.27);
      float deflect=pressureAxis*(1.-min(ridge*ridge,1.))*(.817-loss.x);
      vec2 unit=vec2(longRadius,longRadius*aspect);
      vec2 ellipse=local/unit;
      ellipse.y=ellipse.y/taper+deflect;
      float pair=smoothstep(.463,.812,loss.z);
      vec2 satellite=ellipse-vec2(.516+.209*shape.x,.351+.173*shape.y);
      float subRadius=.381+.217*loss.x;
      float broad=length(ellipse);
      float narrow=length(satellite);
      float crease=clamp(.5+.5*(broad-1.-narrow+subRadius)/.216,0.,1.)*pair;
      float front=mix(broad,narrow+1.-subRadius,crease)-.216*crease*(1.-crease);
      vec2 arc=mix(ellipse,satellite/subRadius,crease);
      vec2 gradient=arc/unit;
      vec2 tangent=gradient/max(.0001,length(gradient));
      vec2 slope=tangent/unit;
      // Use the projected pixel along the local curve normal rather than
      // the longest dimension of a pixel. A broad footprint can still
      // resolve a crescent lying nearly parallel to its long axis.
      float wd=length(vec2(dot(rotate*pixelX,slope),dot(rotate*pixelY,slope)));
      float width=.039+.563*wd;
      float band=.137+.131*loss.y+.18*crease;
      float area=sat(1.76/max(.001,wd));
      float interior=1.-cRamp(.994,width,front);
      float chord=positiveSqrt(1.-sq(sat(front)));
      float boundary=cBand(front-.851,band,width)*sat(2.*band/width);
      // Tilt the normal of the curved ice-to-air interface into world
      // space. Only the arc reflecting the open upper hemisphere through
      // the crust contributes a bright return. The dark side is a short
      // air chord that has displaced the reflective grains.
      vec2 dir=transpose(axes)*transpose(rotate)*tangent;
      vec3 axis=vec3(.945*dir.x-.329*dir.y,.169*dir.x+.382*dir.y,
                     .329*dir.x+.945*dir.y);
      axis-=N*dot(axis,N);
      axis/=max(.0001,length(axis));
      float squash=.621+.439*shape.y-.211*load;
      vec3 wall=normalize(N*(.147+chord)+axis*min(front,1.)*squash);
      float tir=cDielectric(dot(wall,inside),1.31);
      vec3 escape=reflect(inside,wall);
      float exitCosine=dot(escape,N);
      float port=(1.-cDielectric(exitCosine,1.31))*smoothstep(.0,.53,exitCosine);
      float bright=smoothstep(-.24,.84,escape.y);
      float flare=pow(sat(dot(escape,uMoon)),9.);
      float image=tir*(.063+.391*bright+.413*port+1.643*flare);
      float fracture=smoothstep(.12,.66,shape.x+.31*weave+.164*load);
      float trapped=smoothstep(.24,.783,weave*.327+loss.x+.213*scale.z);
      float scatter=exp(-depth*(.31+.72*loss.y)*(.79+.41*load));
      float exterior=1.-smoothstep(.202,.261,max(abs(local.x),abs(local.y)));
      float amount=trapped*exterior*fracture*area*scatter;
      return vec2(interior*chord*(.637+.363*loss.z),boundary*(.043+image))*amount;
    }
    vec2 airLenses(vec3 P,SnowColumn s,vec3 V) {
      // A wet tread seals the old air network under two sheets of ice.
      // Follow the refracted ray a short distance into each sheet. The
      // voids stay in place when V changes, but parallax in the wet skin
      // and the total-internal-reflection boundary both move.
      vec2 p=plateProjection(P);
      vec2 dx=dFdx(p),dy=dFdy(p);
      float seal=cField(p*vec2(37.41,56.18));
      float grain=cField(p*vec2(166.17,91.37)+.719*seal);
      float streak=cField(p*vec2(109.76,237.69)+vec2(grain,.36*seal));
      float weave=.83*seal+.541*grain+.198*streak;
      float amount=smoothstep(.136,.752,s.glaze+.19*s.pressure+.062*seal);
      float area=abs(dx.x*dy.y-dx.y*dy.x)*inverseGrainArea;
      float stable=smoothstep(.161,.579,area);
      float surface=smoothstep(.06,.617,s.N0.y);
      amount*=stable*(.271+.729*surface);
      float span=max(length(dx),length(dy));
      float mainBand=cBW(span*257.);
      float fineBand=cBW(span*583.);
      if(amount*mainBand<.000001)return vec2(0.);
      vec3 axis=normalize(mix(s.N0,s.N1,.129));
      vec3 ray=refract(-V,axis,1./1.31);
      float distanceScale=1./max(.329,-dot(ray,axis));
      vec2 crossing=plateProjection(ray)*distanceScale;
      float packing=smoothstep(.247,.934,s.pressure);
      vec2 stretch=vec2(grain,.67*seal+.23*streak)*.00141;
      mat2 a=cSpin(.186),b=cSpin(-1.113);
      vec2 slow=a*(p+stretch+crossing*(.000617+.00034*weave))*113.79;
      vec2 fast=b*(p-.383*stretch+crossing*(.001738+.00042*streak))*263.53;
      vec2 cap=buriedCell(slow,a,a*dx*113.79,a*dy*113.79,
        axis,ray,packing,weave,.512,172u);
      vec2 deep=buriedCell(fast,b,b*dx*263.53,b*dy*263.53,
        axis,ray,packing,.219*grain-.921*seal,1.287,52917u);
      return amount*(1.27*cap*mainBand+.941*deep*fineBand*(1.-.614*cap.x));
    }
    vec3 wetSoleWindow(vec3 P,SnowColumn s,vec3 V,float detail) {
      // Under the tread a translucent bed of comminuted firn acts as a
      // second optical surface. A ray from a bright lip enters the bed,
      // strikes a sunk flake and leaves through the polished top. The
      // flake sees a smaller angular sky than an exposed crystal would.
      vec3 surface=normalize(mix(s.N0,s.N1,.167));
      vec3 eye=-refract(-V,surface,1./1.31);
      vec3 lip=normalize(vec3(-.419,.431,-.694)+.173*s.N0);
      vec3 bank=-refract(-lip,surface,1./1.31);
      vec3 below=normalize(bank+eye+.00001);
      vec2 q=cSpin(.427)*P.xz;
      float cell=cField(q*vec2(47.25,27.91));
      float debris=cField(q*vec2(153.5,74.67)+.65*cell);
      float deep=.00176+.000618*debris+.00103*cell;
      float foreshorten=1./max(.29,dot(eye,surface));
      vec2 bottom=P.xz-eye.xz*deep*foreshorten;
      vec3 flakes=normalize(mix(vec3(0.,1.,0.),surface,.351));
      float shattered=glintPopulation(cSpin(-1.302)*bottom,.0111,.00107,
        flakes,below,.516,551713u);
      float bright=glintPopulation(cSpin(.241)*bottom,.00727,.000511,
        flakes,below,.327,8104u);
      float port=1.-cDielectric(dot(eye,surface),1.31);
      float entry=1.-cDielectric(dot(bank,surface),1.31);
      float travel=deep*1000.*(foreshorten+1./max(.43,dot(bank,surface)));
      vec3 through=snowOpticalDepth(travel*1.43,.931);
      float pool=smoothstep(.21,.843,s.glaze)*smoothstep(.23,.91,s.pressure);
      float levelBed=smoothstep(.431,.912,s.N0.y);
      float aperture=smoothstep(-.587,.697,.386*debris+cell+.112*s.ripples);
      float skin=port*entry*(.116+.884*aperture)*pool*levelBed*s.voids;
      float flash=(shattered*4.773+bright*7.611)*skin*detail;
      return through*vec3(.571,.927,1.211)*flash;
    }
    vec3 spectrumBridge(vec2 p,SnowColumn s,vec3 V) {
      // Trace the neighbouring rays laterally through a tapered water
      // bridge and into the ice plate beneath. Resolve a weak coloured
      // fringe only on the narrow bright arc of the returning bundle.
      vec2 q=p*232.;
      vec3 seed=landHash(floor(q),1502u);
      vec2 point=fract(q)-.271-seed.xy*.458;
      float radius=mix(.068,.232,seed.z);
      vec3 A=cTangent(s.N1),B=cross(A,s.N1);
      vec3 wall=normalize(s.N1-(A*point.x+B*point.y)*(.729/radius));
      vec3 base=normalize(mix(vec3(0.,1.,0.),s.N0,.617));
      vec3 r=refract(-V,wall,1./1.329);
      vec3 g=refract(-V,wall,1./1.334);
      vec3 b=refract(-V,wall,1./1.342);
      vec3 incoming=normalize(mix(uMoon,vec3(-.31,.561,-.772),.373));
      vec3 aim=refract(-incoming,wall,1./1.334);
      vec3 path=reflect(-aim,base);
      vec3 d=vec3(dot(r,path),dot(g,path),dot(b,path));
      vec3 light=exp2(-max(vec3(0.),1.-d)*93.);
      float edge=cBand(length(point)-.76*radius,.081,.037+.43*cAA(q));
      float Fresnel=cDielectric(dot(wall,V),.751);
      float lightIn=smoothstep(.09,.627,s.glaze)*(.27+.73*s.pressure);
      return light*edge*lightIn*(.68+.32*Fresnel)*cBW(cAA(q)*1.18);
    }
    vec2 suspendedPowder(vec2 p,SnowColumn s) {
      vec2 l=cSpin(.397)*p;
      float crush=cField(l*vec2(38.,59.)+8.471);
      float flour=cField(l*vec2(142.,216.)+.31*crush);
      float shift=smoothstep(-.46,.77,crush+.43*flour);
      float load=s.glaze*(.44+.56*s.pressure);
      float scattering=load*(.147+.69*shift);
      float ochre=smoothstep(.173,.914,flour+crush*.283)*load;
      return vec2(scattering,ochre);
    }
    vec2 hoarWake(vec2 p,SnowColumn s) {
      vec2 grove=p*vec2(23.84,62.1);
      float a=cAA(grove);
      grove.x+=.36*mod(floor(grove.y),2.);
      vec3 centre=landHash(floor(grove),331u);
      vec2 x=fract(grove)-vec2(.213+.237*centre.x,.321+.337*centre.y);
      float len=.277+.28*centre.z;
      float index=sat(x.x/len);
      float offset=x.y+.054*(centre.y-.5)*sin(index*4.97);
      float width=.061+.083*(1.-index);
      float shadow=cBand(offset,width,.033+.37*a)*cBand(x.x-len*.5,len*.5,.033+.42*a);
      float burr=cBand(length(x*vec2(1.93,.86)),.118,.047+.54*a);
      float growth=smoothstep(.34,.853,centre.z+.23*s.ripples)*s.wind;
      return vec2(shadow*(1.-.71*index),burr)*growth*cBW(a*1.124);
    }
    float freezeLace(vec2 p,SnowColumn s) {
      vec2 q=cSpin(.161)*p;
      float crenel=cField(q*116.41);
      float side=cField(q*vec2(317.,261.)+.348*crenel);
      float ice=s.glaze+.089*crenel+.041*side;
      float pen=fwidth(s.glaze)+.031;
      float edge=cBand(ice-.193,.053,pen);
      float ruffle=smoothstep(-.13,.686,crenel+.49*side);
      return edge*(.19+.81*ruffle)*s.voids*cBW(cAA(q)*49.);
    }
    vec2 infall(vec2 p,SnowColumn s,vec3 H) {
      // Weak bursts of snow survive in the lee of an older crust; most
      // settle quietly, a few still expose a clean randomly tilted plate.
      float strip=cField(p*vec2(8.41,31.7));
      float veil=smoothstep(.116,.721,strip+.48*cField(p*87.13));
      float island=smoothstep(.16,.78,s.pressure+.41*s.glaze)*veil;
      float cover=island*(.46+.54*smoothstep(-.674,.39,cField(p*257.8)));
      float gleam=glintPopulation(cSpin(-.337)*p,.0093,.000769,s.N1,H,.416,935u);
      return vec2(cover,gleam*cover);
    }
    void snowColumn(inout Surface s,vec3 P,vec3 V,vec4 history,vec2 integratedBend) {
      inverseGrainArea=1./cArea(P);
      SnowColumn grain;
      grain.N0=s.Ng;
      grain.voids=sat(history.x);
      grain.pressure=sat(history.y);
      grain.glaze=sat(history.z);
      grain.wind=sat(history.w);
      vec2 q=plateProjection(P);
      vec2 p=driftProjection(P);
      float dx=cMetres(P);
      float up=sat(.21+grain.N0.y*.79);
      float face=1.-up;
      float incidence=sat(dot(grain.N0,V));
      float incoming=sat(dot(grain.N0,uMoon));
      float houseSnow=1.-smoothstep(.8,1.2,grain.voids);
      float silt=.5+.5*cField(p*.21+vec2(33.115,18.934));
      grain.ice=mix(vec3(.842,.882,.919),vec3(.911,.928,.955),silt);
      grain.rockFlour=.03*pow(1.-up,4.)*grain.glaze;
      if(passVisible(1.)) {
        s.albedo=grain.ice-vec3(.23,.204,.138)*grain.rockFlour;
        s.F0=vec3(.0183,.0186,.0192);
        s.rough=.748;
      }
      markPass(1.,grain.ice*(.31+.41*up));
      float drifted=.5+.5*cField(p*vec2(.84,2.71)+silt);
      if(passVisible(2.)) {
        grain.wind=sat(grain.wind*.76+.24*drifted+.068*up);
        s.albedo*=scouredBed(grain.N0,grain.wind,drifted,silt,grain.pressure);
      }
      markPass(2.,vec3(grain.wind,.61*drifted,.52*up));
      vec3 waves=brittleWindSlab(p,grain.wind,grain.ripples);
      float packedWind=smoothstep(.39,.84,.68*grain.wind+.39*drifted+.13*grain.ripples);
      grain.crust=sat(packedWind*up+.47*grain.glaze);
      if(passVisible(3.)) s.rough-=.174*grain.crust;
      markPass(3.,vec3(waves.x*170.,packedWind,.54*grain.ripples));
      float split;
      grain.layering=firnBands(P,grain.N0,grain.wind,split);
      if(passVisible(4.)) {
        s.albedo*=1.+grain.layering*.061;
        s.rough-=.073*split;
      }
      markPass(4.,vec3(.19+grain.layering*.21,.28+face*.36,.74*split));
      float aged=.5+.5*cField(p*vec2(3.96,2.74)+17.11);
      float surfaceIce=.5+.5*cField(q*7.37+vec2(-4.13,2.27));
      grain.age=sat(.16+.3*aged+.14*grain.wind+.44*grain.pressure);
      float welded=grain.age*surfaceIce;
      if(passVisible(5.)) {
        s.albedo*=mix(vec3(1.),vec3(.911,.944,.989),welded);
        s.transColor=mix(vec3(.368,.63,.86),vec3(.152,.495,.791),grain.age);
      }
      markPass(5.,vec3(welded,aged,grain.age));
      float weldedFrost=hoarClusters(q,1.-grain.wind);
      if(passVisible(6.)) {
        s.rough=mix(s.rough,.579,welded*.39);
        s.albedo+=weldedFrost*.058;
      }
      markPass(6.,vec3(weldedFrost)+vec3(.18,.24,.32)*welded);
      float poreOcclusion;
      vec3 grains=freshGrainHeight(p,poreOcclusion);
      grain.grains=grains.x;
      if(passVisible(7.)) {
        s.rough+=.063*(1.-grain.age);
        s.albedo*=powderFaces(grain.grains,grain.age,grain.glaze,incidence);
      }
      markPass(7.,vec3(.38+.29*grain.grains*998.,poreOcclusion*6.,.25+grain.grains*410.));
      vec3 hairline=snowFissure(P,grain,integratedBend,dx);
      float intact=(1.-.81*grain.pressure)*up;
      float soft=1.-.58*grain.glaze;
      vec2 slope=waves.yz*intact+grains.yz*soft;
      // The load and the glaze live on the exact displaced triangles.
      // Apply the product rule here rather than differentiating a
      // procedurally filtered height for the second time at a pixel quad.
      slope+=waves.x*vec2(dFdx(intact),dFdy(intact));
      slope+=grains.x*vec2(dFdx(soft),dFdy(soft));
      float high=.00042*grain.layering-.00097*split+.00021*weldedFrost;
      if(passVisible(23.)) {
        vec2 heading=vec2(dFdx(grain.pressure),dFdy(grain.pressure));
        slope-=(.00057+.00033*grain.pressure)*hairline.yz+.00033*hairline.x*heading;
      }
      slope+=vec2(dFdx(high),dFdy(high));
      grain.N1=cBumpFromSlope(grain.N0,P,slope,.384);
      if(passVisible(8.)) s.N=grain.N1;
      markPass(8.,.5+.5*grain.N1);
      float bruise=smoothstep(.057,.93,grain.pressure);
      if(passVisible(9.)) {
        vec3 compressed=mix(vec3(.677,.754,.836),vec3(.501,.621,.748),grain.glaze);
        s.albedo=mix(s.albedo,compressed,.84*bruise);
        s.rough=mix(s.rough,.478,grain.pressure);
      }
      markPass(9.,vec3(grain.pressure,bruise,grain.glaze));
      grain.deep=sat(.82*grain.voids+.23*grain.pressure+.134*face);
      if(passVisible(10.)) s.ao*=1.-.331*grain.voids;
      markPass(10.,vec3(1.-grain.deep));
      vec3 deepIce=snowOpticalDepth(grain.deep*4.77,grain.pressure);
      if(passVisible(11.)) {
        s.albedo*=mix(vec3(1.),deepIce,.681);
        s.trans=.16+.206*grain.voids;
        s.transColor*=mix(vec3(1.),vec3(.51,.818,1.),grain.deep);
      }
      markPass(11.,deepIce*vec3(.42,.71,.96));
      float retreat=poreScatter(grain.N1,V,grain.age);
      if(passVisible(12.)) {
        s.wrap=.107+.16*face+.1*grain.deep;
        s.emissive+=vec3(.51,.74,.96)*retreat;
      }
      markPass(12.,vec3(.4*face,s.wrap*.83,22.*retreat));
      float plugs=pressureGloss(p,grain.pressure,grain.glaze);
      if(passVisible(13.)) {
        s.rough=mix(s.rough,mix(.394,.259,grain.glaze),plugs);
        s.F0=mix(s.F0,vec3(.028),plugs);
        s.albedo*=mix(vec3(1.),vec3(.884,.928,.958),plugs);
      }
      markPass(13.,vec3(plugs,.53*grain.pressure,.65*grain.glaze));
      grain.horizon=cFresnel(incidence,.019);
      float sheen=sat(.28*grain.crust+.63*grain.glaze+.094*welded);
      if(passVisible(14.)) {
        s.coat=.084+.43*sheen;
        s.coatRough=.32-.214*sheen;
      }
      markPass(14.,vec3(sheen,.91*grain.horizon,grain.crust));
      vec3 H=normalize(V+uMoon+vec3(.00001));
      float flats=glintPopulation(q,.0106,.00048,grain.N1,H,.31,997u);
      float plates=glintPopulation(cSpin(1.582)*q,.0242,.00083,grain.N1,H,.378,4017u);
      float hoar=glintPopulation(cSpin(-.927)*q,.0641,.00125,grain.N1,H,.233,8686u);
      float ambient=sat(.128+.31*grain.wind+.217*grain.glaze);
      float resolved=1.-smoothstep(.008,.092,dx);
      grain.sparkle=(flats*.97+plates*1.84+hoar*1.23)*resolved;
      float litCrystal=moonShadow(P,grain.N0)*(.21+.79*incoming);
      vec3 moonLight=vec3(.82,.925,1.14)*litCrystal+vec3(.238,.287,.447)*ambient;
      if(passVisible(15.)) s.emissive+=grain.sparkle*moonLight*8.73;
      markPass(15.,vec3(plates*5.,flats*7.,hoar*5.)+grain.sparkle*2.);
      float chips=glintPopulation(cSpin(.391)*p,.0161,.00077,grain.N0,H,.51,6661u);
      float chipping=sat(.42*grain.voids+.44*abs(grain.N1.y-grain.N0.y)+.46*grain.pressure);
      vec3 cleft=freshFracture(P,grain,V,H,resolved);
      if(passVisible(16.)) {
        s.emissive+=moonLight*chips*(2.7+7.8*chipping)*resolved;
        s.emissive+=cleft*(2.136+2.849*chipping);
      }
      markPass(16.,vec3(chipping*.3,chips*7.,chipping*.4+4.*chips)+cleft*19.);
      // A bevelled, frozen cast of the sole is optically smoother than loose
      // powder. In a hole the bright angular source is the surrounding snow.
      vec3 pond=normalize(V+normalize(vec3(-.14,.54,-.81)));
      float packedFlecks=glintPopulation(q*1.33,.012,.00121,grain.N0,pond,.46,12934u);
      vec3 forwardFace=normalize(pond+vec3(.234,.2,.142));
      float breakup=glintPopulation(cSpin(.97)*q,.0174,.00176,grain.N0,forwardFace,.38,61453u);
      // Polished cavities preserve bright platelets only where a heel has
      // sheared away the air network. The wall above can be pressed without
      // ever melting. Let its rough facets take the diffuse sky instead.
      float flashBed=smoothstep(.157,.736,grain.glaze);
      float cleavageMask=smoothstep(-.43,.65,cField(q*vec2(20.83,41.69))+
        .284*cField(p*vec2(172.4,81.4)));
      float groups=.176+.824*cleavageMask;
      vec3 cyan=vec3(.771,.933,1.086);
      float bright=(packedFlecks+.74*breakup)*sq(grain.pressure)*resolved*
        (.079+.921*flashBed)*groups;
      if(passVisible(17.)) {
        s.emissive+=cyan*bright*7.32;
      }
      markPass(17.,cyan*bright*27.);
      vec3 hollow=backDiffusion(grain.N0,V,grain.deep,grain.pressure,1.-litCrystal);
      // A compressed bowl is surrounded by bright opposing snow walls.
      // Its blue diffuse return is largest in the bed, not on the upper rim.
      float wallFill=sat(grain.voids*(.61+.56*grain.pressure))*(.38+.62*up);
      hollow+=vec3(.074,.099,.127)*wallFill*(.621+.211*grain.glaze);
      if(passVisible(18.)) s.emissive+=hollow*.851;
      markPass(18.,hollow*5.);
      vec3 sail=edgeLight(V,grain.N1,grain.deep,grain.wind,grain.pressure);
      if(passVisible(19.)) s.emissive+=sail*.397;
      markPass(19.,sail*1.8);
      vec3 skyDir=reflect(-V,grain.N1);
      vec3 aurora=sky(skyDir,.47)*(grain.horizon*.68+.04)*sheen;
      if(passVisible(20.)) s.emissive+=aurora*.29;
      markPass(20.,aurora*7.);
      float crumb=grain.voids*(.7+.3*surfaceIce)*(1.-grain.pressure);
      if(passVisible(21.)) s.albedo+=vec3(.068,.059,.053)*crumb;
      markPass(21.,vec3(crumb,.21*face,.23*surfaceIce));
      if(passVisible(22.)) s.ao*=1.-poreOcclusion;
      markPass(22.,vec3(poreOcclusion*10.));
      if(passVisible(23.)) {
        s.albedo*=1.-.114*hairline.x-.082*split;
        s.ao*=1.-.092*split;
      }
      markPass(23.,vec3(hairline.x,.65*split,.36*hairline.x));
      vec3 warm=practical(P,grain.N0);
      float lights=sat(warm.r*1.9);
      float localFlecks=(flats+chips+plates*.8)*resolved;
      if(passVisible(24.)) {
        s.emissive+=vec3(1.,.61,.26)*localFlecks*5.91*lights;
        s.emissive+=warm*.017*houseSnow;
      }
      markPass(24.,warm*.68+lights*localFlecks);
      float masking=mantleOcclusion(incidence,dx,grain.pressure);
      if(passVisible(25.)) {
        s.coat*=1.-.86*masking;
        s.coatRough=mix(s.coatRough,.72,masking);
        s.F0*=1.-.47*masking;
        s.rough=mix(s.rough,.932,masking);
        s.albedo*=1.-vec3(.229,.221,.204)*masking;
      }
      markPass(25.,vec3(masking,masking*.51,.1+.33*masking));
      float stars=dendrite(q,1.-grain.pressure*.63-grain.age*.43);
      if(passVisible(26.)) {
        s.albedo+=stars*vec3(.031,.041,.05);
        s.rough+=stars*.032;
      }
      markPass(26.,vec3(stars*.87));
      float tubes=columnHoar(p,grain.wind,V,grain.N0);
      if(passVisible(27.)) s.emissive+=vec3(.09,.17,.225)*tubes;
      markPass(27.,vec3(.43,.73,1.)*tubes*3.);
      float pressureLines=fissures(P.xz,grain.glaze,grain.pressure);
      if(passVisible(28.)) {
        s.rough+=.176*pressureLines;
        s.albedo*=1.-vec3(.131,.083,.047)*pressureLines;
      }
      markPass(28.,vec3(.31,.65,.88)*pressureLines);
      float enclosure=reflectedBowl(integratedBend,grain.pressure,dx);
      if(passVisible(29.)) s.emissive+=vec3(.029,.038,.049)*enclosure;
      markPass(29.,vec3(.59,1.,.62)*enclosure);
      float platesHeld=cleavage(q,grain.N1,V,resolved)*sq(grain.pressure)*grain.voids*
        (.126+.874*flashBed)*(.38+.62*groups);
      if(passVisible(30.)) s.emissive+=vec3(.879,1.043,1.12)*platesHeld*5.827;
      markPass(30.,vec3(platesHeld*14.));
      float oldTrail=grain.age*(1.-grain.glaze)*grain.pressure;
      float detritus=rockDust(q,oldTrail*2.14);
      if(passVisible(31.)) s.albedo=mix(s.albedo,vec3(.103,.074,.069),.625*detritus);
      markPass(31.,vec3(1.,.55,.19)*detritus*2.4);
      float drag=scoring(P.xz,grain.pressure);
      if(passVisible(32.)) s.rough=mix(s.rough,.172,.71*drag);
      markPass(32.,vec3(.62,.85,1.)*drag);
      float shear=cBand(grain.pressure-.422,.157,.091)*grain.voids*grain.crust;
      if(passVisible(33.)) s.albedo+=vec3(.113,.121,.132)*shear;
      markPass(33.,vec3(shear*2.3));
      float necks=liquidBridges(q,grain.glaze,grain.N1,V);
      if(passVisible(34.)) {
        s.albedo*=1.-.076*necks;
        s.emissive+=uMoonColor*necks*1.19;
      }
      markPass(34.,vec3(necks*13.));
      vec3 lip=lipDiffusion(grain,V,litCrystal);
      if(passVisible(35.)) s.emissive+=lip;
      markPass(35.,lip*6.41);
      vec3 bounce=bowlDiffuse(grain,V,litCrystal);
      if(passVisible(36.)) s.emissive+=bounce;
      markPass(36.,bounce*4.39);
      vec2 transferred=looseShear(q,grain);
      if(passVisible(37.)) {
        s.albedo=mix(s.albedo,vec3(.879,.914,.949),transferred.x*.817);
        s.rough=mix(s.rough,.754,transferred.x);
        s.emissive+=vec3(.069,.081,.079)*transferred.x;
        s.ao*=1.-.139*transferred.y;
      }
      markPass(37.,vec3(transferred,transferred.y));
      vec2 rafts=pressedRafts(P.xz,grain,V);
      if(passVisible(38.)) {
        s.rough+=.131*rafts.y;
        s.emissive+=2.486*vec3(.862,1.,1.078)*rafts.x*(.081+.919*flashBed);
        s.coat*=1.-.316*rafts.y;
      }
      markPass(38.,vec3(rafts.x*12.,rafts.y,.5*rafts.y));
      vec2 inclusions=airLenses(P,grain,V);
      if(passVisible(39.)) {
        s.albedo*=1.-.237*inclusions.x;
        s.emissive+=vec3(.151,.211,.271)*inclusions.y;
      }
      markPass(39.,vec3(inclusions,inclusions.y)*2.417);
      vec3 spectrum=spectrumBridge(q,grain,V);
      if(passVisible(40.)) s.emissive+=spectrum*.437;
      markPass(40.,spectrum*12.1);
      vec2 suspended=suspendedPowder(q,grain);
      if(passVisible(41.)) {
        s.rough=mix(s.rough,.579,suspended.x);
        s.albedo=mix(s.albedo,vec3(.489,.611,.681),.49*suspended.x);
        s.albedo*=1.-vec3(.033,.102,.143)*suspended.y;
        s.coat*=1.-.47*suspended.x;
      }
      markPass(41.,vec3(suspended,suspended.x));
      vec2 lee=hoarWake(p,grain);
      if(passVisible(42.)) {
        s.albedo*=1.-.193*lee.x;
        s.albedo+=vec3(.086,.097,.106)*lee.y;
        s.rough+=.049*lee.x;
      }
      markPass(42.,vec3(lee,lee.y)*1.6);
      float border=freezeLace(q,grain);
      if(passVisible(43.)) {
        s.albedo=mix(s.albedo,vec3(.814,.911,.964),.693*border);
        s.emissive+=vec3(.099,.127,.14)*border;
      }
      markPass(43.,vec3(.61,.89,1.)*border*2.);
      vec2 drift=infall(p,grain,H);
      if(passVisible(44.)) {
        s.albedo=mix(s.albedo,vec3(.846,.896,.912),drift.x*.76);
        s.rough=mix(s.rough,.716,drift.x);
        s.coat*=1.-.719*drift.x;
        s.emissive+=moonLight*drift.y*5.721;
      }
      markPass(44.,vec3(drift.x,drift.x*.49,drift.y*31.));
      float shadow=1.-smoothstep(.074,.638,litCrystal);
      vec3 slopeLight=bankReturn(grain,p,V,shadow);
      if(passVisible(45.))s.emissive+=slopeLight;
      markPass(45.,slopeLight*6.);
      vec3 falloff=reflectedRime(grain,q,V,shadow,resolved);
      if(passVisible(46.))s.emissive+=falloff;
      markPass(46.,falloff*6.73);
      vec3 windowLight=wetSoleWindow(P,grain,V,resolved);
      if(passVisible(47.))s.emissive+=windowLight;
      markPass(47.,windowLight*9.43);
      s.mantle=vec4(1.,grain.pressure,grain.glaze,grain.crust);
    }
    void snowMaterial(inout Surface s,vec3 P,vec3 V,vec4 history) {
      snowColumn(s,P,V,history,vec2(0.));
    }
  `;
  // Roof loading and slumping reuse this column exactly, before adding
  // their cut-edge history. Keep one definition of the ice-grain optics.
  L.snowPars=L.optics+granular;
  function snow(ground=false) {
    if (cache.has(ground)) return cache.get(ground);
    const opts={name:ground?'Aeolian mantle':'Deposited powder',side:THREE.DoubleSide};
    if (N.block) {
      opts.surface=/* glsl */`
        s.albedo=vec3(.82,.851,.91);
        s.F0=vec3(.0185);
        s.rough=.74;
        s.wrap=.098;
      `;
    } else {
      if (ground) {
        opts.vertexPars='in vec4 landData;';
        opts.varyings='varying vec4 vHistory;';
        opts.vertex='vHistory=landData;';
      }
      opts.fragmentPars=L.snowPars;
      opts.surface=ground ? /* glsl */`
        snowColumn(s,P,V,vHistory,vUv);
      ` : /* glsl */`
        float slump=1.-smoothstep(-.61,.76,s.Ng.y);
        float windward=sat(.5+.48*dot(s.Ng,normalize(vec3(-.82,.27,.57))));
        vec4 coating=vec4(.184*slump,.109*slump,.048*slump,windward*.83);
        snowMaterial(s,P,V,coating);
      `;
    }
    const m=L.material('snow',opts);
    cache.set(ground,m);
    return m;
  }
  L.snow=snow;
})(Land);
