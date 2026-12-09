// Single JSON object in localStorage 'spotter.main'. The old key 'spotter.v1' is shared with the frozen /a4/ and /test/ builds on the same origin,
// so it is only ever READ (once, to carry an existing install over) and never written, wiped or removed by this app.
import { defaultEquipment, EQUIPMENT_IDS, REST_OPTIONS, AREAS } from '../data/labels.js';
import { EXMETA } from '../data/exmeta.js';
import { clampCap, newEntry, CAP_DEFAULT } from '../domain/pain.js';
import { MACHINE_IDS } from '../data/machines.js';
import { DAY_TYPES } from '../data/splits.js';
import { LOAD_REF } from '../data/exload.js';
import { normEquip } from '../domain/loads.js';
import { clampMinutes } from '../domain/prescribe.js';
import { emptyMissed } from '../domain/missed.js';

const KEY = 'spotter.main';
export const LEGACY_KEY = 'spotter.v1';
export const CURRENT = 9;
const BACKUP = 'spotter.backup.';
const MIGRATED = 'spotter.migrated';
const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

export function randomCode(n) {
  const bytes = crypto.getRandomValues(new Uint8Array(n));
  return Array.from(bytes, b => ALPHABET[b % ALPHABET.length]).join('');
}

export const fresh = () => ({
  v: CURRENT,
  uid: 'SP-' + randomCode(4),
  secret: randomCode(8),
  createdAt: new Date().toISOString(),
  nick: '',
  ref: null,
  profile: null,        // quiz answers: { goal, level, location, days, injuries, equipment, gender }
  settings: { days: null, split: null, restSec: 90, restMode: 'auto', minutes: null, location: null, weekdays: null, reminderTime: '18:00', painCap: CAP_DEFAULT }, // minutes: session length 20–150 (null = not set); restMode: 'auto' = rest by exercise class, 'fixed' = restSec for every set; painCap: pain level (1–5) up to which a flagged region stays «обережно»; weekdays: ISO 1–7 (Mon=1) or null = not chosen; reminderTime: «HH:MM» for the .ics
  rotation: 0,          // index into the split's day list
  painful: {},          // exId -> ISO date it was tagged painful (skipped in future plans)
  disliked: {},         // exId -> ISO date the user removed it ("don't want")
  subs: {},             // exId -> exId: «Завжди Y замість X» (editable in settings)
  swapCounts: {},       // 'from>to' -> { n, wid }: swaps seen across workouts
  prefs: {},            // muscle -> preferred exId (ranked first when available)
  lastWeights: {},      // exId -> { w, r, date }
  planEdits: {},        // dayTypeId -> { add: [exId], remove: [exId], sets: { exId: { sets, reps } } } (manual edits)
  dismissed: {},        // one-off hints the user closed: { gymCard: true, genderAsked: true }
  model: { pain: {}, returns: {}, equip: normEquip(null), seed: {}, meso: { start: null } }, // engine v2: pain[region] = zone entry (domain/pain.js); returns[exId] = { region, at, used } (return path); equip = bar/plates/dumbbells/stack/body weight (domain/loads.js); seed[exId] = { w, r, stale, t } remembered working weight
  gym: null,            // "my gym" machine ids: null = everything available, else array of ids
  missed: emptyMissed(), // missed sessions (domain/missed.js): log of the user's choices, a pending carry (merge into a day / move to a date), what was already asked
  history: [],          // saved workouts, newest last
  active: null,         // workout in progress
  queue: [],            // events not yet delivered
  lastWhere: 'gym',
  theme: 'system',
});

const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});

const strs = a => (Array.isArray(a) ? [...new Set(a.filter(x => typeof x === 'string' && x))] : []);
export const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const posInt = n => (Number.isInteger(n) && n > 0 && n < 100 ? n : null);

