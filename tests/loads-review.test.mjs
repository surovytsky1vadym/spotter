// Engine phase 2 review fixes: warm-ups on the user's own bar, plate sheet, fixed-bell / top-of-rack progression, rail copy, seed sanitising.
import test from 'node:test';
import assert from 'node:assert/strict';
import { EXERCISES } from '../app/js/data/exercises.js';
import { warmup, warmupFor, platesPerSide, PLATES } from '../app/js/domain/barbell.js';
import { adviseLoad, suggestWeight } from '../app/js/domain/suggest.js';
import { normEquip, loadables, minLoad, implOf } from '../app/js/domain/loads.js';

const ex = id => EXERCISES.find(e => e.id === id);
const day = 864e5, NOW = Date.UTC(2026, 5, 1);
const hist = (id, daysAgo, w, reps = 10, n = 3) => ({ date: new Date(NOW - daysAgo * day).toISOString(), exercises: [{ id, sets: Array.from({ length: n }, () => ({ w, r: reps })) }] });

test('warm-up uses the configured bar, never a hardcoded 20 kg', () => {
  const eq = normEquip({ bar: 15 });
  const r = warmup('bar', 60, { eq });
  assert.ok(r.length && r.every(s => s.w >= 15 && s.w < 60), JSON.stringify(r));
  assert.deepEqual(warmup('bar', 25, { eq }), [{ w: 15, r: 10 }]);          // within 10 kg of the bar: just the bar
  assert.deepEqual(warmup('bar', 15, { eq }), []);                           // the empty 15 kg bar is the first working set
  assert.deepEqual(warmup('bar', 20, { eq: normEquip(null) }), []);          // default unchanged
  for (const s of warmup('bar', 100, { eq: normEquip({ bar: 15, plate: 2.5 }) })) assert.equal((s.w - 15) % 5, 0, `loadable ${s.w}`);
});
test('warm-up for an EZ bar curl starts from the EZ bar (10 kg), not 20', () => {
  const r = warmupFor('ez_bar_curl', 25, 'barbell', normEquip(null));
  assert.ok(r.every(s => s.w >= 10 && s.w < 25), JSON.stringify(r));
  assert.deepEqual(warmupFor('ez_bar_curl', 10, 'barbell', normEquip(null)), []);
});
test('warm-up on a rack with 2 kg dumbbells and 2,5 kg pins stays on loadable weights', () => {
  const eq = normEquip({ dbStep: 2, stackStep: 2.5 });
  for (const s of warmup('db', 30, { eq })) assert.equal(s.w % 2, 0, `db ${s.w}`);
  for (const s of warmup('stack', 47.5, { eq })) assert.equal(s.w % 2.5, 0, `pin ${s.w}`);
});
test('plate sheet maths follows the smallest plate and the bar', () => {
  const r = platesPerSide(35, { bar: 15, plates: PLATES.filter(p => p >= 2.5) });
  assert.equal(r.ok, true); assert.equal(r.sideKg, 10); assert.equal(r.remainder, 0);
  const odd = platesPerSide(32.5, { bar: 20, plates: PLATES.filter(p => p >= 5) });   // 6,25 per side: not reachable with 5 kg plates, must terminate
  assert.equal(odd.ok, true); assert.ok(odd.remainder > 0); assert.equal(odd.sideKg, 5);
});
test('load.rail copy shows the percentage it is given, and adviseLoad passes the real one', async () => {
  const { whyText } = await import('../app/js/domain/loads.js');
  assert.match(whyText({ key: 'load.rail', vars: { p: 7 } }), /\+7%/);
  const { readFileSync } = await import('node:fs');
  assert.ok(!/key: 'load\.rail', vars: \{ p: 10 \}/.test(readFileSync(new URL('../app/js/domain/suggest.js', import.meta.url), 'utf8')), 'no hardcoded 10');
});
test('kettlebell and top-of-rack progression never "go up" to the same weight', () => {
  const eq = normEquip(null);
  const kb = ex('kettlebell_swing');
  const up = suggestWeight({ ex: kb, last: { w: 32, sets: [{ r: 10 }] }, plannedReps: 10, eq });
  assert.equal(up.kg, 40); assert.equal(up.kind, 'up');
  const top = suggestWeight({ ex: kb, last: { w: 40, sets: [{ r: 10 }] }, plannedReps: 10, eq });
  assert.equal(top.kind, 'hold');
  const dbTop = suggestWeight({ ex: ex('db_curl'), last: { w: 40, sets: [{ r: 10 }] }, plannedReps: 10, eq });
  assert.equal(dbTop.kind, 'hold');
});
test('every advised load is loadable and never under the lightest load, across configs', () => {
  for (const equip of [{ bar: 15, plate: 5 }, { dbStep: 2, dbMax: 20 }, { stackStep: 10 }, {}]) {
    const eq = normEquip(equip);
    for (const e of EXERCISES) for (const energy of [null, 1]) {
      const a = adviseLoad({ ex: e, plannedReps: 8, history: [], equip, energy, level: 'advanced', gender: 'male', now: NOW });
      const impl = implOf(e);
      if (!impl) { assert.equal(a, null, e.id); continue; }
      assert.ok(a.kg >= minLoad(impl, eq), `${e.id} ${a.kg}`);
      if (impl !== 'kb') assert.ok(loadables(impl, eq, 400).includes(a.kg), `${e.id} ${a.kg} on ${JSON.stringify(equip)}`);
    }
  }
  const eq = normEquip({ dbStep: 2.5 });
  const dbs = new Set(loadables('db', eq));
  for (const w of [3, 17.5, 26.5]) { const a = adviseLoad({ ex: ex('db_curl'), plannedReps: 10, history: [hist('db_curl', 3, w)], equip: eq, now: NOW }); if (a) assert.ok(dbs.has(a.kg), `${w} -> ${a.kg}`); }
});
