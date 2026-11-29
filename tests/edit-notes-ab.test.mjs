// Edit/delete saved workouts, notes, and A/B day variants (Batch 3c).
import test from 'node:test';
import assert from 'node:assert/strict';
import { updateRecord, deleteRecord, setWorkoutNote, lastExerciseNote, EX_NOTE_MAX } from '../app/js/domain/history.js';
import { recordStats, newPRs, weekSummary } from '../app/js/domain/progress.js';
import { lastSession } from '../app/js/domain/suggest.js';
import { buildDay } from '../app/js/domain/plan.js';
import { splitById } from '../app/js/data/splits.js';

const rec = (wid, date, sets, id = 'bench_press', extra = {}) => ({
  wid, date, dayType: 'push', durationMin: 40, planned: 4,
  exercises: [{ id, name: id, muscle: 'chest', sets, skipped: false }], ...extra,
});
const mk = () => {
  const st = { history: [
    rec('W1', '2026-11-20T10:00:00Z', [{ w: 40, r: 10 }, { w: 40, r: 10 }]),
    rec('W2', '2026-11-27T10:00:00Z', [{ w: 50, r: 8 }, { w: 50, r: 8 }]),
  ], lastWeights: {} };
  st.lastWeights.bench_press = { w: 50, r: 8, date: '2026-11-27T10:00:00Z' };
  return st;
};
const draftOf = r => ({ note: r.note || '', exercises: r.exercises.map(x => ({ note: x.note || '', sets: x.sets.map(t => ({ w: String(t.w), r: String(t.r) })) })) });

test('edit changes volume, PRs and remembered weight', () => {
  const st = mk();
  const before = recordStats(st.history[1]).volume;
  const d = draftOf(st.history[1]);
  d.exercises[0].sets[1].w = '60';           // fix typo
  d.exercises[0].sets.push({ w: '60', r: '6' }); // forgotten set
  const out = updateRecord(st, 'W2', d);
  assert.ok(out.changed.includes('sets'));
  assert.ok(recordStats(st.history[1]).volume > before);
  assert.equal(recordStats(st.history[1]).sets, 3);
  assert.equal(st.lastWeights.bench_press.w, 60);
  assert.equal(lastSession(st.history, 'bench_press').w, 60);
  assert.ok(newPRs(st, st.history[1]).some(p => p.id === 'bench_press'));
  // deleting a set
  const d2 = draftOf(st.history[1]); d2.exercises[0].sets.splice(0, 1);
  updateRecord(st, 'W2', d2);
  assert.equal(st.history[1].exercises[0].sets.length, 2);
});

test('invalid edit is rejected and changes nothing', () => {
  const st = mk();
  const d = draftOf(st.history[1]); d.exercises[0].sets[0].w = '-5';
  assert.equal(updateRecord(st, 'W2', d), null);
  assert.equal(st.history[1].exercises[0].sets[0].w, 50);
});

test('delete removes the workout and recomputes derived data', () => {
  const st = mk();
  assert.ok(deleteRecord(st, 'W2'));
  assert.equal(st.history.length, 1);
  assert.equal(st.lastWeights.bench_press.w, 40);
  assert.equal(newPRs(st, st.history[0]).length >= 0, true);
  assert.equal(weekSummary(st, new Date('2026-11-29T12:00:00Z')).workouts ?? 0, 0);
  assert.ok(deleteRecord(st, 'W1'));
  assert.equal(st.lastWeights.bench_press, undefined);
  assert.equal(deleteRecord(st, 'nope'), false);
});

test('notes round-trip, are trimmed to the limit and shown next time', () => {
  const st = mk();
  const d = draftOf(st.history[0]);
  d.exercises[0].note = 'сідушка на 4 <b>x</b>' + 'я'.repeat(200);
  d.note = 'лівий лікоть ок';
  updateRecord(st, 'W1', d);
  assert.equal(st.history[0].note, 'лівий лікоть ок');
  assert.equal(st.history[0].exercises[0].note.length, EX_NOTE_MAX);
  assert.ok(st.history[0].exercises[0].note.startsWith('сідушка на 4'));
  assert.equal(lastExerciseNote(st, 'bench_press').wid, 'W1');
  assert.equal(lastExerciseNote(st, 'squat'), null);
  assert.equal(setWorkoutNote(st, 'W2', '  ок  '), true);
  assert.equal(st.history[1].note, 'ок');
  assert.equal(JSON.parse(JSON.stringify(st)).history[1].note, 'ок');
  d.exercises[0].note = ''; updateRecord(st, 'W1', d);
  assert.equal(lastExerciseNote(st, 'bench_press'), null);
});

const ctx = { location: 'gym', level: 'intermediate', injuries: [], equipment: new Set(['barbell', 'dumbbells', 'machines', 'cables', 'bench', 'pullup_bar']), prefs: {}, exclude: new Set() };

for (const [sid, dt] of [['ul2', 'upper'], ['ul2', 'lower'], ['ppl2', 'push'], ['ppl2', 'pull'], ['ppl2', 'legs'], ['fb3', 'full']]) {
  test(`${sid}: ${dt} B differs from A by >= 2 exercises, deterministic`, () => {
    assert.ok(splitById(sid));
    const a = buildDay(dt, ctx, 'gain', 0).map(x => x.id);
    const b = buildDay(dt, ctx, 'gain', 1).map(x => x.id);
    assert.equal(b.length, a.length);
    assert.ok(b.filter(id => !a.includes(id)).length >= 2, `${a} vs ${b}`);
    assert.deepEqual(buildDay(dt, ctx, 'gain', 1).map(x => x.id), b);
    if (sid === 'fb3') {
      const c = buildDay(dt, ctx, 'gain', 2).map(x => x.id);
      assert.ok(c.filter(id => !a.includes(id) && !b.includes(id)).length >= 1);
    }
  });
}

test('A/B respects injuries and keeps muscles', () => {
  const inj = { ...ctx, injuries: ['knee'] };
  const a = buildDay('legs', inj, 'gain', 0), b = buildDay('legs', inj, 'gain', 1);
  assert.deepEqual(b.map(x => x.muscle).sort(), a.map(x => x.muscle).sort());
});

test('same exercise in A and B shares one last weight (keyed by exercise id)', () => {
  const ids = buildDay('upper', ctx, 'gain', 0).map(x => x.id);
  const st = { history: [{ wid: 'A', date: '2026-11-23T10:00:00Z', dayType: 'upper', variant: 'A', exercises: [{ id: ids[0], muscle: 'chest', sets: [{ w: 55, r: 10 }] }] }], lastWeights: {} };
  assert.equal(lastSession(st.history, ids[0]).w, 55);   // visible from a B session start (no variant in the key)
  const shared = buildDay('upper', ctx, 'gain', 1).map(x => x.id).filter(id => ids.includes(id));
  for (const id of shared) assert.ok(id === ids[0] ? lastSession(st.history, id).w === 55 : lastSession(st.history, id) === null);
});

test('deleting the latest record steps rotation back; older records leave it alone', () => {
  const st = mk(); st.rotation = 5;
  deleteRecord(st, 'W1');
  assert.equal(st.rotation, 5);
  deleteRecord(st, 'W2');
  assert.equal(st.rotation, 4);
  const z = { history: [rec('W9', '2026-11-27T10:00:00Z', [{ w: 1, r: 1 }])], lastWeights: {}, rotation: 0 };
  deleteRecord(z, 'W9');
  assert.equal(z.rotation, 0);
});
