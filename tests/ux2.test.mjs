// Batch 13 / part 2: distinct days in a 5-day split, mild shoulder pain substitutes instead of deleting, busy-machine swaps keep a load,
// sane start weights, one text for sets x reps and the reserve, the weekly set target equals the plan.
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.addEventListener = () => {};
globalThis.document = { addEventListener() {}, visibilityState: 'visible' };
const store = {};
globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: k => { delete store[k]; } };
const plan = await import('../app/js/domain/plan.js');
const { splitById, DAY_TYPES } = await import('../app/js/data/splits.js');
const rx = await import('../app/js/domain/prescribe.js');
const { blockedFor } = await import('../app/js/domain/stress.js');
const { adviseLoad } = await import('../app/js/domain/suggest.js');
const { fresh, replace, load } = await import('../app/js/core/state.js');
const session = await import('../app/js/core/session.js');

const FULL = ['barbell', 'dumbbells', 'bench', 'pullup_bar', 'machines', 'cables'];
const week = (sid, goal, over = {}) => {
  const sp = splitById(sid);
  const ctx = { splitDays: sp.days, location: 'gym', level: 'intermediate', injuries: [], zones: {}, equipment: new Set(FULL), gym: null, minutes: 75, week: 1, exclude: new Set(), prefs: {}, subs: {}, rest: {}, ...over };
  return sp.days.map((dt, i) => ({ dt, plan: plan.buildDay(dt, ctx, goal, sp.days.slice(0, i).filter(d => d === dt).length) }));
};
const ids = d => d.plan.map(x => x.id);
const overlap = (a, b) => ids(a).filter(id => ids(b).includes(id)).length;
const setsOf = (days, muscle) => days.reduce((n, d) => n + d.plan.filter(x => x.muscle === muscle).reduce((a, x) => a + x.sets, 0), 0);

test('5-day Верх/Низ + Жими/Тяги/Ноги: Низ and Ноги, Верх and Жими do not repeat each other', () => {
  for (const goal of ['strength', 'gain']) {
    const w = week('ulppl', goal);
    const by = dt => w.find(d => d.dt === dt);
    assert.ok(overlap(by('lower'), by('legs')) <= 1, `${goal} lower/legs: ${overlap(by('lower'), by('legs'))}`);
    assert.ok(overlap(by('upper'), by('push')) <= 1, `${goal} upper/push: ${overlap(by('upper'), by('push'))}`);
    assert.notEqual(by('lower').plan[0].id, by('legs').plan[0].id, 'a different lead lift');
  }
});

test('5-day split keeps every major muscle at 8+ sets a week (chest 8+), also with a mild shoulder flag', () => {
  for (const inj of [[], ['shoulder']]) {
    const w = week('ulppl', 'strength', { injuries: inj });
    for (const m of ['chest', 'back', 'quads', 'hamstrings']) assert.ok(setsOf(w, m) >= 8, `${inj} ${m}: ${setsOf(w, m)}`);
    assert.ok(setsOf(w, 'glutes') >= 6, `${inj} glutes: ${setsOf(w, 'glutes')}`);   // squats and hinges train them too
    assert.ok(setsOf(w, 'chest') >= 8);
  }
});

test('a mild shoulder flag substitutes inside the pattern: a press stays a press, pulldown and plank stay', () => {
  const w = week('ulppl', 'strength', { injuries: ['shoulder'], zones: { shoulder: 'caution' } });
  const all = w.flatMap(ids);
  assert.ok(all.includes('landmine_press'), 'a vertical press stays (landmine)');
  assert.ok(all.includes('lat_pulldown'), 'the pulldown is not touched by a shoulder flag');
  assert.ok(w.filter(d => d.dt === 'lower' || d.dt === 'legs').flatMap(ids).includes('plank'), 'the plank stays');
  const upper = w.find(d => d.dt === 'upper');
  assert.ok(upper.plan.some(x => x.muscle === 'chest' && !['bench_press'].includes(x.id)), 'bench is replaced by another press, not dropped');
  for (const d of w) assert.ok(d.plan.length >= 5, d.dt);
});

test('amber and red shoulder zones still remove what loads the joint', () => {
  const w = week('ulppl', 'strength', { injuries: ['shoulder'], zones: { shoulder: 'red' } });
  for (const x of w.flatMap(d => d.plan)) assert.equal(blockedFor(plan.exById(x.id), 'shoulder', 'red'), null, x.id);
  assert.ok(!w.flatMap(ids).includes('overhead_press'));
});

