// ===================== WATER =====================
const RIPPLES = Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, -99, 0)); let ripI = 0;
function addRipple(x, z, s = 1) { RIPPLES[ripI].set(x, z, G.uniforms.uTime.value, s); ripI = (ripI + 1) % 8; }
let waterMat, fallMat, mistPts;
const waterU = { uRain: { value: 0 } };
function buildWater() {
  waterMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {}]),
    vertexShader: `attribute vec2 flow; varying vec3 vW; varying vec2 vFlow;
      #include <fog_pars_vertex>
      void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vFlow=flow; vec4 mvPosition=viewMatrix*w; gl_Position=projectionMatrix*mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: NOISE_GLSL + `
      uniform sampler2D uHeight; uniform float uTime,uRain,uNight; uniform vec3 uSunDir,uSunCol,uZen,uHor; uniform vec4 uRip[8];
      varying vec3 vW; varying vec2 vFlow;
      #include <fog_pars_fragment>
      float tH(vec2 p){ vec2 uv=((p+${HALF.toFixed(1)})/${CELL.toFixed(4)}+.5)/${(TN + 1).toFixed(1)}; return texture2D(uHeight,uv).r; }
      float wave(vec2 p){
        vec2 f=vFlow*uTime; float h=0.;
        h+=sin(dot(p,vec2(.8,.6))*1.3+uTime*1.6)*.04; h+=sin(dot(p,vec2(-.5,.9))*2.3+uTime*2.2)*.025;
        h+=(vnoise((p-f)*.8)-.5)*.12; h+=(vnoise((p-f*1.3)*2.6+11.)-.5)*.05;
        for(int i=0;i<8;i++){ vec4 r=uRip[i]; float age=uTime-r.z; if(age<0.||age>3.5) continue; float d=length(p-r.xy); float fr=age*1.5;
          h+=sin((d-fr)*9.)*exp(-abs(d-fr)*2.2)*exp(-age*1.2)*r.w*.07; }
        if(uRain>.01){ vec2 cell=floor(p*1.4); float rh=hash12(cell); float ph=fract(uTime*1.7+rh); vec2 c=(cell+.5+(vec2(hash12(cell+3.),hash12(cell+7.))-.5)*.6)/1.4; float d=length(p-c);
          h+=sin(d*45.-ph*22.)*exp(-d*10.)*(1.-ph)*uRain*.025; }
        return h; }
      void main(){
        float th=tH(vW.xz); float depth=vW.y-th; if(depth<-.03) discard;
        float e=.07; float h0=wave(vW.xz); vec3 n=normalize(vec3(h0-wave(vW.xz+vec2(e,0.)),e,h0-wave(vW.xz+vec2(0.,e))));
        vec3 V=normalize(cameraPosition-vW); bool below=V.y<0.; if(below) n=-n;
        float fres=.02+.98*pow(1.-max(dot(n,V),0.),5.);
        vec3 R=reflect(-V,n); vec3 sky=mix(uHor,uZen,pow(max(R.y,0.),.5));
        float sd=max(dot(R,uSunDir),0.); float spec=pow(sd,260.)*7.+pow(sd,22.)*.18;
        float ab=1.-exp(-depth*.42);
        vec3 lightAmt=uSunCol*max(uSunDir.y,0.)*.55+uZen*.55+vec3(.015);
        vec3 body=mix(vec3(.10,.30,.26),vec3(.015,.07,.09),ab)*lightAmt*1.4;
        vec3 col=below?mix(vec3(.04,.18,.2),sky,.35):mix(body,sky,fres)+uSunCol*spec*(1.-uNight*.9);
        float fn=vnoise(vW.xz*3.+vFlow*uTime*1.5)*.6+vnoise(vW.xz*7.-uTime*.3)*.4;
        float flowF=length(vFlow);
        float foam=smoothstep(.4,.0,depth)*smoothstep(.35,.75,fn)+flowF*.3*smoothstep(.62,.88,fn)*smoothstep(1.6,.2,depth);
        col=mix(col,vec3(.9,.93,.95)*(lightAmt*1.2+.05),clamp(foam,0.,1.)*.75);
        float alpha=below?.88:clamp(mix(.3,.97,ab)+fres*.45+foam,0.,1.)*smoothstep(-.03,.1,depth);
        gl_FragColor=vec4(col,alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`
  });
  Object.assign(waterMat.uniforms, { uHeight: { value: heightTex }, uTime: G.uniforms.uTime, uRain: waterU.uRain, uNight: G.uniforms.uNight, uSunDir: G.uniforms.uSunDir, uSunCol: G.uniforms.uSunCol, uZen: skyU.uZen, uHor: skyU.uHor, uRip: { value: RIPPLES } });
  // lakes
  for (const L of LAKES) {
    const g = new THREE.PlaneGeometry(L.r * 2.5, L.r * 2.5, 1, 1); g.rotateX(-Math.PI / 2); g.setAttribute('flow', new THREE.BufferAttribute(new Float32Array(8), 2));
    const m = new THREE.Mesh(g, waterMat); m.position.set(L.x, L.level, L.z); m.renderOrder = 2; G.scene.add(m);
  }
  // rivers
  RIVERS.forEach((R, ri) => {
    const pts = R.pts, pos = [], flow = [], idx = []; const half = R.w + 7; let row = 0;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i]; const t = p.userData / R.len; const s = lerp(R.s0, R.s1, t);
      if (ri === 1 && Math.hypot(p.x - LAKES[0].x, p.z - LAKES[0].z) < LAKES[0].r * .9) continue;
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1;
      const nx = -dz / l, nz = dx / l; const sp = ri === 0 ? 1.6 : 1.1;
      for (const side of [-1, 0, 1]) { pos.push(p.x + nx * half * side, s, p.z + nz * half * side); flow.push(dx / l * sp * (side === 0 ? 1.2 : .7), dz / l * sp * (side === 0 ? 1.2 : .7)); }
      if (row > 0) { const o = (row - 1) * 3; idx.push(o, o + 3, o + 1, o + 1, o + 3, o + 4, o + 1, o + 4, o + 2, o + 2, o + 4, o + 5); }
      row++;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('flow', new THREE.Float32BufferAttribute(flow, 2)); g.setIndex(idx); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, waterMat); m.renderOrder = 2; G.scene.add(m);
  });
  buildWaterfall();
  buildMarshPlants();
}
const FALL = { x: 40, z: -99, top: 21.2, pos: new THREE.Vector3() };
function buildWaterfall() {
  const R = RIVERS[0]; const end = R.pts[R.pts.length - 1], prev = R.pts[R.pts.length - 3];
  const dx = end.x - prev.x, dz = end.z - prev.z, l = Math.hypot(dx, dz); const fx = dx / l, fz = dz / l, sx = -fz, sz = fx;
  const W = 9, rows = 24, cols = 8, pos = [], uv = [], idx = []; let f = 0; const bottom = -.6;
  const centers = [];
  for (let r = 0; r <= rows; r++) {
    const v = r / rows; const y = lerp(R.s1 + .05, bottom, Math.pow(v, 1.15));
    f = Math.max(f + (r ? .12 : 0), f); for (let k = 0; k < 60 && getH(end.x + fx * f, end.z + fz * f) > y - .6; k++) f += .25;
    const cx = end.x + fx * (f + .3 + v * v * 1.5), cz = end.z + fz * (f + .3 + v * v * 1.5); centers.push([cx, y, cz]);
    const ww = W * (1 + v * .25);
    for (let c = 0; c <= cols; c++) { const u = c / cols; pos.push(cx + sx * (u - .5) * ww, y, cz + sz * (u - .5) * ww); uv.push(u, v); }
    if (r < rows) for (let c = 0; c < cols; c++) { const a = r * (cols + 1) + c; idx.push(a, a + cols + 1, a + 1, a + 1, a + cols + 1, a + cols + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  fallMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {}]),
    vertexShader: `varying vec2 vUv;
      #include <fog_pars_vertex>
      void main(){ vUv=uv; vec4 mvPosition=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: NOISE_GLSL + `uniform float uTime; uniform vec3 uSunCol,uZen; varying vec2 vUv;
      #include <fog_pars_fragment>
      void main(){ float n1=vnoise(vec2(vUv.x*16.,vUv.y*4.-uTime*2.4)), n2=vnoise(vec2(vUv.x*38.,vUv.y*9.-uTime*3.4));
        float st=n1*.6+n2*.4; float a=smoothstep(.22,.7,st)*.7+.25; a*=smoothstep(0.,.14,vUv.x)*smoothstep(1.,.86,vUv.x);
        a=min(1.,a+smoothstep(.85,1.,vUv.y)*.4);
        vec3 col=mix(vec3(.5,.66,.7),vec3(.97,.99,1.),st)*(uSunCol*.55+uZen*.65+.06);
        gl_FragColor=vec4(col,a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`
  });
  Object.assign(fallMat.uniforms, { uTime: G.uniforms.uTime, uSunCol: G.uniforms.uSunCol, uZen: skyU.uZen });
  const m = new THREE.Mesh(g, fallMat); m.renderOrder = 3; G.scene.add(m);
  const base = centers[centers.length - 1]; FALL.pos.set(base[0], 0, base[2]); FALL.x = base[0]; FALL.z = base[2];
  // mist (GPU animated points)
  const n = 160, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = Math.random(); a[i * 3 + 1] = Math.random(); a[i * 3 + 2] = Math.random(); }
  const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(a, 3));
  const mm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: G.uniforms.uTime, uBase: { value: FALL.pos }, uCol: G.uniforms.uSunCol, uZen: skyU.uZen },
    vertexShader: `uniform float uTime; uniform vec3 uBase; varying float vA; void main(){ float ph=fract(uTime*.12+position.x); vec3 p=uBase+vec3((position.y-.5)*12.+sin(ph*6.+position.z*9.)*1.5, ph*9., (position.z-.5)*6.+ph*5.);
      vA=sin(ph*3.1416)*.35; vec4 mv=modelViewMatrix*vec4(p,1.); gl_PointSize=min(400.,(220.+ph*500.)/-mv.z); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 uCol,uZen; varying float vA; void main(){ float d=length(gl_PointCoord-.5); float a=smoothstep(.5,0.,d)*vA; gl_FragColor=vec4((uCol*.5+uZen*.6+.1),a);
      #include <colorspace_fragment>
    }` });
  mistPts = new THREE.Points(mg, mm); mistPts.frustumCulled = false; mistPts.renderOrder = 4; G.scene.add(mistPts);
}
function buildMarshPlants() {
  const L = LAKES[1]; const rnd = mulberry32(55);
  const reedG = (() => { const g = makeGrassClump(9); g.scale(.9, 2.6, .9); const c = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < c.length / 3; i++) { const t = g.attributes.uv.getY(i); c[i * 3] = .25 + t * .35; c[i * 3 + 1] = .35 + t * .25; c[i * 3 + 2] = .12; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; })();
  const reeds = new Scatter('reeds', [{ geo: reedG, mat: plantMat }], 100, .6);
  for (let i = 0; i < 700; i++) { const a = rnd() * TAU, d = L.r * (.75 + rnd() * .45); const x = L.x + Math.cos(a) * d, z = L.z + Math.sin(a) * d; const h = getH(x, z); if (h < L.level - .7 || h > L.level + 1.4) continue; reeds.add(x, h - .05, z, rnd() * TAU, .7 + rnd() * .5, null); }
  for (let i = 0; i < 260; i++) { const a = rnd() * TAU, d = LAKES[0].r * (.9 + rnd() * .2); const x = LAKES[0].x + Math.cos(a) * d, z = LAKES[0].z + Math.sin(a) * d; const h = getH(x, z); if (h < -.6 || h > .9) continue; reeds.add(x, h - .05, z, rnd() * TAU, .6 + rnd() * .4, null); }
  reeds.build();
  const padG = new THREE.CircleGeometry(.45, 12, .3, TAU - .6); padG.rotateX(-Math.PI / 2); const pc = new Float32Array(padG.attributes.position.count * 3); for (let i = 0; i < pc.length; i += 3) { pc[i] = .2; pc[i + 1] = .42; pc[i + 2] = .14; } padG.setAttribute('color', new THREE.BufferAttribute(pc, 3));
  const pads = new Scatter('pads', [{ geo: padG, mat: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, side: THREE.DoubleSide }) }], 100, .5);
  for (let i = 0; i < 90; i++) { const a = rnd() * TAU, d = L.r * rnd() * .8; const x = L.x + Math.cos(a) * d, z = L.z + Math.sin(a) * d; if (getH(x, z) > L.level - .2) continue; pads.add(x, L.level + .02, z, rnd() * TAU, .7 + rnd() * .8, null); }
  pads.build();
}

