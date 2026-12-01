// Night polish: Ukrainian day/split labels, merge-row minutes, «Сила» wave pause, rep goal on hold, manual «я пропустив».
import test from 'node:test';
import assert from 'node:assert/strict';

const store = {};
globalThis.addEventListener = () => {};
globalThis.document = { addEventListener() {}, visibilityState: 'visible' };
globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: k => { delete store[k]; } };
const { DAY_TYPES, SPLITS, splitLabel } = await import('../app/js/data/splits.js');
const { dayTitle, dayLabel, EXERCISES } = await import('../app/js/domain/plan.js');
const { waveWeek } = await import('../app/js/domain/progression.js');
const { repGoal } = await import('../app/js/domain/suggest.js');
const M = await import('../app/js/domain/missed.js');
const { load, replace, fresh } = await import('../app/js/core/state.js');
const session = await import('../app/js/core/session.js');

// ---------- labels ----------
// Allowed Latin: only the A/B/C variant letter appended to a repeated day («Верх A»). Nothing else.
const VARIANTS = ['A', 'B', 'C'];
const hasLatin = t => /[A-Za-z]/.test(t);
test('no user-facing day or split label contains Latin letters (variant letters A/B/C excepted)', () => {
  for (const [id, d] of Object.entries(DAY_TYPES)) {
    for (const f of ['code', 'name', 'title', 'short']) assert.ok(d[f] && !hasLatin(d[f]), `${id}.${f}: ${d[f]}`);
    assert.ok(!hasLatin(dayLabel(id)), id);
    assert.ok(!hasLatin(dayTitle(id)), id);
    for (const v of VARIANTS) {
      const t = dayTitle(id, v);
      assert.ok(t.endsWith(' ' + v), t);
      assert.ok(!hasLatin(t.slice(0, -2)), t);
    }
  }
  assert.ok(!hasLatin(dayTitle('nope')));
  for (const sp of SPLITS) { assert.ok(sp.label, `${sp.id} has its own label`); assert.ok(!hasLatin(splitLabel(sp)), sp.id + ': ' + splitLabel(sp)); }
});
test('names are the agreed Ukrainian ones; ids stay', () => {
  assert.deepEqual(['push', 'pull', 'legs', 'upper', 'lower', 'full'].map(id => dayTitle(id)), ['Жими', 'Тяги', 'Ноги', 'Верх', 'Низ', 'Все тіло']);
  assert.equal(splitLabel(SPLITS.find(s => s.id === 'ulppl')), 'Верх / Низ + Жими / Тяги / Ноги');
  assert.deepEqual(SPLITS.map(s => s.id).slice(0, 4), ['fb1', 'fb2', 'fb3', 'pp']);
});

// ---------- merge row ----------
test('merge row note: real extra minutes and new total', () => {
  assert.equal(M.mergeNote([{ fits: false, delta: 20, minutes: 80 }]), '+20 хв · разом ~80 хв');
  assert.equal(M.mergeNote([{ fits: false, delta: 25, minutes: 90 }, { fits: true, delta: 15, minutes: 70 }]), '+15 хв · разом ~70 хв', 'the target that fits wins');
  assert.equal(M.mergeNote([{ fits: false, delta: 30, minutes: 95 }, { fits: false, delta: 20, minutes: 85 }]), '+20 хв · разом ~85 хв', 'else the shortest');
});

