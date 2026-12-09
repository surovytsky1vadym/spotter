// Barbell helpers (critique F12/F13). Pure: plate maths and warm-up ramp, no DOM, no state access.

import { EXERCISES } from '../data/exercises.js';
import { implOf, barOf, isBarImpl, normEquip } from './loads.js';
import { patternOfId } from '../data/exmeta.js';

export const BAR_KG = 20;
const EQUIP = new Map(EXERCISES.map(e => [e.id, e.equip]));
const EXBY = new Map(EXERCISES.map(e => [e.id, e]));
export const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25];

// Barbell exercises where the plate calculator makes sense (T-bar row uses a landmine, not a loaded bar).
export const usesPlates = ex => !!ex && ex.equip === 'barbell' && ex.id !== 't_bar_row';

const UNIT = 1.25; // every default plate is a multiple of it (with a bigger smallest plate, the smallest plate is the unit)

// Plates per side for a total weight on a 20 kg bar, with the fewest plates (exact DP, not greedy).
// → { ok, perSide: [{ kg, count }], sideKg, remainder }
//   ok: total >= bar; remainder: kg that no plate combination can make (total not a multiple of 2.5).
export function platesPerSide(total, { bar = BAR_KG, plates = PLATES } = {}) {
  plates = plates.filter(p => p > 0 && Math.abs(p / Math.min(...plates) - Math.round(p / Math.min(...plates))) < 1e-9);   // every plate a whole multiple of the smallest
  const t = Number(total);
  if (!Number.isFinite(t) || t < bar || t > 500) return { ok: false, perSide: [], sideKg: 0, remainder: 0 };
  const UNIT = plates.length ? Math.min(...plates) : 1.25;
  const side = Math.floor(((t - bar) / 2) / UNIT + 1e-9);       // whole units (smallest plate) per side
  const remainder = Math.round((t - bar - side * UNIT * 2) * 100) / 100;
  const cost = new Array(side + 1).fill(Infinity), via = new Array(side + 1).fill(0);
  cost[0] = 0;
  for (let u = 1; u <= side; u++) {
    for (const p of plates) {
      const pu = Math.round(p / UNIT);
      if (pu <= u && cost[u - pu] + 1 < cost[u]) { cost[u] = cost[u - pu] + 1; via[u] = p; }
    }
  }
  const counts = new Map();
  for (let u = side; u > 0; u -= Math.round(via[u] / UNIT)) counts.set(via[u], (counts.get(via[u]) || 0) + 1);
  const perSide = [...counts].map(([kg, count]) => ({ kg, count })).sort((a, b) => b.kg - a.kg);
  return { ok: true, perSide, sideKg: side * UNIT, remainder };
}

// ---------- warm-up ramp ----------
// Barbell compounds that earn a ramp; isolation lifts (curls, skull crushers) get one light set.
export const WARMUP_LIFTS = new Set(['squat', 'deadlift', 'bench_press', 'overhead_press', 'barbell_row', 'romanian_deadlift', 'hip_thrust']);

// Lightest loadable weight per implement kind: the empty bar, the smallest dumbbell, the first stack pin.
export const MIN_LOAD = { bar: BAR_KG, db: 2.5, stack: 5 };
const STEP = { bar: 2.5, db: 2.5, stack: 5 };
export const implKind = equip => (equip === 'barbell' ? 'bar' : equip === 'dumbbell' ? 'db' : equip === 'machine' || equip === 'cable' ? 'stack' : null);
const REPS = { 0.5: 8, 0.7: 5 };

// One warm-up generator (engine-design.md section 7). kind: 'bar' | 'db' | 'stack' (or an equip name); W: working weight.
// opts.eq (equipment config, loads.js) makes the lightest load and the step the user's own: their bar (15 / 20 kg, or the EZ / trap bar of the exercise
// via opts.bar), the smallest dumbbell, the first pin. Without it the defaults (20 kg bar, 2,5 kg dumbbell, 5 kg pin) apply.
// Returns [{ w, r }]: every weight >= the implement's lightest load and < W, strictly increasing, at most 4 sets.
// Nothing when the work is the bar itself (or lighter), or when W is missing. opts.compound = barbell lift that earns a full ramp.
export function warmup(kind, W, { compound = true, eq = null, bar = null } = {}) {
  const k = MIN_LOAD[kind] != null ? kind : implKind(kind);
  const w = Number(W);
  if (!k || !Number.isFinite(w) || w <= 0) return [];
  const e = eq ? normEquip(eq) : null;
  const barKg = Number.isFinite(bar) && bar > 0 ? bar : e ? e.bar : BAR_KG;
  const min = k === 'bar' ? barKg : e ? (k === 'db' ? e.dbStep : e.stackStep) : MIN_LOAD[k];
  const inc = k === 'bar' ? (e ? Math.max(2.5, 2 * e.plate) : STEP.bar) : e ? (k === 'db' ? e.dbStep : e.stackStep) : STEP[k];
  const snap = x => Math.max(min, k === 'bar' ? min + Math.round((x - min) / inc) * inc : Math.round(x / inc) * inc);
  let plan = [];                                              // [{ w, r }]
  if (k === 'bar') {
    if (w <= min) return [];                                  // the empty bar is the first working set: nothing below it, ever
    if (w <= min + 10) return [{ w: min, r: 10 }];
    if (!compound) plan = [{ w: snap(w * 0.5), r: 10 }];
    else {
      const ratio = w / min;
      // Two steps at most (50% x 8, 70% x 5); the spec's 85% x 2 step and the bar prefix for very heavy lifts are not shipped yet.
      const steps = ratio < 1.75 ? [0.5] : [0.5, 0.7];
      plan.push(...steps.map(p => ({ w: snap(w * p), r: REPS[p] })));
    }
  } else {
    if (w < 10) return [];                                    // already light: nothing to ramp
    plan = [{ w: snap(w * 0.5), r: 10 }];                      // one light set, ~50% x 10, never under the lightest dumbbell / first pin
  }
  const out = [];
  for (const s of plan) if (s.w >= min && s.w < w && (!out.length || s.w > out[out.length - 1].w)) out.push(s);
  // drop a set that sits within one increment of the next set (or of the working weight)
  const keep = out.filter((s, i) => (out[i + 1] ? out[i + 1].w : w) - s.w >= inc);
  return keep.slice(0, 4);
}

