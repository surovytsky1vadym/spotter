// Plan engine (A4 S1–S6). Pure functions over the exercise library.
import { DAY_TYPES } from '../data/splits.js';

import { EXERCISES } from '../data/exercises.js';
import { stressBlocked, stressRisk, NEIGHBOURS } from './stress.js';
export { EXERCISES };

export const BASE_SETS = 4;
export const REDUCED_SETS = 3;
const REPS = { gain: 10, cut: 12, maintain: 10 };
const LEVEL_MAX = { beginner: 2, returning: 2, intermediate: 3, advanced: 3 };
// Canonical first pick per muscle, so classic lifts lead when allowed.
const PRIORITY = { chest: ['bench_press'], quads: ['squat'] };
// Fallbacks stay in the same body region, so an upper-body slot never gets a leg exercise.
const REGION = {
  upper: ['chest', 'back', 'lats', 'shoulders', 'side_delts', 'rear_delts', 'biceps', 'triceps'],
  lower: ['quads', 'hamstrings', 'glutes', 'calves'],
  core: ['core'],
};
const regionOf = m => Object.keys(REGION).find(r => REGION[r].includes(m));
// Elbow or wrist flagged: these stay out even though a machine or bodyweight version looks gentle.
// Preacher curls fix the elbow at end range, skull crushers and dips load it under body weight or a bar over the face.
const HARD_ELBOW_WRIST = /^(preacher_curl|skull_crusher)$|(^|_)dips?($|_)/;
export const blockedByInjury = (e, protect) => (protect.has('elbow') || protect.has('wrist')) && HARD_ELBOW_WRIST.test(e.id);
// Beginners open the day with a guided lift in slot 1 (where equipment allows), not a barbell.
const BEGINNER_OPENER = { quads: ['leg_press', 'goblet_squat'], chest: ['chest_press_machine'] };
const EASE = { machine: 0, cable: 1, dumbbell: 2, bodyweight: 2, barbell: 3 };
// Timed holds: reps mean seconds.
const TIMED_V1 = { plank: 30 };
export const timedSec = e => (e ? (typeof e.timed === 'number' ? e.timed : e.timed === true ? 30 : TIMED_V1[e.id] || null) : null);
export const TIMED = new Proxy({}, { get: (_, id) => timedSec(exById(id)) ?? undefined });

const BY_ID = new Map(EXERCISES.map(e => [e.id, e]));
export const exById = id => BY_ID.get(id) || null;
export const exName = e => (typeof e === 'string' ? exById(e) : e)?.name || '';

// Equipment an exercise needs. Library `needs` wins; otherwise derived from v1 `equip`.
const DERIVED = { barbell: ['barbell'], dumbbell: ['dumbbells'], machine: ['machines'], cable: ['cables'], bodyweight: [] };
const PULLUP = /pull_?up|chin_?up/;
export function needsOf(e) {
  if (Array.isArray(e.needs)) return e.needs;
  if (e.equip === 'bodyweight' && PULLUP.test(e.id)) return ['pullup_bar'];
  return DERIVED[e.equip] || [];
}
// A gym always has a pull-up bar (pull-ups, hanging raises), whatever the user ticked.
// gym (state.gym): null = every machine is there; an array = only those machine ids.
// Catalogue-only exercises (`catalog: true`) never appear for gym === null, so existing plans stay as they were.
// «Every machine ticked» (Обрати все) is the same as null: both mean «no restriction», so they give identical plans.
export const hasMachine = (e, gym = null) => (Array.isArray(gym) ? !e.machine || gym.includes(e.machine) : !e.catalog);
export const hasEquipment = (e, equipment, location, gym = null) => {
  if (!hasMachine(e, gym)) return false;
  if (!equipment) return true;
  const have = new Set(equipment);
  if (location === 'gym') have.add('pullup_bar');
  return needsOf(e).every(n => have.has(n));
};

