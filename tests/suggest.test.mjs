import test from 'node:test';
import assert from 'node:assert/strict';
import { minWeight, suggestWeight, adviseLoad, adjustAfterFeedback, lastSession, targetReps, isCompound } from '../app/js/domain/suggest.js';

const bench = { id: 'bench_press', equip: 'barbell', secondary: ['triceps', 'shoulders'] };
const curl = { id: 'curl', equip: 'dumbbell', secondary: [] };
const pushup = { id: 'pushup', equip: 'none', bw: true, secondary: [] };
const sess = (w, rs) => ({ w, sets: rs.map(r => ({ w, r })) });

// Batch A (coach audit C.4 #4): suggestions snap to loadable steps even without a saved equipment config (default dumbbell step 2,5), so the old +1 kg isolation step became the next real dumbbell.
test('F1: all reps hit → +2.5 kg barbell, next loadable dumbbell for isolation', () => {
  assert.deepEqual(suggestWeight({ ex: bench, last: sess(40, [10, 10, 10, 10]), plannedReps: 10 }), { kg: 42.5, kind: 'up', from: 40 });
  assert.equal(suggestWeight({ ex: curl, last: sess(10, [12, 12, 12]), plannedReps: 12 }).kg, 12.5);
  // the real dumbbell rack: 24 per hand with a 2 kg step goes to 26, never 26,5
  assert.equal(suggestWeight({ ex: { ...curl, id: 'incline_db_press', secondary: ['shoulders', 'triceps'] }, last: sess(24, [10, 10, 10, 10]), plannedReps: 10, eq: { bar: 20, plate: 1.25, dbStep: 2, dbMax: 40, stackStep: 5 } }).kg, 26);
});
test('F1: missed reps → hold', () => {
  assert.deepEqual(suggestWeight({ ex: bench, last: sess(40, [10, 10, 8, 7]), plannedReps: 10 }), { kg: 40, kind: 'hold', from: 40 });
});
test('F1: energy ≤ 2 → −10 % (rounded to 2.5), beats progression', () => {
  assert.deepEqual(suggestWeight({ ex: bench, last: sess(40, [10, 10, 10]), plannedReps: 10, energy: 2 }), { kg: 35, kind: 'down', from: 40 });
  assert.equal(suggestWeight({ ex: bench, last: sess(40, [10, 10, 10]), plannedReps: 10, energy: 3 }).kind, 'up');
});
test('F1: rep ranges use the upper bound; no history or bodyweight → null', () => {
  assert.equal(targetReps('8–10'), 10);
  assert.equal(suggestWeight({ ex: bench, last: sess(40, [9, 9]), plannedReps: '8-10' }).kind, 'hold');
  assert.equal(suggestWeight({ ex: bench, last: null, plannedReps: 10 }), null);
  assert.equal(suggestWeight({ ex: pushup, last: sess(0, [10]), plannedReps: 10 }), null);
});
// Engine phase 2: the flat 20 / 6 / 15 kg starts are replaced by the cold-start prior (tests/loads.test.mjs has the full table).
test('F2: starting weights come from the prior and never fall under the lightest load', () => {
  const dbCurl = { id: 'db_curl', equip: 'dumbbell', secondary: [] };
  const a = adviseLoad({ ex: { ...bench, id: 'bench_press' }, plannedReps: 10 });
  assert.ok(a.kg >= 20 && a.kind !== 'hint', 'bench: at least the bar');
  assert.equal(adviseLoad({ ex: dbCurl, plannedReps: 10 }).kg, 5);
  assert.equal(adviseLoad({ ex: pushup, plannedReps: 10 }), null);
});
test('F2: Легко / Якраз / Важко adjust remaining sets', () => {
  assert.equal(adjustAfterFeedback(20, 'easy', bench), 22.5);
  assert.equal(adjustAfterFeedback(20, 'ok', bench), 20);
  assert.equal(adjustAfterFeedback(30, 'hard', bench), 27.5);
  assert.equal(adjustAfterFeedback(6, 'hard', curl), 5);
  assert.equal(adjustAfterFeedback(1, 'hard', bench), 20);
  assert.equal(adjustAfterFeedback('', 'easy', bench), null);
});
test('lastSession picks the latest non-skipped session', () => {
  const history = [
    { date: '2026-01-01', exercises: [{ id: 'a', sets: [{ w: 30, r: 10 }] }] },
    { date: '2026-02-01', exercises: [{ id: 'a', skipped: true, sets: [] }] },
    { date: '2026-01-15', exercises: [{ id: 'a', sets: [{ w: 35, r: 10 }, { w: 40, r: 8 }] }] },
  ];
  assert.equal(lastSession(history, 'a').w, 40);
  assert.equal(lastSession(history, 'zzz'), null);
  assert.ok(isCompound(bench) && !isCompound(curl));
});
test('floors: never 0 kg for loaded equipment (bar 20, others 2,5)', () => {
  const machine = { equip: 'machine', secondary: ['triceps', 'shoulders'] };
  assert.equal(minWeight(bench), 20);
  assert.equal(adjustAfterFeedback(20, 'hard', bench), 20);
  assert.equal(adjustAfterFeedback(2.5, 'hard', machine), 2.5);
  assert.equal(adjustAfterFeedback(1, 'hard', curl), 2.5);
  assert.equal(suggestWeight({ ex: machine, last: sess(5, [10]), plannedReps: 10, energy: 1 }).kg, 5 * 0.9 < 2.5 ? 2.5 : 5);
  // A stack starts at its first pin (5 kg by default), not at 2,5 kg: that weight does not exist on a machine.
  assert.equal(suggestWeight({ ex: machine, last: sess(2.5, [10]), plannedReps: 10, energy: 1 }).kg, 5);
  assert.equal(suggestWeight({ ex: bench, last: sess(20, [10]), plannedReps: 10, energy: 1 }).kg, 20);
});

test('Engine phase 2: machines and cables get a real start on the pin step (was a ~15 kg hint)', () => {
  const lp = adviseLoad({ ex: { id: 'leg_press', equip: 'machine', secondary: [] }, plannedReps: 10 });
  const pd = adviseLoad({ ex: { id: 'cable_pushdown', equip: 'cable', secondary: [] }, plannedReps: 10 });
  assert.equal(lp.kind, 'cold'); assert.equal(lp.kg % 5, 0); assert.ok(lp.kg >= 5);
  assert.equal(pd.kind, 'cold'); assert.equal(pd.kg % 5, 0);
  assert.equal(adviseLoad({ ex: pushup, plannedReps: 10 }), null);
});
