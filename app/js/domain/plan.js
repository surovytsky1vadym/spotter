// Plan engine (A4 S1–S6). Pure functions over the exercise library.
import { DAY_TYPES, dayDefFor } from '../data/splits.js';

import { EXERCISES } from '../data/exercises.js';
import { stressBlocked, stressRisk, blockedFor, riskOn, provokedZone, REGIONS, NEIGHBOURS } from './stress.js';
import { EXMETA, chainOf, regionsOf } from '../data/exmeta.js';
import { AREAS, MUSCLE_ACC } from '../data/labels.js';
import { roleOf, prescribe, fitToBudget, dayMinutes, restFor, painDoseRx, withSets, tagSupersets, SHORT_MIN } from './prescribe.js';
import { weekFreq, growDay, capSession, pickShort } from './volume.js';
export { EXERCISES };

export const BASE_SETS = 4;
export const REDUCED_SETS = 3;
// A check-in cut (low energy or sleep): 4 sets become 3, shorter exercises lose one set but keep at least 2.
export const reducedSets = n => (n >= 4 ? REDUCED_SETS : Math.max(2, n - 1));
const LEVEL_MAX = { beginner: 2, returning: 2, intermediate: 3, advanced: 3 };
// Canonical first pick per muscle, so classic lifts lead when allowed.
// The vertical pull of a gym is the lat pulldown (a first-year lifter does not do five strict pull-ups); a pull-up comes only from a preference.
const PRIORITY = { chest: ['bench_press'], quads: ['squat'], lats: ['lat_pulldown'] };
// «Сила»: the lifts that lead each muscle. The deadlift leads only on a day that opens with the hinge (ctx.hingeFirst).
const prio = (e, ctx) => {
  if (ctx.goal !== 'strength') return PRIORITY[e.muscle];
  if (e.muscle === 'hamstrings') return ctx.hingeFirst ? ['deadlift'] : undefined;
  return { chest: ['bench_press'], quads: ['squat'], shoulders: ['overhead_press'], back: ['barbell_row'], lats: ['lat_pulldown'] }[e.muscle];
};
// Fallbacks stay in the same body region, so an upper-body slot never gets a leg exercise.
const REGION = {
  upper: ['chest', 'back', 'lats', 'shoulders', 'side_delts', 'rear_delts', 'biceps', 'triceps'],
  lower: ['quads', 'hamstrings', 'glutes', 'calves'],
  core: ['core'],
};
const regionOf = m => Object.keys(REGION).find(r => REGION[r].includes(m));
// Elbow or wrist flagged: these stay out even though a machine or bodyweight version looks gentle.
// Preacher curls fix the elbow at end range, skull crushers and dips load it under body weight or a bar over the face.
const HARD_ELBOW_WRIST = /^(preacher_curl|skull_crusher)$|(^|_)dips?($|_)/;
export const blockedByInjury = (e, protect) => (protect.has('elbow') || protect.has('wrist')) && HARD_ELBOW_WRIST.test(e.id);
// Beginners open the day with a guided lift in slot 1 (where equipment allows), not a barbell.
const BEGINNER_OPENER = { quads: ['leg_press', 'goblet_squat'], chest: ['chest_press_machine'] };
const GYM_BODYWEIGHT_OK = /^(pull_up|chin_up|dips|back_extension|hanging_.*)$/;
const BEGINNER_LATE = new Set(['pike_push_up', 'decline_push_up', 'single_leg_rdl']);
const EASE = { machine: 0, cable: 1, dumbbell: 2, bodyweight: 2, barbell: 3 };
// Timed holds: reps mean seconds.
const TIMED_V1 = { plank: 30 };
export const timedSec = e => (e ? (typeof e.timed === 'number' ? e.timed : e.timed === true ? 30 : TIMED_V1[e.id] || null) : null);
export const TIMED = new Proxy({}, { get: (_, id) => timedSec(exById(id)) ?? undefined });

const BY_ID = new Map(EXERCISES.map(e => [e.id, e]));
export const exById = id => BY_ID.get(id) || null;
export const exName = e => (typeof e === 'string' ? exById(e) : e)?.name || '';

// Equipment an exercise needs. Library `needs` wins; otherwise derived from v1 `equip`.
const DERIVED = { barbell: ['barbell'], dumbbell: ['dumbbells'], machine: ['machines'], cable: ['cables'], bodyweight: [] };
const PULLUP = /pull_?up|chin_?up/;
export function needsOf(e) {
  if (Array.isArray(e.needs)) return e.needs;
  if (e.equip === 'bodyweight' && PULLUP.test(e.id)) return ['pullup_bar'];
  return DERIVED[e.equip] || [];
}
// A gym always has a pull-up bar (pull-ups, hanging raises), whatever the user ticked.
// gym (state.gym): null = every machine is there; an array = only those machine ids.
// Catalogue-only exercises (`catalog: true`) never appear for gym === null, so existing plans stay as they were.
// «Every machine ticked» (Обрати все) is the same as null: both mean «no restriction», so they give identical plans.
export const hasMachine = (e, gym = null) => (Array.isArray(gym) ? !e.machine || gym.includes(e.machine) : !e.catalog);
export const hasEquipment = (e, equipment, location, gym = null) => {
  if (!hasMachine(e, gym)) return false;
  if (!equipment) return true;
  const have = new Set(equipment);
  if (location === 'gym') have.add('pullup_bar');
  return needsOf(e).every(n => have.has(n));
};

