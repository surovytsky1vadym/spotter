// Batch A (coach audit): exercise classes, class-based prescription, «Сила» goal, deadlift, heavy warm-up ramp, day templates, loadable suggestions, session length.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = {};
globalThis.addEventListener = () => {};
globalThis.document = { addEventListener() {}, visibilityState: 'visible' };
globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: k => { delete store[k]; } };
const { load, replace, fresh, migrate } = await import('../app/js/core/state.js');
const session = await import('../app/js/core/session.js');
const plan = await import('../app/js/domain/plan.js');
const rx = await import('../app/js/domain/prescribe.js');
const { heavyRamp, stackRamp, warmupFor, RAMP_MAX } = await import('../app/js/domain/barbell.js');
const { suggestWeight } = await import('../app/js/domain/suggest.js');
const { snap, normEquip, loadables } = await import('../app/js/domain/loads.js');
const { SPLITS, splitById, DAY_TYPES } = await import('../app/js/data/splits.js');
const { EXMETA } = await import('../app/js/data/exmeta.js');
const { LOAD_REF } = await import('../app/js/data/exload.js');
const { GOALS } = await import('../app/js/data/labels.js');

const FULL = ['barbell', 'dumbbells', 'bench', 'pullup_bar', 'machines', 'cables'];
const ctxOf = (level, o = {}) => ({ location: 'gym', level, injuries: [], equipment: new Set(FULL), exclude: new Set(), prefs: {}, subs: {}, ...o });
const ex = id => plan.exById(id);
const dayOf = (sid, i, c, goal) => { const sp = splitById(sid); const dt = sp.days[i]; return plan.buildDay(dt, c, goal, sp.days.slice(0, i).filter(d => d === dt).length); };

// ---------- C.1 classes ----------
test('C.1 classes: main lifts, compounds, isolation, core and bodyweight', () => {
  const role = id => rx.roleOf(ex(id));
  for (const id of ['squat', 'bench_press', 'deadlift', 'overhead_press', 'barbell_row', 'hip_thrust', 'front_squat']) assert.equal(role(id), 'main', id);
  for (const id of ['leg_press', 'chest_press_machine', 'lat_pulldown', 'romanian_deadlift', 'seated_cable_row', 'goblet_squat', 'db_shoulder_press']) assert.equal(role(id), 'compound', id);
  for (const id of ['barbell_curl', 'db_lateral_raise', 'cable_pushdown', 'seated_leg_curl', 'leg_extension']) assert.equal(role(id), 'iso', id);
  for (const id of ['plank', 'dead_bug', 'standing_calf_raise']) assert.equal(role(id), 'core', id);
  for (const id of ['push_up', 'pull_up']) assert.equal(role(id), 'bodyweight', id);
});

// ---------- C.2 prescription ----------
test('C.2 prescription: reps, sets, RIR and rest differ by class and goal; cut keeps heavy work', () => {
  const p = (id, goal, level = 'intermediate', anchor = false) => rx.prescribe(ex(id), { goal, level, anchor });
  assert.deepEqual([p('squat', 'gain', 'intermediate', true).range, p('squat', 'gain', 'intermediate', true).rest, p('squat', 'gain', 'intermediate', true).sets], [[6, 10], 150, 3]);
  assert.deepEqual([p('db_lateral_raise', 'gain').range, p('db_lateral_raise', 'gain').rest], [[10, 15], 75]);
  assert.deepEqual([p('leg_press', 'gain').range, p('leg_press', 'gain').rest], [[8, 12], 120]);
  assert.deepEqual([p('plank', 'gain').range, p('plank', 'gain').rest], [[30, 45], 60]);
  assert.equal(p('standing_calf_raise', 'gain').rest, 60);
  const cut = p('squat', 'cut', 'intermediate', true);
  assert.deepEqual(cut.range, [5, 8]); assert.ok(cut.reps <= 8, 'T12: cut is not 4 x 12');
  assert.ok(!/вищий темп|12 повторень/.test(JSON.stringify(GOALS.find(g => g.id === 'cut'))), 'the cut hint no longer promises a faster pace');
  assert.equal(p('squat', 'gain', 'beginner', true).range[0], 8, 'beginner rep floor +2');
  assert.ok(p('squat', 'gain', 'beginner', true).rir[0] > p('squat', 'gain', 'intermediate', true).rir[0], 'beginner keeps one more rep in reserve');
  // main lifts rest longer than isolation, always
  for (const goal of ['gain', 'cut', 'maintain', 'strength']) for (const level of ['beginner', 'intermediate', 'advanced'])
    assert.ok(p('squat', goal, level, true).rest > p('db_curl', goal, level).rest, `${goal}/${level}`);
});

