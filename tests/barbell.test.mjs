// Plate calculator (F12) and warm-up ramp (F13): plate maths, ramp rounding, and that warm-up sets never count.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = {};
globalThis.addEventListener = () => {};
globalThis.document = { addEventListener() {}, visibilityState: 'visible' };
globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: k => { delete store[k]; } };
const { lightWarmup, warmupIndexes, platesPerSide, warmupRamp, firstCompoundIndex, syncWarmups, usesPlates, PLATES, BAR_KG } = await import('../app/js/domain/barbell.js');
const { replace, fresh, load } = await import('../app/js/core/state.js');
const session = await import('../app/js/core/session.js');
const { volume, prs } = await import('../app/js/domain/progress.js');
const { lastSession } = await import('../app/js/domain/suggest.js');
const { exById } = await import('../app/js/domain/plan.js');

const sum = r => r.perSide.reduce((a, p) => a + p.kg * p.count, 0);
const count = r => r.perSide.reduce((a, p) => a + p.count, 0);

test('plates per side: bar 20 kg, standard plates, fewest plates', () => {
  assert.deepEqual(PLATES, [25, 20, 15, 10, 5, 2.5, 1.25]);
  assert.deepEqual(platesPerSide(20).perSide, []);                         // empty bar
  assert.deepEqual(platesPerSide(60).perSide, [{ kg: 20, count: 1 }]);
  assert.deepEqual(platesPerSide(100).perSide.map(p => p.kg * p.count).reduce((a, b) => a + b), 40);
  assert.equal(count(platesPerSide(100)), 2);                              // 25+15 or 20+20, never 4 plates
  assert.deepEqual(platesPerSide(62.5).perSide, [{ kg: 20, count: 1 }, { kg: 1.25, count: 1 }]);
  assert.deepEqual(platesPerSide(140).perSide, [{ kg: 25, count: 2 }, { kg: 10, count: 1 }]);
  for (const t of [30, 42.5, 55, 77.5, 97.5, 142.5, 200]) {
    const r = platesPerSide(t);
    assert.equal(r.ok, true);
    assert.equal(20 + 2 * sum(r), t, `plates add up for ${t}`);
    assert.equal(r.remainder, 0);
  }
});

test('plates: lighter than the bar and unmakeable weights', () => {
  assert.equal(platesPerSide(15).ok, false);
  assert.equal(platesPerSide('abc').ok, false);
  const r = platesPerSide(61);                                              // 1 kg is below the smallest pair
  assert.equal(r.ok, true);
  assert.equal(r.remainder, 1);
  assert.equal(20 + 2 * sum(r), 60);
});

test('usesPlates: barbell lifts only', () => {
  assert.equal(usesPlates(exById('bench_press')), true);
  assert.equal(usesPlates(exById('squat')), true);
  assert.equal(usesPlates({ equip: 'dumbbell', id: 'x' }), false);
  assert.equal(usesPlates(exById('t_bar_row')), false);
  assert.equal(usesPlates(null), false);
});

test('warm-up ramp: ~50% x 8 then ~70% x 5, 2,5 kg steps, never under the bar', () => {
  assert.deepEqual(warmupRamp(80), [{ w: 40, r: 8 }, { w: 55, r: 5 }]);
  assert.deepEqual(warmupRamp(100), [{ w: 50, r: 8 }, { w: 70, r: 5 }]);
  assert.deepEqual(warmupRamp(62.5), [{ w: 32.5, r: 8 }, { w: 45, r: 5 }]);
  assert.deepEqual(warmupRamp(40), [{ w: 20, r: 8 }, { w: 27.5, r: 5 }]);
  for (const kg of [35, 47.5, 72.5, 120, 187.5]) for (const s of warmupRamp(kg)) { assert.ok(s.w >= BAR_KG && s.w < kg && s.w % 2.5 === 0); }
  assert.deepEqual(warmupRamp(30), [{ w: 20, r: 10 }]);                     // within bar + 10: one empty-bar set (engine phase 0; was [])
  assert.deepEqual(warmupRamp(32.5), [{ w: 20, r: 8 }]);                    // ratio < 1.75: one step (was 20 + 22,5)
  assert.deepEqual(warmupRamp(20), []);
  assert.deepEqual(warmupRamp(''), []);
});

const slot = (id, w = '') => ({ id, muscle: 'x', sets: 4, reps: 10, skipped: false, prefill: null, log: Array.from({ length: 4 }, () => ({ w, r: '10', done: false })) });

