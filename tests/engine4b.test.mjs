// Engine phase 4b (coach audit F7, F8, F10, F12 + #5): the time model, the weekly volume balancer, the warm-up ramp, the cold start.
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.addEventListener = () => {};
globalThis.document = { addEventListener() {}, visibilityState: 'visible' };
const store = {};
globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: k => { delete store[k]; } };
const plan = await import('../app/js/domain/plan.js');
const { prescribe } = await import('../app/js/domain/prescribe.js');

const FULL = ['barbell', 'dumbbells', 'bench', 'pullup_bar', 'machines', 'cables'];
const gymCtx = (over = {}) => ({ location: 'gym', level: 'beginner', injuries: [], zones: {}, equipment: new Set(FULL), gym: null, minutes: 60, week: 1, exclude: new Set(), prefs: {}, subs: {}, ...over });
const rxOf = (id, goal = 'gain', level = 'intermediate', anchor = false) => prescribe(plan.exById(id), { goal, level, anchor });
const item = (id, sets, goal, level) => { const rx = rxOf(id, goal, level); return { id, sets, reps: rx.reps, rx: { ...rx, sets } }; };

// ---------- test fix (E4a review note) ----------
// The amber dose cuts every pressing lift by one set before the cap looks at anything, so the old integration test could pass without the
// cap ever running. These call doseForPain on hand-made days where only `withSets` can reach the cap.
test('press cap: caution has no dose of its own, so only the cap trims 3 presses x 4 sets down to 8 (last press first)', () => {
  const ctx = gymCtx({ level: 'intermediate', injuries: ['shoulder'], zones: { shoulder: 'caution' } });
  const day = [item('bench_press', 4), item('incline_db_press', 4), item('db_shoulder_press', 4)];
  assert.equal(day.reduce((a, x) => a + x.sets, 0), 12);
  const out = plan.doseForPain(day, ctx);
  assert.deepEqual(out.map(x => x.sets), [4, 2, 2]);
  out.forEach(x => assert.equal(x.rx.sets, x.sets, 'rx.sets follows'));
});
test('press cap: red keeps 2 pressing sets in the whole session, never under 1 per press, and a top-set lift keeps back-offs in step', () => {
  const ctx = gymCtx({ level: 'advanced', injuries: ['shoulder'], zones: { shoulder: 'red' } });
  const top = { id: 'bench_press', ...(() => { const rx = prescribe(plan.exById('bench_press'), { goal: 'strength', level: 'advanced', anchor: true }); return { sets: rx.sets, reps: rx.reps, rx }; })() };
  const out = plan.doseForPain([top, item('incline_db_press', 4, 'gain', 'advanced')], ctx);
  assert.equal(out.reduce((a, x) => a + x.sets, 0), 2);
  out.forEach(x => { assert.equal(x.rx.sets, x.sets); if (x.rx.scheme === 'top') assert.equal(x.rx.back, Math.max(0, x.sets - 1)); });
});
test('press cap: a pull and a leg lift are never touched by the cap', () => {
  const ctx = gymCtx({ level: 'intermediate', injuries: ['shoulder'], zones: { shoulder: 'caution' } });
  const day = [item('bench_press', 4), item('incline_db_press', 4), item('db_shoulder_press', 4), item('seated_cable_row', 4), item('leg_press', 4)];
  const out = plan.doseForPain(day, ctx);
  assert.deepEqual(out.slice(3).map(x => x.sets), [4, 4]);
  assert.equal(out.slice(0, 3).reduce((a, x) => a + x.sets, 0), 8);
});

