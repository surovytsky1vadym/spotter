// General warm-up / cool-down: chosen by day type, never loads an injured area (body-map areas).
import test from 'node:test';
import assert from 'node:assert/strict';
import { generalWarmup, coolDown, regionOf } from '../app/js/domain/warmup.js';
import { DAY_TYPES } from '../app/js/data/splits.js';
import { AREAS } from '../app/js/data/labels.js';

test('region by day type', () => {
  for (const d of ['push', 'pull', 'upper', 'chest', 'back', 'delts', 'arms', 'chest_back', 'arms_delts']) assert.equal(regionOf(d), 'upper', d);
  for (const d of ['legs', 'lower']) assert.equal(regionOf(d), 'lower', d);
  for (const d of ['full', 'push_full', 'pull_full']) assert.equal(regionOf(d), 'full', d);
  for (const d of Object.keys(DAY_TYPES)) assert.ok(['upper', 'lower', 'full'].includes(regionOf(d)));
});

test('3-5 minutes, 4-5 moves, starts with a light cardio start', () => {
  for (const d of Object.keys(DAY_TYPES)) {
    const g = generalWarmup(d, []);
    assert.ok(g.minutes >= 3 && g.minutes <= 5);
    assert.ok(g.moves.length >= 4 && g.moves.length <= 5, d);
    assert.match(g.moves[0].name, /кардіо/);
  }
  assert.notDeepEqual(generalWarmup('push').moves, generalWarmup('legs').moves);
});

test('injured areas are avoided for every day type and any single or paired injury', () => {
  const ids = AREAS.map(a => a.id);
  const combos = [...ids.map(a => [a]), ...ids.flatMap((a, i) => ids.slice(i + 1).map(b => [a, b])), ids];
  for (const d of Object.keys(DAY_TYPES)) for (const inj of combos) {
    const g = generalWarmup(d, inj), c = coolDown(d, inj);
    assert.ok(g.moves.length >= 3, `${d} ${inj}: warm-up keeps at least 3 moves`);
    assert.ok(c.moves.length >= 2, `${d} ${inj}: cool-down keeps at least 2 moves`);
  }
  // spot checks
  assert.ok(!generalWarmup('push', ['shoulder']).moves.some(m => /Кола руками|Віджимання/.test(m.name)));
  assert.ok(!generalWarmup('legs', ['knee']).moves.some(m => /Присід/.test(m.name)));
  assert.ok(!coolDown('legs', ['knee']).moves.some(m => /квадрицепса/.test(m.name)));
  assert.deepEqual(generalWarmup('legs', ['knee']).spared, ['knee']);
  assert.deepEqual(generalWarmup('legs', ['wrist']).spared, []);
});

test('cool-down is 2-3 minutes of stretches by region', () => {
  assert.ok(coolDown('push').moves.some(m => /грудей/.test(m.name)));
  assert.ok(coolDown('legs').moves.some(m => /литок|стегна/.test(m.name)));
  assert.equal(coolDown('full').minutes, 3);
});

test('cool-down tops up to 3 moves, reports spared areas, minutes match the move count', () => {
  const c = coolDown('legs', ['knee', 'lower_back', 'hip']);
  assert.ok(c.moves.length >= 3);
  assert.deepEqual([...c.spared].sort(), ['hip', 'knee', 'lower_back']);
  assert.deepEqual(coolDown('push', ['knee']).spared, []);
  for (const d of Object.keys(DAY_TYPES)) {
    const x = coolDown(d, []);
    assert.equal(x.minutes, x.moves.length >= 4 ? 3 : 2);
  }
});