test('T1: the A4 contract keeps 4 x 10 and its rest pill follows the exercise (squat 120, cable row 90, leg curl 75)', () => {
  const day = plan.buildDay('full', ctxOf('beginner'), 'gain', 0);
  assert.deepEqual(day.map(x => `${x.id}:${x.sets}x${x.reps}`), ['squat:4x10', 'bench_press:4x10', 'seated_cable_row:4x10', 'seated_leg_curl:4x10', 'machine_shoulder_press:4x10']);
  const rest = id => rx.restFor(day.find(x => x.id === id).rx, { reps: 10, index: 1 });
  assert.deepEqual([rest('squat'), rest('seated_cable_row'), rest('seated_leg_curl')], [120, 90, 75]);
});

test('T13 / rest setting: auto follows the class, a fixed value overrides everything, compounds never under 90 s', () => {
  const squat = rx.prescribe(ex('squat'), { goal: 'gain', level: 'beginner', anchor: true });
  const raise = rx.prescribe(ex('db_lateral_raise'), { goal: 'gain', level: 'beginner' });
  assert.equal(rx.restFor(squat, { reps: 8 }, { restMode: 'fixed', restSec: 60 }), 60);
  assert.equal(rx.restFor(raise, { reps: 12 }, { restMode: 'fixed', restSec: 180 }), 180);
  assert.ok(rx.restFor(squat, { reps: 8 }, { restMode: 'auto', restSec: 60 }) >= 90);
  assert.equal(rx.restFor(raise, { reps: 12 }, { restMode: 'auto' }), 75);
  assert.equal(rx.restFor(null, {}, {}), 90, 'an old workout without a prescription keeps the global default');
});

// ---------- C.3 «Сила» ----------
test('«Сила»: goal is offered, deadlift exists with Ukrainian cues, exmeta, load reference and stress tags', () => {
  assert.ok(GOALS.some(g => g.id === 'strength' && /сильн/i.test(g.label)));
  const d = ex('deadlift');
  assert.ok(d && d.equip === 'barbell' && !d.catalog && /[а-яі]/i.test(d.name) && d.cues.length === 3 && d.cues.every(c => /[а-яі]/i.test(c)));
  assert.equal(EXMETA.deadlift.pattern, 'hinge'); assert.ok(EXMETA.deadlift.stress.lb_hinge >= 3);
  assert.deepEqual({ ...LOAD_REF.deadlift }, { lift: 'hinge', rel: 1.1 });
});

test('T2: intermediate strength, UL x2: bench anchor, top set + 3 back-offs at -10 %, 210 s rest, heavy warm-up', () => {
  const c = ctxOf('intermediate', { minutes: 75 });
  const up = dayOf('ul2', 0, c, 'strength');
  assert.equal(up[0].id, 'bench_press'); assert.ok(up[0].rx.anchor);
  assert.deepEqual([up[0].sets, up[0].rx.scheme, up[0].rx.back, up[0].rx.pct, up[0].reps], [4, 'top', 3, 0.1, 5]);
  assert.ok(rx.restFor(up[0].rx, { reps: 5, index: 0 }) >= 210);
  assert.ok(up.slice(1).every(x => x.reps > 5), 'no other exercise at 5 reps or fewer');
  const W = 100;
  const ramp = warmupFor('bench_press', W, 'barbell', null, up[0].rx);
  assert.ok(ramp.length >= 3 && ramp.length <= RAMP_MAX); assert.ok(ramp.at(-1).w >= 0.75 * W, 'the ramp reaches 75 % or more');
  const up2 = dayOf('ul2', 2, c, 'strength');   // second upper day (variant B) opens with the overhead press
  assert.equal(up2[0].id, 'overhead_press');
  const lo2 = dayOf('ul2', 3, c, 'strength');
  assert.equal(lo2[0].id, 'deadlift', 'lower B: the deadlift is the anchor');
  assert.equal(dayOf('ul2', 1, c, 'strength')[0].id, 'squat');
});

