import test from 'node:test';
import assert from 'node:assert/strict';
import { buildIcs, escapeText, fold, BYDAY, planDates, effectiveWeekdays } from '../app/js/domain/calendar.js';

const NOW = new Date(2026, 10, 30, 9, 0, 0); // Monday 30 Nov 2026, local

test('ics: CRLF line endings, no bare LF', () => {
  const s = buildIcs({ weekdays: [1, 3], now: NOW, from: NOW });
  assert.ok(s.endsWith('\r\n'));
  assert.equal(s.replace(/\r\n/g, '').includes('\n'), false);
  assert.ok(s.startsWith('BEGIN:VCALENDAR\r\n') && s.includes('\r\nEND:VCALENDAR\r\n'));
});

test('ics: one event per weekday, unique UIDs, BYDAY mapping, alarm 30 min', () => {
  const s = buildIcs({ weekdays: [1, 3, 7], time: '07:30', uid: 'SP-ABCD', now: NOW, from: NOW });
  assert.equal(s.match(/BEGIN:VEVENT/g).length, 3);
  const uids = s.match(/^UID:.*$/gm); assert.equal(new Set(uids).size, 3);
  for (const [n, d] of [[1, 'MO'], [3, 'WE'], [7, 'SU']]) assert.ok(s.includes(`RRULE:FREQ=WEEKLY;BYDAY=${d}\r\n`), d);
  assert.deepEqual(Object.values(BYDAY), ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU']);
  assert.equal(s.match(/TRIGGER:-PT30M/g).length, 3);
  assert.ok(s.includes('DTSTART:20261130T073000'));   // Monday: the start date itself
  assert.ok(s.includes('DTSTART:20261202T073000'));   // Wednesday
  assert.ok(s.includes('DTSTART:20261206T073000'));   // Sunday
  assert.ok(s.includes('SUMMARY:Тренування Spotter'));
});

test('ics: escaping and folding', () => {
  assert.equal(escapeText('a,b;c\\d\ne'), 'a\\,b\\;c\\\\d\\ne');
  const f = fold('SUMMARY:' + 'Т'.repeat(60));
  for (const l of f.split('\r\n')) assert.ok(new TextEncoder().encode(l).length <= 75);
  assert.equal(f.split('\r\n').map((l, i) => (i ? l.slice(1) : l)).join(''), 'SUMMARY:' + 'Т'.repeat(60));
});

test('planDates: rotation drives future dates, done days marked, today flagged', () => {
  const state = { settings: { split: 'ppl', days: 3, weekdays: [1, 3, 5] }, rotation: 1,
    history: [{ wid: 'x', date: new Date(2026, 10, 27, 18).toISOString(), dayType: 'push' }] };
  const p = planDates(state, NOW, 4);
  assert.equal(p.length, 28);
  assert.equal(p[0].key, '2026-11-30'); assert.ok(p[0].today);
  assert.deepEqual(p.filter(d => d.planned).slice(0, 4).map(d => d.dayType), ['pull', 'legs', 'push', 'pull']);
  assert.equal(p.filter(d => d.planned).length, 12);
  assert.equal(p.filter(d => d.done).length, 0); // Fri 27 Nov is in the previous week
  const s2 = planDates({ ...state, history: [{ date: new Date(2026, 10, 30, 8).toISOString(), dayType: 'push' }], rotation: 1 }, NOW);
  assert.equal(s2[0].done.dayType, 'push'); assert.equal(s2[0].planned, false);
  assert.equal(s2.find(d => d.planned).dayType, 'pull');
});

test('effectiveWeekdays falls back to a default spread', () => {
  assert.deepEqual(effectiveWeekdays({ days: 3, weekdays: null }), [1, 3, 5]);
  assert.deepEqual(effectiveWeekdays({ days: 3, weekdays: [6, 2] }), [2, 6]);
});