// Canonical lifts lead; preferred exercise for the muscle leads above all;
// for beginners and returners, simpler guided options come next.
const rank = (e, simple, prefs) => {
  if (prefs && prefs[e.muscle] === e.id) return -1;
  const p = PRIORITY[e.muscle];
  const i = p ? p.indexOf(e.id) : -1;
  if (i !== -1) return i;
  return 100 + (simple ? (e.level * 10 + (EASE[e.equip] ?? 2)) * 100 : 0) + EXERCISES.indexOf(e);
};

// ctx: { location: 'gym'|'home', level, injuries: [area], exclude: Set<id>, equipment?: string[]|Set, gym?: string[]|null, prefs?: {muscle: id} }
export function candidates(muscle, ctx) {
  const max = LEVEL_MAX[ctx.level] || 3;
  const protect = new Set(ctx.injuries || []);
  const simple = ctx.level === 'beginner' || ctx.level === 'returning';
  return EXERCISES
    .filter(e => e.muscle === muscle)
    .filter(e => ctx.location !== 'home' || e.home)
    .filter(e => hasEquipment(e, ctx.equipment, ctx.location, ctx.gym))
    .filter(e => e.level <= max)
    // Injured areas: the joint-stress gate (domain/stress.js). Machines and cables are gated like everything else.
    .filter(e => !stressBlocked(e, protect))
    .filter(e => !blockedByInjury(e, protect))
    .filter(e => !(ctx.exclude && ctx.exclude.has(e.id)))
    .sort((a, b) => {
      const pa = protect.size ? stressRisk(a, protect) : 0;
      const pb = protect.size ? stressRisk(b, protect) : 0;
      return pa - pb || rank(a, simple, ctx.prefs) - rank(b, simple, ctx.prefs);
    });
}

function pick(muscle, ctx, used, dayMuscles, avoid, first = false) {
  const free = m => candidates(m, ctx).filter(e => !used.has(e.id));
  let list = free(muscle);
  // B20: slot 1 for returners always; for beginners only on B/C days (variant >= 1, avoid is non-empty),
  // because the A day must stay the A4 plan (S4 starts on Squat for a Gain + Beginner + Gym user).
  const opener = ctx.level === 'returning' || (ctx.level === 'beginner' && avoid && avoid.size > 0);
  if (first && opener && BEGINNER_OPENER[muscle] && !(ctx.prefs && ctx.prefs[muscle])) {
    const open = BEGINNER_OPENER[muscle].map(id => list.find(e => e.id === id)).filter(Boolean);
    const lead = open.find(e => !(avoid && avoid.has(e.id))) || open[0];
    if (lead && !(ctx.subs && ctx.subs[lead.id])) return lead;
  }
  // Substitution memory: «Завжди Y замість X» puts Y in X's slot when Y is allowed today.
  const subs = ctx.subs || {};
  const lead = list[0] && subs[list[0].id] && list.find(e => e.id === subs[list[0].id]);
  if (lead) return lead;
  // A/B variants: prefer an exercise not used by earlier variants of this day; fall back to the base pick.
  // Anchor lifts (bench press, squat) stay in every variant, so their memory and progression carry across A/B.
  if (avoid && avoid.size && list[0] && (PRIORITY[muscle] || []).includes(list[0].id)) return list[0];
  if (avoid && avoid.size) { const alt = list.filter(e => !avoid.has(e.id)); if (alt.length) return alt[0]; }
  // Tier T1: a neighbouring muscle of the same movement family (shoulders with no allowed press → lateral raise).
  if (!list.length) for (const m of NEIGHBOURS[muscle] || []) { list = free(m); if (list.length) break; }
  if (!list.length) {
    const region = REGION[regionOf(muscle)] || [];
    // Only muscles the day doesn't already train; otherwise the slot is dropped.
    const order = region.filter(m => !dayMuscles.includes(m));
    for (const m of order) { list = free(m); if (list.length) break; }
  }
  return list[0] || null;
}

