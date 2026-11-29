import test from 'node:test';
import assert from 'node:assert/strict';
import { candidates, hasEquipment, exById } from '../app/js/domain/plan.js';

const base = { level: 'advanced', injuries: [] };
const gymNoBar = ['barbell', 'dumbbells', 'machines', 'cables', 'bench'];

test('gym implies a pull-up bar even when not ticked', () => {
  assert.ok(hasEquipment(exById('pull_up'), gymNoBar, 'gym'));
  assert.ok(!hasEquipment(exById('pull_up'), gymNoBar, 'home'));
  assert.ok(candidates('lats', { ...base, location: 'gym', equipment: new Set(gymNoBar) }).some(e => e.id === 'pull_up'));
  assert.ok(candidates('core', { ...base, location: 'gym', equipment: new Set(gymNoBar) }).some(e => e.id === 'hanging_leg_raise'));
});

test('home without a bar still excludes pull-ups', () => {
  assert.ok(!candidates('lats', { ...base, location: 'home', equipment: new Set(['dumbbells']) }).some(e => e.id === 'pull_up'));
});
