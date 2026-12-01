// Barbell helpers (critique F12/F13). Pure: plate maths and warm-up ramp, no DOM, no state access.

import { EXERCISES } from '../data/exercises.js';
import { implOf, barOf, isBarImpl, normEquip } from './loads.js';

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
export const WARMUP_LIFTS = new Set(['squat', 'bench_press', 'overhead_press', 'barbell_row', 'romanian_deadlift', 'hip_thrust']);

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

// Thin wrappers kept for the old call sites and tests.
export const warmupRamp = kg => warmup('bar', kg);
export const firstCompoundIndex = exercises => exercises.findIndex(x => !x.skipped && WARMUP_LIFTS.has(x.id));

// Light single-set warm-up (opener of a non-compound muscle group). `min` >= the bar means a barbell.
export const lightWarmup = (kg, min = 2.5) => warmup(min >= BAR_KG ? 'bar' : 'db', kg, { compound: false });
export const warmupFor = (id, kg, equip, eq = null) => {
  const ex = EXBY.get(id), impl = ex ? implOf(ex) : null;
  return warmup(implKind(equip) || 'db', kg, { compound: WARMUP_LIFTS.has(id), eq, bar: eq && impl && isBarImpl(impl) ? barOf(impl, normEquip(eq)) : null });
};   // unknown / bodyweight (weighted): the light dumbbell rule

// Indexes that carry warm-ups: the first (non-skipped) exercise of every muscle group in the session, plus the
// first barbell compound (it keeps its ramp even when a lighter exercise opened its muscle).
export function warmupIndexes(exercises) {
  const seen = new Set(), out = new Set();
  exercises.forEach((x, i) => { if (!x.skipped && x.muscle && !seen.has(x.muscle)) { seen.add(x.muscle); out.add(i); } });
  const k = firstCompoundIndex(exercises);
  if (k >= 0) out.add(k);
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
    const ramp = warmupFor(x.id, ref, EQUIP.get(x.id), eq);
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
