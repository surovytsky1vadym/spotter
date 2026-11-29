// Plans for the 8 interview personas (see tests/persona-plans.mjs): every split day, variants A–C,
// plus the candidate list of every muscle. Used to prove a change leaves gym === null output untouched.
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';

const PERSONAS = [
  ['daria', { goal: 'maintain', level: 'intermediate', location: 'home', injuries: ['knee'] }, ['fb3', 'ul2']],
  ['valeriia', { goal: 'gain', level: 'beginner', location: 'gym', injuries: [] }, ['fb3', 'ppl']],
  ['vlad', { goal: 'gain', level: 'intermediate', location: 'gym', injuries: [] }, ['ul2']],
  ['iryna', { goal: 'maintain', level: 'intermediate', location: 'gym', injuries: ['lower_back'] }, ['fb3', 'ppl']],
  ['dmytro', { goal: 'gain', level: 'intermediate', location: 'gym', injuries: [] }, ['ul2']],
  ['yulia', { goal: 'cut', level: 'intermediate', location: 'home', injuries: [] }, ['fb3', 'ppl']],
  ['vladyslav', { goal: 'gain', level: 'returning', location: 'gym', injuries: ['elbow', 'lower_back'] }, ['ul2', 'ppl']],
  ['dmytro-ret', { goal: 'cut', level: 'returning', location: 'gym', injuries: [] }, ['fb3']],
  ['adv-gym', { goal: 'gain', level: 'advanced', location: 'gym', injuries: [] }, ['ppl', 'ul2', 'fb3']],
];
const FULL = ['barbell', 'dumbbells', 'bench', 'pullup_bar', 'machines', 'cables'];

// root = directory that holds the app (…/app); gym is passed through ctx only when given.
export async function snapshot(root, gym) {
  const u = p => pathToFileURL(join(root, 'js', p)).href;
  const plan = await import(u('domain/plan.js'));
  const splits = await import(u('data/splits.js'));
  const labels = await import(u('data/labels.js'));
  const out = {};
  for (const [name, p, splitIds] of PERSONAS) {
    const equipment = p.location === 'home' ? ['dumbbells'] : FULL;
    const ctx = { location: p.location, level: p.level, injuries: p.injuries, equipment: new Set(equipment), exclude: new Set(), prefs: {}, subs: {} };
    if (gym !== undefined) ctx.gym = gym;
    const r = out[name] = { days: {}, cand: {} };
    for (const sid of splitIds) for (const dt of new Set(splits.splitById(sid).days)) for (const v of [0, 1, 2])
      r.days[`${sid}/${dt}/${v}`] = plan.buildDay(dt, ctx, p.goal, v).map(x => `${x.id}:${x.sets}x${x.reps}`);
    for (const m of labels.MUSCLES) r.cand[m] = plan.candidates(m, ctx).map(e => e.id);
  }
  return out;
}
