// Exercise classes, per-class prescription (sets, reps, RIR, rest) and the session-duration model (coach audit C.1, C.2, C.3, E.3).
// Pure: no DOM, no state access.
import { EXMETA } from '../data/exmeta.js';
import { applyWave } from './progression.js';

// ---------- C.1 classes ----------
// main = the big barbell lifts; compound = machine / dumbbell / cable presses and rows, pulldowns, lunges, RDL, bodyweight presses;
// iso = single-joint work; core = core, calves and timed holds; bodyweight = loadless pulls, pushes and squats.
export const ROLES = ['main', 'compound', 'iso', 'core', 'bodyweight'];
const MAIN = new Set(['squat', 'bench_press', 'deadlift', 'trap_bar_deadlift', 'overhead_press', 'barbell_row', 'front_squat', 'close_grip_bench_press', 'hip_thrust', 'incline_barbell_press']);
const BW_COMPOUND = new Set(['pull_up', 'chin_up']);   // loadless, but a main pattern: a rep range, no weight

export function roleOf(ex) {
  if (!ex) return 'compound';
  if (MAIN.has(ex.id)) return 'main';
  if (ex.muscle === 'core' || ex.muscle === 'calves' || ex.timed) return 'core';
  const pat = EXMETA[ex.id]?.pattern;
  if (pat && pat.startsWith('iso')) return 'iso';
  if (ex.bw || BW_COMPOUND.has(ex.id)) return 'bodyweight';
  return 'compound';
}
export const ROLE_NAME = { main: 'Головна вправа', compound: 'Базова вправа', iso: 'Ізоляція', core: 'Кор і литки', bodyweight: 'Власна вага' };

// ---------- C.2 / C.3 decision table ----------
// PRESCRIBE[goal][row] -> { sets, range:[lo,hi], rir:[a,b], rest (s), pre? (reps prefilled; default hi) }. Rows: main (the anchor), compound
// (also a second main lift), iso, core (core), calves, hold (timed), bodyweight.
const ISO = (sets, range, rir, rest = 75) => ({ sets, range, rir, rest });
const CORE = { sets: 2, range: [10, 15], rir: [1, 2], rest: 60 };
const CALF = { sets: 3, range: [10, 20], rir: [1, 2], rest: 60 };
const HOLD = { sets: 2, range: [30, 45], rir: [1, 2], rest: 60 };
const BW = { sets: 3, range: [5, 12], rir: [2, 2], rest: 90, pre: 10 };
const COMPOUND_GAIN = { sets: 3, range: [8, 12], rir: [1, 2], rest: 120 };
const COMPOUND_MAINT = { sets: 3, range: [8, 12], rir: [2, 2], rest: 120 };
const TAIL = { core: CORE, calves: CALF, hold: HOLD, bodyweight: BW };
export const PRESCRIBE = {
  gain: { main: { sets: 3, range: [6, 10], rir: [2, 2], rest: 150 }, compound: COMPOUND_GAIN, iso: ISO(3, [10, 15], [0, 2]), ...TAIL },
  cut: { main: { sets: 3, range: [5, 8], rir: [2, 3], rest: 150 }, compound: COMPOUND_MAINT, iso: ISO(2, [10, 15], [1, 2]), ...TAIL },
  maintain: { main: { sets: 3, range: [6, 10], rir: [2, 3], rest: 150 }, compound: COMPOUND_MAINT, iso: ISO(2, [10, 15], [2, 2]), ...TAIL },
  // «Сила»: the anchor is level-dependent (STRENGTH_ANCHOR); everything else is moderate so muscle keeps growing.
  strength: { main: null, compound: { sets: 3, range: [5, 8], rir: [2, 2], rest: 150 }, iso: ISO(2, [8, 12], [1, 2]), ...TAIL, core: { sets: 2, range: [10, 15], rir: [1, 2], rest: 60 } },
};
// C.3 level gate. scheme 'top': one top set, then `back` back-off sets at -pct load for the same reps.
export const STRENGTH_ANCHOR = {
  beginner: { sets: 3, range: [5, 5], rir: [2, 2], rest: 210, scheme: 'fives' },
  returning: { sets: 3, range: [5, 5], rir: [2, 2], rest: 210, scheme: 'fives' },
  intermediate: { sets: 4, range: [5, 5], rir: [2, 3], rest: 210, scheme: 'top', top: 1, back: 3, pct: 0.10 },
  advanced: { sets: 4, range: [3, 3], rir: [1, 2], rest: 240, scheme: 'top', top: 1, back: 3, pct: 0.10 },
};

