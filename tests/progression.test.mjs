// Engine phase 3: progression (double / linear, stall ladder), bodyweight, «Сила» wave, return after a break (coach audit A.9, C.2-C.3, Part D).
import test from 'node:test';
import assert from 'node:assert/strict';
import { EXERCISES } from '../app/js/data/exercises.js';
import { adviseLoad, adviseBodyweight } from '../app/js/domain/suggest.js';
import { normEquip, implOf, snap, loadables } from '../app/js/domain/loads.js';
import { exposures, progressStep, stallCount, bodyweightStep, waveWeek, waveOf, applyWave, returnPlan, returnLoad, returnSets, probeResult, returnClimb, tapRir, linearInc } from '../app/js/domain/progression.js';
import { prescribe } from '../app/js/domain/prescribe.js';
import { migrate, fresh } from '../app/js/core/state.js';

const ex = id => EXERCISES.find(e => e.id === id);
const day = 864e5, NOW = Date.UTC(2026, 11, 1);
const rec = (id, daysAgo, w, reps, rir) => ({ date: new Date(NOW - daysAgo * day).toISOString(), exercises: [{ id, sets: reps.map((r, i) => ({ w, r, ...(i === 0 && rir != null ? { rir } : {}) })) }] });
const adv = (id, history, o = {}) => adviseLoad({ ex: ex(id), plannedReps: o.planned ?? '8–10', history, now: NOW, level: 'intermediate', rx: o.rx ?? { range: [8, 10], role: 'compound', row: 'compound' }, ...o });
const RX = { range: [8, 10] };
const step = (id, recs, o = {}) => progressStep({ ex: ex(id), exps: exposures(recs, id), rx: o.rx ?? RX, level: o.level ?? 'intermediate', role: o.role ?? 'compound', eq: o.eq });

// ---------- RIR tap ----------
test('RIR tap: Легко 3, Якраз 2, Важко 0 in reserve', () => {
  assert.deepEqual([tapRir('easy'), tapRir('ok'), tapRir('hard'), tapRir('x')], [3, 2, 0, null]);
});