test('only the first compound of a movement family gets warm-ups (batch 13), and they follow its first working weight', () => {
  const ex = [slot('db_curl'), slot('bench_press', '80'), slot('squat', '100')];
  assert.equal(firstCompoundIndex(ex), 1);
  syncWarmups(ex);
  assert.deepEqual(ex[1].warm.map(r => [r.w, r.r]), [['40', '8'], ['55', '5']]);
  assert.equal(ex[0].warm, undefined);
  assert.ok(ex[2].warm, 'the squat is a different family (legs) from the press: it keeps its own ramp');
  ex[1].log[0].w = '100'; syncWarmups(ex);
  assert.deepEqual(ex[1].warm.map(r => r.w), ['50', '70']);                 // auto rows follow
  ex[1].warm[0].w = '45'; ex[1].warm[0].auto = false; ex[1].log[0].w = '60'; syncWarmups(ex);
  assert.deepEqual(ex[1].warm.map(r => r.w), ['45', '42.5']);               // edited row stays, auto row follows
  ex[1].skipped = true; syncWarmups(ex);                                    // skip drops that lift's ramp; a later press of the same family would take it over
  assert.equal(ex[1].warm, undefined);
  assert.ok(ex[2].warm);
  const rows = [slot('bench_press', '80'), slot('overhead_press', '40'), slot('barbell_row', '60')];
  syncWarmups(rows);
  assert.ok(rows[0].warm && !rows[1].warm, 'bench is warmed up, the overhead press (same push family) is not');
  assert.ok(rows[2].warm, 'the row is a pull: its own ramp');
  rows[0].skipped = true; syncWarmups(rows);
  assert.equal(rows[0].warm, undefined); assert.ok(rows[1].warm, 'skip hands the push ramp to the overhead press');
});

test('warm-up sets stay out of volume, PRs and suggestions', () => {
  const st = fresh();
  st.profile = { goal: 'gain', level: 'intermediate', location: 'gym', injuries: [], equipment: ['barbell', 'dumbbells', 'bench', 'pullup_bar', 'machines', 'cables'] };
  st.settings.split = 'fb3'; st.rotation = 0;
  replace(st);
  const w = session.startWorkout({ sleep: 8, energy: 4, pains: [], where: 'gym' });
  const i = firstCompoundIndex(w.exercises);
  assert.ok(i >= 0, 'plan has a compound');
  const x = w.exercises[i];
  x.log.forEach(l => { l.w = '80'; l.r = '10'; l.done = true; });
  syncWarmups(w.exercises);
  // Batch A: a prescribed main lift gets the intensity-keyed ramp (bar x 10, then 45 / 65 %); engine phase 4b (F12) keeps the whole ramp: the bar, then steps of at most 20 % up to 80 % of the work load
  assert.equal(x.warm.length, 4);
  x.warm.forEach(l => { l.done = true; });
  const rec = session.commitWorkout();
  const re = rec.exercises[i];
  assert.equal(x.sets, 3, 'an intermediate gain main lift is 3 sets');   // literal, not derived
  assert.equal(re.sets.length, 3, 'only working sets recorded as sets');
  assert.ok(re.sets.every(s => s.w === 80));
  assert.deepEqual(re.warmups, [{ w: 20, r: 10 }, { w: 35, r: 5 }, { w: 50, r: 3 }, { w: 65, r: 2 }]);
  const own = re.sets.reduce((a, s) => a + s.w * s.r, 0);
  const others = rec.exercises.filter((_, k) => k !== i).reduce((a, y) => a + y.sets.reduce((b, s) => b + s.w * s.r, 0), 0);
  assert.equal(volume(rec), own + others, 'volume ignores warm-ups');
  assert.equal(prs(load()).find(p => p.id === x.id).weight.w, 80, 'PR is the working weight');
  assert.equal(lastSession(load().history, x.id).w, 80);
  assert.equal(load().lastWeights[x.id].w, 80);
});

const mslot = (id, muscle, w = '', skipped = false) => ({ ...slot(id, w), muscle, skipped });

test('light warm-up: one ~50% x 10 set, 2,5 kg steps, nothing for light or missing weights', () => {
  assert.deepEqual(lightWarmup(30), [{ w: 15, r: 10 }]);
  assert.deepEqual(lightWarmup(22), [{ w: 10, r: 10 }]);
  assert.deepEqual(lightWarmup(10), [{ w: 5, r: 10 }]);
  assert.deepEqual(lightWarmup(9), []);
  assert.deepEqual(lightWarmup(''), []);
  assert.deepEqual(lightWarmup(null), []);
});

test('batch 13: only the first compound of each movement family is warmed up; isolation lifts and later presses are not', () => {
  const ex = [mslot('bench_press', 'chest', '80'), mslot('incline_db_press', 'chest', '30'), mslot('overhead_press', 'shoulders', '40'),
    mslot('lateral_raise', 'shoulders', '10'), mslot('triceps_pushdown', 'triceps', '30')];
  syncWarmups(ex);
  assert.deepEqual(ex[0].warm.map(r => [r.w, r.r]), [['40', '8'], ['55', '5']]);   // push opener: two sets
  assert.equal(ex[1].warm, undefined);                                             // same muscle
  assert.equal(ex[2].warm, undefined);                                             // another press: same family, no second ramp
  assert.equal(ex[3].warm, undefined);
  assert.equal(ex[4].warm, undefined);                                             // no light opener for a pushdown
  assert.ok(ex.every(x => !x.warm || x.warm.every(r => r.auto && !r.done)));
  // a full-body day: one ramp per family (legs, push, pull), never more than 2 sets each below a very heavy single
  const fb = [mslot('squat', 'quads', '100'), mslot('bench_press', 'chest', '80'), mslot('barbell_row', 'back', '70'), mslot('romanian_deadlift', 'hamstrings', '90')];
  syncWarmups(fb);
  assert.deepEqual(fb.map(x => x.warm?.length || 0), [2, 2, 2, 0], 'RDL follows the squat in the legs family: no ramp');
});

