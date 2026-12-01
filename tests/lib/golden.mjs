// Golden plans: buildDay() for the A4 contract profile and the design personas (engine-design.md section 13).
// `contract` must never change (A4 S1: gain + beginner + gym, no injuries); `personas` change only with an entry in docs/spec-changes.md.
// Regenerate: UPDATE_GOLDEN=1 node --test tests/golden-plans.test.mjs
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';

const FULL = ['barbell', 'dumbbells', 'bench', 'pullup_bar', 'machines', 'cables'];
// Small gym of P3 (Назар): barbell + rack, flat bench, dumbbells, cable crossover, lat pulldown, seated row, leg press; no chest-press or shoulder-press machine.
const P3_GYM = ['power_rack', 'flat_bench', 'dumbbell_rack', 'cable_crossover', 'lat_pulldown_m', 'seated_row_m', 'leg_press', 'pullup_station'];
export const CONTRACT = { goal: 'gain', level: 'beginner', location: 'gym', injuries: [], equipment: FULL };
export const PERSONAS = [
  ['P1-olena', { goal: 'gain', level: 'beginner', location: 'gym', injuries: [], equipment: FULL }, ['fb3']],
  ['P2-dmytro', { goal: 'gain', level: 'returning', location: 'gym', injuries: [], equipment: FULL }, ['ul2']],
  ['P3-nazar', { goal: 'gain', level: 'intermediate', location: 'gym', injuries: ['shoulder'], equipment: FULL, gym: P3_GYM }, ['ul2', 'ppl']],
  ['P4-andrii', { goal: 'maintain', level: 'beginner', location: 'home', injuries: ['lower_back'], equipment: ['dumbbells'] }, ['fb3']],
  ['P5-shoulder-full-gym', { goal: 'gain', level: 'intermediate', location: 'gym', injuries: ['shoulder'], equipment: FULL }, ['ppl', 'ul2']],
];

export async function golden(root) {
  const u = p => pathToFileURL(join(root, 'js', p)).href;
  const plan = await import(u('domain/plan.js'));
  const splits = await import(u('data/splits.js'));
  const run = (p, splitIds, all) => {
    const ctx = { location: p.location, level: p.level, injuries: p.injuries, equipment: new Set(p.equipment), exclude: new Set(), prefs: {}, subs: {} };
    if (p.gym) ctx.gym = p.gym;
    const out = {};
    for (const sid of splitIds) for (const dt of new Set(splits.splitById(sid).days)) for (const v of [0, 1, 2])
      out[`${sid}/${dt}/${v}`] = plan.buildDay(dt, ctx, p.goal, v).map(x => `${x.id}:${x.sets}x${x.reps}`);
    return out;
  };
  const contract = run(CONTRACT, splits.SPLITS.map(s => s.id));
  const personas = {};
  for (const [name, p, ids] of PERSONAS) personas[name] = run(p, ids);
  return { contract, personas };
}
