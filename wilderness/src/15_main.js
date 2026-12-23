// ===================== FISHING =====================
let bobber = null;
function startFishing() {
  const wp = waterAhead(6) || { x: PL.pos.x + Math.sin(PL.yaw) * 3, z: PL.pos.z + Math.cos(PL.yaw) * 3, y: waterLevel(PL.pos.x, PL.pos.z) };
  startAction('cast', PL.yaw, () => {
    if (!bobber) { bobber = new THREE.Mesh(new THREE.SphereGeometry(.07, 8, 6), new ToonStd({ color: 0xd03030, roughness: .4 })); G.scene.add(bobber); }
    bobber.position.set(wp.x, wp.y, wp.z); bobber.visible = true; addRipple(wp.x, wp.z, 1); sfx('splash');
    PL.fishing = { x: wp.x, y: wp.y, z: wp.z, t: 0, biteAt: 3 + Math.random() * 7, bite: false, sel: selItem() };
  });
}
function updateFishing(dt) {
  const f = PL.fishing; if (!f) return; f.t += dt;
  if (Math.hypot(PL.pos.x - f.x, PL.pos.z - f.z) > 9 || selItem() !== f.sel || PL.swimming) { stopFishing(); return; }
  const bite = f.t > f.biteAt && f.t < f.biteAt + 1.5; if (bite && !f.bite) { sfx('splash'); addRipple(f.x, f.z, 1.2); } f.bite = bite;
  bobber.position.y = f.y + (bite ? -.08 + Math.sin(f.t * 30) * .03 : Math.sin(f.t * 2) * .02);
  if (f.t > f.biteAt + 1.5) { f.biteAt = f.t + 3 + Math.random() * 6; }
}
function reelFishing() {
  const f = PL.fishing; if (!f) return; const caught = f.bite; startAction('reel', PL.yaw, () => { if (caught) { addItem('fish', 1); feed('You caught a fish!'); useDurability(f.sel); achieve('fish', 'Patient Angler', 'Caught your first fish'); } else feed(f.t < f.biteAt ? 'Too early — wait for the float to dip' : 'It got away'); });
  stopFishing();
}
function stopFishing() { PL.fishing = null; if (bobber) bobber.visible = false; }

