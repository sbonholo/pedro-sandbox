// Sharing: the phone's own share sheet (share-kit.js), from the menu and after a good race.
// Only the player's own result goes out: place, track and time. No names, nothing tracked, no reward.
import { fmtTime, ordinal } from '../core/util.js';

const NAME = 'Zero Gravity Racing', FONT = '"Oxanium", "Eurostile", "Bank Gothic", "Segoe UI", system-ui, sans-serif';
const laps = (n) => n + (n === 1 ? ' lap' : ' laps');

export function initShare(toast) {
  if (!window.ShareKit) return false; // the game plays the same without it
  window.ShareKit.init({ gate: true, title: NAME, url: 'https://sbonholo.github.io/ArboriumApp/get/zero-gravity-racing/', lang: 'en', toast, family: FONT, accent: '#3ec3ff', accentInk: '#03101f' });
  return true;
}

// What there is to be proud of in a result: a podium place, else a best time, else a best lap. '' when nothing.
export function shareKind(o) {
  if (o.mode !== 'trial' && o.place <= 3 && o.place < o.total) return o.place === 1 ? 'win' : 'podium';
  return o.newRace ? 'time' : o.newLap ? 'lap' : '';
}

export function shareGame() {
  window.ShareKit.share({ text: 'Nine rivals, twisting space roads, zero gravity. Race me in ' + NAME + '!' });
}

export function shareResult(o, track, photo) {
  const kind = o && shareKind(o), S = window.ShareKit;
  if (!kind || S.busy) return;
  const time = fmtTime(kind === 'lap' ? o.bestLap : o.time), level = o.levelLabel ? o.levelLabel + ', ' : '';
  const text = {
    win: `I won on ${track} in ${time}! Can you beat me in ${NAME}?`,
    podium: `I took ${ordinal(o.place)} place on ${track} in ${time}. Can you beat me in ${NAME}?`,
    time: `My new best on ${track}: ${time} for ${laps(o.laps)}. Can you beat it in ${NAME}?`,
    lap: `My new best lap on ${track}: ${time}. Can you beat it in ${NAME}?`,
  }[kind];
  const place = kind === 'win' || kind === 'podium';
  const image = S.card({
    bg: ['#0a1c46', '#04060d'], accent: '#3ec3ff', muted: '#b9cbe6', family: FONT, artH: 780, title: 'ZERO GRAVITY RACING',
    big: place ? ordinal(o.place) + ' place' : time,
    line: place ? `${track} in ${time} (${level}${laps(o.laps)})` : kind === 'lap' ? `My best lap on ${track}` : o.mode === 'trial' ? `Time trial on ${track}, ${laps(o.laps)}` : `My best time on ${track} (${laps(o.laps)})`,
    draw(c, w, h) {
      photo(c, w, h);
      // Fade the photo into the card, and a line of light where they meet.
      const g = c.createLinearGradient(0, h - 190, 0, h + 60);
      g.addColorStop(0, 'rgba(6, 13, 34, 0)'); g.addColorStop(0.76, '#081532'); g.addColorStop(1, 'rgba(8, 20, 48, 0)');
      c.fillStyle = g; c.fillRect(0, h - 190, w, 250);
      const l = c.createLinearGradient(0, 0, w, 0);
      l.addColorStop(0, 'rgba(62, 195, 255, 0)'); l.addColorStop(0.5, '#3ec3ff'); l.addColorStop(1, 'rgba(62, 195, 255, 0)');
      c.fillStyle = l; c.fillRect(0, h, w, 4);
    },
  });
  S.share({ text, image, name: 'zero-gravity-racing' });
}
