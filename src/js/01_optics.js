// Positions come from the measured composition, not discrete camera transforms.
// The changing aerial speed, the last step and the restart are all analytic.
(() => {
  const {v,rad,mix,sat,smooth,smoother,track,dir} = N;
  const fly = track([
    // time, easting, southing, elevation above river
    [-1.2,-1.0,186.2,14.25], [.5,0,163,11.83], [2.2,1.33,139.8,10.05],
    [4,2,117,8.35], [5.8,.32,99.64,7.94], [7.5,-2,86,7.56],
    [8.68,-2.17,78.7,6.68], [10,-1,71,5.68], [12.5,-.06,55.25,5.09],
    [14,0,46,4.59], [15.5,1.32,38,4.32], [17,2.4,30,4.03],
    [18.45,3.04,19.6,3.96], [19.5,2.6,12,3.87],
    [20.25,2.70,4.1,3.56], [20.8,2.79,-1.15,3.30], [21,2.8,-2,3.25],
    [22,2.8,-3.07,3.25]
  ]);
  // Slight anticipation of the body's direction. He pauses, admires the knit,
  // opens his palms, looks up after lowering them and then searches for footing.
  const look = track([
    // time, bearing clockwise°, elevation°, vertical angle°, focus m, entrance pupil mm
    [-1,-.45,-4.4,48,39,5.4], [.5,0,-4,48,38,5.6],
    [4,0,-2.8,48,30,5.5], [7.5,-1.0,-1.5,48,15,5.1], [10,1.1,-.65,48,17,5.4],
    [12.4,2.85,-.25,48,14,5.1], [14,3,.1,48,10.4,4.7],
    [15.42,1.3,1.1,48,11,4.4], [17,-4.97,4,48,15,4.3],
    [18.22,-7.85,5.8,48.7,9,4.1], [19.5,-12.0,7,49,4.9,3.4],
    [20.25,-9.3,6.6,49,6,3.3], [21,-7,6.95,49,9.2,3.4],
    [22.5,-6.7,7.2,49,10,3.6], [23.24,-6.53,6.4,49,8.1,3.6],
    [24.28,-6.95,-24.3,49,3.68,3.3], [25,-7.2,-19.5,49,4.4,3.4],
    [26.38,-5.82,9.1,49,10.5,3.67], [27.52,-4.74,9.32,49,8.23,3.7],
    [29.5,-1.35,8.84,49,4.65,3.9], [30.75,-.42,9.1,49,3.1,3.47],
    [31.72,1.81,9.72,49,2.66,3.42], [32.5,1.25,8.2,49,2.8,3.84],
    [33.65,3.29,4.82,49,7.1,3.65], [35,11,1.95,49,16.6,3.45],
    [35.95,11.2,2.75,49,12,3.45], [36.6,11.0,3.23,49,1.58,2.7],
    [37.17,10.88,3.2,49,.52,1.4], [37.5,10.82,3.1,49,.50,1.37],
    [38.86,11.08,2.92,49,.50,1.37], [39.8,11.52,3.22,49,.52,1.38],
    [40.72,11.18,3.5,49,.52,1.46], [41.21,10.97,4.5,49,1.78,2.36],
    [41.8,10.81,10.62,49,12.2,3.23], [42.8,11,14.72,49,23.8,3.95],
    [43.52,10.86,14.84,49,26.32,4.3], [44.23,8.8,10.7,49,14.8,3.9],
    [45.7,-1.1,-28.53,49,3.56,3.78], [46.5,-2.05,-32.09,49,2.94,3.42],
    [47.57,-.68,-28.95,49,3.21,3.54], [48.72,7.25,-4.55,48.8,7.57,3.63],
    [50,18,9.98,48,15,4.1], [50.8,-58.4,-20.85,40.45,3,3.92],
    [51.14,-69.3,-22.7,39.67,2.77,4.08], [52,-90,-23,39,2.57,4.09],
    [52.82,-106,-22.67,39.6,2.67,4.2], [53.14,-104.72,-21,40.65,3.1,4.14],
    [54,20,15,48,15.47,4.2], [54.68,20.45,15.32,48,17.2,4.5],
    [57.5,20.22,14.75,48,18.5,4.75], [59.5,20,14.25,48,21.3,4.8],
    [61,19.72,14.1,48,22.3,4.83]
  ]);
  function walkZ(t) {
    // Integral of smoothstep: acceleration and deceleration have constant sign,
    // zero jerk impulse and no residual creep during the standing hold.
    const easeDistance = x => x*x*x*(1-x*.5);
    const start = 21, stop = 35.32, braking = 1.04;
    const speed = 15/(stop-start-braking*.5);
    if (t<stop-braking) return -2-speed*(t-start);
    if (t<stop) return -17+speed*braking*easeDistance((stop-t)/braking);
    if (t<=43) return -17;
    const launch=.7, pace=1.078;
    if (t<43+launch) return -17-pace*launch*easeDistance((t-43)/launch);
    return -17-pace*(t-43-launch*.5);
  }
  function head(t) {
    const eyeWeight=smoother(20.56,21,t);
    const walkWeight=smooth(20.49,21,t)*(1-smooth(34.16,35.39,t)+smooth(43,43.74,t));
    const z=mix(fly(t,2),walkZ(t),eyeWeight);
    const x=mix(fly(t,1),N.pathX(z),eyeWeight);
    const grade=typeof Land!=='undefined'&&Land.grade ? Land.grade(x,z) : 1.55;
    const y=mix(fly(t,3),grade+1.70,smoother(19.91,21,t));
    const g=typeof Built!=='undefined'&&Built.gait ?
      Built.gait(t,walkWeight) : {pitch:0,yaw:0,roll:0,x:0,y:0,z:0};
    const az=look(t,1)*rad+g.yaw;
    const el=look(t,2)*rad+g.pitch;
    const roll=g.roll+rad*(.12*Math.sin(.62*t)-.052*Math.cos(1.32*t))*(1-smooth(16,21,t));
    const pos=v(x+g.x*Math.cos(az)-g.z*Math.sin(az), y+g.y,
      z+g.x*Math.sin(az)+g.z*Math.cos(az));
    return {pos,az,el,roll, fov:look(t,3), focus:look(t,4),
      pupil:look(t,5)*.001, at:dir(az,el)};
  }
  // The five finite areas have different topology. A pixel footprint repeats
  // on the sensor lattice; the lens, Moon and diffuse dome have physical rims.
  // Build each distribution there, then choose their 11D correspondence once
  // per capture setting. There is no frame number in the sampling recipe.
  const pair=(x=0,y=0)=>new THREE.Vector2(x,y);
  function pixelSet(n) {
    const points=[];
    if(n===1)return [pair()];
    const coprime=(x,y)=>{while(y!==0){const r=x%y;x=y;y=r;}return x===1;};
    let best=Infinity,step=1;
    // A wrapped rank-one lattice, with a generator selected for the actual
    // sub-frame count. A fixed one would be especially bad for divisors of 60.
    for(let k=1;k<=Math.floor(n/2);k++) {
      if(!coprime(n,k))continue;
      let potential=0;
      for(let i=1;i<n;i++) {
        const dx=Math.min(i,n-i)/n;
        const dy=Math.abs(i*k/n-Math.round(i*k/n));
        const r2=n*(dx*dx+dy*dy);
        potential+=1/(r2*r2*r2);
      }
      if(potential<best) {best=potential;step=k;}
    }
    let shift=0,bias=Infinity;
    for(let k=0;k<n;k++) {
      let xy=0;
      for(let i=0;i<n;i++)xy+=(i+.5-n/2)*((step*i+k)%n+.5-n/2);
      if(Math.abs(xy)<bias) {bias=Math.abs(xy);shift=k;}
    }
    for(let i=0;i<n;i++)points.push(pair(
      (i+.5)/n-.5,((step*i+shift)%n+.5)/n-.5));
    return points;
  }
  function apertureSet(n,turn) {
    const pts=[];
    const rings=Math.floor(n/2);
    // Equal-area annular strata. Paired opposite sites put the centroid
    // exactly at the optical axis, even for very small sample counts.
    if(n&1)pts.push(pair());
    if(!rings)return pts;
    let pitch=0,best=Infinity;
    for(let k=1;k<97;k++) {
      const d=k*Math.PI/97;
      let cost=0,x=0,y=0;
      for(let i=0;i<rings;i++) {
        const r2=(2*i+1+(n&1))/n;
        x+=r2*Math.cos(2*i*d);
        y+=r2*Math.sin(2*i*d);
        for(let j=Math.max(0,i-21);j<i;j++) {
          const u2=(2*j+1+(n&1))/n;
          const q=2*Math.sqrt(r2*u2)*Math.abs(Math.cos((i-j)*d));
          const dist=n*(r2+u2-q);
          cost+=8/(.01+dist*dist);
        }
      }
      // Scatter the angular quadrature residual as well as the sites.
      cost+=1.51*(x*x+y*y)/(1+rings*.1);
      if(cost<best){pitch=d;best=cost;}
    }
    for(let i=0;i<rings;i++) {
      const angle=pitch*i+turn;
      const radius=Math.sqrt((2*i+1+(n&1))/n);
      const site=pair(Math.cos(angle)*radius,Math.sin(angle)*radius);
      pts.push(site,site.clone().negate());
    }
    return pts;
  }
  function blockerSet(n) {
    // Nearest-site retrieval already contributes one box reconstruction.
    // Convolving with three more gives a non-negative cubic spline response
    // to the transition from one occluder to another. Invert the CDF of the
    // three-box convolution in the unit square rather than dedicating
    // another six correlated dimensions to its independent variates.
    const quantile=value=>{
      const p=Math.abs(value);
      if(p>1/3)return Math.sign(value)*(1.5-Math.cbrt(3-6*p));
      // Integrate (3/4 - x^2) from zero; this branch lies in [-.5,.5].
      let x=value*4/3;
      for(let j=0;j<5;j++)x-=(x*(.75-x*x/3)-value)/(.75-x*x);
      return x;
    };
    return pixelSet(n).map(p=>pair(quantile(p.x),quantile(p.y)));
  }
  function arrange(set,previous,seed,scale=1) {
    const n=set.length;
    if(n<3)return set;
    const random=N.rng(seed);
    // Select the correspondence with the least first-moment, radial and
    // adjacent-time alias. A systematic dependence between pupil and time
    // gives a different defocus coma on the way into and out of a head turn.
    let best=Infinity,result;
    const columns=previous.map(f=>{
      const mean=f.reduce((a,b)=>a+b,0)/n;
      const RMS=Math.sqrt(f.reduce((a,b)=>a+(b-mean)**2,0)/n);
      return f.map(x=>(x-mean)/Math.max(1.e-8,RMS));
    });
    for(let c=0;c<Math.min(487,123+8*n);c++) {
      const q=[...set];
      for(let i=n-1;i>0;i--) {
        const j=Math.floor(random()*(i+1));
        [q[j],q[i]]=[q[i],q[j]];
      }
      let energy=0;
      for(const col of columns) {
        let x=0,y=0,r=0;
        for(let j=0;j<n;j++) {
          const dot=q[j],value=col[j];
          x+=dot.x*value;
          y+=dot.y*value;
          r+=dot.lengthSq()*value;
        }
        energy+=(x*x+y*y+.45*r*r*scale*scale)*scale*scale/(n*n);
      }
      for(let i=1;i<n;i++) {
        const d=scale*scale*q[i].distanceToSquared(q[i-1]);
        energy+=.0027/(n*(.033+d));
      }
      if(energy<best) {best=energy;result=q;}
    }
    return result;
  }
  function sequence(n) {
    const ids=Array.from({length:n},(_,i)=>i);
    const shutter=ids.map(i=>(i+.5)/n-.5);
    const axes=[shutter,shutter.map(t=>t*t)];
    const add=points=>{
      axes.push(points.map(p=>p.x),points.map(p=>p.y));
      return points;
    };
    const px=add(arrange(pixelSet(n),axes,64071,2));
    const pupil=add(arrange(apertureSet(n,.73),axes,277311));
    const lunar=add(arrange(apertureSet(n,1.151),axes,99342));
    const diffuse=add(arrange(apertureSet(n,.241),axes,631433));
    // At grazing incidences a single range texel on the lunar projection
    // spans many image samples. Integrate over its own area independently
    // of the aperture, lens position, exposure timing and sky direction.
    const chord=arrange(blockerSet(n),axes,744239);
    return ids.map(i=>{
      const h=diffuse[i];
      return {disk:pupil[i],tap:lunar[i],chord:chord[i],
        hemi:v(h.x,Math.sqrt(Math.max(0.,1.-h.lengthSq())),h.y),
        dt:shutter[i]/120,px:px[i].x,py:px[i].y};
    });
  }
  function optics(camera,view,w,h,dither) {
    camera.near=.094; camera.far=6200;
    camera.fov=view.fov; camera.aspect=w/h;
    camera.position.copy(view.pos);
    camera.rotation.set(view.el,-view.az,view.roll,'YXZ');
    camera.updateProjectionMatrix();
    if(dither) {
      const delta=v(dither.disk.x,dither.disk.y,0).multiplyScalar(view.pupil*.5);
      const m=camera.projectionMatrix.elements;
      m[8]+=2*dither.px/w-m[0]*delta.x/view.focus;
      m[9]+=2*dither.py/h-m[5]*delta.y/view.focus;
      camera.position.add(delta.applyQuaternion(camera.quaternion));
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    }
    camera.updateMatrixWorld(true);
  }
  Object.assign(N,{head,walkZ,sequence,optics});
})();
