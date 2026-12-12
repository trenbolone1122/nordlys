// Camera convention: metres above a north-flow coordinate, -Z toward the mountains.
// The tide runs toward +Z. The snowmobile's local forward vector is (0,0,-1).
const N = (() => {
  const q = new URLSearchParams(location.search);
  const rad = Math.PI / 180, tau = 2 * Math.PI;
  const v = (x=0, y=0, z=0) => new THREE.Vector3(x,y,z);
  const sat = x => x < 0 ? 0 : x > 1 ? 1 : x;
  const mix = (a,b,f) => a+(b-a)*f;
  const smooth = (a,b,x) => {
    const f = sat((x-a)/(b-a));
    return f*f*(3-2*f);
  };
  const smoother = (a,b,x) => {
    const f = sat((x-a)/(b-a));
    return f*f*f*(10+f*(6*f-15));
  };
  function rng(seed) {
    let count = seed|0;
    return function draw() {
      // Mix a monotonically increasing counter; no random stream crosses subsystems.
      let s = count = (count + 0x9e3779b9)|0;
      s = Math.imul(s ^ s>>>17, 0xed5ad4bb);
      s = Math.imul(s ^ s>>>11, 0xac4c1b51);
      s = Math.imul(s ^ s>>>15, 0x31848bab);
      return ((s ^ s>>>14)>>>0) * 2.3283064365386963e-10;
    };
  }
  function dir(az,el) {
    const c = Math.cos(el);
    return v(c*Math.sin(az),Math.sin(el),-c*Math.cos(az));
  }
  // A shape-preserving nonuniform spline. The zeroes of the velocity are explicit
  // at local extrema. On either side the harmonic tangents restrain overshoot.
  function track(rows) {
    const slopes = rows.map((row,j) => row.map((_,i) => {
      const a = rows[Math.max(0,j-1)], b = rows[Math.min(rows.length-1,j+1)];
      if (a === row || b === row) return (b[i]-a[i])/(b[0]-a[0]);
      const h = row[0] - a[0], g = b[0] - row[0];
      const r = (row[i]-a[i])/h, s = (b[i]-row[i])/g;
      return r*s>0 ? (3*h+3*g)/((2*g+h)/r+(g+2*h)/s) : 0;
    }));
    return function evaluate(t,i=1) {
      const end = rows.length-1;
      if (t<=rows[0][0]) return rows[0][i];
      if (t>=rows[end][0]) return rows[end][i];
      let j=0,k=end;
      while(k-j>1) {
        const m=(j+k)>>>1;
        if(rows[m][0]>t) k=m; else j=m;
      }
      const a=rows[j], b=rows[k], dt=b[0]-a[0], w=(t-a[0])/dt, pw=1-w;
      const qa=slopes[j][i]*dt, qb=slopes[k][i]*dt;
      // Quintic interpolation with zero second derivative at the knots yields C2
      // acceleration even at the point where the walker plants both feet.
      return mix(a[i],b[i],w*w*w*(10+w*(-15+6*w)))+
        w*pw*(qa*pw*pw*(1+3*w)-qb*w*w*(1+3*pw));
    };
  }
  const lane = track([
    [-12,2.65],[-2,2.8],[3.6,2.58],[7.9,2.0],[11.15,1.6],[14.4,1.87],
    [17,2.30],[20.45,2.10],[24.25,1.94],[26.40,1.91],[28.6,2],[34.6,2.3],
    [40,1.64],[45,.05],[53,-1.2],[62,-3.3]
  ]);
  const pathX = z => lane(-z);
  const sled = Object.freeze({x:-.65,z:-26.4,yaw:2.84});
  const moon = dir(-19.9*rad,26.65*rad);
  const lights = [], chimneys = [];
  let engine;
  function light(opt) {
    const kind = opt.kind || 'lamp';
    const defaults = {
      lamp:[7,15,0xffc274], door:[4,9,0xffb85c], window:[1,8,0xffc474],
      head:[12,29,0xffe6c2], tail:[.6,5,0xff2710]
    }[kind];
    if (!defaults || !opt.p || !Number.isFinite(opt.p.lengthSq()))
      throw new Error('Bad practical position or type: '+kind);
    const rec = {
      id:lights.length, kind, p:opt.p.clone(), dir:opt.dir?.clone().normalize() || v(0,-1,0),
      width:opt.width ?? (kind==='window'?.86:.16),
      height:opt.height ?? (kind==='window'?1.16:.18),
      color:new THREE.Color(opt.color ?? defaults[2]), power:opt.power ?? defaults[0],
      range:opt.range ?? defaults[1]
    };
    if(rec.power>0) lights.push(rec);
    return rec;
  }
  function chimney(p,width=.55) {
    chimneys.push({p:p.clone(),width});
  }
  function sledFx(desc) { engine=desc; }
  const uniforms = {
    uTime:{value:0}, uRes:{value:new THREE.Vector2(1920,1080)},
    uMoon:{value:moon.clone()}, uMoonCentre:{value:moon.clone()},
    uMoonColor:{value:v(1.237,1.201,1.165)}, uSkyFill:{value:v(.071,.107,.158)},
    uRefract:{value:null}, uSkyMap:{value:null}, uSkyProbe:{value:null},
    uSkyRay:{value:v(0,1,0)}, uMoonTap:{value:new THREE.Vector2()},
    uChordPhase:{value:new THREE.Vector2()},
    uLunarRadius:{value:.0164}, uAtmosGain:{value:1}
  };
  const setting = (key, fallback, min, max) =>
    Math.min(max,Math.max(min,Number(q.get(key)) || fallback));
  const config = {
    w:Math.round(setting('w',1920,32,7680)), h:Math.round(setting('h',1080,18,4320)),
    spp:Math.round(setting('spp',32,1,256)), ss:setting('ss',1.5,.5,4)
  };
  const block = __STAGE__ && q.get('block')==='1';
  return {q, config, block, rad, tau, v, sat, mix, smooth, smoother, rng, dir, track,
    pathX, sled, moon, light, lights, chimney, chimneys, sledFx, get engine(){return engine;},
    uniforms};
})();