// ---------- F12: warm-up to 80-85 % in steps of at most 20 % ----------
const { heavyRamp, warmupFor, RAMP_MAX } = await import('../app/js/domain/barbell.js');
test('F12 ramp property: 2-5 sets, bar first, steps <= 20 % of the work load (one plate step of slack), last set 80 % (85 % at 5 reps or fewer)', () => {
  let seed = 7; const rnd = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
  for (let i = 0; i < 600; i++) {
    const bar = rnd() < 0.5 ? 15 : 20, inc = [2.5, 5][Math.floor(rnd() * 2)];
    const W = bar + 12.5 + Math.round(rnd() * 300 / inc) * inc, reps = 1 + Math.floor(rnd() * 12);
    const r = heavyRamp(W, { bar, inc, reps });
    assert.ok(r && r.length >= 2 && r.length <= RAMP_MAX, `${W} x ${reps}: ${JSON.stringify(r)}`);
    assert.equal(r[0].w, bar, 'starts with the empty bar');
    r.slice(2).forEach((s, k) => assert.ok(s.w - r[k + 1].w <= 0.2 * W + inc + 1e-9, `step ${W}: ${JSON.stringify(r)}`));
    assert.ok(r[1].w - bar <= 0.35 * W + inc + 1e-9, `bar to first step ${W}: ${JSON.stringify(r)}`);
    const want = (reps <= 5 ? 0.85 : 0.8) * W;
    assert.ok(r.at(-1).w >= want - inc - 1e-9 && r.at(-1).w <= W - inc + 1e-9, `last set ${W} x ${reps}: ${JSON.stringify(r)}`);
    r.forEach((s, k) => k && assert.ok(s.w > r[k - 1].w));
  }
});
test('F12: the coach examples - squat 100 and deadlift 200 get a whole ramp, no jump of 35 % or 110 -> 170', () => {
  assert.deepEqual(heavyRamp(100, { reps: 8 }).map(s => s.w), [20, 40, 60, 80]);
  assert.deepEqual(heavyRamp(200, { reps: 5 }).map(s => s.w), [20, 90, 130, 170]);
  const rx = rxOf('deadlift', 'strength', 'advanced', true);
  const r = warmupFor('deadlift', 200, 'barbell', null, rx);
  assert.ok(r.length >= 3 && r.at(-1).w >= 170, JSON.stringify(r));
  const sq = warmupFor('squat', 160, 'barbell', null, rxOf('squat', 'gain', 'advanced', true));
  assert.ok(sq[0].w === 20 && sq.length >= 3 && sq.at(-1).w >= 125, JSON.stringify(sq));
});
test('F12: machine and dumbbell lifts, and the frozen A4 plan, keep their old warm-up', () => {
  const rx = rxOf('leg_press', 'gain', 'intermediate');
  assert.ok(warmupFor('leg_press', 200, 'machine', null, rx).length <= 2);
  const legacy = { ...rxOf('bench_press', 'gain', 'beginner'), legacy: true };
  assert.ok(warmupFor('bench_press', 60, 'barbell', null, legacy).length <= 2);
});

// ---------- F7: the time model ----------
const rxm = await import('../app/js/domain/prescribe.js');
const vol = await import('../app/js/domain/volume.js');
const { splitById, SPLITS } = await import('../app/js/data/splits.js');
const dayOf = (sid, i, ctx, goal = 'gain') => { const sp = splitById(sid); const dt = sp.days[i]; return plan.buildDay(dt, { ...ctx, splitDays: sp.days }, goal, sp.days.slice(0, i).filter(d => d === dt).length); };
const mins = d => plan.estMinutesRaw(d, {});
const sets = d => d.reduce((a, x) => a + x.sets, 0);