// ---------- double progression ----------
test('double progression: top of the range on every set at RIR >= 1 adds one loadable step; a Важко tap does not', () => {
  const r = step('bench_press', [rec('bench_press', 7, 60, [10, 10, 10], 2)]);
  assert.deepEqual([r.kind, r.kg], ['up', 62.5]);
  assert.equal(step('bench_press', [rec('bench_press', 7, 60, [10, 10, 10], 0)]).kind, 'hold', 'hit the top but the tap said no reps left');
  assert.equal(step('bench_press', [rec('bench_press', 7, 60, [10, 10, 8], 2)]).kind, 'hold', 'a set two reps short of the top');
  assert.equal(step('bench_press', [rec('bench_press', 7, 60, [10, 10, 9], 2)]).kind, 'up', 'phase 4a: 10/10/9 counts (one rep of fatigue between sets is not a miss)');
  assert.equal(step('bench_press', [rec('bench_press', 7, 60, [9, 10, 10], 2)]).kind, 'hold', 'the first set must reach the top');
  assert.equal(step('bench_press', [rec('bench_press', 7, 60, [10, 10, 10])]).kind, 'up', 'no tap counts as fine');
});
test('top reps at 0 in reserve is a hold, never a stall: it cannot trigger the reset', () => {
  const h = [14, 7, 0].map(d => rec('bench_press', d + 7, 60, [10, 10, 10], 0));
  assert.equal(step('bench_press', h).kind, 'hold');
});
test('hold sets the rep goal one above the weakest set, inside the range', () => {
  const r = step('bench_press', [rec('bench_press', 7, 60, [9, 8, 8])]);
  assert.deepEqual([r.kind, r.reps], ['hold', 9]);
  assert.equal(step('bench_press', [rec('bench_press', 7, 60, [10, 10, 8])]).reps, 9);
});
test('stall ladder (phase 4a): inside the range a missed extra rep is a hold forever; two real misses in a row deload (-10 %, half the sets), once', () => {
  const inRange = [rec('bench_press', 21, 60, [9, 8, 8]), rec('bench_press', 14, 60, [9, 8, 8]), rec('bench_press', 7, 60, [9, 8, 8])];
  for (let n = 1; n <= 3; n++) assert.equal(step('bench_press', inRange.slice(0, n)).kind, 'hold', `${n} sessions inside the range`);
  assert.equal(stallCount(exposures(inRange, 'bench_press'), { lo: 8, hi: 10 }), 0, 'no rep added is not a stall');
  const miss = d => rec('bench_press', d, 60, [7, 6, 5]);
  assert.equal(step('bench_press', [miss(7)]).kind, 'hold', 'one miss');
  const r = step('bench_press', [miss(14), miss(7)]);
  assert.deepEqual([r.kind, r.kg, r.setsMult], ['deload', 52.5, 0.5]);   // 54 snapped down to the 2.5 kg grid
  assert.equal(stallCount(exposures([miss(14), miss(7)], 'bench_press'), { lo: 8, hi: 10 }), 2);
  // the session after the deload (lighter, fewer sets) starts a clean count
  assert.equal(step('bench_press', [miss(21), miss(14), rec('bench_press', 7, 52.5, [8, 8])]).kind, 'hold');
});
test('a stall at the lightest load keeps the weight and still halves the sets', () => {
  const eq = normEquip({ dbStep: 2.5 });
  const m = d => rec('db_lateral_raise', d, 2.5, [5, 4, 4]);
  const r = progressStep({ ex: ex('db_lateral_raise'), exps: exposures([m(14), m(7)], 'db_lateral_raise'), rx: RX, level: 'intermediate', role: 'iso', eq });
  assert.deepEqual([r.kind, r.kg, r.setsMult], ['hold', 2.5, 0.5]);
});
test('a big jump (isolation dumbbell, +25-33 %) is not taken: same weight and a longer rep target; the deload never fires inside the range', () => {
  const eq = normEquip({ dbStep: 2.5 });
  const rx = { range: [10, 15] };
  const go = h => progressStep({ ex: ex('db_lateral_raise'), exps: exposures(h, 'db_lateral_raise'), rx, level: 'intermediate', role: 'iso', eq });
  const r = go([rec('db_lateral_raise', 7, 7.5, [15, 15, 15], 2)]);
  assert.deepEqual([r.kind, r.kg, r.reps], ['hold', 7.5, 16], '2.5 on 7.5 kg is 33 %: one more rep first');
  assert.equal(go([rec('db_lateral_raise', 7, 7.5, [17, 17, 17], 2)]).reps, 18, 'the rep target stops at the cap (hi + 3, at most 20)');
  const r2 = go([rec('db_lateral_raise', 7, 7.5, [18, 18, 18], 2)]);
  assert.deepEqual([r2.kind, r2.kg], ['up', 10], 'at the cap there is no other way up: the step is taken');
  assert.equal(go([rec('db_lateral_raise', 14, 7.5, [15, 15, 15], 2), rec('db_lateral_raise', 7, 7.5, [15, 15, 15], 2)]).kind, 'hold');
  // a step of 10 % or less (a 25 kg dumbbell +2.5) needs no prediction
  assert.equal(progressStep({ ex: ex('db_shoulder_press'), exps: exposures([rec('db_shoulder_press', 7, 25, [12, 12, 12], 2)], 'db_shoulder_press'), rx: { range: [8, 12] }, level: 'intermediate', role: 'compound', eq }).kind, 'up');
});
test('the A4 plan shows 4 x 10: a beginner who does it every time climbs, never 40 -> 35 -> 30', () => {
  const eq = normEquip(null);
  const h = [];
  let w = 40;
  for (let i = 0; i < 12; i++) {
    h.push(rec('seated_cable_row', (12 - i) * 3, w, [10, 10, 10, 10], 2));
    const r = progressStep({ ex: ex('seated_cable_row'), exps: exposures(h, 'seated_cable_row'), rx: { range: [10, 10], floor: 8, legacy: true }, level: 'beginner', role: 'compound', eq });
    assert.ok(r.kg >= w, `${i}: ${w} -> ${r.kg}`);
    assert.notEqual(r.kind, 'deload');
    w = r.kg;
  }
  assert.ok(w > 40);
});
test('every step lands on a loadable weight for the implement (dumbbell 2 kg rack, pin 5 kg, barbell 1.25 plates)', () => {
  const cases = [['db_shoulder_press', 'db', { dbStep: 2 }, 22], ['leg_extension', 'stack', { stackStep: 5 }, 40], ['bench_press', 'bar', { plate: 1.25 }, 62.5]];
  for (const [id, impl, o, w] of cases) {
    const eq = normEquip(o);
    const r = progressStep({ ex: ex(id), exps: exposures([rec(id, 7, w, [10, 10, 10], 2)], id), rx: RX, level: 'intermediate', role: 'compound', eq });
    assert.equal(r.kind, 'up', id);
    assert.ok(loadables(implOf(ex(id)), eq, 300).includes(r.kg), `${id} ${r.kg}`);
    assert.ok(r.kg > w, id);
  }
});

