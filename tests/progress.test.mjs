import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildSeed } from './fixtures/seed.mjs';
import {
  e1rm, weekSummary, streak, prs, exerciseSeries, weeklyVolume, newPRs, activityDays, muscleSets, recordStats, exerciseIndex, totals,
} from '../app/js/domain/progress.js';
import { fatigue, readyMuscles, restDaySuggestion, secondaryOf } from '../app/js/domain/recovery.js';

const NOW = new Date('2026-11-29T12:00:00');
const S = buildSeed(NOW);

const rec = (date, exercises, extra = {}) => ({ wid: 'x' + Math.random().toString(16).slice(2, 8), date: new Date(date).toISOString(), dayType: 'push', exercises, ...extra });
const ex = (id, muscle, sets, more = {}) => ({ id, name: id, muscle, sets: sets.map(([w, r]) => ({ w, r })), ...more });

test('Epley e1RM', () => {
  assert.equal(e1rm(100, 1), 100);
  assert.equal(Math.round(e1rm(100, 10) * 10) / 10, 133.3);
  assert.equal(e1rm(0, 10), 0);
  assert.equal(e1rm(50, 0), 0);
});

test('weekSummary counts this week only (Mon start)', () => {
  const w = weekSummary(S, NOW); // Sunday 29 Nov: week = 23..29 Nov → 25 and 28 Nov
  assert.equal(w.workouts, 2);
  assert.equal(w.workoutsTarget, 3);
  assert.equal(w.checkins, 2);
  assert.ok(w.sets > 0 && w.volume > 0);
});

test('streak counts consecutive weeks with a workout', () => {
  const st = streak(S, NOW);
  assert.equal(st.weeks, 6); // weeks of 19 Oct .. 23 Nov, all with workouts
  assert.equal(st.thisWeek, true);
  const st2 = streak(S, new Date('2026-12-02T12:00:00')); // empty new week does not break it
  assert.equal(st2.weeks, 6);
  assert.equal(st2.thisWeek, false);
  assert.equal(streak({ history: [] }, NOW).weeks, 0);
});

test('prs: best top-set weight and best e1RM per exercise', () => {
  const list = prs(S);
  const bench = list.find(p => p.id === 'bench_press');
  assert.equal(bench.weight.w, 60);
  assert.ok(bench.e1rm.value >= 60 * (1 + 8 / 30) - 0.1);
  assert.equal(bench.sessions, 5);
  assert.ok(!list.some(p => p.id === 'db_lateral_raise' && p.sessions === 5)); // skipped once
});

test('exerciseSeries: one point per session, ordered', () => {
  const s = exerciseSeries(S, 'bench_press');
  assert.equal(s.length, 5);
  assert.deepEqual(s.map(p => p.y), [50, 52.5, 55, 57.5, 60]);
  assert.ok(s.every((p, i) => i === 0 || p.x > s[i - 1].x));
  assert.deepEqual(exerciseSeries(S, 'nope'), []);
});

test('weeklyVolume returns N weeks, current last', () => {
  const v = weeklyVolume(S, 8, NOW);
  assert.equal(v.length, 8);
  assert.equal(v[7].current, true);
  assert.ok(v.slice(0, 1).every(x => x.value === 0)); // before history started
  assert.ok(v[7].value > 0);
  const total = v.reduce((a, x) => a + x.workouts, 0);
  assert.equal(total, 14);
});

test('newPRs: beats previous best, ignores first attempts', () => {
  const last = S.history[S.history.length - 1];
  const prsLast = newPRs(S, last);
  assert.ok(prsLast.some(p => p.id === 'lat_pulldown' && p.kind === 'weight' && p.value === 55 && p.prev === 52.5));
  const fresh = rec(NOW, [ex('lat_pulldown', 'lats', [[60, 5]]), ex('brand_new', 'chest', [[20, 10]])]);
  const r = newPRs(S, fresh);
  assert.deepEqual(r.map(p => p.id), ['lat_pulldown']);
  // Same weight, more reps → e1RM PR
  const reps = rec(NOW, [ex('lat_pulldown', 'lats', [[55, 12]])]);
  assert.equal(newPRs(S, reps)[0].kind, 'e1rm');
  assert.deepEqual(newPRs(S, rec(NOW, [ex('lat_pulldown', 'lats', [[30, 5]])])), []);
});

