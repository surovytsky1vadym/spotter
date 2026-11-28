import { EXERCISES } from './exercises.js';
import { DAY_TYPES } from './splits.js';

export const BASE_SETS = 4;
export const REDUCED_SETS = 3;
const REPS = { gain: 10, cut: 12, maintain: 10 };
const LEVEL_MAX = { beginner: 2, returning: 2, intermediate: 3, advanced: 3 };
// Canonical first pick per muscle, so classic lifts lead when allowed.
const PRIORITY = { chest: ['bench_press', 'push_up'], quads: ['squat', 'goblet_squat'] };
const FALLBACK = ['core', 'glutes', 'calves', 'rear_delts', 'side_delts'];

export const exById = id => EXERCISES.find(e => e.id === id) || null;

const rank = e => {
  const p = PRIORITY[e.muscle];
  const i = p ? p.indexOf(e.id) : -1;
  return i === -1 ? 100 + EXERCISES.indexOf(e) : i;
};

// ctx: { location: 'gym'|'home', level, injuries: [area], exclude: Set<id> }
export function candidates(muscle, ctx) {
  const max = LEVEL_MAX[ctx.level] || 3;
  const protect = new Set(ctx.injuries || []);
  return EXERCISES
    .filter(e => e.muscle === muscle)
    .filter(e => ctx.location !== 'home' || e.home)
    .filter(e => e.level <= max)
    .filter(e => !e.loads.some(a => protect.has(a)))
    .filter(e => !(ctx.exclude && ctx.exclude.has(e.id)))
    .sort((a, b) => rank(a) - rank(b));
}

function pick(muscle, ctx, used, dayMuscles) {
  const free = m => candidates(m, ctx).filter(e => !used.has(e.id));
  let list = free(muscle);
  if (!list.length) {
    for (const m of [...dayMuscles, ...FALLBACK]) { list = free(m); if (list.length) break; }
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
    out.push({ id: e.id, muscle, sets: BASE_SETS, reps: REPS[goal] || 10 });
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