// Canonical lifts lead; preferred exercise for the muscle leads above all;
// for beginners and returners, simpler guided options come next.
const rank = (e, simple, prefs, ctx = {}) => {
  if (prefs && prefs[e.muscle] === e.id) return -1;
  const p = prio(e, ctx);
  const i = p ? p.indexOf(e.id) : -1;
  if (i !== -1) return i;
  // The glute slot leads with a hinge or a split squat, not a hip-abduction machine or a kickback.
  // Beginners meet the harder bodyweight variants last (pike / decline push-up, single-leg RDL), and a back extension never stands in for a row.
  const late = (ctx.level === 'beginner' && BEGINNER_LATE.has(e.id) ? 1e7 : 0) + (EXMETA[e.id]?.pattern === 'back_ext' ? 1e7 : 0);
  const isoGlute = e.muscle === 'glutes' && (EXMETA[e.id]?.pattern || '').startsWith('iso') ? 1e6 : 0;
  // Engine phase 4a (coach F4): a gym has machines and weights, so an exercise with no load (bridge, chair dips, push-up) comes last there; pull-ups, dips, core and calves are fine.
  const bwGym = ctx.location === 'gym' && e.equip === 'bodyweight' && !GYM_BODYWEIGHT_OK.test(e.id) && e.muscle !== 'core' && e.muscle !== 'calves' && !e.timed ? 2e6 : 0;
  return 100 + isoGlute + late + bwGym + (simple ? (e.level * 10 + (EASE[e.equip] ?? 2)) * 100 : 0) + EXERCISES.indexOf(e);
};

// Pain-friendly variants (`gentle`) are offered only while a region they would protect is flagged: plans without pain stay as they were.
const gentleOk = (e, protect) => !e.gentle || regionsOf(e.id).some(r => protect.has(r));
// Position in the exercise's fallback chain (capable first); exercises without a chain sort after the chained ones.
const chainPos = e => { const c = chainOf(e.id); return c ? c.indexOf(e.id) : Infinity; };
const cmpChain = (a, b) => { const x = chainPos(a), y = chainPos(b); return x === y ? 0 : x - y; };

// ctx: { location: 'gym'|'home', level, injuries: [area], zones?: {area: 'caution'|'amber'|'red'}, allow?: Set<id> (taken back after pain),
//        exclude: Set<id>, equipment?: string[]|Set, gym?: string[]|null, prefs?: {muscle: id} }
export function candidates(muscle, ctx) {
  const max = LEVEL_MAX[ctx.level] || 3;
  const protect = new Set(ctx.injuries || []);
  const simple = ctx.level === 'beginner';   // a returning lifter is ranked like an experienced one (Batch A): barbell lifts first, the guided opener only on B/C days
  // An exercise the user took back after a pain-free spell sorts like any other exercise again.
  // A mild shoulder flag (caution zone) only removes what the gate blocks. The gentlest-first order stays for presses (they are what provokes the joint);
  // pulls, curls and core keep their normal order, so a pulldown or a plank is not swapped out by a mild shoulder flag. Amber and red sort the gentlest first everywhere.
  const mild = [...protect].every(r => r === 'shoulder' && (!ctx.zones || !ctx.zones[r] || ctx.zones[r] === 'caution' || ctx.zones[r] === 'none'));
  const risk = e => {
    if (!protect.size || (ctx.allow && ctx.allow.has(e.id))) return 0;
    const r = stressRisk(e, protect);
    return mild && !PRESS.has(EXMETA[e.id]?.pattern) && r < 3 ? 0 : r;
  };
  return EXERCISES
    .filter(e => e.muscle === muscle)
    .filter(e => ctx.location !== 'home' || e.home)
    .filter(e => ctx.location !== 'gym' || !e.homeOnly)
    .filter(e => gentleOk(e, protect))
    .filter(e => !e.swapOnly || ctx.reason === 'busy' || ctx.reason === 'no_equipment')
    .filter(e => hasEquipment(e, ctx.equipment, ctx.location, ctx.gym))
    .filter(e => e.level <= max)
    // Injured areas: the joint-stress gate (domain/stress.js). Machines and cables are gated like everything else.
    .filter(e => !stressBlocked(e, protect, ctx.zones, ctx.allow))
    .filter(e => !blockedByInjury(e, protect))
    .filter(e => !(ctx.exclude && ctx.exclude.has(e.id)))
    .sort((a, b) => {
      const pa = risk(a), pb = risk(b);
      // With a flagged region: gentler first, then (among exercises that touch it) the chain order, capable first (engine-design 5.3), for experienced lifters.
      return pa - pb || (pa > 0 && !simple ? cmpChain(a, b) : 0) || rank(a, simple, ctx.prefs, ctx) - rank(b, simple, ctx.prefs, ctx);
    });
}

const PRESS = new Set(['hpush', 'vpush', 'iso_delt', 'iso_chest', 'iso_arm']);
const family = p => (p === 'lunge' ? 'squat' : p);
const PUSH = new Set(['hpush', 'vpush']);
// Fallbacks never cross the push / pull / legs line (a chest fly on a pull day, a row for a press).
const FAMILY_OF = { chest: 'push', shoulders: 'push', side_delts: 'push', triceps: 'push', back: 'pull', lats: 'pull', rear_delts: 'pull', biceps: 'pull', quads: 'legs', hamstrings: 'legs', glutes: 'legs', calves: 'legs', core: 'core' };
const COMPOUND = new Set(['hpush', 'vpush', 'hpull', 'vpull', 'squat', 'hinge']);

