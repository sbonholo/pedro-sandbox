/* ---------- first run: three small steps while you really run (steer, jump, dodge a red ring) ----------
   Nothing falls until step 3, and the barrier waits. Shown once; How to play has a button to play it again. */
TutorialKit.init({ key: 'pedro.multiverse-speed-run.tutorial', lang: 'en', sfx: (k) => (k === 'done' ? Sfx.record() : Sfx.click()),
  theme: { font: 'system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif', bg: 'rgba(7,11,32,.95)', ink: '#eef7ff', accent: '#ffb52e', on: '#221000', line: '1px solid rgba(110,220,255,.7)', radius: '12px' } });
let learnNext = TutorialKit.isNew(HAD_SAVE), learnReplay = false, dodged = 0;
if (learnNext) try { if (!localStorage.getItem('pedro.multiverse-speed-run.tutorial')) localStorage.setItem('pedro.multiverse-speed-run.tutorial', 'p0'); } catch (e) { /* storage is blocked */ }   // the menu saves before the first run
const learning = () => TutorialKit.active();
const learnStep = () => (learning() ? TutorialKit.step() : 0);
function startLearning() {
  if (!learnNext && !learnReplay) return;
  const again = learnReplay; learnNext = learnReplay = false;
  let turned = 0, last = null, jumps = -1, seen = -1;
  const live = () => G.state === 'running' && G.mode === 'run' && !G.secret && G.runTime > 1.9;       // after the GO! banner
  // under the speed bar, or over it on sideways phones, where the track starts right below. Step 3 on an upright phone goes above the buttons, so the falling thing is in plain view
  const step = (o, low) => Object.defineProperties(Object.assign(o, { ready: live }), {
    side: { get: () => (low && viewPortrait ? 'bottom' : 'top') },
    gap: { get: () => (low && viewPortrait ? innerHeight - el.jump.getBoundingClientRect().top + 14 : innerHeight <= 480 ? 6 : el.hint.offsetTop) },
  });
  TutorialKit.run([
    step({ text: IS_TOUCH ? 'Drag left or right to steer.' : 'Press A and D to steer.', gesture: 'dragx', at: () => (IS_TOUCH && input.pid === -1 ? { x: innerWidth / 2, y: innerHeight * 0.66, w: 0, h: 0 } : null),
      done: () => { if (last === null) last = G.thetaT; turned += Math.abs(G.thetaT - last); last = G.thetaT; return live() && turned > 0.5; } }),
    step({ text: IS_TOUCH ? 'Swipe up, or tap this button, to jump.' : 'Press Space to jump.', at: IS_TOUCH ? '#btnJump' : null, done: () => { if (jumps < 0) jumps = S.stats.jumps; return live() && S.stats.jumps > jumps; } }),
    step({ text: 'Red ring: something lands there. Move away!', wait: 14, done: () => { if (seen < 0) { seen = dodged; G.spawnT = 0; } return dodged > seen; } }, true),
  ], { replay: again, onDone: () => { S.tut = true; saveSoon(); } });
}
on('btnLearn', () => { learnReplay = true; startRun(); });
