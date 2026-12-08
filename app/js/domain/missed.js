// Missed sessions: detect a planned day that passed without a workout, build the options the user can choose from
// (coach audit Part E), and apply the choice to the rotation. Pure functions: no DOM, no state access; the caller
// passes a `plan(dayType, variant)` builder (the user's real plan for a day) so minutes and muscles are the real ones.
import { splitById } from '../data/splits.js';
import { effectiveWeekdays, isoWeekday, dateKey, planDates } from './calendar.js';
import { exById } from './plan.js';
import { roleOf, dayMinutes, DEFAULT_MINUTES } from './prescribe.js';
import { secondaryOf } from './recovery.js';

export const MAX_GAP_DAYS = 14;      // a longer break is the return-after-a-break path, not a missed day
export const MAX_MISSED = 3;
export const RECOVERY_H = 48;
export const CAP_SETS = 10;          // fractional sets per muscle in one session (primary 1, secondary 0.5)
export const MERGE_SLACK_MIN = 30;   // a merged day may run this much over the budget and still be offered (shown with its minutes, flagged as longer than the budget)
export const ACC_SETS = 2;           // an accessory that comes along has at most this many sets
export const FIT_SLACK_MIN = 5;
const H = 36e5;

const startOfDay = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const rank = x => (x.rx?.anchor || x.rx?.role === 'main' ? 0 : x.rx?.role === 'compound' ? 1 : x.rx?.role === 'iso' ? 2 : 3);
const roleName = x => x.rx?.role || roleOf(exById(x.id));
// One duration estimate everywhere (batch 13): the same rounding as Home, the preview and the check-in (nearest 5 minutes).
export const minutesOf = (items, settings) => Math.max(5, Math.round(dayMinutes(items, exById, settings || {}) / 5) * 5);
export const budgetOf = settings => settings?.minutes || DEFAULT_MINUTES;

// The occurrence index of days[i] among equal day types before it (A/B/C variant).
const variantAt = (days, i) => days.slice(0, i).filter(d => d === days[i]).length;

export function emptyMissed() { return { log: [], carry: null, handled: { through: null, wid: null } }; }

const lastRecord = state => (state.history || []).reduce((a, r) => (!a || new Date(r.date) > new Date(a.date) ? r : a), null);

// Planned weekdays that passed (before today, after the last workout) with no workout.
// → [{ date, key, weekday, dayType, variant }] in order, [] when nothing is to ask.
// opts.manual: the user says «я пропустив тренування» — today's planned day counts as missed, whatever the weekday or history.
export function detectMissed(state, now = new Date(), opts = {}) {
  const sp = splitById(state?.settings?.split);
  if (!sp || state.active) return [];
  if (opts.manual) {
    const date = startOfDay(now), rot = Number.isInteger(state.rotation) && state.rotation >= 0 ? state.rotation : 0, i = rot % sp.days.length;
    return [{ date, key: dateKey(date), weekday: isoWeekday(date), dayType: sp.days[i], variant: variantAt(sp.days, i) }];
  }
  const last = lastRecord(state);
  if (!last) return [];                                        // first week: nothing was ever started
  if (last.split && last.split !== sp.id) return [];           // another split: the rotation started over
  const h = state.missed?.handled || {};
  if (h.wid && h.wid === last.wid) return [];                  // «do it next» was chosen after this workout: ask again only after the next one
  const today = startOfDay(now);
  const lastDay = startOfDay(last.date);
  const wd = new Set(effectiveWeekdays(state.settings));
  let days = [];
  for (let d = addDays(lastDay, 1); d < today; d = addDays(d, 1)) if (wd.has(isoWeekday(d))) days.push(d);
  if (!wd.has(isoWeekday(lastDay)) && last.fromMiss !== 'move' && days.length) days.shift();   // trained on a day off: that session stands in for the next planned day
  if (h.through) days = days.filter(d => dateKey(d) > h.through);
  if (!days.length) return [];
  if (Math.round((today - days[0]) / 864e5) > MAX_GAP_DAYS) return [];   // rounded: a DST change makes a calendar day 23 or 25 hours
  const rot = Number.isInteger(state.rotation) && state.rotation >= 0 ? state.rotation : 0, n = sp.days.length;
  return days.slice(0, MAX_MISSED).map((date, i) => ({ date, key: dateKey(date), weekday: isoWeekday(date), dayType: sp.days[(rot + i) % n], variant: variantAt(sp.days, (rot + i) % n) }));
}