// ---------- linear (beginner main lifts) ----------
test('linear progression: a beginner main lift adds a step when every set reaches the bottom of the range at RIR >= 1', () => {
  const rx = { range: [8, 10] };
  const r = step('squat', [rec('squat', 7, 40, [8, 8, 8], 2)], { level: 'beginner', role: 'main', rx });
  assert.deepEqual([r.kind, r.kg], ['up', 42.5]);   // 4 % of 40 = 1.6 kg: the smallest barbell step, 2.5, applies
});
test('linear progression: the increment is 4 % (lower body) or 2.5 % (upper) between the smallest step and 5 / 2.5 kg; two misses deload', () => {
  const q = (id, w) => linearInc(w, { ex: ex(id), impl: 'bar', eq: normEquip(null) });
  assert.equal(q('squat', 120), 4.8); assert.equal(q('squat', 200), 5); assert.equal(q('bench_press', 60), 2.5); assert.equal(q('bench_press', 100), 2.5);
  const rx = { range: [8, 10] };
  const miss = d => rec('squat', d, 60, [7, 6, 5]);
  assert.equal(step('squat', [miss(7)], { level: 'beginner', role: 'main', rx }).kind, 'hold');
  assert.deepEqual(['kind', 'kg'].map(k => step('squat', [miss(14), miss(7)], { level: 'beginner', role: 'main', rx })[k]), ['deload', 52.5]);   // phase 4a: two misses, not three
  assert.equal(step('squat', [rec('squat', 7, 60, [8, 8, 8], 0)], { level: 'beginner', role: 'main', rx }).kind, 'hold', 'Важко: no step');
  // the same data on a compound (not main) beginner needs the top of the range
  assert.equal(step('leg_press', [rec('leg_press', 7, 100, [8, 8, 8])], { level: 'beginner', role: 'compound', rx }).kind, 'hold');
});

// ---------- bodyweight ----------
test('bodyweight: reps up to the top of the range, then a harder variant of the chain, then added load', () => {
  const bw = id => !!ex(id)?.bw;
  const st = (id, reps, rx = { range: [5, 12] }) => bodyweightStep({ ex: ex(id), exps: exposures([{ date: '2026-11-20T10:00:00Z', exercises: [{ id, sets: reps.map(r => ({ w: 0, r })) }] }], id), rx, isBw: bw });
  assert.deepEqual([st('push_up', [10, 9, 8]).kind, st('push_up', [10, 9, 8]).reps], ['reps', 9]);
  assert.equal(st('pull_up', [12, 12, 12]).kind, 'load');   // top of the chain: nothing harder, so added load
  const inc = st('incline_push_up', [12, 12, 12]); assert.deepEqual([inc.kind, inc.to], ['harder', 'push_up']);
  const pu = st('push_up', [12, 12, 12]); assert.deepEqual([pu.kind, pu.to], ['harder', 'decline_push_up']);
  const dec = st('decline_push_up', [12, 12, 12]); assert.deepEqual([dec.kind, dec.addKg], ['load', 2.5]);   // the step before it in the chain is a loaded press, not a bodyweight variant
  assert.equal(bodyweightStep({ ex: ex('push_up'), exps: [], rx: RX }), null);
  const a = adviseBodyweight({ ex: ex('incline_push_up'), history: [{ date: '2026-11-20T10:00:00Z', exercises: [{ id: 'incline_push_up', sets: [12, 12, 12].map(r => ({ w: 0, r })) }] }], rx: { range: [5, 12] }, isBw: bw });
  assert.equal(a.why.key, 'prog.bw.harder');
});

