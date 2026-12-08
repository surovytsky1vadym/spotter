// Engine phase 3: progression (double / linear, stall ladder), bodyweight progression, the «Сила» 4-week wave and the return after a break
// (coach audit A.9, A.10 #4, C.2, C.3, C.4 #4, Part D). Pure: no DOM, no state access.
import { LOAD_REF } from '../data/exload.js';
import { chainOf } from '../data/exmeta.js';
import { implOf, isBarImpl, minLoad, incFor, snap, loadAt, observe, TAP_RIR, normEquip } from './loads.js';

const DAY = 864e5, WEEK = 7 * DAY;
const eps = 1e-9;
const same = (a, b) => Math.abs(a - b) < 1e-6;

// ---------- exposures ----------
// One entry per finished session of an exercise (oldest first): { date, w (top weight), work: sets at the working weight, all }.
export function exposures(history, id) {
  const out = [];
  for (const r of history || []) {
    const x = (r?.exercises || []).find(y => y.id === id && !y.skipped && !y.pain && (y.sets || []).length);
    if (!x || !r.date) continue;
    const sets = x.sets.map(s => ({ w: Number(s.w) || 0, r: Number(s.r) || 0, ...(Number.isFinite(s.rir) ? { rir: s.rir } : {}) }));
    const w = Math.max(...sets.map(s => s.w));
    out.push({ date: r.date, w, sets, work: w > 0 ? sets.filter(s => s.w >= w * 0.97 - eps) : sets });
  }
  return out.sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
}

// ---------- RIR tap ----------
// «Легко / Якраз / Важко» → reps in reserve (3 / 2 / 0). A tap of «Важко» (0) never allows a step up on its own.
export const tapRir = tap => (Object.prototype.hasOwnProperty.call(TAP_RIR, tap) ? TAP_RIR[tap] : null);

// ---------- ladder ----------
// Engine phase 4a (coach audit F1-F3): a miss is a set under the FLOOR of the range, not a rep that was not added. Two misses in a row at one load = a reactive
// deload (-10 % load, half the sets, one session). Staying inside the range is a hold, never a cut. A step up is predicted first: a jump above 10 % that would
// drop the reps far under the range is replaced by a longer rep target at the same weight.
const STALL_DELOAD = 2;         // consecutive exposures at one load with the weakest set under the floor before the reactive deload
export const RESET_PCT = 0.10;  // the deload takes 10 % off the load
export const DELOAD_SETS = 0.5; // ... and half of the sets
const JUMP_MAX = 0.10;          // a step bigger than 10 % must be backed by a predicted rep count
const PRED_RIR = 2;             // reps in reserve assumed when predicting the reps at the next load

const repsOf = e => e.work.map(s => s.r);
const lowestRep = e => Math.min(...repsOf(e));
const rirOk = e => e.work.every(s => !Number.isFinite(s.rir) || s.rir >= 1);

// Did this exposure earn a step up? linear: every working set at least `lo`; double: the first set at the top of the range and the rest within one rep of it
// (12/12/11 counts, 12/10/10 does not). Both need RIR >= 1.
export function earned(e, { lo, hi, linear = false }) {
  if (!(e.work.length > 0) || !rirOk(e)) return false;
  const reps = repsOf(e);
  if (linear) return Math.min(...reps) >= lo;
  return reps[0] >= hi && Math.min(...reps) >= hi - 1;   // 12/12/11 counts; the total is implied
}
// A miss: not earned and the load is really too heavy: the first (fresh) set is under the floor of the range, or a later set is more than two reps under it
// (one or two reps of fatigue between sets are normal at a fixed load and rest).
const FATIGUE_SLACK = 2;
const missed = (e, cfg) => {
  if (earned(e, cfg)) return false;
  const floor = cfg.floor ?? cfg.lo, reps = repsOf(e);
  return reps[0] < floor || Math.min(...reps) < floor - FATIGUE_SLACK;
};

// Consecutive trailing exposures at the current load that were misses (a hit or a hold inside the range resets the count: no rep added is not a stall).
export function stallCount(exps, cfg) {
  if (!exps.length) return 0;
  const W = exps[exps.length - 1].w;
  let n = 0;
  for (let i = exps.length - 1; i >= 0 && same(exps[i].w, W); i--) { if (missed(exps[i], cfg)) n++; else break; }
  return n;
}

