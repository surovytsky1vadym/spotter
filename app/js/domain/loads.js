// Starting loads, calibration and e1RM (engine phase 2, engine-design.md sections 2.8, 4.1, 6). Pure: no DOM, no state access.
import { LOAD_REF, IMPL_OVERRIDE } from '../data/exload.js';

// ---------- equipment config (2.8) ----------
// What the user edits (Settings → Обладнання й ваги). The rest of 2.8 (EZ 10, trap bar 25, Smith 20, landmine 20) is fixed.
//  bar: barbell kg; plate: smallest plate kg (the barbell step is 2 × plate); dbStep / dbMax: dumbbell rack; stackStep: pin step; bw: body weight or null.
export const EQUIP_DEFAULT = Object.freeze({ bar: 20, plate: 1.25, dbStep: 2.5, dbMax: 40, stackStep: 5, bw: null });
export const EQUIP_OPTIONS = {
  bar: [15, 20], plate: [1.25, 2.5, 5], dbStep: [1, 2, 2.5, 5], dbMax: [20, 30, 40, 50, 60], stackStep: [2.5, 5, 10],
};
const FIXED_BAR = { ez: 10, trap: 25, smith: 20, landmine: 20 };
const KB_LIST = [8, 12, 16, 20, 24, 28, 32, 40];
const num = (v, lo, hi, d) => { const n = typeof v === 'string' ? Number(v.replace(',', '.')) : v; return Number.isFinite(n) && n >= lo && n <= hi ? n : d; };
const r2 = n => Math.round(n * 100) / 100;
export function normEquip(raw) {
  const o = raw && typeof raw === 'object' ? raw : {};
  const dbStep = num(o.dbStep, 0.5, 10, EQUIP_DEFAULT.dbStep);
  return {
    bar: num(o.bar, 5, 30, EQUIP_DEFAULT.bar), plate: num(o.plate, 0.25, 5, EQUIP_DEFAULT.plate), dbStep,
    dbMax: Math.max(dbStep, num(o.dbMax, 4, 100, EQUIP_DEFAULT.dbMax)), stackStep: num(o.stackStep, 1, 20, EQUIP_DEFAULT.stackStep),
    bw: o.bw == null || o.bw === '' ? null : num(o.bw, 30, 250, null),
  };
}