// ===================== PARTICLES (pooled, single draw call) =====================
const FX = { n: 900, i: 0 };
function buildFX() {
  const n = FX.n; FX.pos = new Float32Array(n * 3); FX.vel = new Float32Array(n * 3); FX.life = new Float32Array(n); FX.max = new Float32Array(n); FX.size = new Float32Array(n); FX.col = new Float32Array(n * 4); FX.grav = new Float32Array(n); FX.sz0 = new Float32Array(n); FX.a0 = new Float32Array(n);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(FX.pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('size', new THREE.BufferAttribute(FX.size, 1).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aCol', new THREE.BufferAttribute(FX.col, 4).setUsage(THREE.DynamicDrawUsage));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false,
    vertexShader: `attribute float size; attribute vec4 aCol; varying vec4 vC; void main(){ vC=aCol; vec4 mv=modelViewMatrix*vec4(position,1.); gl_PointSize=size*600./-mv.z; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `varying vec4 vC; void main(){ float d=length(gl_PointCoord-.5); if(d>.5) discard; gl_FragColor=vec4(vC.rgb,vC.a*smoothstep(.5,.15,d));
    #include <colorspace_fragment>
    }` });
  FX.geo = g; FX.points = new THREE.Points(g, m); FX.points.frustumCulled = false; FX.points.renderOrder = 5; G.scene.add(FX.points);
}
function emit(x, y, z, vx, vy, vz, life, size, r, g, b, a = 1, grav = 1) {
  const i = FX.i; FX.i = (FX.i + 1) % FX.n;
  FX.pos[i * 3] = x; FX.pos[i * 3 + 1] = y; FX.pos[i * 3 + 2] = z; FX.vel[i * 3] = vx; FX.vel[i * 3 + 1] = vy; FX.vel[i * 3 + 2] = vz;
  FX.life[i] = life; FX.max[i] = life; FX.sz0[i] = size; FX.col[i * 4] = r; FX.col[i * 4 + 1] = g; FX.col[i * 4 + 2] = b; FX.col[i * 4 + 3] = a; FX.a0[i] = a; FX.grav[i] = grav;
}
function burst(x, y, z, n, spread, up, life, size, r, g, b, grav = 1, a = 1) { for (let k = 0; k < n; k++) emit(x, y, z, (Math.random() - .5) * spread, up * (.5 + Math.random()), (Math.random() - .5) * spread, life * (.6 + Math.random() * .6), size * (.6 + Math.random() * .8), r, g, b, a, grav); }
function updateFX(dt) {
  const P = FX.pos, V = FX.vel; let any = false;
  for (let i = 0; i < FX.n; i++) {
    if (FX.life[i] <= 0) { if (FX.size[i] !== 0) { FX.size[i] = 0; any = true; } continue; }
    any = true; FX.life[i] -= dt; const t = FX.life[i] / FX.max[i];
    V[i * 3 + 1] -= 9.8 * FX.grav[i] * dt; const dr = Math.exp(-1.5 * dt); V[i * 3] *= dr; V[i * 3 + 2] *= dr;
    P[i * 3] += V[i * 3] * dt; P[i * 3 + 1] += V[i * 3 + 1] * dt; P[i * 3 + 2] += V[i * 3 + 2] * dt;
    FX.size[i] = FX.sz0[i] * (FX.grav[i] < 0.2 ? (1.6 - t * .6) : 1) * (t > 0 ? 1 : 0); FX.col[i * 4 + 3] = Math.min(1, t * 2.5) * FX.a0[i];
  }
  if (any) { FX.geo.attributes.position.needsUpdate = true; FX.geo.attributes.size.needsUpdate = true; FX.geo.attributes.aCol.needsUpdate = true; }
}
