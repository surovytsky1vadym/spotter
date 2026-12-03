// Exercise metadata (engine phase 1, engine-design.md 2.1 / 2.2 / 2.4). Static sidecar to data/exercises.js, keyed by exercise id.
// Row = [movement pattern, joint-stress tags, legacy `loads` regions].
//  - pattern: squat | hinge | lunge | hpush | vpush | hpull | vpull | iso_chest | iso_delt | iso_arm | iso_leg | calf | core | back_ext
//  - stress: space-separated `<region prefix>_<kind>:<level>`, level 0-3 (none, low, moderate, high). Tagged regions are judged by level;
//    a region in `loads` WITHOUT a tag is blocked as soon as that region is flagged (conservative default, see stress.js).
//  - regions: the legacy `loads` list; regionsOf() is the union with the tagged regions, so tagging can never make an exercise look safer.
// Chains (CHAINS) list one movement pattern from most capable to gentlest; a swap walks them and every walk ends (finite list, index grows).
const T = s => Object.fromEntries(s.trim().split(/\s+/).filter(Boolean).map(t => { const [k, v] = t.split(':'); return [k, +v]; }));
const L = s => s.trim().split(/\s+/).filter(Boolean);

const ROWS = {
  bench_press: ['hpush', 'sh_hpress:2 sh_endrange:2', 'shoulder elbow wrist'],
  incline_db_press: ['hpush', 'sh_hpress:2 sh_overhead:1 sh_endrange:1', 'shoulder elbow wrist'],
  chest_press_machine: ['hpush', 'sh_hpress:1 sh_endrange:1 el_ext:1', 'shoulder elbow'],
  cable_fly: ['iso_chest', 'sh_endrange:2', 'shoulder'],
  push_up: ['hpush', 'sh_hpress:1', 'shoulder elbow wrist'],
  db_floor_press: ['hpush', 'sh_hpress:1 sh_endrange:0', 'shoulder elbow wrist'],
  decline_push_up: ['hpush', 'sh_hpress:2', 'shoulder elbow wrist'],
  pec_deck: ['iso_chest', 'sh_endrange:2', 'shoulder'],
  barbell_row: ['hpull', 'lb_hinge:3', 'lower_back elbow'],
  seated_cable_row: ['hpull', 'el_flex:1', 'elbow'],
  chest_supported_row: ['hpull', '', 'elbow'],
  one_arm_db_row: ['hpull', 'lb_hinge:1', 'elbow'],
  db_bent_over_row: ['hpull', 'lb_hinge:2', 'lower_back elbow'],
  t_bar_row: ['hpull', 'lb_hinge:3', 'lower_back elbow'],
  inverted_row_table: ['hpull', 'sh_endrange:1', 'shoulder elbow'],
  superman: ['back_ext', '', 'lower_back'],
  lat_pulldown: ['vpull', 'sh_pull_over:2 el_flex:1', 'shoulder elbow'],
  pull_up: ['vpull', 'sh_pull_over:2', 'shoulder elbow'],
  straight_arm_pulldown: ['vpull', 'sh_pull_over:1', 'shoulder'],
  db_pullover: ['vpull', 'sh_pull_over:2 sh_endrange:2', 'shoulder elbow'],
  db_lat_row: ['vpull', '', 'elbow'],
  chin_up: ['vpull', 'sh_pull_over:2', 'shoulder elbow'],
  overhead_press: ['vpush', 'sh_overhead:3 lb_axial:2', 'shoulder elbow wrist lower_back'],
  machine_shoulder_press: ['vpush', 'sh_overhead:2 el_ext:1', 'shoulder elbow'],
  db_shoulder_press: ['vpush', 'sh_overhead:2 lb_axial:1', 'shoulder elbow'],
  pike_push_up: ['vpush', 'sh_overhead:2', 'shoulder elbow wrist'],
  smith_shoulder_press: ['vpush', 'sh_overhead:2 el_ext:1', 'shoulder elbow'],
  db_lateral_raise: ['iso_delt', 'sh_abduction:1', 'shoulder'],
  cable_lateral_raise: ['iso_delt', 'sh_abduction:1', 'shoulder'],
  machine_lateral_raise: ['iso_delt', 'sh_abduction:1', 'shoulder'],
  db_upright_row: ['iso_delt', 'sh_abduction:3', 'shoulder wrist'],
  cable_y_raise: ['iso_delt', 'sh_abduction:1 sh_overhead:1', 'shoulder'],
  face_pull: ['iso_delt', 'sh_endrange:1', 'shoulder'],
  reverse_pec_deck: ['iso_delt', 'sh_endrange:1', 'shoulder'],
  db_rear_delt_fly: ['iso_delt', 'sh_endrange:1 lb_hinge:2', 'shoulder lower_back'],
  db_rear_delt_row: ['iso_delt', 'sh_endrange:1 lb_hinge:2', 'shoulder elbow lower_back'],
  cable_rear_delt_fly: ['iso_delt', 'sh_endrange:1', 'shoulder'],
  barbell_curl: ['iso_arm', '', 'elbow wrist'],
  cable_curl: ['iso_arm', 'el_flex:1', 'elbow'],
  db_curl: ['iso_arm', '', 'elbow wrist'],
  hammer_curl: ['iso_arm', '', 'elbow'],
  preacher_curl: ['iso_arm', 'el_flex:2 el_endrange:2', 'elbow'],
  incline_db_curl: ['iso_arm', '', 'elbow shoulder'],
  towel_curl: ['iso_arm', '', 'elbow'],
  cable_pushdown: ['iso_arm', 'el_ext:1', 'elbow'],
  skull_crusher: ['iso_arm', '', 'elbow'],
  overhead_db_extension: ['iso_arm', 'sh_overhead:2 el_ext:2', 'elbow shoulder'],
  chair_dips: ['iso_arm', 'sh_endrange:3', 'shoulder elbow wrist'],
  cable_overhead_extension: ['iso_arm', 'sh_overhead:2 el_ext:2', 'elbow shoulder'],
  diamond_push_up: ['iso_arm', 'sh_hpress:2', 'elbow wrist shoulder'],
  squat: ['squat', 'lb_axial:2 kn_deep:2 hp_endrange:2', 'knee lower_back hip'],
  leg_press: ['squat', 'kn_deep:1 hp_endrange:1', 'knee hip'],
  leg_extension: ['iso_leg', 'kn_shear:3', 'knee'],
  goblet_squat: ['squat', 'lb_axial:1', 'knee hip'],
  lunges_db: ['lunge', '', 'knee hip'],
  bulgarian_split_squat: ['lunge', '', 'knee hip'],
  hack_squat: ['squat', 'kn_deep:2 hp_endrange:2', 'knee hip'],
  bodyweight_squat: ['squat', '', 'knee hip'],
  reverse_lunge: ['lunge', '', 'knee hip'],
  romanian_deadlift: ['hinge', 'lb_hinge:3', 'lower_back hip'],
  seated_leg_curl: ['iso_leg', 'kn_deep:1', 'knee'],
  db_rdl: ['hinge', 'lb_hinge:2', 'lower_back hip'],
  single_leg_rdl: ['hinge', 'lb_hinge:2', 'lower_back hip'],
  lying_leg_curl: ['iso_leg', 'kn_deep:1', 'knee'],
  sliding_leg_curl: ['iso_leg', '', 'knee hip'],
  hip_thrust: ['hinge', 'lb_axial:1', 'hip lower_back'],
  db_hip_thrust: ['hinge', 'lb_axial:1', 'hip lower_back'],
  cable_kickback: ['iso_leg', 'hp_abd_load:1', 'hip'],
  glute_bridge: ['hinge', '', 'hip'],
  single_leg_glute_bridge: ['hinge', 'lb_axial:0', 'hip lower_back'],
  hip_abduction_machine: ['iso_leg', 'hp_abd_load:1', 'hip'],
  standing_calf_raise: ['calf', 'lb_axial:1', 'lower_back'],
  seated_calf_raise: ['calf', '', ''],
  db_calf_raise: ['calf', '', ''],
  leg_press_calf_raise: ['calf', '', ''],
  plank: ['core', 'sh_support:1', 'shoulder lower_back'],
  dead_bug: ['core', '', ''],
  hanging_leg_raise: ['core', 'sh_hang:1', 'shoulder lower_back hip'],
  cable_crunch: ['core', 'lb_flexion:1', 'lower_back'],
  side_plank: ['core', 'sh_support:1', 'shoulder'],
  hanging_knee_raise: ['core', 'sh_hang:1', 'shoulder hip'],
  machine_incline_press: ['hpush', 'sh_hpress:2 sh_overhead:1 sh_endrange:1 el_ext:1', 'shoulder elbow'],
  low_to_high_cable_fly: ['iso_chest', 'sh_endrange:2 sh_overhead:1', 'shoulder'],
  smith_bench_press: ['hpush', 'sh_hpress:2 sh_endrange:2 el_ext:1 wr_ext:1', 'shoulder elbow wrist'],
  parallel_bar_dip: ['iso_chest', 'sh_endrange:3', 'shoulder elbow wrist'],
  close_grip_pulldown: ['vpull', 'sh_pull_over:1 el_flex:1', 'shoulder elbow'],
  single_arm_pulldown: ['vpull', 'sh_pull_over:1 el_flex:1', 'shoulder elbow'],
  machine_row: ['hpull', 'lb_hinge:0 el_flex:1', 'lower_back elbow'],
  machine_high_row: ['hpull', 'sh_endrange:1 el_flex:1', 'shoulder elbow'],
  iso_lateral_row: ['hpull', 'el_flex:1', 'elbow'],
  smith_row: ['hpull', 'lb_hinge:2 el_flex:1', 'lower_back elbow'],
  assisted_pull_up: ['vpull', 'sh_pull_over:1 el_flex:1', 'shoulder elbow'],
  machine_pullover: ['vpull', 'sh_pull_over:1 sh_endrange:1', 'shoulder'],
  back_extension: ['back_ext', 'lb_hinge:2', 'lower_back'],
  smith_squat: ['squat', 'lb_axial:2 kn_deep:2 hp_endrange:2', 'knee lower_back hip'],
  belt_squat: ['squat', 'kn_deep:1 hp_endrange:1', 'knee hip'],
  one_leg_press: ['squat', 'kn_deep:2 hp_endrange:2', 'knee hip'],
  hip_adduction_machine: ['iso_leg', 'hp_abd_load:1', 'hip'],
  glute_kickback_machine: ['iso_leg', 'lb_hinge:0 hp_abd_load:1', 'hip lower_back'],
  machine_hip_thrust: ['hinge', 'lb_axial:0 hp_endrange:0', 'lower_back hip'],
  reverse_hyper: ['iso_leg', 'lb_hinge:2 hp_endrange:1', 'lower_back hip'],
  glute_ham_raise: ['iso_leg', 'kn_deep:2 lb_hinge:2', 'knee lower_back'],
  smith_calf_raise: ['calf', '', ''],
  machine_biceps_curl: ['iso_arm', 'el_flex:1', 'elbow'],
  rope_hammer_curl: ['iso_arm', 'el_flex:1 wr_ext:0', 'elbow wrist'],
  machine_triceps_extension: ['iso_arm', 'el_ext:2', 'elbow'],
  seated_dip_machine: ['iso_arm', 'sh_endrange:2 el_ext:2', 'shoulder elbow'],
  machine_crunch: ['core', 'lb_flexion:1', 'lower_back'],
  rotary_torso: ['core', 'lb_flexion:1', 'lower_back'],
  captains_chair_leg_raise: ['core', '', 'shoulder hip'],
  decline_sit_up: ['core', '', 'lower_back neck'],
  cable_woodchop: ['core', 'lb_flexion:1', 'lower_back'],
  front_squat: ['squat', 'lb_axial:2', 'knee lower_back wrist'],
  close_grip_bench_press: ['hpush', 'sh_hpress:2 sh_endrange:1', 'shoulder elbow wrist'],
  incline_barbell_press: ['hpush', 'sh_hpress:2 sh_overhead:1 sh_endrange:2', 'shoulder elbow wrist'],
  db_step_up: ['lunge', '', 'knee hip'],
  landmine_press: ['vpush', 'sh_overhead:1 sh_hpress:1', 'shoulder elbow'],
  ez_bar_curl: ['iso_arm', '', 'elbow wrist'],
  trap_bar_deadlift: ['hinge', 'lb_hinge:3', 'lower_back knee hip'],
  deadlift: ['hinge', 'lb_hinge:3 lb_axial:2', 'lower_back knee hip'],
  kettlebell_swing: ['hinge', 'lb_hinge:3', 'lower_back hip'],
  cable_pull_through: ['hinge', 'lb_hinge:2 hp_endrange:1', 'lower_back hip'],
  cable_upright_row: ['iso_delt', 'sh_abduction:3 wr_ext:1', 'shoulder wrist'],
  // New in phase 1: gentler presses for a flagged shoulder, elbow or wrist.
  neutral_grip_db_press: ['hpush', 'sh_hpress:1 sh_endrange:1 el_ext:1 wr_ext:0', 'shoulder elbow wrist'],
  cable_chest_press: ['hpush', 'sh_hpress:1 el_ext:1 wr_ext:0', 'shoulder elbow wrist'],
  incline_push_up: ['hpush', 'sh_hpress:1 el_ext:1 wr_ext:1', 'shoulder elbow wrist'],
};

