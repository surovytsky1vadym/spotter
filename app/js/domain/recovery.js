// Recovery model: per-muscle fatigue from sets in the last 72 h.
// Primary muscle 1.0 per set, secondary 0.5, decaying linearly to 0 at 72 h.
// ~8 fresh hard sets saturate a muscle (fatigue 1).
import { EXERCISES } from '../data/exercises.js';

const H = 36e5;
export const WINDOW_H = 72;
const SATURATE = 8;
export const READY_BELOW = 0.35;

export const MUSCLE_KEYS = ['chest', 'back', 'lats', 'shoulders', 'side_delts', 'rear_delts', 'biceps', 'triceps', 'quads', 'hamstrings', 'glutes', 'calves', 'core'];

// Fallback synergists when an exercise has no `secondary` list.
const SYNERGISTS = {
  chest: ['triceps', 'shoulders'], back: ['biceps', 'rear_delts', 'lats'], lats: ['biceps', 'back'],
  shoulders: ['triceps', 'side_delts'], side_delts: ['shoulders'], rear_delts: ['back'],
  biceps: [], triceps: [], quads: ['glutes'], hamstrings: ['glutes'], glutes: ['hamstrings'], calves: [], core: [],
};

const byId = new Map(EXERCISES.map(e => [e.id, e]));
export function secondaryOf(id, muscle) {
  const e = byId.get(id);
  if (e && Array.isArray(e.secondary)) return e.secondary;
  return SYNERGISTS[muscle || e?.muscle] || [];
}

export function fatigue(state, now = new Date()) {
  const raw = Object.fromEntries(MUSCLE_KEYS.map(m => [m, 0]));
  const t0 = now.getTime();
  for (const r of state?.history || []) {
    if (!r || !Array.isArray(r.exercises)) continue;
    const age = (t0 - new Date(r.date).getTime()) / H;
    if (!(age >= 0 && age < WINDOW_H)) continue;
    const k = 1 - age / WINDOW_H;
    for (const x of r.exercises) {
      if (x.skipped) continue;
      const n = (x.sets || []).length;
      if (!n) continue;
      raw[x.muscle] = (raw[x.muscle] || 0) + n * k;
      for (const m of secondaryOf(x.id, x.muscle)) if (m !== x.muscle) raw[m] = (raw[m] || 0) + n * 0.5 * k;
    }
  }
  const out = {};
  for (const [m, v] of Object.entries(raw)) out[m] = Math.min(1, Math.round((v / SATURATE) * 100) / 100);
  return out;
}

// Muscles fresh enough to train, freshest first.
export function readyMuscles(state, now = new Date()) {
  const f = fatigue(state, now);
  return MUSCLE_KEYS.filter(m => f[m] < READY_BELOW).sort((a, b) => f[a] - f[b] || MUSCLE_KEYS.indexOf(a) - MUSCLE_KEYS.indexOf(b));
}

const dayKey = d => { const x = new Date(d); return `${x.getFullYear()}-${x.getMonth()}-${x.getDate()}`; };

// null, or { reason: 'low_energy' | 'streak', text, days? }.
export function restDaySuggestion(state, now = new Date()) {
  const recs = (state?.history || []).filter(r => r && r.date && new Date(r.date) <= now)
    .sort((a, b) => new Date(a.date) - new Date(b.date));
  const checkins = recs.map(r => r.checkin).filter(c => c && c.energy != null);
  const last2 = checkins.slice(-2);
  if (last2.length === 2 && last2.every(c => Number(c.energy) <= 2)) {
    return { reason: 'low_energy', text: 'Енергія низька вже два тренування поспіль. Сьогодні краще відпочити або зробити легку прогулянку.' };
  }
  const days = new Set(recs.map(r => dayKey(r.date)));
  let d = new Date(now); d.setHours(0, 0, 0, 0);
  if (!days.has(dayKey(d))) d.setDate(d.getDate() - 1);
  let run = 0;
  while (days.has(dayKey(d))) { run++; d.setDate(d.getDate() - 1); }
  if (run >= 4) {
    return { reason: 'streak', days: run, text: `Ти тренуєшся ${run} ${run < 5 ? 'дні' : 'днів'} поспіль. День відпочинку допоможе м’язам відновитися.` };
  }
  return null;
}
