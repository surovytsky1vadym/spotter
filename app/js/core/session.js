// Workout session logic (ported from v1, A4 S2–S6). UI-free; views call these.
import { load, save, requestPersist } from './state.js';
import { track, flush } from './events.js';
import { splitById } from '../data/splits.js';
import { AREAS } from '../data/labels.js';
import { buildDay, buildDayEdited, buildDayReport, BASE_SETS, reducedSets, repsFor, isLegacyPlan, sanitizeEdits, checkinRules, swapCandidate, adaptationPairs, easierVariant, exById, exName, estMinutes } from '../domain/plan.js';
import { regionsOf } from '../data/exmeta.js';
import { blockedFor } from '../domain/stress.js';
import { applyReading, applyPainSwap, closeSession, offerDue, zonesOf, currentZone, returnLoad, clampCap, newEntry } from '../domain/pain.js';
import { plural } from './format.js';
import { recordSwap } from '../domain/swapmemory.js';
import { cleanNote, EX_NOTE_MAX, rememberedSet } from '../domain/history.js';
import { TAP_RIR, normEquip, implOf, snap } from '../domain/loads.js';
import { prescribe, roleOf } from '../domain/prescribe.js';
import { adviseFor } from '../domain/suggest.js';
import { waveWeek, returnPlan, returnSets } from '../domain/progression.js';
import { missedOffer, applyChoice, carryDue, expireCarry, clearCarry, mergePlans, budgetOf } from '../domain/missed.js';

const S = () => load();

export const trainingLocation = () => S().settings.location || S().profile?.location || 'gym';
// The wave starts again after a break of 8+ weeks: the first session back is week 1 (commitWorkout stores the new start).
const waveStart = s => {
  const last = (s.history || []).reduce((m, r) => Math.max(m, Date.parse(r.date) || 0), 0);
  return last && Date.now() - last > 56 * 864e5 ? new Date().toISOString() : s.model?.meso?.start;
};
export const ctxFor = where => {
  const s = S();
  return {
    location: where,
    level: s.profile.level,
    injuries: s.profile.injuries,
    equipment: new Set(s.profile.equipment || []),
    gym: s.gym ?? null,
    zones: zonesOf(s.model?.pain, s.profile.injuries, Date.now()),      // pain zone per flagged region (domain/pain.js; stale amber/red fall back to caution)
    allow: new Map(Object.entries(s.model?.returns || {}).map(([id, v]) => [id, v.region])),   // exercises taken back after a pain-free spell, for their own region only
    prefs: s.prefs || {},
    subs: s.subs || {},
    exclude: new Set([...Object.keys(s.painful || {}), ...Object.keys(s.disliked || {})]),
    week: waveWeek(waveStart(s), Date.now(), (s.history || []).map(r => r.date)),     // «Сила» wave week 1–4 (prescribe applies it to intermediate and advanced only)
    splitDays: splitById(s.settings.split)?.days || null,      // overlapping day types of the split get their own shape (data/splits.js DISTINCT)
    minutes: s.settings.minutes || null,      // session length the day is fitted to (null = not set: 5 exercises)
    rest: { restMode: s.settings.restMode, restSec: s.settings.restSec },
  };
};
// After editing the plan from the preview, before the first set: rebuild today's list from the edited plan.
// Slots keep their swaps (a slot swapped from X stays in X's place) and any weights already typed in.
export function rebuildActive() {
  const s = S(); const w = s.active;
  if (!w || w.began || !w.dayType) return false;
  const ctx = ctxFor(w.where);
  const variant = Math.max(0, 'ABC'.indexOf(w.variant || 'A'));
  const edited = buildDayEdited(w.dayType, ctx, s.profile.goal, variant, s.planEdits);
  const plan = withMerge(edited.length ? edited : buildDay(w.dayType, ctx, s.profile.goal, variant), w.where).items;   // never an empty workout; a pending merge stays in
  const userReps = sanitizeEdits(s.planEdits?.[w.dayType]).sets;
  const reduced = w.sets < BASE_SETS;
  const legacy = isLegacyPlan(w.dayType, ctx, s.profile.goal);
  const old = w.exercises;
  const used = new Set();
  w.exercises = plan.map(x => {
    const n = reduced ? reducedSets(x.sets) : x.sets;
    const hit = old.find(o => !used.has(o) && (o.id === x.id || o.swappedFrom === x.id));
    if (!hit) return slotFor(x.id, x.muscle, n, x.reps, { rx: x.rx });
    used.add(hit);
    if (hit.log.length !== n) hit.log = Array.from({ length: n }, (_, i) => hit.log[i] || { ...hit.log[hit.log.length - 1], done: false });
    hit.sets = n;
    // A swapped slot keeps the replacement's own default reps unless the user edited the reps of the slot it replaced.
    const reps = hit.id === x.id || userReps[x.id]?.reps ? x.reps : repsFor(exById(hit.id), s.profile.goal, s.profile.level, legacy);
    if (hit.id === x.id && x.rx) hit.rx = x.rx;
    if (hit.reps !== reps) { hit.reps = reps; hit.log.forEach(l => { if (!l.done) l.r = String(reps); }); }   // typed weights stay
    return hit;
  });
  save();
  return true;
}