// The row of PRESCRIBE for an exercise. A main lift that is not the day's anchor trains like a compound.
export function rowOf(ex, anchor) {
  const role = roleOf(ex);
  if (role === 'main') return anchor ? 'main' : 'compound';
  if (role === 'core') return ex.timed || ex.id === 'plank' ? 'hold' : ex.muscle === 'calves' ? 'calves' : 'core';
  return role;
}

// → { role, row, anchor, sets, reps (prefilled = top of the range), range, rir, rest, scheme?, back?, pct? }
export function prescribe(ex, { goal = 'gain', level = 'beginner', anchor = false, week = null } = {}) {
  const role = roleOf(ex), row = rowOf(ex, anchor);
  const table = PRESCRIBE[goal] || PRESCRIBE.gain;
  let r = row === 'main' && goal === 'strength' ? (STRENGTH_ANCHOR[level] || STRENGTH_ANCHOR.beginner) : table[row];
  r = { ...r };
  const novice = level === 'beginner' || level === 'returning';
  if (novice && row === 'main' && goal !== 'strength') r.range = [Math.min(r.range[1], r.range[0] + 2), r.range[1]];   // rep floor +2
  if (novice && row !== 'hold' && row !== 'core' && row !== 'calves') r.rir = [Math.min(3, r.rir[0] + 1), Math.min(3, r.rir[1] + 1)];   // one more in reserve
  if (level === 'advanced' && row === 'main' && goal !== 'strength') r.sets = 4;
  // Batch 19: ranges and accessories scale with the class. Advanced lifters train the lifts heavier and the accessories harder; a trained
  // lifter holds a plank for longer than 2 x 30 s. Every other class keeps its rows.
  if (level === 'advanced' && goal !== 'strength') {
    if (row === 'main' && goal === 'gain') r.range = [5, 8];
    if (row === 'compound') r.range = [6, 10];
    if (row === 'iso' && goal === 'gain') { r.range = [8, 12]; r.sets = Math.min(4, r.sets + 1); }
  }
  if (level === 'advanced') {
    if (row === 'core') { r.sets = 3; r.range = [12, 20]; }
    if (row === 'hold') { r.sets = 3; r.range = [60, 75]; }
  }
  if (novice && (row === 'main' || row === 'compound') && r.rest > 90 && r.scheme !== 'fives') r.rest = Math.max(90, r.rest - 30);
  if (novice && r.scheme === 'fives') r.rest = Math.max(90, r.rest - 30);
  const timed = row === 'hold';
  // A hold starts at 30 s, and at 50 s for an advanced lifter (a named duration of the exercise wins when longer).
  const holdBase = Math.max(typeof ex.timed === 'number' ? ex.timed : 30, level === 'advanced' ? 50 : 0);
  const hi = timed ? holdBase : r.range[1];
  const lo = timed ? hi : r.range[0];
  const sets = (r.scheme === 'top' ? 1 + r.back : r.sets);
  const out = { role, row, anchor: !!anchor, sets, reps: timed ? hi : (r.pre ?? hi), range: timed ? [hi, Math.max(hi, r.range[1])] : [lo, hi], rir: r.rir, rest: r.rest,
    ...(r.scheme ? { scheme: r.scheme } : {}), ...(r.scheme === 'top' ? { back: r.back, pct: r.pct } : {}) };
  return week && !timed ? applyWave(out, { goal, level, week }) : out;   // «Сила» 4-week wave (intermediate, advanced)
}

// ---------- pain dose (coach F6) ----------
// An exercise that provokes a flagged region is dosed by the zone: amber = one set fewer (never under 2), 10-15 reps (8-12 for a main lift), at least 3 in reserve;
// caution = one more rep in reserve. Returns { sets, reps, rx } (a new rx) or null when the zone asks for no change or the class has no dose (core, calves, holds, «Сила» top sets keep their reps).
export function painDoseRx(rx, sets, zone) {
  if (!rx || rx.row === 'hold' || rx.row === 'core' || rx.row === 'calves') return null;
  if (zone === 'caution') return { sets, reps: rx.reps, rx: { ...rx, rir: rx.rir.map(n => Math.min(4, n + 1)), pain: 'caution' } };
  if (zone !== 'amber' && zone !== 'red') return null;
  const rir = rx.rir.map(n => Math.max(3, n));
  if (rx.scheme === 'top') {   // one top set, one back-off fewer
    const back = Math.max(1, (rx.back ?? sets - 1) - 1);
    return { sets: 1 + back, reps: rx.reps, rx: { ...rx, back, sets: 1 + back, rir, pain: 'amber' } };
  }
  const n = Math.max(Math.min(sets, 2), sets - 1);
  const range = rx.role === 'main' ? [8, 12] : [10, 15];
  const { legacy, ...rest } = rx;   // a dosed A4 lift is no longer the plain 4 x 10
  return { sets: n, reps: range[1], rx: { ...rest, sets: n, range, reps: range[1], rir, pain: 'amber' } };
}