// ---------- implements and loadables (4.1) ----------
// bar | ez | trap | smith | landmine (plates on a bar), db (per hand), kb (fixed bells), stack (pin = cable or machine). null = no load (bodyweight, assisted).
export function implOf(ex) {
  if (!ex || ex.bw || ex.timed) return null;
  if (ex.id in IMPL_OVERRIDE) return IMPL_OVERRIDE[ex.id];
  return ex.equip === 'barbell' ? 'bar' : ex.equip === 'dumbbell' ? 'db' : ex.equip === 'machine' || ex.equip === 'cable' ? 'stack' : null;
}
export const isBarImpl = impl => impl === 'bar' || impl in FIXED_BAR;
export const barOf = (impl, eq) => (impl === 'bar' ? eq.bar : FIXED_BAR[impl] ?? 0);
export const minLoad = (impl, eq) => (isBarImpl(impl) ? barOf(impl, eq) : impl === 'db' ? eq.dbStep : impl === 'kb' ? KB_LIST[0] : impl === 'stack' ? eq.stackStep : 0);
export const maxLoad = (impl, eq) => (isBarImpl(impl) ? 400 : impl === 'db' ? eq.dbMax : impl === 'kb' ? KB_LIST[KB_LIST.length - 1] : impl === 'stack' ? 400 : 400);
// One progression step. A barbell jumps by the smallest plate pair (never under 2,5 kg: 1,25 kg plates still make 2,5 kg steps).
export const incFor = (impl, eq) => (isBarImpl(impl) ? Math.max(2.5, 2 * eq.plate) : impl === 'db' ? eq.dbStep : impl === 'kb' ? 4 : impl === 'stack' ? eq.stackStep : 2.5);
// Nearest loadable (ties go down), or `dir` 'down' / 'up'. Never outside [minLoad, maxLoad].
export function snap(w, impl, eq, dir = 'near') {
  const lo = minLoad(impl, eq), hi = maxLoad(impl, eq);
  if (!Number.isFinite(w)) return lo;
  if (impl === 'kb') {
    const list = KB_LIST;
    if (dir === 'down') return [...list].reverse().find(x => x <= w + 1e-9) ?? lo;
    if (dir === 'up') return list.find(x => x >= w - 1e-9) ?? hi;
    return list.reduce((b, x) => (Math.abs(x - w) < Math.abs(b - w) - 1e-9 ? x : b), list[0]);
  }
  const base = isBarImpl(impl) ? barOf(impl, eq) : 0;
  const step = isBarImpl(impl) ? 2 * eq.plate : impl === 'db' ? eq.dbStep : impl === 'stack' ? eq.stackStep : 2.5;
  const q = (w - base) / step;
  const k = dir === 'down' ? Math.floor(q + 1e-9) : dir === 'up' ? Math.ceil(q - 1e-9) : Math.ceil(q - 0.5 - 1e-9);
  return r2(Math.min(hi, Math.max(lo, base + k * step)));
}
// Every loadable up to `upTo` (for tests and pickers).
export function loadables(impl, eq, upTo = 200) {
  const out = []; const lo = minLoad(impl, eq); let w = lo;
  for (let i = 0; i < 2000 && w <= Math.min(upTo, maxLoad(impl, eq)); i++) { out.push(w); const n = snap(w + 1e-6, impl, eq, 'up'); if (n <= w) break; w = n === w ? w + 0.01 : n; }
  return out;
}

// ---------- cold-start prior (6.1) ----------
export const BASE_RATIO = { squat: 0.75, hinge: 0.9, bench: 0.6, row: 0.55, ohp: 0.4, pulldown: 0.55 };   // [H] e1RM / body weight, untrained male
export const LEVEL_MULT = { beginner: 1, returning: 1.2, intermediate: 1.5, advanced: 1.9 };               // [H]
const LOWER = new Set(['squat', 'hinge', 'isoL']);
// Female multipliers (lower x0.8, upper x0.7). Engine phase 4b (F10): an unknown sex is cautious like the female column, never in between: for a typical woman
// with a year in the gym the old 0.88 start was ~6RM, so the first set failed. The Легко tap still adds up to +20 % a set, so a man is not stuck at the bar.
export const SEX = { male: [1, 1], female: [0.8, 0.7], unknown: [0.8, 0.7] };
// Body weight assumed when it is not given (the cold start is then an even more careful guess).
export const ASSUMED_BW = { male: 78, female: 62, unknown: 70 };
export const sexOf = g => (g === 'male' || g === 'female' ? g : 'unknown');
const isIso = lift => lift === 'iso' || lift === 'isoL';

export function refOf(exId) { return LOAD_REF[exId] || null; }
// Epley: the e1RM of `reps` at `w`, and the load that gives `reps` at `rir` in reserve.
export const epley = (w, reps) => w * (1 + reps / 30);
export const loadAt = (e1rm, reps, rir) => e1rm / (1 + (reps + rir) / 30);

// → { e1rm, assumedBw } | null (no reference for the exercise).
export function e1rmGuess(exId, { bw = null, gender = null, level = null } = {}) {
  const ref = LOAD_REF[exId];
  if (!ref) return null;
  const sex = sexOf(gender);
  const body = Number.isFinite(bw) && bw > 0 ? bw : ASSUMED_BW[sex];
  const lm = LEVEL_MULT[level] ?? 1;
  const mult = isIso(ref.lift) ? 1 + (lm - 1) * 0.4 : lm;                       // isolation strength grows slower than the big lifts
  const base = isIso(ref.lift) ? 1 : BASE_RATIO[ref.lift];
  const sx = SEX[sex][LOWER.has(ref.lift) ? 0 : 1];
  return { e1rm: body * base * sx * mult * ref.rel, assumedBw: !(Number.isFinite(bw) && bw > 0) };
}