// ---------- «Сила» wave ----------
test('«Сила» wave: weeks 1-4 differ per the audit table (top reps / RIR, back-offs, volume day, accessories, deload)', () => {
  const p = (id, week, o = {}) => prescribe(ex(id), { goal: 'strength', level: 'intermediate', anchor: true, week, ...o });
  const tops = [1, 2, 3, 4].map(w => p('squat', w));
  assert.deepEqual(tops.map(t => [t.range[0], t.rir[0], t.rir[1], t.sets, t.pct]), [[5, 3, 3, 4, 0.1], [4, 2, 2, 4, 0.1], [3, 1, 2, 4, 0.1], [3, 3, 3, 2, 0.15]]);
  assert.deepEqual(tops.map(t => t.week), [1, 2, 3, 4]);
  const vol = [1, 2, 3, 4].map(w => p('bench_press', w, { anchor: false }));
  assert.deepEqual(vol.map(t => [t.sets, t.range[0], t.rir[0]]), [[4, 6, 3], [4, 6, 2], [4, 5, 2], [2, 5, 4]]);
  const acc = [1, 2, 3, 4].map(w => p('db_lateral_raise', w, { anchor: false }));
  assert.deepEqual(acc.map(t => t.rir), [[2, 2], [1, 2], [1, 1], [2, 2]]);
  assert.equal(acc[3].sets, 1, 'week 4 halves the accessory sets (2 -> 1)');
  assert.equal(acc[0].sets, 2);
  // the wave does not touch other goals, beginners, or core
  assert.deepEqual(prescribe(ex('squat'), { goal: 'gain', level: 'intermediate', anchor: true, week: 3 }), prescribe(ex('squat'), { goal: 'gain', level: 'intermediate', anchor: true }));
  assert.equal(prescribe(ex('squat'), { goal: 'strength', level: 'beginner', anchor: true, week: 3 }).week, undefined);
  assert.equal(prescribe(ex('plank'), { goal: 'strength', level: 'intermediate', week: 3 }).week, undefined);
  assert.equal(waveOf(5).week, 1);
});
test('wave week counts whole calendar weeks from the start, 1 without a start', () => {
  const wk = (start, now) => waveWeek(start, Date.parse(now));
  assert.equal(wk(null, '2026-12-01'), 1);
  assert.equal(wk('2026-11-02T10:00:00Z', '2026-11-04T10:00:00Z'), 1);
  assert.equal(wk('2026-11-02T10:00:00Z', '2026-11-09T10:00:00Z'), 2);
  assert.equal(wk('2026-11-02T10:00:00Z', '2026-11-30T10:00:00Z'), 1);   // week 5 wraps to 1
  assert.equal(wk('2026-11-02T10:00:00Z', '2026-11-25T10:00:00Z'), 4);
});
test('wave top load comes from the e1RM of the top sets, snapped down; the deload week is lighter', () => {
  const h = [rec('squat', 14, 100, [5], 2), rec('squat', 7, 100, [5], 2)];
  const wk = week => adviseLoad({ ex: ex('squat'), plannedReps: 5, history: h, now: NOW, level: 'intermediate', rx: prescribe(ex('squat'), { goal: 'strength', level: 'intermediate', anchor: true, week }) });
  // e1RM of 100 x 5 at 2 in reserve = 123.3; load = e1RM / (1 + (reps + RIR) / 30), snapped down to 2.5 kg
  assert.deepEqual([1, 2, 3, 4].map(w => wk(w).kg), [95, 102.5, 105, 102.5]);   // week 4 (3 @ RIR 3) is lighter than week 3 (3 @ RIR 2)
  assert.equal(wk(2).why.key, 'prog.wave'); assert.equal(wk(2).why.vars.k, 2);
});

