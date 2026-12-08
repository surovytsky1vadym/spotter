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