// Linear increment for beginners (audit C.3): 2.5% (upper body) or 4% (lower body) of the load, between the smallest step and 2.5 / 5 kg.
const LOWER_LIFT = new Set(['squat', 'hinge', 'isoL']);
export function linearInc(W, { ex, impl, eq }) {
  const lower = LOWER_LIFT.has(LOAD_REF[ex?.id]?.lift);
  const min = incFor(impl, eq), cap = lower ? 5 : 2.5;
  return Math.max(min, Math.min(cap, W * (lower ? 0.04 : 0.025)));
}
// The next loadable above W (at least one step on this implement).
export function stepUp(W, { impl, eq, inc = null }) {
  let kg = snap(W + (inc ?? incFor(impl, eq)), impl, eq, 'up');
  if (kg <= W + eps) kg = snap(W + 1e-6, impl, eq, 'up');
  return kg > W + eps ? kg : W;   // the top of the rack: nothing heavier exists
}
// The longest rep target a hold may ask for: three above the top of the range, at most 15 (20 for isolation).
const repCap = (hi, role) => Math.max(hi, Math.min(hi + 3, role === 'iso' ? 20 : 15));
// Reps expected at load `kg` from what the last session showed (Epley, the logged RIR or 2 in reserve), aiming PRED_RIR in reserve.
export function predictReps(e, kg) {
  const n = e.work.length || 1;
  const mean = repsOf(e).reduce((a, b) => a + b, 0) / n;
  const rir = e.work.reduce((a, s) => a + (Number.isFinite(s.rir) ? s.rir : 2), 0) / n;
  const e1 = e.w * (1 + (mean + rir) / 30);
  return 30 * (e1 / kg - 1) - PRED_RIR;
}

// → { kg, kind: 'up'|'hold'|'deload', reps, stalls, setsMult? }. exps: oldest first; rx: { range:[lo,hi], floor?, legacy? }; role/level pick linear progression.
export function progressStep({ ex, exps, rx, level = 'beginner', role = 'compound', eq = null }) {
  const impl = implOf(ex);
  eq = eq || normEquip(null);
  const last = exps[exps.length - 1];
  const [lo, hi] = rx?.range || [8, 10];
  const floor = Math.min(lo, rx?.floor ?? lo);
  const linear = (level === 'beginner') && !rx?.scheme && ((role === 'main' && lo !== hi) || !!rx?.legacy);
  const cfg = { lo, hi, linear, floor };
  const W = last.w;
  const stalls = stallCount(exps, cfg);
  const weakest = lowestRep(last);
  const goalReps = Math.min(hi, Math.max(lo, weakest + 1));
  if (earned(last, cfg)) {
    const kg = stepUp(W, { impl, eq, inc: linear ? linearInc(W, { ex, impl, eq }) : null });
    if (!(kg > W + eps)) return { kg: W, kind: 'hold', reps: hi, stalls: 0, linear };
    const cap = repCap(hi, role);
    if (!isBarImpl(impl) && (kg - W) / W > JUMP_MAX + eps && predictReps(last, kg) < floor - 3 && weakest < cap) {
      // Dumbbell and stack steps can be 25-33 %: the predicted reps at the next load would fall far under the range. Same weight, more reps first
      // (once the lifter is at the rep cap the step is taken anyway: there is no other way up).
      return { kg: W, kind: 'hold', reps: Math.min(cap, Math.max(hi, weakest + 1)), stalls: 0, linear, long: true };
    }
    // A load that already failed twice not long ago is not taken again until the reps say the lifter outgrew it (2 above the top of the range).
    const recent = exps.slice(-8);
    const failedHere = recent.some((e, i) => same(e.w, kg) && missed(e, cfg) && recent[i + 1] && same(recent[i + 1].w, kg) && missed(recent[i + 1], cfg));
    if (failedHere && weakest < hi + 2) return { kg: W, kind: 'hold', reps: Math.min(cap, Math.max(hi, weakest + 1)), stalls: 0, linear, long: true };
    return { kg, kind: 'up', reps: lo, stalls: 0, linear };
  }
  if (stalls >= STALL_DELOAD) {
    let kg = Math.max(minLoad(impl, eq), snap(W * (1 - RESET_PCT), impl, eq, 'down'));
    if ((W - kg) / W > 0.15) kg = Math.max(minLoad(impl, eq), snap(W * (1 - RESET_PCT), impl, eq, 'up'));   // coarse rack: the nearest weight above, never a cut of 15 %+
    if (kg < W - eps) return { kg, kind: 'deload', reps: hi, stalls, linear, setsMult: DELOAD_SETS };
    return { kg: W, kind: 'hold', reps: goalReps, stalls, linear, setsMult: DELOAD_SETS };   // the lightest load already: half the sets only
  }
  return { kg: W, kind: 'hold', reps: goalReps, stalls, linear };
}

