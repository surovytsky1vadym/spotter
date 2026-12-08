// Batch 19 part 2: plan logic for trained lifters (week coverage, bench rotation, one hinge a day, scaling), home context, visible progression, missed-session wording.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = {};
globalThis.addEventListener = () => {};
globalThis.document = { addEventListener() {}, visibilityState: 'visible' };
globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: k => { delete store[k]; } };
const plan = await import('../app/js/domain/plan.js');
const { splitById, SPLITS } = await import('../app/js/data/splits.js');
const { prescribe } = await import('../app/js/domain/prescribe.js');

const FULL = ['barbell', 'dumbbells', 'bench', 'pullup_bar', 'machines', 'cables'];
const week = (sid, goal = 'gain', level = 'intermediate', over = {}) => {
  const sp = splitById(sid);
  const ctx = { splitDays: sp.days, location: 'gym', level, injuries: [], zones: {}, equipment: new Set(FULL), gym: null, minutes: 60, week: 1, exclude: new Set(), prefs: {}, subs: {}, rest: {}, ...over };
  return sp.days.map((dt, i) => ({ dt, plan: plan.buildDay(dt, ctx, goal, sp.days.slice(0, i).filter(d => d === dt).length) }));
};
const pat = x => plan.movementOf(x.id);

test('intermediate 3-day: bench is not on all 3 days; the week holds a hinge and a vertical pull', () => {
  for (const level of ['intermediate', 'advanced']) for (const goal of ['gain', 'maintain', 'cut']) for (const minutes of [45, 60, 75]) for (const sid of ['fb3', 'fbul']) {
    const w = week(sid, goal, level, { minutes });
    const bench = w.filter(d => d.plan.some(x => x.id === 'bench_press')).length;
    assert.ok(bench < 3, `${sid} ${level} ${goal} ${minutes}: bench on ${bench} days`);
    const all = w.flatMap(d => d.plan);
    assert.ok(all.some(x => pat(x) === 'hinge'), `${sid} ${level} ${goal} ${minutes}: no hinge`);
    assert.ok(all.some(x => pat(x) === 'vpull'), `${sid} ${level} ${goal} ${minutes}: no vertical pull`);
  }
});

test('beginners keep their whole-body week (bench stays the anchor, no rotation)', () => {
  const a = plan.buildDay('full', { location: 'gym', level: 'beginner', injuries: [], equipment: new Set(FULL), exclude: new Set() }, 'gain', 0);
  assert.deepEqual(a.map(x => x.id).slice(0, 2), ['squat', 'bench_press']);
});

test('advanced full gym: barbell bench on Верх, never two loaded hinges in one day, in every split and variant', () => {
  for (const level of ['intermediate', 'advanced']) for (const sp of SPLITS) {
    const seen = {};
    for (const [i, dt] of sp.days.entries()) {
      const v = seen[dt] = (seen[dt] ?? -1) + 1;
      const ctx = { splitDays: sp.days, location: 'gym', level, injuries: [], equipment: new Set(FULL), exclude: new Set(), minutes: 75 };
      const day = plan.buildDay(dt, ctx, 'gain', v);
      const hinges = day.filter(x => pat(x) === 'hinge' && !/hip_thrust|glute_bridge/.test(x.id));
      assert.ok(hinges.length <= 1, `${level} ${sp.id} ${dt}${v}: ${hinges.map(x => x.id)}`);
      if (sp.id === 'ulppl' && dt === 'upper') assert.equal(day[0].id, 'bench_press', `${level} Верх opens with the barbell bench`);
    }
  }
});