test('T5: beginner strength, full body x3: fives, no top set, no singles; deadlift anchors day B', () => {
  const c = ctxOf('beginner', { minutes: 60 });
  const a = dayOf('fb3', 0, c, 'strength');
  assert.equal(a[0].id, 'squat'); assert.deepEqual([a[0].sets, a[0].reps, a[0].rx.scheme], [3, 5, 'fives']);
  for (let i = 0; i < 3; i++) for (const x of dayOf('fb3', i, c, 'strength')) { assert.notEqual(x.rx.scheme, 'top'); assert.ok(x.reps >= 5, x.id); }
  assert.equal(dayOf('fb3', 1, c, 'strength')[0].id, 'deadlift');
});

test('top-set scheme: the workout starts back-offs 10 % under the remembered top weight and the top weight is what is remembered', () => {
  const st = fresh();
  st.profile = { goal: 'strength', level: 'intermediate', location: 'gym', injuries: [], equipment: FULL };
  st.settings.split = 'ul2'; st.settings.minutes = 75; st.rotation = 0;
  st.lastWeights.bench_press = { w: 80, r: 5, date: new Date().toISOString() };
  replace(st);
  const w = session.startWorkout({ sleep: 8, energy: 4, pains: [], where: 'gym' });
  const x = w.exercises[0];
  assert.equal(x.id, 'bench_press');
  assert.deepEqual(x.log.map(l => l.w), ['80', '70', '70', '70']);
  x.log.forEach(l => { l.r = '5'; l.done = true; });
  session.commitWorkout();
  assert.equal(load().lastWeights.bench_press.w, 80);
});

// ---------- warm-up ramp property ----------
test('heavy ramp property (500 random cases): strictly increasing, loadable, >= bar, under the work load, at most 6 sets', () => {
  let seed = 12345; const rnd = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
  for (let i = 0; i < 500; i++) {
    const bar = rnd() < 0.5 ? 15 : 20, plate = [1.25, 2.5, 5][Math.floor(rnd() * 3)], inc = Math.max(2.5, 2 * plate);
    const W = bar + 10 + Math.round(rnd() * 280 / inc) * inc, reps = 1 + Math.floor(rnd() * 12), rir = Math.floor(rnd() * 4);
    const r = heavyRamp(W, { bar, inc, reps, rir });
    if (W <= bar + 10) { assert.equal(r, null); continue; }
    assert.ok(r && r.length >= 1 && r.length <= 6, `${W}`);
    let prev = -Infinity;
    for (const s of r) {
      assert.ok(s.w > prev, `strictly increasing ${JSON.stringify(r)}`); prev = s.w;
      assert.ok(s.w >= bar && s.w < W, `${s.w} within bar..W (${W})`);
      assert.ok(Math.abs((s.w - bar) / inc - Math.round((s.w - bar) / inc)) < 1e-9, `${s.w} is bar + k x ${inc}`);
      assert.ok(s.r >= 1 && s.r <= 10);
    }
    if (reps <= 3 && rir <= 1 && W >= 60) assert.ok(r.at(-1).w >= 0.8 * W - inc, `heavy sets reach ~85-90 %: ${W} ${JSON.stringify(r)}`);
  }
});
test('T11: squat 140 x 3 and bench single 127,5 ramps; machine lifts get two steps', () => {
  assert.deepEqual(heavyRamp(140, { reps: 3, rir: 2 }).map(s => [s.w, s.r]), [[20, 10], [65, 5], [92.5, 3], [120, 1]]);
  assert.deepEqual(heavyRamp(127.5, { reps: 1, rir: 2 }).map(s => [s.w, s.r]), [[20, 10], [57.5, 5], [82.5, 3], [107.5, 1]]);
  assert.deepEqual(stackRamp(200).map(s => [s.w, s.r]), [[90, 5], [130, 3]]);
  assert.equal(heavyRamp(25, {}), null, 'a work load within bar + 10 uses the light rule');
  // the configured bar is respected
  assert.ok(heavyRamp(100, { bar: 15, inc: 2.5, reps: 5, rir: 2 }).every(s => s.w >= 15));
});
test('legacy A4 plan keeps its old warm-up ramp', () => {
  const squat = plan.buildDay('full', ctxOf('beginner'), 'gain', 0)[0];
  assert.deepEqual(warmupFor('squat', 100, 'barbell', null, squat.rx).map(s => [s.w, s.r]), [[50, 8], [70, 5]]);
});