// ---------- bodyweight ----------
// Loadless work progresses by reps, then a harder variant of the same chain, then added load (a belt or a backpack).
const WEIGHTABLE = new Set(['pull_up', 'chin_up', 'push_up', 'decline_push_up', 'dips', 'bodyweight_squat', 'inverted_row_table']);
export function harderVariant(ex, isBw) {
  const chain = chainOf(ex?.id);
  if (!chain) return null;
  const i = chain.indexOf(ex.id);
  for (let k = i - 1; k >= 0; k--) { const id = chain[k]; if (isBw(id)) return id; else break; }
  return null;
}
// → { kind: 'reps'|'harder'|'load'|'hold', reps?, to?, addKg? } | null (no history). isBw(id): is that exercise loadless.
export function bodyweightStep({ ex, exps, rx, isBw = () => false }) {
  if (!exps.length) return null;
  const last = exps[exps.length - 1];
  const [lo, hi] = rx?.range || [5, 12];
  const reps = last.sets.map(s => s.r);
  const weakest = Math.min(...reps);
  if (weakest >= hi && rirOk({ work: last.sets })) {
    const to = harderVariant(ex, isBw);
    if (to) return { kind: 'harder', to, reps: lo };
    if (WEIGHTABLE.has(ex.id)) return { kind: 'load', addKg: 2.5, reps: lo };
    return { kind: 'hold', reps: hi };
  }
  return { kind: 'reps', reps: Math.min(hi, Math.max(lo, weakest + 1)) };
}

// ---------- «Сила» 4-week wave ----------
export const WAVE_WEEKS = 4;
// Week (1..4) of the mesocycle from its start date; 1 without a start. A mesocycle restarts after a long break (the caller moves `start`).
// `trained` (optional, workout dates): a calendar week without any training does not advance the wave (the deload week is not reached by sitting out).
export function waveWeek(start, now = Date.now(), trained = null) {
  const t = Date.parse(start);
  if (!Number.isFinite(t)) return 1;
  const mon = d => { const x = new Date(d); const day = (x.getDay() + 6) % 7; x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - day); return x.getTime(); };
  const k0 = Math.max(0, Math.round((mon(now) - mon(t)) / WEEK));
  let k = k0;
  if (Array.isArray(trained)) {
    const weeks = new Set(trained.map(d => Date.parse(d)).filter(Number.isFinite).map(d => Math.round((mon(d) - mon(t)) / WEEK)));
    k = 0;
    for (let i = 0; i < k0; i++) if (i === 0 || weeks.has(i)) k++;     // the start week counts: the wave starts with a workout
  }
  return ((k % WAVE_WEEKS) + WAVE_WEEKS) % WAVE_WEEKS + 1;
}
// Audit C.3 table. top: reps and RIR of the single top set; back: back-off sets and their drop; vol: the volume day of the same lift; acc: accessory RIR.
export const WAVE = [
  { week: 1, top: { reps: 5, rir: [3, 3] }, back: { sets: 3, pct: 0.10 }, vol: { sets: 4, reps: 6, rir: [3, 3] }, acc: [2, 2], half: false },
  { week: 2, top: { reps: 4, rir: [2, 2] }, back: { sets: 3, pct: 0.10 }, vol: { sets: 4, reps: 6, rir: [2, 2] }, acc: [1, 2], half: false },
  { week: 3, top: { reps: 3, rir: [1, 2] }, back: { sets: 3, pct: 0.10 }, vol: { sets: 4, reps: 5, rir: [2, 2] }, acc: [1, 1], half: false },
  { week: 4, top: { reps: 3, rir: [3, 3] }, back: { sets: 1, pct: 0.15 }, vol: { sets: 2, reps: 5, rir: [4, 4] }, acc: [2, 2], half: true },
];
export const waveOf = week => WAVE[((Math.max(1, Math.round(week) || 1) - 1) % WAVE_WEEKS)];
export const hasWave = (goal, level) => goal === 'strength' && (level === 'intermediate' || level === 'advanced');

