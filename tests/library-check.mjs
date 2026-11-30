// Validates the exercise library (app/js/data/exercises.js) against CONTRACT.md + DESIGN.md.
// Run: node tests/library-check.mjs   (exit code 1 on any failure)
import { EXERCISES } from '../app/js/data/exercises.js';
import { EXERCISES as V1 } from '../app/js/exercises.js';

const MUSCLES = ['chest', 'back', 'lats', 'shoulders', 'side_delts', 'rear_delts', 'biceps', 'triceps', 'quads', 'hamstrings', 'glutes', 'calves', 'core'];
const AREAS = ['knee', 'lower_back', 'shoulder', 'elbow', 'wrist', 'neck', 'hip'];
const EQUIP = ['barbell', 'dumbbell', 'machine', 'cable', 'bodyweight'];
const NEEDS = ['barbell', 'dumbbells', 'machines', 'cables', 'pullup_bar', 'bench'];
const EQUIP_NEED = { barbell: 'barbell', dumbbell: 'dumbbells', machine: 'machines', cable: 'cables' };
const REQUIRED = ['bench_press', 'squat', 'goblet_squat', 'lunges_db', 'bulgarian_split_squat', 'push_up', 'incline_db_press', 'chest_press_machine'];
const KEYS = ['id', 'name', 'nameEn', 'muscle', 'equip', 'home', 'level', 'secondary', 'needs', 'loads', 'cues', 'video', 'bw', 'timed', 'machine', 'catalog'];
import { MACHINES, MACHINE_CATS } from '../app/js/data/machines.js';

const errors = [];
const warns = [];
const fail = (id, msg) => errors.push(`${id}: ${msg}`);
const isStrArr = a => Array.isArray(a) && a.every(x => typeof x === 'string');
const uniq = a => new Set(a).size === a.length;