// A «hinge» for the one-per-day rule: the loaded hip-hinge lifts (deadlift, Romanian deadlift and its dumbbell / single-leg forms). Hip thrusts and bridges
// load the glutes, not the lower back, so they stay available next to a hinge.
const isHipHinge = id => movementOf(id) === 'hinge' && !/hip_thrust|glute_bridge/.test(id);
function pick(muscle, ctx, used, dayMuscles, avoid, first = false, noBarbell = false, prefer = null, noHinge = false, ref = null) {
  // Engine phase 4a (coach F5): with a flagged region the slot keeps the movement family of the pain-free pick (a squat slot stays a squat, a press a press),
  // and a shoulder flag never turns a slot the pain-free day filled with an isolation lift (a fly) into one more press.
  let famLock = null, noPress = false;
  if ((ctx.injuries || []).length) {
    const top = ref;   // the pick of the same slot in the pain-free day
    const fp = top && family(movementOf(top.id));
    if (fp && COMPOUND.has(fp) && !candidates(muscle, ctx).some(e => e.id === top.id)) famLock = fp;   // only when the pain-free lift itself is gone
    if (top && (ctx.injuries || []).includes('shoulder') && !PUSH.has(fp) && [...used].some(id => PUSH.has(family(movementOf(id))))) noPress = true;   // the day keeps its first press
  }
  const free = m => candidates(m, ctx).filter(e => !used.has(e.id) && !(noPress && PUSH.has(family(movementOf(e.id)))));
  let list = free(muscle);
  if (famLock) { const same = list.filter(e => family(movementOf(e.id)) === famLock); if (same.length) list = same; }
  // Batch 19: a day holds one hinge (deadlift, Romanian deadlift, hip thrust, bridge): the second hinge slot becomes another lift when one exists.
  if (noHinge) { const other = list.filter(e => !isHipHinge(e.id)); if (other.length) list = other; }
  // A third loaded barbell lower-body lift in a row is a fatigue choice, not a programme: the third one becomes a machine or dumbbell lift when one exists.
  if (noBarbell) { const lighter = list.filter(e => e.equip !== 'barbell' && !e.bw); const any = lighter.length ? lighter : list.filter(e => e.equip !== 'barbell'); if (any.length) list = any; }
  // B20: slot 1 for returners always; for beginners only on B/C days (variant >= 1, avoid is non-empty),
  // because the A day must stay the A4 plan (S4 starts on Squat for a Gain + Beginner + Gym user).
  const opener = (ctx.level === 'returning' || ctx.level === 'beginner') && avoid && avoid.size > 0;   // coach audit C.4 #9: a returning lifter gets the barbell on the A day too
  if (first && opener && BEGINNER_OPENER[muscle] && !(ctx.prefs && ctx.prefs[muscle])) {
    const open = BEGINNER_OPENER[muscle].map(id => list.find(e => e.id === id)).filter(Boolean);
    const lead = open.find(e => !(avoid && avoid.has(e.id))) || open[0];
    if (lead && !(ctx.subs && ctx.subs[lead.id])) return lead;
  }
  // Substitution memory: «Завжди Y замість X» puts Y in X's slot when Y is allowed today.
  const subs = ctx.subs || {};
  const lead = list[0] && subs[list[0].id] && list.find(e => e.id === subs[list[0].id]);
  if (lead) return lead;
  // A day type that must differ from an overlapping one (DISTINCT): its own leaning for this slot, unless an earlier variant already used it.
  if (prefer && !(ctx.prefs && ctx.prefs[muscle])) {
    const fresh = prefer.map(id => list.find(e => e.id === id)).filter(Boolean);
    const want = fresh.find(e => !(avoid && avoid.has(e.id))) || (avoid && avoid.size ? null : fresh[0]);
    if (want) return want;
  }
  // A/B variants: prefer an exercise not used by earlier variants of this day; fall back to the base pick.
  // Anchor lifts (bench press, squat) stay in every variant, so their memory and progression carry across A/B.
  if (avoid && avoid.size && list[0] && (prio(list[0], ctx) || []).includes(list[0].id)) return list[0];
  if (avoid && avoid.size) {
    // A beginner is not sent to a harder bodyweight variant just to avoid a repeat.
    const alt = list.filter(e => !avoid.has(e.id) && !(ctx.level === 'beginner' && BEGINNER_LATE.has(e.id)));
    if (alt.length) return alt[0];
  }
  // Tier T1: a neighbouring muscle of the same movement family (shoulders with no allowed press → lateral raise).
  if (!list.length) for (const m of NEIGHBOURS[muscle] || []) { list = free(m); if (list.length) break; }
  if (!list.length) {
    const region = REGION[regionOf(muscle)] || [];
    // Only muscles the day doesn't already train; otherwise the slot is dropped.
    const order = region.filter(m => !dayMuscles.includes(m) && FAMILY_OF[m] === FAMILY_OF[muscle]);
    for (const m of order) { list = free(m); if (list.length) break; }
  }
  return list[0] || null;
}

// The A4 contract plan: gain + beginner + gym + full-body day. It keeps its golden 4 × 10 (and its slots) exactly; every other profile gets the class-based prescription.
export const isLegacyPlan = (dayType, ctx, goal) => dayType === 'full' && goal === 'gain' && ctx.level === 'beginner' && ctx.location === 'gym';
// Reps a (swapped-in or added) exercise starts with.
export const repsFor = (e, goal, level = 'beginner', legacy = false) => (legacy ? timedSec(e) || 10 : prescribe(e, { goal, level }).reps);   // a hold's start scales with the level too (Batch 19)
const LEGACY_SLACK_MIN = 2.5;                         // the A4 day is shown as «60 хв» at 60.3 raw minutes
const LEGACY_N = 5;                                   // exercises per day when no time budget is set
const MAX_N = { beginner: 5, returning: 7, intermediate: 7, advanced: 7 };   // batch 13: the minutes budget decides (a 75-minute day fills with accessories)
const maxN = ctx => (ctx.level === 'beginner' ? (ctx.minutes > 75 ? 7 : ctx.minutes > 60 ? 6 : 5) : MAX_N[ctx.level] || 7);   // a novice keeps the A4 five up to 60 minutes, six beyond, seven beyond 75