export const EXMETA = Object.fromEntries(Object.entries(ROWS).map(([id, [pattern, stress, regions]]) =>
  [id, Object.freeze({ pattern, stress: Object.freeze(T(stress)), regions: Object.freeze(L(regions)) })]));

// Fallback chains per pattern, most capable first. Ids that are not in the user's gym or are stress-blocked are skipped, never errors.
const W = s => s.trim().split(/\s+/);
export const CHAINS = {
  hpush: W('bench_press smith_bench_press incline_barbell_press close_grip_bench_press incline_db_press machine_incline_press chest_press_machine neutral_grip_db_press cable_chest_press db_floor_press decline_push_up push_up incline_push_up'),
  vpush: W('overhead_press db_shoulder_press machine_shoulder_press smith_shoulder_press landmine_press pike_push_up'),
  hpull: W('barbell_row t_bar_row smith_row machine_row iso_lateral_row machine_high_row seated_cable_row db_bent_over_row chest_supported_row one_arm_db_row inverted_row_table'),
  vpull: W('pull_up chin_up lat_pulldown close_grip_pulldown single_arm_pulldown assisted_pull_up straight_arm_pulldown machine_pullover db_pullover db_lat_row'),
  squat: W('squat front_squat smith_squat hack_squat leg_press one_leg_press belt_squat goblet_squat bodyweight_squat'),
  lunge: W('bulgarian_split_squat db_step_up lunges_db reverse_lunge'),
  hinge: W('deadlift romanian_deadlift trap_bar_deadlift hip_thrust db_hip_thrust machine_hip_thrust cable_pull_through kettlebell_swing db_rdl single_leg_rdl glute_bridge single_leg_glute_bridge'),
};
const CHAIN_OF = {};
for (const [name, ids] of Object.entries(CHAINS)) ids.forEach(id => { CHAIN_OF[id] = name; });

// Legacy region of a stress tag prefix.
export const TAG_REGION = { sh: 'shoulder', lb: 'lower_back', kn: 'knee', el: 'elbow', wr: 'wrist', hp: 'hip', nk: 'neck' };
export const tagRegion = tag => TAG_REGION[tag.split('_')[0]] || null;

// meta(id): never undefined; `chain` names the fallback chain the exercise belongs to. An id missing from the table gets defaults from the legacy `exercise` record (pass it as the 2nd argument).
export function meta(id, legacy = null) {
  const m = EXMETA[id];
  if (m) return { ...m, chain: CHAIN_OF[id] || null };
  return { pattern: null, stress: {}, regions: legacy?.loads || [], chain: null };
}
export const patternOfId = id => EXMETA[id]?.pattern || null;
// Regions an exercise touches: tagged regions plus the legacy `loads`.
export const regionsOf = id => { const m = EXMETA[id]; return m ? [...new Set([...m.regions, ...Object.keys(m.stress).map(tagRegion).filter(Boolean)])] : []; };
export const chainOf = id => (CHAIN_OF[id] ? CHAINS[CHAIN_OF[id]] : null);
