// Weight suggestions (critique F1/F2; engine phase 2 adds the cold-start prior, e1RM, rails: loads.js). Pure functions: no DOM, no state access.
// F1 progressive overload from history, F2 conservative first-session start + «Легко / Якраз / Важко».

import { LOAD_REF } from '../data/exload.js';
import { EXMETA } from '../data/exmeta.js';
import { zonesOf } from './pain.js';
import { implOf, isBarImpl, normEquip, minLoad, incFor, snap, epley, loadAt, e1rmGuess, startFromE1rm, estimateFromHistory, applyRails, painFactor } from './loads.js';

export const STEP = 2.5;
// Floor for any suggested weight of loaded equipment: barbell = the empty bar, everything else 2,5 kg.
export const minWeight = ex => (ex?.equip === 'barbell' ? 20 : STEP);
const roundTo = (n, step) => Math.round(n / step) * step;
const round1 = n => Math.round(n * 10) / 10;

// Compound = barbell lift or one that also trains 2+ secondary muscles; the rest is isolation.
export const isCompound = e => !!e && (e.equip === 'barbell' || (e.secondary || []).length >= 2);
export const stepFor = e => (isCompound(e) ? 2.5 : 1);

// Target reps from a plan value: 10, "10", "8-10", "8–10" → upper bound (what counts as "hit").
export function targetReps(reps) {
  const nums = String(reps ?? '').match(/\d+/g);
  return nums ? Math.max(...nums.map(Number)) : 0;
}

// Latest finished, non-skipped session of an exercise from state.history → { w, sets } | null (w = top weight).
export function lastSession(history, exId) {
  const recs = [...(history || [])].sort((a, b) => new Date(b.date) - new Date(a.date));
  for (const r of recs) {
    const x = (r.exercises || []).find(y => y.id === exId && !y.skipped && (y.sets || []).length);
    if (x) {
      const ws = x.sets.map(s => Number(s.w)).filter(Number.isFinite);
      return { w: ws.length ? Math.max(...ws) : 0, sets: x.sets, date: r.date };
    }
  }
  return null;
}

// `eq` (a normalised equipment config, see loads.js) switches the steps to the implement: barbell 2,5, dumbbell = the rack step, stack = the pin step.
export function suggestWeight({ ex, last, plannedReps, energy, eq = null }) {   // eslint-disable-line prefer-const
  if (!ex || ex.bw || !last || !last.sets?.length || !(last.w > 0)) return null;
  const goal = targetReps(plannedReps);
  const hit = last.sets.every(s => Number(s.r) >= goal);
  // Every suggestion is a weight that exists on the implement (coach audit C.4 #4): without a saved equipment config the defaults apply (20 kg bar, 2,5 kg dumbbell steps, 5 kg pin).
  const impl = implOf(ex);
  if (impl) {
    eq = eq || normEquip(null);
    if (energy != null && energy <= 2) return { kg: Math.max(minLoad(impl, eq), snap(last.w * 0.9, impl, eq)), kind: 'down', from: last.w };
    if (hit) {
      let kg = snap(last.w + incFor(impl, eq), impl, eq);
      if (kg <= last.w + 1e-9) kg = snap(last.w + 1e-6, impl, eq, 'up');   // a fixed-bell list or a step that rounds back: take the next loadable instead
      if (kg > last.w + 1e-9) return { kg, kind: 'up', from: last.w };      // nothing heavier exists (top of the rack): hold
    }
    return { kg: last.w, kind: 'hold', from: last.w };
  }
  if (energy != null && energy <= 2) return { kg: Math.max(minWeight(ex), roundTo(last.w * 0.9, STEP)), kind: 'down', from: last.w };
  if (hit) return { kg: round1(last.w + (isCompound(ex) ? 2.5 : 1)), kind: 'up', from: last.w };
  return { kg: last.w, kind: 'hold', from: last.w };
}

// ---------- engine phase 2: the load to suggest today ----------
export const STALE_DAYS = 56;      // a break this long = re-entry load (P2)
const STALE_FACTOR = 0.95;         // [H] caution on top of the e1RM-based start after a long break
const lowest = reps => { const n = String(reps ?? '').match(/\d+/g); return n ? Math.min(...n.map(Number)) : 8; };
const daysSince = (iso, now) => Math.max(0, Math.round((now - Date.parse(iso)) / 864e5));

// Where an exercise without its own data can borrow strength from: the same reference lift in history or in the remembered weights.
function liftE1rm(lift, { history, seeds, now }) {
  if (!lift || lift === 'iso' || lift === 'isoL') return null;
  const ids = Object.keys(LOAD_REF).filter(id => LOAD_REF[id].lift === lift);
  let best = null;
  for (const id of ids) {
    const est = estimateFromHistory(history, id);
    if (est && est.n >= 2 && (!best || est.t > best.t)) best = { e1rm: est.mu / LOAD_REF[id].rel, t: est.t, stale: now - est.t > STALE_DAYS * 864e5 };
  }
  if (best) return best;
  for (const id of ids) {
    const sd = seeds?.[id];
    if (sd && sd.w > 0 && sd.r > 0) { const e = epley(sd.w, sd.r) / LOAD_REF[id].rel; if (!best || e > best.e1rm) best = { e1rm: e, t: null, stale: !!sd.stale }; }
  }
  return best;
}

