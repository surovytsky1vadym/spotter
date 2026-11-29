import { test } from 'node:test';
import assert from 'node:assert/strict';
import { weekOverWeek } from '../app/js/domain/progress.js';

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
