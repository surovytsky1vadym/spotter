// Batch 6 part 3: review fixes (empty plan, pain swap sets, rebuildActive, shortNote, blocked adds, 7 days, gym null/all, reminder time).
import test from 'node:test';
import assert from 'node:assert/strict';

const store = {};
globalThis.addEventListener = () => {};
globalThis.document = { addEventListener() {}, visibilityState: 'visible' };
globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: k => { delete store[k]; } };
const { load, save, replace, fresh, migrate } = await import('../app/js/core/state.js');
const session = await import('../app/js/core/session.js');
const plan = await import('../app/js/domain/plan.js');
const { planDates, effectiveWeekdays, buildIcs, DEFAULT_WEEKDAYS } = await import('../app/js/domain/calendar.js');
const { rangeLabel } = await import('../app/js/core/format.js');
const { MACHINE_IDS } = await import('../app/js/data/machines.js');

const setup = (extra = {}) => {
  const st = fresh();
  st.profile = { goal: 'gain', level: 'intermediate', location: 'gym', injuries: [], equipment: ['barbell', 'dumbbells', 'machines', 'cables', 'bench', 'pullup_bar'], ...extra.profile };
  st.settings.split = 'ppl'; st.settings.location = 'gym'; st.settings.days = 3; st.rotation = 0;
  Object.assign(st, extra.state || {});
  replace(st);
  return load();
};
const ci = (o = {}) => ({ sleep: 8, energy: 4, pains: [], where: 'gym', ...o });
const baseIds = () => session.planPreview().exercises.map(x => x.id);

test('startWorkout never builds an empty workout when every exercise was removed', () => {
  const s = setup();
  const ids = baseIds();
  s.planEdits = { push: { add: [], remove: ids, sets: {} } };
  assert.equal(plan.buildDayEdited('push', session.ctxFor('gym'), 'gain', 0, s.planEdits).length, 0);
  const w = session.startWorkout(ci());
  assert.deepEqual(w.exercises.map(x => x.id), ids);
  assert.equal(session.planPreview().exercises.length, ids.length);
});

test('rebuildActive falls back to the unedited plan when the edits would empty it', () => {
  const s = setup();
  const ids = baseIds();
  session.startWorkout(ci());
  s.planEdits = { push: { add: [], remove: ids, sets: {} } };
  assert.equal(session.rebuildActive(), true);
  assert.deepEqual(load().active.exercises.map(x => x.id), ids);
});

test('pain swap at check-in keeps the edited set count of the slot, not the workout-level one', () => {
  const s = setup();
  const [first] = baseIds();
  s.planEdits = { push: { add: [], remove: [], sets: { [first]: { sets: 2, reps: 7 } } } };
  const w = session.startWorkout(ci({ pains: [first] }));
  const slot = w.exercises[0];
  assert.notEqual(slot.id, first);
  assert.equal(slot.swapReason, 'pain');
  assert.equal(slot.sets, 2); assert.equal(slot.log.length, 2);
  assert.equal(slot.reps, 7); assert.ok(slot.log.every(l => l.r === '7'));
});

test('rebuildActive re-applies set and rep edits to a pain-swapped slot and keeps typed weights', () => {
  const s = setup();
  const [first] = baseIds();
  const w = session.startWorkout(ci({ pains: [first] }));
  const slot = w.exercises[0];
  slot.log[0].w = '55';
  s.planEdits = { push: { add: [], remove: [], sets: { [first]: { sets: 3, reps: 12 } } } };
  session.rebuildActive();
  const after = load().active.exercises[0];
  assert.equal(after.id, slot.id);
  assert.equal(after.sets, 3); assert.equal(after.log.length, 3);
  assert.equal(after.reps, 12); assert.ok(after.log.every(l => l.r === '12'));
  assert.equal(after.log[0].w, '55');
  // reset: the replacement goes back to its own default reps
  s.planEdits = {};
  session.rebuildActive();
  const back = load().active.exercises[0];
  assert.equal(back.id, 'chest_press_machine');   // the pain swap of the bench anchor
  assert.equal(back.reps, 12);   // a gain compound: top of 8–12 (literal, not derived from repsFor)
  assert.equal(back.sets, 3);   // Batch A: sets follow the exercise class (3 for a main lift), not a flat 4
});