// ---------- return after a break (Part D) ----------
test('D.2 table: load factor by gap x level, sets by gap', () => {
  const f = (gap, lvl) => returnPlan(gap, lvl).factor;
  assert.deepEqual([5, 7].map(g => f(g, 'beginner')), [1, 1]);
  for (const l of ['beginner', 'intermediate', 'advanced']) assert.equal(f(14, l), 1, '8-14 days keep the load');
  assert.deepEqual(['beginner', 'intermediate', 'advanced'].map(l => f(18, l)), [0.95, 0.95, 1]);
  assert.deepEqual(['beginner', 'intermediate', 'advanced'].map(l => f(25, l)), [0.9, 0.925, 0.95]);
  assert.deepEqual(['beginner', 'intermediate', 'advanced'].map(l => f(45, l)), [0.85, 0.875, 0.9]);
  assert.deepEqual(['beginner', 'intermediate', 'advanced'].map(l => returnPlan(70, l).f ?? null), [null, 0.75, 0.8]);
  assert.equal(returnPlan(5, 'intermediate').probe, false); assert.equal(returnPlan(12, 'intermediate').probe, true);
  assert.deepEqual([returnPlan(12, 'x').rirPlus, returnPlan(18, 'x').rirPlus, returnPlan(18, 'x').noSingles, returnPlan(12, 'x').noSingles], [0, 1, true, false]);
  // sets: 3 -> 3 at 9 days, 2 at 12 days on a main lift only, 2 at 18 (min 2), x0.7 at 25 (4 -> 3), x0.6 at 45 (4 -> 2)
  assert.equal(returnSets(3, returnPlan(9, 'intermediate'), { main: true }), 3);
  assert.equal(returnSets(3, returnPlan(12, 'intermediate'), { main: true }), 2);
  assert.equal(returnSets(3, returnPlan(12, 'intermediate'), { main: false }), 3);
  assert.equal(returnSets(3, returnPlan(18, 'intermediate'), { main: false }), 2);
  assert.equal(returnSets(2, returnPlan(18, 'intermediate'), { main: false }), 2);
  assert.equal(returnSets(4, returnPlan(25, 'intermediate'), {}), 3);
  assert.equal(returnSets(4, returnPlan(45, 'intermediate'), {}), 2);
  assert.equal(returnSets(3, returnPlan(5, 'intermediate'), { main: true }), 3);
});
test('D.4 test cases: gap 5 d same load, no probe; gap 12 d intermediate same load + probe; gap 25 d beginner squat 60 -> 52.5; illness -5 % and no heavy work', () => {
  const eq = normEquip(null);
  assert.equal(returnLoad(60, returnPlan(5, 'intermediate'), { impl: 'bar', eq }), null);
  assert.equal(returnLoad(60, returnPlan(12, 'intermediate'), { impl: 'bar', eq }), null);
  assert.equal(returnPlan(12, 'intermediate').probe, true);
  assert.equal(returnLoad(60, returnPlan(25, 'beginner'), { impl: 'bar', eq }), 52.5);
  const ill = returnPlan(25, 'beginner', 'ill');
  assert.equal(ill.factor.toFixed(2), '0.85'); assert.equal(returnLoad(60, ill, { impl: 'bar', eq }), 50); assert.equal(ill.noSingles, true); assert.equal(ill.rirPlus, 1);
  assert.equal(returnPlan(10, 'advanced', 'injury').setsMult, 0.6);
  assert.equal(returnLoad(21, returnPlan(25, 'beginner'), { impl: 'bar', eq }), 20, 'never below the bar');
});
test('D.3 probe: Легко restores the pre-break load inside 21 days; Якраз keeps; Важко or reps below the floor go down a step and drop a set', () => {
  const eq = normEquip(null), o = { range: [8, 10], w: 54, pre: 60, impl: 'bar', eq };
  assert.deepEqual(['kg', 'kind', 'dropSet'].map(k => probeResult({ ...o, tap: 'easy', reps: 10, gap: 18, w: 52.5 })[k]), [60, 'up', false]);
  assert.equal(probeResult({ ...o, tap: 'easy', reps: 10, gap: 40, w: 52.5 }).kg, 55, 'a long gap: one step, not all the way');
  assert.deepEqual(['kg', 'kind'].map(k => probeResult({ ...o, tap: 'ok', reps: 9, gap: 18, w: 52.5 })[k]), [52.5, 'keep']);
  const hard = probeResult({ ...o, tap: 'hard', reps: 9, gap: 18, w: 52.5 }); assert.deepEqual([hard.kg, hard.kind, hard.dropSet], [50, 'down', true]);
  assert.equal(probeResult({ ...o, tap: 'ok', reps: 6, gap: 18, w: 52.5 }).kind, 'down');
});
test('the session after a cut return climbs half the way back to the pre-break load (at least one step); a hard session holds', () => {
  const eq = normEquip(null);
  const at = (d, w, reps, rir) => exposures([rec('squat', d, w, reps, rir)], 'squat')[0];
  const climb = (lastW, preW, rir) => returnClimb({ last: at(7, lastW, [8, 8, 8], rir), prev: { ...at(30, preW, [8, 8, 8]) }, impl: 'bar', eq });
  assert.deepEqual([climb(95, 100, 2).kind, climb(95, 100, 2).kg], ['climb', 97.5]);
  assert.equal(climb(80, 100, 2).kg, 90);
  assert.equal(climb(100, 100, 2), null);
  assert.equal(climb(95, 100, 0).kind, 'hold');
  assert.equal(climb(97.5, 100, 2).kg, 100);
});
test('adviseLoad end to end: 25 days off cuts, 12 days keeps, 5 days progresses, 70 days restarts from 75 % of the e1RM load', () => {
  const sq = daysAgo => [rec('squat', daysAgo, 100, [8, 8, 8], 2)];
  const a25 = adv('squat', sq(25), { level: 'intermediate' });
  assert.deepEqual([a25.kind, a25.kg, a25.probe, a25.pre], ['return', 92.5, true, 100]);   // 100 x 0.925 = 92.5
  const a12 = adv('squat', [rec('squat', 12, 100, [10, 10, 10], 2)]);
  assert.equal(a12.kind, 'up'); assert.equal(a12.kg, 102.5);
  assert.equal(adv('squat', sq(12)), null, 'short break, no top of the range: same load, nothing to suggest');
  const a70 = adv('squat', sq(70), { level: 'intermediate' });
  assert.equal(a70.kind, 'stale'); assert.equal(a70.kg, 70);   // e1RM 133.3, load for 10 reps at RIR 2 = 95.2, x 0.75 = 71.4, floored to the 2.5 kg grid
  assert.equal(adv('squat', [rec('squat', 40, 100, [8, 8, 8], 2)], { level: 'advanced' }).kg, 90);   // 100 x 0.9
});

