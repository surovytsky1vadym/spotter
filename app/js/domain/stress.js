// Joint-stress gate (engine phase 0). Pure: no DOM, no state.
// Every exercise in STRESS carries tags `<region prefix>_<kind>:<level>`, level 0-3 (none, low, moderate, high).
// A flagged region (profile.injuries) blocks: any tag of level 3 on the region, and level >= 2 on its provoking tags
// (zone "caution", engine-design.md 5.2). An exercise with NO tags for a flagged region it `loads` is blocked as before
// (conservative default), machines and cables included: there is no guided bypass any more.
// The pattern lists (hpush, vpush, hpull, vpull, squat, hinge) are used to audit a gym setup.

const PREFIX = { sh: 'shoulder', lb: 'lower_back', kn: 'knee', el: 'elbow', wr: 'wrist', hp: 'hip', nk: 'neck' };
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

const T = s => Object.fromEntries(s.trim().split(/\s+/).map(t => { const [k, v] = t.split(':'); return [k, +v]; }));
// id → tags. Only regions the table speaks for are listed; other regions fall back to the exercise's `loads`.
const RAW = {
  // chest: horizontal press
  bench_press: 'sh_hpress:2 sh_endrange:2',
  incline_db_press: 'sh_hpress:2 sh_overhead:1 sh_endrange:1',
  chest_press_machine: 'sh_hpress:1 sh_endrange:1 el_ext:1',
  push_up: 'sh_hpress:1',
  db_floor_press: 'sh_hpress:1 sh_endrange:0',
  decline_push_up: 'sh_hpress:2',
  machine_incline_press: 'sh_hpress:2 sh_overhead:1 sh_endrange:1 el_ext:1',
  smith_bench_press: 'sh_hpress:2 sh_endrange:2 el_ext:1 wr_ext:1',
  incline_barbell_press: 'sh_hpress:2 sh_overhead:1 sh_endrange:2',
  close_grip_bench_press: 'sh_hpress:2 sh_endrange:1',
  cable_fly: 'sh_endrange:2',
  pec_deck: 'sh_endrange:2',
  low_to_high_cable_fly: 'sh_endrange:2 sh_overhead:1',
  parallel_bar_dip: 'sh_endrange:3',
  // shoulders: vertical press and raises
  overhead_press: 'sh_overhead:3 lb_axial:2',
  db_shoulder_press: 'sh_overhead:2 lb_axial:1',
  machine_shoulder_press: 'sh_overhead:2 el_ext:1',
  smith_shoulder_press: 'sh_overhead:2 el_ext:1',
  pike_push_up: 'sh_overhead:2',
  landmine_press: 'sh_overhead:1 sh_hpress:1',
  db_lateral_raise: 'sh_abduction:1',
  cable_lateral_raise: 'sh_abduction:1',
  machine_lateral_raise: 'sh_abduction:1',
  cable_y_raise: 'sh_abduction:1 sh_overhead:1',
  db_upright_row: 'sh_abduction:3',
  cable_upright_row: 'sh_abduction:3 wr_ext:1',
  face_pull: 'sh_endrange:1',
  reverse_pec_deck: 'sh_endrange:1',
  db_rear_delt_fly: 'sh_endrange:1 lb_hinge:2',
  db_rear_delt_row: 'sh_endrange:1 lb_hinge:2',
  cable_rear_delt_fly: 'sh_endrange:1',
  // arms, calves, core (guided ones were never gated before)
  cable_curl: 'el_flex:1',
  machine_biceps_curl: 'el_flex:1',
  rope_hammer_curl: 'el_flex:1 wr_ext:0',
  preacher_curl: 'el_flex:2 el_endrange:2',
  standing_calf_raise: 'lb_axial:1',
  cable_crunch: 'lb_flexion:1',
  machine_crunch: 'lb_flexion:1',
  rotary_torso: 'lb_flexion:1',
  cable_woodchop: 'lb_flexion:1',
  // triceps
  cable_pushdown: 'el_ext:1',
  overhead_db_extension: 'sh_overhead:2 el_ext:2',
  cable_overhead_extension: 'sh_overhead:2 el_ext:2',
  chair_dips: 'sh_endrange:3',
  diamond_push_up: 'sh_hpress:2',
  seated_dip_machine: 'sh_endrange:2 el_ext:2',
  machine_triceps_extension: 'el_ext:2',
  // pulls
  lat_pulldown: 'sh_pull_over:2 el_flex:1',
  close_grip_pulldown: 'sh_pull_over:1 el_flex:1',
  single_arm_pulldown: 'sh_pull_over:1 el_flex:1',
  pull_up: 'sh_pull_over:2',
  chin_up: 'sh_pull_over:2',
  assisted_pull_up: 'sh_pull_over:1 el_flex:1',
  straight_arm_pulldown: 'sh_pull_over:1',
  db_pullover: 'sh_pull_over:2 sh_endrange:2',
  machine_pullover: 'sh_pull_over:1 sh_endrange:1',
  inverted_row_table: 'sh_endrange:1',
  seated_cable_row: 'el_flex:1',
  barbell_row: 'lb_hinge:3',
  db_bent_over_row: 'lb_hinge:2',
  t_bar_row: 'lb_hinge:3',
  one_arm_db_row: 'lb_hinge:1',
  machine_row: 'lb_hinge:0 el_flex:1',
  smith_row: 'lb_hinge:2 el_flex:1',
  machine_high_row: 'sh_endrange:1 el_flex:1',
  iso_lateral_row: 'el_flex:1',
  // legs and hips
  squat: 'lb_axial:2 kn_deep:2 hp_endrange:2',
  smith_squat: 'lb_axial:2 kn_deep:2 hp_endrange:2',
  front_squat: 'lb_axial:2',
  goblet_squat: 'lb_axial:1',
  leg_press: 'kn_deep:1 hp_endrange:1',
  hack_squat: 'kn_deep:2 hp_endrange:2',
  belt_squat: 'kn_deep:1 hp_endrange:1',
  one_leg_press: 'kn_deep:2 hp_endrange:2',
  leg_extension: 'kn_shear:3',
  seated_leg_curl: 'kn_deep:1',
  lying_leg_curl: 'kn_deep:1',
  glute_ham_raise: 'kn_deep:2 lb_hinge:2',
  romanian_deadlift: 'lb_hinge:3',
  db_rdl: 'lb_hinge:2',
  single_leg_rdl: 'lb_hinge:2',
  trap_bar_deadlift: 'lb_hinge:3',
  hip_thrust: 'lb_axial:1',
  machine_hip_thrust: 'lb_axial:0 hp_endrange:0',
  single_leg_glute_bridge: 'lb_axial:0',
  glute_kickback_machine: 'lb_hinge:0 hp_abd_load:1',
  hip_abduction_machine: 'hp_abd_load:1',
  hip_adduction_machine: 'hp_abd_load:1',
  cable_kickback: 'hp_abd_load:1',
  cable_pull_through: 'lb_hinge:2 hp_endrange:1',
  reverse_hyper: 'lb_hinge:2 hp_endrange:1',
  back_extension: 'lb_hinge:2',
  kettlebell_swing: 'lb_hinge:3',
};
export const STRESS = Object.fromEntries(Object.entries(RAW).map(([id, s]) => [id, T(s)]));

