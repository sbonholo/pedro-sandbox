// Makes the App Store and Google Play version of the game from this folder.
//   node tools/make-store.mjs [output folder]        (default: dist/store-www)
// The apps are built in another repo from a folder called www/. This writes that folder: the same game, with
//   - no "Pedro ·" in the title, and "restart the app" instead of "reload the page"
//   - no Race friends (it needs the Claude page), and board notes about this device only
//   - a share button on the menu and after a good race, using the phone's own share sheet
//   - keyboard help hidden on touch screens, and the Android Back button
// Every change must match exactly once, so if the game moves on and one no longer fits, this stops and says which.
import { readFileSync, writeFileSync, mkdirSync, cpSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const out = process.argv[2] || 'dist/store-www';
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync('src', join(out, 'src'), { recursive: true });
cpSync('vendor', join(out, 'vendor'), { recursive: true });
cpSync('index.html', join(out, 'index.html'));
cpSync('store/www', out, { recursive: true });

function edit(file, changes) {
  const path = join(out, file);
  let s = readFileSync(path, 'utf8');
  for (const [from, to] of changes) {
    const n = s.split(from).length - 1;
    if (n !== 1) { console.error(`${file}: expected this once, found it ${n} times:\n  ${from.slice(0, 140)}`); process.exit(1); }
    s = s.replace(from, () => to);
  }
  writeFileSync(path, s);
}

edit('index.html', [
  ['<title>Pedro · Zero Gravity Racing</title>\n<meta name="claude:viewport-fit-sides" content="cover">\n<link rel="artifact-thumbnail" href="thumb.jpg">', '<title>Zero Gravity Racing</title>'],
  ['.race-row { display: grid; grid-template-columns: 1.25fr 1fr; gap: 9px; }', `.race-row { display: grid; grid-template-columns: 1fr; gap: 9px; }
/* App build: racing friends needs the Claude page, so it is hidden in the store apps. */
#mFriends { display: none !important; }
@media (pointer: coarse) { .kbd-help { display: none; } }
.btn.share { gap: 10px; min-height: 44px; padding: 0 18px; pointer-events: auto; }
.btn.share .sharekit-ic { color: var(--blue); font-size: 16px; }
.brand .btn.share { margin-top: 14px; }
.r-head { display: flex; align-items: center; justify-content: space-between; gap: 10px 16px; }
.r-head .big-place { flex: 1; min-width: 0; }
.r-head .btn.share { flex: none; }`],
  ['    <p class="blurb note" id="trackBlurb"></p>\n', '    <p class="blurb note" id="trackBlurb"></p>\n    <button class="btn share" id="mShare" hidden>Share this game</button>\n'],
  ['    <div><h3>KEYBOARD</h3>', '    <div class="kbd-help"><h3>KEYBOARD</h3>'],
  ['        <li>Race friends: press Race friends, make a race and send the code. Up to 10 players. In friend races the ships pass through each other.</li>\n', ''],
  ['    <div class="big-place num" id="rPlace"></div>\n', '    <div class="r-head"><div class="big-place num" id="rPlace"></div><button class="btn share" id="rShare" hidden></button></div>\n'],
  ['<script type="module" src="src/main.js"></script>', '<script src="share-kit.js"></script>\n<script type="module" src="src/main.js"></script>'],
  ['Reload the page to try again.', 'Restart the app to try again.'],
]);

edit('src/ui/hud.js', [
  ["import { boardKey, trackKey }", "import { initShare, shareKind } from './share.js';\nimport { boardKey, trackKey }"],
  ["    click('mBoard',", `    if (initShare((t) => this.toast(t))) {
      $('mShare').innerHTML = window.ShareKit.ICON + 'Share this game'; $('mShare').hidden = false;
      click('mShare', () => h.shareGame());
      click('rShare', () => h.shareResult(this.lastResults));
    }
    click('mBoard',`],
  ["'These are your best times on this device. Open the game from its Claude link to race other players.'", "'These are your best times on this device.'"],
  ["    this.lastResults = o;\n", `    this.lastResults = o;
    const kind = shareKind(o);
    $('rShare').hidden = !kind || !window.ShareKit;
    if (kind && window.ShareKit) $('rShare').innerHTML = window.ShareKit.ICON + (kind === 'win' ? 'Share my win' : kind === 'podium' ? 'Share my podium' : 'Share my time');
`],
]);

edit('src/main.js', [
  ["import './ui/tutorial-kit.js';", "import { shareGame, shareResult } from './ui/share.js';\nimport './ui/tutorial-kit.js';"],
  ["    setSetting, setLook, sheetChanged,\n", "    setSetting, setLook, sheetChanged,\n    shareGame, shareResult: (o) => shareResult(o, td.name, shipPhoto),\n"],
  ["  applySettings();\n  buildComposer();", `  // Android Back (called by the app): closes the open panel, pauses or goes on. False on the plain menu: the app goes to the background.
  window.zgBack = () => {
    if (window.TutorialKit && window.TutorialKit.back()) return true;
    if (hud.sheet && hud.sheet !== 'pause' && hud.sheet !== 'results') hud.close();
    else if (G.state === 'paused' || G.onlinePaused) resume();
    else if (G.state === 'race' || G.state === 'countdown') pause();
    else if (G.state === 'finished') { if (hud.sheet === 'results') toMenu(); } else return false;
    return true;
  };
  applySettings();
  buildComposer();`],
  ['Graphics paused. Reload the page if', 'Graphics paused. Restart the app if'],
  ['If the game stops, reload the page.', 'If the game stops, restart the app.'],
  ['The game could not start. Reload the page to try again.', 'The game could not start. Restart the app to try again.'],
  ["let last = 0, pausedFrames = 0;", `// A clean picture of the player's ship on the track, for sharing. Drawn at the size that is asked for,
// then the screen gets its own size and view back before the browser shows anything.
function shipPhoto(ctx, w, h) {
  const at = camera.position.clone(), q = camera.quaternion.clone(), fov = camera.fov, hidden = ships.slice(1).filter((s) => s.group.visible);
  const blur = blurPass && blurPass.enabled;
  try {
    for (const s of hidden) s.group.visible = false;
    trails.mesh.visible = streaks.lines.visible = false;
    tags.hide();
    if (blurPass) blurPass.enabled = false;
    renderer.setPixelRatio(1); renderer.setSize(w, h, false);
    if (composer) composer.setSize(w, h);
    const p = sim.player;
    td.frame(p.s, P, T, R, N);
    camera.position.copy(shipPos).addScaledVector(T, -6.4).addScaledVector(R, 5.2).addScaledVector(N, 2.7);
    camera.up.copy(N);
    camera.lookAt(look.copy(shipPos).addScaledVector(N, 0.9).addScaledVector(T, -0.4));
    camera.aspect = w / h; camera.fov = 50; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    render();
    ctx.drawImage(canvas, 0, 0, w, h);
  } finally {
    for (const s of hidden) s.group.visible = true;
    trails.mesh.visible = streaks.lines.visible = true;
    if (blurPass) blurPass.enabled = blur;
    camera.position.copy(at); camera.quaternion.copy(q); camera.fov = fov;
    resize(); camera.updateMatrixWorld();
    render();
  }
}

let last = 0, pausedFrames = 0;`],
]);
console.log(out + ' written');