// Slots of a day for a variant. «Сила»: every second variant opens with the other main lift (shoulders / hinge first), so each lift is anchor once a week.
// Batch 19: a repeated whole-body day of an experienced lifter rotates its slots so a week of 3 holds a hinge and a vertical pull (day.varSlots[variant]).
// Batch 19 plan rules apply to intermediate and advanced lifters only: the beginner plans (the A4 contract) and returning lifters keep their shape.
const isTrained = level => level === 'intermediate' || level === 'advanced';
const slotsFor = (day, variant, goal, level) => (goal === 'strength' && variant % 2 === 1 && day.altFirst ? day.altFirst : isTrained(level) && day.varSlots?.[variant] || day.slots);
// Loaded barbell lower-body main lifts (squat, deadlift, hip thrust, front squat): a day holds at most 2; the Romanian deadlift is an accessory and does not count.
export const isHeavyLower = e => e.equip === 'barbell' && regionOf(e.muscle) === 'lower' && roleOf(e) === 'main';

// The pain-free run of a day, kept per ctx object (buildDayReport, assemble and adaptationPairs ask for it repeatedly).
const PAIN_FREE = new WeakMap();
function painFreeDay(dayType, ctx0, goal, variant) {
  let m = PAIN_FREE.get(ctx0); if (!m) PAIN_FREE.set(ctx0, m = new Map());
  const k = `${dayType}|${goal}|${variant}`;
  if (!m.has(k)) m.set(k, runDay(dayType, { ...ctx0, injuries: [], zones: null, allow: null }, goal, variant));
  return m.get(k);
}

// Picks for a day type's slots (the slot list of the final variant; an unfilled slot is { e: null }).
function runDay(dayType, ctx0, goal, variant = 0) {
  let day = dayDefFor(dayType, ctx0.splitDays);
  if (!day) return [];
  let slots = slotsFor(day, variant, goal, ctx0.level);
  // Engine phase 4a (owner): the beginner whole-body day has a vertical pull. Slot 5 alternates shoulder press (A, C) and lat pulldown (B); at home a dumbbell row / pullover stands in.
  if (dayType === 'full' && ctx0.level === 'beginner' && variant % 2 === 1) {
    const i = slots.indexOf('shoulders'), j = slots.indexOf('lats');
    if (i >= 0 && j > i) { slots = [...slots]; slots[i] = 'lats'; slots[j] = 'shoulders'; }
  }
  // Batch 19: where Верх + Жими share a week, a trained lifter's Верх opens with the barbell bench (not the machine press the beginner prefers); its triceps lean overhead so the bench is the only shared lift.
  if (day.prefer && isTrained(ctx0.level) && dayType === 'upper') day = { ...day, prefer: { ...day.prefer, 0: ['bench_press'], 5: ['overhead_db_extension', 'cable_overhead_extension'] } };   // a copy: dayDefFor may return the shared DAY_TYPES entry; the triceps work differs from Жими's pushdown
  const ctx = { ...ctx0, goal, hingeFirst: slots[0] === 'hamstrings' };
  const avoid = new Set();
  let out = [];
  // The pain-free day of the same slots: what a flagged slot would hold without the flag (for the family rules in pick()).
  const painFree = (ctx0.injuries || []).length ? painFreeDay(dayType, ctx0, goal, variant) : null;
  for (let v = 0; v <= variant; v++) {
    const used = new Set();
    let heavyLower = 0, hinges = 0;
    out = [];
    // The third whole-body day of the week does not repeat the flat barbell bench (it was on all 3 days).
    const noBench = dayType === 'full' && v >= 2 && isTrained(ctx.level);
    const ctxNoBench = noBench ? { ...ctx, exclude: new Set([...(ctx.exclude || []), 'bench_press']) } : ctx;
    for (const [k, muscle] of slots.entries()) {
      const e = pick(muscle, muscle === 'chest' ? ctxNoBench : ctx, used, slots, avoid, k === 0, heavyLower >= 2 && regionOf(muscle) === 'lower', day.prefer?.[k] || null, hinges >= 1 && isTrained(ctx.level), painFree?.[k]?.e || null);
      if (e) { used.add(e.id); if (isHeavyLower(e)) heavyLower++; if (isHipHinge(e.id)) hinges++; }
      out.push({ muscle, e });
    }
    if (v < variant) out.forEach(x => x.e && avoid.add(x.e.id));
  }
  return out;
}

const roleOrder = { main: 0, compound: 1, bodyweight: 1, iso: 2, core: 3 };
const itemFor = (e, ctx, goal, anchor, legacy) => {
  const rx = prescribe(e, { goal: legacy ? 'gain' : goal, level: legacy ? 'beginner' : ctx.level, anchor, week: legacy ? null : ctx.week });
  if (legacy) return { id: e.id, muscle: e.muscle, sets: BASE_SETS, reps: timedSec(e) || 10, rx: { ...rx, sets: BASE_SETS, legacy: true } };
  return { id: e.id, muscle: e.muscle, sets: rx.sets, reps: rx.reps, rx };
};