// ---------- heavy-set ramp (coach audit C.3, engine phase 4b F12) ----------
// A ramp to the first heavy set: the empty bar x 10, then steps of at most 20 % of the work load (the bar to the first step: at most 35 %) up to
// 80 % of the work load (85 % when the work reps are 5 or fewer), reps falling as the weight rises (5, 5, 3, 2 / 1). Every weight loadable
// (bar + k x step), strictly increasing, at least one step under the work load, 2 to 5 sets. opts: { bar, inc, reps }.
export const RAMP_MAX = 5;
export const RAMP_STEP = 0.2, RAMP_FROM_BAR = 0.35;
export function heavyRamp(W, { bar = BAR_KG, inc = STEP.bar, reps = 8 } = {}) {
  const w = Number(W);
  if (!Number.isFinite(w) || !(w > bar + 10)) return null;           // too light for a ramp of its own: the caller uses the light rule
  const heavy = Math.max(1, reps) <= 5;
  const snapW = x => bar + Math.round((x - bar) / inc) * inc;
  const top = Math.min(snapW((heavy ? 0.85 : 0.8) * w), w - inc);
  if (!(top > bar)) return null;
  const ws = [top];
  while (ws[0] - bar > RAMP_FROM_BAR * w + 1e-9 && ws.length < RAMP_MAX - 1) {
    const x = snapW(ws[0] - RAMP_STEP * w);
    if (!(x - bar >= Math.max(2 * inc, 0.15 * w)) || x >= ws[0]) break;   // no step that is hardly above the empty bar
    ws.unshift(x);
  }
  const repsAt = (i, n) => (i === n - 1 ? (heavy ? 1 : 2) : i === n - 2 ? 3 : 5);
  const out = [{ w: bar, r: w >= 60 ? 10 : 5 }, ...ws.map((x, i) => ({ w: Math.round(x * 100) / 100, r: repsAt(i, ws.length) }))];
  return out.slice(-RAMP_MAX);
}
// Two steps for a machine or a dumbbell lift that is heavy enough to deserve more than one feeler set.
export function stackRamp(W, { min = 5, inc = 5 } = {}) {
  const w = Number(W);
  if (!(w >= 40)) return null;
  const snapW = x => Math.max(min, Math.round(x / inc) * inc);
  const out = [];
  for (const [p, r] of [[0.45, 5], [0.65, 3]]) { const x = snapW(p * w); if (x <= w - inc + 1e-9 && (!out.length || x - out[out.length - 1].w >= inc - 1e-9)) out.push({ w: x, r }); }
  return out.length ? out : null;
}

// Thin wrappers kept for the old call sites and tests.
export const warmupRamp = kg => warmup('bar', kg);
export const firstCompoundIndex = exercises => exercises.findIndex(x => !x.skipped && WARMUP_LIFTS.has(x.id));

