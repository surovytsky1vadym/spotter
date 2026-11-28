// Prints buildDay() output for the 8 interview personas. Usage: node tests/persona-plans.mjs
const base = new URL('../app/js/', import.meta.url).href;
const { buildDay, candidates, swapCandidate, exById } = await import(base + 'plan.js');
const { SPLITS, DAY_TYPES, splitById } = await import(base + 'splits.js');
const P = [
  ['#1 Daria', { goal: 'maintain', level: 'intermediate', location: 'home', days: 3, injuries: ['knee'] }, ['fb3', 'ul2']],
  ['#2 Valeriia', { goal: 'gain', level: 'beginner', location: 'gym', days: 3, injuries: [] }, ['fb3', 'ppl']],
  ['#3 Vlad', { goal: 'gain', level: 'intermediate', location: 'gym', days: 4, injuries: [] }, ['ul2']],
  ['#4 Iryna', { goal: 'maintain', level: 'intermediate', location: 'gym', days: 3, injuries: ['lower_back'] }, ['fb3', 'ppl']],
  ['#5 Dmytro', { goal: 'gain', level: 'intermediate', location: 'gym', days: 4, injuries: [] }, ['ul2']],
  ['#6 Yulia', { goal: 'cut', level: 'intermediate', location: 'home', days: 3, injuries: [] }, ['fb3', 'ppl']],
  ['#7 Vladyslav', { goal: 'gain', level: 'returning', location: 'gym', days: 4, injuries: ['elbow', 'lower_back'] }, ['ul2', 'ppl']],
  ['#8 Dmytro-ret', { goal: 'cut', level: 'returning', location: 'gym', days: 3, injuries: [] }, ['fb3']],
];
for (const [name, prof, splits] of P) {
  console.log(`\n===== ${name} ${JSON.stringify(prof)}`);
  const ctx = { location: prof.location, level: prof.level, injuries: prof.injuries, exclude: new Set() };
  for (const sid of splits) {
    const sp = splitById(sid);
    const seen = new Set();
    for (const dt of sp.days) {
      if (seen.has(dt)) continue; seen.add(dt);
      const day = buildDay(dt, ctx, prof.goal);
      console.log(`  [${sid}] ${DAY_TYPES[dt].name} (slots ${DAY_TYPES[dt].slots.join(',')})`);
      for (const x of day) { const e = exById(x.id); console.log(`     ${x.muscle.padEnd(10)} -> ${e.name} [${e.equip}, L${e.level}, loads ${e.loads.join('+')||'-'}] ${x.sets}x${x.reps}`); }
      if (day.length < 5) console.log(`     !! only ${day.length} exercises`);
      // swap depth per slot
      const w = { exercises: day.map(x => ({ ...x, history: [] })) };
      const depth = day.map(x => candidates(x.muscle, ctx).length);
      console.log(`     swap pool sizes per slot: ${depth.join(',')}`);
    }
  }
}
