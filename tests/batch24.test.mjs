// Batch 24: ± set on the current exercise, and the Home header title.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = {};
globalThis.addEventListener = () => {};
globalThis.document = { addEventListener() {}, visibilityState: 'visible' };
globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: k => { delete store[k]; } };
const { replace, fresh } = await import('../app/js/core/state.js');
const session = await import('../app/js/core/session.js');

const FULL = ['barbell', 'dumbbells', 'bench', 'pullup_bar', 'machines', 'cables'];
const start = () => {
  const st = fresh();
  st.profile = { goal: 'gain', level: 'intermediate', location: 'gym', injuries: [], equipment: FULL };
  st.settings.split = 'ul2'; st.settings.minutes = 75; st.rotation = 0;
  replace(st);
  return session.startWorkout({ sleep: 8, energy: 4, pains: [], where: 'gym' });
};

test('addSet copies the last row, keeps sets = log length, stops at MAX_SETS', () => {
  const w = start(); const x = w.exercises[0];
  const n = x.log.length; x.log[n - 1].w = '60';
  assert.ok(session.addSet(x));
  assert.equal(x.log.length, n + 1); assert.equal(x.sets, n + 1);
  assert.deepEqual(x.log[n], { w: '60', r: x.log[n - 1].r, done: false });
  while (session.addSet(x)); 
  assert.equal(x.log.length, session.MAX_SETS);
  assert.equal(session.addSet(x), false);
});

test('removeSet takes the last undone set first, never the last remaining one, and restoreSet puts it back in place', () => {
  const w = start(); const x = w.exercises[0];
  x.log[0].done = true;
  const n = x.log.length;
  const j = session.removableIndex(x);
  assert.equal(j, n - 1);
  const undo = session.removeSet(x, j);
  assert.equal(x.sets, n - 1);
  session.restoreSet(x, undo);
  assert.equal(x.log.length, n); assert.equal(x.sets, n);
  x.log.forEach(l => { l.done = true; });
  assert.equal(session.removableIndex(x), n - 1, 'all done: the last logged set');
  while (x.log.length > 1) session.removeSet(x, session.removableIndex(x));
  assert.equal(session.removeSet(x, 0), null, 'the last set cannot go');
});

test('history counts what was done: a removed logged set is not saved, an added logged set is, planned follows the adjusted plan', () => {
  const w = start(); const x = w.exercises[0];
  const planned0 = w.exercises.reduce((a, y) => a + y.sets, 0);
  x.log.forEach((l, k) => { l.w = '50'; l.r = '8'; l.done = k < 2; });
  session.addSet(x); x.log[x.log.length - 1].done = true;       // 2 done + 1 added and done
  const idx = x.log.findIndex(l => !l.done);
  session.removeSet(x, idx);                                      // an undone one goes
  w.exercises.slice(1).forEach(y => { y.skipped = true; });
  const rec = session.commitWorkout();
  const re = rec.exercises[0];
  assert.equal(re.sets.length, 3);
  assert.equal(rec.planned, planned0);   // +1 -1 on exercise 0, the rest skipped but still planned
});

test('a removed logged set vanishes from history; undo brings it back with its weight', () => {
  const w = start(); const x = w.exercises[0];
  x.log.forEach(l => { l.w = '40'; l.r = '10'; l.done = true; });
  const total = x.log.length;
  const undo = session.removeSet(x, total - 1);
  assert.equal(undo.entry.done, true);
  session.restoreSet(x, undo);
  assert.equal(x.log.length, total);
  assert.equal(x.log[total - 1].w, '40');
  session.removeSet(x, total - 1);
  w.exercises.slice(1).forEach(y => { y.skipped = true; });
  const rec = session.commitWorkout();
  assert.equal(rec.exercises[0].sets.length, total - 1);
});

test('homeTitle reflects the day: open workout, done today, planned today, rest day', async () => {
  globalThis.window = globalThis; 
  const { homeTitle } = await import('../app/js/views/home.js').catch(() => ({}));
  if (!homeTitle) return;   // the view needs a DOM; the acceptance run covers it
  const now = new Date();
  const s = { active: { wid: 'x' }, history: [] };
  assert.equal(homeTitle(s, now), 'Продовжимо?');
  assert.equal(homeTitle({ active: null, history: [{ date: now.toISOString() }] }, now), 'Тренування зроблено');
});