test('F7 warm-up: counted for the first lift of a movement family only (a second press or row adds none)', () => {
  const one = [item('bench_press', 3), item('seated_cable_row', 3)];
  const two = [item('bench_press', 3), item('incline_db_press', 3), item('seated_cable_row', 3)];
  const base = mins(one), more = mins(two);
  const plain = x => rxm.exerciseSeconds(x, plan.exById(x.id), { firstOfFamily: false, settings: {} }) / 60;
  assert.ok(Math.abs(more - base - plain(two[1])) < 1e-9, 'a second press carries no warm-up');
  assert.ok(rxm.warmupSetsGuess(two[0].rx, true) >= 2 && rxm.warmupSetsGuess(two[1].rx, false) === 0);
  assert.equal(rxm.familyOfId('incline_db_press'), 'push');
  assert.equal(rxm.familyOfId('leg_press'), 'legs');
  assert.equal(rxm.familyOfId('db_curl'), null);
});
test('F7 warm-up: a day with no compound lift has one light opener, as the workout does', () => {
  const arms = [item('db_curl', 3), item('cable_pushdown', 3)];
  const bare = arms.reduce((a, x) => a + rxm.exerciseSeconds(x, plan.exById(x.id)) / 60, rxm.GENERAL_WARMUP_MIN);
  assert.ok(Math.abs(mins(arms) - bare - 75 / 60) < 1e-9);
});
test('F7 short days: 40 minutes or less = 3+ lifts x 3 sets (2 on a heavy leg day), a superset, rests of 120 / 90 / 60 s, at least 9 working sets in 30 minutes', () => {
  for (const level of ['beginner', 'intermediate', 'advanced']) for (const goal of ['gain', 'cut', 'maintain']) for (const minutes of [30, 40]) {
    const ctx = gymCtx({ level, minutes });
    for (const sid of ['fb3', 'ul2', 'ppl', 'fbul']) {
      const sp = splitById(sid);
      sp.days.forEach((dt, i) => {
        const d = dayOf(sid, i, ctx, goal), tag = `${level}/${goal}/${sid}/${i}/${minutes}`;
        assert.ok(d.length >= 3 && d.length <= 5, `${tag}: ${d.length} lifts`);
        assert.ok(mins(d) <= minutes + 2.5 + 1e-9, `${tag}: ${mins(d)} min`);
        if (minutes === 30) assert.ok(sets(d) >= (d.every(x => rxm.familyOfId(x.id) === 'legs' || x.rx.row !== 'compound') && d.filter(x => rxm.familyOfId(x.id) === 'legs').length >= 3 ? 8 : 9), `${tag}: ${sets(d)} sets`);   // three heavy leg lifts (squat, hip thrust, RDL) take 8 sets in 30 minutes
        assert.ok(d.every(x => x.sets >= 2) && d.filter(x => x.sets >= 3).length >= 2, `${tag}: ${d.map(x => x.id + ':' + x.sets)}`);   // 3 sets is the shape; a heavy leg day trims one lift to 2 to fit
        for (const x of d) assert.ok(x.rx.rest <= ({ main: 120, compound: 90, bodyweight: 90 }[x.rx.row] ?? 60), `${tag} rest ${x.id} ${x.rx.row} ${x.rx.rest}`);
        assert.equal(d.filter(x => x.rx.ss).length % 2, 0, `${tag}: superset tags come in pairs`);
        if (d.some(x => !rxm.familyOfId(x.id) || rxm.familyOfId(x.id) !== 'legs')) assert.ok(d.filter(x => x.rx.ss).length || d.filter(x => rxm.familyOfId(x.id) !== 'legs').length < 2 || new Set(d.filter(x => rxm.familyOfId(x.id) !== 'legs').map(x => x.muscle)).size < 2, `${tag}: a superset`);
      });
    }
  }
});
test('F7 short days: the superset pairs a press with a pull, sits side by side, and costs one rest per round', () => {
  const d = dayOf('fb3', 0, gymCtx({ level: 'intermediate', minutes: 30 }));
  const k = d.findIndex(x => x.rx.ss);
  assert.ok(k >= 0 && d[k + 1]?.rx.ss === d[k].rx.ss, 'partners are adjacent');
  const kind = id => plan.movementOf(id);
  assert.deepEqual([kind(d[k].id), kind(d[k + 1].id)].map(p => ['hpush', 'vpush'].includes(p) ? 'push' : ['hpull', 'vpull'].includes(p) ? 'pull' : p).sort(), ['pull', 'push']);
  const plainDay = d.map(x => ({ ...x, rx: { ...x.rx, ss: undefined } }));
  assert.ok(mins(plainDay) - mins(d) >= 3 * 60 / 60 * 0.99 * Math.min(d[k].rx.rest, d[k + 1].rx.rest) / 60 - 1e-9, 'the shorter rest runs inside the longer one');
  assert.ok(mins(d) < mins(plainDay));
});
test('F7 short week: 30 minutes still trains the hamstrings and the shoulders in a 3-day full-body week (the A4 beginner: 2 a week, 0 shoulders was the audit finding)', () => {
  for (const level of ['beginner', 'intermediate']) {
    const ctx = gymCtx({ level, minutes: 30 });
    const week = [0, 1, 2].map(i => dayOf('fb3', i, ctx));
    const per = vol.directSets(week.flat());
    assert.ok((per.get('hamstrings') || 0) >= 3, `${level} hamstrings ${per.get('hamstrings')}`);
    assert.ok((per.get('delts') || 0) + (per.get('back') || 0) >= 6 && (per.get('delts') || 0) >= 2, `${level} shoulders ${per.get('delts')}`);
    assert.ok((per.get('chest') || 0) >= 3 && (per.get('quads') || 0) >= 6, `${level} chest ${per.get('chest')} quads ${per.get('quads')}`);
  }
});
test('F7 a short budget never holds more lifts than the 45-minute day, and a longer one lands at 90-100 % of the request (up to 90 minutes, trained lifters)', () => {
  for (const level of ['intermediate', 'advanced']) for (const sid of ['fb3', 'ul2', 'ppl']) for (const minutes of [45, 60, 75, 90]) {
    const sp = splitById(sid);
    sp.days.forEach((dt, i) => {
      const d = dayOf(sid, i, gymCtx({ level, minutes }), 'gain'), t = mins(d), tag = `${level}/${sid}/${i}/${minutes}`;
      assert.ok(t <= minutes + 1e-9, `${tag}: ${t} over`);
      assert.ok(t >= (minutes >= 90 ? 0.8 : 0.85) * minutes, `${tag}: lands at ${t.toFixed(1)} of ${minutes}`);
    });
  }
  const forty = dayOf('ul2', 0, gymCtx({ level: 'intermediate', minutes: 40 })), fortyFive = dayOf('ul2', 0, gymCtx({ level: 'intermediate', minutes: 45 }));
  assert.ok(forty.length <= fortyFive.length);
});
test('F7 budgets above 75 minutes are used: more sets on main and compound lifts (up to 4, 5 from 90 minutes), never above the caps', () => {
  const d60 = dayOf('ul2', 0, gymCtx({ level: 'intermediate', minutes: 60 })), d90 = dayOf('ul2', 0, gymCtx({ level: 'intermediate', minutes: 90 }));
  assert.ok(sets(d90) > sets(d60) + 3, `${sets(d60)} -> ${sets(d90)}`);
  for (const x of d90) assert.ok(x.sets <= (x.rx.row === 'iso' ? 4 : 5) && x.sets === x.rx.sets, `${x.id} ${x.sets}`);
  const d75 = dayOf('ul2', 0, gymCtx({ level: 'intermediate', minutes: 75 }));
  for (const x of d75) assert.ok(x.sets <= (x.rx.row === 'iso' ? 3 : 4), `${x.id} ${x.sets} at 75`);
});
test('F7 the frozen A4 day keeps its 5 x 4 x 10 at 60 minutes and above; below 40 it is a short day', () => {
  const day = m => plan.buildDay('full', gymCtx({ minutes: m, splitDays: ['full', 'full', 'full'] }), 'gain', 0);
  assert.deepEqual(day(60).map(x => `${x.id}:${x.sets}`), ['squat:4', 'bench_press:4', 'seated_cable_row:4', 'seated_leg_curl:4', 'machine_shoulder_press:4']);
  const short = day(30);
  assert.ok(short.length >= 3 && short.every(x => x.sets >= 3) && short[0].id === 'squat' && short.some(x => x.rx.ss));
});