// Every exercise the plan can offer across the split's days (A/B/C variants): used to say what a settings change added.
export function planPool(where) {
  const s = S(), sp = splitById(s.settings.split);
  const out = new Set();
  if (!sp || !s.profile) return out;
  const ctx = ctxFor(where || (s.settings.location === 'home' ? 'home' : 'gym'));
  for (const dt of new Set(sp.days)) for (let v = 0; v < 3; v++) buildDay(dt, ctx, s.profile.goal, v).forEach(x => out.add(x.id));
  return out;
}

// «Мій зал» drives the plan: any picked machine switches its equipment group on (the quiz equipment is the coarse switch,
// the gym list the detail). Returns the groups that were added.
export function enableGymGroups(gymIds, machines) {
  const s = S(); if (!s.profile || !gymIds?.length) return [];
  const have = new Set(s.profile.equipment || []);
  const groups = [...new Set(machines.filter(m => gymIds.includes(m.id)).map(m => m.group))].filter(g => !have.has(g));
  if (groups.length) s.profile.equipment = [...(s.profile.equipment || []), ...groups];
  return groups;
}

export const currentSplit = () => splitById(S().settings.split);
// A session the user moved to a date (missed-session choice C) that is due now, else null. Home and the check-in show it instead of the rotation's day.
export const movedDue = () => { const c = carryDue(S()); return c && c.kind === 'move' ? c : null; };
export const mergeDue = () => { const c = carryDue(S()); return c && c.kind === 'merge' ? c : null; };
export const nextDayType = () => { const sp = currentSplit(); const mv = movedDue(); return mv ? mv.dayType : sp ? sp.days[S().rotation % sp.days.length] : null; };
// A/B variation: occurrence index of today's day type within the week (0 = A). Deterministic, from the rotation only.
export const nextVariant = () => {
  const sp = currentSplit(); if (!sp) return 0;
  const mv = movedDue(); if (mv) return mv.variant;
  const i = S().rotation % sp.days.length;
  return sp.days.slice(0, i).filter(d => d === sp.days[i]).length;
};
// Variant (A/B/C index) of a given day type: its occurrence position in the rotation (once-only types → 0).
export const variantFor = dayType => {
  const sp = currentSplit(); if (!sp || !dayType) return 0;
  const days = sp.days, n = days.length;
  const i = S().rotation % n;
  for (let k = 0; k < n; k++) {      // next occurrence of this day type, from today on
    const j = (i + k) % n;
    if (days[j] === dayType) return days.slice(0, j).filter(d => d === dayType).length;
  }
  return 0;
};
// Letter label only when the split repeats this day type; otherwise null.
export const variantLetter = (sp = currentSplit(), v = nextVariant(), dt = nextDayType()) =>
  sp && sp.days.filter(d => d === dt).length > 1 ? 'ABC'[v] || null : null;
export const cycleIndex = () => { const sp = currentSplit(); return sp ? (S().rotation % sp.days.length) + 1 : 1; };
export const defaultWhere = () => (trainingLocation() === 'both' ? S().lastWhere || 'gym' : trainingLocation());

