// Load reference per exercise (engine phase 2, engine-design.md 6.1). Row = [lift, rel].
//  - lift: the reference lift whose bodyweight ratio the cold-start prior uses: squat | hinge | bench | row | ohp | pulldown,
//    or `iso` / `isoL` (upper / lower isolation: rel is then the e1RM as a share of body weight itself).
//  - rel: this exercise's e1RM as a share of the reference lift (a dumbbell is per hand; a machine is the stack reading).
// Everything is a heuristic [H]; the first set + «Легко / Якраз / Важко» corrects it within a minute.
// Exercises that are bodyweight, timed or assisted are absent: they get no suggested load.
const R = {
  // chest
  bench_press: 'bench 1', smith_bench_press: 'bench .9', incline_barbell_press: 'bench .8', close_grip_bench_press: 'bench .85',
  incline_db_press: 'bench .32', db_floor_press: 'bench .36', neutral_grip_db_press: 'bench .36',
  chest_press_machine: 'bench .8', machine_incline_press: 'bench .7', cable_chest_press: 'bench .5',
  cable_fly: 'bench .2', low_to_high_cable_fly: 'bench .15', pec_deck: 'bench .5',
  // back
  barbell_row: 'row 1', t_bar_row: 'row .8', smith_row: 'row .8', machine_row: 'row .9', iso_lateral_row: 'row .8', machine_high_row: 'row .8',
  seated_cable_row: 'row .9', chest_supported_row: 'row .5', one_arm_db_row: 'row .6', db_bent_over_row: 'row .45', db_lat_row: 'row .5',
  lat_pulldown: 'pulldown 1', close_grip_pulldown: 'pulldown .95', single_arm_pulldown: 'pulldown .5', straight_arm_pulldown: 'pulldown .5',
  machine_pullover: 'pulldown .7', db_pullover: 'pulldown .4',
  // shoulders
  overhead_press: 'ohp 1', db_shoulder_press: 'ohp .4', machine_shoulder_press: 'ohp 1.1', smith_shoulder_press: 'ohp 1', landmine_press: 'ohp .8',
  db_lateral_raise: 'iso .13', cable_lateral_raise: 'iso .1', machine_lateral_raise: 'iso .2', db_upright_row: 'iso .12', cable_upright_row: 'iso .22',
  cable_y_raise: 'iso .06', face_pull: 'iso .2', reverse_pec_deck: 'iso .22', db_rear_delt_fly: 'iso .07', db_rear_delt_row: 'iso .12', cable_rear_delt_fly: 'iso .12',
  // arms
  barbell_curl: 'iso .3', ez_bar_curl: 'iso .3', cable_curl: 'iso .3', db_curl: 'iso .14', hammer_curl: 'iso .16', preacher_curl: 'iso .25',
  incline_db_curl: 'iso .11', machine_biceps_curl: 'iso .3', rope_hammer_curl: 'iso .3',
  cable_pushdown: 'iso .4', skull_crusher: 'iso .22', overhead_db_extension: 'iso .2', cable_overhead_extension: 'iso .3',
  machine_triceps_extension: 'iso .45', seated_dip_machine: 'iso .5',
  // legs
  squat: 'squat 1', front_squat: 'squat .8', smith_squat: 'squat .9', hack_squat: 'squat 1.1', leg_press: 'squat 1.25', one_leg_press: 'squat .7', belt_squat: 'squat .9',
  goblet_squat: 'squat .47', lunges_db: 'squat .25', bulgarian_split_squat: 'squat .22', db_step_up: 'squat .22',
  deadlift: 'hinge 1.1', romanian_deadlift: 'hinge .8', trap_bar_deadlift: 'hinge 1', hip_thrust: 'hinge 1', db_hip_thrust: 'hinge .35', machine_hip_thrust: 'hinge 1', cable_pull_through: 'hinge .35',
  kettlebell_swing: 'hinge .3', db_rdl: 'hinge .35', single_leg_rdl: 'hinge .2',
  leg_extension: 'isoL .5', seated_leg_curl: 'isoL .4', lying_leg_curl: 'isoL .35', hip_abduction_machine: 'isoL .5', hip_adduction_machine: 'isoL .5',
  cable_kickback: 'isoL .15', glute_kickback_machine: 'isoL .25', glute_ham_raise: 'isoL .2', reverse_hyper: 'isoL .3',
  standing_calf_raise: 'isoL .8', seated_calf_raise: 'isoL .5', db_calf_raise: 'isoL .2', leg_press_calf_raise: 'isoL .9', smith_calf_raise: 'isoL .8',
  // core (loaded)
  cable_crunch: 'iso .35', machine_crunch: 'iso .4', rotary_torso: 'iso .3', cable_woodchop: 'iso .2',
};

export const LOAD_REF = Object.freeze(Object.fromEntries(Object.entries(R).map(([id, s]) => { const [lift, rel] = s.split(' '); return [id, Object.freeze({ lift, rel: +rel })]; })));

// Implement per exercise (what plates / pins / dumbbells the load is made of). Default by `equip`; these ids differ from it.
export const IMPL_OVERRIDE = {
  ez_bar_curl: 'ez', skull_crusher: 'ez', trap_bar_deadlift: 'trap', landmine_press: 'landmine', t_bar_row: 'landmine', kettlebell_swing: 'kb',
  smith_bench_press: 'smith', smith_row: 'smith', smith_squat: 'smith', smith_calf_raise: 'smith', smith_shoulder_press: 'smith',
  assisted_pull_up: null,   // the number is help, not load
};