test('rebuildActive updates reps of prefilled slots too and keeps typed weights', () => {
  const s = setup();
  const [first] = baseIds();
  s.lastWeights[first] = { w: 60, r: 10, date: new Date().toISOString() };
  const w = session.startWorkout(ci());
  assert.ok(w.exercises[0].prefill != null);
  w.exercises[0].log[0].w = '62,5';
  s.planEdits = { push: { add: [], remove: [], sets: { [first]: { reps: 6 } } } };
  session.rebuildActive();
  const x = load().active.exercises[0];
  assert.equal(x.reps, 6); assert.ok(x.log.every(l => l.r === '6'));
  assert.equal(x.log[0].w, '62,5');
});

test('shortNote basis is the unedited plan: baseCount ignores user removals', () => {
  const s = setup();
  const ids = baseIds();
  s.planEdits = { push: { add: [], remove: [ids[0], ids[1]], sets: {} } };
  const p = session.planPreview();
  assert.equal(p.exercises.length, ids.length - 2);
  assert.equal(p.baseCount, ids.length);
  const w = session.startWorkout(ci());
  assert.ok(!(w.info || []).some(n => /замість 5/.test(n)));
});

test('rangeLabel: one number or min–max', () => {
  assert.equal(rangeLabel([4, 4, 4]), '4'); assert.equal(rangeLabel([3, 4, 2]), '2–4'); assert.equal(rangeLabel([]), '');
});

test('blockedAdds explains why an added exercise no longer passes', () => {
  const ctx = { location: 'gym', level: 'intermediate', injuries: [], equipment: new Set(['dumbbells']), exclude: new Set(), gym: null };
  const bb = plan.EXERCISES.find(e => e.equip === 'barbell' && e.muscle === 'biceps');
  const built = plan.buildDay('push', ctx, 'gain', 0);
  const r = plan.blockedAdds(built, { add: [bb.id] }, ctx);
  assert.equal(r.length, 1); assert.equal(r[0].id, bb.id); assert.ok(r[0].reason.length > 3);
  assert.ok(plan.hasEdits({ add: [bb.id] }));   // still counted as an edit: «Скинути зміни» stays available
  assert.deepEqual(plan.blockedAdds(built, { add: [] }, ctx), []);
  const ok = plan.EXERCISES.find(e => e.muscle === 'biceps' && e.equip === 'dumbbell' && e.level <= 2 && !built.some(x => x.id === e.id));
  assert.deepEqual(plan.blockedAdds(built, { add: [ok.id] }, ctx), []);
  assert.equal(plan.whyUnavailable(ok, { ...ctx, exclude: new Set([ok.id]) }) != null, true);
});

test('effectiveWeekdays supports 7 days', () => {
  assert.deepEqual(effectiveWeekdays({ days: 7, weekdays: null }), [1, 2, 3, 4, 5, 6, 7]);
  assert.equal(DEFAULT_WEEKDAYS[7].length, 7);
  assert.deepEqual(effectiveWeekdays({ days: 99 }), [1, 2, 3, 4, 5, 6, 7]);
});

test('hasMachine: null/undefined = no catalog exercises; any array (incl. every machine ticked) allows catalog exercises of picked machines', () => {
  const cat = plan.EXERCISES.find(e => e.catalog), plain = plan.EXERCISES.find(e => !e.catalog && !e.machine);
  for (const g of [null, undefined]) { assert.equal(plan.hasMachine(cat, g), false); assert.equal(plan.hasMachine(plain, g), true); }
  assert.equal(plan.hasMachine(cat), plan.hasMachine(cat, null));
  assert.equal(plan.hasMachine(cat, [...MACHINE_IDS]), true);
  assert.equal(plan.hasMachine(plain, [...MACHINE_IDS]), true);
  assert.equal(plan.hasMachine(cat, [cat.machine]), true);
  assert.equal(plan.hasMachine(cat, MACHINE_IDS.filter(id => id !== cat.machine)), false);
  const ctx = { level: 'advanced', injuries: [], location: 'gym', equipment: new Set(['barbell', 'dumbbells', 'machines', 'cables', 'bench', 'pullup_bar']) };
  const ids = (m, gym) => plan.candidates(m, { ...ctx, gym }).map(e => e.id);
  let catalogSeen = false;
  for (const m of ['chest', 'back', 'quads', 'glutes']) {
    const base = ids(m, null), all = ids(m, [...MACHINE_IDS]);
    for (const id of base) assert.ok(all.includes(id), id);
    if (all.some(id => plan.EXERCISES.find(e => e.id === id).catalog)) catalogSeen = true;
  }
  assert.ok(catalogSeen, 'all-ticked gym offers catalog exercises');
});