// baseCount = length of the unedited plan: the «fewer than 5» note is about injuries/equipment, not the user's own removals.
// The user's plan for a day type (their edits applied; never empty when the generated plan is not).
export function planFor(dt, variant, where = defaultWhere()) {
  const ctx = ctxFor(where), goal = S().profile.goal;
  const edited = buildDayEdited(dt, ctx, goal, variant, S().planEdits);
  return edited.length ? edited : buildDay(dt, ctx, goal, variant);
}
// With a pending merge due, today's plan plus the missed day's main work (nothing of today's own plan is cut).
const withMerge = (items, where) => {
  const mg = mergeDue(); if (!mg) return { items, merged: null };
  const { items: out, extra } = mergePlans(items, planFor(mg.dayType, mg.variant, where), { budget: budgetOf(S().settings), settings: S().settings });
  return extra.length ? { items: out, merged: { dayType: mg.dayType, extra: extra.length } } : { items, merged: null };
};
// One pass of the split as the user will do it: each day with its A/B/C variant, exercises, total sets and minutes. Home, the plan reveal and the weekly target all read this, so they never disagree.
export function splitWeek(where = defaultWhere()) {
  const sp = currentSplit(); if (!sp || !S().profile) return [];
  return sp.days.map((dt, i) => {
    const variant = sp.days.slice(0, i).filter(d => d === dt).length;
    const exercises = planFor(dt, variant, where);
    return { dayType: dt, variant, letter: sp.days.filter(d => d === dt).length > 1 ? 'ABC'[variant] || null : null, exercises, sets: exercises.reduce((a, x) => a + x.sets, 0), minutes: estMinutes(exercises, S().settings) };
  });
}
// Weekly set target = the sets of the plan itself (what the user will really log), not a flat 18 per day.
export const weekPlanSets = (where) => splitWeek(where).reduce((a, d) => a + d.sets, 0);
export function planPreview(where = defaultWhere()) {
  const dt = nextDayType();
  const ctx = ctxFor(where), goal = S().profile.goal;
  const rep = dt ? buildDayReport(dt, ctx, goal, nextVariant()) : { exercises: [], gaps: [], full: 0 };
  const base = rep.exercises;
  const edited = dt ? buildDayEdited(dt, ctx, goal, nextVariant(), S().planEdits) : [];
  const { items, merged } = withMerge(edited.length ? edited : base, where);
  return { dayType: dt, exercises: items, baseCount: rep.full ?? base.length, variant: variantLetter(), gaps: rep.gaps, merged };
}

// ---------- missed sessions (coach audit Part E) ----------
// The question to ask on Home (null when nothing was missed or it was already answered). Also drops a carry that can no longer apply.
export function missedAsk(now = new Date(), opts = {}) {
  const s = S();
  if (!s.profile || !currentSplit()) return null;
  if (expireCarry(s, now)) save();
  return missedOffer(s, now, (dt, v) => planFor(dt, v), opts);
}
// choice: { id, at?, date? } from the options of missedAsk(). The answer is remembered for this occurrence.
export function chooseMissed(choice, now = new Date()) {
  const s = S();
  const entry = applyChoice(s, choice, now);
  if (!entry) return null;
  save();
  track('missed_choice', { dayType: entry.dayType, n: entry.n, choice: entry.choice });
  return entry;
}

// Honest note when injuries, location or equipment leave fewer than 5 exercises.
export function shortNote(n) {
  const areas = S().profile.injuries.map(id => AREAS.find(a => a.id === id)?.label.toLowerCase()).filter(Boolean);
  const why = areas.length ? `Щоб берегти ${areas.join(', ')}, сьогодні` : 'З твоїм обладнанням сьогодні';
  return `${why} ${n} ${plural(n, ['вправа', 'вправи', 'вправ'])} замість 5.`;
}

// Injury adaptations of one day: [{ from, to, line }] (to = null when the slot is left empty).
function injuryPairs(where, dayType, variant) {
  const s = S(), inj = s.profile?.injuries || [];
  if (!inj.length || !dayType) return [];
  return adaptationPairs(dayType, ctxFor(where), s.profile.goal, variant).map(({ from, to }) => {
    const hit = (from.loads || []).find(a => inj.includes(a)) || inj[0];
    const label = AREAS.find(a => a.id === hit)?.label || '';
    return { from, to, line: to ? `${label}: ${from.name} → ${to.name}` : `${label}: прибрали ${from.name}` };
  });
}
// One line per adaptation: injuries (what left the plan and what replaced it) and check-in cuts.
export function adaptationLines(where = defaultWhere(), dayType = nextDayType(), ci = null, variant = variantFor(dayType)) {
  const lines = injuryPairs(where, dayType, variant).map(p => p.line);
  if (ci) {
    if (ci.sleep != null && ci.sleep < 5) lines.push('Сон < 5 год: на підхід менше');
    if (ci.energy != null && ci.energy <= 2) lines.push('Мало енергії: на підхід менше');
  }
  return lines;
}

