// What the explorer carries. Counts only, no slots or weight in Phase 1.
import { ITEM_ORDER } from '../core/config.js';
import { emit } from '../core/events.js';

export class Inventory {
  constructor() { this.items = {}; this.reset(); }
  reset() { for (const k of ITEM_ORDER) this.items[k] = 0; emit('inv'); }
  count(k) { return this.items[k] || 0; }
  add(k, n) { this.items[k] = this.count(k) + n; emit('inv'); }
  // cost: { wood: 4, stone: 2 }
  missing(cost) {
    const out = [];
    for (const k in cost) if (this.count(k) < cost[k]) out.push([k, cost[k] - this.count(k)]);
    return out;
  }
  pay(cost) {
    if (this.missing(cost).length) return false;
    for (const k in cost) this.items[k] -= cost[k];
    emit('inv');
    return true;
  }
  refund(cost) { for (const k in cost) this.items[k] = this.count(k) + cost[k]; emit('inv'); }
  serialize() { return { ...this.items }; }
  load(d) { for (const k of ITEM_ORDER) this.items[k] = Math.max(0, Math.floor((d && d[k]) || 0)); emit('inv'); }
}
