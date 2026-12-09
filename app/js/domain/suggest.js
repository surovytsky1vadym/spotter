// Weight suggestions (critique F1/F2; engine phase 2 adds the cold-start prior, e1RM, rails: loads.js). Pure functions: no DOM, no state access.
// F1 progressive overload from history, F2 conservative first-session start + «Легко / Якраз / Важко».

import { fmtKg, pl } from '../core/format.js';
import { LOAD_REF } from '../data/exload.js';
import { EXMETA } from '../data/exmeta.js';
import { zonesOf } from './pain.js';
import { provokedZone } from './stress.js';
import { exposures, progressStep, bodyweightStep, topSetE1rm, waveTopLoad, returnPlan, returnLoad, returnClimb } from './progression.js';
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
export const A4_REPS = 10;          // the beginner plan shows 4 x 10: that is its target
export const AMBER_LOAD = 0.85;    // amber zone: the load of a lift that provokes the flagged region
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

export const COLD_RANK = [1, 0.93, 0.9];
// → { kg, kind: 'up'|'down'|'cold'|'bar'|'stale', why: { key, vars }|null, low?: true } | null (nothing to suggest: hold, bodyweight, unknown implement).
// ctx: { ex, history, plannedReps, energy, equip (raw model.equip), gender, level, seeds (model.seed), zones, now }
export function adviseLoad(ctx) {
  const { ex, history = [], plannedReps, energy = null, gender = null, level = null, seeds = null, zones = null, now = Date.now(), rx = null, coldRank = 0 } = ctx;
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
    const plan = returnPlan(age, level);
    if (age > STALE_DAYS) {
      const mu = est?.mu ?? epley(last.w, top);
      // Part D: beginners restart from the cold-start maths; everyone else from a share of the stored e1RM (75 % / 80 %).
      let kg = Math.min(snap(plan.f ? loadAt(mu, top, 2) * plan.f : loadAt(mu, top, 3) * STALE_FACTOR, impl, eq, plan.f ? 'down' : 'near'), last.w);
      kg = Math.max(minLoad(impl, eq), Math.min(kg, snap(last.w, impl, eq, 'down')));
      return { kg, kind: 'stale', why: { key: 'load.stale', vars: { days: age, w: fmt(kg) } }, low: true, probe: true, pre: last.w, gap: age };
    }
    if (energy != null && energy <= 2) {
      const d = suggestWeight({ ex, last, plannedReps, energy, eq });
      if (d?.kind === 'down') return { ...d, why: { key: 'load.down.energy', vars: { p: Math.round((1 - d.kg / last.w) * 100) } } };
    }
    // A break of 15+ days: a lighter first session; the probe set after set 1 can restore the load (D.3).
    const cut = plan.probe ? returnLoad(last.w, plan, { impl, eq }) : null;
    if (cut != null) return { kg: cut, kind: 'return', why: { key: 'resume.light', vars: { d: age, p: Math.round((1 - cut / last.w) * 100) } }, low: true, probe: true, pre: last.w, gap: age };
    const exps = exposures(history, ex.id);
    if (!exps.length) return null;
    const lastE = exps[exps.length - 1];
    // The session after a cut return climbs half the way back to the pre-break load.
    const climb = returnClimb({ last: lastE, prev: exps[exps.length - 2], impl, eq });
    if (climb) return climb.kind === 'hold' ? null : { kg: climb.kg, kind: 'up', from: lastE.w, why: { key: 'resume.climb', vars: { w: climb.kg } } };
    // Amber or red zone on a region this lift provokes: 85 % of the recent best, no progression while it lasts (coach audit F6). Not a failure, so no deload.
    if (['amber', 'red'].includes(provokedZone(ex, zones))) {
      const recent = exps.filter(e => now - Date.parse(e.date) <= 28 * 864e5);
      const peak = Math.max(lastE.w, ...recent.map(e => e.w));
      const kg = Math.max(minLoad(impl, eq), Math.min(lastE.w, snap(peak * AMBER_LOAD, impl, eq, 'down')));
      if (kg < lastE.w - 1e-9) return { kg, kind: 'down', from: lastE.w, pain: true, why: { key: 'prog.pain', vars: { p: Math.round((1 - kg / lastE.w) * 100) } } };
      return null;
    }
    // «Сила» top set: the wave week decides reps and RIR, the load comes from the e1RM of the top sets.
    if (rx?.scheme === 'top' && rx.wave && exps.length >= 2) {
      const e1 = topSetE1rm(exps);
      let kg = waveTopLoad(e1?.mu, rx, { impl, eq });
      if (kg != null) {
        kg = applyRails({ kg, last: lastE.w, e1rm: e1.mu, rangeBottom: rx.range[0], impl, eq }).kg;
        if (Math.abs(kg - lastE.w) < 1e-9) return null;
        return { kg, kind: kg > lastE.w ? 'up' : 'down', from: lastE.w, why: { key: 'prog.wave', vars: { k: rx.week } } };
      }
    }
    const range = rx?.legacy ? [A4_REPS, A4_REPS] : rx?.range && rx.range[0] !== rx.range[1] ? rx.range : [bottom, top];   // the A4 plan shows 4 x 10: that is the target, not 8-12
    const floor = rx?.legacy ? Math.min(rx.range?.[0] ?? A4_REPS, A4_REPS) : null;
    const st = progressStep({ ex, exps, rx: { range, floor, scheme: rx?.scheme, legacy: !!rx?.legacy }, level, role: rx?.role, eq });
    if (st.kind === 'hold') return st.setsMult ? { kg: lastE.w, kind: 'hold', from: lastE.w, deload: true, setsMult: st.setsMult, why: { key: 'prog.deload.floor', vars: {} } } : null;   // the lightest load already: the half-sets deload still applies
    if (st.kind === 'deload') return { kg: st.kg, kind: 'down', from: lastE.w, deload: true, setsMult: st.setsMult, why: { key: 'prog.deload', vars: { p: Math.round((1 - st.kg / lastE.w) * 100) } } };
    const rail = applyRails({ kg: st.kg, last: lastE.w, e1rm: est?.mu ?? null, rangeBottom: bottom, impl, eq });
    if (rail.kg <= lastE.w + 1e-9) return null;
    return { kg: rail.kg, kind: 'up', from: lastE.w, why: rail.clipped ? { key: 'load.rail', vars: { p: rail.pct } } : null };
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
  // Engine phase 4b (coach #5): the 2nd lift of a muscle in a session is 7 % lighter and the 3rd 10 %, while the lifter has no history of it (a remembered weight of their own is exact).
  const rankFactor = sd && sd.w > 0 && sd.r > 0 ? 1 : COLD_RANK[Math.min(2, Math.max(0, coldRank | 0))];
  const start = startFromE1rm(e1rm, { top, factor: factor * rankFactor * (stale ? STALE_FACTOR : 1), impl, eq });
  const kg = start.kg;
  const why = stale ? { key: 'load.stale.long', vars: { w: kg } }
    : start.clipped && isBarImpl(impl) ? { key: 'load.bar', vars: { bar: kg } } : { key: 'load.cold', vars: { w: kg } };
  return { kg, kind: stale ? 'stale' : start.clipped && isBarImpl(impl) ? 'bar' : 'cold', why, low };
}
// An exercise with no reference at all (should not happen: the table covers every loaded exercise): the lightest load.
const minLoadAdvice = (impl, eq) => { const kg = minLoad(impl, eq); return { kg, kind: 'cold', why: { key: 'load.cold', vars: { w: kg } }, low: true }; };