// What the pain flags changed across the whole split, for the plan reveal. One source with the plan itself: every day with its own A/B variant,
// and a lift counts as replaced only when no day of the week still holds it (a line must never contradict a day card).
export function weekAdaptationLines(where = defaultWhere()) {
  const week = splitWeek(where);
  const held = new Set(week.flatMap(d => d.exercises.map(x => x.id)));
  return [...new Set(week.flatMap(d => injuryPairs(where, d.dayType, d.variant).filter(p => !held.has(p.from.id)).map(p => p.line)))];
}

// Weight of set j under a top-set scheme: set 0 is the top set, the rest are back-offs at -pct (snapped down to a loadable).
export function backoffKg(w, rx, e, eqRaw) {
  const kg = Number(String(w).replace(',', '.'));
  if (!(kg > 0) || !rx || rx.scheme !== 'top') return w;
  const impl = implOf(e);
  const v = kg * (1 - (rx.pct || 0.1));
  return String(impl ? snap(v, impl, normEquip(eqRaw), 'down') : Math.round(v * 2) / 2).replace('.', ',');
}

// opts.rx: the plan item's prescription; without it one is derived from the goal and level (swaps, added exercises).
export function slotFor(id, muscle, sets, reps, opts = {}) {
  const s = S();
  const e = exById(id);
  let mem = s.lastWeights[id];
  // Return path: the first session back on an exercise that pain had removed starts 30% lighter.
  const back = s.model?.returns?.[id];
  const lighter = back && !back.used && mem && returnLoad(mem.w);
  if (lighter) mem = { ...mem, w: lighter };
  // A swap inside the frozen A4 plan stays 4 x 10 with the legacy flag; everything else is prescribed for the new exercise.
  const rx = opts.rx || (opts.legacy ? { ...prescribe(e, { goal: 'gain', level: 'beginner', anchor: !!opts.anchor }), sets, reps, legacy: true }
    : s.profile ? { ...prescribe(e, { goal: s.profile.goal, level: s.profile.level, anchor: !!opts.anchor }), sets, reps } : null);
  // Return after a break (coach audit Part D): a lighter first session and fewer sets; the first set is a probe (see workout.js).
  let probe = null;
  if (rx && !rx.legacy && !e.bw && !e.timed && mem && s.history?.length) {
    const adv = adviseFor(s, e, `${rx.range[0]}–${rx.range[1]}`, null, rx);
    if (adv?.probe && adv.kg > 0) {
      probe = { pre: adv.pre, gap: adv.gap, w: adv.kg };
      mem = { ...mem, w: adv.kg };
      sets = returnSets(sets, returnPlan(adv.gap, s.profile?.level), { main: rx.role === 'main' });
    } else if (mem.date) {   // no weight cut (8-21 days off, or advanced at 15-21): the set cut of the Part D table still applies
      const gap = Math.max(0, Math.round((Date.now() - Date.parse(mem.date)) / 864e5));
      if (gap > 7) sets = returnSets(sets, returnPlan(gap, s.profile?.level), { main: rx.role === 'main' });
    }
  }
  // One weight in the field: today's progression target when there is one (it replaces the remembered weight; «prefill» stays the last weight,
  // the caption on the workout screen says the difference), else the remembered weight; a first-time lift keeps an empty field whose placeholder (the cold-start estimate) is what ✓ logs.
  let target = mem ? mem.w : null;
  if (rx && !rx.legacy && !e.bw && !e.timed && !probe && !lighter) {
    const adv = adviseFor(s, e, rx.range && rx.range[0] !== rx.range[1] ? `${rx.range[0]}–${rx.range[1]}` : String(reps), opts.energy ?? s.active?.checkin?.energy, rx);
    if (adv && adv.kg > 0 && mem && adv.from != null) target = adv.kg;   // only a real progression step from a remembered weight; first-time lifts keep the empty field with the estimate as placeholder (✓ logs it)
    if (adv?.deload) sets = Math.max(2, Math.ceil(sets * (adv.setsMult ?? 0.5)));   // the reactive deload (phase 4a): half the sets for this one session
  }
  const w = target != null ? String(target).replace('.', ',') : e.bw ? '0' : '';   // decimals with a comma, like everywhere else (r1 #52)
  const top = rx?.scheme === 'top' && sets >= 2;
  return { id, muscle, sets, reps, note: '', history: [], swappedFrom: null, prefill: mem ? mem.w : null, prefillReps: mem?.r || null, pain: false, skipped: false, ...(lighter ? { returning: true } : {}),
    ...(probe ? { probe } : {}),
    ...(rx ? { rx } : {}),
    log: Array.from({ length: sets }, (_, j) => ({ w: top && j > 0 && w ? backoffKg(w, rx, e, s.model?.equip) : w, r: String(reps), done: false })) };
}

