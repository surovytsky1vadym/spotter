// Single JSON object in localStorage 'spotter.v1' (key kept so v1 installs migrate in place).
import { defaultEquipment, EQUIPMENT_IDS, REST_OPTIONS } from '../data/labels.js';
import { MACHINE_IDS } from '../data/machines.js';

const KEY = 'spotter.v1';
const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

export function randomCode(n) {
  const bytes = crypto.getRandomValues(new Uint8Array(n));
  return Array.from(bytes, b => ALPHABET[b % ALPHABET.length]).join('');
}

export const fresh = () => ({
  v: 4,
  uid: 'SP-' + randomCode(4),
  secret: randomCode(8),
  createdAt: new Date().toISOString(),
  nick: '',
  ref: null,
  profile: null,        // quiz answers: { goal, level, location, days, injuries, equipment, gender }
  settings: { days: null, split: null, restSec: 90, location: null, weekdays: null, reminderTime: '18:00' }, // weekdays: ISO 1–7 (Mon=1) or null = not chosen; reminderTime: «HH:MM» for the .ics
  rotation: 0,          // index into the split's day list
  painful: {},          // exId -> ISO date it was tagged painful (skipped in future plans)
  disliked: {},         // exId -> ISO date the user removed it ("don't want")
  subs: {},             // exId -> exId: «Завжди Y замість X» (editable in settings)
  swapCounts: {},       // 'from>to' -> { n, wid }: swaps seen across workouts
  prefs: {},            // muscle -> preferred exId (ranked first when available)
  lastWeights: {},      // exId -> { w, r, date }
  planEdits: {},        // dayTypeId -> { add: [exId], remove: [exId], sets: { exId: { sets, reps } } } (manual edits)
  dismissed: {},        // one-off hints the user closed: { gymCard: true }
  gym: null,            // "my gym" machine ids: null = everything available, else array of ids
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
// Also (still v4, fields only added with defaults): settings.reminderTime «HH:MM» (default 18:00), dismissed.gymCard. Idempotent.
export function migrate(st) {
  st.v = 4;
  st.settings = { days: null, split: null, restSec: 90, location: null, weekdays: null, reminderTime: '18:00', ...obj(st.settings) };
  if (typeof st.settings.reminderTime !== 'string' || !TIME_RE.test(st.settings.reminderTime)) st.settings.reminderTime = '18:00';
  st.dismissed = Object.fromEntries(Object.entries(obj(st.dismissed)).filter(([k, v]) => k === 'gymCard' && v === true));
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
  if (st.gym && (!st.gym.length || MACHINE_IDS.every(id => st.gym.includes(id)))) st.gym = null; // empty or every machine = «усе доступне»
  if (!REST_OPTIONS.includes(st.settings.restSec)) st.settings.restSec = 90;
  st.painful = obj(st.painful); st.disliked = obj(st.disliked); st.prefs = obj(st.prefs);
  st.subs = obj(st.subs); st.swapCounts = obj(st.swapCounts);
  st.lastWeights = obj(st.lastWeights);
  if (!Array.isArray(st.history)) st.history = [];
  if (!Array.isArray(st.queue)) st.queue = [];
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

let cache = null;

export function load() {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    cache = migrate(raw ? { ...fresh(), ...JSON.parse(raw) } : fresh());
  } catch {
    cache = fresh();
  }
  return cache;
}

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch { /* storage full or blocked */ }
}

export function replace(next) {
  cache = migrate({ ...fresh(), ...next });
  save();
  return cache;
}

export function reset() {
  try { localStorage.removeItem(KEY); } catch {}
  cache = fresh();
  save();
  return cache;
}

// Snapshot for server backup: everything except the outgoing queue, the secret and profile.gender
// (the server keeps only its SHA-256; restore() re-attaches the secret the user typed).
export function snapshot() {
  const { queue, secret, ...rest } = cache;
  // Gender is optional, display-only and stays on this device: never part of the backup.
  if (rest.profile) { const { gender, ...profile } = rest.profile; rest.profile = profile; }
  return rest;
}