// ---------- schema ----------
test('state v7 -> v8: model.meso added, junk dropped, idempotent', () => {
  const v7 = { ...fresh(), v: 7, history: [{ wid: 'a', exercises: [] }] };
  delete v7.model.meso;
  const s = migrate(v7);
  assert.equal(s.v, 9); assert.deepEqual(s.model.meso, { start: null }); assert.equal(s.history.length, 1);
  assert.deepEqual(migrate(JSON.parse(JSON.stringify(s))), s);
  assert.equal(migrate({ ...fresh(), model: { meso: { start: '2026-11-02T10:00:00Z' } } }).model.meso.start, '2026-11-02T10:00:00Z');
  assert.equal(migrate({ ...fresh(), model: { meso: { start: 'zzz' } } }).model.meso.start, null);
  assert.equal(migrate({ ...fresh(), model: { meso: 5 } }).model.meso.start, null);
});

// ---------- 12-week replay ----------
// A synthetic lifter: true e1RM grows `g` per week, reps = what the load allows at `rir` in reserve minus fatigue per set (own arithmetic, not the app's).
function replay({ id, level, e1, g, weeks, perWeek = 2, rx, fatigue = [0, 0, 1, 2], rir = 2, cap = 20, start = 0.6 }) {
  const history = []; const out = []; let W = null;
  const e = ex(id), eq = normEquip(null);
  for (let wk = 0; wk < weeks; wk++) for (let k = 0; k < perWeek; k++) {
    const t = NOW - (weeks * 7 - (wk * 7 + k * 3)) * day;
    const true1 = e1 * (1 + g * wk);
    const a = !history.length ? null : adviseLoad({ ex: e, plannedReps: `${rx.range[0]}–${rx.range[1]}`, history, now: t, level, rx, equip: eq });
    const prev = W;
    if (a) W = a.kg; else if (W == null) W = snap(start * true1, implOf(e), eq, 'down');
    const top = Math.min(cap, Math.floor(30 * (true1 / W - 1)) - rir);
    const reps = fatigue.slice(0, 4).map(f => Math.max(1, Math.min(rx.range[1], top - f)));
    history.push({ date: new Date(t).toISOString(), exercises: [{ id, sets: reps.map((r, i) => ({ w: W, r, ...(i === 0 ? { rir } : {}) })) }] });
    out.push({ wk, W, prev, reps, true1, a });
  }
  return out;
}
const onGrid = w => Math.abs(((w - 20) / 2.5) - Math.round((w - 20) / 2.5)) < 1e-9 && w >= 20;
const safe = out => out.every((s, i) => onGrid(s.W) && s.W <= s.true1 * 1.0 + 1e-9 && (s.prev == null || s.W <= 1.1 * s.prev + 2.5 + 1e-9));
test('12-week replay, beginner: the load climbs, stays loadable and under the rails', () => {
  const out = replay({ id: 'bench_press', level: 'beginner', e1: 50, g: 0.04, weeks: 12, perWeek: 3, rx: { range: [8, 10], role: 'main', row: 'main', rir: [3, 3] } });
  assert.ok(safe(out));
  assert.ok(out[out.length - 1].W >= out[0].W + 10, `${out[0].W} -> ${out[out.length - 1].W}`);
});
test('12-week replay, intermediate: double progression keeps moving (slower), stays safe', () => {
  const out = replay({ id: 'bench_press', level: 'intermediate', e1: 90, g: 0.012, weeks: 12, rx: { range: [6, 10], role: 'main', row: 'main', rir: [2, 2] } });
  assert.ok(safe(out));
  assert.ok(out[out.length - 1].W > out[0].W, `${out[0].W} -> ${out[out.length - 1].W}`);
});
test('12-week replay, stalled lifter inside the range: the weight holds, never cut and never a sawtooth (phase 4a)', () => {
  const out = replay({ id: 'bench_press', level: 'intermediate', e1: 80, g: 0, weeks: 12, rx: { range: [8, 10], role: 'main', row: 'main', rir: [2, 2] }, fatigue: [0, 0, 1, 2], rir: 1, start: 0.78 });
  assert.ok(safe(out));
  assert.ok(out.every((s, i) => !i || s.W >= out[i - 1].W), 'the load never drops while the lifter stays inside the range');
  assert.ok(!out.some(s => s.a?.why?.key === 'prog.deload'), 'no deload inside the range');
});
test('12-week replay, a load that is really too heavy: one reactive deload, then no sawtooth', () => {
  const out = replay({ id: 'bench_press', level: 'intermediate', e1: 80, g: 0.01, weeks: 12, rx: { range: [8, 10], role: 'main', row: 'main', rir: [2, 2] }, fatigue: [0, 0, 1, 2], rir: 1, start: 0.93 });
  assert.ok(safe(out));
  const drops = out.filter((s, i) => i && s.W < out[i - 1].W).length;
  assert.ok(out.some(s => s.a?.why?.key === 'prog.deload'), 'the reactive deload fired');
  assert.ok(drops <= 2, `${drops} drops: ${out.map(s => s.W).join(' ')}`);
  assert.ok(out.slice(-8).every((s, i, a) => !i || s.W >= a[i - 1].W), 'it settles: the last weeks never drop again');
});
test('12-week replays: the weight never falls for a lifter who keeps growing (monotonic, no sawtooth); a fast beginner meets the wall once', () => {
  const beg = replay({ id: 'bench_press', level: 'beginner', e1: 50, g: 0.04, weeks: 12, perWeek: 3, rx: { range: [8, 10], role: 'main', row: 'main', rir: [3, 3] } });
  assert.ok(beg.filter((s, i) => i && s.W < beg[i - 1].W).length <= 1, beg.map(s => s.W).join(' '));
  for (const [id, level, e1, g, rx] of [['bench_press', 'intermediate', 90, 0.012, { range: [6, 10], role: 'main', row: 'main', rir: [2, 2] }], ['leg_extension', 'intermediate', 60, 0.01, { range: [10, 15], role: 'iso', row: 'iso', rir: [1, 2] }]]) {
    const out = replay({ id, level, e1, g, weeks: 12, perWeek: 3, rx });
    assert.ok(out.every((s, i) => !i || s.W >= out[i - 1].W), `${id}: ${out.map(s => s.W).join(' ')}`);
  }
});