// ci: { sleep, energy, pains:[id], where }
export function startWorkout(ci) {
  const s = S();
  const dayType = nextDayType();
  const where = ci.where;
  const ctx = ctxFor(where);
  const variantIdx = nextVariant();
  const { exercises: base, gaps, full } = buildDayReport(dayType, ctx, s.profile.goal, variantIdx);
  const edited0 = buildDayEdited(dayType, ctx, s.profile.goal, variantIdx, s.planEdits);
  const { items: plan, merged } = withMerge(edited0, where);
  const fromMiss = movedDue() ? 'move' : merged ? 'merge' : null;
  const { sets, notes } = checkinRules(ci);
  const setsFor = x => (sets < BASE_SETS ? reducedSets(x.sets) : x.sets);   // check-in cuts apply on top of manual sets
  const adapt = adaptationLines(where, dayType, { sleep: ci.sleep, energy: ci.energy, sets }, variantIdx);
  const wid = 'W' + Date.now().toString(36);
  const workout = { wid, startedAt: new Date().toISOString(), split: s.settings.split, dayType, variant: variantLetter(), where, sets, notes,
    checkin: { sleep: ci.sleep, energy: ci.energy, pains: [...ci.pains], where }, adapt, exercises: [], began: null, ...(fromMiss ? { fromMiss } : {}) };
  // An editor that removed everything must not give an empty workout: fall back to the generated plan.
  workout.exercises = (plan.length ? plan : base).map(x => slotFor(x.id, x.muscle, setsFor(x), x.reps, { rx: x.rx, energy: ci.energy }));
  if (full < 5) (workout.info ||= []).push(shortNote(full));
  gaps.forEach(g => (workout.info ||= []).push(g.why));   // each gap is said once, here and on the check-in
  // Replace exercises flagged painful at check-in with another one for the same muscle.
  workout.exercises.forEach((slot, i) => {
    if (!ci.pains.includes(slot.id)) return;
    slot.history.push(slot.id);
    const alt = swapCandidate(slot, workout, { ...ctx, reason: 'pain', exclude: new Set([...ctx.exclude, ...ci.pains]) });
    if (alt) Object.assign(workout.exercises[i], slotFor(alt.id, slot.muscle, slot.sets, slot.reps, { anchor: slot.rx?.anchor, legacy: slot.rx?.legacy }), { history: slot.history, swappedFrom: slot.history[0], swapReason: 'pain' });
    else { Object.assign(slot, { skipped: true, swappedFrom: null }); (workout.info ||= []).push(`${exName(slot.id)} болить, а заміни немає, тому її пропущено`); }
  });
  s.active = workout;
  if (trainingLocation() === 'both') s.lastWhere = where;
  save();
  const reduced = sets < 4;
  track('checkin_submitted', { wid, sleep: ci.sleep, energy: ci.energy, pains: [...ci.pains], reduced, reasons: notes, where });
  track('workout_started', { wid, split: s.settings.split, dayType, exercises: workout.exercises.map(x => x.id), sets,
    prefilled: workout.exercises.filter(x => x.prefill != null).length });
  return workout;
}

// Quick Swap (S4). Returns { ok:true, to } or { ok:false } when no alternative exists.
export function quickSwap(i, reason) {
  const s = S(); const w = s.active; const x = w.exercises[i];
  const alt = swapCandidate(x, w, { ...ctxFor(w.where), reason });
  if (!alt) { track('swap_none', { wid: w.wid, slot: i, from: x.id }); return { ok: false }; }
  const from = x.id;
  const history = [...x.history, from];
  const now = new Date().toISOString();
  if (reason === 'pain') { s.painful[from] = now; painSwap(from, now); }
  if (reason === 'dislike') s.disliked[from] = now;
  // slotFor starts with note '' on purpose: a note belongs to the exercise it was written for, so a swap clears it.
  Object.assign(x, slotFor(alt.id, x.muscle, x.sets, x.reps, { anchor: x.rx?.anchor, legacy: x.rx?.legacy }), { history, swappedFrom: history[0], swapReason: reason });
  delete x.warm; // warm-up rows belong to the replaced exercise's ramp; syncWarmups rebuilds them if needed
  save();
  track('swap', { wid: w.wid, slot: i, from, to: alt.id, reason, attempt: history.length });
  return { ok: true, to: alt.id, offer: swapOffer(w, x, reason) };
}