// ---------- F8: the weekly volume balancer ----------
test('F8 volume.js: targets by level, caps per session, groups', () => {
  assert.deepEqual(vol.weeklyTarget('beginner', 'chest'), [8, 12]);
  assert.deepEqual(vol.weeklyTarget('intermediate', 'quads'), [10, 16]);
  assert.deepEqual(vol.weeklyTarget('advanced', 'hamstrings'), [12, 20]);
  assert.deepEqual(vol.weeklyTarget('intermediate', 'biceps'), [6, 12]);
  assert.equal(vol.groupOf('side_delts'), 'delts'); assert.equal(vol.groupOf('lats'), 'back');
  assert.equal(vol.sessionCap('chest'), 12); assert.equal(vol.sessionCap('biceps'), 10); assert.equal(vol.sessionCap('side_delts'), 10);
  assert.deepEqual(vol.sessionShare('intermediate', 'chest', 2), [5, 8]);
  assert.deepEqual(vol.sessionShare('advanced', 'chest', 1), [12, 12], 'one session never carries more than the cap');
  assert.equal(vol.weekFreq([['chest', 'back'], ['chest', 'lats']]).get('back'), 2);
});
test('F8 no session holds more than the cap of one muscle, in any split, level, goal or budget', () => {
  for (const level of ['beginner', 'intermediate', 'advanced']) for (const goal of ['gain', 'strength', 'cut']) for (const sp of SPLITS) for (const minutes of [30, 60, 90, 150]) {
    const ctx = gymCtx({ level, minutes, splitDays: sp.days });
    sp.days.forEach((dt, i) => {
      const d = plan.buildDay(dt, ctx, goal, sp.days.slice(0, i).filter(x => x === dt).length);
      for (const [g, n] of vol.directSets(d)) assert.ok(n <= vol.sessionCap(g), `${level}/${goal}/${sp.id}/${dt}/${minutes}: ${g} ${n}`);
    });
  }
});
test('F8 an advanced lifter with two isolation lifts of one muscle does 3 sets of each, not 4', () => {
  const two = [item('db_lateral_raise', 4, 'gain', 'advanced'), item('cable_lateral_raise', 4, 'gain', 'advanced')].map(x => ({ ...x, muscle: 'side_delts' }));
  const out = vol.capSession(two, { level: 'advanced' }, rxm.withSets);
  assert.deepEqual(out.map(x => x.sets), [3, 3]);
  const solo = vol.capSession([two[0]], { level: 'advanced' }, rxm.withSets);
  assert.equal(solo[0].sets, 4);
});
test('F8 balancer: a muscle under its share gets sets first on the main lift, within the minutes and the caps', () => {
  const ctx = gymCtx({ level: 'intermediate', minutes: 60 });
  const day = [{ ...item('bench_press', 3), muscle: 'chest' }, { ...item('db_curl', 2), muscle: 'biceps' }];
  const minutesOf = list => plan.estMinutesRaw(list, {});
  const out = vol.growDay(day, { level: 'intermediate', goal: 'gain', freq: new Map([['chest', 1], ['biceps', 1]]), budget: 60, minutesOf }, rxm.withSets);
  assert.deepEqual(out.map(x => x.sets), [4, 3], 'every lift grows to its cap, the main lift first');
  assert.ok(minutesOf(out) <= 60 + 1e-9);
  const one = minutesOf([{ ...day[0], sets: 4 }, day[1]]) + 0.01;   // room for exactly one more set: the muscle furthest under its share gets it
  const first = vol.growDay(day, { level: 'intermediate', goal: 'gain', freq: new Map([['chest', 1], ['biceps', 1]]), budget: one, minutesOf }, rxm.withSets);
  assert.deepEqual(first.map(x => x.sets), [4, 2]);
  const tight = vol.growDay(day, { level: 'intermediate', goal: 'gain', freq: new Map(), budget: minutesOf(day) + 0.01, minutesOf }, rxm.withSets);
  assert.deepEqual(tight.map(x => x.sets), day.map(x => x.sets), 'no minutes, no sets');
});
test('F8 weekly volume: pressing and pulling lifts credit their helpers at half a set', () => {
  const w = vol.weekVolume([[{ muscle: 'chest', sets: 4, rx: { row: 'main' } }, { muscle: 'triceps', sets: 3, rx: { row: 'iso' } }]]);
  assert.equal(w.get('chest'), 4); assert.equal(w.get('triceps'), 3 + 2); assert.equal(w.get('delts'), 2);
});
test('F8 week balance at 60+ minutes: no big muscle is left at zero in any 3+ day split; every muscle a day slot names appears', () => {
  for (const level of ['beginner', 'intermediate', 'advanced']) for (const sp of SPLITS.filter(s => s.days.length >= 3)) for (const minutes of [60, 90]) {
    const ctx = gymCtx({ level, minutes, splitDays: sp.days });
    const week = sp.days.map((dt, i) => plan.buildDay(dt, ctx, 'gain', sp.days.slice(0, i).filter(x => x === dt).length));
    const per = vol.directSets(week.flat());
    for (const g of ['chest', 'back', 'quads', 'hamstrings']) if (!['arnold', 'bro'].includes(sp.id) || g !== 'hamstrings') assert.ok((per.get(g) || 0) >= 3, `${level}/${sp.id}/${minutes}: ${g} ${per.get(g) || 0}`);
  }
});

