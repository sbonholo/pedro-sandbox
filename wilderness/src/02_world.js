// ===================== WORLD: TERRAIN, WATER LAYOUT, SKY, LIGHT =====================
const WORLD = 800, HALF = 400, TN = 320, CELL = WORLD / TN, BOUND = 362;
const HM = new Float32Array((TN + 1) * (TN + 1));
const LAKES = [
  { id: 'lake', name: 'Mirror Lake', x: 40, z: -38, r: 58, level: 0, depth: 7 },
  { id: 'marsh', name: 'Reed Marsh', x: -135, z: 150, r: 26, level: 3.2, depth: 2.4 },
];
const RIVER_DEF = [
  { pts: [[-40, -350], [-22, -305], [-48, -255], [-12, -205], [28, -165], [18, -128], [40, -99]], s0: 27, s1: 21.2, w: 6.5 },
  { pts: [[44, 14], [32, 52], [20, 92], [-14, 138], [-30, 196], [-72, 248], [-62, 306], [-52, 392]], s0: 0, s1: -6.5, w: 7.5 },
];
const SPAWN = { x: -8, z: 42 };
const LANDMARKS = [
  { id: 'camp', name: 'Wayfarer\'s Rest', x: -8, z: 42, r: 7, flat: 6, desc: 'A cold fire ring. Someone camped here, long ago.', hidden: true },
  { id: 'cabin', name: 'Abandoned Cabin', x: -55, z: 78, r: 9, flat: 8, desc: 'A trapper\'s cabin, swallowed slowly by the forest.' },
  { id: 'lake', name: 'Mirror Lake', x: 40, z: -38, r: 60, desc: 'Still water that holds the whole sky.' },
  { id: 'falls', name: 'Thunder Falls', x: 40, z: -94, r: 18, desc: 'The Silverrun leaps from the high plateau.' },
  { id: 'ruins', name: 'Sunken Colonnade', x: 160, z: 62, r: 16, flat: 11, desc: 'Pillars of a people who sang to stone.' },
  { id: 'elder', name: 'The Elder Tree', x: -150, z: -12, r: 12, flat: 9, desc: 'Older than the mountains, some say.' },
  { id: 'cave', name: 'Crystal Hollow', x: 216, z: -72, r: 14, flat: 12, desc: 'Light lives under the hill.' },
  { id: 'circle', name: 'Circle of Wardens', x: -60, z: -200, r: 13, flat: 9, desc: 'Nine stones keep a promise no one remembers.' },
  { id: 'tower', name: 'Fallen Watchtower', x: 112, z: 198, r: 8, flat: 6, desc: 'It watched for something. It still leans that way.' },
  { id: 'marsh', name: 'Reed Marsh', x: -135, z: 150, r: 30, desc: 'Frogs, reeds and the smell of rain.' },
  { id: 'summit', name: 'Skyreach Summit', x: -282, z: -282, r: 14, desc: 'The whole wilderness, at your feet.' },
];
const TRAILS = [[[-8, 42], [-30, 60], [-55, 74]], [[-8, 42], [8, 28], [22, 20]], [[-8, 42], [42, 72], [100, 74], [152, 62]], [[-55, 74], [-100, 40], [-146, -4]], [[22, 20], [70, 18], [110, 0], [170, -40], [210, -62]]];

