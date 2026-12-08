// Engine phase 0: unified warm-up, joint-stress gate (no guided bypass), pain-aware tiers, gym audit, golden plans.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { warmup, MIN_LOAD, implKind, warmupFor } from '../app/js/domain/barbell.js';
import { candidates, buildDay, exById, EXERCISES, whyUnavailable } from '../app/js/domain/plan.js';
import { STRESS, isPress, stressBlocked, missingPatterns } from '../app/js/domain/stress.js';
import { DAY_TYPES } from '../app/js/data/splits.js';
import { MACHINE_IDS } from '../app/js/data/machines.js';
import { EQUIPMENT_IDS } from '../app/js/data/labels.js';
import { golden } from './lib/golden.mjs';

const APP = new URL('../app/', import.meta.url).pathname;

// small deterministic PRNG so a failure reproduces
const rng = (seed => () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32)(20261201);

test('warm-up property: 500 random weights x implements', () => {
  const kinds = ['bar', 'db', 'stack'];
  for (let i = 0; i < 500; i++) {
    const kind = kinds[Math.floor(rng() * 3)], compound = rng() < 0.6;
    const W = Math.round(rng() * 300 * 4) / 4;                       // 0 .. 300 kg in 0,25 steps
    const out = warmup(kind, W, { compound });
    const min = MIN_LOAD[kind], tag = `${kind} W=${W} compound=${compound} -> ${JSON.stringify(out)}`;
    assert.ok(out.length <= 4, tag);
    out.forEach((s, k) => {
      assert.ok(s.w >= min, 'never below the lightest load: ' + tag);
      assert.ok(s.w < W, 'lighter than the work: ' + tag);
      assert.ok(s.r > 0, tag);
      if (k) assert.ok(s.w > out[k - 1].w, 'strictly increasing: ' + tag);
    });
    if (kind === 'bar' && W <= MIN_LOAD.bar) assert.deepEqual(out, [], 'no warm-up when the work is the bar: ' + tag);
  }
});

test('warm-up: empty bar rules and implement kinds', () => {
  assert.deepEqual(warmup('bar', 20), []);
  assert.deepEqual(warmup('bar', 15), []);
  assert.deepEqual(warmup('bar', 25), [{ w: 20, r: 10 }]);          // Олена's squat: one empty-bar set
  assert.deepEqual(warmup('bar', 30), [{ w: 20, r: 10 }]);
  assert.deepEqual(warmup('bar', 80), [{ w: 40, r: 8 }, { w: 55, r: 5 }]);
  assert.deepEqual(warmup('bar', 30, { compound: false }), [{ w: 20, r: 10 }]);   // never the 15 kg of 50%
  assert.deepEqual(warmup('db', 12), [{ w: 5, r: 10 }]);
  assert.deepEqual(warmup('db', 8), []);
  assert.deepEqual(warmup('stack', 30), [{ w: 15, r: 10 }]);
  assert.deepEqual(warmup('stack', 7), []);
  assert.deepEqual(warmup('bar', null), []); assert.deepEqual(warmup('bar', ''), []); assert.deepEqual(warmup('bar', NaN), []);
  assert.equal(implKind('barbell'), 'bar'); assert.equal(implKind('cable'), 'stack'); assert.equal(implKind('bodyweight'), null);
  assert.deepEqual(warmupFor('bench_press', 20, 'barbell'), []);
  assert.deepEqual(warmupFor('triceps_pushdown', 30, undefined), [{ w: 15, r: 10 }]);   // unknown implement: light rule
});

// ---- injury gate ----
const FULL = EQUIPMENT_IDS;
const ctxOf = (injuries, over = {}) => ({ location: 'gym', level: 'intermediate', injuries, equipment: new Set(FULL), exclude: new Set(), ...over });
const GUIDED_IDS = EXERCISES.filter(e => e.equip === 'machine' || e.equip === 'cable').map(e => e.id);

test('guided machines and cables respect injuries (no bypass)', () => {
  // shoulder: the machine overhead press and the crossover fly are out, the machine chest press stays
  const sh = new Set(candidates('shoulders', ctxOf(['shoulder'], { gym: null })).map(e => e.id));
  assert.ok(!sh.has('machine_shoulder_press') && !sh.has('smith_shoulder_press'));
  assert.ok(!candidates('chest', ctxOf(['shoulder'])).some(e => e.id === 'cable_fly' || e.id === 'pec_deck'));
  assert.ok(candidates('chest', ctxOf(['shoulder'])).some(e => e.id === 'chest_press_machine'));
  // knee: leg extension (open chain, level 3) is out
  assert.ok(!candidates('quads', ctxOf(['knee'])).some(e => e.id === 'leg_extension'));
  assert.ok(candidates('quads', ctxOf(['knee'])).some(e => e.id === 'leg_press'));
  // unlisted guided exercise that loads a flagged region is blocked, not waved through
  const fake = { id: 'x_machine', equip: 'machine', loads: ['wrist'] };
  assert.equal(stressBlocked(fake, new Set(['wrist'])), true);
  assert.equal(stressBlocked(fake, new Set(['knee'])), false);
  assert.match(whyUnavailable(exById('machine_shoulder_press'), ctxOf(['shoulder'])), /болить/);
  // elbow: a rope curl stays through its tags, preacher curl never does
  const arms = new Set(candidates('biceps', ctxOf(['elbow'])).map(e => e.id));
  assert.ok(!arms.has('preacher_curl'));
  // every guided exercise that loads a flagged region is either tagged for it or blocked
  for (const id of GUIDED_IDS) {
    const e = exById(id);
    for (const region of e.loads) {
      const prefixes = Object.keys(STRESS[id] || {}).map(k => k.split('_')[0]);
      const tagged = prefixes.some(p => ({ sh: 'shoulder', lb: 'lower_back', kn: 'knee', el: 'elbow', wr: 'wrist', hp: 'hip', nk: 'neck' })[p] === region);
      assert.ok(tagged || stressBlocked(e, new Set([region])), `${id} / ${region}`);
    }
  }
});