test('activityDays: 12 weeks of days, Monday first', () => {
  const d = activityDays(S, 12, NOW);
  assert.equal(d.length, 84);
  assert.equal(d[0].date.getDay(), 1);
  assert.equal(d.filter(x => x.value > 0).length, 14);
  assert.equal(d.filter(x => x.future).length, 0); // NOW is Sunday
});

test('muscleSets & recordStats', () => {
  const m = muscleSets(S, { now: NOW, secondaryOf });
  assert.ok(m.chest >= 8); // bench 4 + incline 4 (25 Nov)
  assert.ok(m.triceps > 4); // pushdown + secondary
  const st = recordStats(S.history[6]);
  assert.equal(st.skipped, 1);
  assert.equal(recordStats(S.history[13]).pain, 1);
  assert.equal(totals(S).workouts, 14);
  const idx = exerciseIndex(S);
  assert.equal(idx[0].lastDate, S.history[13].date);
  assert.ok(idx.find(i => i.id === 'bench_press').delta === 10);
});

test('fatigue: last 72 h, primary 1, secondary 0.5, decaying', () => {
  const now = new Date('2026-11-29T12:00:00');
  const st = { history: [rec(new Date(now.getTime() - 2 * 36e5), [ex('bench_press', 'chest', [[60, 8], [60, 8], [60, 8], [60, 8]])])] };
  const f = fatigue(st, now);
  assert.ok(f.chest > 0.45 && f.chest <= 0.5);       // 4 sets × ~0.97 / 8
  assert.ok(Math.abs(f.triceps - f.chest / 2) < 0.02); // secondary half
  assert.equal(f.quads, 0);
  const old = { history: [rec(new Date(now.getTime() - 80 * 36e5), [ex('squat', 'quads', [[60, 8]])])] };
  assert.equal(fatigue(old, now).quads, 0);
  const later = fatigue(st, new Date(now.getTime() + 36 * 36e5));
  assert.ok(later.chest < f.chest);
  const sat = { history: [rec(now, [ex('squat', 'quads', Array(12).fill([60, 8]))])] };
  assert.equal(fatigue(sat, now).quads, 1);
});

test('readyMuscles excludes freshly trained muscles', () => {
  const r = readyMuscles(S, NOW); // pull on 28 Nov
  assert.ok(!r.includes('lats'));
  assert.ok(!r.includes('back'));
  assert.ok(r.includes('quads'));
  assert.ok(r.includes('chest') || r.includes('calves'));
});

test('restDaySuggestion: low energy twice, or 4+ days in a row', () => {
  assert.equal(restDaySuggestion(S, NOW), null);
  const low = { history: [rec('2026-11-20T18:00', [], { checkin: { energy: 2 } }), rec('2026-11-24T18:00', [], { checkin: { energy: 1 } })] };
  assert.equal(restDaySuggestion(low, NOW).reason, 'low_energy');
  const mixed = { history: [rec('2026-11-20T18:00', [], { checkin: { energy: 2 } }), rec('2026-11-24T18:00', [], { checkin: { energy: 3 } })] };
  assert.equal(restDaySuggestion(mixed, NOW), null);
  const run = { history: [25, 26, 27, 28].map(d => rec(`2026-11-${d}T18:00`, [], { checkin: { energy: 4 } })) };
  const r = restDaySuggestion(run, NOW);
  assert.equal(r.reason, 'streak');
  assert.equal(r.days, 4);
  const three = { history: [26, 27, 28].map(d => rec(`2026-11-${d}T18:00`, [], { checkin: { energy: 4 } })) };
  assert.equal(restDaySuggestion(three, NOW), null);
});

import { achievements, newAchievements } from '../app/js/domain/progress.js';
test('achievements: earned dates and new ones per record', () => {
  const a = Object.fromEntries(achievements(S).map(x => [x.id, x]));
  assert.equal(a.first.date, S.history[0].date);
  assert.equal(a.s5.date, S.history[4].date);
  assert.equal(a.s10.date, S.history[9].date);
  assert.equal(a.s25.date, null);
  assert.ok(a.first_pr.date);
  assert.ok(a.streak4.date);
  assert.ok(a.t10.date);
  const none = { history: [] };
  const first = rec(NOW, [ex('bench_press', 'chest', [[40, 10]])]);
  assert.deepEqual(newAchievements(none, first).map(x => x.id), ['first']);
  const fifth = { history: S.history.slice(0, 4) };
  assert.ok(newAchievements(fifth, S.history[4]).some(x => x.id === 's5'));
  assert.ok(!newAchievements(S, S.history[13]).some(x => x.id === 'first'));
});