export const repsFor = (e, goal) => timedSec(e) || REPS[goal] || 10;

// Builds today's exercises for a day type (up to 5). Returns [{ id, muscle, sets, reps }].
// variant 0 = A (base); 1 = B, 2 = C avoid the picks of the earlier variants (deterministic).
export function buildDay(dayType, ctx, goal, variant = 0) {
  const day = DAY_TYPES[dayType];
  if (!day) return [];
  const avoid = new Set();
  let out = [];
  for (let v = 0; v <= variant; v++) {
    const used = new Set();
    out = [];
    for (const [k, muscle] of day.slots.entries()) {
      const e = pick(muscle, ctx, used, day.slots, avoid, k === 0);
      if (!e) continue;
      used.add(e.id);
      out.push({ id: e.id, muscle: e.muscle, sets: BASE_SETS, reps: repsFor(e, goal) });
    }
    if (v < variant) out.forEach(x => avoid.add(x.id));
  }
  return out;
}

// ---------- manual plan edits (state.planEdits[dayType]) ----------
export const EDIT_SETS = [1, 6], EDIT_REPS = [1, 30];
const clampInt = (n, [lo, hi]) => (Number.isFinite(+n) && +n > 0 ? Math.min(hi, Math.max(lo, Math.round(+n))) : null);
// Reads raw edits defensively: unknown exercise ids are dropped, sets 1–6 and reps 1–30 are clamped, timed holds keep their seconds.
export function sanitizeEdits(raw) {
  const ids = a => [...new Set((Array.isArray(a) ? a : []).filter(id => typeof id === 'string' && exById(id)))];
  const r = raw && typeof raw === 'object' ? raw : {};
  const remove = ids(r.remove);
  const add = ids(r.add).filter(id => !remove.includes(id));
  const sets = {};
  for (const [id, v] of Object.entries(r.sets && typeof r.sets === 'object' ? r.sets : {})) {
    if (!exById(id) || !v || typeof v !== 'object') continue;
    const o = {};
    const n = clampInt(v.sets, EDIT_SETS); if (n) o.sets = n;
    const rp = timedSec(exById(id)) ? null : clampInt(v.reps, EDIT_REPS); if (rp) o.reps = rp;
    if (Object.keys(o).length) sets[id] = o;
  }
  return { add, remove, sets };
}
export const hasEdits = raw => { const e = sanitizeEdits(raw); return !!(e.add.length || e.remove.length || Object.keys(e.sets).length); };

// Applies one day type's edits to a built plan: remove, append allowed additions, override sets × reps.
// Added exercises must pass the same filters as the plan (equipment, location, injuries, painful/disliked).
// Why an added exercise does not pass the plan filters here (null = it does). Mirrors candidates().
export function whyUnavailable(ex, ctx) {
  if (!ex) return 'такої вправи немає';
  if (ctx.location === 'home' && !ex.home) return 'для залу, вдома недоступна';
  if (!hasMachine(ex, ctx.gym)) return 'потрібного тренажера немає у твоєму залі';
  if (!hasEquipment(ex, ctx.equipment, ctx.location, ctx.gym)) return 'немає потрібного обладнання';
  if (ex.level > (LEVEL_MAX[ctx.level] || 3)) return 'надто складна для твого рівня';
  const protect = new Set(ctx.injuries || []);
  if (stressBlocked(ex, protect) || blockedByInjury(ex, protect)) return 'навантажує місце, яке болить';
  if (ctx.exclude && ctx.exclude.has(ex.id)) return 'ти позначив її як болючу або небажану';
  return null;
}
// Added exercises that no longer pass the filters: [{ id, muscle, reason }] (shown in the editor, never in the workout).
export function blockedAdds(plan, raw, ctx) {
  const e = sanitizeEdits(raw);
  return e.add.filter(id => !plan.some(x => x.id === id)).map(id => ({ id, ex: exById(id) })).map(({ id, ex }) => ({ id, muscle: ex.muscle, reason: whyUnavailable(ex, ctx) })).filter(x => x.reason);
}

