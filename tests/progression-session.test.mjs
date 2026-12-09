// Engine phase 3 through the session: the first session after a break is lighter with fewer sets and a probe, the «Сила» wave week is in the
// prescription, the mesocycle starts at the first session and restarts after a long break.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = {};
globalThis.addEventListener = () => {};
globalThis.document = { addEventListener() {}, visibilityState: 'visible' };
globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: k => { delete store[k]; } };
const { load, replace, fresh } = await import('../app/js/core/state.js');
const session = await import('../app/js/core/session.js');

const FULL = ['barbell', 'dumbbells', 'bench', 'pullup_bar', 'machines', 'cables'];
const day = 864e5;
const iso = n => new Date(Date.now() - n * day).toISOString();
const base = (goal, level) => {
  const st = fresh();
  st.profile = { goal, level, location: 'gym', injuries: [], equipment: FULL };
  st.settings.split = 'ul2'; st.settings.minutes = 75; st.rotation = 0;
  return st;
};
const past = (daysAgo, id, w, reps = [8, 8, 8], rir = 2) => ({ wid: 'h' + daysAgo, date: iso(daysAgo), dayType: 'upper', exercises: [{ id, name: id, muscle: 'chest', pain: false, skipped: false, swappedFrom: null, sets: reps.map((r, i) => ({ w, r, ...(i === 0 ? { rir } : {}) })) }] });

test('after 25 days off the first session is lighter, has fewer sets and a probe; the remembered weight is cut for the prefill', () => {
  const st = base('gain', 'intermediate');
  st.lastWeights.bench_press = { w: 80, r: 8, date: iso(25) };
  st.history = [past(25, 'bench_press', 80)];
  replace(st);
  const x = session.startWorkout({ sleep: 8, energy: 4, pains: [], where: 'gym' }).exercises.find(y => y.id === 'bench_press');
  assert.ok(x, 'bench in the day');
  assert.equal(x.probe.pre, 80); assert.equal(x.probe.gap, 25);
  assert.equal(x.prefill, 72.5);   // 80 x 0.925 = 74, snapped down to the 2.5 kg grid
  assert.equal(x.log[0].w, '72,5'); assert.equal(x.sets, 3); assert.equal(x.log.length, 3);   // engine 4b: a 75-minute day plans 4 sets of the bench; 4 x 0.7 = 2.8 -> 3 (was 3 x 0.7 = 2.1 -> 2)
});
test('after 5 days off nothing changes: the remembered weight and the planned sets stay', () => {
  const st = base('gain', 'intermediate');
  st.lastWeights.bench_press = { w: 80, r: 8, date: iso(5) };
  st.history = [past(5, 'bench_press', 80)];
  replace(st);
  const x = session.startWorkout({ sleep: 8, energy: 4, pains: [], where: 'gym' }).exercises.find(y => y.id === 'bench_press');
  assert.equal(x.probe, undefined); assert.equal(x.prefill, 80);
});
test('«Сила» intermediate: week 1 without a start; the first finished session starts the mesocycle; 3 weeks later the anchor is wave week 4', () => {
  const st = base('strength', 'intermediate');
  replace(st);
  const w1 = session.startWorkout({ sleep: 8, energy: 4, pains: [], where: 'gym' });
  assert.equal(w1.exercises[0].rx.week, 1);
  w1.exercises[0].log.forEach(l => { l.w = '60'; l.r = '5'; l.done = true; });
  session.commitWorkout();
  const start = load().model.meso.start;
  assert.ok(start, 'started at the first session');
  const s = load(); s.model.meso.start = iso(21); s.history = [21, 14, 7].map(d => past(d, 'bench_press', 60, [5])); replace(s);   // three weeks ago, trained every week since: this week is week 4 (an untrained week would pause the wave, spec-changes #36)
  assert.equal(session.startWorkout({ sleep: 8, energy: 4, pains: [], where: 'gym' }).exercises[0].rx.week, 4);
});
test('the mesocycle restarts after a break of more than 8 weeks', () => {
  const st = base('strength', 'intermediate');
  st.model.meso = { start: iso(200) }; st.history = [past(70, 'bench_press', 60, [5])];
  replace(st);
  const w = session.startWorkout({ sleep: 8, energy: 4, pains: [], where: 'gym' });
  w.exercises[0].log.forEach(l => { l.w = '60'; l.r = '5'; l.done = true; });
  session.commitWorkout();
  assert.ok(Date.parse(load().model.meso.start) > Date.now() - day, 'week 1 again');
});
test('engine 4a: two real misses in a row give the deload session: the load -10 % and half the sets', () => {
  const st = base('gain', 'intermediate');
  st.lastWeights.bench_press = { w: 60, r: 5, date: iso(3) };
  st.history = [past(7, 'bench_press', 60, [5, 4, 3]), past(3, 'bench_press', 60, [5, 4, 3])];
  replace(st);
  const x = session.startWorkout({ sleep: 8, energy: 4, pains: [], where: 'gym' }).exercises.find(y => y.id === 'bench_press');
  assert.ok(x, 'bench in the day');
  assert.equal(x.log[0].w, '52,5');
  assert.equal(x.sets, 2); assert.equal(x.log.length, 2);   // 3 sets halved and rounded up
});