// ---- River splines ----
const RIVERS = RIVER_DEF.map(r => {
  const raw = r.pts.map(p => new THREE.Vector3(p[0], 0, p[1]));
  const curve = new THREE.CatmullRomCurve3(raw, false, 'centripetal');
  const len = curve.getLength(); const n = Math.max(8, Math.ceil(len / 5));
  const pts = curve.getSpacedPoints(n); const segs = [];
  let acc = 0;
  for (let i = 0; i < pts.length; i++) { if (i > 0) acc += pts[i].distanceTo(pts[i - 1]); pts[i].userData = acc; }
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    segs.push({ ax: a.x, az: a.z, bx: b.x, bz: b.z, la: a.userData / len, lb: b.userData / len, minx: Math.min(a.x, b.x) - 30, maxx: Math.max(a.x, b.x) + 30, minz: Math.min(a.z, b.z) - 30, maxz: Math.max(a.z, b.z) + 30 });
  }
  return { ...r, pts, segs, len };
});
const RQ = { d: 1e9, s: -1e9, t: 0, dx: 0, dz: 1, w: 0, river: -1 };
function riverQuery(x, z) {
  RQ.d = 1e9; RQ.s = -1e9; RQ.river = -1;
  for (let ri = 0; ri < RIVERS.length; ri++) {
    const R = RIVERS[ri];
    for (const s of R.segs) {
      if (x < s.minx || x > s.maxx || z < s.minz || z > s.maxz) continue;
      const vx = s.bx - s.ax, vz = s.bz - s.az, l2 = vx * vx + vz * vz;
      let t = ((x - s.ax) * vx + (z - s.az) * vz) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const px = s.ax + vx * t, pz = s.az + vz * t; const d = Math.hypot(x - px, z - pz);
      if (d < RQ.d) { RQ.d = d; const u = lerp(s.la, s.lb, t); RQ.t = u; RQ.s = lerp(R.s0, R.s1, u); const l = Math.sqrt(l2); RQ.dx = vx / l; RQ.dz = vz / l; RQ.w = R.w; RQ.river = ri; }
    }
  }
  return RQ;
}
function distToPolyline(x, z, pts) { let best = 1e9; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; const vx = b[0] - a[0], vz = b[1] - a[1]; let t = ((x - a[0]) * vx + (z - a[1]) * vz) / (vx * vx + vz * vz); t = clamp(t, 0, 1); const d = Math.hypot(x - a[0] - vx * t, z - a[1] - vz * t); if (d < best) best = d; } return best; }
function trailMask(x, z) { let d = 1e9; for (const t of TRAILS) d = Math.min(d, distToPolyline(x, z, t)); return 1 - smoothstep(.9, 2.4, d + N3(x * .2, z * .2) * .6); }

// ---- Height function ----
function hBase(x, z) {
  let h = 7 + fbm(x * .0045, z * .0045, 5) * 14 + fbm(x * .02 + 7, z * .02 - 3, 3) * 2.4;
  h += smoothstep(-86, -101, z) * 21;                                   // northern plateau + cliff
  const e = Math.max(Math.abs(x), Math.abs(z));
  h += smoothstep(235, 372, e) * (52 + ridged(x * .008, z * .008) * 60);  // ring of mountains
  const ds = Math.hypot(x + 285, z + 285); h += Math.exp(-(ds * ds) / (2 * 62 * 62)) * 72; // summit
  const dc = Math.hypot(x - 222, z + 74); h += Math.exp(-dc * dc / (2 * 42 * 42)) * 15;  // cave hill
  return h;
}
for (const L of LANDMARKS) if (L.flat) L.h = hBase(L.x, L.z);
function hFinal(x, z) {
  let h = hBase(x, z);
  for (const L of LANDMARKS) { if (!L.flat) continue; const d = Math.hypot(x - L.x, z - L.z); if (d < L.flat + 10) { const m = 1 - smoothstep(L.flat, L.flat + 10, d); h = lerp(h, L.h, m); } }
  for (const L of LAKES) {
    const d = Math.hypot(x - L.x, z - L.z) * (1 + N3(x * .03, z * .03) * .07);
    const rim = smoothstep(L.r * .98, L.r * 1.12, d) * (1 - smoothstep(L.r * 1.35, L.r * 1.75, d));
    if (rim > 0) h = Math.max(h, lerp(h, L.level + 1.1, rim));
    const m = 1 - smoothstep(L.r * .72, L.r * 1.02, d);
    if (m > 0) { const bowl = L.level - .9 - (1 - Math.min(1, (d / L.r) ** 2)) * L.depth; h = lerp(h, bowl, m); }
  }
  const R = riverQuery(x, z);
  if (R.d < 16) {
    const bed = R.s - 2.2 + smoothstep(0, R.w, R.d) * 1.4;
    const m = 1 - smoothstep(R.w * .55, R.w + 8, R.d);
    if (h > bed) h -= m * (h - bed);
  }
  return h;
}