test('bodyweight openers and skipped exercises: warm-ups skip or move on', () => {
  const ex = [mslot('pushup', 'chest', ''), mslot('bench_press', 'chest', '60', false), mslot('plank', 'core', '')];
  syncWarmups(ex);
  assert.equal(ex[0].warm, undefined, 'no weight, no warm-up');
  assert.ok(ex[1].warm, 'first compound keeps its ramp');
  assert.equal(ex[2].warm, undefined);
  const ey = [mslot('db_curl', 'biceps', '14'), mslot('hammer_curl', 'biceps', '12')];
  syncWarmups(ey);
  assert.equal(ey[0].warm.length, 1); assert.equal(ey[1].warm, undefined);
  ey[0].skipped = true; syncWarmups(ey);                                            // skip hands the opener role on
  assert.equal(ey[0].warm, undefined); assert.equal(ey[1].warm.length, 1);
  assert.deepEqual([...warmupIndexes(ey)], [1]);
});

test('warm-ups on every muscle opener still never count as volume, sets or PRs', () => {
  const st = fresh();
  st.profile = { goal: 'gain', level: 'intermediate', location: 'gym', injuries: [], equipment: ['barbell', 'dumbbells', 'bench', 'pullup_bar', 'machines', 'cables'] };
  st.settings.split = 'ppl'; st.rotation = 0;
  replace(st);
  const w = session.startWorkout({ sleep: 8, energy: 4, pains: [], where: 'gym' });
  w.exercises.forEach(x => x.log.forEach(l => { l.w = '40'; l.r = '10'; l.done = true; }));
  syncWarmups(w.exercises);
  const withWarm = w.exercises.filter(x => x.warm);
  assert.ok(withWarm.length >= 1 && withWarm.length <= 3, 'a push / pull / legs family carries the warm-up, never every muscle');
  withWarm.forEach(x => x.warm.forEach(l => { l.done = true; }));
  const rec = session.commitWorkout();
  assert.ok(rec.exercises.every(e => e.sets.every(s => s.w === 40)), 'only working sets in sets');
  assert.equal(volume(rec), rec.exercises.reduce((a, e) => a + e.sets.reduce((b, s) => b + s.w * s.r, 0), 0));
  assert.ok(prs(load()).every(p => !p.weight || p.weight.w === 40));
});

test('syncWarmups trims auto rows when the ramp shrinks, keeps manual and ticked ones', () => {
  const a = [slot('squat', '100')];
  syncWarmups(a);
  assert.equal(a[0].warm.length, 2);
  a[0].log[0].w = '8'; syncWarmups(a);
  assert.equal(a[0].warm, undefined);                                       // 8 kg: no ramp at all
  const b = [slot('squat', '100')];
  syncWarmups(b); b[0].warm.push({ w: '90', r: '3', done: false, auto: true });
  assert.equal(b[0].warm.length, 3);
  syncWarmups(b);
  assert.equal(b[0].warm.length, warmupRamp(100).length);                   // 3 auto rows -> 2-step ramp trims the extra one
  const c = [slot('squat', '100')];
  syncWarmups(c); c[0].warm[1].auto = false; c[0].log[0].w = '8'; syncWarmups(c);
  assert.deepEqual(c[0].warm.map(r => r.auto), [false]);                    // manual row survives, auto row goes
  const d = [slot('squat', '100')];
  syncWarmups(d); d[0].warm[1].done = true; d[0].log[0].w = '8'; syncWarmups(d);
  assert.equal(d[0].warm.length, 1);                                        // ticked row survives
});

test('B9 #12: a barbell warm-up is never lighter than the empty bar; light dumbbell/machine openers keep the 2,5 kg floor', () => {
  assert.deepEqual(lightWarmup(30, 20), [{ w: 20, r: 10 }]);   // 50% would be 15 kg: lifted to the bar
  assert.deepEqual(lightWarmup(20, 20), []);                   // the work is the bar: no ramp
  assert.deepEqual(lightWarmup(12, 2.5), [{ w: 5, r: 10 }]);
  const slot = (id, w) => ({ id, muscle: id, skipped: false, log: [{ w, r: '10', done: false }] });
  const c = [slot('barbell_curl', '30')];
  syncWarmups(c);
  assert.ok(c[0].warm.every(r => Number(r.w) >= 20), 'barbell curl warm-up >= 20 kg');
});
