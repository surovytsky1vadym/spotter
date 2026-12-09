// Batch 13 / part 1: warm-up ramp size, exercises that fill the minutes budget, one duration estimate, no «Мій зал» quiz step.
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.addEventListener = () => {};
globalThis.document = { addEventListener() {}, visibilityState: 'visible' };
const store = {};
globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: k => { delete store[k]; } };
const plan = await import('../app/js/domain/plan.js');
const { heavyRamp, warmupFor, capRamp, syncWarmups, BAR_KG } = await import('../app/js/domain/barbell.js');
const { splitById } = await import('../app/js/data/splits.js');
const rxm = await import('../app/js/domain/prescribe.js');

const FULL = ['barbell', 'dumbbells', 'bench', 'pullup_bar', 'machines', 'cables'];
const ctxOf = (level, o = {}) => ({ location: 'gym', level, injuries: [], equipment: new Set(FULL), exclude: new Set(), prefs: {}, subs: {}, ...o });

test('capRamp keeps 2 sets by default and 3 for a very heavy strength lift; never lower than the first set of the ramp', () => {
  const ramp = heavyRamp(140, { reps: 3, rir: 2 });
  assert.ok(ramp.length >= 4);
  assert.ok(capRamp(ramp, 140).length === 2);
  const three = capRamp(ramp, 140, { max: 3 });
  assert.equal(three.length, 3);
  assert.ok(three.every((s, k) => k === 0 || s.w > three[k - 1].w));
  assert.ok(three.every(s => s.w >= BAR_KG && s.w < 140));
  assert.deepEqual(capRamp([{ w: 20, r: 10 }], 25), [{ w: 20, r: 10 }]);
});

test('main lift ramps (F12): 2 to 5 sets, all at or above the empty bar, steps of at most 20 %, the last at 80-85 %', () => {
  const c = ctxOf('intermediate', { minutes: 75 });
  const up = plan.buildDay('upper', c, 'strength', 0)[0];
  for (const W of [60, 80, 100, 140, 180]) {
    const r = warmupFor(up.id, W, 'barbell', null, up.rx);
    assert.ok(r.length >= 2 && r.length <= 5, `${W}: ${r.length}`);
    assert.ok(r.every(s => s.w >= BAR_KG && s.w < W));
    assert.ok(r.at(-1).w >= 0.85 * W - 2.5 - 1e-9, `${W}: reaches 85 % of a 5-rep top set`);
  }
  const gain = plan.buildDay('upper', ctxOf('intermediate', { minutes: 75 }), 'gain', 0)[0];
  for (const W of [60, 80, 100, 140]) {
    const r = warmupFor(gain.id, W, 'barbell', null, gain.rx);
    assert.ok(r.length >= 2 && r.length <= 5, `gain ${W}`);
    assert.ok(r.at(-1).w >= 0.8 * W - 2.5 - 1e-9 && r.at(-1).w < W, `gain ${W}: last set at 80 %`);
    r.slice(1).forEach((s, i) => assert.ok(s.w - r[i].w <= 0.2 * W + 2.5 + 1e-9 || i === 0, `gain ${W}: step`));
  }
});

test('a full-body day carries at most one ramp per movement family (legs, push, pull)', () => {
  const slot = (id, w) => ({ id, muscle: id, skipped: false, log: [{ w, r: '8', done: false }] });
  const day = [slot('squat', '100'), slot('leg_press', '160'), slot('bench_press', '80'), slot('incline_db_press', '30'), slot('barbell_row', '70'), slot('lat_pulldown', '60'), slot('db_curl', '14')];
  syncWarmups(day);
  const withWarm = day.filter(x => x.warm).map(x => x.id);
  assert.deepEqual(withWarm, ['squat', 'bench_press', 'barbell_row']);
});

test('75 minutes fills the day with 6-7 exercises for an intermediate lifter; a short budget still fits', () => {
  for (const split of ['ppl', 'ul2', 'fb3']) for (const day of splitById(split).days) {
    const n = plan.buildDay(day, ctxOf('intermediate', { minutes: 75 }), 'gain', 0).length;
    assert.ok(n >= 6 && n <= 7, `${split}/${day}: ${n}`);
  }
  const short = plan.buildDay('full', ctxOf('intermediate', { minutes: 30 }), 'gain', 0);
  assert.ok(short.length <= 5);
  for (const m of [30, 45, 60, 75, 90]) {
    const items = plan.buildDay('upper', ctxOf('intermediate', { minutes: m }), 'gain', 0);
    assert.ok(plan.estMinutesRaw(items, {}) <= m + 1e-6, `${m}: ${plan.estMinutesRaw(items, {})}`);
  }
});

test('the quiz has no «Мій зал» step: a gym user goes location -> days', async () => {
  const src = (await import('node:fs')).readFileSync(new URL('../app/js/views/quiz.js', import.meta.url), 'utf8');
  assert.match(src, /gymSkips\(\) \? \[1, 2, 3, 5, 6, 9, 7\]/);
  assert.equal(rxm.GENERAL_WARMUP_MIN, 4);
});