// Sets/reps an exercise gets when nothing is edited.
export const defaultsFor = (ex, goal) => ({ sets: BASE_SETS, reps: repsFor(ex, goal) });

export function applyPlanEdits(plan, raw, ctx, goal) {
  if (!hasEdits(raw)) return plan;
  const e = sanitizeEdits(raw);
  const out = plan.filter(x => !e.remove.includes(x.id));
  for (const id of e.add) {
    if (out.some(x => x.id === id) || plan.some(x => x.id === id)) continue;
    const ex = exById(id);
    if (!candidates(ex.muscle, ctx).some(c => c.id === id)) continue;
    out.push({ id, muscle: ex.muscle, ...defaultsFor(ex, goal) });
  }
  return out.map(x => (e.sets[x.id] ? { ...x, ...e.sets[x.id] } : x));
}

// buildDay + the user's edits. planEdits is the whole state.planEdits map.
export function buildDayEdited(dayType, ctx, goal, variant = 0, planEdits = null) {
  return applyPlanEdits(buildDay(dayType, ctx, goal, variant), planEdits && planEdits[dayType], ctx, goal);
}

// Check-in rules from A4 S2. Returns { sets, notes } — notes are shown on the workout.
export function checkinRules({ sleep, energy }) {
  const notes = [];
  if (energy != null && energy <= 2) notes.push('Підходи зменшено: мало енергії');
  if (sleep != null && sleep < 5) notes.push('Підходи зменшено: сон менше 5 год');
  return { sets: notes.length ? REDUCED_SETS : BASE_SETS, notes };
}

// Next swap candidate for a slot: same muscle, not already in the workout,
// not any exercise this slot has already held, not painful.
export function swapCandidate(slot, workout, ctx) {
  const taken = new Set(workout.exercises.map(x => x.id));
  for (const id of slot.history || []) taken.add(id);
  const list = candidates(slot.muscle, { ...ctx, exclude: new Set([...(ctx.exclude || []), ...taken]) });
  return list[0] || null;
}

// Manual-pick options for a slot: same muscle, available here, not already in today's workout.
export function pickOptions(slot, workout, ctx) {
  const inWorkout = new Set(workout.exercises.map(x => x.id));
  return candidates(slot.muscle, { ...ctx, exclude: new Set([...(ctx.exclude || [])]) }).filter(e => !inWorkout.has(e.id) || e.id === slot.id);
}

export const dayType = id => DAY_TYPES[id] || null;
export const dayLabel = id => DAY_TYPES[id]?.name || '';
export const dayTitle = (id, variant) => (DAY_TYPES[id]?.title || DAY_TYPES[id]?.name || 'Workout') + (variant && DAY_TYPES[id] ? ' ' + variant : '');
export const dayColor = id => DAY_TYPES[id]?.color || 'full';
// Rough duration: 4 sets × (40 s work + rest) per exercise + warm-up.
export const estMinutes = (exercises, restSec = 90) =>
  Math.round((5 + exercises.reduce((a, x) => a + x.sets * (45 + restSec), 0) / 60) / 5) * 5;

// Why a matching exercise is not offered: relax one rule at a time and see which one brings it back.
// → 'removed' | 'injury' | 'equipment' | 'gym' | 'home' | 'level'
export function hiddenReason(e, ctx) {
  const inc = c => candidates(e.muscle, c).some(x => x.id === e.id);
  if (inc({ ...ctx, exclude: new Set() })) return 'removed';
  if (inc({ ...ctx, injuries: [] })) return 'injury';
  if (inc({ ...ctx, equipment: null })) return 'equipment';
  if (inc({ ...ctx, gym: null })) return 'gym';
  if (inc({ ...ctx, location: 'gym' })) return 'home';
  return 'level';
}
