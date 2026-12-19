// ===================== WEATHER + ATMOSPHERE =====================
const WEATHERS = {
  clear: { name: 'Clear', cloud: .15, rain: 0, wind: .3, fog: 0, snow: 0, storm: 0, dark: 0 },
  cloudy: { name: 'Overcast', cloud: .62, rain: 0, wind: .55, fog: .05, snow: 0, storm: 0, dark: .18 },
  fog: { name: 'Fog', cloud: .5, rain: 0, wind: .1, fog: 1, snow: 0, storm: 0, dark: .22 },
  rain: { name: 'Rain', cloud: .88, rain: .6, wind: .65, fog: .2, snow: 0, storm: 0, dark: .45 },
  storm: { name: 'Thunderstorm', cloud: 1, rain: 1, wind: 1.15, fog: .3, snow: 0, storm: 1, dark: .72 },
  snow: { name: 'Snowfall', cloud: .82, rain: 0, wind: .45, fog: .35, snow: 1, storm: 0, dark: .3 },
  blizzard: { name: 'Blizzard', cloud: 1, rain: 0, wind: 1.3, fog: .8, snow: 1.4, storm: 0, dark: .5 },
};
const NEXT_W = { clear: [['clear', .35], ['cloudy', .4], ['fog', .12], ['snow', .05], ['rain', .08]], cloudy: [['clear', .35], ['rain', .35], ['cloudy', .15], ['snow', .08], ['fog', .07]], fog: [['clear', .5], ['cloudy', .5]], rain: [['storm', .3], ['cloudy', .45], ['rain', .25]], storm: [['rain', .6], ['cloudy', .4]], snow: [['snow', .3], ['blizzard', .15], ['cloudy', .55]], blizzard: [['snow', .7], ['cloudy', .3]] };
const WX = { cur: 'clear', hours: 5, flashT: 8, thunderQ: [], bolt: null, boltT: 0 };
let rainLines, snowPts, leafPts, motePts, flyPts, fogSprites = [];
function buildAtmosphere() {
  const q = Q(); const RN = Math.floor(5200 * (q.grass < .5 ? .5 : 1));
  // rain streaks
  { const pos = new Float32Array(RN * 6), end = new Float32Array(RN * 2); for (let i = 0; i < RN; i++) { const x = Math.random(), y = Math.random(), z = Math.random(); pos.set([x, y, z, x, y, z], i * 6); end[i * 2] = 0; end[i * 2 + 1] = 1; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aEnd', new THREE.BufferAttribute(end, 1));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uCam: { value: new THREE.Vector3() }, uTime: G.uniforms.uTime, uRain: { value: 0 }, uWindV: { value: new THREE.Vector2() }, uCol: G.uniforms.uSunCol, uNight: G.uniforms.uNight, uFlash: skyU.uFlash },
      vertexShader: `uniform vec3 uCam; uniform float uTime,uRain; uniform vec2 uWindV; attribute float aEnd; varying float vA;
        void main(){ vec3 s=position; vec3 B=vec3(46.,28.,46.); float sp=17.;
          vec3 p=vec3(uCam.x+mod(s.x*B.x-uCam.x,B.x)-B.x*.5, uCam.y+mod(s.y*B.y-uTime*sp-uCam.y,B.y)-B.y*.45, uCam.z+mod(s.z*B.z-uCam.z,B.z)-B.z*.5);
          p.xz+=uWindV*(p.y-uCam.y)*.04;
          vec3 d=normalize(vec3(uWindV.x*.5,-sp,uWindV.y*.5)); p-=d*aEnd*.75;
          vA=step(fract(s.x*91.7+s.z*37.3),uRain)*.33; vec4 mv=modelViewMatrix*vec4(p,1.); vA*=smoothstep(1.,4.,-mv.z); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `uniform vec3 uCol; uniform float uNight,uFlash; varying float vA; void main(){ if(vA<.01) discard; gl_FragColor=vec4(mix(vec3(.7,.75,.8),vec3(.25,.3,.4),uNight)+uFlash,vA);
        #include <colorspace_fragment>
      }` });
    rainLines = new THREE.LineSegments(g, m); rainLines.frustumCulled = false; rainLines.renderOrder = 6; G.scene.add(rainLines); }
  // snow
  { const n = 4000, pos = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) pos[i] = Math.random();
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uCam: rainLines.material.uniforms.uCam, uTime: G.uniforms.uTime, uSnow: { value: 0 }, uWindV: rainLines.material.uniforms.uWindV, uNight: G.uniforms.uNight },
      vertexShader: `uniform vec3 uCam; uniform float uTime,uSnow; uniform vec2 uWindV; varying float vA;
        void main(){ vec3 s=position; vec3 B=vec3(40.,24.,40.); float sp=1.3+s.x*.6; vec2 w=uWindV*uTime*.35;
          vec3 p=vec3(uCam.x+mod(s.x*B.x+w.x+sin(uTime*.8+s.z*40.)*.6-uCam.x,B.x)-B.x*.5, uCam.y+mod(s.y*B.y-uTime*sp-uCam.y,B.y)-B.y*.45, uCam.z+mod(s.z*B.z+w.y+cos(uTime*.7+s.x*40.)*.6-uCam.z,B.z)-B.z*.5);
          vA=step(fract(s.x*71.7+s.z*13.3),uSnow*.75); vec4 mv=modelViewMatrix*vec4(p,1.); gl_PointSize=(1.+s.y*1.5)*140./-mv.z; gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `uniform float uNight; varying float vA; void main(){ if(vA<.01) discard; float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(1.)*mix(1.,.35,uNight),smoothstep(.5,.1,d)*.85);
        #include <colorspace_fragment>
      }` });
    snowPts = new THREE.Points(g, m); snowPts.frustumCulled = false; snowPts.renderOrder = 6; G.scene.add(snowPts); }
  // leaves, motes, fireflies (GPU animated around the camera)
  const ptsLayer = (n, frag, vert, uniforms, additive = false) => { const pos = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) pos[i] = Math.random(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: Object.assign({ uCam: rainLines.material.uniforms.uCam, uTime: G.uniforms.uTime, uWindV: rainLines.material.uniforms.uWindV }, uniforms), vertexShader: vert, fragmentShader: frag });
    const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 6; G.scene.add(p); return p; };
  leafPts = ptsLayer(160, `varying float vA; varying vec3 vC; void main(){ vec2 c=gl_PointCoord-.5; float r=length(c*vec2(1.,1.8)); if(r>.5) discard; gl_FragColor=vec4(vC,vA);
      #include <colorspace_fragment>
    }`,
    `uniform vec3 uCam; uniform float uTime,uAmt; uniform vec2 uWindV; varying float vA; varying vec3 vC;
     void main(){ vec3 s=position; vec3 B=vec3(36.,14.,36.); float t=uTime*(.5+s.y*.4);
       vec3 p=vec3(uCam.x+mod(s.x*B.x+uWindV.x*uTime*.6+sin(t*2.+s.z*30.)*.8-uCam.x,B.x)-B.x*.5, uCam.y+mod(s.y*B.y-uTime*.9-uCam.y,B.y)-B.y*.3, uCam.z+mod(s.z*B.z+uWindV.y*uTime*.6+cos(t*1.7+s.x*30.)*.8-uCam.z,B.z)-B.z*.5);
       vC=mix(vec3(.35,.5,.12),vec3(.75,.45,.12),step(.75,fract(s.x*31.))); vA=uAmt*step(fract(s.z*17.3),.7);
       vec4 mv=modelViewMatrix*vec4(p,1.); gl_PointSize=60./-mv.z; gl_Position=projectionMatrix*mv; }`, { uAmt: { value: 1 } });
  motePts = ptsLayer(220, `uniform vec3 uCol; varying float vA; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(uCol*1.6,smoothstep(.5,0.,d)*vA);
      #include <colorspace_fragment>
    }`,
    `uniform vec3 uCam; uniform float uTime,uAmt; varying float vA;
     void main(){ vec3 s=position; vec3 B=vec3(24.,10.,24.); vec3 p=vec3(uCam.x+mod(s.x*B.x+sin(uTime*.2+s.y*20.)*1.5-uCam.x,B.x)-B.x*.5, uCam.y+mod(s.y*B.y+sin(uTime*.15+s.x*10.)-uCam.y,B.y)-B.y*.35, uCam.z+mod(s.z*B.z+cos(uTime*.17+s.y*15.)*1.5-uCam.z,B.z)-B.z*.5);
       vA=uAmt*(.4+.6*sin(uTime*1.5+s.x*50.)); vec4 mv=modelViewMatrix*vec4(p,1.); gl_PointSize=18./-mv.z; gl_Position=projectionMatrix*mv; }`, { uAmt: { value: 0 }, uCol: G.uniforms.uSunCol }, true);
  flyPts = ptsLayer(140, `varying float vA; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(.75,1.,.35)*3.,smoothstep(.5,0.,d)*vA); }`,
    `uniform vec3 uCam; uniform float uTime,uAmt; varying float vA;
     void main(){ vec3 s=position; vec3 B=vec3(50.,4.,50.); float t=uTime*.3;
       vec3 p=vec3(uCam.x+mod(s.x*B.x+sin(t+s.z*20.)*2.-uCam.x,B.x)-B.x*.5, 0., uCam.z+mod(s.z*B.z+cos(t*1.3+s.x*20.)*2.-uCam.z,B.z)-B.z*.5);
       p.y=uCam.y-1.2+s.y*B.y+sin(uTime*.8+s.x*30.)*.5;
       vA=uAmt*pow(max(0.,sin(uTime*(1.2+s.y)+s.z*60.)),3.); vec4 mv=modelViewMatrix*vec4(p,1.); gl_PointSize=40./-mv.z; gl_Position=projectionMatrix*mv; }`, { uAmt: { value: 0 } }, true);
  // ground fog sprites
  const fogTex = canvasTex(128, 64, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.scale(1, .5); g.fillRect(0, 0, w, h * 2); }, false);
  for (let i = 0; i < 18; i++) { const sm = new THREE.SpriteMaterial({ map: fogTex, transparent: true, depthWrite: false, opacity: 0, fog: true }); const s = new THREE.Sprite(sm); s.scale.set(26, 7, 1); s.userData = { a: Math.random() * TAU, r: 15 + Math.random() * 45, sp: (Math.random() - .5) * .02 }; s.renderOrder = 1; G.scene.add(s); fogSprites.push(s); }
  // lightning bolt
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(60 * 3), 3)); WX.bolt = new THREE.LineSegments(bg, new THREE.LineBasicMaterial({ color: 0xe8f0ff, transparent: true, opacity: 1, fog: false })); WX.bolt.visible = false; WX.bolt.frustumCulled = false; G.scene.add(WX.bolt);
}
function setWeather(w, instant = false) { WX.cur = w; WX.hours = 3 + Math.random() * 7; if (instant) { const t = WEATHERS[w]; ENV.cloud = t.cloud; ENV.rain = t.rain; ENV.wind = t.wind; ENV.fog = t.fog; ENV.snow = t.snow; ENV.storm = t.storm; ENV.dark = t.dark; } }
function pickNextWeather() { const opts = NEXT_W[WX.cur]; let r = Math.random(), acc = 0; for (const [w, p] of opts) { acc += p; if (r < acc) return w; } return 'clear'; }
function updateWeather(dt, gameHours) {
  WX.hours -= gameHours; if (WX.hours <= 0) setWeather(pickNextWeather());
  const T = WEATHERS[WX.cur]; const k = 1 - Math.exp(-dt / 25);
  for (const p of ['cloud', 'rain', 'wind', 'fog', 'snow', 'storm', 'dark']) ENV[p] += (T[p] - ENV[p]) * k;
  const gust = ENV.wind * (1 + Math.sin(G.realTime * .37) * .3 + N1(G.realTime * .1, 3) * .4);
  G.uniforms.uWind.value = Math.max(.05, gust); const wa = G.realTime * .01; G.uniforms.uWindDir.value.set(Math.cos(wa), Math.sin(wa) * .5 + .3).normalize();
  G.uniforms.uWet.value = damp(G.uniforms.uWet.value, ENV.rain > .1 ? .95 : 0, ENV.rain > .1 ? .08 : .02, dt);
  const snowing = ENV.snow > .3; const melt = ENV.sunEl > .3 ? .004 : .0015;
  G.uniforms.uSnow.value = clamp(G.uniforms.uSnow.value + (snowing ? dt * .012 * ENV.snow : -dt * melt), 0, .95);
  waterU.uRain.value = ENV.rain;
  rainLines.material.uniforms.uCam.value.copy(G.camera.position); rainLines.material.uniforms.uRain.value = ENV.underwater ? 0 : ENV.rain;
  rainLines.material.uniforms.uWindV.value.copy(G.uniforms.uWindDir.value).multiplyScalar(G.uniforms.uWind.value * 6);
  snowPts.material.uniforms.uSnow.value = ENV.underwater ? 0 : ENV.snow;
  leafPts.material.uniforms.uAmt.value = clamp(.3 + ENV.wind * .7, 0, 1) * (1 - ENV.snow) * (PL.pos.y < 45 ? 1 : 0) * (ENV.underwater ? 0 : 1);
  motePts.material.uniforms.uAmt.value = smoothstep(.1, .5, ENV.sunEl) * (1 - ENV.dark) * (1 - ENV.rain) * .8;
  flyPts.material.uniforms.uAmt.value = smoothstep(.4, .9, ENV.night) * (1 - ENV.rain) * (1 - ENV.snow) * (PL.pos.y < 40 ? 1 : 0);
  leafPts.visible = leafPts.material.uniforms.uAmt.value > .01; motePts.visible = motePts.material.uniforms.uAmt.value > .01; flyPts.visible = flyPts.material.uniforms.uAmt.value > .01;
  rainLines.visible = ENV.rain > .02; snowPts.visible = ENV.snow > .02;
  // ground fog
  const tod = G.world.tod; const morning = smoothstep(4, 6, tod) * (1 - smoothstep(8, 10.5, tod)); const fogAmt = clamp(ENV.fog * .8 + morning * .55 + ENV.night * .2 + ENV.rain * .2, 0, 1) * (PL.pos.y < 50 ? 1 : .3);
  for (const s of fogSprites) { const u = s.userData; u.a += u.sp * dt * (1 + ENV.wind); const x = PL.pos.x + Math.cos(u.a) * u.r, z = PL.pos.z + Math.sin(u.a) * u.r; s.position.set(x, getH(x, z) + 2.2, z); s.material.opacity = fogAmt * .22; s.material.color.copy(ENV.fogCol).multiplyScalar(1.15); s.visible = fogAmt > .02; }
  // lightning
  ENV.flash = Math.max(0, ENV.flash - dt * 4);
  if (ENV.storm > .6) { WX.flashT -= dt; if (WX.flashT <= 0) { WX.flashT = 5 + Math.random() * 12; lightning(); } }
  if (WX.boltT > 0) { WX.boltT -= dt; WX.bolt.material.opacity = Math.random() > .3 ? 1 : .2; if (WX.boltT <= 0) WX.bolt.visible = false; }
  for (let i = WX.thunderQ.length - 1; i >= 0; i--) { WX.thunderQ[i].t -= dt; if (WX.thunderQ[i].t <= 0) { sfx('thunder', WX.thunderQ[i].v); WX.thunderQ.splice(i, 1); } }
}
function lightning() {
  const a = Math.random() * TAU, d = 120 + Math.random() * 300; const x = PL.pos.x + Math.cos(a) * d, z = PL.pos.z + Math.sin(a) * d; const top = 220, bot = getH(x, z);
  const P = WX.bolt.geometry.attributes.position; let px = x, py = top, pz = z; const segs = 20;
  for (let i = 0; i < segs; i++) { const ny = top - (top - bot) * (i + 1) / segs; const nx = px + (Math.random() - .5) * 18, nz = pz + (Math.random() - .5) * 18; P.setXYZ(i * 2, px, py, pz); P.setXYZ(i * 2 + 1, nx, ny, nz); px = nx; py = ny; pz = nz; }
  for (let i = segs * 2; i < 60; i++) P.setXYZ(i, x, top, z); P.needsUpdate = true; WX.bolt.visible = true; WX.boltT = .25; ENV.flash = 1;
  WX.thunderQ.push({ t: d / 340 + .1, v: clamp(1.4 - d / 450, .35, 1) });
}
function advanceTime(dt) {
  const hours = dt / 60; const w = G.world; const prev = w.tod; w.tod += hours;
  if (w.tod >= 24) { w.tod -= 24; w.day++; }
  if (prev < 6 && w.tod >= 6) { w.stats.nights++; if (w.stats.nights === 1) achieve('night', 'First Night', 'Survived your first night in the wild'); }
  return hours;
}
function sleepNight() {
  if (PL.action) return; const fade = $('fade'); fade.style.opacity = 1; G.sleeping = true; sfx('sleep');
  setTimeout(() => { const w = G.world; const add = w.tod > 6 ? 24 - w.tod + 6.2 : 6.2 - w.tod; w.tod = 6.2; if (add > 6) w.day++; PL.stats.stam = PL.maxStam; PL.stats.hp = Math.min(100, PL.stats.hp + 30); PL.stats.food = Math.max(5, PL.stats.food - 15); PL.stats.water = Math.max(5, PL.stats.water - 18); PL.stats.warm = Math.max(PL.stats.warm, 55); respawnTick(); for (const o of STRUCTS) if (o.type === 'campfire' && o.lit) o.fuel = Math.max(0, o.fuel - 300); saveGame(true); feed('You wake rested. Day ' + w.day); }, 900);
  setTimeout(() => { fade.style.opacity = 0; G.sleeping = false; }, 1700);
}