// ===================== DEATH / RESPAWN / GAME FLOW =====================
const DEATH_TEXT = { drown: 'The cold water closed over you.', fall: 'The ground came up too fast.', wolf: 'The pack was faster than you.', bear: 'You strayed too close to the bear.', exposure: 'Hunger, thirst and cold wore you down.', food: 'Something you ate was poison.' };
function playerDied(why) { PL.dead = true; PL.action = null; stopFishing(); if (PL.carry) dropCarry(); G.buildMode = false; for (const a of ANIMALS) a.anger = 0; openPanel('death', null, DEATH_TEXT[why] || 'Your strength gave out.'); }
function respawnPlayer() {
  const s = PL.spawn; PL.pos.set(s.x, getH(s.x, s.z), s.z); PL.vel.set(0, 0, 0); PL.dead = false; PL.swimming = PL.climbing = false;
  Object.assign(PL.stats, { hp: 60, food: Math.max(PL.stats.food, 40), water: Math.max(PL.stats.water, 40), stam: PL.maxStam, warm: 60, oxy: 100 });
  advanceTime(4 * 60); PL.hurt = 0; CAM.pivot.copy(PL.pos); saveGame(true);
}
function newGame() {
  resetWorld(); G.world = newWorldState(); resetInventory(); applyEquipVisuals(); setWeather('clear', true); G.uniforms.uSnow.value = 0;
  PL.pos.set(SPAWN.x, getH(SPAWN.x, SPAWN.z), SPAWN.z + 2.2); PL.yaw = Math.PI * .85; CAM.yaw = PL.yaw; CAM.pitch = .25;
  Object.assign(PL.stats, { hp: 100, food: 85, water: 80, stam: 100, warm: 70, oxy: 100 }); PL.maxStam = 100; PL.blessing = false; PL.spawn = { x: SPAWN.x, z: SPAWN.z }; PL.wet = 0;
  updateGrass(PL.pos.x, PL.pos.z, true); invDirty(); updateObjective();
}
function startGame(load) {
  initAudio(); G.started = true;
  if (!(load && loadGame())) newGame();
  $('menu').classList.add('hidden'); $('hud').classList.remove('hidden'); G.mode = 'play'; G.paused = false;
  CAM.pivot.set(PL.pos.x, PL.pos.y + 1.5, PL.pos.z); CAM.cur = CAM.distT;
  if (!G.isTouch) requestLock();
  if (!load) setTimeout(() => banner('CHAPTER I', 'The Ancient Wilderness', 'You wake beside a cold fire ring. The forest is listening.'), 600);
  setTimeout(startTutorial, load ? 600 : 1000); saveGame(true);
}
function toMenu() { G.mode = 'menu'; G.buildMode = false; $('hud').classList.add('hidden'); $('menu').classList.remove('hidden'); menuLabels(); if (document.pointerLockElement) document.exitPointerLock(); }
function menuLabels() { const s = hasSave(); $('bContinue').classList.toggle('hidden', !s); $('bNew').textContent = s ? 'New game' : 'Play'; $('bNew').className = s ? 'btn' : 'btn primary'; }
function setupMenu() {
  TK.isNew(hasSave());
  menuLabels();
  $('bContinue').onclick = () => startGame(true);
  $('bNew').onclick = () => { if (hasSave()) { PANEL = { name: 'confirm', data: { title: 'Start a new journey?', text: 'Your current saved world will be replaced.', ok: 'Start fresh', fn: () => { try { localStorage.removeItem(SAVE_KEY); localStorage.removeItem(SAVE_BAK); } catch (e) { } startGame(false); } } }; G.panelOpen = 'confirm'; refreshPanel(); } else startGame(false); };
  $('bSettings').onclick = () => { G.panelOpen = 'settings'; PANEL = { name: 'settings' }; refreshPanel(); };
  $('bControls').onclick = () => { G.panelOpen = 'controls'; PANEL = { name: 'controls' }; refreshPanel(); };
}

