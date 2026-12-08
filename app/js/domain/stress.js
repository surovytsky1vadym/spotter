// Joint-stress gate (engine phase 0). Pure: no DOM, no state.
// Every exercise in STRESS carries tags `<region prefix>_<kind>:<level>`, level 0-3 (none, low, moderate, high).
// A flagged region (profile.injuries) blocks: any tag of level 3 on the region, and level >= 2 on its provoking tags
// (zone "caution", engine-design.md 5.2). An exercise with NO tags for a flagged region it `loads` is blocked as before
// (conservative default), machines and cables included: there is no guided bypass any more.
// The pattern lists (hpush, vpush, hpull, vpull, squat, hinge) are used to audit a gym setup.

import { EXMETA, TAG_REGION as PREFIX } from '../data/exmeta.js';
// Tags that provoke pain by default when the region is flagged without a pain level.
const PROVOKING = {
  shoulder: ['sh_overhead', 'sh_endrange'],
  lower_back: ['lb_hinge', 'lb_flexion', 'lb_axial'],
  knee: ['kn_deep', 'kn_shear', 'kn_impact'],
  elbow: ['el_ext', 'el_endrange'],
  wrist: ['wr_ext'],
  hip: ['hp_endrange'],
  neck: ['nk_load'],
};

// The tag table lives in data/exmeta.js (one row per exercise); STRESS / PATTERN are views of it.
export const STRESS = Object.fromEntries(Object.entries(EXMETA).map(([id, m]) => [id, m.stress]));

// Movement patterns for the press / row / squat / hinge audit (compound patterns only; lunge counts as squat).
const COMPOUND = new Set(['hpush', 'vpush', 'hpull', 'vpull', 'squat', 'hinge', 'lunge']);
export const PATTERN = Object.fromEntries(Object.entries(EXMETA).filter(([, m]) => COMPOUND.has(m.pattern)).map(([id, m]) => [id, m.pattern === 'lunge' ? 'squat' : m.pattern]));
export const patternOf = id => PATTERN[id] || null;
export const isPress = id => PATTERN[id] === 'hpush' || PATTERN[id] === 'vpush';

const tagsIn = (id, region) => Object.entries(STRESS[id] || {}).filter(([k]) => PREFIX[k.split('_')[0]] === region);

// Pain zones per region (engine-design.md 5.2). caution = the phase-0 rule (level 3 anywhere, level >= 2 on the provoking tags);
// amber blocks level >= 2 on every tag of the region; red blocks level >= 1. An untagged exercise that loads the region is blocked in every zone.
export const ZONES = ['none', 'caution', 'amber', 'red'];
export const zoneRank = z => Math.max(0, ZONES.indexOf(z));
const zoneOf = (zones, region) => (zones && ZONES.includes(zones[region]) && zones[region] !== 'none' ? zones[region] : 'caution');
// Why an exercise is blocked for one flagged region: null = allowed.
export function blockedFor(e, region, zone = 'caution') {
  const tags = tagsIn(e.id, region);
  if (!tags.length) return e.loads?.includes(region) ? 'unlisted' : null;
  const prov = PROVOKING[region] || [];
  for (const [k, lv] of tags) {
    if (zone === 'red' ? lv >= 1 : zone === 'amber' ? lv >= 2 : (lv >= 3 || (lv >= 2 && prov.includes(k)))) return k;
  }
  return null;
}
// protect: Set of flagged regions; zones: { region: zone } (missing = caution); allow: Set of exercise ids the user took back (return path,
// honoured only while the blocking zone is caution). true when the exercise must stay out of the plan.
// allow may be a Map id -> region (taken back for that region only) or a plain Set of ids (any region).
const allowedFor = (allow, id, r) => !!allow && (allow instanceof Map ? allow.get(id) === r : allow.has(id));
export const stressBlocked = (e, protect, zones = null, allow = null) => {
  for (const r of protect) {
    const z = zoneOf(zones, r);
    if (blockedFor(e, r, z) && !(allowedFor(allow, e.id, r) && z === 'caution')) return true;
  }
  return false;
};
export const REGIONS = Object.values(PREFIX);
// Stress of one exercise on one region, 0-3 (no tags and the region listed in `loads` counts as 3, like stressRisk).
export function riskOn(e, region) {
  const tags = tagsIn(e.id, region);
  if (!tags.length) return e.loads?.includes(region) ? 3 : 0;
  return Math.max(0, ...tags.map(([, lv]) => lv));
}
// The worst pain zone among the flagged regions an exercise really provokes (tag level >= 1, or an unlisted load): 'none' | 'caution' | 'amber' | 'red'.
// zones: { region: zone }. Used for the pain dose (fewer sets, more reps, more reserve, lighter load).
export function provokedZone(e, zones) {
  let worst = 'none';
  for (const [region, z] of Object.entries(zones || {})) {
    if (!ZONES.includes(z) || z === 'none' || riskOn(e, region) < 1) continue;
    if (zoneRank(z) > zoneRank(worst)) worst = z;
  }
  return worst;
}
// Sort key for «less stressful first»: highest level among the flagged regions' tags (unlisted loads count as 3).
export function stressRisk(e, protect) {
  let m = 0;
  for (const r of protect) {
    const tags = tagsIn(e.id, r);
    if (!tags.length) { if (e.loads?.includes(r)) m = Math.max(m, 3); continue; }
    for (const [, lv] of tags) m = Math.max(m, lv);
  }
  return m;
}

// Neighbour muscles tried before the region-wide fallback when a slot has no allowed exercise (tier T1).
export const NEIGHBOURS = { shoulders: ['side_delts', 'rear_delts'], side_delts: ['rear_delts'], rear_delts: ['side_delts'], lats: ['back'], back: ['lats'], quads: ['glutes'], hamstrings: ['glutes'], glutes: ['hamstrings'] };

export const PATTERN_LABEL = { press: 'жиму', row: 'тяги', squat: 'присідань', hinge: 'станової тяги' };
const GROUP = { hpush: 'press', vpush: 'press', hpull: 'row', vpull: 'row', squat: 'squat', hinge: 'hinge' };
// Which of press / row / squat / hinge have no LOADED exercise under `ctx` (a plan ctx: location, level, equipment, gym, injuries).
// Bodyweight-only exercises (push-up, bridge) do not count: the question is whether the gym setup gives a weighted press, row, squat and hinge.
// → ['press', 'row', ...]. `candidatesFn` is plan.candidates, `exercises` the library (injected to keep this file free of imports).
export function missingPatterns(ctx, candidatesFn, exercises) {
  const have = new Set();
  const muscles = [...new Set(exercises.map(e => e.muscle))];
  for (const m of muscles) for (const e of candidatesFn(m, { ...ctx, exclude: new Set() }))
    if (GROUP[PATTERN[e.id]] && (e.equip !== 'bodyweight' || (e.needs || []).length)) have.add(GROUP[PATTERN[e.id]]);
  return Object.keys(PATTERN_LABEL).filter(g => !have.has(g));
}
