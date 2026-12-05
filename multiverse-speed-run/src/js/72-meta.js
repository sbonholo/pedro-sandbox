/* ---------- progress that lasts between runs: locker items, skills, milestones, achievements, daily and weekly goals, rebirth ---------- */
const COS_WORD = { bolt: 'LIGHTNING', trail: 'TRAIL', aura: 'AURA', move: 'MOVE' };
// Hands over a locker item, a suit or a skill point. Returns its name, or '' if the player already had it.
function grant(key) {
  if (key === 'sp') { S.sp++; return '+1 SKILL POINT'; }
  const [kind, id] = key.split(':');
  if (kind === 'skin') { if (S.owned.includes(id)) return ''; S.owned.push(id); buildHotbar(); return skinById(id).name + ' SUIT'; }
  if (S.cos.includes(key)) return '';
  S.cos.push(key); return cosById(kind, id).name + ' ' + COS_WORD[kind];
}
const spentSP = () => SKILLS.reduce((n, k) => n + skillLv(k.id), 0);
const skillPoints = () => G.level - 1 + S.sp + S.rebirths * 3 - spentSP();
const skillOpen = (k) => { const i = SKILLS.indexOf(k); return i % 4 === 0 || skillLv(SKILLS[i - 1].id) > 0; };
function buySkill(id) {
  const k = SKILLS.find((x) => x.id === id);
  if (!k || skillLv(id) >= k.max || skillPoints() < 1 || !skillOpen(k)) return false;
  S.skills[id] = skillLv(id) + 1; saveNow(); return true;
}
// A counter as it stands right now, including the run in progress.
function liveStat(k) {
  const run = G.state === 'running' && G.mode === 'run';
  if (k === 'rebirths') return S.rebirths;
  if (k === 'noHit') return Math.max(S.stats.noHit, run ? G.noHitT : 0);
  if (k === 'topStage') return Math.max(S.stats.topStage, run ? G.stage : 0);
  return S.stats[k] || 0;
}
function claimMilestones() {
  const top = Math.max(S.best.mph, G.state === 'running' ? G.topMph : 0);
  while (S.mile < MILES.length && top >= MILES[S.mile][0]) {
    const m = MILES[S.mile++], extra = m[2] ? grant(m[2]) : '';
    addGems(m[1], 'milestone');
    celebrate(fmtMph(m[0]) + ' MPH MILESTONE', '+' + fmt(m[1]) + ' GEMS' + (extra ? '  ·  ' + extra : ''), 'cyan');
  }
}
const dailyReward = (slot) => Math.round(100 * (slot + 1) * gemValueOf(Math.min(S.best.stage, 30)) * (1 + 0.25 * S.rebirths));
const WEEKLY_RINGS = 3000;
function ensureDaily() {
  const today = dayKey();
  if (S.daily.day !== today || S.daily.list.length !== 3) {
    if (!(S.daily.bonus && S.daily.day === dayKey(Date.now() - 864e5))) S.daily.streak = 0;      // the streak only survives if yesterday was finished
    const rng = mulberry(dayNum() * 7919 + 17), pool = DAILY.map((t, i) => i), list = [];
    for (let slot = 0; slot < 3; slot++) {
      const t = DAILY[pool.splice(Math.floor(rng() * pool.length), 1)[0]];
      const goal = t.goals[slot] * (t.scale ? Math.max(1, Math.round(gemValueOf(Math.min(S.best.stage, 30)) * (1 + 0.25 * S.rebirths))) : 1);
      list.push({ id: t.id, goal, base: liveStat(t.stat), done: false });
    }
    S.daily = { day: today, list, streak: S.daily.streak, bonus: false };
  }
  if (S.weekly.key !== weekKey()) S.weekly = { key: weekKey(), base: liveStat('rings'), goal: WEEKLY_RINGS, done: false };
}
function checkGoals(final) {
  ensureDaily();
  for (const a of ACHS) {
    if (S.ach.includes(a.id) || liveStat(a.stat) < a.goal) continue;
    S.ach.push(a.id);
    let r = 'DONE';
    if (a.gems) { addGems(a.gems, 'ach'); r = '+' + fmt(a.gems) + ' GEMS'; } else if (a.sp) { S.sp += a.sp; r = '+' + a.sp + (a.sp > 1 ? ' SKILL POINTS' : ' SKILL POINT'); } else if (a.item) r = grant(a.item) || 'DONE';
    celebrate('ACHIEVEMENT: ' + a.name, r, 'gold');
  }
  S.daily.list.forEach((c, i) => {
    const t = DAILY.find((x) => x.id === c.id);
    if (c.done || liveStat(t.stat) - c.base < c.goal) return;
    c.done = true; const v = dailyReward(i); addGems(v, 'daily'); celebrate('DAILY CHALLENGE DONE', '+' + fmt(v) + ' GEMS', 'cyan');
  });
  if (!S.daily.bonus && S.daily.list.every((c) => c.done)) {
    S.daily.bonus = true; S.daily.streak++;
    const v = dailyReward(2) * 2; addGems(v, 'daily'); celebrate('ALL THREE DONE!', 'BONUS +' + fmt(v) + ' GEMS  ·  ' + S.daily.streak + ' DAY STREAK', 'gold');
  }
  if (!S.weekly.done && liveStat('rings') - S.weekly.base >= S.weekly.goal) {
    S.weekly.done = true; S.sp++; const v = dailyReward(2) * 8; addGems(v, 'weekly'); celebrate('WEEKLY GOAL DONE', '+' + fmt(v) + ' GEMS  ·  +1 SKILL POINT', 'gold');
  }
  if (final) claimMilestones();
}
let goalT = 0;
function goalTick(dt) { goalT += dt; if (goalT > 1.2) { goalT = 0; checkGoals(false); } }

// Rebirth: give up gems and upgrades for permanent power. Suits, locker items, skills, level and achievements stay.
const rebirthReq = (n) => 5000 * Math.pow(5, n);
const canRebirth = () => S.life >= rebirthReq(S.rebirths);
const REBIRTH_PRIZES = { 1: ['skin:singularity', 'aura:nova'], 2: ['bolt:rainbow'], 3: ['trail:prism'] };
function doRebirth() {
  if (!canRebirth()) return false;
  S.rebirths++; S.gems = 0; S.life = 0;
  for (const u of UPG) S.up[u.id] = 0;
  const prizes = (REBIRTH_PRIZES[S.rebirths] || []).map(grant).filter(Boolean);
  G.maxShields = 3; G.shields = 3; saveNow(); checkGoals(false);
  celebrate('REBIRTH ' + S.rebirths, '+25% GEMS  ·  +10% TOP SPEED  ·  +3 SKILL POINTS' + (prizes.length ? '  ·  ' + prizes.join(', ') : ''), 'pink');
  return true;
}
// What is special today. Shown on the menu and in Goals.
function eventsToday() {
  return [
    { name: uniOf(surgeUni()).name + ' SURGE', desc: 'Today gems are worth double in ' + uniOf(surgeUni()).name + '. A new place surges every day.', on: true },
    { name: 'BOSS RUSH', desc: 'Saturday and Sunday: guardians are tougher and pay three times the gems.', on: isWeekend() },
    { name: 'SHARD STORM', desc: 'Wednesday and Sunday: star shards appear three times as often.', on: shardStorm() },
    { name: 'WEEKLY SPEED CUP', desc: 'The weekly leaderboard starts fresh every Monday. Post your best speed.', on: true },
  ];
}
