// Engine phase 4b (coach audit F7, F8, F10, F12 + #5): the time model, the weekly volume balancer, the warm-up ramp, the cold start.
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.addEventListener = () => {};
globalThis.document = { addEventListener() {}, visibilityState: 'visible' };
const store = {};
globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: k => { delete store[k]; } };
const plan = await import('../app/js/domain/plan.js');
const { prescribe } = await import('../app/js/domain/prescribe.js');

const FULL = ['barbell', 'dumbbells', 'bench', 'pullup_bar', 'machines', 'cables'];
const gymCtx = (over = {}) => ({ location: 'gym', level: 'beginner', injuries: [], zones: {}, equipment: new Set(FULL), gym: null, minutes: 60, week: 1, exclude: new Set(), prefs: {}, subs: {}, ...over });
const rxOf = (id, goal = 'gain', level = 'intermediate') => prescribe(plan.exById(id), { goal, level });
const item = (id, sets, goal, level) => { const rx = rxOf(id, goal, level); return { id, sets, reps: rx.reps, rx: { ...rx, sets } }; };

// ---------- test fix (E4a review note) ----------
// The amber dose cuts every pressing lift by one set before the cap looks at anything, so the old integration test could pass without the
// cap ever running. These call doseForPain on hand-made days where only `withSets` can reach the cap.
test('press cap: caution has no dose of its own, so only the cap trims 3 presses x 4 sets down to 8 (last press first)', () => {
  const ctx = gymCtx({ level: 'intermediate', injuries: ['shoulder'], zones: { shoulder: 'caution' } });
  const day = [item('bench_press', 4), item('incline_db_press', 4), item('db_shoulder_press', 4)];
  assert.equal(day.reduce((a, x) => a + x.sets, 0), 12);
  const out = plan.doseForPain(day, ctx);
  assert.deepEqual(out.map(x => x.sets), [4, 2, 2]);
  out.forEach(x => assert.equal(x.rx.sets, x.sets, 'rx.sets follows'));
});
test('press cap: red keeps 2 pressing sets in the whole session, never under 1 per press, and a top-set lift keeps back-offs in step', () => {
  const ctx = gymCtx({ level: 'advanced', injuries: ['shoulder'], zones: { shoulder: 'red' } });
  const top = { id: 'bench_press', ...(() => { const rx = prescribe(plan.exById('bench_press'), { goal: 'strength', level: 'advanced', anchor: true }); return { sets: rx.sets, reps: rx.reps, rx }; })() };
  const out = plan.doseForPain([top, item('incline_db_press', 4, 'gain', 'advanced')], ctx);
  assert.equal(out.reduce((a, x) => a + x.sets, 0), 2);
  out.forEach(x => { assert.equal(x.rx.sets, x.sets); if (x.rx.scheme === 'top') assert.equal(x.rx.back, Math.max(0, x.sets - 1)); });
});
test('press cap: a pull and a leg lift are never touched by the cap', () => {
  const ctx = gymCtx({ level: 'intermediate', injuries: ['shoulder'], zones: { shoulder: 'caution' } });
  const day = [item('bench_press', 4), item('incline_db_press', 4), item('db_shoulder_press', 4), item('seated_cable_row', 4), item('leg_press', 4)];
  const out = plan.doseForPain(day, ctx);
  assert.deepEqual(out.slice(3).map(x => x.sets), [4, 4]);
  assert.equal(out.slice(0, 3).reduce((a, x) => a + x.sets, 0), 8);
});
