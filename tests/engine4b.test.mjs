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
const rxOf = (id, goal = 'gain', level = 'intermediate', anchor = false) => prescribe(plan.exById(id), { goal, level, anchor });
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

// ---------- F12: warm-up to 80-85 % in steps of at most 20 % ----------
const { heavyRamp, warmupFor, RAMP_MAX } = await import('../app/js/domain/barbell.js');
test('F12 ramp property: 2-5 sets, bar first, steps <= 20 % of the work load (one plate step of slack), last set 80 % (85 % at 5 reps or fewer)', () => {
  let seed = 7; const rnd = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
  for (let i = 0; i < 600; i++) {
    const bar = rnd() < 0.5 ? 15 : 20, inc = [2.5, 5][Math.floor(rnd() * 2)];
    const W = bar + 12.5 + Math.round(rnd() * 300 / inc) * inc, reps = 1 + Math.floor(rnd() * 12);
    const r = heavyRamp(W, { bar, inc, reps });
    assert.ok(r && r.length >= 2 && r.length <= RAMP_MAX, `${W} x ${reps}: ${JSON.stringify(r)}`);
    assert.equal(r[0].w, bar, 'starts with the empty bar');
    r.slice(2).forEach((s, k) => assert.ok(s.w - r[k + 1].w <= 0.2 * W + inc + 1e-9, `step ${W}: ${JSON.stringify(r)}`));
    assert.ok(r[1].w - bar <= 0.35 * W + inc + 1e-9, `bar to first step ${W}: ${JSON.stringify(r)}`);
    const want = (reps <= 5 ? 0.85 : 0.8) * W;
    assert.ok(r.at(-1).w >= want - inc - 1e-9 && r.at(-1).w <= W - inc + 1e-9, `last set ${W} x ${reps}: ${JSON.stringify(r)}`);
    r.forEach((s, k) => k && assert.ok(s.w > r[k - 1].w));
  }
});
test('F12: the coach examples - squat 100 and deadlift 200 get a whole ramp, no jump of 35 % or 110 -> 170', () => {
  assert.deepEqual(heavyRamp(100, { reps: 8 }).map(s => s.w), [20, 40, 60, 80]);
  assert.deepEqual(heavyRamp(200, { reps: 5 }).map(s => s.w), [20, 90, 130, 170]);
  const rx = rxOf('deadlift', 'strength', 'advanced', true);
  const r = warmupFor('deadlift', 200, 'barbell', null, rx);
  assert.ok(r.length >= 3 && r.at(-1).w >= 170, JSON.stringify(r));
  const sq = warmupFor('squat', 160, 'barbell', null, rxOf('squat', 'gain', 'advanced', true));
  assert.ok(sq[0].w === 20 && sq.length >= 3 && sq.at(-1).w >= 125, JSON.stringify(sq));
});
test('F12: machine and dumbbell lifts, and the frozen A4 plan, keep their old warm-up', () => {
  const rx = rxOf('leg_press', 'gain', 'intermediate');
  assert.ok(warmupFor('leg_press', 200, 'machine', null, rx).length <= 2);
  const legacy = { ...rxOf('bench_press', 'gain', 'beginner'), legacy: true };
  assert.ok(warmupFor('bench_press', 60, 'barbell', null, legacy).length <= 2);
});