// Pain dose (coach F6) and the pressing cap under a shoulder flag: per session at most 8 pressing sets in the caution zone, 4 in amber, 2 in red.
const PRESS_CAP = { caution: 8, amber: 4, red: 2 };
export function doseForPain(items, ctx) {
  const injuries = ctx.injuries || [];
  if (!injuries.length) return items;
  let out = items.map(x => {
    const e = exById(x.id);
    const zone = e ? provokedZone(e, ctx.zones) : 'none';
    const dose = zone === 'none' ? null : painDoseRx(x.rx, x.sets, zone);
    return dose ? { ...x, sets: dose.sets, reps: dose.reps, rx: dose.rx } : x;
  });
  if (injuries.includes('shoulder')) {
    const z = ctx.zones?.shoulder && ctx.zones.shoulder !== 'none' ? ctx.zones.shoulder : 'caution';
    const cap = PRESS_CAP[z] ?? 6;
    const press = out.map((x, i) => (PUSH.has(family(movementOf(x.id))) ? i : -1)).filter(i => i >= 0);
    const total = () => press.reduce((a, i) => a + out[i].sets, 0);
    for (const floor of [2, 1]) {
      for (let k = press.length - 1; k >= 0 && total() > cap; k--) {
        const i = press[k];
        while (out[i].sets > floor && total() > cap) out[i] = withSets(out[i], out[i].sets - 1);
      }
    }
  }
  return out;
}

// Turns slot picks into the day's exercises: prescription per class, the time budget (ctx.minutes), then the order (anchor, other main lifts and compounds, isolation, core).
// → { items, limit, keptKs } (the slots the day uses, for the gap report)
// The slot muscles of every day of the split week and the position of the requested day in it (for the weekly balance). A day type that repeats (Верх x2)
// takes the occurrence of its variant; the days before it are built from their slot lists only.
function weekOf(picks, dayType, ctx, goal, variant) {
  const days = Array.isArray(ctx.splitDays) && ctx.splitDays.includes(dayType) ? ctx.splitDays : [dayType];
  const occ = days.map((d, i) => (d === dayType ? i : -1)).filter(i => i >= 0);
  const pos = occ[variant % occ.length];
  const lists = days.map((dt, i) => {
    if (i === pos) return picks.map(p => p.muscle);
    const def = dayDefFor(dt, ctx.splitDays);
    return def ? slotsFor(def, days.slice(0, i).filter(d => d === dt).length, goal, ctx.level) : [];
  });
  return { lists, pos };
}
function assemble(picks, dayType, ctx, goal, variant = 0) {
  const legacy = isLegacyPlan(dayType, ctx, goal);
  const cand = []; picks.forEach((p, k) => { if (p.e) cand.push({ k, e: p.e }); });
  const n = legacy || !ctx.minutes ? LEGACY_N : maxN(ctx);
  const short = !!ctx.minutes && ctx.minutes <= SHORT_MIN;
  const week = ctx.minutes ? weekOf(picks, dayType, ctx, goal, variant) : null;
  // Engine phase 4b (F7, F8): a short day keeps the anchor and the two muscles the week has covered least, so 30 minutes still train every muscle in a week.
  const budget = legacy ? ctx.minutes + LEGACY_SLACK_MIN : ctx.minutes;
  let keepN = 3;
  if (short) {   // 3 lifts, a 4th or 5th when the budget holds them, but never more lifts than the 45-minute day of the same plan
    const normal = cand.slice(0, n).map(({ e }, i) => itemFor(e, ctx, goal, i === 0 && ['main', 'compound'].includes(roleOf(e)), legacy));
    keepN = Math.max(3, Math.min(5, fitToBudget(normal, (legacy ? LEGACY_SLACK_MIN : 0) + SHORT_MIN + 5, exById, ctx.rest || {}, { short: false }).length));
  }
  const kept = short ? pickShort(week.lists, week.pos, cand.map(c => c.k), keepN).map(k => cand.find(c => c.k === k)) : cand.slice(0, n);
  let items = kept.map(({ e }, i) => itemFor(e, ctx, goal, i === 0 && ['main', 'compound'].includes(roleOf(e)), legacy));
  // The frozen A4 day (about 60 min) is fitted too, so a short budget is never ignored; the slack keeps the A4 plan whole for the default 60 (its estimate rounds to 60).
  if (ctx.minutes) items = fitToBudget(items, budget, exById, ctx.rest || {}, { short });
  if (!legacy) {
    // anchor first; then by class; within the compounds a barbell lift goes before a machine or dumbbell one
    const key = x => (x.rx.anchor ? -1 : roleOrder[x.rx.role] ?? 1) * 10 - (x.rx.role === 'compound' && exById(x.id).equip === 'barbell' ? 1 : 0);
    items = items.map((x, i) => ({ x, i })).sort((a, b) => key(a.x) - key(b.x) || a.i - b.i).map(o => o.x);
    // the order decides which lift carries a family's warm-up, so the fit is checked once more in the final order
    if (ctx.minutes) items = fitToBudget(items, budget, exById, ctx.rest || {}, { short });
  }
  const ids = new Set(items.map(x => x.id));
  const keptKs = new Set(kept.filter(x => ids.has(x.e.id)).map(x => x.k));
  const last = kept.filter(x => ids.has(x.e.id)).map(x => x.k).pop();
  const limit = items.length ? last + 1 : picks.length;
  // Weekly volume (F8): no muscle over the session cap, every muscle at its share of the week, and the free minutes of a long day go to sets (up to the caps).
  if (!legacy && ctx.minutes) {   // a short day too: 3 x 3 is its floor, and a budget that holds more gets the sets
    const freq = weekFreq(week.lists.map(l => l.slice(0, n)));
    items = capSession(items, ctx, withSets);
    items = growDay(items, { level: ctx.level, goal, freq, budget: ctx.minutes, minutesOf: list => dayMinutes(list, exById, ctx.rest || {}) }, withSets);
  }
  items = doseForPain(items, ctx);
  if (short) items = tagSupersets(items, exById);
  return { items, limit, keptKs };
}

