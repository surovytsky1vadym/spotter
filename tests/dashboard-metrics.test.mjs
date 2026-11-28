// Run: node --test tests/dashboard-metrics.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeEvents, weekKey, linkCheckinsToWorkouts, northStar, checkinRate, memoryLoggingRate,
  secondWorkoutRate, acquisition, activation, retentionWeek4, referral, happiness, engagement,
  adoption, taskSuccess, researchSummary, userTable, computeAll, summaryToCSV, formatValue, statusText,
} from '../app/js/metrics.js';

// Day 0 = Monday 2026-11-02 (UTC). "now" = day 28, 08:00.
const D0 = Date.parse('2026-11-02T00:00:00Z');
const at = (day, hh = 10, mm = 0) => new Date(D0 + day * 86400000 + hh * 3600000 + mm * 60000).toISOString();
const NOW = Date.parse(at(28, 8));
const EX5 = ['bench_press', 'squat', 'push_up', 'lunges_db', 'goblet_squat'];
let n = 0;
const ev = (uid, ts, type, props = {}) => ({ id: `e${++n}`, uid, ts, type, props, v: 1, tz: 'UTC' });

const A = 'SP-AAAA';
const B = 'SP-BBBB';
const C = 'SP-CCCC';

const EVENTS = [
  // User A: quiz, two adapted workouts in week 1, one more on day 23 (week 4 retention)
  ev(A, at(0, 7), 'app_open', { standalone: true }),
  ev(A, at(0, 8), 'quiz_completed', { goal: 'muscle', level: 'beginner', location: 'gym', days: 3, injuries: ['knee'] }),
  ev(A, at(0, 8, 5), 'split_chosen', { split: 'full_body', splitDays: 3, userDays: 3, fits: true, first: true }),
  ev(A, at(0, 10), 'checkin_submitted', { sleep: 'ok', energy: 'low', pains: [], reduced: true, reasons: ['energy'], where: 'gym' }),
  ev(A, at(0, 10, 5), 'workout_started', { wid: 'A1', split: 'full_body', dayType: 'full', exercises: EX5, sets: 12, prefilled: 0 }),
  ev(A, at(0, 10, 20), 'swap', { wid: 'A1', slot: 1, from: 'squat', to: 'goblet_squat', reason: 'pain', attempt: 1 }),
  ev(A, at(0, 11), 'workout_saved', { wid: 'A1', done: 4, skipped: 1, painTags: 0, prefilled: 0, durationMin: 50, split: 'full_body', dayType: 'full' }),
  ev(A, at(0, 11, 1), 'fit_rating', { wid: 'A1', score: 5 }),
  ev(A, at(2, 10), 'checkin_submitted', { sleep: 'good', energy: 'high', pains: [], reduced: false, reasons: [], where: 'gym' }),
  ev(A, at(2, 10, 5), 'workout_started', { wid: 'A2', split: 'full_body', dayType: 'full', exercises: EX5, sets: 15, prefilled: 3 }),
  ev(A, at(2, 11), 'workout_saved', { wid: 'A2', done: 5, skipped: 0, painTags: 0, prefilled: 3, durationMin: 55, split: 'full_body', dayType: 'full' }),
  ev(A, at(2, 11, 1), 'fit_rating', { wid: 'A2', score: 4 }),
  ev(A, at(5, 9), 'settings_changed', { field: 'days', from: 3, to: 4 }),
  ev(A, at(23, 10), 'checkin_submitted', { sleep: 'good', energy: 'mid', pains: [], reduced: false, reasons: [], where: 'gym' }),
  ev(A, at(23, 10, 5), 'workout_started', { wid: 'A3', split: 'full_body', dayType: 'full', exercises: EX5, sets: 15, prefilled: 5 }),
  ev(A, at(23, 11), 'workout_saved', { wid: 'A3', done: 5, skipped: 0, painTags: 0, prefilled: 5, durationMin: 52, split: 'full_body', dayType: 'full' }),

  // User B: arrived by referral from A; first workout without check-in; second started but not saved, with a failed swap
  ev(B, at(1, 9), 'app_open', { standalone: false, ref: A }),
  ev(B, at(1, 9, 5), 'quiz_completed', { goal: 'strength', level: 'intermediate', location: 'home', days: 4, injuries: ['knee', 'lower_back'] }),
  ev(B, at(1, 10), 'workout_started', { wid: 'B1', split: 'upper_lower', dayType: 'push', exercises: EX5, sets: 12, prefilled: 0 }),
  ev(B, at(1, 11), 'workout_saved', { wid: 'B1', done: 3, skipped: 2, painTags: 1, prefilled: 0, durationMin: 40, split: 'upper_lower', dayType: 'push' }),
  ev(B, at(3, 18), 'checkin_submitted', { sleep: 'bad', energy: 'low', pains: ['squat'], reduced: false, reasons: [], where: 'home' }),
  ev(B, at(3, 18, 5), 'workout_started', { wid: 'B2', split: 'upper_lower', dayType: 'legs', exercises: EX5, sets: 12, prefilled: 0 }),
  ev(B, at(3, 18, 10), 'swap', { wid: 'B2', slot: 0, from: 'squat', to: 'goblet_squat', reason: 'pain', attempt: 1 }),
  ev(B, at(3, 18, 12), 'swap', { wid: 'B2', slot: 0, from: 'goblet_squat', to: 'lunges_db', reason: 'pain', attempt: 2 }),

  // User C: quiz only (slightly earlier than A, so day 28 has passed)
  ev(C, at(0, 7), 'quiz_completed', { goal: 'muscle', level: 'beginner', location: 'gym', days: 3, injuries: [], nickname: 'Оля' }),
];

