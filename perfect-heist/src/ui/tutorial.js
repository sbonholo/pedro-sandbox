// The first-play tutorial: walk, look, crouch. The player really does each step, and the guards cannot
// notice anything until it is over. It uses TutorialKit (tutorial-kit.js).
import './tutorial-kit.js';
import { keyName } from '../player/player.js';
import { audio } from '../core/audio.js';

const Kit = window.TutorialKit;

export class Tutorial {
  constructor(game, hasSave) {
    this.g = game;
    Kit.init({
      key: 'pedro.perfect-heist.tutorial', lang: 'en', sfx: (k) => audio.play(k === 'done' ? 'discover' : 'pickup'),
      theme: { font: '"Figtree",system-ui,sans-serif', bg: 'rgba(11,14,22,.95)', ink: '#ece6d6', accent: '#d9b25a', on: '#1d1404', line: '1px solid rgba(214,178,96,.4)', radius: '4px' },
    });
    this.fresh = Kit.isNew(hasSave);
  }
  active() { return Kit.active(); }

  // Runs when a mission starts, for a new player or for anyone who asks for it. onDone: what comes next (Juno's briefing).
  start(replay, onDone) {
    if (Kit.active()) return true;
    if (!replay && !this.fresh) return false;
    this.fresh = false;
    const g = this.g, touch = g.input.isTouch, key = (a) => keyName(g.settings.keys[a]);
    const ready = () => g.mode === 'play' && g.kind === 'museum' && !g.ui.sheetOpen;
    const wide = () => innerWidth > innerHeight;
    // The hand shows which half of the screen to drag on. The bubble stays under the middle of the view.
    const spot = (x, wx, y) => () => (touch ? { x: innerWidth * (wide() ? wx : x), y: innerHeight * y, w: 0, h: 0 } : null);
    let x = 0, z = 0, yaw = 0, down = false;
    return Kit.run([
      { text: () => { x = g.player.pos.x; z = g.player.pos.z; return touch ? 'Drag on the left to walk.' : `Press ${key('forward')} ${key('left')} ${key('back')} ${key('right')} to walk.`; },
        ready, at: spot(0.24, 0.2, 0.52), gesture: 'dragy', side: 'bottom', get gap() { return touch ? 24 : 110; },
        done: () => Math.hypot(g.player.pos.x - x, g.player.pos.z - z) > 2 },
      { text: () => { yaw = g.player.yaw; return touch ? 'Drag on the right to look around.' : 'Move the mouse to look around.'; },
        ready, at: spot(0.72, 0.78, 0.42), gesture: 'dragx', side: 'bottom', get gap() { return touch ? 24 : 110; },
        done: () => Math.abs(g.player.yaw - yaw) > 0.5 },
      { text: () => { down = false; return touch ? 'CROUCH hides you from guards. Tap it, then tap again to stand.' : `Press ${key('crouch')} to hide from guards. Press it again to stand.`; },
        ready, at: () => (touch ? document.getElementById('tCrouch') : null), side: 'bottom', get gap() { return !touch ? 110 : wide() ? 24 : 215; },
        done: () => { if (g.player.crouched) down = true; return down && !g.player.crouched; } },
    ], { replay, onDone });
  }
}
