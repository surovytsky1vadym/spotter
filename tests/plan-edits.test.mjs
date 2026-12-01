import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildDay, buildDayEdited, applyPlanEdits, sanitizeEdits, exById, EXERCISES } from '../app/js/domain/plan.js';

const ctx = (o = {}) => ({ location: 'gym', level: 'intermediate', injuries: [], equipment: ['barbell', 'dumbbells', 'machines', 'cables', 'bench', 'pullup_bar'], prefs: {}, exclude: new Set(), ...o });
const base = c => buildDay('push', c, 'gain', 0);
const ids = p => p.map(x => x.id);

test('no edits: output is identical to buildDay', () => {
  const c = ctx();
  const b = base(c);
  assert.equal(JSON.stringify(buildDayEdited('push', c, 'gain', 0, {})), JSON.stringify(b));
  assert.equal(JSON.stringify(buildDayEdited('push', c, 'gain', 0, null)), JSON.stringify(b));
  assert.equal(JSON.stringify(buildDayEdited('push', c, 'gain', 0, { push: { add: [], remove: [], sets: {} } })), JSON.stringify(b));
  assert.equal(JSON.stringify(buildDayEdited('push', c, 'gain', 0, { pull: { remove: [b[0].id] } })), JSON.stringify(b));
});

test('remove drops the exercise', () => {
  const c = ctx(); const b = base(c);
  const out = buildDayEdited('push', c, 'gain', 0, { push: { remove: [b[1].id] } });
  assert.deepEqual(ids(out), ids(b).filter(id => id !== b[1].id));
});

test('add appends an allowed exercise with default sets and reps', () => {
  const c = ctx(); const b = base(c);
  const extra = EXERCISES.find(e => e.muscle === 'biceps' && !ids(b).includes(e.id) && e.level <= 3 && (e.equip === 'dumbbell'));
  const out = buildDayEdited('push', c, 'gain', 0, { push: { add: [extra.id] } });
  assert.equal(out.length, b.length + 1);
  const last = out.at(-1);   // Batch A: an isolation exercise gets its class defaults (gain: 3 × 10–15, prefilled 15), with its prescription
  assert.deepEqual({ id: last.id, muscle: last.muscle, sets: last.sets, reps: last.reps }, { id: extra.id, muscle: 'biceps', sets: 3, reps: 15 });
  assert.deepEqual([last.rx.row, last.rx.rest, last.rx.range, last.rx.rir], ['iso', 75, [10, 15], [0, 2]]);   // the full prescription, not only sets x reps
});

test('sets and reps override, clamped to 1-6 and 1-30', () => {
  const c = ctx(); const b = base(c);
  const out = buildDayEdited('push', c, 'gain', 0, { push: { sets: { [b[0].id]: { sets: 6, reps: 8 }, [b[1].id]: { sets: 99, reps: 99 }, [b[2].id]: { sets: 0, reps: -3 } } } });
  assert.deepEqual([out[0].sets, out[0].reps], [6, 8]);
  assert.deepEqual([out[1].sets, out[1].reps], [6, 30]);
  assert.deepEqual([out[2].sets, out[2].reps], [b[2].sets, b[2].reps]);
});

test('blocked add is skipped: missing equipment, injury, painful', () => {
  const noBar = ctx({ equipment: ['dumbbells'] });
  const b = base(noBar);
  const bb = EXERCISES.find(e => e.equip === 'barbell' && e.muscle === 'biceps');
  assert.deepEqual(ids(buildDayEdited('push', noBar, 'gain', 0, { push: { add: [bb.id] } })), ids(b));
  const hurt = ctx({ injuries: ['elbow'] });
  const dips = EXERCISES.find(e => /dips?/.test(e.id));
  if (dips) assert.ok(!ids(buildDayEdited('push', hurt, 'gain', 0, { push: { add: [dips.id] } })).includes(dips.id));
  const free = EXERCISES.find(e => e.muscle === 'triceps' && !ids(base(ctx())).includes(e.id) && e.level <= 3 && e.equip === 'dumbbell');
  const pain = ctx({ exclude: new Set([free.id]) });
  assert.ok(!ids(buildDayEdited('push', pain, 'gain', 0, { push: { add: [free.id] } })).includes(free.id));
});

test('unknown exercise ids are ignored', () => {
  const c = ctx(); const b = base(c);
  const e = { add: ['nope'], remove: ['nope2'], sets: { nope3: { sets: 5 } } };
  assert.equal(JSON.stringify(buildDayEdited('push', c, 'gain', 0, { push: e })), JSON.stringify(b));
  assert.deepEqual(sanitizeEdits(e), { add: [], remove: [], sets: {} });
});

test('timed exercises keep their seconds; reps override ignored', () => {
  const t = EXERCISES.find(e => e.id === 'plank');
  const out = applyPlanEdits([{ id: 'plank', muscle: 'core', sets: 4, reps: 30 }], { sets: { plank: { sets: 2, reps: 5 } } }, ctx(), 'gain');
  assert.deepEqual([out[0].sets, out[0].reps], [2, 30]);
  assert.ok(t && exById('plank'));
});