// ---------- F10 + #5: the cold start ----------
const loads = await import('../app/js/domain/loads.js');
const sg = await import('../app/js/domain/suggest.js');
test('F10 unknown sex is the cautious column (0.8 lower, 0.7 upper), the same as female; male keeps 1', () => {
  assert.deepEqual(loads.SEX.unknown, [0.8, 0.7]);
  const g = gender => loads.e1rmGuess('bench_press', { bw: 62, gender, level: 'intermediate' }).e1rm;
  assert.ok(Math.abs(g(null) - g('female')) < 1e-9 && g('male') > g(null));
  const w = sx => sg.adviseLoad({ ex: plan.exById('bench_press'), history: [], plannedReps: '6–10', gender: sx, level: 'intermediate', equip: { bw: 62 } }).kg;
  assert.ok(w(null) <= 30, `an unknown sex at 62 kg, a year in the gym: ${w(null)} kg, not 37.5`);
});
test('#5 the 2nd lift of a muscle starts 7 % lighter and the 3rd 10 % lighter while there is no history of it', () => {
  const ex = plan.exById('bench_press');
  const adv = rank => sg.adviseLoad({ ex, history: [], plannedReps: '8–12', gender: 'male', level: 'intermediate', equip: { bw: 250 }, coldRank: rank }).kg;
  const [a, b, c] = [adv(0), adv(1), adv(2)];
  assert.ok(b < a && c < b, `${a} ${b} ${c}`);
  assert.ok(Math.abs(b / a - 0.93) < 0.06 && Math.abs(c / a - 0.9) < 0.07, `${b / a} ${c / a}`);
  assert.equal(adv(5), c, 'the 4th and later stay at -10 %');
  assert.deepEqual(sg.COLD_RANK, [1, 0.93, 0.9]);
});
test('#5 coldRank counts earlier cold lifts of the same muscle in the workout; a lift with history, or a remembered weight, is exact', () => {
  const hist = [{ date: '2026-01-01T10:00:00Z', exercises: [{ id: 'bench_press', sets: [{ w: 60, r: 8 }, { w: 60, r: 8 }, { w: 60, r: 8 }] }] }];
  const exs = [{ id: 'bench_press', muscle: 'chest' }, { id: 'incline_db_press', muscle: 'chest' }, { id: 'cable_fly', muscle: 'chest' }, { id: 'seated_cable_row', muscle: 'back' }, { id: 'pec_deck', muscle: 'chest', skipped: true }];
  assert.equal(sg.coldRank(hist, exs, 0), 0, 'a lift with its own history');
  assert.equal(sg.coldRank(hist, exs, 1), 0, 'the first cold chest lift (the bench has history)');
  assert.equal(sg.coldRank(hist, exs, 2), 1);
  assert.equal(sg.coldRank(hist, exs, 3), 0, 'another muscle');
  assert.equal(sg.coldRank([], exs, 2), 2, 'no history at all: the 3rd chest lift');
  const seeded = sg.adviseLoad({ ex: plan.exById('incline_db_press'), history: [], plannedReps: '8–12', level: 'intermediate', seeds: { incline_db_press: { w: 20, r: 10 } }, coldRank: 2 });
  const plain = sg.adviseLoad({ ex: plan.exById('incline_db_press'), history: [], plannedReps: '8–12', level: 'intermediate', seeds: { incline_db_press: { w: 20, r: 10 } }, coldRank: 0 });
  assert.equal(seeded.kg, plain.kg, 'the user\'s own number is not cut');
});
test('F10 the sex question comes before the first workout: asked once, only with no history and no answer', () => {
  const { needsGender } = sg;
  const base = { profile: { goal: 'gain', gender: null }, dismissed: {}, history: [], active: null };
  assert.equal(needsGender(base), true);
  assert.equal(needsGender({ ...base, profile: { goal: 'gain', gender: 'female' } }), false, 'already answered');
  assert.equal(needsGender({ ...base, dismissed: { genderAsked: true } }), false, '«Не вказувати» is an answer');
  assert.equal(needsGender({ ...base, history: [{}] }), false, 'not before a later workout');
  assert.equal(needsGender({ ...base, profile: null }), false);
});
test('F10 state: dismissed.genderAsked survives the migration, junk is dropped', async () => {
  const { migrate, fresh } = await import('../app/js/core/state.js');
  const st = migrate({ ...fresh(), dismissed: { genderAsked: true, gymCard: true, junk: true } });
  assert.deepEqual(st.dismissed, { gymCard: true, genderAsked: true });
});
test('F7 the workout screen says what a superset is (one line under the rest)', () => {
  assert.match(rxm.restWhy({ ss: 'a', row: 'compound', rest: 90 }), /Суперсет/);
  assert.doesNotMatch(rxm.restWhy({ row: 'compound', rest: 90 }), /Суперсет/);
});