// ---------- C.4 day templates ----------
const GROUPS = { chest: ['chest'], back: ['back', 'lats'], quads: ['quads'], post: ['hamstrings', 'glutes'], delts: ['shoulders', 'side_delts', 'rear_delts'], arms: ['biceps', 'triceps'] };
function weekly(sid, c, goal) {
  const sp = splitById(sid), wk = {}; const coreDays = [];
  sp.days.forEach((dt, i) => { const items = plan.buildDay(dt, c, goal, sp.days.slice(0, i).filter(d => d === dt).length); if (items.some(x => x.muscle === 'core')) coreDays.push(i); for (const x of items) wk[x.muscle] = (wk[x.muscle] || 0) + x.sets; });
  const g = Object.fromEntries(Object.entries(GROUPS).map(([k, ms]) => [k, ms.reduce((a, m) => a + (wk[m] || 0), 0)]));
  return { g, wk, coreDays };
}
test('T7 / weekly balance: every major muscle group gets 6+ weekly sets on 4+ day splits, none is 4,5x another, core never outweighs the back', () => {
  for (const [level, minutes, goal] of [['beginner', 60, 'gain'], ['intermediate', 60, 'gain'], ['advanced', 75, 'gain'], ['intermediate', 75, 'strength']]) {
    for (const sp of SPLITS.filter(s => s.days.length >= 4)) {
      const { g, wk, coreDays } = weekly(sp.id, ctxOf(level, { minutes }), goal);
      const vals = Object.values(g), tag = `${level}/${goal}/${sp.id} ${JSON.stringify(g)}`;
      assert.ok(Math.min(...vals) >= 6, `min 6: ${tag}`);
      assert.ok(Math.max(...vals) / Math.min(...vals) <= 4.5, `balance: ${tag}`);
      assert.ok((wk.core || 0) <= g.back, `core vs back: ${tag}`);
      assert.ok(coreDays.length <= 2 + (sp.days.length >= 6 ? 2 : 0), `core days: ${tag}`);
    }
  }
});
test('Upper days carry triceps and delts; ULPPL (advanced) has triceps 6+ sets and side delts; main lift first every day', () => {
  const c = ctxOf('advanced', { minutes: 90 });
  const up = dayOf('ulppl', 0, c, 'gain').map(x => x.muscle);
  assert.ok(up.includes('triceps') && up.includes('shoulders') && up.includes('side_delts'), up.join());
  assert.ok(weekly('ulppl', c, 'gain').g.arms >= 12);
  const wkAll = weekly('ulppl', c, 'gain').wk; assert.ok(wkAll.triceps >= 6 && wkAll.side_delts >= 6);
  for (const lvl of ['beginner', 'intermediate', 'advanced']) for (const sp of SPLITS) for (let i = 0; i < sp.days.length; i++) {
    const day = dayOf(sp.id, i, ctxOf(lvl, { minutes: 75 }), 'gain');
    if (['arms'].includes(sp.days[i])) continue;
    assert.ok(['main', 'compound'].includes(day[0].rx.role) || day[0].rx.role === 'bodyweight', `${lvl}/${sp.id}/${i}: first exercise ${day[0].id}`);
  }
});
test('order: anchor, then main lifts and compounds, then isolation, then core; at most 2 loaded barbell lower-body main lifts a day', () => {
  const ord = { main: 0, compound: 1, bodyweight: 1, iso: 2, core: 3 };
  for (const lvl of ['beginner', 'intermediate', 'advanced']) for (const goal of ['gain', 'strength']) for (const sp of SPLITS) for (let i = 0; i < sp.days.length; i++) {
    const day = dayOf(sp.id, i, ctxOf(lvl, { minutes: 90 }), goal);
    if (lvl === 'beginner' && goal === 'gain' && sp.days[i] === 'full') continue;   // the frozen A4 plan keeps its original order
    const rest = day.slice(day[0].rx.anchor ? 1 : 0).map(x => ord[x.rx.role]);
    assert.deepEqual(rest, [...rest].sort((a, b) => a - b), `${lvl}/${goal}/${sp.id}/${i}`);
    assert.ok(day.filter(x => plan.isHeavyLower(ex(x.id))).length <= 2, `${lvl}/${goal}/${sp.id}/${i}: ${day.map(x => x.id)}`);
  }
});
test('T8: a returning lifter gets the barbell: bench anchors Upper A, squat Lower A, a hinge is present, hip abduction is not the glute pick', () => {
  const c = ctxOf('returning', { minutes: 60 });
  assert.equal(dayOf('ul2', 0, c, 'gain')[0].id, 'bench_press');
  const lo = dayOf('ul2', 1, c, 'gain');
  assert.equal(lo[0].id, 'squat');
  assert.ok(lo.some(x => ['hinge'].includes(EXMETA[x.id]?.pattern)), lo.map(x => x.id).join());
  assert.ok(!lo.some(x => x.id === 'hip_abduction_machine'));
  assert.equal(dayOf('ul2', 2, c, 'gain')[1].id !== undefined, true);
});
test('T9: no superman as the back slot and no pike / decline push-up for a home beginner', () => {
  const c = { location: 'home', level: 'beginner', injuries: [], equipment: new Set(['dumbbells']), exclude: new Set(), prefs: {}, subs: {}, minutes: 45 };
  for (let v = 0; v < 3; v++) { const ids = plan.buildDay('full', c, 'gain', v).map(x => x.id); assert.ok(!ids.includes('superman'), ids.join()); assert.ok(!ids.includes('pike_push_up') && !ids.includes('decline_push_up'), ids.join()); }
});