// ---- Height sampling (exactly matches mesh triangulation) ----
function getH(x, z) {
  let fx = (x + HALF) / CELL, fz = (z + HALF) / CELL;
  fx = fx < 0 ? 0 : fx > TN - .0001 ? TN - .0001 : fx; fz = fz < 0 ? 0 : fz > TN - .0001 ? TN - .0001 : fz;
  const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, W = TN + 1;
  const ha = HM[j * W + i], hb = HM[(j + 1) * W + i], hc = HM[(j + 1) * W + i + 1], hd = HM[j * W + i + 1];
  if (u + v <= 1) return ha + (hd - ha) * u + (hb - ha) * v;
  return hc + (hb - hc) * (1 - u) + (hd - hc) * (1 - v);
}
function getNormal(x, z, out) { const e = 1; out.set(getH(x - e, z) - getH(x + e, z), 2 * e, getH(x, z - e) - getH(x, z + e)).normalize(); return out; }
function waterLevel(x, z) {
  let lv = -1e9;
  for (const L of LAKES) { const dx = x - L.x, dz = z - L.z; if (dx * dx + dz * dz < (L.r * 1.15) ** 2) lv = Math.max(lv, L.level); }
  const R = riverQuery(x, z); if (R.d < R.w + 7) lv = Math.max(lv, R.s);
  return lv;
}
function waterDepth(x, z) { return waterLevel(x, z) - getH(x, z); }

