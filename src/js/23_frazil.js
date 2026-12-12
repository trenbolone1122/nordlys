// FRAZIL / wet porous aggregations caught around the thicker pans.
//  1 Granular matrix              2 Capillary saturation
//  3 Irregular lamellar growth    4 Fines and pore distribution
//  5 Wet grain slope              6 Needles frozen in the top film
//  7 Water-filled voids           8 Multiple scattering in the dry tips
//  9 Shadowing by platelets      10 Fresh glaze and wet menisci
// 11 Discontinuous foam collars  12 Sky in the water film
// 13 Ice edge highlights         14 Reflected light from the banks
((L)=>{
  const {noise,TAU,dice}=L;
  function frazilCluster(g,x,lift,z,w,h,d,seed,angle) {
    // Water freezes onto the edge of a small platelet. Rotation and impact
    // push the next lamination above it, inclined across the face. The
    // submerged heel goes below the lowest ripples, not a floating pebble.
    const r=dice(seed+770813);
    const lean=r(-.41,.41),roll=r(-.29,.29);
    const c=Math.cos(angle),s=Math.sin(angle);
    const stem=Math.max(.013,h*.83+.311*lift);
    const base=Math.min(-.026,-h*1.17);
    const ridge=r(2.1,5.3);
    function nut(u,v,thick,high,offset,rim,twist,n) {
      const layers=[[.14,-1],[.74,-.714],[1,-.13],[.97,.194],[.748,.631],[.19,.841]];
      let prev;
      for(let j=0;j<layers.length;j++) {
        const [rho,rel]=layers[j];
        const row=g.count;
        for(let i=0;i<n;i++) {
          const theta=i*TAU/n+offset+.11*rel;
          const dx=Math.cos(theta),dz=-Math.sin(theta);
          const cortex=noise(1.79*dx+.6*rel,1.71*dz,seed+481);
          const lobes=Math.sin(3*theta+ridge)*.076+.083*Math.sin(5*theta+rel);
          const scale=rho*rim*(1+.159*cortex+lobes);
          const a=u+scale*dx+.14*rel*lean,b=v+scale*dz+.19*rel*roll;
          const raise=Math.max(rel,0);
          const cant=stem*(a*lean+b*roll)*(.61+.39*raise);
          const cap=thick*(.114*cortex+rel+.24*raise*lobes);
          const y=rel<0&&!high?base*(-rel)+cant+thick*.131*cortex:
            high+cap+cant+twist*scale*dz;
          g.vertex(x+c*a*w+s*b*d,y,z+c*b*d-s*a*w,i/n,(rel+1)*.5);
        }
        if(j)g.strip(prev,row,n);
        if(j===0||j===layers.length-1) {
          for(let k=1;k<n-1;k++)g.tri(row,row+k,row+k+1,j===0);
        }
        prev=row;
      }
    }
    nut(0,0,stem,0,0,1,.22*h,9);
    const discs=r.i(1,4);
    for(let i=0;i<discs;i++) {
      const a=TAU*(i+r(.071,.931))/discs;
      const radius=r(.266,.615);
      const u=radius*Math.cos(a),v=radius*Math.sin(a);
      nut(u,v,stem*r(.136,.369),stem*r(.369,.667),r(0,TAU),
        r(.343,.659),stem*r(-.531,.497),6);
    }
  }
  const frost=/* glsl */`
    struct RimCrystal {
      float face;
      float rim;
      float height;
    };
    // Immersed crystals grow as tiny disc-like plates or as bundles of
    // elongated needles. Their orientation follows local eddies, not UVs on
    // individual pieces. Integrate their silhouettes over screen footprint.
    RimCrystal iceDust(vec2 p,float sweep) {
      vec2 a=cSpin(.51)*p*183.;
      float AA=max(.0001,cAA(a));
      float valid=cBW(AA*.736);
      a+=.26*vec2(sweep,-sweep);
      vec2 home=floor(a);
      RimCrystal dust;
      dust.face=0.;dust.rim=0.;dust.height=0.;
      for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++) {
        vec2 tile=home+vec2(i,j);
        vec3 k=landHash(tile,3558u);
        vec3 scale=landHash(tile,9931u);
        vec2 f=cSpin(k.z*PI+.743*sweep)*(a-tile-k.xy);
        float lengthwise=abs(f.x);
        float tip=mix(.22,.77,scale.z);
        float taper=.066*max(0.,1.-lengthwise/tip);
        float thickness=.096+.093*scale.x+taper;
        float edge=max(abs(f.y)-thickness,lengthwise+.43*abs(f.y)-tip);
        float band=cBand(edge,.033,AA)*valid;
        float block=(1.-cRamp(0.,AA,edge))*valid;
        dust.face=max(dust.face,block);
        dust.rim=max(dust.rim,band);
        dust.height=max(dust.height,(.13+.77*scale.y)*block+.11*band);
      }
      return dust;
    }
    vec3 slushRay;
    float slushWater,slushRim,slushBubbles;
    void frazil(inout Surface s,vec3 P,vec3 V) {
      vec3 geo=s.Ng;
      float wetBand=noise3(P*vec3(12.,29.,12.));
      float granule=.5+.5*cField3(P*146.);
      float pore=granule*granule;
      vec3 centre=vec3(.465,.574,.634)*(.714+.386*pore);
      if(passVisible(1.)){
        s.albedo=centre;
        s.rough=.431;
        s.F0=vec3(.021);
      }
      markPass(1.,centre);
      float level=.005+.0063*wetBand+.0015*(granule-.5);
      float exposed=smoothstep(level-.004,level+.031,P.y);
      float dry=smoothstep(.001,.071,P.y);
      float wet=1.-(.779*exposed+.221*dry);
      vec3 flooded=mix(vec3(.032,.067,.082),vec3(.129,.227,.283),pore);
      if(passVisible(2.)){
        s.albedo=mix(s.albedo,flooded,.872*wet);
        s.rough=mix(s.rough,.124,wet);
      }
      markPass(2.,vec3(wet,exposed,.13+.7*dry));
      vec2 p=P.xz+P.y*vec2(.453,.168);
      float freeze=P.y*614.+.34*noise3(P*102.);
      float lam=.5+.5*sin(freeze*TAU)*cBW(fwidth(freeze));
      float openings=cBand(fract(freeze+.5)-.5,.084,max(.001,fwidth(freeze)));
      float scales=(.22+.78*(1.-abs(geo.y)))*openings*cBW(fwidth(freeze));
      if(passVisible(3.))s.albedo*=1.+(lam-.5)*.146-.112*scales;
      markPass(3.,vec3(scales,lam,.37*openings));
      float flour=.5+.5*cField3(P*546.);
      float deep=smoothstep(.062,.431,granule)*(.52+.48*flour);
      if(passVisible(4.))s.albedo*=mix(.73,1.137,deep);
      markPass(4.,vec3(flour,deep,pore));
      float altitude=.00067*(granule-.5)+.00021*flour+.00024*scales;
      vec3 slope=cBump(geo,P,altitude,.327);
      slope=normalize(slope+(vec3(granule,.5,pore)-vec3(.52,.5,.31))*.117);
      if(passVisible(5.))s.N=slope;
      markPass(5.,.5+.5*slope);
      RimCrystal ice=iceDust(p,wetBand);
      vec3 facets=cBump(geo,P,altitude+.00037*ice.height,.37);
      if(passVisible(6.)) {
        s.N=normalize(mix(s.N,facets,.72));
        s.albedo=mix(s.albedo,vec3(.571,.739,.802),ice.face*(.085+.27*exposed));
      }
      markPass(6.,vec3(ice.rim,ice.face,ice.height));
      float depth=wet*(.513+.33*(1.-deep)+.14*lam);
      vec3 teal=exp(-vec3(1.437,.611,.243)*depth);
      if(passVisible(7.))s.albedo*=teal;
      markPass(7.,teal);
      float thin=sat(.72-.58*abs(dot(s.N,V))+.213*exposed+.123*ice.rim);
      if(passVisible(8.)) {
        s.trans=.31+.39*thin;
        s.transColor=vec3(.14,.29,.394)+vec3(.31,.33,.33)*exposed;
        s.wrap=.23+.16*thin;
      }
      markPass(8.,vec3(thin,exposed,.55*thin));
      float trapped=sat(.43-.381*geo.y+.29*(1.-deep));
      if(passVisible(9.))s.ao=mix(1.,.664,trapped);
      markPass(9.,vec3(trapped));
      float meniscus=cBand(P.y-level,.0021,.00079+fwidth(P.y));
      float glaze=sat(wet*.749+.333*meniscus+.157*ice.rim);
      if(passVisible(10.)) {
        s.coat=.3+.56*glaze;
        s.coatRough=mix(.096,.052,glaze);
      }
      markPass(10.,vec3(glaze,meniscus,wet));
      float froth=meniscus*smoothstep(.41,.738,granule+.139*flour);
      if(passVisible(11.))s.albedo=mix(s.albedo,vec3(.68,.77,.81),.657*froth);
      markPass(11.,vec3(froth));
      slushRay=reflect(-V,s.N);
      slushWater=glaze;
      slushRim=ice.rim;
      slushBubbles=froth;
    }
  `;
  function slush() {
    return L.material('slush',{name:'Frazil flakes and soft brash',fragmentPars:L.optics+frost,
      surface:/* glsl */`
        frazil(s,P,V);
      `,final:/* glsl */`
        float grazing=cFresnel(dot(s.N,V),.021);
        float wetReturn=grazing*slushWater*smoothstep(-.13,.27,slushRay.y);
        vec3 pond=sky(slushRay,.115+.296*(1.-slushWater));
        if(passVisible(12.))col=mix(col,pond,wetReturn*.647);
        markPass(12.,pond*3.4+vec3(wetReturn));
        float cov=sat(slushRim+.63*slushBubbles);
        float silver=cCelestial(slushRay,V,.054+.15*s.rough);
        vec3 glint=uMoonColor*silver*(.22+.86*cov)*moonShadow(P,s.Ng);
        if(passVisible(13.))col+=glint;
        markPass(13.,glint*12.+vec3(cov*.311));
        vec3 banks=warmReflection(P,slushRay,.185+.156*(1.-slushWater));
        if(passVisible(14.))col+=banks*(.076+.51*grazing)*slushWater;
        markPass(14.,banks*7.);
      `});
  }
  Object.assign(L,{slush,frazilCluster});
})(Land);