// ---------- C.4 #4 loadable suggestions ----------
test('T10: suggestions are real implements: 24 kg per hand goes to 26 (2 kg rack) never 26,5; stacks move in pins; lateral raise 8 -> next dumbbell', () => {
  const eq = normEquip({ dbStep: 2, stackStep: 5 });
  const inc = { id: 'incline_db_press', equip: 'dumbbell', secondary: ['shoulders', 'triceps'] };
  const sets = (w, rs) => ({ w, sets: rs.map(r => ({ w, r })) });
  assert.equal(suggestWeight({ ex: inc, last: sets(24, [10, 10, 10, 10]), plannedReps: 10, eq }).kg, 26);
  const lat = { id: 'db_lateral_raise', equip: 'dumbbell', secondary: [] };
  assert.equal(suggestWeight({ ex: lat, last: sets(8, [12, 12, 12]), plannedReps: 12, eq }).kg, 10);
  assert.equal(suggestWeight({ ex: { id: 'leg_extension', equip: 'machine', secondary: [] }, last: sets(40, [12, 12, 12]), plannedReps: 12 }).kg, 45);
  assert.equal(suggestWeight({ ex: { id: 'lat_pulldown', equip: 'machine', secondary: ['biceps', 'back'] }, last: sets(60, [10, 10, 10]), plannedReps: 10 }).kg, 65);
  // every suggestion across implements and steps lands on a loadable
  for (const [equip, id] of [['barbell', 'bench_press'], ['dumbbell', 'db_curl'], ['machine', 'leg_press'], ['cable', 'cable_curl']]) for (const e of [normEquip(null), normEquip({ dbStep: 1, stackStep: 2.5, plate: 2.5 }), normEquip({ bar: 15, dbStep: 2 })]) {
    const impl = equip === 'barbell' ? 'bar' : equip === 'dumbbell' ? 'db' : 'stack';
    const list = new Set(loadables(impl, e, 300));
    for (const w of [list.size > 6 ? [...list][5] : 20, [...list][9] ?? 40]) {
      const r = suggestWeight({ ex: { id, equip, secondary: [] }, last: sets(w, [10, 10, 10]), plannedReps: 10, eq: e });
      assert.ok(!r || list.has(r.kg), `${id} ${w} -> ${r?.kg}`);
    }
  }
});