// Builds today's exercises for a day type (5 without a time budget, up to 7 with one).
// Returns [{ id, muscle, sets, reps, rx }]. rx = { role, row, anchor, range, rir, rest, scheme? }.
// variant 0 = A (base); 1 = B, 2 = C avoid the picks of the earlier variants (deterministic).
export function buildDay(dayType, ctx, goal, variant = 0) {
  return assemble(runDay(dayType, ctx, goal, variant), dayType, ctx, goal, variant).items;
}

// ---------- movement patterns and gaps (engine phase 1) ----------
export const movementOf = id => EXMETA[id]?.pattern || null;
export const PATTERN_NAME = { hpush: 'жим від грудей', vpush: 'жим над головою', hpull: 'горизонтальна тяга', vpull: 'вертикальна тяга', squat: 'присідання', hinge: 'тяга з нахилом (станова)' };
const up = t => t.charAt(0).toUpperCase() + t.slice(1);
const areaLabels = regions => regions.map(r => AREAS.find(a => a.id === r)?.label.toLowerCase()).filter(Boolean).join(', ');

// A day that came out with nothing at all (every slot's muscle is blocked, e.g. a legs day on a bodyweight home setup with a hip flag):
// the safest exercises of any muscle that pass every filter (stress gate with the zones, equipment, level, exclusions). Gentlest first, then bodyweight,
// one per muscle, at most FALLBACK_N. Empty only when nothing at all passes (e.g. the user removed every safe exercise).
const FALLBACK_N = 3;
function fallbackDay(dayType, ctx, goal) {
  if (!DAY_TYPES[dayType]) return [];
  const protect = new Set(ctx.injuries || []);
  const muscles = [...new Set(EXERCISES.map(e => e.muscle))];
  const best = muscles.map(m => candidates(m, ctx)[0]).filter(Boolean);
  const key = e => [stressRisk(e, protect), e.bw || !needsOf(e).length ? 0 : 1, e.level];
  best.sort((a, b) => { const x = key(a), y = key(b); return x[0] - y[0] || x[1] - y[1] || x[2] - y[2] || EXERCISES.indexOf(a) - EXERCISES.indexOf(b); });
  return best.slice(0, FALLBACK_N).map(e => itemFor(e, ctx, goal, false, false));
}

// buildDay + what could not be kept. A gap is a slot whose movement pattern (the one it would have without the pain flags) is gone:
// either replaced by another pattern (lateral raise for an overhead press) or left empty. One gap per pattern, with a Ukrainian why-line.
// → { exercises, gaps: [{ slot, muscle, pattern, regions, why }] }
export function buildDayReport(dayType, ctx, goal, variant = 0) {
  const picks = runDay(dayType, ctx, goal, variant);
  const { items: exercises, limit, keptKs } = assemble(picks, dayType, ctx, goal, variant);
  const fallback = !exercises.length && fallbackDay(dayType, ctx, goal);
  const flagged = ctx.injuries || [];
  const free = flagged.length ? runDay(dayType, { ...ctx, injuries: [], zones: null, allow: null }, goal, variant) : picks;
  // The pain-free day is fitted to the time budget too: a lift that day would not have kept is not «removed» (the user never had it).
  const freeKept = flagged.length ? assemble(free, dayType, { ...ctx, injuries: [], zones: null, allow: null }, goal, variant).keptKs : keptKs;
  const gaps = [], seen = new Set();
  const add = (k, g) => { const key = g.pattern || g.muscle; if (seen.has(key)) return; seen.add(key); gaps.push({ slot: k, ...g }); };
  picks.forEach((p, k) => {
    if (p.e && !keptKs.has(k)) return;                          // slots the time budget dropped are not «gaps»
    if (!p.e && k >= Math.max(limit, LEGACY_N)) return;           // an empty slot far beyond the day is not a gap either
    const want = freeKept.has(k) ? free[k]?.e : null;
    if (!want) { if (!p.e) add(k, { muscle: p.muscle, pattern: null, regions: [], why: `Немає вправи на ${MUSCLE_ACC[p.muscle] || p.muscle} з твоїм місцем і обладнанням, тому слот порожній.` }); return; }
    const wp = family(movementOf(want.id)), gp = p.e ? family(movementOf(p.e.id)) : null;
    if (p.e && (!COMPOUND.has(wp) || wp === gp)) return;
    // Truthful reasons (coach F5): a pair is reported only when the pain-free lift is really unavailable now, and the reason is the real one.
    const protect = new Set(flagged);
    let regions = flagged.filter(r => blockedFor(want, r, ctx.zones?.[r] || 'caution'));
    if (!regions.length && (stressBlocked(want, protect, ctx.zones, ctx.allow) || blockedByInjury(want, protect))) regions = flagged;
    const reason = regions.length ? null : whyUnavailable(want, ctx);
    if (!regions.length && !reason) { if (p.e) return; regions = flagged; }   // «want» is still allowed: a filled slot only differs by the A/B rotation; an empty one has no safe stand-in
    const what = COMPOUND.has(wp) ? up(PATTERN_NAME[wp]) : `Вправа на ${MUSCLE_ACC[p.muscle] || p.muscle}`;
    const why = regions.length
      ? `${what}: сьогодні прибрали, бо це навантажує ${areaLabels(regions)}. ${p.e ? `Замість цього «${p.e.name}».` : 'Безпечної заміни за твоїм обладнанням немає.'}`
      : `${what}: «${want.name}» сьогодні недоступна (${reason}).${p.e ? ` Замість цього «${p.e.name}».` : ''}`;
    add(k, { muscle: p.muscle, pattern: COMPOUND.has(wp) ? wp : null, regions, why });
  });
  if (fallback?.length) {
    exercises.push(...fallback);
    gaps.push({ slot: 0, muscle: 'fallback', pattern: null, regions: flagged, why: 'Для цього дня не лишилося вправ, безпечних для твоїх зон, тому поставили щадні вправи на інші м’язи (не болить, не навантажує зони з болем). Якщо біль минає, познач це на чек-ині.' });
  }
  return { exercises, gaps, full: Math.min(LEGACY_N, picks.filter(x => x.e).length) };
}

