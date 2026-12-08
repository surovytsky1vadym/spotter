// Batch 20: design audit bugs (one source for weights, dates, data, substitutions, plurals).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const store = {};
globalThis.addEventListener = () => {};
globalThis.document = { addEventListener() {}, visibilityState: 'visible' };
globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: k => { delete store[k]; } };
const { replace, fresh } = await import('../app/js/core/state.js');
const session = await import('../app/js/core/session.js');
const { SPLITS } = await import('../app/js/data/splits.js');

const EQ = ['barbell', 'dumbbells', 'bench', 'pullup_bar', 'machines', 'cables'];
const setup = (sp, level, injuries, goal = 'gain') => {
  const st = fresh();
  st.profile = { goal, level, location: 'gym', injuries, equipment: EQ, days: sp.days.length };
  st.settings.split = sp.id; replace(st);
};

test('reveal: a «replaced» line never contradicts a day card (every split, level, region); every day variant is reported', () => {
  let lines = 0;
  for (const sp of SPLITS) for (const level of ['beginner', 'intermediate', 'advanced']) for (const inj of [['lower_back'], ['knee'], ['shoulder'], ['lower_back', 'knee']]) {
    setup(sp, level, inj);
    const week = session.splitWeek('gym');
    const names = new Set(week.flatMap(d => d.exercises.map(x => x.name)));
    for (const l of session.weekAdaptationLines('gym')) {
      lines++;
      const m = l.match(/: (.+?) →/) || l.match(/прибрали (.+)$/);
      assert.ok(m && !names.has(m[1]), `${sp.id} ${level} ${inj}: «${l}» but a day still holds it`);
    }
  }
  assert.ok(lines > 100);
  // the old reveal asked only the next variant of each day type: a whole-body ×3 week reports more than one variant now
  setup(SPLITS.find(s => s.id === 'fb3'), 'intermediate', ['lower_back']);
  const old = new Set(['full'].flatMap(dt => session.adaptationLines('gym', dt)));
  assert.ok(session.weekAdaptationLines('gym').length >= old.size);
});