// → { kg, kind: 'up'|'down'|'cold'|'bar'|'stale', why: { key, vars }|null, low?: true } | null (nothing to suggest: hold, bodyweight, unknown implement).
// ctx: { ex, history, plannedReps, energy, equip (raw model.equip), gender, level, seeds (model.seed), zones, now }
export function adviseLoad(ctx) {
  const { ex, history = [], plannedReps, energy = null, gender = null, level = null, seeds = null, zones = null, now = Date.now() } = ctx;
  const impl = implOf(ex);
  if (!ex || !impl) return null;
  const eq = normEquip(ctx.equip);
  const top = targetReps(plannedReps) || 10, bottom = lowest(plannedReps);
  const factor = painFactor(EXMETA[ex.id]?.stress, zones);
  const last = lastSession(history, ex.id);
  const fmt = kg => kg;

  if (last && last.w > 0) {
    const age = daysSince(last.date, now);
    const est = estimateFromHistory(history, ex.id);
    if (age > STALE_DAYS) {
      const mu = est?.mu ?? epley(last.w, top);
      let kg = Math.min(snap(loadAt(mu, top, 3) * STALE_FACTOR, impl, eq), last.w);
      kg = Math.max(minLoad(impl, eq), Math.min(kg, snap(last.w, impl, eq, 'down')));
      return { kg, kind: 'stale', why: { key: 'load.stale', vars: { days: age, w: fmt(kg) } }, low: true };
    }
    const r = suggestWeight({ ex, last, plannedReps, energy, eq });
    if (!r || r.kind === 'hold') return null;
    if (r.kind === 'down') return { ...r, why: { key: 'load.down.energy', vars: { p: Math.round((1 - r.kg / last.w) * 100) } } };
    const rail = applyRails({ kg: r.kg, last: last.w, e1rm: est?.mu ?? null, rangeBottom: bottom, impl, eq });
    return { ...r, kg: rail.kg, why: rail.clipped ? { key: 'load.rail', vars: { p: rail.pct } } : null };
  }

  // No history of this exercise: remembered weight, a related lift, else the body-weight prior.
  const ref = LOAD_REF[ex.id];
  let e1rm = null, stale = false, low = true;
  const sd = seeds?.[ex.id];
  if (sd && sd.w > 0 && sd.r > 0) { e1rm = epley(sd.w, sd.r); stale = !!sd.stale; }
  else if (ref) {
    const lift = liftE1rm(ref.lift, { history, seeds, now });
    if (lift) { e1rm = lift.e1rm * ref.rel; stale = lift.stale; }
  }
  if (e1rm == null) { const g = e1rmGuess(ex.id, { bw: eq.bw, gender, level }); if (g) e1rm = g.e1rm; }
  if (e1rm == null) return minLoadAdvice(impl, eq);
  const start = startFromE1rm(e1rm, { top, factor: factor * (stale ? STALE_FACTOR : 1), impl, eq });
  const kg = start.kg;
  const why = stale ? { key: 'load.stale.long', vars: { w: kg } }
    : start.clipped && isBarImpl(impl) ? { key: 'load.bar', vars: { bar: kg } } : { key: 'load.cold', vars: { w: kg } };
  return { kg, kind: stale ? 'stale' : start.clipped && isBarImpl(impl) ? 'bar' : 'cold', why, low };
}
// An exercise with no reference at all (should not happen: the table covers every loaded exercise): the lightest load.
const minLoadAdvice = (impl, eq) => { const kg = minLoad(impl, eq); return { kg, kind: 'cold', why: { key: 'load.cold', vars: { w: kg } }, low: true }; };

// State-aware wrapper for the views: reads the equipment, remembered weights, profile and pain zones.
export function adviseFor(state, ex, plannedReps, energy) {
  const m = state.model || {};
  return adviseLoad({ ex, history: state.history, plannedReps, energy, equip: m.equip, seeds: m.seed, gender: state.profile?.gender, level: state.profile?.level,
    zones: zonesOf(m.pain, state.profile?.injuries || [], Date.now()) });
}

// F2 follow-up after set 1: 'easy' +step, 'ok' 0, 'hard' −step (never below 0). Returns the new weight for the remaining sets.
export function adjustAfterFeedback(weight, feedback, ex) {
  const t = String(weight ?? '').trim().replace(',', '.');
  const w = t === '' ? NaN : Number(t);
  if (!Number.isFinite(w)) return null;
  const d = stepFor(ex);
  const delta = feedback === 'easy' ? d : feedback === 'hard' ? -d : 0;
  return Math.max(minWeight(ex), round1(w + delta));
}