// Returns the rx for the wave week (a new object), or rx itself when the wave does not apply to this class.
export function applyWave(rx, { goal, level, week }) {
  if (!rx || !hasWave(goal, level) || !week) return rx;
  const wv = waveOf(week);
  const tag = { week: wv.week, wave: true };
  if (rx.row === 'main' && rx.scheme === 'top') {
    const reps = level === 'advanced' ? Math.min(rx.range[0], wv.top.reps) : wv.top.reps;
    return { ...rx, ...tag, range: [reps, reps], reps, back: wv.back.sets, pct: wv.back.pct, sets: 1 + wv.back.sets, rir: wv.top.rir };
  }
  if (rx.role === 'main' && rx.row === 'compound') {   // a main lift that is not the anchor: its volume day
    return { ...rx, ...tag, sets: wv.vol.sets, range: [wv.vol.reps, wv.vol.reps], reps: wv.vol.reps, rir: wv.vol.rir };
  }
  if (rx.row === 'compound' || rx.row === 'iso') {
    const sets = wv.half ? Math.max(1, Math.ceil(rx.sets / 2)) : rx.sets;
    return { ...rx, ...tag, sets, rir: wv.acc };
  }
  return rx;
}
// Load of a wave top set from an e1RM: snapped down to a real weight. rir = the easier end of the target.
export function waveTopLoad(e1rm, rx, { impl, eq }) {
  if (!(e1rm > 0) || !rx) return null;
  const kg = snap(loadAt(e1rm, rx.range[0], rx.rir[1]), impl, eq, 'down');
  return Math.max(minLoad(impl, eq), kg);
}
// e1RM from the top sets of a lift (oldest first); a set without a tap counts as 2 in reserve.
export function topSetE1rm(exps) {
  let est = null;
  for (const e of exps.slice(-8)) {
    const t = Date.parse(e.date), s = e.sets.find(x => x.w >= e.w - eps) || e.sets[0];
    est = observe(est, { w: s.w, r: s.r, rir: s.rir, t });
  }
  return est;
}

// ---------- return after a break (Part D) ----------
export const RETURN_ROWS = [
  { max: 7, factor: { beginner: 1, intermediate: 1, advanced: 1 }, setsMult: 1, dropMain: 0, probe: false, rirPlus: 0, noSingles: false },
  { max: 14, factor: { beginner: 1, intermediate: 1, advanced: 1 }, setsMult: 1, dropMain: 1, probe: true, rirPlus: 0, noSingles: false },       // -1 set on main lifts when > 10 days
  { max: 21, factor: { beginner: 0.95, intermediate: 0.95, advanced: 1 }, setsMult: 1, dropAll: 1, probe: true, rirPlus: 1, noSingles: true },
  { max: 35, factor: { beginner: 0.90, intermediate: 0.925, advanced: 0.95 }, setsMult: 0.7, probe: true, rirPlus: 1, noSingles: true },
  { max: 56, factor: { beginner: 0.85, intermediate: 0.875, advanced: 0.90 }, setsMult: 0.6, probe: true, rirPlus: 1, noSingles: true },
  { max: Infinity, factor: { beginner: null, intermediate: 0.75, advanced: 0.80 }, setsMult: 0.6, probe: true, rirPlus: 1, noSingles: true, e1rm: true },
];
export const levelKey = level => (level === 'beginner' ? 'beginner' : level === 'advanced' ? 'advanced' : 'intermediate');