// ---------- wave pause ----------
test('wave: a whole calendar week without training pauses the wave', () => {
  const start = '2026-11-02T10:00:00Z';   // a Monday
  const wk = (now, trained) => waveWeek(start, Date.parse(now), trained);
  // trained in weeks of Nov 2 and Nov 9, nothing Nov 16 and Nov 23, now Nov 30: unchanged rule would say week 1 (5th week)
  assert.equal(wk('2026-11-30T10:00:00Z'), 1);
  assert.equal(wk('2026-11-30T10:00:00Z', ['2026-11-02T10:00:00Z', '2026-11-09T10:00:00Z']), 3);
  // an empty week 2 only: the next week is week 2, not 3
  assert.equal(wk('2026-11-16T10:00:00Z', ['2026-11-02T10:00:00Z']), 2);
  // every week trained: same as the calendar
  assert.equal(wk('2026-11-23T10:00:00Z', ['2026-11-02T10:00:00Z', '2026-11-10T10:00:00Z', '2026-11-17T10:00:00Z']), 4);
  // the current week without a workout yet does not count as a pause
  assert.equal(wk('2026-11-12T10:00:00Z', ['2026-11-03T10:00:00Z']), 2);
});

// ---------- rep goal ----------
const NOW = Date.UTC(2026, 11, 1), day = 864e5;
const ex = id => EXERCISES.find(e => e.id === id);
const hist = (id, daysAgo, w, reps) => ({ date: new Date(NOW - daysAgo * day).toISOString(), exercises: [{ id, sets: reps.map(r => ({ w, r })) }] });
test('rep goal: while the weight is held, next session aims one rep above the weakest set', () => {
  const st = { history: [hist('bench_press', 3, 60, [8, 8, 8])], profile: { level: 'intermediate' }, model: {} };
  assert.equal(repGoal(st, ex('bench_press'), '8–10', { range: [8, 10], role: 'compound' }), 9);
  const st2 = { history: [hist('bench_press', 3, 60, [10, 9, 8])], profile: { level: 'intermediate' }, model: {} };
  assert.equal(repGoal(st2, ex('bench_press'), '8–10', { range: [8, 10], role: 'compound' }), 9);
});
test('rep goal: none when the weight goes up, with no history, or for bodyweight', () => {
  const up = { history: [hist('bench_press', 3, 60, [10, 10, 10])], profile: { level: 'intermediate' }, model: {} };
  assert.equal(repGoal(up, ex('bench_press'), '8–10', { range: [8, 10], role: 'compound' }), null);
  assert.equal(repGoal({ history: [], profile: {}, model: {} }, ex('bench_press'), '8–10', { range: [8, 10] }), null);
  assert.equal(repGoal(up, ex('push_up'), '8–10', { range: [8, 10] }), null);
});

// ---------- manual «Я пропустив тренування» ----------
const setupPpl = () => {
  const st = fresh();
  st.profile = { goal: 'muscle', level: 'intermediate', location: 'gym', injuries: [], equipment: ['barbell', 'dumbbells', 'bench', 'pullup_bar', 'machines', 'cables'] };
  st.settings.split = 'ppl'; st.settings.weekdays = [1, 3, 5]; st.settings.days = 3; st.settings.minutes = 60;
  st.rotation = 1; replace(st); return load();
};
const TUE = new Date(2026, 11, 1, 10, 0);
test('manual miss: today\'s planned day is offered even with no history and on a rest weekday', () => {
  const s = setupPpl();
  assert.deepEqual(M.detectMissed(s, TUE), []);
  const m = M.detectMissed(s, TUE, { manual: true });
  assert.equal(m.length, 1); assert.equal(m[0].key, '2026-12-01'); assert.equal(m[0].dayType, 'pull');
  const o = M.missedOffer(s, TUE, (dt, v) => session.planFor(dt, v), { manual: true });
  assert.equal(o.manual, true); assert.equal(o.n, 1);
  const d = o.options.find(x => x.id === 'D');
  assert.equal(d.next, 'legs'); assert.equal(d.nextDate.getDate(), 2);   // Wednesday, never the missed day itself
});
test('manual miss: skipping moves the rotation on by one and is remembered', () => {
  const s = setupPpl();
  const e = M.applyChoice(s, { id: 'D', manual: true }, TUE);
  assert.equal(e.choice, 'D'); assert.equal(s.rotation, 2);
  assert.equal(s.missed.handled.through, '2026-12-01');
});
