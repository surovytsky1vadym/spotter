import { test } from 'node:test';
import assert from 'node:assert/strict';
import { weekOverWeek } from '../app/js/domain/progress.js';
import { platesPerSide } from '../app/js/domain/barbell.js';

const rec = (date, w, r = 10, sets = 3) => ({ wid: date, date, exercises: [{ id: 'bench_press', muscle: 'chest', sets: Array.from({ length: sets }, () => ({ w, r })) }] });

test('weekOverWeek compares with the same point of last week, not the whole week', () => {
  const now = new Date('2026-12-02T12:00:00'); // Wednesday
  const state = { history: [
    rec('2026-11-23T10:00:00', 50),  // Mon last week: 1500 (inside the window)
    rec('2026-11-25T09:00:00', 50),  // Wed 09:00 last week: 1500 (inside)
    rec('2026-11-27T10:00:00', 100), // Fri last week: 3000 (after the cut, must not count)
    rec('2026-11-30T10:00:00', 60),  // Mon this week: 1800
  ] };
  const w = weekOverWeek(state, now);
  assert.equal(w.cur, 1800);
  assert.equal(w.prev, 3000);
  assert.equal(w.delta, -40);
});

test('weekOverWeek: no delta when last week had nothing by now', () => {
  const now = new Date('2026-12-02T12:00:00');
  const w = weekOverWeek({ history: [rec('2026-11-30T10:00:00', 60), rec('2026-11-28T10:00:00', 60)] }, now);
  assert.equal(w.prev, 0);
  assert.equal(w.delta, null);
});

// ---------- plan safety (B19, B20) ----------
import { candidates, buildDay } from '../app/js/domain/plan.js';
const ALL = ['barbell', 'dumbbells', 'bench', 'pullup_bar', 'machines', 'cables'];
const gym = (extra = {}) => ({ location: 'gym', level: 'intermediate', injuries: [], equipment: new Set(ALL), ...extra });
const ids = (muscle, ctx) => candidates(muscle, ctx).map(e => e.id);

test('elbow flag drops preacher curls, skull crushers and dips even though they are machine or bodyweight', () => {
  for (const area of ['elbow', 'wrist']) {
    const ctx = gym({ injuries: [area] });
    assert.ok(!ids('biceps', ctx).includes('preacher_curl'), area + ' preacher');
    assert.ok(!ids('triceps', ctx).includes('skull_crusher'), area + ' skull crusher');
    assert.ok(!ids('triceps', gym({ injuries: [area], location: 'home', equipment: new Set(['dumbbells']) })).includes('chair_dips'), area + ' dips');
  }
  // without the flag they are still available
  assert.ok(ids('biceps', gym()).includes('preacher_curl'));
  assert.ok(ids('triceps', gym()).includes('skull_crusher'));
  assert.ok(ids('triceps', gym({ location: 'home' })).includes('chair_dips'));
  // other flags do not drop them
  assert.ok(ids('biceps', gym({ injuries: ['knee'] })).includes('preacher_curl'));
});

test('no plan for an elbow-flagged user contains the dropped exercises', () => {
  for (const dt of ['full', 'upper', 'push', 'pull', 'arms', 'arms_delts', 'push_full']) {
    const day = buildDay(dt, gym({ injuries: ['elbow'] }), 'gain').map(x => x.id);
    for (const bad of ['preacher_curl', 'skull_crusher', 'chair_dips']) assert.ok(!day.includes(bad), `${dt}: ${bad}`);
  }
});

test('beginners open B days with a guided lift in slot 1 (A day stays the A4 plan), intermediates keep the barbell', () => {
  const beg = gym({ level: 'beginner' });
  assert.equal(buildDay('full', beg, 'gain', 1)[0].id, 'leg_press');
  assert.equal(buildDay('upper', beg, 'gain', 1)[0].id, 'chest_press_machine');
  assert.equal(buildDay('push', beg, 'gain', 1)[0].id, 'chest_press_machine');
  // Batch A (coach audit C.4 #9): a returning lifter gets the barbell on the A day; the guided opener stays for B/C days
  assert.equal(buildDay('full', gym({ level: 'returning' }), 'gain')[0].id, 'squat');
  assert.equal(buildDay('full', gym({ level: 'returning' }), 'gain', 1)[0].id, 'leg_press');
  assert.equal(buildDay('full', gym(), 'gain')[0].id, 'squat');
  assert.equal(buildDay('upper', gym(), 'gain')[0].id, 'bench_press');
});

test('beginner B-day slot 1 falls back where equipment does not allow', () => {
  const noMachines = gym({ level: 'beginner', equipment: new Set(['barbell', 'dumbbells', 'bench']) });
  assert.equal(buildDay('full', noMachines, 'gain', 1)[0].id, 'goblet_squat');
  assert.equal(buildDay('push', noMachines, 'gain', 1)[0].id, 'bench_press');
  const home = { location: 'home', level: 'beginner', injuries: [], equipment: new Set(['dumbbells']) };
  assert.equal(buildDay('full', home, 'gain', 1)[0].id, 'goblet_squat');
  // a chosen priority exercise still wins
  assert.equal(buildDay('full', gym({ level: 'beginner', prefs: { quads: 'squat' } }), 'gain', 1)[0].id, 'squat');
});

test('S6 guard: beginner Full Body week keeps Bench Press in every workout (A, B, C)', () => {
  for (let v = 0; v < 3; v++) {
    const day = buildDay('full', gym({ level: 'beginner' }), 'gain', v).map(x => x.id);
    assert.ok(day.includes('bench_press'), `variant ${v}: ${day}`);
    assert.equal(day.length, 5);
  }
});

test('beginner A day keeps the A4 plan (Squat first); B/C days open with a guided lift; returners too, but only on B/C (Batch A)', () => {
  const day = (lvl, v) => buildDay('full', gym({ level: lvl }), 'gain', v)[0].id;
  assert.equal(day('beginner', 0), 'squat');
  assert.ok(['leg_press', 'goblet_squat'].includes(day('beginner', 1)), day('beginner', 1));
  assert.equal(day('returning', 0), 'squat');   // Batch A (coach audit C.4 #9): was a guided opener every day
  assert.ok(['leg_press', 'goblet_squat'].includes(day('returning', 1)), day('returning', 1));
});

test('plate maths refuses absurd weights instead of allocating huge tables', () => {
  assert.equal(platesPerSide(99999999).ok, false);
  assert.equal(platesPerSide(500.5).ok, false);
});