// State-aware wrapper for the views: reads the equipment, remembered weights, profile and pain zones.
export function adviseFor(state, ex, plannedReps, energy, rx = null, coldRank = 0) {
  const m = state.model || {};
  return adviseLoad({ ex, history: state.history, plannedReps, energy, rx, coldRank, equip: m.equip, seeds: m.seed, gender: state.profile?.gender, level: state.profile?.level,
    zones: zonesOf(m.pain, state.profile?.injuries || [], Date.now()) });
}

// Place of a lift among the lifts of the same muscle in the workout that have no history yet: 0 for the first, 1 for the second, 2 for the third and later.
// A lift with a history of its own is 0 (its load comes from the history). `exercises`: the workout's list, `i`: the lift asked about.
export function coldRank(history, exercises, i) {
  const x = exercises?.[i];
  if (!x || exposures(history || [], x.id).length) return 0;
  return exercises.slice(0, i).filter(y => !y.skipped && y.muscle === x.muscle && !exposures(history || [], y.id).length).length;
}

// Engine phase 4b (F10): the sex question comes before the first workout, once: no answer yet, no workout done, nothing running. «Не вказувати» counts as the answer (dismissed.genderAsked).
export const needsGender = s => !!s.profile && !s.profile.gender && !s.dismissed?.genderAsked && !(s.history || []).length && !s.active;

