// A short chain of goals that teaches the game. Each goal checks real progress, nothing is scripted.
import { on, emit } from '../core/events.js';

export class Tasks {
  constructor(game) {
    this.game = game;
    this.stats = { wood: 0, stone: 0, crystal: 0, berries: 0, placed: {} };
    this.index = 0;
    const s = this.stats, g = game;
    const placed = (...ids) => ids.reduce((n, id) => n + (s.placed[id] || 0), 0);
    this.list = [
      { text: 'Walk to the glowing stone ahead', n: () => (g.landmarks.discovered.arrival ? 1 : 0), of: 1 },
      { text: 'Chop trees for wood', n: () => s.wood, of: 6 },
      { text: 'Break rocks for stone', n: () => s.stone, of: 4 },
      { text: 'Open Build and place a floor', n: () => placed('floor'), of: 1 },
      { text: 'Add walls, a doorway or a window', n: () => placed('wall', 'door', 'window'), of: 4 },
      { text: 'Put a roof on top (raise the level first)', n: () => placed('roof'), of: 1 },
      { text: 'Build a campfire', n: () => placed('campfire'), of: 1 },
      { text: 'Follow the lights and discover new places', n: () => g.landmarks.count(), of: 4 },
      { text: 'Mine a crystal and build a lantern', n: () => placed('lantern'), of: 1 },
      { text: "Bridge the channel to the Hermit's Beacon", n: () => (g.landmarks.discovered.beacon ? 1 : 0), of: 1 },
    ];
    on('gathered', (e) => { s[e.item] = (s[e.item] || 0) + e.count; this.check(); });
    on('placed', (p) => { s.placed[p.id] = (s.placed[p.id] || 0) + 1; this.check(); });
    on('discover', () => this.check());
  }

  current() { return this.list[this.index] || null; }

  check() {
    let done = false;
    while (this.index < this.list.length && this.list[this.index].n() >= this.list[this.index].of) { this.index++; done = true; }
    if (done) emit('task-done');
    emit('task');
  }

  label() {
    const t = this.current();
    if (!t) return 'You have explored everything in this first region. Keep building.';
    return t.of > 1 ? `${t.text} (${Math.min(t.n(), t.of)}/${t.of})` : t.text;
  }

  serialize() { return { i: this.index, s: this.stats }; }
  load(d) {
    this.index = 0;
    this.stats.wood = this.stats.stone = this.stats.crystal = this.stats.berries = 0; this.stats.placed = {};
    if (d) { this.index = d.i || 0; Object.assign(this.stats, d.s || {}); }
    emit('task');
  }
}