// ===================== RENDERING: POST PROCESS =====================
const POST = { on: false };
const PERF = { fps: 60, acc: 0, n: 0, scale: 1, t: 0, low: 0, high: 0 };
function makeRT(w, h, opts = {}) { return new THREE.WebGLRenderTarget(w, h, Object.assign({ type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }, opts)); }
function setupPost() {
  const quadGeo = new THREE.PlaneGeometry(2, 2); POST.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); POST.scene = new THREE.Scene(); POST.quad = new THREE.Mesh(quadGeo); POST.quad.frustumCulled = false; POST.scene.add(POST.quad);
  const vs = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;
  POST.bright = new THREE.ShaderMaterial({ uniforms: { t: { value: null } }, vertexShader: vs, fragmentShader: `uniform sampler2D t; varying vec2 vUv; void main(){ vec3 c=texture2D(t,vUv).rgb; float l=max(c.r,max(c.g,c.b)); float k=smoothstep(.9,2.2,l); gl_FragColor=vec4(c*k,1.); }`, depthTest: false, depthWrite: false });
  POST.blur = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, dir: { value: new THREE.Vector2() } }, vertexShader: vs, fragmentShader: `uniform sampler2D t; uniform vec2 dir; varying vec2 vUv; void main(){ vec3 c=texture2D(t,vUv).rgb*.227; c+=(texture2D(t,vUv+dir*1.385).rgb+texture2D(t,vUv-dir*1.385).rgb)*.316; c+=(texture2D(t,vUv+dir*3.231).rgb+texture2D(t,vUv-dir*3.231).rgb)*.07; gl_FragColor=vec4(c,1.); }`, depthTest: false, depthWrite: false });
  POST.comp = new THREE.ShaderMaterial({
    uniforms: { tColor: { value: null }, tDepth: { value: null }, tBloom: { value: null }, tBloom2: { value: null }, uSun: { value: new THREE.Vector2() }, uSunVis: { value: 0 }, uRayCol: { value: new THREE.Color() }, uUnder: { value: 0 }, uTime: G.uniforms.uTime, uFlash: skyU.uFlash, uSat: { value: 1.32 }, uIndoor: { value: 0 }, uNF: { value: new THREE.Vector2(.1, 1400) }, uTexel: { value: new THREE.Vector2() }, uBloomOn: { value: 1 }, uInk: { value: new THREE.Color(0x141a3d) } },
    vertexShader: vs, depthTest: false, depthWrite: false,
    fragmentShader: `uniform sampler2D tColor,tDepth,tBloom,tBloom2; uniform vec2 uSun,uNF,uTexel; uniform float uSunVis,uUnder,uTime,uFlash,uSat,uIndoor,uBloomOn; uniform vec3 uRayCol,uInk; varying vec2 vUv;
      float lin(float d){ return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x)); }
      void main(){ vec2 uv=vUv;
        if(uUnder>0.){ uv+=vec2(sin(uv.y*24.+uTime*2.)*.003,cos(uv.x*20.+uTime*1.7)*.003)*uUnder; }
        vec3 c=texture2D(tColor,uv).rgb;
        if(uSunVis>.001){ vec2 dl=(uSun-uv)/40.; vec2 p=uv; float acc=0.,w=1.; for(int i=0;i<40;i++){ p+=dl; vec2 q=clamp(p,0.,1.); float d=texture2D(tDepth,q).r; acc+=step(.99999,d)*w; w*=.965; } acc/=18.;
          float fall=1.-smoothstep(0.,.9,length((uv-uSun)*vec2(1.6,1.))); c+=uRayCol*acc*uSunVis*fall; }
        c+=(texture2D(tBloom,uv).rgb*.45+texture2D(tBloom2,uv).rgb*.35)*uBloomOn;
        // ink outlines from depth discontinuities (cartoon look)
        { vec2 o=uTexel*1.25; float dc=lin(texture2D(tDepth,uv).r);
          float dl=lin(texture2D(tDepth,uv-vec2(o.x,0.)).r), dr=lin(texture2D(tDepth,uv+vec2(o.x,0.)).r), du=lin(texture2D(tDepth,uv+vec2(0.,o.y)).r), dd=lin(texture2D(tDepth,uv-vec2(0.,o.y)).r);
          float lap=min(dl,1e4)+min(dr,1e4)+min(du,1e4)+min(dd,1e4)-4.*min(dc,1e4);
          float thr=.45+.11*dc; float e=smoothstep(thr,thr*1.8,lap)*(1.-smoothstep(90.,260.,dc))*(1.-uUnder);
          c=mix(c,uInk*.03,e*.92); }
        if(uUnder>0.){ float l=dot(c,vec3(.3,.5,.2)); c=mix(c,vec3(.04,.22,.25)*(.6+l*2.),.55*uUnder); }
        float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,uSat);
        c*=1.-.32*dot(vUv-.5,vUv-.5)*(1.+uIndoor+uUnder*2.);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  resizePost();
}
function resizePost() {
  const r = G.renderer; const s = r.getDrawingBufferSize(new THREE.Vector2()); const w = Math.max(2, s.x | 0), h = Math.max(2, s.y | 0);
  if (POST.rt) { POST.rt.dispose(); POST.b1.dispose(); POST.b2.dispose(); POST.b3.dispose(); POST.b4.dispose(); }
  const dt = new THREE.DepthTexture(w, h); dt.type = THREE.UnsignedIntType;
  POST.rt = makeRT(w, h, { depthBuffer: true, depthTexture: dt, samples: Q().msaa });
  const hw = Math.max(2, w >> 2), hh = Math.max(2, h >> 2), qw = Math.max(2, w >> 3), qh = Math.max(2, h >> 3);
  if (POST.comp) POST.comp.uniforms.uTexel.value.set(1 / w, 1 / h);
  POST.b1 = makeRT(hw, hh); POST.b2 = makeRT(hw, hh); POST.b3 = makeRT(qw, qh); POST.b4 = makeRT(qw, qh); POST.hw = hw; POST.hh = hh; POST.qw = qw; POST.qh = qh;
}
function pass(mat, target) { POST.quad.material = mat; G.renderer.setRenderTarget(target); G.renderer.render(POST.scene, POST.cam); }
function renderFrame() {
  const r = G.renderer, cam = G.camera;
  const bloom = S.post && Q().post;
  r.setRenderTarget(POST.rt); r.render(G.scene, cam);
  if (bloom) { POST.bright.uniforms.t.value = POST.rt.texture; pass(POST.bright, POST.b1);
  POST.blur.uniforms.t.value = POST.b1.texture; POST.blur.uniforms.dir.value.set(1 / POST.hw, 0); pass(POST.blur, POST.b2);
  POST.blur.uniforms.t.value = POST.b2.texture; POST.blur.uniforms.dir.value.set(0, 1 / POST.hh); pass(POST.blur, POST.b1);
  POST.blur.uniforms.t.value = POST.b1.texture; POST.blur.uniforms.dir.value.set(1 / POST.qw, 0); pass(POST.blur, POST.b3);
  POST.blur.uniforms.t.value = POST.b3.texture; POST.blur.uniforms.dir.value.set(0, 1 / POST.qh); pass(POST.blur, POST.b4); }
  POST.comp.uniforms.uBloomOn.value = bloom ? 1 : 0; POST.comp.uniforms.uNF.value.set(cam.near, cam.far);
  const u = POST.comp.uniforms; u.tColor.value = POST.rt.texture; u.tDepth.value = POST.rt.depthTexture; u.tBloom.value = POST.b1.texture; u.tBloom2.value = POST.b4.texture;
  // sun screen position for light shafts
  const sd = G.uniforms.uSunDir.value; cam.getWorldDirection(_v1); const facing = _v1.dot(sd);
  _v3.copy(cam.position).addScaledVector(sd, 500).project(cam); u.uSun.value.set(_v3.x * .5 + .5, _v3.y * .5 + .5);
  const off = Math.max(0, Math.abs(_v3.x) - 1, Math.abs(_v3.y) - 1);
  u.uSunVis.value = smoothstep(.15, .55, facing) * smoothstep(-.02, .12, ENV.sunEl) * (1 - ENV.cloud * .75) * (1 - smoothstep(0, .6, off)) * (ENV.underwater ? 0 : 1) * .55;
  u.uRayCol.value.copy(G.uniforms.uSunCol.value).multiplyScalar(.5); u.uUnder.value = ENV.underwater ? 1 : 0; u.uIndoor.value = G.indoor || 0;
  pass(POST.comp, null);
}
function applySettings(k) {
  const q = Q(); const r = G.renderer;
  if (k === 'all' || k === 'quality' || k === 'adaptive') { PERF.scale = q.scale; setPixelRatio(); if (POST.rt) resizePost(); applyShadowQuality(); updateGrass(PL.pos.x, PL.pos.z, true); }
  if (k === 'all' || k === 'shadows') applyShadowQuality();
  if (k === 'all' || k === 'grassMul') updateGrass(PL.pos.x, PL.pos.z, true);
  if (k === 'all' || k === 'fov') { G.camera.fov = S.fov; G.camera.updateProjectionMatrix(); }
  if (k === 'all' || ['master', 'music', 'sfx'].includes(k)) applyVolumes();
  void r;
}
function setPixelRatio() { const dpr = Math.min(window.devicePixelRatio || 1, G.isTouch ? 2 : 1.75); G.renderer.setPixelRatio(dpr * PERF.scale); }
function onResize() { const w = window.innerWidth, h = window.innerHeight; G.renderer.setSize(w, h); G.camera.aspect = w / h; G.camera.updateProjectionMatrix(); if (POST.rt) resizePost(); }
function adaptQuality(dt) {
  const now = performance.now(); PERF.last = PERF.last || now; PERF.acc += (now - PERF.last) / 1000; PERF.last = now; PERF.n++; if (PERF.acc < 1) return; PERF.fps = PERF.n / PERF.acc; PERF.acc = 0; PERF.n = 0;
  if (!S.adaptive || G.mode !== 'play' || G.paused) return; const q = Q();
  if (PERF.fps < 48) PERF.low++; else PERF.low = 0; if (PERF.fps > 58) PERF.high++; else PERF.high = 0;
  if (PERF.low >= 2 && PERF.scale > .5) { PERF.scale = Math.max(.5, PERF.scale - .1); setPixelRatio(); resizePost(); PERF.low = 0; }
  else if (PERF.high >= 5 && PERF.scale < q.scale) { PERF.scale = Math.min(q.scale, PERF.scale + .05); setPixelRatio(); resizePost(); PERF.high = 0; }
}

// ===================== MAIN LOOP =====================
const clock = new THREE.Clock(); let tick = { inter: 0, grass: 0, quest: 0, resp: 0, chunk: 0, auto: 90 };
function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(clock.getDelta(), .05); G.realTime += dt;
  pollGamepad(dt);
  if (G.mode === 'loading') return;
  const play = G.mode === 'play' && !G.paused && !G.sleeping;
  if (play || G.mode === 'menu') G.uniforms.uTime.value += dt;
  if (G.mode === 'menu') menuCamera(dt);
  if (play) {
    const gh = advanceTime(dt);
    updatePlayer(dt); updateCarry(); updateFishing(dt);
    if (!PL.dead) updateSurvival(dt);
    updateAnimals(dt, G.uniforms.uTime.value);
    updateWeather(dt, gh);
    updateFalling(dt); updateStructs(dt, G.realTime); updateBuildMode(dt);
    tick.inter -= dt; if (tick.inter <= 0) { tick.inter = .1; findTarget(); }
    tick.quest -= dt; if (tick.quest <= 0) { tick.quest = .5; checkQuests(); checkDiscovery(); }
    tick.resp -= dt; if (tick.resp <= 0) { tick.resp = 5; respawnTick(); }
    tick.auto -= dt; if (tick.auto <= 0) { tick.auto = 90; saveGame(true); }
    animateCharacter(dt, G.uniforms.uTime.value);
    RIG.root.position.copy(PL.pos); RIG.root.rotation.y = PL.yaw; PL.sq = damp(PL.sq || 0, 0, 9, dt); RIG.root.scale.set(1 + PL.sq * .55, 1 - PL.sq, 1 + PL.sq * .55); updatePops(dt);
    updateCamera(dt);
  } else if (G.mode === 'play') { updateCamera(0.0001); }
  if (G.mode === 'menu') updateWeather(dt, 0);
  updateSky(dt); updateProps(dt, G.realTime); updateFX(dt);
  // environment → fog, sun shadow follow
  const indoor = G.mode === 'play' ? indoorFactor(G.camera.position.x, G.camera.position.y, G.camera.position.z) : 0; G.indoor = damp(G.indoor || 0, indoor, 3, dt);
  hemi.intensity *= 1 - G.indoor * .75; sun.intensity *= 1 - G.indoor * .5;
  const fog = G.scene.fog;
  if (ENV.underwater) { fog.color.setRGB(.03, .16, .18).multiplyScalar(.3 + (1 - ENV.night) * .7); fog.density = .075; }
  else { fog.color.copy(ENV.fogCol); fog.density = Math.max(ENV.fogDen, .85 / Q().draw); }
  const c = G.mode === 'play' ? PL.pos : G.camera.position; const ld = G.light || G.uniforms.uSunDir.value;
  const snap = 124 / (sun.shadow.mapSize.x || 2048); const sx = Math.round(c.x / snap) * snap, sz = Math.round(c.z / snap) * snap;
  sun.target.position.set(sx, c.y, sz); sun.position.set(sx + ld.x * 180, c.y + ld.y * 180, sz + ld.z * 180); sun.target.updateMatrixWorld();
  tick.chunk -= dt; if (tick.chunk <= 0) { tick.chunk = .25; updateChunks(G.camera.position.x, G.camera.position.z); updateGrass(c.x, c.z); }
  updateAudio(dt);
  if (G.mode === 'play') updateHUD(dt);
  adaptQuality(dt);
  renderFrame();
}
const MENU_CAM = { a: 0 };
function menuCamera(dt) {
  MENU_CAM.a += dt * .025; const L = LAKES[0]; const a = MENU_CAM.a - 1.1; const x = L.x + Math.cos(a) * 52, z = L.z + 28 + Math.sin(a) * 30;
  G.camera.position.set(x, Math.max(getH(x, z) + 5, 7) + Math.sin(MENU_CAM.a * 2) * 1.5, z); G.camera.lookAt(FALL.x, 10, FALL.z);
  if (G.camera.fov !== 55) { G.camera.fov = 55; G.camera.updateProjectionMatrix(); }
}

// ===================== BOOT =====================
async function boot() {
  const bar = $('loadbar').firstElementChild, txt = $('loadtxt');
  const prog = (v, m) => { bar.style.width = (v * 100).toFixed(0) + '%'; if (m) txt.textContent = m; };
  try {
    const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', stencil: false });
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08; renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.id = 'c'; document.body.prepend(renderer.domElement);
    G.renderer = renderer; G.scene = new THREE.Scene(); G.camera = new THREE.PerspectiveCamera(S.fov, innerWidth / innerHeight, .1, 1400);
    PERF.scale = Q().scale; setPixelRatio(); renderer.setSize(innerWidth, innerHeight);
    G.world = newWorldState(); resetInventory();
    prog(.02, 'Shaping the land'); await yieldFrame();
    buildSky(); await buildTerrain((v) => prog(v, 'Shaping the land'));
    prog(.27, 'Growing the ancient forest'); await yieldFrame();
    await buildVegetation((v) => prog(v, v < .62 ? 'Growing the ancient forest' : 'Scattering stones and berries'));
    buildGrassMat(); GRASS.max = 2600;
    prog(.95, 'Filling rivers and lakes'); await yieldFrame();
    buildWater(); buildFX(); buildProps(); buildGeos(); placeStarterCamp();
    prog(.97, 'Waking the wildlife'); await yieldFrame();
    buildCharacter(); buildAnimals(); buildAtmosphere(); buildHUD(); setupPost(); applyShadowQuality();
    setupInput(); setupMenu(); setWeather('clear', true);
    G.world.tod = 6.9; updateSky(0); applyVolumes();
    prog(1, 'Ready'); await yieldFrame();
    // warm up shaders
    menuCamera(0); updateGrass(G.camera.position.x, G.camera.position.z, true); updateChunks(G.camera.position.x, G.camera.position.z);
    try { renderer.compile(G.scene, G.camera); } catch (e) { }
    $('loading').classList.add('hidden'); $('menu').classList.remove('hidden'); G.mode = 'menu';
    PL.pos.set(SPAWN.x, getH(SPAWN.x, SPAWN.z), SPAWN.z); RIG.root.position.copy(PL.pos);
    window.__WEE = { IN, CAM, G, PL, ANIMALS, STRUCTS, INV, PERF, ENV, RES, BUILD, LOGS, WX, RECIPES, startGame, saveGame, loadGame, newGame, addItem, count, craft, doUse, doInteract, findTarget, tryPlace, toggleBuild, setWeather, serialize, hasSave, computePlacement, INTER, setBuildSel, toMenu };
    requestAnimationFrame(frame);
  } catch (e) {
    console.error(e); txt.textContent = 'This device could not start the 3D world (' + (e.message || e) + '). Try another browser or lower settings.'; toast('Could not start WebGL. ' + (e.message || ''));
  }
}
function start() {
  try { const d = window.claude?.hot?.data; if (d && d.save) localStorage.setItem(SAVE_KEY, JSON.stringify(d.save)); } catch (e) { }
  try { window.claude?.hot?.snapshot?.(() => (G.started && G.mode === 'play' ? { save: serialize() } : {})); } catch (e) { }
  boot();
}
if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start();
