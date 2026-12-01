// Review fixes for engine phase 3 and missed sessions: wave restart shows week 1, set cut for short breaks, merge survives a plan edit,
// DST at the 14-day boundary, a moved session on a day off does not swallow the next planned day.
process.env.TZ = 'Europe/Kyiv';
import test from 'node:test';
import assert from 'node:assert/strict';

const store = {};
globalThis.addEventListener = () => {};
globalThis.document = { addEventListener() {}, visibilityState: 'visible' };
globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: k => { delete store[k]; } };
const { load, replace, fresh } = await import('../app/js/core/state.js');
const session = await import('../app/js/core/session.js');
const M = await import('../app/js/domain/missed.js');

const FULL = ['barbell', 'dumbbells', 'bench', 'pullup_bar', 'machines', 'cables'];
const day = 864e5;
const iso = n => new Date(Date.now() - n * day).toISOString();
const base = (goal, level, split = 'ul2') => {
  const st = fresh();
  st.profile = { goal, level, location: 'gym', injuries: [], equipment: FULL };
  st.settings.split = split; st.settings.minutes = 75; st.rotation = 0;
  return st;
};
const past = (daysAgo, id, w, reps = [8, 8, 8]) => ({ wid: 'h' + daysAgo, date: iso(daysAgo), dayType: 'upper', exercises: [{ id, name: id, muscle: 'chest', pain: false, skipped: false, swappedFrom: null, sets: reps.map((r, i) => ({ w, r, ...(i === 0 ? { rir: 2 } : {}) })) }] });
const go = () => session.startWorkout({ sleep: 8, energy: 4, pains: [], where: 'gym' });

test('«Сила»: the first session after 8+ weeks off is shown as wave week 1 (not the week of the old mesocycle)', () => {
  const st = base('strength', 'intermediate');
  st.model.meso = { start: iso(77) }; st.history = [past(70, 'bench_press', 60, [5])];   // start 11 weeks ago: the calendar says week 4
  replace(st);
  assert.equal(go().exercises[0].rx.week, 1);
  const s2 = base('strength', 'intermediate');
  s2.model.meso = { start: iso(77) }; s2.history = [77, 70, 63, 56, 49, 42, 35, 28, 21, 14, 7].map(d => past(d, 'bench_press', 60, [5]));   // trained every calendar week, no long break: the wave goes on (a week with no training would pause it, spec-changes #36)
  replace(s2);
  assert.equal(go().exercises[0].rx.week, 4);
});

test('a break of 8-14 days cuts one set of a main lift above 10 days (Part D), through the session; 5 days off cuts nothing', () => {
  const setsAt = (daysAgo, level = 'intermediate') => {
    const st = base('gain', level); st.lastWeights.bench_press = { w: 80, r: 8, date: iso(daysAgo) }; st.history = [past(daysAgo, 'bench_press', 80)];
    replace(st); return go().exercises.find(y => y.id === 'bench_press').sets;
  };
  const n5 = setsAt(5);
  assert.equal(setsAt(9), n5, '9 days: nothing');
  assert.equal(setsAt(12), n5 - 1, '12 days: one set less on a main lift');
  assert.equal(setsAt(18, 'advanced'), setsAt(5, 'advanced') - 1, 'advanced 15-21 days: same load, one set less');
});

test('a pending merge stays in the session when the plan is edited from the preview', () => {
  const st = base('muscle', 'intermediate', 'ulppl');
  st.settings.weekdays = [1, 2, 3, 4, 5]; st.settings.days = 5; st.rotation = 3;
  st.missed = { log: [], carry: { kind: 'merge', dayType: 'push', variant: 0, at: 3, into: 'pull' }, handled: { through: null, wid: null } };
  replace(st);
  const w = go();
  assert.equal(w.fromMiss, 'merge');
  const ids = w.exercises.map(x => x.id);
  assert.ok(ids.includes('bench_press'));
  session.rebuildActive();
  assert.deepEqual(load().active.exercises.map(x => x.id).sort(), [...ids].sort());
});

test('detect: a gap of exactly 14 days is the same on both sides of a DST change', () => {
  const st = base('muscle', 'intermediate', 'fb3'); st.settings.weekdays = [1, 2, 3, 4, 5, 6, 7];
  replace(st); const s = load();
  s.history.push({ wid: 'x', date: new Date(2026, 9, 11, 18).toISOString(), split: 'fb3', dayType: 'fullbody', exercises: [] });
  // Europe/Kyiv leaves summer time on 2026-10-25: 12 Oct 00:00 -> 26 Oct 00:00 is 14 days + 1 h
  assert.equal(M.detectMissed(s, new Date(2026, 9, 26, 9)).length, 3, 'day 14 is still a missed day');
  assert.deepEqual(M.detectMissed(s, new Date(2026, 9, 27, 9)), [], '15 days: a break, not a miss');
});

test('detect: after a moved session on a day off the next planned day is still asked about', () => {
  const st = base('muscle', 'intermediate', 'ulppl'); st.settings.weekdays = [1, 2, 3, 4, 5]; st.rotation = 3;
  replace(st); const s = load();
  s.history.push({ wid: 'm', date: new Date(2026, 10, 28, 12).toISOString(), split: 'ulppl', dayType: 'push', fromMiss: 'move', exercises: [] });   // Saturday 28 Nov... a day off
  const ask = M.detectMissed(s, new Date(2026, 11, 2, 9));   // Wed: Mon and Tue were planned and untouched
  assert.deepEqual(ask.map(x => x.key), ['2026-11-30', '2026-12-01']);
  s.history[0].fromMiss = null;
  assert.deepEqual(M.detectMissed(s, new Date(2026, 11, 2, 9)).map(x => x.key), ['2026-12-01'], 'an ordinary day-off workout stands in for the next planned day');
});