const ids = new Set();
const enNames = new Set();
for (const e of EXERCISES) {
  const id = e.id ?? '(no id)';
  for (const k of Object.keys(e)) if (!KEYS.includes(k)) fail(id, `unknown key ${k}`);
  if (typeof e.id !== 'string' || !/^[a-z][a-z0-9_]*$/.test(e.id)) fail(id, 'id must be snake_case');
  if (ids.has(e.id)) fail(id, 'duplicate id');
  ids.add(e.id);
  if (typeof e.name !== 'string' || !/[а-яіїєґ]/i.test(e.name)) fail(id, 'name must be Ukrainian');
  if (typeof e.nameEn !== 'string' || !/^[A-Za-z0-9 ()'\-]+$/.test(e.nameEn)) fail(id, 'nameEn must be plain English');
  else {
    if (e.nameEn.length > 28) warns.push(`${id}: nameEn "${e.nameEn}" is ${e.nameEn.length} chars (>28)`);
    if (enNames.has(e.nameEn)) fail(id, `duplicate nameEn ${e.nameEn}`);
    enNames.add(e.nameEn);
  }
  if (!MUSCLES.includes(e.muscle)) fail(id, `bad muscle ${e.muscle}`);
  if (!EQUIP.includes(e.equip)) fail(id, `bad equip ${e.equip}`);
  if (typeof e.home !== 'boolean') fail(id, 'home must be boolean');
  if (![1, 2, 3].includes(e.level)) fail(id, 'level must be 1..3');
  if (typeof e.bw !== 'boolean') fail(id, 'bw must be boolean');
  if ('timed' in e && e.timed !== true) fail(id, 'timed, when present, must be true');

  if (!isStrArr(e.secondary) || e.secondary.length > 3 || !uniq(e.secondary)) fail(id, 'secondary must be 0–3 unique keys');
  else for (const m of e.secondary) {
    if (!MUSCLES.includes(m)) fail(id, `bad secondary ${m}`);
    if (m === e.muscle) fail(id, 'secondary repeats primary muscle');
  }

  if (!isStrArr(e.needs) || !uniq(e.needs)) fail(id, 'needs must be unique strings');
  else {
    for (const n of e.needs) if (!NEEDS.includes(n)) fail(id, `bad needs value ${n}`);
    const want = EQUIP_NEED[e.equip];
    if (want && !e.needs.includes(want)) fail(id, `equip ${e.equip} but needs lacks ${want}`);
    if (e.equip === 'bodyweight' && e.needs.some(n => !['pullup_bar', 'bench'].includes(n))) fail(id, 'bodyweight exercise needs loaded equipment');
    if (e.home && !e.needs.every(n => n === 'dumbbells')) fail(id, `home:true but needs ${JSON.stringify(e.needs)}`);
  }
  if (e.bw && e.equip !== 'bodyweight') fail(id, 'bw:true requires equip bodyweight');
  if (e.equip === 'bodyweight' && !e.bw) fail(id, 'equip bodyweight requires bw:true');

  if (!isStrArr(e.loads) || !uniq(e.loads)) fail(id, 'loads must be unique strings');
  else for (const a of e.loads) if (!AREAS.includes(a)) fail(id, `bad load area ${a}`);

  if (!isStrArr(e.cues) || e.cues.length !== 3) fail(id, 'exactly 3 cues');
  else for (const c of e.cues) {
    if (!c.trim()) fail(id, 'empty cue');
    if ([...c].length > 60) fail(id, `cue > 60 chars: "${c}"`);
    if (!/[а-яіїєґ]/i.test(c)) fail(id, `cue not Ukrainian: "${c}"`);
  }
  if ('machine' in e) {
    const m = MACHINES.find(x => x.id === e.machine);
    if (!m) fail(id, `unknown machine ${e.machine}`);
  }
  if ('catalog' in e && (e.catalog !== true || !e.machine)) fail(id, 'catalog:true needs a machine');
  if (!(e.video === null || (typeof e.video === 'string' && /^[A-Za-z0-9_-]{11}$/.test(e.video)))) fail(id, 'video must be an 11-char id or null');
}

// v1 compatibility: every v1 exercise kept with the same name and video id.
for (const o of V1) {
  const n = EXERCISES.find(e => e.id === o.id);
  if (!n) { fail(o.id, 'v1 exercise missing'); continue; }
  if (n.name !== o.name) fail(o.id, 'Ukrainian name changed');
  if (n.video !== o.video) fail(o.id, 'video id changed');
}

for (const id of REQUIRED) if (!ids.has(id)) fail(id, 'CONTRACT-required id missing');
const by = id => EXERCISES.find(e => e.id === id);
if (by('bench_press') && (by('bench_press').muscle !== 'chest' || by('bench_press').equip !== 'barbell')) fail('bench_press', 'must be chest/barbell');
if (by('squat') && (by('squat').muscle !== 'quads' || by('squat').equip !== 'barbell')) fail('squat', 'must be quads/barbell');

// Machine catalogue.
{
  const mIds = new Set();
  for (const m of MACHINES) {
    if (mIds.has(m.id)) fail(m.id, 'duplicate machine id');
    mIds.add(m.id);
    if (!MACHINE_CATS.includes(m.cat)) fail(m.id, `bad category ${m.cat}`);
    if (!NEEDS.includes(m.group)) fail(m.id, `bad equipment group ${m.group}`);
    if (!/[а-яіїєґ]/i.test(m.name)) fail(m.id, 'machine name must be Ukrainian');
  }
  const noEx = MACHINES.filter(m => m.cat !== 'Кардіо' && !EXERCISES.some(e => e.machine === m.id));
  if (noEx.length) warns.push(`machines without exercises: ${noEx.map(m => m.id).join(', ')}`);
  console.log(`Machines: ${MACHINES.length}, catalogue exercises: ${EXERCISES.filter(e => e.catalog).length}`);
}

// Coverage.
const rows = [];
for (const m of MUSCLES) {
  const all = EXERCISES.filter(e => e.muscle === m);
  const gymOnly = all.filter(e => !e.home).length;
  const home = all.filter(e => e.home);
  const homeBw = home.filter(e => e.needs.length === 0).length;
  rows.push({ muscle: m, gym: all.length, gymOnly, home: home.length, homeBw });
  const gymMin = ['chest', 'back', 'quads'].includes(m) ? 4 : 3;
  if (all.length < gymMin) fail(m, `only ${all.length} gym options (need ≥${gymMin})`);
  if (gymOnly < 3) fail(m, `only ${gymOnly} gym-only (home:false) options (need ≥3)`);
  if (m === 'calves') { if (home.length !== 1) fail(m, `calves must have EXACTLY 1 home option, has ${home.length} (spec S4)`); }
  else if (home.length < 2) fail(m, `only ${home.length} home options (need ≥2)`);
}

console.log(`Exercises: ${EXERCISES.length} (v1: ${V1.length}), with video: ${EXERCISES.filter(e => e.video).length}`);
console.log('muscle       gym(all)  gym-only  home(+db)  home bw-only');
for (const r of rows) console.log(`${r.muscle.padEnd(12)} ${String(r.gym).padStart(8)}  ${String(r.gymOnly).padStart(8)}  ${String(r.home).padStart(9)}  ${String(r.homeBw).padStart(11)}`);
for (const w of warns) console.log('WARN', w);
if (errors.length) {
  for (const e of errors) console.error('FAIL', e);
  console.error(`\n${errors.length} problem(s).`);
  process.exit(1);
}
console.log('\nlibrary-check: all checks passed');