test('editing back to the defaults drops the stored override (BASE_SETS and goal reps, also for added exercises)', () => {
  const ex = plan.EXERCISES.find(e => e.muscle === 'biceps' && e.equip === 'dumbbell');
  // Batch A: defaults come from the exercise class (isolation: gain 3 × 10–15, cut 2 × 10–15), not a flat 4 × 10 / 4 × 12
  const dg = plan.defaultsFor(ex, 'gain'), dc = plan.defaultsFor(ex, 'cut');
  assert.deepEqual([dg.sets, dg.reps, dc.sets, dc.reps], [3, 15, 2, 15]);
  const p = plan.applyPlanEdits([], { add: [ex.id] }, { location: 'gym', level: 'advanced', injuries: [], equipment: new Set(['dumbbells']), exclude: new Set() }, 'cut');
  assert.deepEqual([p.length, p[0].id, p[0].muscle, p[0].sets, p[0].reps], [1, ex.id, 'biceps', 2, 15]);
  assert.deepEqual([p[0].rx.row, p[0].rx.rest, p[0].rx.range, p[0].rx.rir], ['iso', 75, [10, 15], [1, 2]]);   // the full prescription of the added exercise, not only sets x reps
});

test('planDates: today shows the rotation workout even when today is not a chosen weekday; all records per date', () => {
  const NOW = new Date(2026, 10, 30, 9, 0, 0); // Monday
  const state = { settings: { split: 'ppl', days: 3, weekdays: [2, 4, 6] }, rotation: 1, history: [] };
  const p = planDates(state, NOW, 2);
  assert.equal(p[0].today, true); assert.equal(p[0].planned, true); assert.equal(p[0].dayType, 'pull');   // = Home: days[rotation % n]
  assert.equal(p[1].dayType, 'legs');                                                                  // Tue continues the rotation
  const two = planDates({ ...state, history: [
    { wid: 'a', date: new Date(2026, 10, 30, 7).toISOString(), dayType: 'push' },
    { wid: 'b', date: new Date(2026, 10, 30, 19).toISOString(), dayType: 'legs' }] }, NOW, 1);
  assert.deepEqual(two[0].records.map(r => r.wid), ['a', 'b']);
  assert.equal(two[0].done.wid, 'b');
});

test('reminder time: default, sanitised, idempotent, and used in the .ics', () => {
  assert.equal(fresh().settings.reminderTime, '18:00');
  const old = { ...fresh(), settings: { days: 3, split: 'ppl', restSec: 90, location: 'gym', weekdays: [1] } };
  assert.equal(migrate(old).settings.reminderTime, '18:00');
  for (const bad of ['25:00', '7:30', 'abc', 5, null, '18:60']) assert.equal(migrate({ ...fresh(), settings: { reminderTime: bad } }).settings.reminderTime, '18:00', String(bad));
  const s = migrate({ ...fresh(), settings: { reminderTime: '07:45' } });
  assert.equal(s.settings.reminderTime, '07:45');
  assert.deepEqual(migrate(JSON.parse(JSON.stringify(s))), s);
  assert.ok(buildIcs({ weekdays: [1], time: s.settings.reminderTime, from: new Date(2026, 10, 30), now: new Date(2026, 10, 30) }).includes('DTSTART:20261130T074500'));
});

test('dismissed hints: only gymCard=true survives; gym with every machine ticked is kept as the array', () => {
  assert.deepEqual(migrate({ ...fresh(), dismissed: { gymCard: true, x: 1, y: true } }).dismissed, { gymCard: true });
  assert.deepEqual(migrate({ ...fresh(), dismissed: 'no' }).dismissed, {});
  assert.deepEqual(migrate({ ...fresh() }).dismissed, {});
  assert.deepEqual(migrate({ ...fresh(), gym: [...MACHINE_IDS] }).gym, [...MACHINE_IDS]);
  assert.equal(migrate({ ...fresh(), gym: [] }).gym, null);
});
