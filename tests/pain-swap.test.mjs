// Batch 19: a «Болить» swap never raises the stress on a region the original touches.
import test from 'node:test';
import assert from 'node:assert/strict';
import { EXERCISES, swapCandidate, exById } from '../app/js/domain/plan.js';
import { REGIONS, riskOn } from '../app/js/domain/stress.js';

const GYM = { location: 'gym', level: 'advanced', injuries: [], equipment: new Set(['barbell', 'dumbbells', 'bench', 'machines', 'cables', 'bar', 'bands', 'rack']), gym: null, exclude: new Set(), reason: 'pain' };
const HOME = { location: 'home', level: 'beginner', injuries: [], equipment: new Set(['dumbbells']), gym: null, exclude: new Set(), reason: 'pain' };

for (const [name, ctx] of [['gym advanced', GYM], ['home beginner dumbbells', HOME], ['gym beginner', { ...GYM, level: 'beginner' }]]) {
  test(`pain swap sweep (${name}): every exercise x region, stand-in stress <= original`, () => {
    let swaps = 0;
    for (const e of EXERCISES) {
      const slot = { id: e.id, muscle: e.muscle, history: [e.id] };
      const alt = swapCandidate(slot, { exercises: [slot] }, ctx);
      if (!alt) continue;
      swaps++;
      for (const r of REGIONS) {
        const o = riskOn(e, r);
        if (o > 0) assert.ok(riskOn(alt, r) <= o, `${e.id} -> ${alt.id} raises ${r}: ${o} -> ${riskOn(alt, r)}`);
      }
    }
    assert.ok(swaps > 10);
  });
}

test('seated dumbbell press with shoulder pain does not become a standing barbell press', () => {
  const slot = { id: 'db_shoulder_press', muscle: 'shoulders', history: ['db_shoulder_press'] };
  const alt = swapCandidate(slot, { exercises: [slot] }, GYM);
  assert.ok(alt && alt.id !== 'overhead_press');
  assert.ok(riskOn(alt, 'shoulder') <= riskOn(exById('db_shoulder_press'), 'shoulder'));
});