// ---- Terrain mesh ----
let terrainMesh, terrainMat, heightTex;
async function buildTerrain(progress) {
  const W = TN + 1;
  for (let j = 0; j < W; j++) {
    for (let i = 0; i < W; i++) HM[j * W + i] = hFinal(-HALF + i * CELL, -HALF + j * CELL);
    if (j % 40 === 0) { progress(j / W * .25); await yieldFrame(); }
  }
  const pos = new Float32Array(W * W * 3), mask = new Float32Array(W * W * 2), uv = new Float32Array(W * W * 2);
  for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i, x = -HALF + i * CELL, z = -HALF + j * CELL;
    pos[k * 3] = x; pos[k * 3 + 1] = HM[k]; pos[k * 3 + 2] = z; uv[k * 2] = i / TN; uv[k * 2 + 1] = j / TN;
    const wl = waterLevel(x, z); const shore = wl > -1e8 ? 1 - smoothstep(.2, 2.2, HM[k] - wl) : 0;
    mask[k * 2] = shore; mask[k * 2 + 1] = trailMask(x, z);
  }
  const idx = new Uint32Array(TN * TN * 6); let o = 0;
  for (let j = 0; j < TN; j++) for (let i = 0; i < TN; i++) {
    const a = j * W + i, b = (j + 1) * W + i, c = (j + 1) * W + i + 1, d = j * W + i + 1;
    idx[o++] = a; idx[o++] = b; idx[o++] = d; idx[o++] = b; idx[o++] = c; idx[o++] = d;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('aMask', new THREE.BufferAttribute(mask, 2)); geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.computeVertexNormals(); geo.computeBoundingSphere();
  // half-float heightmap texture for water shading
  const hd = new Uint16Array(W * W); for (let k = 0; k < W * W; k++) hd[k] = THREE.DataUtils.toHalfFloat(HM[k]);
  heightTex = new THREE.DataTexture(hd, W, W, THREE.RedFormat, THREE.HalfFloatType); heightTex.minFilter = heightTex.magFilter = THREE.LinearFilter; heightTex.needsUpdate = true;
  const detail = canvasTex(256, 256, (g, w, h) => { const im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const n = .5 + .25 * N1(x / 9, y / 9) + .15 * N2(x / 3, y / 3) + .1 * (Math.random() - .5); const v = clamp(n, 0, 1) * 255; const i = (y * w + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); }, true, false);
  terrainMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .94, metalness: 0 });
  terrainMat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uTime: G.uniforms.uTime, uWet: G.uniforms.uWet, uSnow: G.uniforms.uSnow, uDetail: { value: detail }, uLake: { value: new THREE.Vector4(LAKES[0].x, LAKES[0].z, LAKES[0].r, LAKES[0].level) }, uSunCol: G.uniforms.uSunCol });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aMask; varying vec3 vWPos; varying vec3 vWN; varying vec2 vMask;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWPos=(modelMatrix*vec4(transformed,1.)).xyz; vWN=normalize(mat3(modelMatrix)*objectNormal); vMask=aMask;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + NOISE_GLSL + `
      uniform float uTime,uWet,uSnow; uniform sampler2D uDetail; uniform vec4 uLake; uniform vec3 uSunCol; varying vec3 vWPos; varying vec3 vWN; varying vec2 vMask;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      {
        vec2 p=vWPos.xz; float slope=1.-clamp(vWN.y,0.,1.);
        float n=fbm3(p*.07), n2=vnoise(p*.55), big=vnoise(p*.011);
        float det=texture2D(uDetail,p*.21).r, det2=texture2D(uDetail,p*.043).r;
        vec3 gA=vec3(.115,.25,.055), gB=vec3(.21,.36,.085), dry=vec3(.36,.36,.14), moss=vec3(.09,.19,.07);
        vec3 grass=mix(gA,gB,n); grass=mix(grass,dry,smoothstep(.55,.85,big)*.55); grass=mix(grass,moss,smoothstep(.6,.9,n2)*.35);
        vec3 dirt=mix(vec3(.24,.17,.10),vec3(.33,.25,.15),n2);
        vec3 rock=mix(vec3(.23,.21,.19),vec3(.37,.34,.30),det2)*(.8+.4*n);
        vec3 sand=mix(vec3(.55,.48,.33),vec3(.42,.36,.25),n2);
        vec3 snow=vec3(.86,.9,.96);
        float rockW=smoothstep(.27,.42,slope+n2*.09-.04);
        float dirtW=max(smoothstep(.15,.26,slope+n*.08)*(1.-rockW), vMask.y*.92);
        float sandW=vMask.x*(1.-rockW);
        vec3 c=grass; c=mix(c,dirt,dirtW); c=mix(c,sand,sandW); c=mix(c,rock,rockW);
        float snowW=smoothstep(50.,64.,vWPos.y+n*8.)*(1.-rockW*.55) + uSnow*smoothstep(.55,.85,vWN.y)*(1.-sandW*.5);
        c=mix(c,snow,clamp(snowW,0.,1.));
        c*= .72+.56*det; c*= mix(1.,.62,uWet*(1.-clamp(snowW,0.,1.)));
        // underwater darkening + caustics
        float dl=length(p-uLake.xy);
        if(vWPos.y<uLake.w && dl<uLake.z*1.05){ float dep=uLake.w-vWPos.y; c*=mix(vec3(1.),vec3(.45,.75,.7),clamp(dep*.25,0.,1.));
          vec2 q=p*.45; float ca=abs(sin(q.x*3.+uTime*1.3+sin(q.y*2.+uTime))*sin(q.y*3.2-uTime*1.1+sin(q.x*2.3)));
          c+=pow(ca,6.)*uSunCol*.18*exp(-dep*.2); }
        diffuseColor.rgb=c;
      }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.32,uWet*.9);');
  };
  terrainMesh = new THREE.Mesh(geo, terrainMat); terrainMesh.receiveShadow = true; terrainMesh.castShadow = false;
  G.scene.add(terrainMesh);
}
const NOISE_GLSL = `
float hash12(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);return mix(mix(hash12(i),hash12(i+vec2(1,0)),u.x),mix(hash12(i+vec2(0,1)),hash12(i+vec2(1,1)),u.x),u.y);}
float fbm3(vec2 p){float s=0.,a=.5;for(int i=0;i<3;i++){s+=a*vnoise(p);p*=2.03;a*=.5;}return s/.875;}
`;

// ===================== SKY & LIGHTING =====================
let sky, sun, hemi, moonLight;
const skyU = { uSunDir: G.uniforms.uSunDir, uMoonDir: { value: new THREE.Vector3() }, uZen: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSunCol: G.uniforms.uSunCol, uCloud: { value: .3 }, uDark: { value: 0 }, uTime: G.uniforms.uTime, uNight: G.uniforms.uNight, uFlash: { value: 0 } };
function buildSky() {
  const mat = new THREE.ShaderMaterial({
    uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vDir; void main(){ vDir=position; vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position=p.xyww; }`,
    fragmentShader: NOISE_GLSL + `
    uniform vec3 uSunDir,uMoonDir,uZen,uHor,uSunCol; uniform float uCloud,uDark,uTime,uNight,uFlash; varying vec3 vDir;
    void main(){ vec3 d=normalize(vDir); float h=max(d.y,0.);
      vec3 col=mix(uHor,uZen,pow(h,.45));
      if(d.y<0.) col=mix(uHor,uHor*.55,clamp(-d.y*5.,0.,1.));
      float sd=max(dot(d,uSunDir),0.);
      col+=uSunCol*(pow(sd,6.)*.18+pow(sd,48.)*.35)*(1.-uDark*.8);
      col+=uSunCol*smoothstep(.99955,.99975,sd)*12.*(1.-uCloud*.9);
      float md=dot(d,uMoonDir); col+=vec3(.8,.86,1.)*(smoothstep(.9993,.99955,md)*2.2+pow(max(md,0.),60.)*.08)*uNight;
      // stars
      if(uNight>0.01 && d.y>0.){ vec3 sp=d*260.; vec3 ip=floor(sp); float r=hash12(ip.xy+ip.z*7.31); float st=step(.9965,r)*smoothstep(.5,.0,length(fract(sp)-.5));
        col+=vec3(.9,.95,1.)*st*uNight*(.6+.4*sin(uTime*3.+r*90.))*(1.-uCloud)*1.6;
        float mw=pow(1.-abs(dot(d,normalize(vec3(.3,.6,.74)))),9.)*fbm3(d.xz*9.); col+=vec3(.35,.38,.55)*mw*uNight*.25*(1.-uCloud); }
      // clouds
      vec2 uv=d.xz/(d.y+.14); vec2 w=vec2(uTime*.006,uTime*.0025);
      float c=fbm3(uv*1.1+w)*.65+fbm3(uv*3.3-w*1.7)*.35;
      float cov=smoothstep(1.02-uCloud*.95,1.25-uCloud*.75,c+.2)*smoothstep(0.,.18,d.y);
      vec3 cl=mix(uHor*1.05+vec3(.04),uZen*.5+uHor*.5,.3);
      vec3 lit=mix(cl, uSunCol*.9+vec3(.15), pow(sd,4.)*.6*(1.-uNight));
      lit=mix(lit, vec3(.18,.19,.21)*(1.-uNight*.85), uDark);
      col=mix(col,lit,cov*.92);
      col+=vec3(.6,.65,.9)*uFlash*(.4+cov);
      gl_FragColor=vec4(col,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  });
  sky = new THREE.Mesh(new THREE.SphereGeometry(900, 40, 20), mat); sky.renderOrder = -10; sky.frustumCulled = false; G.scene.add(sky);
  sun = new THREE.DirectionalLight(0xffffff, 2.5); sun.castShadow = true;
  sun.shadow.camera.left = sun.shadow.camera.bottom = -62; sun.shadow.camera.right = sun.shadow.camera.top = 62; sun.shadow.camera.near = 1; sun.shadow.camera.far = 420;
  sun.shadow.bias = -.0004; sun.shadow.normalBias = .045; G.scene.add(sun); G.scene.add(sun.target);
  hemi = new THREE.HemisphereLight(0xbcd6ff, 0x3a3020, .9); G.scene.add(hemi);
  G.scene.fog = new THREE.FogExp2(0xaac4d8, .0045);
}
function applyShadowQuality() {
  const q = Q(); const on = q.shadows && S.shadows;
  G.renderer.shadowMap.enabled = on; sun.castShadow = on;
  if (sun.shadow.mapSize.x !== q.shadowSize) { sun.shadow.mapSize.set(q.shadowSize, q.shadowSize); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  G.scene.traverse(o => { if (o.material) { const m = Array.isArray(o.material) ? o.material : [o.material]; m.forEach(mm => mm.needsUpdate = true); } });
}

// Colour keys for the day cycle
const CK = {
  dayZ: new THREE.Color(.16, .36, .78), dayH: new THREE.Color(.62, .76, .9), daySun: new THREE.Color(1, .93, .82),
  setZ: new THREE.Color(.2, .26, .5), setH: new THREE.Color(1, .55, .3), setSun: new THREE.Color(1, .55, .25),
  nZ: new THREE.Color(.014, .024, .062), nH: new THREE.Color(.05, .075, .13), nMoon: new THREE.Color(.45, .55, .85),
  grey: new THREE.Color(.42, .45, .5), fogDay: new THREE.Color(.62, .74, .84)
};
const ENV = { sunEl: 1, night: 0, light: 1, fogCol: new THREE.Color(), fogDen: .004, cloud: .3, dark: 0, wind: .4, rain: 0, snow: 0, storm: 0, fog: 0, flash: 0, temp: 18, underwater: false };
function updateSky(dt) {
  const tod = G.world.tod; const a = (tod - 6) / 24 * TAU;
  const sd = G.uniforms.uSunDir.value.set(Math.cos(a) * .82, Math.sin(a), .42 + Math.cos(a) * .15).normalize();
  skyU.uMoonDir.value.set(-sd.x, -sd.y * .9 + .12, -sd.z).normalize();
  const e = sd.y; ENV.sunEl = e;
  const day = smoothstep(-.06, .28, e), golden = (1 - smoothstep(.04, .3, e)) * smoothstep(-.12, .02, e);
  const night = 1 - smoothstep(-.14, .02, e); ENV.night = night; G.uniforms.uNight.value = night;
  const z = skyU.uZen.value, h = skyU.uHor.value, sc = G.uniforms.uSunCol.value;
  z.copy(CK.nZ).lerp(CK.dayZ, day); h.copy(CK.nH).lerp(CK.dayH, day);
  z.lerp(CK.setZ, golden * .6); h.lerp(CK.setH, golden * .85);
  sc.copy(CK.daySun).lerp(CK.setSun, golden);
  // weather greying
  const dark = ENV.dark; skyU.uDark.value = dark; skyU.uCloud.value = ENV.cloud;
  z.lerp(_c1.copy(CK.grey).multiplyScalar(.25 + .75 * day), dark * .85); h.lerp(_c1.copy(CK.grey).multiplyScalar(.2 + .8 * day), dark * .8);
  skyU.uFlash.value = ENV.flash;
  // lights
  const sunVis = smoothstep(-.03, .12, e);
  const useMoon = e < -.02; const ld = useMoon ? skyU.uMoonDir.value : sd;
  sun.color.copy(useMoon ? CK.nMoon : sc);
  sun.intensity = useMoon ? .62 * night * (1 - ENV.cloud * .6) : 3.0 * sunVis * (1 - dark * .78);
  hemi.color.copy(z).lerp(h, .5).multiplyScalar(1.4); hemi.groundColor.setRGB(.2, .17, .11).multiplyScalar(.25 + day * .75);
  hemi.intensity = lerp(.42, 1.15, day) * (1 - dark * .25) + ENV.flash * 2;
  G.light = ld;
  // fog
  ENV.fogCol.copy(h).lerp(z, .15);
  if (ENV.fog > 0) ENV.fogCol.lerp(_c1.setRGB(.6, .64, .66).multiplyScalar(.15 + .85 * day), ENV.fog * .7);
  const morning = smoothstep(4.5, 6.5, tod) * (1 - smoothstep(7.5, 10, tod));
  ENV.fogDen = .0032 + ENV.fog * .02 + ENV.rain * .004 + ENV.snow * .008 + morning * .004 + night * .0015;
}