// ---------- pain (engine phase 1) ----------
export const painCap = () => clampCap(S().settings.painCap);
export const flaggedRegions = () => S().profile?.injuries || [];
// Flagged regions an exercise loads (the follow-up after a set asks about these).
export const regionsFor = id => regionsOf(id).filter(r => flaggedRegions().includes(r));
const painEntry = r => {
  const e = S().model.pain[r];
  return e ? { ...e, zone: currentZone(e, Date.now()) } : newEntry(new Date().toISOString());   // a stale amber/red is caution again before anything is added to it
};

// A self-reported level for a region: from the check-in (source 'checkin') or the tap after a set ('set').
export function recordPain(region, level, source = 'checkin') {
  const s = S(); if (!flaggedRegions().includes(region)) return null;
  const now = new Date().toISOString();
  const before = painEntry(region);
  const next = applyReading(before, level, { cap: painCap(), source, now });
  s.model.pain[region] = next;
  if (s.active) { const m = (s.active.painMax ||= {}); m[region] = Math.max(m[region] ?? 0, next.level); }
  save();
  track('pain_reading', { region, level: next.level, zone: next.zone, source, was: before.zone });
  return next;
}
function painSwap(exId, now) {
  const s = S();
  for (const r of regionsFor(exId)) s.model.pain[r] = applyPainSwap(painEntry(r), now);
}
// End of a workout: sessions that loaded a flagged region count towards the return path; used returns lose their -30% flag.
function closePainSession(w, record) {
  const s = S(); const now = record.date;
  const done = record.exercises.filter(x => !x.skipped && x.sets.length);
  for (const r of flaggedRegions()) {
    const touching = done.filter(x => regionsOf(x.id).includes(r));
    if (!touching.length) continue;
    // The worst thing said about the region today: taps after sets, the last reading (check-in or tap), a «Болить» mark.
    const said = [w.painMax?.[r], s.model.pain[r]?.level].filter(v => v != null);
    if (touching.some(x => x.pain)) said.push(painCap() + 1);
    const max = said.length ? Math.max(...said) : null;
    s.model.pain[r] = closeSession(painEntry(r), max, now);
  }
  for (const x of done) if (s.model.returns[x.id]) s.model.returns[x.id].used = true;
}

// Return path: after 3 pain-free sessions, offer to take back the exercise that pain removed from today's plan.
// → { region, id, name } or null. Only from the «caution» zone; never from amber or red.
export function returnOffer(where = defaultWhere()) {
  const s = S(); const dt = nextDayType();
  if (!s.profile || !dt) return null;
  const ctx = ctxFor(where), goal = s.profile.goal, v = variantFor(dt);
  const act = new Set(buildDay(dt, ctx, goal, v).map(x => x.id));
  for (const region of ctx.injuries) {
    if (!offerDue(s.model.pain[region], s.history.length)) continue;
    const open = ctx.injuries.filter(r => r !== region);
    const base = buildDay(dt, { ...ctx, injuries: open, zones: zonesOf(s.model.pain, open, Date.now()) }, goal, v);
    const back = base.find(x => !act.has(x.id) && !s.model.returns[x.id] && blockedFor(exById(x.id), region, 'caution'));
    if (back) return { region, id: back.id, name: exName(back.id) };
  }
  return null;
}
export function takeBack(region, id) {
  const s = S();
  s.model.returns[id] = { region, at: new Date().toISOString(), used: false };
  s.model.pain[region] = { ...painEntry(region), clearStreak: 0, snoozeAt: null };
  save(); track('return_accepted', { region, ex: id });
}
export function snoozeReturn(region) {
  const s = S();
  s.model.pain[region] = { ...painEntry(region), snoozeAt: s.history.length };
  save(); track('return_snoozed', { region });
}

// Quick Swap: an easier variant from the exercise's fallback chain, or null.
export function easierFor(i) {
  const w = S().active; if (!w) return null;
  return easierVariant(w.exercises[i], w, ctxFor(w.where));
}

// Manual pick from the exercise picker (logged as swap reason 'manual' + exercise_picked).
export function pickExercise(i, toId, source) {
  const s = S(); const w = s.active; const x = w.exercises[i];
  if (!toId || toId === x.id) return;
  const from = x.id;
  const history = [...x.history, from];
  const reason = source === 'easier' ? 'easier' : 'manual';
  Object.assign(x, slotFor(toId, x.muscle, x.sets, x.reps, { anchor: x.rx?.anchor, legacy: x.rx?.legacy }), { history, swappedFrom: history[0], swapReason: reason });
  delete x.warm;
  save();
  track('swap', { wid: w.wid, slot: i, from, to: toId, reason, attempt: history.length });
  track('exercise_picked', { wid: w.wid, slot: i, from, to: toId, source });
  return { to: toId, offer: swapOffer(w, x, reason) };
}