// Start load from an e1RM: 10 reps at 3 in reserve (about 70%). factor: pain reduction. → { kg, clipped }
// clipped: the prior fell under the lightest loadable (the empty bar, the first pin) and was lifted to it.
export function startFromE1rm(e1rm, { top = 10, rir = 3, factor = 1, impl, eq }) {
  const raw = loadAt(e1rm, top, rir) * factor;
  const lo = minLoad(impl, eq);
  return { kg: raw < lo ? lo : snap(raw, impl, eq), clipped: raw < lo - 1e-9, raw };
}

// ---------- calibration ramp (6.2) ----------
export const TAP_RIR = { easy: 3, ok: 2, hard: 0 };   // «Легко / Якраз / Важко» → reps in reserve
// New weight for the remaining sets after set 1. The move is limited to 20% on the first exposure (10% later) and always goes
// the way of the tap: Легко = at least one step up, Важко = at least one step down (never below the lightest load).
export function calibrate({ w, reps, tap, top = 10, rirTarget = 2, first = true, impl, eq }) {
  const lo = minLoad(impl, eq);
  if (!(w > 0) || !TAP_RIR.hasOwnProperty(tap)) return w;
  const inc = incFor(impl, eq);
  const rir = TAP_RIR[tap], r = Number.isFinite(reps) && reps > 0 ? reps : top;
  const c = first ? 0.2 : 0.1;
  const reff = r + rir;
  let next = loadAt(epley(w, reff), top, Math.max(2, rirTarget));   // beginners never aim below 2 in reserve in session 1
  if (reff > 10) next = w + (next - w) * 0.5;                        // Epley is weaker above 10: half the move
  if (r > top + 2) next = Math.max(next, w * (1 + c));               // far above the target: step up by the clamp
  next = Math.min(w * (1 + c), Math.max(w * (1 - c), next));
  let out = snap(next, impl, eq);
  if (out > w * (1 + c) + 1e-9) out = snap(w * (1 + c), impl, eq, 'down');   // snapping never pushes the move past the clamp
  if (out < w * (1 - c) - 1e-9) out = snap(w * (1 - c), impl, eq, 'up');
  if (tap === 'ok') return Math.abs(out - w) / w >= 0.05 ? out : w;
  if (tap === 'easy') out = Math.max(out, snap(w + inc, impl, eq));   // the tap decides the direction, even when a step is more than the clamp
  if (tap === 'hard') out = Math.min(out, Math.max(lo, snap(w - inc, impl, eq)));
  return Math.max(lo, out);
}

// ---------- e1RM estimator (6.3) ----------
const WEEK = 7 * 864e5;
// set: { w, r, rir?, t (ms) }. A missing rir counts as 2 with doubled noise. Returns the new estimate (est = null starts one).
export function observe(est, set) {
  const w = Number(set.w), r = Number(set.r);
  if (!(w > 0) || !(r > 0)) return est;
  const known = Number.isFinite(set.rir);
  const reff = r + (known ? set.rir : 2);
  if (reff > 12) return est;
  const obs = w * (1 + reff / 30);
  const wt = reff <= 10 ? 1 : 0.5;
  const sd = (0.04 + 0.01 * Math.max(0, reff - 6)) * obs * (known ? 1 : 2);
  const t = Number.isFinite(set.t) ? set.t : (est?.t ?? 0);
  if (!est) return { mu: obs, s2: (0.12 * obs) ** 2, n: 1, t };
  let s2 = est.s2;
  const dt = Math.max(0, t - est.t);
  s2 += (dt / WEEK) * (0.015 * est.mu) ** 2;
  if (dt > 28 * 864e5) s2 += (0.05 * est.mu) ** 2;
  const v = sd * sd / wt;
  const K = s2 / (s2 + v);
  return { mu: est.mu + K * (obs - est.mu), s2: (1 - K) * s2, n: est.n + 1, t };
}
export const sdOf = est => (est ? Math.sqrt(est.s2) : null);
// Estimate from a list of sets in time order.
export const estimateSets = (sets, est = null) => sets.reduce(observe, est);
// Estimate for one exercise from state.history (any order). Skips skipped / pain-flagged exercises; uses the last 20 sessions.
export function estimateFromHistory(history, exId, seed = null) {
  const recs = [...(history || [])].filter(r => (r.exercises || []).some(x => x.id === exId)).sort((a, b) => new Date(a.date) - new Date(b.date)).slice(-20);
  let est = seed && seed.w > 0 && seed.r > 0 ? { mu: epley(seed.w, seed.r), s2: (0.12 * epley(seed.w, seed.r)) ** 2, n: 0, t: Date.parse(seed.t) || 0 } : null;
  for (const rec of recs) {
    const t = Date.parse(rec.date);
    for (const x of rec.exercises) if (x.id === exId && !x.skipped && !x.pain) for (const s of x.sets || []) est = observe(est, { w: s.w, r: s.r, rir: s.rir, t });
  }
  return est;
}