// → { gap, factor (null = re-calibrate / from e1RM), f (the factor to use from e1RM, > 56 days), setsMult, dropMain, dropAll, probe, rirPlus, noSingles, e1rm }
// breakReason: 'ill' | 'injury' | null: -5% more, RIR +1, sets x0.6 in the first session.
export function returnPlan(gap, level, breakReason = null) {
  const row = RETURN_ROWS.find(r => gap <= r.max);
  const lk = levelKey(level);
  let factor = row.factor[lk];
  const out = { gap, factor, setsMult: row.setsMult, dropMain: row.dropMain || 0, dropAll: row.dropAll || 0, probe: row.probe, rirPlus: row.rirPlus, noSingles: row.noSingles, e1rm: !!row.e1rm };
  if (breakReason === 'ill' || breakReason === 'injury') {
    if (gap > 7) {
      if (factor != null) factor = Math.max(0, factor - 0.05);
      out.factor = factor; out.f = factor; out.setsMult = Math.min(out.setsMult, 0.6); out.rirPlus = 1; out.noSingles = true; out.probe = true; out.ill = true;
      if (row.e1rm) out.factor = null;
    }
  }
  if (row.e1rm) out.f = lk === 'beginner' ? null : Math.max(0, row.factor[lk] - (out.ill ? 0.05 : 0));
  return out;
}
// Sets of one exercise in the first session after the break.
export function returnSets(sets, plan, { main = false, anchorTop = false } = {}) {
  if (!plan || !plan.probe) return sets;
  let n = sets;
  if (plan.dropMain && main && plan.gap > 10) n -= plan.dropMain;
  if (plan.dropAll) n -= plan.dropAll;
  if (plan.setsMult < 1) n = Math.round(n * plan.setsMult);
  return Math.max(Math.min(sets, 2), n);
}
// The load of the first session back from the load before the break (never below the lightest, snapped down). null = no cut.
export function returnLoad(preW, plan, { impl, eq }) {
  if (!plan || !plan.probe || plan.factor == null || plan.factor >= 1 - eps) return null;
  const kg = Math.max(minLoad(impl, eq), snap(preW * plan.factor, impl, eq, 'down'));
  return kg < preW - eps ? kg : null;
}
// Probe verdict after set 1 (D.3). tap: easy|ok|hard; reps: reps of set 1; range: [lo,hi]. Never above the pre-break load plus one step today.
// → { kg (for the remaining sets), kind: 'up'|'keep'|'down', dropSet }
export function probeResult({ tap, reps, range, w, pre, gap, impl, eq }) {
  const lo = range?.[0] ?? 8;
  const step = incFor(impl, eq);
  const hard = tap === 'hard' || (Number.isFinite(reps) && reps > 0 && reps < lo);
  if (hard) return { kg: Math.max(minLoad(impl, eq), snap(w - step, impl, eq, 'down')), kind: 'down', dropSet: true };
  if (tap === 'easy') {
    const target = gap <= 21 ? pre : Math.min(pre, stepUp(w, { impl, eq }));
    return { kg: Math.max(w, Math.min(pre + step, target)), kind: 'up', dropSet: false };
  }
  return { kg: w, kind: 'keep', dropSet: false };
}
// Next session after a cut return: half of the remaining way to the pre-break load (at least one step), held after a hard or failed session.
export function returnClimb({ last, prev, impl, eq }) {
  if (!prev || !(prev.w > last.w + eps)) return null;
  const gapDays = (Date.parse(last.date) - Date.parse(prev.date)) / DAY;
  if (!(gapDays >= 8)) return null;
  const hard = last.work.some(s => Number.isFinite(s.rir) && s.rir < 1);
  if (hard) return { kg: last.w, kind: 'hold', pre: prev.w };
  let kg = snap(last.w + (prev.w - last.w) / 2, impl, eq, 'up');
  kg = Math.max(kg, stepUp(last.w, { impl, eq }));
  return { kg: Math.min(kg, prev.w), kind: 'climb', pre: prev.w };
}

// ---------- Ukrainian copy ----------
export const PROG_WHY = {
  'prog.up': 'Усі підходи вдалися із запасом, тож додаємо вагу.',
  'prog.deload': 'Два тренування поспіль нижче діапазону: розвантаження. Вага на {p}% легша й удвічі менше підходів, а далі знову ростемо.',
  'prog.deload.floor': 'Два тренування поспіль нижче діапазону, а легшої ваги вже немає: цього разу вдвічі менше підходів.',
  'prog.pain': 'Болить, тож вага на {p}% легша, а підходів менше. Рахуємо це безпечною дозою, а не провалом.',
  'prog.wave': 'Тиждень {k} з 4: щотижня трохи важче, а 4-й легкий, щоб сила «проявилась».',
  'prog.bw.harder': 'Усі підходи на {r} повторів: час перейти на складніший варіант.',
  'prog.bw.load': 'Усі підходи на {r} повторів: додай трохи ваги (пояс або рюкзак) і знову цілься в {lo}.',
  'prog.bw.reps': 'Мета на сьогодні: {r} повторів у кожному підході.',
  'resume.light': 'Перерва {d} днів: перший підхід на {p}% легший. Якщо буде легко, одразу повернемо звичну вагу.',
  'resume.climb': 'Повертаємось до звичної ваги: сьогодні {w} кг.',
  'resume.probe.up': 'Легко після перерви: повертаємо {w} кг. Таке буває: втома встигла піти.',
  'resume.probe.down': 'Поки важкувато: лишаємо {w} кг і прибираємо один підхід. За 2–3 тренування повернешся.',
};
export const progWhyText = (key, vars = {}) => (PROG_WHY[key] || '').replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? '').replace('.', ','));