// After a non-pain swap, count original -> final; returns {from,to} once it happened in 2 workouts.
function swapOffer(w, x, reason) {
  if (reason === 'pain' || reason === 'dislike' || reason === 'easier') return null;
  const from = x.swappedFrom;
  const hit = recordSwap(S(), from, x.id, w.wid);
  save();
  return hit ? { from, to: x.id } : null;
}

export function skipSlot(i, { viaSwap = false } = {}) {
  const s = S(); const w = s.active; const x = w.exercises[i];
  x.skipped = true; save();
  track(viaSwap ? 'swap_skipped' : 'exercise_skipped', { wid: w.wid, slot: i, ex: x.id });
}

// ± set on the current exercise (Batch 24). x.sets always follows x.log, so the plan line, the bar, the totals, the saved `planned`
// and the history (done sets only) all agree. A removed set comes back through restoreSet with the entry removeSet returned.
export const MAX_SETS = 10;
export function addSet(x) {
  if (x.skipped || x.log.length >= MAX_SETS) return false;
  const prev = x.log[x.log.length - 1];
  x.log.push({ w: prev ? prev.w : '', r: prev ? prev.r : String(x.reps), done: false });
  x.sets = x.log.length;
  return true;
}
export function removeSet(x, j) {
  if (x.skipped || x.log.length <= 1 || !x.log[j]) return null;
  const [entry] = x.log.splice(j, 1);
  x.sets = x.log.length;
  return { j, entry };
}
export function restoreSet(x, undo) {
  if (!undo) return;
  x.log.splice(Math.min(undo.j, x.log.length), 0, undo.entry);
  x.sets = x.log.length;
}
// which set a «−» takes: the last one not done yet, else the last one (a logged set: the caller offers undo)
export const removableIndex = x => { for (let j = x.log.length - 1; j >= 0; j--) if (!x.log[j].done) return j; return x.log.length - 1; };

export function cancelWorkout() {
  const s = S();
  if (!s.active) return;
  track('workout_cancelled', { wid: s.active.wid });
  s.active = null; save();
}

const WEIGHT_RE = /^\d{1,3}([.,]\d{1,2})?$/;
export const parseWeight = v => { const t = String(v).trim(); if (!WEIGHT_RE.test(t)) return NaN; const n = Number(t.replace(',', '.')); return n >= 0 && n <= 300 ? n : NaN; };
export const parseReps = v => { const n = Number(String(v).trim()); return Number.isInteger(n) && n >= 0 && n <= 100 ? n : NaN; };
export const WEIGHT_ERR = 'Вага має бути числом від 0 до 300 кг';

// Validates every non-empty weight (S5-NEG). Returns null or [exerciseIndex, setIndex].
export function firstInvalid(w) {
  for (const [i, x] of w.exercises.entries()) {
    if (x.skipped) continue;
    for (const [j, l] of x.log.entries()) {
      if (!l.done && String(l.w).trim() === '') continue;
      if (Number.isNaN(parseWeight(l.w))) return [i, j];
    }
  }
  return null;
}
export const untouchedSlots = w => w.exercises.filter(x => !x.skipped && !x.log.some(l => l.done));