// v1 → v2: equipment, rest timer, training location, prefs. v2 → v3: optional profile.gender (null = not given).
// v3 → v4: settings.weekdays (ISO 1–7 or null), planEdits (per day-type manual edits), gym (null or id list).
// v4 → v5: model.pain (one entry per flagged region, starts at «caution»), model.returns, settings.painCap (default 3). Old data is untouched.
// v5 → v6: model.equip (equipment config + optional body weight) and model.seed (remembered working weights from the quiz). e1RM is derived from history, never stored.
// v6 → v7: settings.minutes (free session length, 20–150, null = not set) and settings.restMode ('auto' = rest by exercise class; an old restSec other than 90 was a choice, so it stays 'fixed'). profile.goal may now be 'strength'.
// v7 → v8: model.meso = { start: ISO date | null }, the start of the «Сила» 4-week wave (week = whole weeks since start, mod 4; restarts after a break of 8+ weeks). Progression itself is derived from history, never stored.
// v8 → v9: missed = { log: [{ dayType, date, n, choice, at }], carry: null | { kind: 'merge' | 'move', dayType, variant, at | date, into? }, handled: { through: 'YYYY-MM-DD' | null, wid } }: the answer to «Пропущено…», remembered for that occurrence.
// Also (still v4, fields only added with defaults): settings.reminderTime «HH:MM» (default 18:00), dismissed.gymCard. Idempotent.
export function migrate(st) {
  const fromV = Number.isInteger(st.v) ? st.v : 0;
  if (fromV > CURRENT) return st; // written by a newer version: never lower the version or drop what this code does not know (load() keeps such a state read-only)
  st.v = CURRENT;
  st.settings = { days: null, split: null, restSec: 90, location: null, weekdays: null, reminderTime: '18:00', ...obj(st.settings) };
  st.settings.minutes = clampMinutes(st.settings.minutes);
  if (typeof st.settings.reminderTime !== 'string' || !TIME_RE.test(st.settings.reminderTime)) st.settings.reminderTime = '18:00';
  st.dismissed = Object.fromEntries(Object.entries(obj(st.dismissed)).filter(([k, v]) => (k === 'gymCard' || k === 'genderAsked') && v === true));
  const wd = st.settings.weekdays;
  st.settings.weekdays = Array.isArray(wd) ? [...new Set(wd.filter(d => Number.isInteger(d) && d >= 1 && d <= 7))].sort((a, b) => a - b) : null;
  if (st.settings.weekdays && !st.settings.weekdays.length) st.settings.weekdays = null;
  st.planEdits = Object.fromEntries(Object.entries(obj(st.planEdits)).map(([dt, e]) => {
    e = obj(e);
    const sets = Object.fromEntries(Object.entries(obj(e.sets)).map(([id, v]) => [id, { sets: posInt(obj(v).sets), reps: posInt(obj(v).reps) }])
      .filter(([, v]) => v.sets || v.reps).map(([id, v]) => [id, Object.fromEntries(Object.entries(v).filter(([, x]) => x))]));
    return [dt, { add: strs(e.add), remove: strs(e.remove), sets }];
  }));
  st.gym = Array.isArray(st.gym) ? strs(st.gym).filter(id => MACHINE_IDS.includes(id)) : null;
  if (st.gym && !st.gym.length) st.gym = null; // empty = never set; an all-ticked array is a real choice and is kept
  if (!REST_OPTIONS.includes(st.settings.restSec)) st.settings.restSec = 90;
  if (st.settings.restMode !== 'auto' && st.settings.restMode !== 'fixed') st.settings.restMode = fromV < 7 && st.settings.restSec !== 90 ? 'fixed' : 'auto';
  st.settings.painCap = clampCap(st.settings.painCap);
  st.painful = obj(st.painful); st.disliked = obj(st.disliked); st.prefs = obj(st.prefs);
  st.subs = obj(st.subs); st.swapCounts = obj(st.swapCounts);
  st.lastWeights = obj(st.lastWeights);
  if (!Array.isArray(st.history)) st.history = [];
  if (!Array.isArray(st.queue)) st.queue = [];
  migrateModel(st);
  migrateMissed(st);
  if (st.profile) {
    const p = st.profile;
    if (!Array.isArray(p.injuries)) p.injuries = [];
    if (p.gender !== 'male' && p.gender !== 'female') p.gender = null;
    if (!Array.isArray(p.equipment)) p.equipment = defaultEquipment(p.location);
    p.equipment = p.equipment.filter(x => EQUIPMENT_IDS.includes(x));
    if (!st.settings.location) st.settings.location = p.location;
    if (!st.settings.days) st.settings.days = p.days;
  }
  return st;
}