// While progression holds the weight (no load suggestion), the rep goal for the next session; null otherwise.
// → number | null. Call only when adviseFor() returned null.
export function repGoal(state, ex, plannedReps, rx = null) {
  if (!ex || ex.bw || !implOf(ex) || rx?.scheme === 'top') return null;
  const exps = exposures(state.history || [], ex.id);
  if (!exps.length) return null;
  const top = targetReps(plannedReps) || 10;
  const range = rx?.legacy ? [A4_REPS, A4_REPS] : rx?.range && rx.range[0] !== rx.range[1] ? rx.range : [lowest(plannedReps), top];
  const floor = rx?.legacy ? Math.min(rx.range?.[0] ?? A4_REPS, A4_REPS) : null;
  const st = progressStep({ ex, exps, rx: { range, floor, scheme: rx?.scheme, legacy: !!rx?.legacy }, level: state.profile?.level, role: rx?.role, eq: normEquip(state.model?.equip) });
  return st.kind === 'hold' && Number.isFinite(st.reps) && st.reps > 0 ? st.reps : null;
}

// Bodyweight work (no implement): reps up to the top of the range, then a harder variant or added load.
// → { kind: 'reps'|'harder'|'load'|'hold', reps, to?, why: { key, vars } } | null
export function adviseBodyweight({ ex, history = [], rx = null, isBw = () => false }) {
  if (!ex || !ex.bw) return null;
  const st = bodyweightStep({ ex, exps: exposures(history, ex.id), rx, isBw });
  if (!st) return null;
  const hi = rx?.range?.[1] ?? 12;
  if (st.kind === 'harder') return { ...st, why: { key: 'prog.bw.harder', vars: { r: hi } } };
  if (st.kind === 'load') return { ...st, why: { key: 'prog.bw.load', vars: { r: hi, lo: st.reps } } };
  return { ...st, why: { key: 'prog.bw.reps', vars: { r: st.reps } } };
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

// Batch 19: what changes next time for a lift, in one plain line (shown on the finish screen). `state.history` already holds the finished session.
// → { kind: 'up'|'down'|'reps'|'harder'|'hold', text } | null (no data / nothing loadable). rx: the lift's prescription (range, role, scheme).
export function nextTime(state, ex, rx = null, isBw = () => false) {
  if (!ex) return null;
  const range = rx?.range || [8, 12];
  const planned = `${range[0]}–${range[1]}`;
  if (ex.timed) return null;
  if (ex.bw) {
    const a = adviseBodyweight({ ex, history: state.history || [], rx, isBw });
    if (!a) return null;
    if (a.kind === 'harder') return { kind: 'harder', text: 'Наступного разу: час пробувати складніший варіант' };
    if (a.kind === 'reps' && a.reps) return { kind: 'reps', text: `Наступного разу: ціль ${pl(a.reps, ['повтор', 'повтори', 'повторів'])} у кожному підході` };
    return null;
  }
  const adv = adviseFor(state, ex, planned, null, rx);
  if (adv && (adv.kind === 'up' || adv.kind === 'down') && adv.from > 0) {
    const d = Math.round((adv.kg - adv.from) * 10) / 10;
    return adv.kind === 'up'
      ? { kind: 'up', text: `Наступного разу: ${fmtKg(adv.kg)} кг (+${fmtKg(d)})` }
      : { kind: 'down', text: `Наступного разу: легше, ${fmtKg(adv.kg)} кг` };
  }
  if (adv) return null;
  const g = repGoal(state, ex, planned, rx);
  if (g) return { kind: 'reps', text: `Наступного разу: та сама вага, ціль ${pl(g, ['повтор', 'повтори', 'повторів'])} у кожному підході` };
  return { kind: 'hold', text: `Наступного разу: та сама вага, спробуй додати повтор` };
}