// Slot-by-slot changes the pain flags make to a day: [{ from, to }] (to = null when the slot is left empty). Both days are fitted to the
// time budget; only a lift the pain-free day really contains counts as removed, and each one is paired with the pick of its own slot.
export function adaptationPairs(dayType, ctx, goal, variant = 0) {
  if (!(ctx.injuries || []).length) return [];
  const freeCtx = { ...ctx, injuries: [], zones: null, allow: null };
  const free = runDay(dayType, freeCtx, goal, variant), act = runDay(dayType, ctx, goal, variant);
  const fk = assemble(free, dayType, freeCtx, goal, variant).keptKs, ak = assemble(act, dayType, ctx, goal, variant).keptKs;
  const out = [];
  free.forEach((f, k) => {
    if (!f.e || !fk.has(k) || f.e.id === act[k]?.e?.id) return;
    const protect = new Set(ctx.injuries || []);
    if (!stressBlocked(f.e, protect, ctx.zones, ctx.allow) && !blockedByInjury(f.e, protect)) return;   // not blocked by the pain: a rotation or a ranking difference, not an adaptation
    const to = act[k]?.e && ak.has(k) ? act[k].e : null;
    if (to && free.some((g, j) => j !== k && g.e?.id === to.id && fk.has(j))) return;   // the stand-in is already in the pain-free day
    out.push({ from: f.e, to });
  });
  return out;
}

// ---------- manual plan edits (state.planEdits[dayType]) ----------
export const EDIT_SETS = [1, 6], EDIT_REPS = [1, 30];
const clampInt = (n, [lo, hi]) => (Number.isFinite(+n) && +n > 0 ? Math.min(hi, Math.max(lo, Math.round(+n))) : null);
// Reads raw edits defensively: unknown exercise ids are dropped, sets 1–6 and reps 1–30 are clamped, timed holds keep their seconds.
export function sanitizeEdits(raw) {
  const ids = a => [...new Set((Array.isArray(a) ? a : []).filter(id => typeof id === 'string' && exById(id)))];
  const r = raw && typeof raw === 'object' ? raw : {};
  const remove = ids(r.remove);
  const add = ids(r.add).filter(id => !remove.includes(id));
  const sets = {};
  for (const [id, v] of Object.entries(r.sets && typeof r.sets === 'object' ? r.sets : {})) {
    if (!exById(id) || !v || typeof v !== 'object') continue;
    const o = {};
    const n = clampInt(v.sets, EDIT_SETS); if (n) o.sets = n;
    const rp = timedSec(exById(id)) ? null : clampInt(v.reps, EDIT_REPS); if (rp) o.reps = rp;
    if (Object.keys(o).length) sets[id] = o;
  }
  return { add, remove, sets };
}
export const hasEdits = raw => { const e = sanitizeEdits(raw); return !!(e.add.length || e.remove.length || Object.keys(e.sets).length); };

// Applies one day type's edits to a built plan: remove, append allowed additions, override sets × reps.
// Added exercises must pass the same filters as the plan (equipment, location, injuries, painful/disliked).
// Why an added exercise does not pass the plan filters here (null = it does). Mirrors candidates().
export function whyUnavailable(ex, ctx) {
  if (!ex) return 'такої вправи немає';
  if (ctx.location === 'home' && !ex.home) return 'для залу, вдома недоступна';
  if (!hasMachine(ex, ctx.gym)) return 'потрібного тренажера немає у твоєму залі';
  if (!hasEquipment(ex, ctx.equipment, ctx.location, ctx.gym)) return 'немає потрібного обладнання';
  if (!gentleOk(ex, new Set(ctx.injuries || []))) return 'з’являється в плані, коли болить плече чи лікоть';
  if (ex.level > (LEVEL_MAX[ctx.level] || 3)) return 'надто складна для твого рівня';
  const protect = new Set(ctx.injuries || []);
  if (stressBlocked(ex, protect, ctx.zones, ctx.allow) || blockedByInjury(ex, protect)) return 'навантажує місце, яке болить';
  if (ctx.exclude && ctx.exclude.has(ex.id)) return 'ти позначив її як болючу або небажану';
  return null;
}
// Added exercises that no longer pass the filters: [{ id, muscle, reason }] (shown in the editor, never in the workout).
export function blockedAdds(plan, raw, ctx) {
  const e = sanitizeEdits(raw);
  return e.add.filter(id => !plan.some(x => x.id === id)).map(id => ({ id, ex: exById(id) })).map(({ id, ex }) => ({ id, muscle: ex.muscle, reason: whyUnavailable(ex, ctx) })).filter(x => x.reason);
}

// Sets/reps an exercise gets when nothing is edited.
export const defaultsFor = (ex, goal, level = 'beginner') => { const rx = prescribe(ex, { goal, level }); return { sets: rx.sets, reps: timedSec(ex) || rx.reps, rx }; };

export function applyPlanEdits(plan, raw, ctx, goal) {
  if (!hasEdits(raw)) return plan;
  const e = sanitizeEdits(raw);
  const out = plan.filter(x => !e.remove.includes(x.id));
  for (const id of e.add) {
    if (out.some(x => x.id === id) || plan.some(x => x.id === id)) continue;
    const ex = exById(id);
    if (!candidates(ex.muscle, ctx).some(c => c.id === id)) continue;
    out.push({ id, muscle: ex.muscle, ...defaultsFor(ex, goal, ctx.level) });
  }
  return out.map(x => (e.sets[x.id] ? { ...x, ...e.sets[x.id] } : x));
}