const DKEY = /^\d{4}-\d\d-\d\d$/;
const CHOICES = ['A', 'B', 'C', 'D', 'F'];
function migrateMissed(st) {
  const m = obj(st.missed), base = emptyMissed();
  const log = (Array.isArray(m.log) ? m.log : []).map(obj).filter(e => typeof e.dayType === 'string' && DKEY.test(e.date) && CHOICES.includes(e.choice))
    .map(e => ({ dayType: e.dayType, date: e.date, n: Number.isInteger(e.n) && e.n > 0 && e.n < 10 ? e.n : 1, choice: e.choice, at: isoOr(e.at, new Date(0).toISOString()) })).slice(-30);
  const c = obj(m.carry);
  const okType = typeof c.dayType === 'string' && c.dayType in DAY_TYPES;
  const variant = Number.isInteger(c.variant) && c.variant >= 0 && c.variant < 6 ? c.variant : 0;
  let carry = null;
  if (okType && c.kind === 'merge' && Number.isInteger(c.at) && c.at >= 0 && typeof c.into === 'string' && c.into in DAY_TYPES) carry = { kind: 'merge', dayType: c.dayType, variant, at: c.at, into: c.into };
  if (okType && c.kind === 'move' && DKEY.test(c.date)) carry = { kind: 'move', dayType: c.dayType, variant, date: c.date };
  const h = obj(m.handled);
  st.missed = { ...base, log, carry, handled: { through: DKEY.test(h.through) ? h.through : null, wid: typeof h.wid === 'string' ? h.wid : null } };
}

// Pain model: one entry per flagged region (profile.injuries is the source of truth; entries of regions no longer flagged are dropped).
const ZONE_SET = ['caution', 'amber', 'red'];
const isoOr = (v, d) => (typeof v === 'string' && !Number.isNaN(Date.parse(v)) ? v : d);
const cnt = v => (Number.isInteger(v) && v >= 0 && v < 1000 ? v : 0);
function migrateModel(st) {
  const m = obj(st.model);
  const regions = AREAS.map(a => a.id);
  const flagged = Array.isArray(st.profile?.injuries) ? [...new Set(st.profile.injuries.filter(r => regions.includes(r)))] : [];
  const now = new Date().toISOString();
  const pain = {};
  for (const r of flagged) {
    const e = obj(obj(m.pain)[r]);
    const base = newEntry(isoOr(e.since, now));
    pain[r] = { zone: ZONE_SET.includes(e.zone) ? e.zone : 'caution', level: Number.isInteger(e.level) && e.level >= 0 && e.level <= 10 ? e.level : null,
      since: base.since, lastChange: isoOr(e.lastChange, base.since), clearStreak: cnt(e.clearStreak), worseStreak: cnt(e.worseStreak),
      snoozeAt: Number.isInteger(e.snoozeAt) && e.snoozeAt >= 0 ? e.snoozeAt : null, ...(typeof e.readAt === 'string' && !Number.isNaN(Date.parse(e.readAt)) ? { readAt: e.readAt } : {}) };
  }
  const returns = {};
  for (const [id, v] of Object.entries(obj(m.returns))) {
    const o = obj(v);
    if (id in EXMETA && regions.includes(o.region)) returns[id] = { region: o.region, at: isoOr(o.at, now), used: o.used === true };
  }
  const seed = {};
  for (const [id, v] of Object.entries(obj(m.seed))) {
    const o = obj(v), w = Number(o.w), r = Number(o.r);
    if (id in LOAD_REF && w > 0 && w <= 500 && Number.isInteger(r) && r >= 1 && r <= 30) seed[id] = { w, r, stale: o.stale === true, t: isoOr(o.t, now) };
  }
  const ms = obj(m.meso);
  const meso = { start: typeof ms.start === 'string' && !Number.isNaN(Date.parse(ms.start)) ? ms.start : null };
  st.model = { pain, returns, equip: normEquip(m.equip), seed, meso };
}

let cache = null;
let lock = null;          // null | { kind: 'corrupt' | 'newer' | 'stale', ... }: while set, nothing is written to the stored state
let rescueRaw = null;     // the raw text that could not be read, kept in memory too in case even the backup write fails
let saveFailed = false;
const listeners = new Set();
const note = () => listeners.forEach(f => { try { f(status()); } catch {} });

