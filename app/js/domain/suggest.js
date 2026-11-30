// Weight suggestions (critique F1/F2). Pure functions: no DOM, no state access.
// F1 progressive overload from history, F2 conservative first-session start + «Легко / Якраз / Важко».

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

// F1. → { kg, kind: 'up'|'hold'|'down', from } | null (null: bodyweight, or no usable history).
export function suggestWeight({ ex, last, plannedReps, energy }) {
  if (!ex || ex.bw || !last || !last.sets?.length || !(last.w > 0)) return null;
  const goal = targetReps(plannedReps);
  const hit = last.sets.every(s => Number(s.r) >= goal);
  if (energy != null && energy <= 2) return { kg: Math.max(minWeight(ex), roundTo(last.w * 0.9, STEP)), kind: 'down', from: last.w };
  if (hit) return { kg: round1(last.w + (isCompound(ex) ? 2.5 : 1)), kind: 'up', from: last.w };
  return { kg: last.w, kind: 'hold', from: last.w };
}

// F2. Conservative first-ever weight: bar 20 kg, dumbbells 6 kg (6–8 range), machines/cables: a light hint
// of 2–3 stack plates (~15 kg, kind 'hint'), bodyweight: none.
export const MACHINE_HINT_KG = 15;
export function startWeight(ex) {
  if (!ex || ex.bw) return null;
  if (ex.equip === 'barbell') return { kg: 20, kind: 'start' };
  if (ex.equip === 'dumbbell') return { kg: 6, kind: 'start' };
  if (ex.equip === 'machine' || ex.equip === 'cable') return { kg: MACHINE_HINT_KG, kind: 'hint' };
  return null;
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