// ---------- safety rails (6.5) ----------
// kg may not exceed 1,10 x the last working weight + one step, nor the 1-in-reserve load at the bottom of the range (that rail never blocks a single step up).
// → { kg, clipped, pct } (pct: the step actually allowed above `last`).
export function applyRails({ kg, last = null, e1rm = null, rangeBottom = 8, impl, eq }) {
  const lo = minLoad(impl, eq), inc = incFor(impl, eq);
  let cap = Infinity;
  if (last > 0) cap = 1.1 * last + inc;
  if (e1rm > 0) { let c3 = loadAt(e1rm, rangeBottom, 1); if (last > 0) c3 = Math.max(c3, last + inc); cap = Math.min(cap, c3); }
  let out = Math.max(lo, kg), clipped = false;
  if (out > cap + 1e-9) { out = Math.max(lo, snap(cap, impl, eq, 'down')); clipped = true; }
  return { kg: out, clipped, pct: last > 0 ? Math.max(0, Math.round((out / last - 1) * 100)) : null };
}

// ---------- pain adjustment ----------
const TAG_REGION = { sh: 'shoulder', lb: 'lower_back', kn: 'knee', el: 'elbow', wr: 'wrist', hp: 'hip', nk: 'neck' };
export const PAIN_FACTOR = { caution: 0.85, amber: 0.75, red: 0.6 };
// zones: { region: zone }. Only provoking tags of a flagged region count (stress level 1+).
export function painFactor(stress, zones) {
  let f = 1;
  for (const [tag, lvl] of Object.entries(stress || {})) {
    const z = zones?.[TAG_REGION[tag.split('_')[0]]];
    if (lvl >= 1 && z && PAIN_FACTOR[z]) f = Math.min(f, PAIN_FACTOR[z]);
  }
  return f;
}

// ---------- why-lines (10.4) ----------
export const LOAD_WHY = {
  'load.cold': 'Стартова вага {w} кг: обережна оцінка. Після першого підходу підкажи, чи важко, і ми підберемо точніше.',
  'load.bar': 'Починаємо з порожнього грифа ({bar} кг). Якщо легко, додамо після першого підходу.',
  'load.stale': 'Перерва {days} днів, тому почнемо з {w} кг і швидко повернемось.',
  'load.stale.long': 'Була довга перерва, тому почнемо з {w} кг і швидко повернемось.',
  'load.down.energy': 'Енергії мало, тому вага на {p}% нижча. Можеш змінити її.',
  'load.rail': 'Обережний крок: не більше ніж +{p}% за раз.',
};
export const whyText = why => (why && LOAD_WHY[why.key] ? LOAD_WHY[why.key].replace(/\{(\w+)\}/g, (_, k) => String(why.vars?.[k] ?? '').replace('.', ',')) : '');