// ---------- display ----------
const dash = ([a, b]) => (a === b ? String(a) : `${a}–${b}`);
export const repsText = rx => dash(rx.range);
export const rirText = rx => dash(rx.rir);
// The reps of a plan item as every screen shows them: the prescribed range («5–8»), one number when the range is one value, seconds for a hold.
export const repsOf = x => {
  const r = x?.rx?.range;
  if (x?.rx?.legacy) return String(x.reps);   // the frozen A4 plan is a plain 4 × 10
  if (!r || x.rx.row === 'hold' || r[0] === r[1]) return String(r && x.rx.row !== 'hold' ? r[0] : x?.reps ?? '');
  return `${r[0]}–${r[1]}`;
};
// «3×5–8»: the same short form on Home, the plan reveal and the workout preview.
export const setsRepsOf = x => `${x.sets}×${repsOf(x)}`;
// «ще 2 в запасі»: reps left in the tank, in plain words (the same line everywhere RIR used to show as «запас 2»).
export const reserveText = rx => `ще ${rirText(rx)} в запасі`;
// «3 × 8–10 · ще 2 в запасі»
export function prescriptionLine(x) {
  const rx = x.rx;
  if (!rx) return `${x.sets} × ${x.reps}`;
  if (rx.scheme === 'top') return `1 × ${rx.range[0]} + ${x.sets - 1} × ${rx.range[0]} полегшених · ${reserveText(rx)}${rx.week ? ` · тиждень ${rx.week} з 4` : ''}`;
  return `${x.sets} × ${repsText(rx)} · ${reserveText(rx)}`;
}
export function restLabel(sec) {
  const m = Math.floor(sec / 60), s = sec % 60;
  return s ? `${m}:${String(s).padStart(2, '0')}` : `${m}:00`;
}
// One Ukrainian line under the sets: why the rest is what it is.
export function restWhy(rx) {
  if (!rx) return '';
  if (rx.ss) return 'Суперсет із сусідньою вправою: підхід, одразу підхід парної, і лише тоді відпочинок. Так тренування вкладається в короткий час.';
  if (rx.scheme === 'top' || rx.row === 'main' || rx.rest >= 180) return 'Після важкого підходу сила відновлюється довше, і так наступний підхід буде таким же сильним.';
  if (rx.row === 'compound' || rx.row === 'bodyweight') return 'На базових вправах коротший відпочинок «з’їдає» повтори в наступних підходах.';
  return 'Для ізоляції довший відпочинок майже нічого не додає.';
}

// ---------- rest (C.2 restFor) ----------
// rx: a prescription (or a saved slot's rx); set: { reps?, index? }. settings: { restMode: 'auto'|'fixed', restSec }.
export function restFor(rx, set = {}, settings = {}) {
  if (settings.restMode === 'fixed' && settings.restSec) return settings.restSec;
  if (!rx) return settings.restSec || 90;
  let base = rx.rest;
  const reps = Number(set.reps);
  if (rx.scheme === 'top' && (set.index ?? 0) === 0) base = Math.max(base, 210);
  else if ((rx.row === 'main' || rx.row === 'compound') && Number.isFinite(reps) && reps > 0 && reps <= 5) base = Math.max(base, rx.legacy ? base : 180);
  return Math.round(base / 5) * 5;
}

