// The first-play tutorial: walk, look, gather. The player really does each step. It uses TutorialKit (tutorial-kit.js).
import './tutorial-kit.js';
import * as THREE from '../three.js';

const TREES = ['pine', 'oak', 'elder'];
const _v = new THREE.Vector3();
const Kit = window.TutorialKit;

export class Tutorial {
  constructor(game, hasSave) {
    this.g = game;
    Kit.init({
      key: 'afterworld.tutorial', lang: 'en', sfx: (k) => game.sound.play(k === 'done' ? 'done' : 'gain'),
      theme: { font: '"Figtree",system-ui,sans-serif', bg: 'rgba(15,32,36,.95)', ink: '#eaf2ec', accent: '#f2b544', on: '#2a1c05', line: '1px solid rgba(196,232,222,.32)', radius: '14px' },
    });
    this.fresh = Kit.isNew(hasSave);
  }

  // Called each time play starts. Shows the tutorial to a new player only, or to anyone who asks for it.
  start(replay) {
    if (Kit.active() || (!replay && !this.fresh)) return;
    this.fresh = false;
    const g = this.g, touch = () => g.input.touchMode, ready = () => g.state === 'play' && !g.paused && !g.build.active;
    const from = g.player.pos.clone(), got = () => g.tasks.stats.wood + g.tasks.stats.stone;
    let yaw = 0, had = 0, reached = false;
    const wide = () => innerWidth > innerHeight;
    // The hand shows which half of the screen to drag on. The bubble stays at the bottom, off the explorer.
    const spot = (x, wx, y) => () => (touch() ? { x: innerWidth * (wide() ? wx : x), y: innerHeight * y, w: 0, h: 0 } : null);
    Kit.run([
      { text: () => (touch() ? 'Drag on the left to walk to the glowing stone.' : 'Press W A S D to walk to the glowing stone.'),
        ready, at: spot(0.24, 0.13, 0.66), gesture: 'dragy', side: 'bottom',
        done: () => (replay ? g.player.pos.distanceTo(from) > 4 : !!g.landmarks.discovered.arrival) },
      { text: () => { yaw = g.cam.yaw; return touch() ? 'Drag on the right to look around.' : 'Click the view, then move the mouse to look around.'; },
        ready, at: spot(0.72, 0.84, 0.5), gesture: 'dragx', side: 'bottom',
        done: () => Math.abs(g.cam.yaw - yaw) > 0.5 },
      { text: () => { had = got(); return touch() ? 'Walk to a tree. Hold the round button to chop.' : 'Walk to a tree. Hold E to chop.'; },
        ready, side: 'bottom', wait: 25,
        get gap() { return wide() || innerWidth > 700 ? 24 : 190; }, // above the round button on a phone held upright
        get gesture() { return touch() && g.gather.target ? 'hold' : null; },
        at: () => {
          if (g.gather.target) { reached = true; return touch() ? document.getElementById('btnAct') : null; }
          return reached ? null : this.tree();
        },
        done: () => got() > had },
    ], { replay });
  }

  // Where the nearest standing tree in front of the player is on the screen.
  tree() {
    const g = this.g, p = g.player.pos;
    let best = null, bd = 60;
    for (const n of g.flora.nodes) {
      if (!n.alive || !TREES.includes(n.kind)) continue;
      const d = Math.hypot(n.x - p.x, n.z - p.z);
      if (d >= bd) continue;
      _v.set(n.x, n.y + 2.4, n.z).project(g.camera);
      if (_v.z < 1 && Math.abs(_v.x) < 0.8 && Math.abs(_v.y) < 0.7) { bd = d; best = { x: (_v.x + 1) / 2 * innerWidth, y: (1 - _v.y) / 2 * innerHeight }; }
    }
    if (!best) return null;
    const s = Math.max(44, Math.min(150, 1500 / bd));
    return { x: best.x - s / 2, y: best.y - s / 2, w: s, h: s, box: 1 };
  }
}
