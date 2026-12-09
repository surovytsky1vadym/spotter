// Weekly volume balancer (engine phase 4b, coach F8). Pure: no DOM, no state access.
// A plan day is built from slots (muscles); this module says how many sets each muscle needs per week and per session, so no muscle is skewed
// (hamstrings 2 a week, shoulders 0, biceps 16 and lats 6), and fills a day's free minutes with sets where the week still needs them.

// Muscles that count together: the three delt heads, and the two back muscles.
const GROUP = { shoulders: 'delts', side_delts: 'delts', rear_delts: 'delts', lats: 'back' };
export const groupOf = m => GROUP[m] || m;
const SMALL = new Set(['delts', 'biceps', 'triceps', 'calves', 'core', 'glutes']);
export const isSmall = g => SMALL.has(groupOf(g));

// Direct sets per week: [low, high]. Big muscles by level; arms, delts, glutes, calves and core need less.
const BIG_WEEK = { beginner: [8, 12], returning: [8, 12], intermediate: [10, 16], advanced: [12, 20] };
const SMALL_WEEK = { beginner: [4, 8], returning: [4, 8], intermediate: [6, 12], advanced: [6, 12] };
const TINY = new Set(['calves', 'core']);   // a floor of 4 is enough
export function weeklyTarget(level, muscle) {
  const g = groupOf(muscle), lv = BIG_WEEK[level] ? level : 'beginner';
  if (!SMALL.has(g)) return BIG_WEEK[lv];
  const t = SMALL_WEEK[lv];
  return TINY.has(g) ? [Math.min(4, t[0]), t[1]] : t;
}
// At most this many direct sets of one muscle in one session.
export const sessionCap = muscle => (isSmall(muscle) ? 10 : 12);

// Sets an item can grow to: a top-set or 5 x 5 scheme is fixed; main and compound lifts go to 4 (5 in a day of 90 minutes or more, trained lifters), isolation to 3 (4 for an advanced lifter on «Маса» or in a long day), core and calves to 3.
export function setCap(x, { level = 'beginner', goal = 'gain', budget = 0 } = {}) {
  const rx = x.rx;
  if (!rx || rx.scheme || rx.legacy) return x.sets;
  const long = budget >= 90 && (level === 'intermediate' || level === 'advanced');   // a 90-minute day of a trained lifter has room for one more
  if (rx.row === 'iso') return long || (level === 'advanced' && goal === 'gain') ? 4 : 3;
  if (rx.row === 'core' || rx.row === 'calves' || rx.row === 'hold') return 3;
  return long ? 5 : 4;
}

// Direct sets per group of a list of items (item.muscle).
export function directSets(items) {
  const m = new Map();
  for (const x of items) m.set(groupOf(x.muscle), (m.get(groupOf(x.muscle)) || 0) + x.sets);
  return m;
}
// Fractional weekly sets: a direct set 1, a set of a pressing or pulling compound 0.5 for its helpers (the audit's convention).
const HELPERS = { chest: ['triceps', 'delts'], delts: ['triceps'], back: ['biceps'], quads: ['glutes'], hamstrings: ['glutes'] };
export function weekVolume(days) {
  const out = new Map();
  const add = (g, v) => out.set(g, (out.get(g) || 0) + v);
  for (const items of days) for (const x of items) {
    const g = groupOf(x.muscle); add(g, x.sets);
    if (x.rx && (x.rx.row === 'main' || x.rx.row === 'compound')) for (const h of HELPERS[g] || []) add(h, x.sets * 0.5);
  }
  return out;
}

// How many days of the week hold a muscle: weekSlots = the slot muscles of every day of the split.
export function weekFreq(weekSlots) {
  const f = new Map();
  for (const slots of weekSlots) for (const g of new Set(slots.map(groupOf))) f.set(g, (f.get(g) || 0) + 1);
  return f;
}
// The share of the week one session of a muscle carries: [low, high] direct sets.
export function sessionShare(level, muscle, freq) {
  const [lo, hi] = weeklyTarget(level, muscle), f = Math.max(1, freq || 1), cap = sessionCap(muscle);
  return [Math.min(cap, Math.ceil(lo / f)), Math.min(cap, Math.ceil(hi / f))];
}