const SH_GYMS = {
  'full, gym === null': { equipment: FULL, gym: null },
  'small gym (P3)': { equipment: FULL, gym: ['power_rack', 'flat_bench', 'dumbbell_rack', 'cable_crossover', 'lat_pulldown_m', 'seated_row_m', 'leg_press', 'pullup_station'] },
  'dumbbells + bench only': { equipment: ['dumbbells', 'bench'], gym: null },
  'machines + cables only': { equipment: ['machines', 'cables'], gym: ['chest_press', 'lat_pulldown_m', 'seated_row_m', 'cable_crossover'] },
  'barbell + bench + rack': { equipment: ['barbell', 'bench'], gym: ['power_rack', 'flat_bench'] },
  'bodyweight only': { equipment: [], gym: [] },
};
test('shoulder flag keeps at least one press on every push-type day in 6 gym configs', () => {
  const pushDays = Object.keys(DAY_TYPES).filter(d => DAY_TYPES[d].slots.includes('chest'));
  assert.ok(pushDays.length >= 5);
  for (const [name, g] of Object.entries(SH_GYMS)) for (const level of ['beginner', 'intermediate']) {
    const ctx = ctxOf(['shoulder'], { level, equipment: new Set(g.equipment), gym: g.gym?.length ? g.gym : g.gym === null ? null : undefined });
    for (const d of pushDays) for (const v of [0, 1, 2]) {
      const day = buildDay(d, ctx, 'gain', v);
      // Engine phase 4a: the beginner whole-body day B trades its shoulder press for the lat pulldown (the plan's vertical pull), so it keeps no press when every chest press is blocked.
      if (!(d === 'full' && level === 'beginner' && v === 1)) assert.ok(day.some(x => isPress(x.id)), `${name} / ${level} / ${d}${v}: ${day.map(x => x.id)}`);
      // and nothing that provokes the shoulder at moderate+ level
      for (const x of day) assert.ok(!stressBlocked(exById(x.id), new Set(['shoulder'])), `${name}: ${x.id}`);
    }
  }
});

test('shoulder flag: lateral raise stands in for the overhead press (tier T1), bench is swapped for a gentler press', () => {
  const day = buildDay('push', ctxOf(['shoulder']), 'gain').map(x => x.id);
  assert.ok(!day.includes('bench_press') && !day.includes('machine_shoulder_press') && !day.includes('overhead_press'));
  assert.ok(day.some(id => /lateral_raise/.test(id)), day.join());
  assert.equal(day.length, 5);
  const nobench = buildDay('upper', ctxOf(['shoulder'], { equipment: new Set(['dumbbells']) }), 'gain').map(x => x.id);
  assert.ok(nobench.some(id => ['db_floor_press', 'push_up', 'incline_db_press'].includes(id)), nobench.join());
});

test('no injuries: the gate changes nothing (A4 plan), every tagged id exists', () => {
  for (const id of Object.keys(STRESS)) assert.ok(exById(id), id);
  for (const d of ['full', 'upper', 'push']) assert.equal(buildDay(d, ctxOf([], { level: 'beginner' }), 'gain').length, 5);
});

test('gym audit: missing weighted press / row / squat / hinge is reported', () => {
  const miss = (equipment, gym = null, over = {}) => missingPatterns({ location: 'gym', level: 'intermediate', injuries: [], equipment: new Set(equipment), gym, ...over }, candidates, EXERCISES);
  assert.deepEqual(miss(FULL), []);
  assert.deepEqual(miss(['dumbbells', 'bench']), []);                          // dumbbells cover all four
  assert.deepEqual(miss(['dumbbells'], null, { location: 'home' }), []);
  assert.deepEqual(miss([]).sort(), ['hinge', 'press', 'squat']);              // bodyweight alone is not a gym setup (a gym's pull-up bar still gives a pull)
  assert.deepEqual(miss(['cables'], ['cable_tower']).sort(), ['press', 'squat']);   // cables give rows and a pull-through hinge, but no press or squat
  assert.ok(!miss(['machines'], ['leg_press']).includes('squat'));
});

test('golden plans: A4 contract profile and personas match the committed fixture', async () => {
  const file = new URL('./fixtures/golden-plans.json', import.meta.url);
  const now = await golden(APP);
  if (process.env.UPDATE_GOLDEN) { fs.writeFileSync(file, JSON.stringify(now, null, 1) + '\n'); return; }
  const was = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.deepEqual(now.contract, was.contract, 'A4 contract profile (gain + beginner + gym, no injuries) must not change');
  assert.deepEqual(now.personas, was.personas);
  // contract invariants of S1-HAPPY: the A4 plan (full-body days) is exactly five exercises at 4 x 10; timed holds (plank) 4 x 30 s.
  // Batch A: the profile's other day types (upper, lower, push, ...) follow the class-based prescription like every other profile (3-7 exercises, 2-4 sets).
  for (const [k, day] of Object.entries(now.contract)) {
    if (k.split('/')[1] === 'full') { assert.equal(day.length, 5, k); assert.ok(day.every(x => /:4x(10|30)$/.test(x)), k); }
    else { assert.ok(day.length >= 3 && day.length <= 7, k); assert.ok(day.every(x => /:[2-4]x\d+$/.test(x)), k); }
  }
});
