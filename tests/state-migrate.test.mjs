import test from 'node:test';
import assert from 'node:assert/strict';
import { migrate, fresh } from '../app/js/core/state.js';

test('v3 → v6 (migrate always lands on the current version): new fields default, old data intact', () => {
  const v3 = { ...fresh(), v: 3, settings: { days: 3, split: 'ppl', restSec: 90, location: 'gym' }, history: [{ wid: 'a' }], painful: { x: '2026' }, disliked: { y: 'd' }, lastWeights: { z: { w: 1 } } };
  delete v3.planEdits; delete v3.gym;
  const s = migrate(v3);
  assert.equal(s.v, 6); assert.equal(s.settings.weekdays, null); assert.deepEqual(s.planEdits, {}); assert.equal(s.gym, null);
  assert.equal(s.history.length, 1); assert.deepEqual(s.painful, { x: '2026' }); assert.equal(s.settings.split, 'ppl');
  assert.deepEqual(migrate(JSON.parse(JSON.stringify(s))), s); // idempotent
});

test('v4 sanitising drops junk', () => {
  const s = migrate({ ...fresh(), settings: { weekdays: [5, 1, 1, 9, 'x', 0] }, gym: ['leg_press', 3, 'pec_deck', 'leg_press', 'nope'],
    planEdits: { push: { add: ['a', 1], remove: 'no', sets: { a: { sets: 5, reps: -2 }, b: 'junk', c: { sets: 0 } } }, bad: 7 } });
  assert.deepEqual(s.settings.weekdays, [1, 5]);
  assert.deepEqual(s.gym, ['leg_press', 'pec_deck']);
  assert.deepEqual(s.planEdits.push, { add: ['a'], remove: [], sets: { a: { sets: 5 } } });
  assert.deepEqual(s.planEdits.bad, { add: [], remove: [], sets: {} });
  assert.equal(migrate({ ...fresh(), gym: 'x', settings: { weekdays: [] } }).gym, null);
});

test('old v4 state (no reminderTime, no dismissed) gets defaults and stays idempotent', () => {
  const old = { ...fresh(), settings: { days: 3, split: 'ppl', restSec: 90, location: 'gym', weekdays: [2] } };
  delete old.dismissed;
  const s = migrate(old);
  assert.equal(s.settings.reminderTime, '18:00'); assert.deepEqual(s.dismissed, {}); assert.deepEqual(s.settings.weekdays, [2]);
  assert.deepEqual(migrate(JSON.parse(JSON.stringify(s))), s);
});
