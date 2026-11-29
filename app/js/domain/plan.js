// Plan engine (A4 S1–S6). Pure functions over the exercise library.
import { DAY_TYPES } from '../data/splits.js';

// The library agent writes data/exercises.js (nameEn, secondary, needs, timed); v1 library is the fallback.
const lib = await import('../data/exercises.js').catch(() => import('../exercises.js'));
export const EXERCISES = lib.EXERCISES;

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
const GUIDED = new Set(['machine', 'cable']);
const EASE = { machine: 0, cable: 1, dumbbell: 2, bodyweight: 2, barbell: 3 };
// Timed holds: reps mean seconds.
const TIMED_V1 = { plank: 30 };
export const timedSec = e => (e ? (typeof e.timed === 'number' ? e.timed : e.timed === true ? 30 : TIMED_V1[e.id] || null) : null);
export const TIMED = new Proxy({}, { get: (_, id) => timedSec(exById(id)) ?? undefined });

const BY_ID = new Map(EXERCISES.map(e => [e.id, e]));
export const exById = id => BY_ID.get(id) || null;
export const exName = e => (typeof e === 'string' ? exById(e) : e)?.nameEn || (typeof e === 'string' ? exById(e) : e)?.name || '';

// Equipment an exercise needs. Library `needs` wins; otherwise derived from v1 `equip`.
const DERIVED = { barbell: ['barbell'], dumbbell: ['dumbbells'], machine: ['machines'], cable: ['cables'], bodyweight: [] };
const PULLUP = /pull_?up|chin_?up/;
export function needsOf(e) {
  if (Array.isArray(e.needs)) return e.needs;
  if (e.equip === 'bodyweight' && PULLUP.test(e.id)) return ['pullup_bar'];
  return DERIVED[e.equip] || [];
}
export const hasEquipment = (e, equipment) => {
  if (!equipment) return true;
  const have = equipment instanceof Set ? equipment : new Set(equipment);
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

// ctx: { location: 'gym'|'home', level, injuries: [area], exclude: Set<id>, equipment?: string[]|Set, prefs?: {muscle: id} }
export function candidates(muscle, ctx) {
  const max = LEVEL_MAX[ctx.level] || 3;
  const protect = new Set(ctx.injuries || []);
  const simple = ctx.level === 'beginner' || ctx.level === 'returning';
  return EXERCISES
    .filter(e => e.muscle === muscle)
    .filter(e => ctx.location !== 'home' || e.home)
    .filter(e => hasEquipment(e, ctx.equipment))
    .filter(e => e.level <= max)
    // Injured areas: free weights that load the area are out; guided machines and cables stay (adjustable range).
    .filter(e => GUIDED.has(e.equip) || !e.loads.some(a => protect.has(a)))
    .filter(e => !(ctx.exclude && ctx.exclude.has(e.id)))
    .sort((a, b) => {
      const pa = protect.size && a.loads.some(x => protect.has(x)) ? 1 : 0;
      const pb = protect.size && b.loads.some(x => protect.has(x)) ? 1 : 0;
      return pa - pb || rank(a, simple, ctx.prefs) - rank(b, simple, ctx.prefs);
    });
}

function pick(muscle, ctx, used, dayMuscles) {
  const free = m => candidates(m, ctx).filter(e => !used.has(e.id));
  let list = free(muscle);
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
export function buildDay(dayType, ctx, goal) {
  const day = DAY_TYPES[dayType];
  if (!day) return [];
  const used = new Set();
  const out = [];
  for (const muscle of day.slots) {
    const e = pick(muscle, ctx, used, day.slots);
    if (!e) continue;
    used.add(e.id);
    out.push({ id: e.id, muscle: e.muscle, sets: BASE_SETS, reps: repsFor(e, goal) });
  }
  return out;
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
export const dayTitle = id => DAY_TYPES[id]?.title || '';
export const dayColor = id => DAY_TYPES[id]?.color || 'full';
// Rough duration: 4 sets × (40 s work + rest) per exercise + warm-up.
export const estMinutes = (exercises, restSec = 90) =>
  Math.round((5 + exercises.reduce((a, x) => a + x.sets * (45 + restSec), 0) / 60) / 5) * 5;