// ---------- E.3 session duration (engine phase 4b F7) ----------
const TEMPO = { main: 3, compound: 3, bodyweight: 3, iso: 2.5, core: 2.5 };
// Movement families: only the first compound of each one carries a ramp, as in the workout (barbell.js warmupIndexes).
const FAMILY = { squat: 'legs', hinge: 'legs', lunge: 'legs', hpush: 'push', vpush: 'push', hpull: 'pull', vpull: 'pull' };
export const familyOfId = id => FAMILY[EXMETA[id]?.pattern] || null;
// Warm-up sets the first lift of a movement family needs. A heavy anchor has the whole ramp of F12 (3-5 sets), another main lift two, a machine or dumbbell press one.
export function warmupSetsGuess(rx, firstOfFamily) {
  if (!rx || !firstOfFamily) return 0;
  if (rx.short) return rx.anchor && rx.row === 'main' ? 2 : rx.row === 'iso' || rx.row === 'bodyweight' ? 0 : 1;   // a short day: the anchor ramps in 2 sets, the next lift of a family in 1
  if (rx.row === 'main') return rx.scheme === 'top' || rx.range?.[1] <= 5 ? 4 : 3;
  if (rx.role === 'main') return rx.scheme ? 3 : 2;
  if (rx.row === 'compound') return 1;
  return 0;
}
// x: { id, sets, reps, rx? } with `ex` resolved by the caller. Seconds for one exercise. `firstOfFamily`: it carries the family's ramp (`firstOfMuscle` is the old name).
export function exerciseSeconds(x, ex, { firstOfFamily = false, firstOfMuscle = false, settings = {}, rx: rxIn = null } = {}) {
  const rx = rxIn || x.rx || null;
  const role = rx?.role || roleOf(ex);
  const timed = rx?.row === 'hold';
  const reps = Number(x.reps) || 10;
  const work = (timed ? reps : reps * (TEMPO[role] || 3)) + 10;
  let sec = 0;
  for (let j = 0; j < x.sets; j++) sec += work + restFor(rx || { rest: 90 }, { reps, index: j }, settings);
  sec += warmupSetsGuess(rx, firstOfFamily || firstOfMuscle) * (25 + 50);
  sec += ex && ex.equip === 'barbell' ? 60 : 30;   // setup and walking
  return sec;
}
export const GENERAL_WARMUP_MIN = 4;
export const roundUp5 = min => Math.ceil(min / 5 - 1e-9) * 5;
// Raw minutes (not rounded) for a list of plan items. `exOf(id)` -> exercise. A warm-up is counted for the first exercise of each movement family only;
// a day with no compound at all has one light opener. A superset (items sharing rx.ss) rests once per round: the shorter rest runs inside the longer.
export function dayMinutes(items, exOf, settings = {}) {
  const seen = new Set();
  let sec = 0, sawFamily = false;
  const restOf = x => { const reps = Number(x.reps) || 10; return restFor(x.rx || { rest: 90 }, { reps, index: 0 }, settings); };
  const ss = new Map();
  items.forEach((x, i) => {
    const ex = exOf(x.id);
    const fam = ex ? familyOfId(ex.id) : null;
    const first = !!fam && !seen.has(fam); if (fam) { seen.add(fam); sawFamily = true; }
    sec += exerciseSeconds(x, ex, { firstOfFamily: first, settings });
    const tag = x.rx?.ss; if (tag) { if (!ss.has(tag)) ss.set(tag, []); ss.get(tag).push(x); }
  });
  if (!sawFamily && items.length) sec += 25 + 50;   // the light opener
  for (const pair of ss.values()) if (pair.length === 2) sec -= Math.min(pair[0].sets, pair[1].sets) * Math.min(restOf(pair[0]), restOf(pair[1]));
  return GENERAL_WARMUP_MIN + sec / 60;
}

export const MIN_MINUTES = 20, MAX_MINUTES = 150, DEFAULT_MINUTES = 60;
export const clampMinutes = n => (Number.isFinite(+n) && +n > 0 ? Math.min(MAX_MINUTES, Math.max(MIN_MINUTES, Math.round(+n))) : null);

// One set count on an item; a top-set scheme keeps its back-off count in step (1 top set + back-offs).
export const withSets = (x, n) => ({ ...x, sets: n, rx: x.rx ? { ...x.rx, sets: n, ...(x.rx.scheme === 'top' ? { back: Math.max(0, n - 1) } : {}) } : x.rx });

