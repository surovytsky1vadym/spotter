// Barbell helpers (critique F12/F13). Pure: plate maths and warm-up ramp, no DOM, no state access.

import { EXERCISES } from '../data/exercises.js';

export const BAR_KG = 20;
const EQUIP = new Map(EXERCISES.map(e => [e.id, e.equip]));
export const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25];

// Barbell exercises where the plate calculator makes sense (T-bar row uses a landmine, not a loaded bar).
export const usesPlates = ex => !!ex && ex.equip === 'barbell' && ex.id !== 't_bar_row';

const UNIT = 1.25; // every plate is a multiple of it

// Plates per side for a total weight on a 20 kg bar, with the fewest plates (exact DP, not greedy).
// → { ok, perSide: [{ kg, count }], sideKg, remainder }
//   ok: total >= bar; remainder: kg that no plate combination can make (total not a multiple of 2.5).
export function platesPerSide(total, { bar = BAR_KG, plates = PLATES } = {}) {
  const t = Number(total);
  if (!Number.isFinite(t) || t < bar || t > 500) return { ok: false, perSide: [], sideKg: 0, remainder: 0 };
  const side = Math.floor(((t - bar) / 2) / UNIT + 1e-9);       // whole 1,25 kg units per side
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
// Barbell compounds that earn a ramp; isolation lifts (curls, skull crushers) do not.
export const WARMUP_LIFTS = new Set(['squat', 'bench_press', 'overhead_press', 'barbell_row', 'romanian_deadlift', 'hip_thrust']);
export const WARM_STEPS = [{ pct: 0.5, r: 8 }, { pct: 0.7, r: 5 }];
const round25 = n => Math.round(n / 2.5) * 2.5;

// Ramp for a working weight: ~50% x 8, ~70% x 5, rounded to 2,5 kg, never below the empty bar,
// and only sets that are lighter than the working weight and strictly increasing. [] when the work is already light.
export function warmupRamp(kg) {
  const w = Number(kg);
  if (!Number.isFinite(w) || w <= BAR_KG + 10) return [];
  const out = [];
  for (const s of WARM_STEPS) {
    const v = Math.max(BAR_KG, round25(w * s.pct));
    if (v < w && (!out.length || v > out[out.length - 1].w)) out.push({ w: v, r: s.r });
  }
  return out;
}

export const firstCompoundIndex = exercises => exercises.findIndex(x => !x.skipped && WARMUP_LIFTS.has(x.id));

// Light warm-up for the opener of a muscle group that is not a heavy barbell compound: one set, ~50% x 10 (2,5 kg steps).
// [] when the work is already light (under 10 kg) or there is no weight (bodyweight). `min` is the lightest set that makes
// sense for the implement: a barbell warm-up is never lighter than the empty bar (20 kg), and no ramp at all when the work is the bar.
export function lightWarmup(kg, min = 2.5) {
  const w = Number(kg);
  if (!Number.isFinite(w) || w < 10) return [];
  const v = Math.max(min, round25(w * 0.5));
  return v < w ? [{ w: v, r: 10 }] : [];
}
export const warmupFor = (id, kg, equip) => (WARMUP_LIFTS.has(id) ? warmupRamp(kg) : lightWarmup(kg, equip === 'barbell' ? BAR_KG : 2.5));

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
export function syncWarmups(exercises, fallback = () => null) {
  const idx = warmupIndexes(exercises);
  exercises.forEach((x, i) => {
    if (!idx.has(i) || x.skipped) { if (x.warm && !x.warm.some(r => r.done)) delete x.warm; return; }
    const ref = num(x.log[0]?.w) ?? num(x.prefill) ?? fallback(x);
    const ramp = warmupFor(x.id, ref, EQUIP.get(x.id));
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