// Saves the active workout (call after validation). Returns the history record, or null when storage refused the write:
// then everything is put back, the workout stays active and nothing is lost.
export function commitWorkout() {
  const s = S(); const w = s.active;
  // What commitWorkout touches, kept so a refused write can be undone in place (live objects are not swapped for copies).
  const before = { painful: structuredClone(s.painful), lastWeights: structuredClone(s.lastWeights), model: structuredClone(s.model), missed: structuredClone(s.missed),
    rotation: s.rotation, historyLength: s.history.length, skipped: w.exercises.map(x => x.skipped) };
  untouchedSlots(w).forEach(x => { x.skipped = true; });
  const now = new Date();
  const record = {
    wid: w.wid, date: now.toISOString(), startedAt: w.startedAt, split: w.split, dayType: w.dayType, ...(w.variant ? { variant: w.variant } : {}), where: w.where, checkin: w.checkin, notes: w.notes, adapt: w.adapt || [],
    durationMin: Math.max(1, Math.round((now - new Date(w.began || w.startedAt)) / 60000)),
    planned: w.exercises.reduce((a, x) => a + x.sets, 0),
    ...(w.fromMiss ? { fromMiss: w.fromMiss } : {}),
    exercises: w.exercises.map(x => ({
      id: x.id, name: exName(x.id), muscle: x.muscle, pain: x.pain, skipped: x.skipped, swappedFrom: x.swappedFrom,
      ...(x.rx?.scheme === 'top' ? { top: true } : {}),   // a top-set scheme: later edits and deletes remember the top set, not the back-off (history.js rememberedSet)
      ...(cleanNote(x.note, EX_NOTE_MAX) ? { note: cleanNote(x.note, EX_NOTE_MAX) } : {}),
      // rir (engine 2.9): only where the user told us, from the «Легко / Якраз / Важко» tap on set 1; the e1RM estimator treats a missing one as 2.
      sets: x.skipped ? [] : x.log.filter(l => l.done).map((l, i) => ({ w: parseWeight(l.w), r: Number.isNaN(parseReps(l.r)) ? x.reps : parseReps(l.r), ...(i === 0 && x.fb in TAP_RIR ? { rir: TAP_RIR[x.fb] } : {}) })),
      // Warm-up ramp is kept apart from `sets`: never counted in volume, PRs or suggestions.
      ...(!x.skipped && (x.warm || []).some(l => l.done) ? { warmups: x.warm.filter(l => l.done).map(l => ({ w: parseWeight(l.w) || 0, r: parseReps(l.r) || 0 })) } : {}),
    })),
  };
  for (const x of record.exercises) {
    if (x.pain) s.painful[x.id] = record.date;
    // a top-set scheme remembers the top set, not the back-off
    if (x.sets.length) { const lastSet = rememberedSet(x); s.lastWeights[x.id] = { w: lastSet.w, r: lastSet.r, date: record.date }; }
  }
  closePainSession(w, record);
  // «Сила» mesocycle: starts with the first strength session and again after a break of 8+ weeks (week 1 of 4).
  const prevDate = s.history.length ? s.history[s.history.length - 1].date : null;
  if (!s.model.meso?.start || (prevDate && Date.parse(record.date) - Date.parse(prevDate) > 56 * 864e5)) s.model.meso = { start: record.date };
  s.history.push(record);
  if (w.fromMiss === 'move') clearCarry(s);              // a moved session sits outside the rotation: it was already skipped
  else { s.rotation += 1; if (w.fromMiss === 'merge') clearCarry(s); }
  s.active = null;
  if (!save()) {
    s.history.length = before.historyLength; s.rotation = before.rotation;
    for (const k of ['painful', 'lastWeights', 'model', 'missed']) { for (const key of Object.keys(s[k])) delete s[k][key]; Object.assign(s[k], before[k]); }
    w.exercises.forEach((x, i) => { x.skipped = before.skipped[i]; });
    s.active = w;
    return null;
  }
  requestPersist();
  track('workout_saved', { wid: w.wid, done: record.exercises.filter(x => !x.skipped).length, skipped: record.exercises.filter(x => x.skipped).length,
    painTags: record.exercises.filter(x => x.pain).length, prefilled: w.exercises.filter(x => x.prefill != null).length,
    durationMin: record.durationMin, split: w.split, dayType: w.dayType });
  flush({ backup: true });
  return record;
}

// Restored backups come from the network: keep only well-formed fields.
export function sanitize(st, DAY_TYPES) {
  const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  const out = { ...st, queue: [] };
  out.settings = obj(st.settings);
  if (!splitById(out.settings.split)) out.settings.split = null;
  const d = Number(out.settings.days); out.settings.days = d >= 1 && d <= 6 ? d : 3;
  out.history = Array.isArray(st.history) ? st.history.filter(w => w && Array.isArray(w.exercises) && DAY_TYPES[w.dayType]) : [];
  out.painful = obj(st.painful); out.lastWeights = obj(st.lastWeights); out.disliked = obj(st.disliked); out.prefs = obj(st.prefs);
  out.subs = Object.fromEntries(Object.entries(obj(st.subs)).filter(([a, b]) => typeof b === 'string' && exById(a) && exById(b)));
  out.swapCounts = {};
  out.rotation = Number.isInteger(st.rotation) && st.rotation >= 0 ? st.rotation : 0;
  out.active = null;
  out.nick = typeof st.nick === 'string' ? st.nick.slice(0, 24) : '';
  const p = obj(st.profile);
  out.profile = p.goal && p.level && p.location ? { ...p, injuries: Array.isArray(p.injuries) ? p.injuries : [], gender: p.gender === 'male' || p.gender === 'female' ? p.gender : null } : null;
  return out;
}
