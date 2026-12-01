// Pain model (engine phase 1, engine-design.md 2.3, 5.2, 5.6). Pure: no DOM, no state object, no clock (callers pass `now`).
// entry = { zone, level, since, lastChange, clearStreak, worseStreak, snoozeAt }
//   zone:        'caution' | 'amber' | 'red' (a flagged region is never 'none'; removing the flag removes the entry)
//   level:       last self-reported 0..10, or null (flagged at onboarding, nothing reported yet)
//   clearStreak: consecutive sessions with the region's pain <= 1 (return-path offer after 3)
//   worseStreak: consecutive readings that rose by >= 2, or pain swaps (red after 3)
//   snoozeAt:    history length when the user tapped «Пізніше» on a return offer (offer again after 3 more sessions)
import { ZONES, zoneRank } from './stress.js';

export const CAP_DEFAULT = 3, CAP_MIN = 2, CAP_MAX = 5;   // [E: <= 5/10 acceptable during and next day, not rising; the owner picked a more careful 3 for unsupervised users]
export const RETURN_AFTER = 3;                            // pain-free sessions before the return path is offered
export const RETURN_FACTOR = 0.7;                         // first attempt of a returned exercise: -30% load
export const clampCap = n => (Number.isInteger(+n) && +n >= CAP_MIN && +n <= CAP_MAX ? +n : CAP_DEFAULT);

// Zone for a self-reported level. Up to the cap = caution, above the cap up to 5 = amber, above 5 = red.
export function zoneForLevel(level, cap = CAP_DEFAULT) {
  if (!Number.isFinite(level)) return 'caution';
  if (level > 5 && level > cap) return 'red';
  return level > cap ? 'amber' : 'caution';
}
export const worseZone = (a, b) => (zoneRank(a) >= zoneRank(b) ? a : b);

export const newEntry = (now = '') => ({ zone: 'caution', level: null, since: now, lastChange: now, clearStreak: 0, worseStreak: 0, snoozeAt: null });
const clampLvl = n => Math.max(0, Math.min(10, Math.round(+n)));

// A reading. source 'checkin': the user states today's level, the zone follows it both ways (the check-in is the way back down).
// source 'set': a tap after a set, the zone can only get worse during the session.
export function applyReading(entry, level, { cap = CAP_DEFAULT, source = 'checkin', now = '' } = {}) {
  const e = { ...(entry || newEntry(now)) };
  const lv = clampLvl(level);
  const prev = e.level;
  const target = zoneForLevel(lv, cap);
  let zone = source === 'set' ? worseZone(e.zone, target) : target;
  if (source === 'checkin') {
    // a rise of 2+ extends the streak; no rise, or a pain-free reading (<= 1), ends it (a rise of 1 alone keeps it, but never at 0-1: red must not outlive a clean day)
    e.worseStreak = prev != null && lv >= prev + 2 ? e.worseStreak + 1 : lv <= (prev ?? lv) || lv <= 1 ? 0 : e.worseStreak;
    if (e.worseStreak >= 3) zone = 'red';
  }
  if (lv > 1) e.clearStreak = 0;
  if (zone !== e.zone) e.lastChange = now;
  e.zone = zone; e.level = lv; e.readAt = now;
  return e;
}
// «Болить» as a swap reason: the exercise is blocked elsewhere; here it only counts towards the worsening streak.
export function applyPainSwap(entry, now = '') {
  const e = { ...(entry || newEntry(now)) };
  e.worseStreak += 1; e.clearStreak = 0; e.readAt = now;
  if (e.worseStreak >= 3 && e.zone !== 'red') { e.zone = 'red'; e.lastChange = now; }
  return e;
}
// End of a workout that loaded the region. maxLevel = the highest reading of the session (null = none given: pain-free).
export function closeSession(entry, maxLevel, now = '') {
  const e = { ...(entry || newEntry(now)) };
  if (maxLevel != null && maxLevel > 1) { e.clearStreak = 0; return e; }
  e.clearStreak += 1;
  if (maxLevel == null || maxLevel <= e.level || e.level == null) e.worseStreak = 0;
  return e;
}
// Return path: only from caution (amber and red never come back by themselves), after RETURN_AFTER clear sessions, not snoozed.
export function offerDue(entry, historyLen = 0) {
  if (!entry || entry.zone !== 'caution' || entry.clearStreak < RETURN_AFTER) return false;
  return entry.snoozeAt == null || historyLen - entry.snoozeAt >= RETURN_AFTER;
}

// Amber and red are a report, not a verdict: a zone nobody has confirmed for STALE_DAYS (no check-in level, no tap after a set, no pain swap)
// falls back to caution, so a forgotten «6+» cannot block a region for ever. Caution itself never expires (the region stays flagged).
export const STALE_DAYS = 14;
export function currentZone(entry, nowMs = null) {
  const z = ZONES.includes(entry?.zone) && entry.zone !== 'none' ? entry.zone : 'caution';
  if (z === 'caution' || nowMs == null) return z;
  const seen = Date.parse(entry.readAt || entry.lastChange || entry.since || '');
  return Number.isFinite(seen) && nowMs - seen > STALE_DAYS * 864e5 ? 'caution' : z;
}
// { region: zone } for the flagged regions (missing entry = caution). nowMs enables the staleness fallback.
export function zonesOf(pain, injuries, nowMs = null) {
  const out = {};
  for (const r of injuries || []) out[r] = currentZone(pain?.[r], nowMs);
  return out;
}
// The threshold changed: a zone that followed a reported level follows the new threshold (red from a worsening streak stays until a clean reading).
export function recap(entry, cap, now = '') {
  if (!entry || entry.level == null || entry.worseStreak >= 3) return entry;
  const zone = zoneForLevel(entry.level, cap);
  return zone === entry.zone ? entry : { ...entry, zone, lastChange: now };
}

// Ukrainian copy per zone (check-in note and plan card).
export const ZONE_NOTE = {
  caution: 'Обережно: прибрали вправи, що провокують біль. Решта працює.',
  amber: 'Помірний біль: лишили тільки щадні варіанти. Якщо не минає кілька днів, покажись лікареві.',
  red: 'Сильний біль: вправи на цю зону сьогодні прибрано. Не тренуй через біль і звернись до лікаря.',
};
// A load that comes back after pain: start 30% lighter, snapped to 2,5 kg.
export const returnLoad = kg => (Number.isFinite(kg) && kg > 0 ? Math.max(2.5, Math.round((kg * RETURN_FACTOR) / 2.5) * 2.5) : null);
// What the one-tap follow-up after a set records (cap = the user's threshold): fine, a little, hurts.
export const followUpLevel = (id, cap = CAP_DEFAULT) => (id === 'ok' ? 0 : id === 'mild' ? cap : Math.min(10, cap + 1));