// ---------- short sessions (F7): 3 exercises x 3 sets, a superset, shorter rests ----------
export const SHORT_MIN = 40;
const SHORT_REST = { main: 120, compound: 90, bodyweight: 90, iso: 60, core: 60, calves: 60, hold: 60 };
const isLegs = id => familyOfId(id) === 'legs';
const PULLS = new Set(['hpull', 'vpull']), PUSHES = new Set(['hpush', 'vpush']);
const kindOf = id => { const p = EXMETA[id]?.pattern; return PUSHES.has(p) ? 'push' : PULLS.has(p) ? 'pull' : null; };
// Pairs two lifts of a short day into a superset: a press with a pull (the coach's pair), else two lifts of different muscles that are not heavy leg work.
// Returns the items in the same order with `rx.ss` set on the pair (and the partner moved right behind the first of the pair).
export function tagSupersets(items, exOf) {
  const out = items.map(x => (x.rx?.ss ? { ...x, rx: (({ ss, ...r }) => r)(x.rx) } : x));
  const used = new Set();
  const ok = i => !used.has(i) && !isLegs(out[i].id) && out[i].rx?.scheme !== 'top';
  const findPair = () => {
    for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) {
      if (ok(i) && ok(j) && kindOf(out[i].id) && kindOf(out[j].id) && kindOf(out[i].id) !== kindOf(out[j].id)) return [i, j];
    }
    const idx = out.map((_, i) => i).filter(ok);
    if (idx.length >= 2) { const [i, j] = idx.slice(-2); if (exOf(out[i].id)?.muscle !== exOf(out[j].id)?.muscle) return [i, j]; }
    return null;
  };
  for (const tag of ['a', 'b']) {
    const pair = findPair(); if (!pair) break;
    const [i, j] = pair; used.add(i); used.add(j);
    out[i] = { ...out[i], rx: { ...out[i].rx, ss: tag } };
    out[j] = { ...out[j], rx: { ...out[j].rx, ss: tag } };
  }
  // the partner goes right behind the first of the pair
  const res = [];
  for (const x of out) {
    if (x.rx?.ss && res.some(y => y.rx?.ss === x.rx.ss)) continue;
    res.push(x);
    if (x.rx?.ss) res.push(out.find(y => y !== x && y.rx?.ss === x.rx.ss));
  }
  return res;
}
// The short-day shape of one item: at most 3 sets, rests of 120 / 90 / 60 s by class (never longer than the class rest it had).
export function shortItem(x) {
  const x3 = x.sets > 3 ? withSets(x, 3) : x;
  const rest = Math.min(x3.rx?.rest ?? 90, SHORT_REST[x3.rx?.row] ?? 90);
  return { ...x3, rx: x3.rx ? { ...x3.rx, rest, short: true } : x3.rx };
}

// Fits a day to a budget. items: in priority order (index 0 = the anchor, last = first to go); each { id, sets, reps, rx }.
// A budget of 40 minutes or less is a short day: 3 exercises x 3 sets, rests of 120 / 90 / 60 s, a press + pull superset; then it is trimmed the same way as a long one.
// Otherwise: drops the lowest-priority work first (down to 4 exercises), then trims its sets (to 2), then drops down to 3 exercises, then trims the
// anchor itself to 2 sets, then (budgets near the 20-minute minimum) drops to the anchor alone. The anchor is never removed. Returns the kept items in the same order.
export function fitToBudget(items, budget, exOf, settings = {}, { short: shortIn = null } = {}) {
  let out = items.map(x => ({ ...x }));
  if (!(budget > 0)) return out;
  const short = shortIn ?? budget <= SHORT_MIN;   // the frozen A4 day is fitted with slack, so the caller says whether it is a short day
  if (short) {
    // 3 exercises x 3 sets is the floor; a 4th or 5th lift joins when the budget holds it without cutting any set
    const base = out.map(shortItem);
    for (const keep of [5, 4, 3]) {
      const cand = tagSupersets(base.slice(0, keep), exOf);
      if (keep <= 3 || (cand.length === keep && dayMinutes(cand, exOf, settings) <= budget + 1e-9)) { out = cand; break; }
    }
  }
  const over = () => dayMinutes(out, exOf, settings) > budget + 1e-9;
  let guard = 200;
  while (over() && guard-- > 0) {
    const tail = out.length - 1;
    if (out.length > 4 && tail > 0) { out.pop(); continue; }
    const trim = [...out.keys()].reverse().find(k => k > 0 && out[k].sets > 2 && out[k].rx?.scheme !== 'top');
    if (trim != null) { out[trim] = withSets(out[trim], out[trim].sets - 1); continue; }
    if (out.length > 3 && tail > 0) { out.pop(); continue; }
    if (out[0].sets > 2) { out[0] = withSets(out[0], out[0].sets - 1); continue; }   // a top-set anchor keeps its top set and loses back-offs
    if (out.length > 1 && tail > 0) { out.pop(); if (short) out = tagSupersets(out, exOf); continue; }   // a very short budget: the anchor and what still fits, down to the anchor alone
    break;
  }
  return out;
}