// buildDay + the user's edits. planEdits is the whole state.planEdits map.
export function buildDayEdited(dayType, ctx, goal, variant = 0, planEdits = null) {
  return applyPlanEdits(buildDay(dayType, ctx, goal, variant), planEdits && planEdits[dayType], ctx, goal);
}

// Check-in rules from A4 S2. Returns { sets, notes } — notes are shown on the workout.
export function checkinRules({ sleep, energy }) {
  const notes = [];
  if (energy != null && energy <= 2) notes.push('Підходи зменшено: мало енергії');
  if (sleep != null && sleep < 5) notes.push('Підходи зменшено: сон менше 5 год');
  return { sets: notes.length ? REDUCED_SETS : BASE_SETS, notes };
}

// Next swap candidate for a slot: same muscle, not already in the workout, not any exercise this slot has already held, not painful.
// The movement pattern is kept when an allowed exercise of the same pattern exists (a press is swapped for a press, a row for a row);
// only when none is left does the next best exercise of the muscle step in. Within a pattern the order is the usual one (gentlest first when a region is flagged).
// A busy machine or missing equipment (ctx.reason 'busy' | 'no_equipment') is a question of where to train, not of how hard: the stand-in keeps the pattern AND a real load
// (a barbell hip thrust becomes a dumbbell or machine hip thrust, never a bodyweight bridge); bodyweight only when no loaded exercise of the muscle is left.
export function swapCandidate(slot, workout, ctx) {
  const taken = new Set(workout.exercises.map(x => x.id));
  for (const id of slot.history || []) taken.add(id);
  const list = candidates(slot.muscle, { ...ctx, exclude: new Set([...(ctx.exclude || []), ...taken]) });
  const want = family(movementOf(slot.id));
  // «Болить» (the zone is not asked): the stand-in never loads any region the original touches more than the original does, and takes the gentler one when there is one.
  if (ctx.reason === 'pain') {
    const orig = exById(slot.id);
    const touched = orig ? REGIONS.map(r => [r, riskOn(orig, r)]).filter(([, v]) => v > 0) : [];
    const ok = list.filter(e => touched.every(([r, v]) => riskOn(e, r) <= v));
    const lower = e => touched.some(([r, v]) => riskOn(e, r) < v) ? 0 : 1;
    const inFam = want ? ok.filter(e => family(movementOf(e.id)) === want) : [];
    const pool = inFam.length ? inFam : ok;
    return pool.find(e => lower(e) === 0) || pool[0] || null;
  }
  const same = want ? list.filter(e => family(movementOf(e.id)) === want) : [];
  if ((ctx.reason === 'busy' || ctx.reason === 'no_equipment') && !exById(slot.id)?.bw) {
    const loaded = e => !e.bw && !e.timed && !!needsOf(e).length;
    const lead = same.find(loaded) || list.find(e => loaded(e) && family(movementOf(e.id)) === want) || list.find(loaded);
    if (lead) return lead;
  }
  return same[0] || list[0] || null;
}

// An easier variant of the slot's exercise: the next entries of its fallback chain (capable first) that pass every filter and are not
// already in today's workout. null when the chain has nothing gentler for this muscle. Walks forward only, so it always ends.
export function easierVariant(slot, workout, ctx) {
  const chain = chainOf(slot.id);
  if (!chain) return null;
  const inWorkout = new Set(workout.exercises.map(x => x.id));
  const ok = new Set(candidates(slot.muscle, { ...ctx, exclude: new Set(ctx.exclude || []) }).map(e => e.id));
  for (const id of chain.slice(chain.indexOf(slot.id) + 1)) if (ok.has(id) && !inWorkout.has(id)) return exById(id);
  return null;
}

// Manual-pick options for a slot: same muscle, available here, not already in today's workout.
export function pickOptions(slot, workout, ctx) {
  const inWorkout = new Set(workout.exercises.map(x => x.id));
  return candidates(slot.muscle, { ...ctx, exclude: new Set([...(ctx.exclude || [])]) }).filter(e => !inWorkout.has(e.id) || e.id === slot.id);
}

export const dayType = id => DAY_TYPES[id] || null;
export const dayLabel = id => DAY_TYPES[id]?.name || '';
export const dayTitle = (id, variant) => (DAY_TYPES[id]?.title || DAY_TYPES[id]?.name || 'Тренування') + (variant && DAY_TYPES[id] ? ' ' + variant : '');
export const dayColor = id => DAY_TYPES[id]?.color || 'full';
// Session length in minutes (coach audit E.3): general warm-up + sets × (work + rest) + warm-up sets + setup, rounded to 5.
// settings: state.settings ({ restMode, restSec }).
export const estMinutesRaw = (exercises, settings = {}) => dayMinutes(exercises, exById, settings);
export const estMinutes = (exercises, settings = {}) => Math.max(5, Math.round(estMinutesRaw(exercises, settings) / 5) * 5);
export { restFor };

// Why a matching exercise is not offered: relax one rule at a time and see which one brings it back.
// → 'removed' | 'injury' | 'equipment' | 'gym' | 'home' | 'gentle' | 'level'
export function hiddenReason(e, ctx) {
  const inc = c => candidates(e.muscle, c).some(x => x.id === e.id);
  if (inc({ ...ctx, exclude: new Set() })) return 'removed';
  if (inc({ ...ctx, injuries: [] })) return 'injury';
  if (inc({ ...ctx, equipment: null })) return 'equipment';
  if (inc({ ...ctx, gym: null })) return 'gym';
  if (inc({ ...ctx, location: 'gym' })) return 'home';
  if (!gentleOk(e, new Set(ctx.injuries || []))) return 'gentle';
  return 'level';
}