export const status = () => ({ mode: lock ? lock.kind : 'ok', v: lock?.v ?? null, saveFailed, error: lock?.error || '', readOnly: !!lock });
export function onStatus(fn) { listeners.add(fn); return () => listeners.delete(fn); }
export const rescueText = () => rescueRaw;

const bkKeys = () => { const out = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith(BACKUP)) out.push(k); } } catch {} return out.sort(); };
// Backups are named spotter.backup.<kind>.<timestamp>:
//   pre = before a version change (keep 1) · rescue = replaced by an import / start-from-zero (keep 3)
//   unread = text that could not be read or came from a newer version (never auto-pruned, never evicted to make room)
//   erase = the single last copy taken by «Почати спочатку» (keep 1, removable from Settings, never restored automatically)
const KEEP = { pre: 1, rescue: 3, erase: 1, unread: Infinity };
const EVICT = ['pre', 'rescue'];   // may be dropped (oldest first) to make room for the state itself
const kindOf = k => k.slice(BACKUP.length).split('.')[0];
function freeSpace() {
  for (const kind of EVICT) { const k = bkKeys().filter(x => kindOf(x) === kind)[0]; if (k) { try { localStorage.removeItem(k); return true; } catch {} } }
  return false;
}
export function backupRaw(raw, kind) {
  if (typeof raw !== 'string' || !raw) return false;
  const keep = KEEP[kind] ?? 3;
  const mine = () => bkKeys().filter(k => kindOf(k) === kind);
  try { if (mine().some(k => localStorage.getItem(k) === raw)) return true; } catch { return false; }
  const key = `${BACKUP}${kind}.${new Date().toISOString().replace(/\D/g, '')}${Math.random().toString(36).slice(2, 5)}`;
  for (let i = 0; ; i++) {
    try { localStorage.setItem(key, raw); break; } catch { if (i > 6 || !freeSpace()) return false; }
  }
  if (Number.isFinite(keep)) mine().slice(0, -keep).forEach(k => { try { localStorage.removeItem(k); } catch {} });
  return true;
}
export const backups = () => bkKeys().map(k => ({ key: k, kind: kindOf(k), at: k.slice(BACKUP.length).split('.')[1] })).sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));
export const eraseBackup = () => backups().find(b => b.kind === 'erase') || null;
export function removeEraseBackup() { try { bkKeys().filter(k => kindOf(k) === 'erase').forEach(k => localStorage.removeItem(k)); } catch {} }
export function backupText(key) { try { return localStorage.getItem(key); } catch { return null; } }

export function load() {
  if (cache) return cache;
  let raw = null, from = KEY;
  try {
    raw = localStorage.getItem(KEY);
    // Existing install from before the key change: copy once, never move, and never again (after an erase the old copy must not come back).
    if (raw == null && localStorage.getItem(MIGRATED) == null) { raw = localStorage.getItem(LEGACY_KEY); from = LEGACY_KEY; }
    else if (raw != null && localStorage.getItem(MIGRATED) == null) localStorage.setItem(MIGRATED, '1');
  } catch { /* storage blocked: run from memory, save() reports it */ }
  if (raw == null) { cache = fresh(); return cache; }
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('not-an-object');
    const fromV = Number.isInteger(parsed.v) ? parsed.v : 0;
    if (fromV > CURRENT) { // newer version wrote this: show it, write nothing
      backupRaw(raw, 'unread');
      lock = { kind: 'newer', v: fromV };
      cache = { ...fresh(), ...parsed };
      return cache;
    }
    if (fromV < CURRENT || from === LEGACY_KEY) backupRaw(raw, 'pre');
    cache = migrate({ ...fresh(), ...parsed });
    if (from === LEGACY_KEY && save()) { try { localStorage.setItem(MIGRATED, '1'); } catch {} }
  } catch (e) {
    // Unreadable or the migration threw: keep the raw text, never write over it, let the user decide (recovery screen).
    rescueRaw = raw;
    backupRaw(raw, 'unread');
    lock = { kind: 'corrupt', error: String(e && e.message || e) };
    cache = fresh();
  }
  return cache;
}