// ---------- E.3 session duration ----------
test('E.3: duration model counts sets x (work + rest), warm-ups and setup; heavier days are longer', () => {
  const c = ctxOf('intermediate');
  const full = plan.buildDay('full', c, 'strength', 0);
  const light = plan.buildDay('full', c, 'maintain', 0).map(x => ({ ...x, sets: 2 }));
  assert.ok(plan.estMinutesRaw(full) > plan.estMinutesRaw(light));
  const one = [{ id: 'db_curl', sets: 3, reps: 10 }];
  const m = plan.estMinutesRaw(one, { restMode: 'fixed', restSec: 60 });
  // engine phase 4b: a day with no compound at all has one light opener (25 s + 50 s rest), as the workout does
  assert.ok(Math.abs(m - (rx.GENERAL_WARMUP_MIN + (3 * (10 * 2.5 + 10 + 60) + 30 + 75) / 60)) < 1e-9, `${m}`);
  assert.equal(plan.estMinutes(one) % 5, 0);
});
test('time fit: estimated minutes never exceed the budget (20–150 min), the anchor is never dropped, shorter budgets drop the tail first', () => {
  for (const level of ['beginner', 'intermediate', 'advanced']) for (const goal of ['gain', 'strength', 'cut']) for (const sid of ['fb3', 'ul2', 'ppl', 'ulppl', 'bro']) {
    const sp = splitById(sid);
    for (let i = 0; i < sp.days.length; i++) {
      let prevIds = null;
      for (const minutes of [150, 120, 90, 75, 60, 45, 35, 30, 25, 20]) {
        const c = ctxOf(level, { minutes });
        const dt = sp.days[i], v = sp.days.slice(0, i).filter(d => d === dt).length;
        const day = plan.buildDay(dt, c, goal, v);
        const tag = `${level}/${goal}/${sid}/${i}/${minutes}`;
        // the frozen A4 day (beginner + gain + full body) is fitted too, with 2,5 min of slack so its 60.3-minute estimate stays whole at the default 60
        const slack = level === 'beginner' && goal === 'gain' && dt === 'full' ? 2.5 : 0;
        assert.ok(plan.estMinutesRaw(day, {}) <= minutes + slack + 1e-9, `${tag}: ${plan.estMinutesRaw(day)}`);
        if (day[0].rx.anchor) assert.ok(day.some(x => x.rx.anchor), tag);
        const anchor = plan.buildDay(dt, ctxOf(level, { minutes: 150 }), goal, v).find(x => x.rx.anchor);
        if (anchor) assert.ok(day.some(x => x.id === anchor.id), `anchor kept: ${tag}`);
        if (prevIds) assert.ok(day.length <= prevIds.length + 0, `${tag}: a shorter budget never adds exercises`);
        prevIds = day;
      }
    }
  }
});
test('fitToBudget: drops the tail to 4 exercises, trims sets (never below 2), and at an impossible budget keeps the anchor alone', () => {
  const c = ctxOf('intermediate', { minutes: 150 });
  const items = plan.buildDay('upper', c, 'gain', 0);
  const tiny = rx.fitToBudget(items, 1, plan.exById);
  assert.equal(tiny.length, 1); assert.ok(tiny.every(x => x.sets >= 2)); assert.equal(tiny[0].id, items[0].id);
  const none = rx.fitToBudget(items, 0, plan.exById); assert.equal(none.length, items.length);
  assert.equal(rx.clampMinutes(5), 20); assert.equal(rx.clampMinutes(999), 150); assert.equal(rx.clampMinutes('x'), null); assert.equal(rx.clampMinutes(47.4), 47);
});
test('no time budget keeps five exercises; the budget is passed through ctxFor and settings', () => {
  assert.equal(plan.buildDay('upper', ctxOf('intermediate'), 'gain', 0).length, 5);
  const st = fresh(); st.profile = { goal: 'gain', level: 'intermediate', location: 'gym', injuries: [], equipment: FULL }; st.settings.split = 'ul2'; st.settings.minutes = 40; replace(st);
  const n = session.planPreview().exercises;
  assert.ok(plan.estMinutesRaw(n, load().settings) <= 40 + 1e-9);
  assert.equal(session.ctxFor('gym').minutes, 40);
});