const events = normalizeEvents(EVENTS);

test('normalizeEvents dedupes by id, parses props_json, drops invalid rows', () => {
  const dup = { ...EVENTS[0] };
  const sheetRow = { id: 'x1', uid: C, ts: at(1), type: 'history_opened', props_json: '{"a":1}', tz: 'UTC' };
  const bad = { id: 'x2', uid: C, ts: 'not-a-date', type: 'app_open', props: {} };
  const out = normalizeEvents({ events: [...EVENTS, dup, sheetRow, bad] });
  assert.equal(out.length, EVENTS.length + 1);
  assert.deepEqual(out.find((e) => e.id === 'x1').props, { a: 1 });
});

test('weekKey uses the event timezone and Monday weeks', () => {
  const t = Date.parse('2026-11-01T23:30:00Z'); // Monday 01:30 in Kyiv, Sunday in UTC
  assert.equal(weekKey(t, 'Europe/Kyiv'), '2026-11-02');
  assert.equal(weekKey(t, 'UTC'), '2026-10-26');
  assert.equal(weekKey(t, 'Not/AZone'), '2026-10-26');
});

test('check-ins link to the next workout of the same user', () => {
  const linked = linkCheckinsToWorkouts(events);
  assert.deepEqual([...linked.keys()].sort(), [`${A}|A1`, `${A}|A2`, `${A}|A3`, `${B}|B2`]);
});

test('North Star: 3 workouts / 2 active user-weeks', () => {
  const r = northStar(events);
  assert.equal(r.numerator, 3);
  assert.equal(r.denominator, 2);
  assert.equal(r.value, 1.5);
  assert.deepEqual(r.series.map((w) => [w.week, w.workouts, w.activeUsers, w.value]), [
    ['2026-11-02', 2, 1, 2],
    ['2026-11-23', 1, 1, 1],
  ]);
});

test('Inputs', () => {
  assert.equal(checkinRate(events).value, 4 / 5);
  const ml = memoryLoggingRate(events);
  assert.equal(ml.value, 4 / 5);
  assert.equal(ml.exerciseLevel.numerator, 17);
  assert.equal(ml.exerciseLevel.denominator, 25);
  assert.equal(secondWorkoutRate(events).value, 1 / 2);
});

test('AARRR', () => {
  assert.equal(acquisition(events, 6).value, 3 / 6);
  assert.equal(acquisition(events, 0).value, null);
  const act = activation(events, NOW);
  assert.deepEqual([act.numerator, act.denominator], [1, 2]);
  const ret = retentionWeek4(events, NOW);
  assert.deepEqual([ret.numerator, ret.denominator, ret.pending], [1, 2, 1]);
  const ref = referral(events);
  assert.deepEqual([ref.numerator, ref.denominator, ref.referrers], [1, 3, 1]);
});

test('HEART', () => {
  assert.equal(happiness(events).value, 4.5);
  const e = engagement(events);
  assert.deepEqual([e.numerator, e.denominator, e.value], [4, 2, 2]);
  const ad = adoption(events, NOW);
  assert.deepEqual([ad.numerator, ad.denominator], [2, 3]);
  const ts = taskSuccess(events);
  assert.deepEqual([ts.numerator, ts.denominator], [1, 2]);
});

test('adoption window not yet closed keeps user out of the denominator', () => {
  const ad = adoption(events, Date.parse(at(3, 12)));
  // A and B already adopted (they count even though their windows are open); C's 7 days have not passed yet.
  assert.deepEqual([ad.numerator, ad.denominator, ad.pending], [2, 2, 1]);
});

test('research panel and user table', () => {
  const r = researchSummary(events);
  assert.deepEqual(r.injuries, [{ label: 'knee', count: 2 }, { label: 'lower_back', count: 1 }]);
  assert.deepEqual(r.days.find((d) => d.label === '4'), { label: '4', count: 2 }); // A changed 3 -> 4, B chose 4
  assert.equal(r.reduced.count, 1);
  assert.equal(r.reduced.total, 4);
  assert.deepEqual(r.swapReasons, [{ label: 'pain', count: 3 }]);
  assert.deepEqual(r.splitChosen, [{ label: 'full_body', count: 1 }]);
  const users = userTable(events);
  assert.deepEqual(users.map((u) => [u.uid, u.workoutsSaved]), [[A, 3], [C, 0], [B, 1]]);
  assert.equal(users.find((u) => u.uid === C).nickname, 'Оля');
});

test('computeAll cards and CSV', () => {
  const all = computeAll(EVENTS, { invitees: 6, now: NOW });
  const byId = Object.fromEntries(all.cards.map((c) => [c.id, c]));
  assert.equal(byId.north_star.pass, false);
  assert.equal(formatValue(byId.north_star), '1,50');
  assert.equal(byId.checkin_rate.pass, true);
  assert.equal(formatValue(byId.checkin_rate), '80%');
  assert.equal(byId.engagement.pass, true);
  assert.equal(byId.revenue.pass, null);
  assert.equal(statusText(byId.revenue), 'Не вимірюється');
  for (const c of all.cards) assert.ok(c.formula && c.targetText, c.id);
  const csv = summaryToCSV(all.cards);
  const lines = csv.split('\n');
  assert.equal(lines[0], 'group,metric,value,value_display,target,status,numerator,denominator,n,formula');
  assert.equal(lines.length, all.cards.length + 1);
  assert.match(csv, /North Star,North Star,1\.5,"1,50"/);
  assert.equal(summaryToCSV([{ group: '=cmd', name: 'x', formula: 'f', targetText: 't', value: null }]).split('\n')[1].startsWith("'=cmd"), true);
});