// Returns true when the state reached storage. A failure is remembered (status().saveFailed) and shown by the page.
export function save() {
  if (lock) return false;
  let text;
  try { text = JSON.stringify(cache); } catch { text = null; }
  // Quota: our own backups are the first thing to give way (pre, then rescue, oldest first; never unreadable data, never the A4 key).
  for (let i = 0; text != null && i < 8; i++) {
    try {
      localStorage.setItem(KEY, text);
      if (saveFailed) { saveFailed = false; note(); }
      return true;
    } catch { if (!freeSpace()) break; }
  }
  if (!saveFailed) { saveFailed = true; note(); }
  return false;
}

// Explicit user action only (import, «Почати заново» on the recovery screen): the previous stored text is backed up first.
export function replace(next) {
  let before = null; try { before = localStorage.getItem(KEY) ?? localStorage.getItem(LEGACY_KEY); } catch {}
  if (!rescueRaw) backupRaw(before, 'rescue');   // an unreadable text is already in its own 'unread' copy
  const had = lock; lock = null; rescueRaw = null;
  cache = migrate({ ...fresh(), ...next });
  if (!save() && had) lock = had;
  note();
  return cache;
}

// Another tab or window wrote the state: this tab's copy may be stale, so it must not save over it.
// Writes that only change the analytics queue are not meaningful (every tap in another window makes one).
const meaningful = t => { try { const { queue, ...r } = JSON.parse(t); return JSON.stringify(r); } catch { return null; } };
if (typeof addEventListener === 'function' && typeof document !== 'undefined') {
  addEventListener('storage', e => {
    if ((e.storageArea && e.storageArea !== localStorage) || (e.key !== null && e.key !== KEY) || lock) return;
    if (e.key === KEY && e.oldValue != null && e.newValue != null) { const a = meaningful(e.oldValue); if (a != null && a === meaningful(e.newValue)) return; }
    lock = { kind: 'stale' }; note();
  });
}

// Unlocks a stale window: re-read what the other window saved and carry this window's unsaved in-progress workout over,
// unless it was already finished there (it is in history) or another workout is active there (then ours goes to a backup).
export function resolveStale() {
  if (lock?.kind !== 'stale') return cache;
  const mine = cache?.active || null;
  cache = null; lock = null;
  const s = load();
  if (lock || !mine) { note(); return s; }
  if ((s.history || []).some(r => r.wid === mine.wid)) { note(); return s; }
  if (!s.active || s.active.wid === mine.wid) { s.active = mine; save(); }
  else backupRaw(JSON.stringify(mine), 'rescue');
  note();
  return s;
}

export function reset() {
  // «Почати спочатку» is a confirmed erase. One last copy stays under a clear name («erase», removable in Settings, never restored by itself);
  // everything else of ours goes. The legacy key belongs to /a4/ and stays; MIGRATED makes sure it is never imported again.
  let before = null; try { before = localStorage.getItem(KEY); localStorage.setItem(MIGRATED, '1'); } catch {}
  try { bkKeys().forEach(k => localStorage.removeItem(k)); } catch {}
  if (before && !lock) backupRaw(before, 'erase');
  try { localStorage.removeItem(KEY); } catch {}
  lock = null; rescueRaw = null;
  cache = fresh();
  save();
  note();
  return cache;
}

let asked = false;
// Ask the browser not to evict the history (Safari's 7-day rule, low-storage cleanup). Once per page, after something worth keeping exists.
export function requestPersist() {
  try { if (asked || typeof navigator.storage?.persist !== 'function') return; asked = true; navigator.storage.persist(); } catch {}
}

// Snapshot for server backup: everything except the outgoing queue, the secret and profile.gender
// (the server keeps only its SHA-256; restore() re-attaches the secret the user typed).
export function snapshot() {
  const { queue, secret, ...rest } = cache;
  // Gender is optional, display-only and stays on this device: never part of the backup.
  if (rest.profile) { const { gender, ...profile } = rest.profile; rest.profile = profile; }
  // Body weight is personal and optional: like gender it never leaves the device.
  if (rest.model?.equip) rest.model = { ...rest.model, equip: { ...rest.model.equip, bw: null } };
  return rest;
}