test('plurals: no «N підходів / вправ / хвилин» hard-coded after a number in the views', () => {
  const walk = d => readdirSync(d).flatMap(f => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
  for (const f of walk('app/js/views').concat(walk('app/js/ui'), walk('app/js/core'))) {
    const src = readFileSync(f, 'utf8');
    for (const m of src.matchAll(/\$\{[^}]+\}\s+(підходів|вправ|хвилин)\b(?! без)/g)) {
      const before = src.slice(Math.max(0, m.index - 12), m.index);
      assert.ok(/з $/.test(before) || /Виконано/.test(src.slice(Math.max(0, m.index - 60), m.index)) || /від \$\{MIN/.test(src.slice(Math.max(0, m.index - 30), m.index + 40)), `${f}: ${m[0]}`);
    }
  }
});

// ---------- item 1: one weight in the field ----------
const day = 864e5, iso = n => new Date(Date.now() - n * day).toISOString();
const past = (daysAgo, id, w, reps) => ({ wid: 'h' + daysAgo, date: iso(daysAgo), dayType: 'upper', exercises: [{ id, name: id, muscle: 'chest', pain: false, skipped: false, swappedFrom: null, sets: reps.map((r, i) => ({ w, r, ...(i === 0 ? { rir: 1 } : {}) })) }] });

test('the field holds today\'s progression target (the remembered weight stays in «prefill» for the caption); no target keeps the remembered weight', () => {
  const st = fresh();
  st.profile = { goal: 'gain', level: 'intermediate', location: 'gym', injuries: [], equipment: EQ };
  st.settings.split = 'ul2'; st.settings.minutes = 75; st.rotation = 0;
  st.lastWeights.bench_press = { w: 80, r: 12, date: iso(3) };
  st.history = [past(10, 'bench_press', 80, [12, 12, 12]), past(3, 'bench_press', 80, [12, 12, 12])];
  replace(st);
  const x = session.startWorkout({ sleep: 8, energy: 4, pains: [], where: 'gym' }).exercises.find(y => y.id === 'bench_press');
  assert.equal(x.prefill, 80);
  const target = Number(x.log[0].w.replace(',', '.'));
  assert.ok(target > 80, `progressed target in the field, got ${x.log[0].w}`);
  assert.ok(x.log.every(l => l.w !== ''), 'every set holds a real weight, never an empty field behind a placeholder');
  // a lift with a remembered weight but no progression step keeps that weight
  const s2 = fresh();
  s2.profile = st.profile; s2.settings = { ...st.settings }; s2.lastWeights.bench_press = { w: 60, r: 8, date: iso(2) };
  replace(s2);
  assert.equal(session.startWorkout({ sleep: 8, energy: 4, pains: [], where: 'gym' }).exercises.find(y => y.id === 'bench_press').log[0].w, '60');
});

test('the workout screen has one weight caption: no «Минулого разу» chip and no «Сьогодні спробуй» chip', () => {
  const src = readFileSync('app/js/views/workout.js', 'utf8');
  assert.ok(!/Сьогодні спробуй|memory-chip|sug-chip/.test(src));
  assert.ok(!/memory-chip|sug-chip/.test(readFileSync('app/css/workout.css', 'utf8')));
});

// ---------- item 3: data agrees ----------
const prog = await import('../app/js/domain/progress.js');
test('records(): Progress lists exactly the records newPRs counts (a first attempt is not a record); volume has one function', () => {
  const rec = (n, id, w, r) => ({ wid: 'w' + n, date: iso(10 - n), dayType: 'upper', durationMin: 40, planned: 3, exercises: [{ id, name: id, muscle: 'chest', skipped: false, sets: [{ w, r }, { w, r }, { w, r }] }] });
  const st = { history: [rec(1, 'bench_press', 50, 8)] };
  assert.equal(prog.newPRs(st, st.history[0]).length, 0, 'session A: 0 records');
  assert.equal(prog.records(st).length, 0, 'Progress agrees: no record after the first session');
  assert.equal(prog.prs(st).length, 1, 'the personal best itself still exists (exercise page)');
  st.history.push(rec(2, 'bench_press', 52.5, 8), rec(3, 'squat', 80, 5));
  assert.equal(prog.newPRs(st, st.history[1]).length, 1);
  assert.deepEqual(prog.records(st).map(p => p.id), ['bench_press']);
  // finish, Home and Progress read one volume function: 3 x 52.5 x 8
  assert.equal(prog.volume(st.history[1]), 1260);
  assert.equal(prog.recordStats(st.history[1]).volume, 1260);
});

test('check-in: an untouched sleep slider shows a dash (saved as «не вказано»), never a number that is not saved', () => {
  const src = readFileSync('app/js/views/checkin.js', 'utf8');
  assert.match(src, /sleepText = v => \(v == null \? '—'/);
  assert.ok(!/v == null \? '7,5'/.test(src));
});

test('Progress exercise rows: the name wraps fully, no line clamp on the row title (it ran into «N раз»)', () => {
  const css = readFileSync('app/css/progress.css', 'utf8');
  assert.ok(!/\.b-row-title[^{]*\{[^}]*line-clamp/.test(css));
  assert.ok(!/title two/.test(readFileSync('app/js/views/progress.js', 'utf8')));
});

// Batch 20b: a ✓ tap is never lost to an auto-scroll or undone by a double tap.
test('set ✓: next-row scroll is instant and an immediate second tap does not un-log the set', () => {
  const src = readFileSync('app/js/views/workout.js', 'utf8');
  const fn = src.slice(src.indexOf('const nextRowIntoView'), src.indexOf('const paintCurrent'));
  assert.ok(fn.includes("behavior: 'auto'") && !/smooth/.test(fn), 'the auto-scroll after ✓ must not animate under the next tap');
  assert.match(src, /UNDO_GUARD_MS/);
  assert.match(src, /if \(l\.done && Date\.now\(\) - \(check\.doneAt \|\| 0\) < UNDO_GUARD_MS\) return;/);
});
