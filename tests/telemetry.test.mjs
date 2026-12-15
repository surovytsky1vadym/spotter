// Run: node --test tests/telemetry.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeEvents, computeAll, activation } from '../app/js/metrics.js';
import { sendAllowed, flush, beacon } from '../app/js/core/events.js';
import { reset, load, migrate, fresh } from '../app/js/core/state.js';

let n = 0;
const ev = (uid, ts, type, props = {}) => ({ id: `t${++n}`, uid, ts, type, props, v: 1, tz: 'UTC' });
const day = (d, h = 10) => new Date(Date.parse('2026-11-02T00:00:00Z') + d * 86400000 + h * 3600000).toISOString();

test('uid_linked maps the new uid onto the old one', () => {
  const out = normalizeEvents([
    ev('SP-AAAA', day(0), 'quiz_completed'),
    ev('SP-AAAA', day(1), 'reset'),
    ev('SP-BBBB', day(1, 11), 'uid_linked', { prev: 'SP-AAAA', chain: ['SP-AAAA'] }),
    ev('SP-BBBB', day(2), 'quiz_completed'),
  ]);
  assert.deepEqual([...new Set(out.map((e) => e.uid))], ['SP-AAAA']);
});

test('chained resets collapse to the earliest uid', () => {
  const out = normalizeEvents([
    ev('SP-AAAA', day(0), 'app_open'),
    ev('SP-BBBB', day(1), 'uid_linked', { prev: 'SP-AAAA', chain: ['SP-AAAA'] }),
    ev('SP-CCCC', day(2), 'uid_linked', { prev: 'SP-BBBB', chain: ['SP-AAAA', 'SP-BBBB'] }),
    ev('SP-CCCC', day(3), 'app_open'),
  ]);
  assert.deepEqual([...new Set(out.map((e) => e.uid))], ['SP-AAAA']);
});

test('a lost middle link is recovered from the chain, and a cycle does not hang', () => {
  const out = normalizeEvents([
    ev('SP-CCCC', day(2), 'uid_linked', { prev: 'SP-BBBB', chain: ['SP-AAAA', 'SP-BBBB'] }),
    ev('SP-BBBB', day(1), 'app_open'),
    ev('SP-XXXX', day(1), 'uid_linked', { prev: 'SP-YYYY' }),
    ev('SP-YYYY', day(1), 'uid_linked', { prev: 'SP-XXXX' }),
  ]);
  assert.equal(out.find((e) => e.type === 'app_open').uid, 'SP-AAAA');
  assert.ok(out.every((e) => typeof e.uid === 'string'));
});

test('a reset does not add a second user to the denominators', () => {
  const checkin = (uid, d) => ev(uid, day(d, 9), 'checkin_submitted', { energy: 3, sleep: 7 });
  const wk = (uid, d, wid) => [ev(uid, day(d, 10), 'workout_started', { wid }), ev(uid, day(d, 11), 'workout_saved', { wid })];
  const base = [ev('SP-AAAA', day(0), 'quiz_completed'), checkin('SP-AAAA', 1), ...wk('SP-AAAA', 1, 'w1')];
  const split = [
    ...base,
    ev('SP-AAAA', day(2), 'reset'),
    ev('SP-BBBB', day(2, 1), 'uid_linked', { prev: 'SP-AAAA', chain: ['SP-AAAA'] }),
    checkin('SP-BBBB', 3), ...wk('SP-BBBB', 3, 'w2'),
  ];
  const without = [...base, checkin('SP-AAAA', 3), ...wk('SP-AAAA', 3, 'w2')];
  const now = Date.parse(day(20));
  assert.deepEqual(activation(normalizeEvents(split), now), activation(normalizeEvents(without), now));
  const users = computeAll(split, { now }).users || null;
  if (users) assert.equal(users.length, 1);
});

test('send filter blocks local hosts and webdriver, allows the real site', () => {
  for (const hostname of ['localhost', '127.0.0.1', '::1', '[::1]', '', 'LOCALHOST']) assert.equal(sendAllowed({ hostname, webdriver: false }), false, hostname);
  assert.equal(sendAllowed({ hostname: 'spotter.example', webdriver: true }), false);
  assert.equal(sendAllowed({ hostname: 'spotter.example', webdriver: false }), true);
  assert.equal(sendAllowed({ hostname: 'spotter.example' }), true);
});

test('with no location (node) nothing is sent', async () => {
  assert.equal(sendAllowed(), false);
  const real = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = () => { calls++; return Promise.reject(new Error('network')); };
  try { assert.equal(await flush({ backup: true }), false); beacon(); } finally { globalThis.fetch = real; }
  assert.equal(calls, 0);
});

test('reset keeps the old uids in prevUids and gives a new uid', () => {
  const a = load().uid;
  reset();
  const b = load();
  assert.notEqual(b.uid, a);
  assert.deepEqual(b.prevUids, [a]);
  reset();
  assert.deepEqual(load().prevUids, [a, b.uid]);
});

test('migrate adds prevUids to old state', () => {
  const old = fresh(); delete old.prevUids;
  assert.deepEqual(migrate(old).prevUids, []);
});