// Per muscle, what was trained in the 48 h before `at`: { sets, main, hours } (hours = since the latest such session).
export function recentLoad(state, at) {
  const out = {};
  for (const r of state.history || []) {
    const age = (at - new Date(r.date)) / H;
    if (!(age >= 0 && age < RECOVERY_H)) continue;
    for (const x of r.exercises || []) {
      const n = x.skipped ? 0 : (x.sets || []).length;
      if (!n) continue;
      const o = out[x.muscle] || (out[x.muscle] = { sets: 0, main: false, hours: Infinity });
      o.sets += n; o.hours = Math.min(o.hours, age);
      if (roleOf(exById(x.id)) === 'main') o.main = true;
    }
  }
  return out;
}
const heavy = o => !!o && (o.main || o.sets >= 4);

// Muscles of `items` that were trained hard (a main lift or 4+ sets) in the 48 h before `at`.
export function conflicts(items, load) {
  const ms = [...new Set(items.map(x => x.muscle))].filter(m => heavy(load[m]));
  return { muscles: ms, hours: ms.length ? Math.round(Math.min(...ms.map(m => load[m].hours))) : null };
}
// For the «later» checks: more than 3 sets of a missed muscle in the last 48 h.
const trainedMuch = (items, load) => items.some(x => (load[x.muscle]?.sets || 0) > 3);

// ---------- the upcoming training slots ----------
// Planned dates from today on (today counts when it is a training weekday): the first `k`.
function slotDates(state, now, k, skipToday = false) {
  const wd = new Set(effectiveWeekdays(state.settings));
  const out = [], today = startOfDay(now);
  for (let i = skipToday ? 1 : 0; out.length < k && i < 21; i++) { const d = addDays(today, i); if (wd.has(isoWeekday(d))) out.push(d); }
  return out;
}
// Clock time a session on `date` happens: now for today, else the reminder time.
function atOf(date, now, settings) {
  if (dateKey(date) === dateKey(now)) return now;
  const m = /^(\d\d):(\d\d)$/.exec(settings?.reminderTime || '18:00');
  const x = new Date(date); x.setHours(m ? +m[1] : 18, m ? +m[2] : 0, 0, 0); return x;
}

// ---------- merge (E.4) ----------
function fractional(items) {
  const cur = {};
  for (const x of items) {
    cur[x.muscle] = (cur[x.muscle] || 0) + x.sets;
    for (const m of secondaryOf(x.id, x.muscle)) if (m !== x.muscle) cur[m] = (cur[m] || 0) + x.sets * 0.5;
  }
  return cur;
}
// Today's day plus the missed day's main lift and its best accessories for muscles today does not train (a compound first,
// each at most ACC_SETS sets; a second one only while the day still fits `budget`). Nothing of today's own plan is touched.
// → { items, extra: [items added] }
export function mergePlans(target, missed, { budget = null, settings = {} } = {}) {
  const tMuscles = new Set(target.map(x => x.muscle));
  const out = target.map(x => ({ ...x }));
  const extra = [];
  const main = missed.find(x => roleName(x) === 'main' || x.rx?.anchor) || missed[0];
  const pool = missed.filter(x => x !== main && !tMuscles.has(x.muscle)).sort((a, b) => rank(a) - rank(b));
  let acc = 0;
  for (const x of [main, ...pool]) {
    if (!x) continue;
    if (x !== main && acc >= 2) break;
    let sets = x === main ? x.sets : Math.min(x.sets, ACC_SETS);
    const cur = fractional(out);
    while (sets > 0 && ((cur[x.muscle] || 0) + sets > CAP_SETS || secondaryOf(x.id, x.muscle).some(m => m !== x.muscle && (cur[m] || 0) + sets * 0.5 > CAP_SETS))) sets--;
    if (sets < 2) continue;
    const add = { ...x, sets };
    if (x !== main && acc >= 1 && budget && minutesOf([...out, add], settings) > budget) continue;
    out.push(add); extra.push(add);
    if (x !== main) acc++;
  }
  const ordered = out.map((x, i) => ({ x, i })).sort((a, b) => rank(a.x) - rank(b.x) || a.i - b.i).map(o => o.x);
  return { items: ordered, extra };
}