test('swap «Тренажер зайнятий» keeps a loaded hip thrust: dumbbell hip thrust, never the bodyweight bridge', () => {
  const ctx = { location: 'gym', level: 'intermediate', injuries: [], equipment: new Set(FULL), gym: null, exclude: new Set(), prefs: {}, subs: {}, reason: 'busy' };
  const slot = { id: 'hip_thrust', muscle: 'glutes', history: [] };
  const alt = plan.swapCandidate(slot, { exercises: [slot] }, ctx);
  assert.equal(alt.id, 'db_hip_thrust');
  assert.notEqual(plan.swapCandidate(slot, { exercises: [slot] }, { ...ctx, reason: 'pain' })?.id, 'db_hip_thrust');
  // the stand-in never shows up in plans or pickers
  for (const m of ['glutes']) assert.ok(!plan.candidates(m, { ...ctx, reason: undefined }).some(e => e.id === 'db_hip_thrust'));
});

test('lateral raise starts at a sane weight for a 5-year lifter, and a beginner stays light', () => {
  const o = { plannedReps: '8–12', gender: 'male', zones: { shoulder: 'caution' } };
  const mid = adviseLoad({ ex: plan.exById('db_lateral_raise'), level: 'intermediate', equip: { bw: 80 }, ...o });
  assert.ok(mid.kg >= 7.5, `intermediate ${mid.kg}`);
  const beg = adviseLoad({ ex: plan.exById('db_lateral_raise'), level: 'beginner', gender: 'female', plannedReps: '12–15', equip: { bw: 58 } });
  assert.ok(beg.kg <= 5, `beginner ${beg.kg}`);
});

test('bench 110x5 carries over to the substitute press with a sensible start', () => {
  const seeds = { bench_press: { w: 110, r: 5, stale: false } };
  const common = { history: [], seeds, gender: 'male', level: 'intermediate', equip: { bw: 80 }, plannedReps: '5–8' };
  const machine = adviseLoad({ ex: plan.exById('chest_press_machine'), ...common });
  const dumb = adviseLoad({ ex: plan.exById('neutral_grip_db_press'), ...common });
  assert.ok(machine.kg >= 70 && machine.kg <= 110, `machine ${machine.kg}`);
  assert.ok(dumb.kg >= 27.5 && dumb.kg <= 40, `dumbbell ${dumb.kg}`);
});

test('one text for sets x reps and the reserve', () => {
  const x = { sets: 3, reps: 8, rx: { range: [5, 8], row: 'compound', rir: [2, 2] } };
  assert.equal(rx.setsRepsOf(x), '3×5–8');
  assert.equal(rx.repsOf({ sets: 2, reps: 30, rx: { range: [30, 45], row: 'hold' } }), '30');
  assert.equal(rx.repsOf({ sets: 4, reps: 10 }), '10');
  assert.equal(rx.reserveText({ rir: [2, 2] }), 'ще 2 в запасі');
  assert.equal(rx.reserveText({ rir: [1, 2] }), 'ще 1–2 в запасі');
  assert.ok(!/запас \d/.test(rx.prescriptionLine({ sets: 3, reps: 8, rx: { range: [8, 10], rir: [2, 2] } })));
});

test('the weekly set target and the plan reveal read the real plan', () => {
  const st = fresh();
  st.profile = { goal: 'strength', level: 'intermediate', location: 'gym', days: 5, injuries: [], equipment: FULL };
  st.settings.split = 'ulppl'; st.settings.location = 'gym'; st.settings.days = 5; st.settings.minutes = 75;
  replace(st);
  const wk = session.splitWeek('gym');
  assert.equal(wk.length, 5);
  assert.equal(session.weekPlanSets('gym'), wk.reduce((a, d) => a + d.sets, 0));
  for (const d of wk) { assert.equal(d.sets, d.exercises.reduce((a, x) => a + x.sets, 0)); assert.equal(d.minutes, plan.estMinutes(d.exercises, load().settings)); }
  // the day shown on Home today is the same list as the first day of the week
  assert.deepEqual(session.planPreview('gym').exercises.map(x => x.id), wk[0].exercises.map(x => x.id));
  assert.ok(wk.every(d => DAY_TYPES[d.dayType]));
});