test('accessories and rep ranges scale with the class: no 2 × 30 s plank for an advanced lifter, ranges differ by class', () => {
  const ex = id => plan.exById(id);
  const plank = lvl => prescribe(ex('plank'), { goal: 'gain', level: lvl });
  assert.deepEqual([plank('beginner').sets, plank('beginner').reps], [2, 30]);
  assert.ok(plank('advanced').sets >= 3 && plank('advanced').reps >= 50);
  const r = (id, lvl, anchor = false) => prescribe(ex(id), { goal: 'gain', level: lvl, anchor }).range;
  assert.notDeepEqual(r('bench_press', 'advanced', true), r('bench_press', 'intermediate', true));
  assert.notDeepEqual(r('lat_pulldown', 'advanced'), r('lat_pulldown', 'intermediate'));
  assert.notDeepEqual(r('lat_pulldown', 'advanced'), r('cable_pushdown', 'advanced'));
  assert.deepEqual(r('bench_press', 'beginner', true), [8, 10]);   // untouched
});

// ---------- visible progression ----------
const { nextTime } = await import('../app/js/domain/suggest.js');
const { fresh } = await import('../app/js/core/state.js');
const rec = (id, sets, daysAgo = 1) => ({ wid: 'w' + daysAgo, date: new Date(Date.now() - daysAgo * 864e5).toISOString(), dayType: 'full', exercises: [{ id, sets: sets.map(([w, r]) => ({ w, r })) }] });
const stateWith = history => { const s = fresh(); s.profile = { goal: 'gain', level: 'intermediate', location: 'gym', injuries: [], equipment: FULL }; s.history = history; return s; };

test('next time: every set at the top of the range → a heavier load; short of the top → same weight and a rep goal', () => {
  const ex = plan.exById('bench_press');
  const rx = prescribe(ex, { goal: 'gain', level: 'intermediate', anchor: true });
  const top = rx.range[1];
  const up = nextTime(stateWith([rec('bench_press', [[60, top], [60, top], [60, top]], 3)]), ex, rx);
  assert.equal(up.kind, 'up');
  assert.match(up.text, /^Наступного разу: 6\d(,\d)? кг \(\+\d(,\d)?\)$/);
  const hold = nextTime(stateWith([rec('bench_press', [[60, rx.range[0]], [60, rx.range[0]], [60, rx.range[0]]], 3)]), ex, rx);
  assert.ok(['reps', 'hold'].includes(hold.kind), hold.kind);
  assert.match(hold.text, /та сама вага/);
  assert.equal(nextTime(stateWith([]), ex, rx), null);
  assert.equal(nextTime(stateWith([rec('plank', [[0, 30]])]), plan.exById('plank'), null), null);
});

// ---------- missed session: the week after an answer ----------
const M = await import('../app/js/domain/missed.js');
test('weekAhead lists the next sessions from the same source as Home; a skip moves the rotation, a move adds the day off, a merge marks its target', () => {
  const mon = new Date(2026, 11, 7, 10, 0);   // Monday 7 Dec 2026
  const s = fresh(); s.settings.split = 'ul'; s.settings.weekdays = [1, 3, 5]; s.settings.days = 3; s.rotation = 0;
  const w0 = M.weekAhead(s, mon, 4);
  assert.deepEqual(w0.map(x => [x.date.getDate(), x.dayType]), [[7, 'upper'], [9, 'lower'], [11, 'upper'], [14, 'lower']]);
  assert.equal(w0[0].today, true);
  s.rotation = 1;   // skipped Верх
  assert.deepEqual(M.weekAhead(s, mon, 3).map(x => x.dayType), ['lower', 'upper', 'lower']);
  s.missed = { log: [], handled: { through: null, wid: null }, carry: { kind: 'move', dayType: 'upper', variant: 0, date: '2026-12-08' } };
  const moved = M.weekAhead(s, mon, 4);
  assert.deepEqual(moved.map(x => [x.date.getDate(), x.dayType, !!x.moved]).slice(0, 3), [[7, 'lower', false], [8, 'upper', true], [9, 'upper', false]]);
  s.missed.carry = { kind: 'merge', dayType: 'upper', variant: 0, at: 2, into: 'upper' };
  const merged = M.weekAhead(s, mon, 4);
  assert.equal(merged.filter(x => x.extra).length, 1);
  assert.equal(merged.find(x => x.extra).date.getDate(), 9);
});