const overlap = (a, b) => { const A = new Set(a.map(x => x.muscle)), B = new Set(b.map(x => x.muscle)); return [...A].filter(m => B.has(m)).length / Math.max(1, A.size); };

// ---------- the options ----------
// → null | { n, key, missed: [{ dayType, variant, key, date, minutes }], budget, options: [...] } (options in display order)
export function missedOffer(state, now, plan, opts = {}) {
  const miss = detectMissed(state, now, opts);
  if (!miss.length) return null;
  const sp = splitById(state.settings.split), days = sp.days, n = days.length;
  const settings = state.settings, budget = budgetOf(settings);
  const rot = state.rotation || 0;
  const N = miss.length;
  const planned = miss.map(m => ({ ...m, items: plan(m.dayType, m.variant) }));
  const slots = slotDates(state, now, 4, !!opts.manual);
  const options = [];
  const first = planned[0], lastM = planned[N - 1];

  // A: do the missed day next, the rotation waits (several missed: in order, the oldest first).
  {
    const c = conflicts(first.items, recentLoad(state, now));
    const min = minutesOf(first.items, settings);
    options.push({ id: 'A', dayType: first.dayType, variant: first.variant, minutes: min, fits: min <= budget + FIT_SLACK_MIN, blocked: c.muscles.length ? c : null });
  }
  // The last missed day alone, the older ones skipped (several missed only).
  if (N > 1) {
    const c = conflicts(lastM.items, recentLoad(state, now));
    const min = minutesOf(lastM.items, settings);
    options.push({ id: 'F', dayType: lastM.dayType, variant: lastM.variant, minutes: min, fits: min <= budget + FIT_SLACK_MIN, blocked: c.muscles.length ? c : null });
  }
  if (N === 1) {
    // B: merge the missed day's main work into one of the next training days.
    const targets = [];
    for (let j = 0; j < 3 && j < slots.length; j++) {
      const idx = (rot + N + j) % n, dt = days[idx], variant = variantAt(days, idx);
      const tItems = plan(dt, variant);
      if (!tItems.length || overlap(first.items, tItems) >= 0.5) continue;           // the same muscles twice: not offered
      const date = slots[j];
      if (trainedMuch(first.items, recentLoad(state, atOf(date, now, settings)))) continue;
      const { items, extra } = mergePlans(tItems, first.items, { budget, settings });
      if (!extra.length) continue;
      const base = minutesOf(tItems, settings), total = minutesOf(items, settings);
      if (total > budget + MERGE_SLACK_MIN) continue;
      targets.push({ dayType: dt, variant, key: dateKey(date), date, at: rot + N + j, baseMinutes: base, minutes: total, delta: total - base, fits: total <= budget + FIT_SLACK_MIN, extraIds: extra.map(x => x.id), extraCount: extra.length });
    }
    if (targets.length) options.push({ id: 'B', dayType: first.dayType, targets, fits: targets.some(t => t.fits) });
    // C: its own session on a day off in the next week.
    const min = minutesOf(first.items, settings);
    const wd = new Set(effectiveWeekdays(settings)), today = startOfDay(now);
    const dates = [];
    for (let i = 1; i <= 7 && dates.length < 3; i++) {
      const d = addDays(today, i);
      if (wd.has(isoWeekday(d))) continue;
      if (conflicts(first.items, recentLoad(state, atOf(d, now, settings))).muscles.length) continue;
      dates.push({ key: dateKey(d), date: d, weekday: isoWeekday(d), minutes: min, fits: min <= budget + FIT_SLACK_MIN });
    }
    if (dates.length) options.push({ id: 'C', dayType: first.dayType, dates, fits: min <= budget + FIT_SLACK_MIN });
  }
  // D: skip and continue the rotation.
  {
    const idx = (rot + N) % n;
    options.push({ id: 'D', skipped: planned.map(p => p.dayType), next: days[idx], nextVariant: variantAt(days, idx), nextDate: slots[0] || null });
  }
  // The option that fits the time and has no recovery conflict first; the rest keep their order; «skip» is last.
  const r = o => (o.id === 'D' ? 3 : o.blocked ? 2 : o.fits ? 0 : 1);
  options.sort((a, b) => r(a) - r(b));
  return { n: N, key: first.key, manual: !!opts.manual, missed: planned.map(({ items, ...m }) => ({ ...m, minutes: minutesOf(items, settings) })), budget, options };
}

