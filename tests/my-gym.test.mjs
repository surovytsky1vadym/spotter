import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { snapshot } from './lib/persona-snapshot.mjs';
import { candidates, hasEquipment, swapCandidate, pickOptions, buildDayEdited, exById, EXERCISES } from '../app/js/domain/plan.js';
import { MACHINES, MACHINE_IDS, machineById } from '../app/js/data/machines.js';
import { EQUIPMENT_IDS } from '../app/js/data/labels.js';
import { migrate, fresh } from '../app/js/core/state.js';

const APP = new URL('../app/', import.meta.url).pathname;
const base = { level: 'advanced', injuries: [], location: 'gym', equipment: new Set(EQUIPMENT_IDS) };
const ids = (m, ctx) => candidates(m, ctx).map(e => e.id);

test('catalogue: ids unique, groups are real equipment ids, every exercise machine exists', () => {
  assert.ok(MACHINES.length >= 40 && MACHINES.length <= 60);
  assert.equal(new Set(MACHINE_IDS).size, MACHINES.length);
  for (const m of MACHINES) assert.ok(EQUIPMENT_IDS.includes(m.group), m.id);
  for (const e of EXERCISES.filter(x => x.machine)) assert.ok(machineById(e.machine), `${e.id} -> ${e.machine}`);
  assert.ok(EXERCISES.filter(e => e.catalog).length >= 35);
});

test('gym === null leaves every persona plan and candidate list byte-identical to before the catalogue', async () => {
  const before = JSON.parse(fs.readFileSync(new URL('./fixtures/persona-plans-pre-gym.json', import.meta.url), 'utf8'));
  assert.deepEqual(await snapshot(APP), before);
  assert.deepEqual(await snapshot(APP, null), before);
});

test('gym === null: catalogue exercises are never candidates', () => {
  for (const e of EXERCISES.filter(x => x.catalog)) assert.ok(!ids(e.muscle, base).includes(e.id), e.id);
});

test('gym array: a machine exercise needs its machine, free weights are unaffected', () => {
  const none = { ...base, gym: ['pec_deck'] };
  assert.ok(ids('chest', none).includes('pec_deck'));
  assert.ok(!ids('chest', none).includes('chest_press_machine'));
  assert.ok(!ids('chest', none).includes('machine_incline_press'));
  assert.ok(ids('chest', none).includes('bench_press'));
  assert.ok(ids('chest', none).includes('push_up'));
  const withIt = { ...base, gym: ['incline_press_m', 'chest_press'] };
  assert.ok(ids('chest', withIt).includes('machine_incline_press'));
  assert.ok(ids('chest', withIt).includes('chest_press_machine'));
});

test('hasEquipment honours gym as the fourth argument', () => {
  const e = exById('hack_squat');
  assert.ok(hasEquipment(e, EQUIPMENT_IDS, 'gym'));
  assert.ok(hasEquipment(e, EQUIPMENT_IDS, 'gym', null));
  assert.ok(!hasEquipment(e, EQUIPMENT_IDS, 'gym', ['leg_press']));
  assert.ok(hasEquipment(e, EQUIPMENT_IDS, 'gym', ['hack_squat_m']));
});

test('plans, swaps, picker options and plan edits all respect the gym', () => {
  const ctx = { ...base, gym: ['leg_press'], exclude: new Set() };
  const plan = buildDayEdited('legs', ctx, 'gain', 0, null);
  for (const x of plan) { const e = exById(x.id); assert.ok(!e.machine || e.machine === 'leg_press', x.id); }
  const slot = { muscle: 'quads', id: 'squat', history: [] };
  const wo = { exercises: [{ id: 'squat' }] };
  assert.ok(pickOptions(slot, wo, ctx).every(e => !e.machine || e.machine === 'leg_press'));
  const sw = swapCandidate(slot, wo, ctx);
  assert.ok(sw && (!sw.machine || sw.machine === 'leg_press'));
  const edited = buildDayEdited('legs', ctx, 'gain', 0, { legs: { add: ['hack_squat', 'smith_squat', 'leg_press'], remove: [], sets: {} } });
  assert.ok(!edited.some(x => x.id === 'hack_squat' || x.id === 'smith_squat'));
});

test('choosing the machine makes catalogue exercises appear', () => {
  const ctx = { ...base, gym: ['glute_kickback_m'] };
  assert.ok(ids('glutes', ctx).includes('glute_kickback_machine'));
  assert.ok(!ids('glutes', { ...base, gym: ['hip_thrust_m'] }).includes('glute_kickback_machine'));
});

test('migrate: unknown ids dropped, null stays null, empty becomes null', () => {
  assert.equal(migrate({ ...fresh(), gym: null }).gym, null);
  assert.equal(migrate({ ...fresh(), gym: [] }).gym, null);
  assert.equal(migrate({ ...fresh(), gym: ['nope', 'x'] }).gym, null);
  assert.deepEqual(migrate({ ...fresh(), gym: ['leg_press', 'nope', 'leg_press', 'pec_deck'] }).gym, ['leg_press', 'pec_deck']);
  assert.equal(migrate({ ...fresh(), gym: 'x' }).gym, null);
});

test('B9 #10: hiddenReason names why a matching exercise is missing (equipment off, injury, not in «Мій зал»)', async () => {
  const { hiddenReason } = await import('../app/js/domain/plan.js');
  const pec = exById('pec_deck');
  const noMachines = { ...base, equipment: new Set(['dumbbells', 'barbell', 'bench']), gym: ['pec_deck'] };
  assert.equal(hiddenReason(pec, noMachines), 'equipment');                          // the machine is picked but «Тренажери» is off
  assert.equal(hiddenReason(pec, { ...base, gym: ['leg_press'] }), 'gym');           // equipment on, but not in «Мій зал»
  assert.equal(hiddenReason(exById('overhead_press'), { ...base, injuries: ['shoulder'] }), 'injury');
  assert.equal(hiddenReason(pec, { ...base, exclude: new Set(['pec_deck']), gym: ['pec_deck'] }), 'removed');
});
