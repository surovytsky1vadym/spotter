import { EXERCISES } from './exercises.js';
import { DAY_TYPES } from './splits.js';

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
export const TIMED = { plank: 30 };

export const exById = id => EXERCISES.find(e => e.id === id) || null;

// Canonical lifts lead; for beginners and returners, simpler guided options come next.
const rank = (e, simple) => {
  const p = PRIORITY[e.muscle];
  const i = p ? p.indexOf(e.id) : -1;
  if (i !== -1) return i;
  return 100 + (simple ? (e.level * 10 + EASE[e.equip]) * 100 : 0) + EXERCISES.indexOf(e);
};

// ctx: { location: 'gym'|'home', level, injuries: [area], exclude: Set<id> }
export function candidates(muscle, ctx) {
  const max = LEVEL_MAX[ctx.level] || 3;
  const protect = new Set(ctx.injuries || []);
  return EXERCISES
    .filter(e => e.muscle === muscle)
    .filter(e => ctx.location !== 'home' || e.home)
    .filter(e => e.level <= max)
    // Injured areas: free weights that load the area are out; guided machines and cables stay (adjustable range).
    .filter(e => GUIDED.has(e.equip) || !e.loads.some(a => protect.has(a)))
    .filter(e => !(ctx.exclude && ctx.exclude.has(e.id)))
    .sort((a, b) => {
      const simple = ctx.level === 'beginner' || ctx.level === 'returning';
      const pa = protect.size && a.loads.some(x => protect.has(x)) ? 1 : 0;
      const pb = protect.size && b.loads.some(x => protect.has(x)) ? 1 : 0;
      return pa - pb || rank(a, simple) - rank(b, simple);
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

// Builds today's 5 exercises for a day type. Returns [{ id, muscle, sets, reps }].
export function buildDay(dayType, ctx, goal) {
  const day = DAY_TYPES[dayType];
  const used = new Set();
  const out = [];
  for (const muscle of day.slots) {
    const e = pick(muscle, ctx, used, day.slots);
    if (!e) continue;
    used.add(e.id);
    out.push({ id: e.id, muscle: e.muscle, sets: BASE_SETS, reps: TIMED[e.id] || REPS[goal] || 10 });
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

export const dayLabel = dayType => DAY_TYPES[dayType]?.name || '';
export const dayColor = dayType => DAY_TYPES[dayType]?.color || 'full';
