import test from 'node:test';
import assert from 'node:assert/strict';
import { SWAP_REASONS } from '../app/js/data/labels.js';
import { reasonsFor, recordSwap, acceptSub, clearSub } from '../app/js/domain/swapmemory.js';
import { buildDay, exById } from '../app/js/domain/plan.js';

const ids = (ex, where) => reasonsFor(SWAP_REASONS, ex, where).map(r => r.id);

test('gym-only swap reasons are hidden for bodyweight and home exercises', () => {
  const bw = exById('push_up') || { equip: 'bodyweight' };
  assert.ok(!ids(bw, 'gym').includes('busy'));
  assert.ok(!ids(bw, 'gym').includes('no_equipment'));
  assert.deepEqual(ids(exById('bench_press'), 'home'), ['pain', 'dislike']);
  assert.deepEqual(ids(exById('bench_press'), 'gym'), ['pain', 'busy', 'no_equipment', 'dislike']);
});

test('same swap in two different workouts triggers the offer; same workout does not', () => {
  const s = {};
  assert.equal(recordSwap(s, 'bench_press', 'chest_press_machine', 'W1'), false);
  assert.equal(recordSwap(s, 'bench_press', 'chest_press_machine', 'W1'), false);
  assert.equal(recordSwap(s, 'bench_press', 'chest_press_machine', 'W2'), true);
});

test('accepted substitution is used in the plan and can be cleared', () => {
  const s = {};
  const ctx = { location: 'gym', level: 'advanced', injuries: [], equipment: new Set(['barbell', 'dumbbells', 'bench', 'machines', 'cables']) };
  const base = buildDay('push', ctx, 'gain');
  const chest = base.find(x => x.muscle === 'chest').id;
  const to = 'chest_press_machine';
  assert.notEqual(chest, to);
  acceptSub(s, chest, to);
  const withSub = buildDay('push', { ...ctx, subs: s.subs }, 'gain');
  assert.equal(withSub.find(x => x.muscle === 'chest').id, to);
  assert.equal(recordSwap(s, chest, to, 'W9'), false);
  clearSub(s, chest);
  assert.equal(buildDay('push', { ...ctx, subs: s.subs }, 'gain').find(x => x.muscle === 'chest').id, chest);
});
