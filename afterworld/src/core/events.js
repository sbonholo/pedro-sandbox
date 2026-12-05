// Tiny event bus so systems can talk without knowing about each other.
const map = new Map();
export function on(name, fn) { (map.get(name) || map.set(name, []).get(name)).push(fn); }
export function emit(name, data) { const l = map.get(name); if (l) for (const fn of l) fn(data); }
