import test from 'node:test';
import assert from 'node:assert/strict';
import { splitChoices, SPLITS, splitFits } from '../app/js/data/splits.js';

test('B9 #3: every day count has a recommended split that fits, up to 2 fitting alternatives, and the rest is complete', () => {
  for (const days of [1, 2, 3, 4, 5, 6]) {
    for (const level of ['beginner', 'intermediate', 'advanced', 'returning']) {
      const { rec, alt, rest } = splitChoices(days, level);
      assert.ok(splitFits(rec, days), `${days}/${level}: recommendation fits the days`);
      assert.ok(alt.length <= 2 && alt.every(sp => splitFits(sp, days)), `${days}/${level}: alternatives fit`);
      const ids = [rec, ...alt, ...rest].map(sp => sp.id);
      assert.equal(new Set(ids).size, SPLITS.length, 'no split lost or duplicated');
    }
  }
});
test('B9 #3: beginners get Full Body ×3 for 3 days, lifters get PPL', () => {
  assert.equal(splitChoices(3, 'beginner').rec.id, 'fb3');
  assert.equal(splitChoices(3, 'advanced').rec.id, 'fb3');   // Batch A (coach audit C.4 #14): PPL once a week per muscle is no longer the 3-day recommendation
});