// ---------- state v6 -> v7 ----------
test('state v6 -> v7: minutes and restMode added; an old non-default rest stays fixed; idempotent; junk dropped', () => {
  const v6 = { ...fresh(), v: 6, settings: { days: 3, split: 'fb3', restSec: 120, location: 'gym' }, history: [{ wid: 'a', exercises: [] }], lastWeights: { squat: { w: 80 } } };
  delete v6.settings.restMode; delete v6.settings.minutes;
  const s = migrate(v6);
  assert.equal(s.v, 9); assert.equal(s.settings.minutes, null); assert.equal(s.settings.restMode, 'fixed'); assert.equal(s.settings.restSec, 120);
  assert.equal(s.history.length, 1); assert.deepEqual(s.lastWeights, { squat: { w: 80 } });
  assert.deepEqual(migrate(JSON.parse(JSON.stringify(s))), s);
  const d = migrate({ ...fresh(), v: 6, settings: { restSec: 90 } }); assert.equal(d.settings.restMode, 'auto');
  assert.equal(migrate({ ...fresh(), settings: { minutes: '65' } }).settings.minutes, 65);
  assert.equal(migrate({ ...fresh(), settings: { minutes: 7 } }).settings.minutes, 20);
  assert.equal(migrate({ ...fresh(), settings: { minutes: 'abc', restMode: 'zzz' } }).settings.minutes, null);
  assert.equal(migrate({ ...fresh(), settings: { restMode: 'zzz' } }).settings.restMode, 'auto');
  assert.equal(fresh().v, 9);
});

test('A4 contract day honours a short time budget (was ignored) and stays 5 x 4 x 10 at 60 and above', () => {
  const day = m => plan.buildDay('full', ctxOf('beginner', { minutes: m }), 'gain', 0);
  for (const m of [60, 75, 90, 150]) assert.deepEqual(day(m).map(x => `${x.id}:${x.sets}x${x.reps}`), ['squat:4x10', 'bench_press:4x10', 'seated_cable_row:4x10', 'seated_leg_curl:4x10', 'machine_shoulder_press:4x10'], String(m));
  for (const m of [20, 30, 45]) { const d = day(m); assert.ok(d.length < 5 || d.some(x => x.sets < 4), `${m}`); assert.equal(d[0].id, 'squat', 'the anchor stays'); assert.ok(plan.estMinutesRaw(d, {}) <= m + 2.5 + 1e-9, `${m}: ${plan.estMinutesRaw(d, {})}`); }
});