// A session never holds more than the cap for one muscle: the extra sets go from the last item of that muscle (down to 2 sets, then 1).
// An advanced lifter with two isolation lifts of one muscle does 3 sets of each, not 4.
export function capSession(items, { level = 'beginner' } = {}, withSets) {
  let out = items.slice();
  if (level === 'advanced') {
    const iso = new Map();
    out.forEach((x, i) => { if (x.rx?.row === 'iso') iso.set(groupOf(x.muscle), [...(iso.get(groupOf(x.muscle)) || []), i]); });
    for (const idx of iso.values()) if (idx.length > 1) for (const i of idx) if (out[i].sets > 3 && !out[i].rx.scheme) out[i] = withSets(out[i], 3);
  }
  for (const [g, total] of directSets(out)) {
    let extra = total - sessionCap(g);
    for (const floor of [2, 1]) for (let i = out.length - 1; i >= 0 && extra > 0; i--) {
      if (groupOf(out[i].muscle) !== g || out[i].rx?.scheme) continue;
      while (out[i].sets > floor && extra > 0) { out[i] = withSets(out[i], out[i].sets - 1); extra--; }
    }
  }
  return out;
}

// Adds sets where the week needs them and the minutes allow. Phase 1: every muscle reaches its low share of the week. Phase 2: the free minutes go to the
// muscles still under their high share, then to anything that can still grow (up to the set caps). Main and compound lifts grow first, then isolation, then core.
// opts: { level, goal, freq: Map, budget, minutesOf(items) }. Returns the new items (same order).
export function growDay(items, { level = 'beginner', goal = 'gain', freq = new Map(), budget = 0, minutesOf }, withSets) {
  let out = items.slice();
  if (!(budget > 0) || typeof minutesOf !== 'function') return out;
  const fits = list => minutesOf(list) <= budget + 1e-9;
  const order = x => ({ main: 0, compound: 1, bodyweight: 1, iso: 2, core: 3 }[x.rx?.role] ?? 1);
  const room = (i, list) => {
    const x = list[i], g = groupOf(x.muscle);
    return x.sets < setCap(x, { level, goal, budget }) && (directSets(list).get(g) || 0) < sessionCap(g);
  };
  const tryAdd = (cand, list) => {
    for (const i of cand) { const next = list.slice(); next[i] = withSets(list[i], list[i].sets + 1); if (fits(next)) return next; }
    return null;
  };
  const sorted = list => list.map((x, i) => i).sort((a, b) => list[a].sets - list[b].sets || order(list[a]) - order(list[b]) || a - b);
  let guard = 200;
  // phase 1: low share
  while (guard-- > 0) {
    const ds = directSets(out);
    const need = [...ds].map(([g, d]) => [g, sessionShare(level, g, freq.get(g))[0] - d]).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
    let next = null;
    for (const [g] of need) { next = tryAdd(sorted(out).filter(i => groupOf(out[i].muscle) === g && room(i, out)), out); if (next) break; }
    if (!next) break;
    out = next;
  }
  // phase 2: the free minutes
  for (const strict of [true, false]) while (guard-- > 0) {
    const ds = directSets(out);
    const cand = sorted(out).filter(i => room(i, out) && (!strict || (ds.get(groupOf(out[i].muscle)) || 0) < sessionShare(level, out[i].muscle, freq.get(groupOf(out[i].muscle)))[1]));
    const next = tryAdd(cand, out);
    if (!next) break;
    out = next;
  }
  return out;
}

// Which three lifts a short day keeps. slotLists = the slot muscles of every day of the week, pos = the day asked for, avail = the slot indexes that hold a lift.
// The anchor stays; the other two go to the muscles the earlier days of the week left uncovered (big muscles first), so a 30-minute week still trains
// the hamstrings and the shoulders. Returns the kept slot indexes: the anchor first, then in the order the week needs them (a budget that holds more takes the first 4 or 5).
export function pickShort(slotLists, pos, avail, keep = 3, coverKeep = 3) {
  const cover = new Map();
  const choose = (slots, ok, keep) => {
    const idx = slots.map((_, i) => i).filter(i => ok.includes(i));
    if (idx.length <= keep) return idx;
    const chosen = [idx[0]];
    const score = i => { const g = groupOf(slots[i]); return (cover.get(g) || 0) * 10 + (isSmall(g) ? 5 : 0) + (chosen.some(c => groupOf(slots[c]) === g) ? 30 : 0); };
    while (chosen.length < keep) {
      const best = idx.filter(i => !chosen.includes(i)).sort((a, b) => score(a) - score(b) || a - b)[0];
      chosen.push(best);
    }
    return chosen;   // the anchor first, then the lifts in the order the week needs them
  };
  const mark = (slots, chosen) => chosen.forEach(i => cover.set(groupOf(slots[i]), (cover.get(groupOf(slots[i])) || 0) + 1));
  slotLists.slice(0, pos).forEach(slots => mark(slots, choose(slots, slots.map((_, i) => i), coverKeep)));
  return choose(slotLists[pos] || [], avail, keep);
}