// Movement patterns for the press / row / squat / hinge audit (not every exercise has one).
const P = (pattern, ids) => ids.split(' ').map(id => [id, pattern]);
export const PATTERN = Object.fromEntries([
  ...P('hpush', 'bench_press incline_db_press chest_press_machine push_up db_floor_press decline_push_up machine_incline_press smith_bench_press incline_barbell_press close_grip_bench_press'),
  ...P('vpush', 'overhead_press db_shoulder_press machine_shoulder_press smith_shoulder_press pike_push_up landmine_press'),
  ...P('hpull', 'barbell_row seated_cable_row chest_supported_row one_arm_db_row db_bent_over_row t_bar_row machine_row iso_lateral_row smith_row machine_high_row inverted_row_table'),
  ...P('vpull', 'lat_pulldown pull_up chin_up close_grip_pulldown single_arm_pulldown assisted_pull_up'),
  ...P('squat', 'squat goblet_squat leg_press bodyweight_squat hack_squat smith_squat belt_squat front_squat one_leg_press lunges_db bulgarian_split_squat reverse_lunge db_step_up'),
  ...P('hinge', 'romanian_deadlift db_rdl single_leg_rdl hip_thrust glute_bridge machine_hip_thrust trap_bar_deadlift single_leg_glute_bridge kettlebell_swing cable_pull_through'),
]);
export const patternOf = id => PATTERN[id] || null;
export const isPress = id => PATTERN[id] === 'hpush' || PATTERN[id] === 'vpush';

const tagsIn = (id, region) => Object.entries(STRESS[id] || {}).filter(([k]) => PREFIX[k.split('_')[0]] === region);

// Why an exercise is blocked for one flagged region: null = allowed.
function blockedFor(e, region) {
  const tags = tagsIn(e.id, region);
  if (!tags.length) return e.loads?.includes(region) ? 'unlisted' : null;
  const prov = PROVOKING[region] || [];
  for (const [k, lv] of tags) if (lv >= 3 || (lv >= 2 && prov.includes(k))) return k;
  return null;
}
// protect: Set of flagged regions. true when the exercise must stay out of the plan.
export const stressBlocked = (e, protect) => { for (const r of protect) if (blockedFor(e, r)) return true; return false; };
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