// Light single-set warm-up (opener of a non-compound muscle group). `min` >= the bar means a barbell.
export const lightWarmup = (kg, min = 2.5) => warmup(min >= BAR_KG ? 'bar' : 'db', kg, { compound: false });
// Batch 13: a ramp is short. Normally 1-2 sets; 3 only for a very heavy strength lift (singles to fives, well above the bar).
// The kept sets are the ones nearest 55 / 80 % (or 40 / 60 / 80 %) of the work load, never below the first (bar-or-lighter) loadable.
export function capRamp(ramp, W, { max = 2 } = {}) {
  if (!ramp || ramp.length <= max) return ramp || [];
  const w = Number(W), targets = max >= 3 ? [0.4, 0.6, 0.8] : max === 1 ? [0.65] : [0.55, 0.8], used = new Set();
  for (const t of targets) {
    let best = -1;
    ramp.forEach((s, i) => { if (!used.has(i) && (best < 0 || Math.abs(s.w / w - t) < Math.abs(ramp[best].w / w - t))) best = i; });
    if (best >= 0) used.add(best);
  }
  return ramp.filter((_, i) => used.has(i));
}
export const warmupFor = (id, kg, equip, eq = null, rx = null) => {
  const ramp = warmupForRaw(id, kg, equip, eq, rx);
  if (rx?.short && !rx.legacy) return capRamp(ramp, kg, { max: rx.anchor ? 2 : 1 });   // a short day (F7): the anchor ramps in 2 sets, the next lift of a family in 1
  if (ramp.heavy) return [...ramp];   // F12: the ramp of a heavy barbell lift is whole (up to 80-85 %, steps of 20 %), never trimmed to two sets
  const e = eq ? normEquip(eq) : normEquip(null), repsLo = rx && !rx.legacy ? Number(rx.range?.[0] ?? rx.reps) : NaN;
  const veryHeavy = Number.isFinite(repsLo) && repsLo <= 5 && Number(kg) >= 3 * e.bar;
  return capRamp(ramp, kg, { max: veryHeavy ? 3 : 2 });
};
const warmupForRaw = (id, kg, equip, eq = null, rx = null) => {
  const ex = EXBY.get(id), impl = ex ? implOf(ex) : null;
  // Prescribed lifts (not the frozen A4 plan) get the intensity-keyed ramp: main barbell lifts reach 85–90% for heavy sets, heavy machine / dumbbell lifts get two steps.
  if (rx && !rx.legacy && ex && (rx.row === 'main' || rx.role === 'main' || rx.row === 'compound')) {
    const e = eq ? normEquip(eq) : normEquip(null);
    if (impl && isBarImpl(impl) && implKind(equip) === 'bar' && (rx.row === 'main' || (rx.role === 'main' && rx.scheme))) {
      const bar = barOf(impl, e), inc = Math.max(2.5, 2 * e.plate);
      const r = heavyRamp(kg, { bar, inc, reps: rx.scheme ? rx.range?.[0] ?? rx.reps : rx.reps });
      if (r) return Object.assign(r, { heavy: true });
    } else if (impl === 'stack' || impl === 'db') {
      const r = stackRamp(kg, impl === 'db' ? { min: e.dbStep, inc: e.dbStep } : { min: e.stackStep, inc: e.stackStep });
      if (r && rx.row !== 'iso') return r;
    }
  }
  return warmup(implKind(equip) || 'db', kg, { compound: WARMUP_LIFTS.has(id), eq, bar: eq && impl && isBarImpl(impl) ? barOf(impl, normEquip(eq)) : null });
};   // unknown / bodyweight (weighted): the light dumbbell rule

// Movement families: only the first compound of each one carries a ramp (a second press or row after the first needs none).
const FAMILY = { squat: 'legs', hinge: 'legs', lunge: 'legs', hpush: 'push', vpush: 'push', hpull: 'pull', vpull: 'pull' };
const familyOf = id => FAMILY[patternOfId(id)] || null;

// Indexes that carry warm-ups: the first (non-skipped) compound of each movement family (legs / push / pull) in the session.
// A session with no compound at all (arms, isolation days) gets one light opener on its first exercise.
export function warmupIndexes(exercises) {
  const seen = new Set(), out = new Set();
  exercises.forEach((x, i) => { if (x.skipped) return; const f = familyOf(x.id); if (f && !seen.has(f)) { seen.add(f); out.add(i); } });
  if (!out.size) { const k = exercises.findIndex(x => !x.skipped); if (k >= 0) out.add(k); }
  return out;
}

const num = v => { const n = Number(String(v ?? '').trim().replace(',', '.')); return String(v ?? '').trim() === '' || !Number.isFinite(n) ? null : n; };

// Keeps `x.warm` in step with the workout: warm-up rows go on the opener of each new muscle group (a swap or skip moves them).
// Auto rows follow the first working set's weight (or `fallback(x)`) until the user edits them or ticks them off.
// Warm-up sets live apart from `x.log`, so volume, PRs, set counts and suggestions never see them.
export function syncWarmups(exercises, fallback = () => null, eq = null) {
  const idx = warmupIndexes(exercises);
  exercises.forEach((x, i) => {
    if (!idx.has(i) || x.skipped) { if (x.warm && !x.warm.some(r => r.done)) delete x.warm; return; }
    const ref = num(x.log[0]?.w) ?? num(x.prefill) ?? fallback(x);
    const ramp = warmupFor(x.id, ref, EQUIP.get(x.id), eq, x.rx || null);
    if (!x.warm) x.warm = ramp.map(r => ({ w: String(r.w), r: String(r.r), done: false, auto: true }));
    else {
      ramp.forEach((r, m) => { const row = x.warm[m]; if (row && row.auto && !row.done) row.w = String(r.w); });
      // The ramp shrank (lighter working weight): drop leftover auto rows past it; manual and ticked rows stay.
      x.warm = x.warm.filter((row, m) => m < ramp.length || !row.auto || row.done);
    }
    if (!x.warm.length) delete x.warm;
  });
  return firstCompoundIndex(exercises);
}