// ---------- applying a choice ----------
// choice: { id: 'A'|'B'|'C'|'D'|'F', at?: rotation index for B, date?: 'YYYY-MM-DD' for C }.
// Mutates state.rotation, state.missed. Returns the log entry, or null when nothing is to be answered.
export function applyChoice(state, choice, now = new Date(), miss = detectMissed(state, now, choice?.manual ? { manual: true } : {})) {
  if (!miss.length) return null;
  const sp = splitById(state.settings.split), n = sp.days.length;
  const N = miss.length, first = miss[0], last = miss[N - 1];
  const m = { ...emptyMissed(), ...(state.missed || {}) };
  m.handled = { through: last.key, wid: null };
  const rec = lastRecord(state);
  const id = choice.id;
  if (id === 'A') { m.handled.wid = rec?.wid || null; }
  else if (id === 'D') state.rotation = (state.rotation || 0) + N;
  else if (id === 'F') state.rotation = (state.rotation || 0) + N - 1;
  else if (id === 'B') {
    state.rotation = (state.rotation || 0) + N;
    m.carry = { kind: 'merge', dayType: first.dayType, variant: first.variant, at: choice.at, into: sp.days[choice.at % n] };
  } else if (id === 'C') {
    state.rotation = (state.rotation || 0) + N;
    m.carry = { kind: 'move', dayType: first.dayType, variant: first.variant, date: choice.date };
  } else return null;
  const entry = { dayType: first.dayType, date: first.key, n: N, choice: id, at: now.toISOString() };
  m.log = [...(m.log || []), entry].slice(-30);
  state.missed = m;
  return entry;
}

// The pending carry that applies right now: a merge when the rotation is at its target, a move on or after its date. Else null.
export function carryDue(state, now = new Date()) {
  const c = state?.missed?.carry; if (!c) return null;
  const sp = splitById(state.settings?.split); if (!sp) return null;
  if (c.kind === 'merge') return state.rotation === c.at && sp.days[state.rotation % sp.days.length] === c.into ? c : null;
  if (c.kind === 'move') return dateKey(now) >= c.date ? c : null;
  return null;
}
// A carry that can no longer apply (rotation passed the merge target, a moved day is 3+ days old) is dropped.
export function expireCarry(state, now = new Date()) {
  const c = state?.missed?.carry; if (!c) return false;
  const gone = c.kind === 'merge' ? (state.rotation || 0) > c.at
    : (startOfDay(now) - startOfDay(`${c.date}T12:00:00`)) / 864e5 > 3;
  if (gone) state.missed.carry = null;
  return gone;
}
export function clearCarry(state) { if (state.missed) state.missed.carry = null; }

// «+20 хв · разом ~80 хв» for the merge row: the real cost of the best target (the one that fits, else the shortest).
export const mergeNote = targets => {
  const t = targets.find(x => x.fits) || [...targets].sort((a, b) => a.minutes - b.minutes)[0];
  return `+${t.delta} хв · разом ~${t.minutes} хв`;
};

// Batch 19: the week as it stands after an answer (or at any time): the next `k` sessions with their dates, from the same source as Home and the calendar
// (planDates), plus the carried one. → [{ date, key, dayType, variant, today, extra?: { dayType, variant } (a merged missed day), moved?: true (a moved session on a day off) }]
export function weekAhead(state, now = new Date(), k = 4) {
  const sp = splitById(state?.settings?.split);
  if (!sp) return [];
  const days = sp.days, n = days.length, rot = Number.isInteger(state.rotation) && state.rotation >= 0 ? state.rotation : 0;
  const c = state.missed?.carry || null;
  const out = [];
  let i = 0;
  for (const d of planDates(state, now, 3)) {
    if (d.done || d.past) continue;
    if (c?.kind === 'move' && c.date === d.key && !d.planned) out.push({ date: d.date, key: d.key, dayType: c.dayType, variant: c.variant || 0, today: d.today, moved: true });
    if (!d.planned) continue;
    const idx = (rot + i) % n;
    const row = { date: d.date, key: d.key, dayType: days[idx], variant: variantAt(days, idx), today: d.today };
    if (c?.kind === 'merge' && rot + i === c.at) row.extra = { dayType: c.dayType, variant: c.variant || 0 };
    out.push(row); i++;
  }
  return out.sort((a, b) => a.date - b.date).slice(0, k);
}
