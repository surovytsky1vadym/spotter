const KEY = 'spotter.v1';
const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

export function randomCode(n) {
  const bytes = crypto.getRandomValues(new Uint8Array(n));
  return Array.from(bytes, b => ALPHABET[b % ALPHABET.length]).join('');
}

export const fresh = () => ({
  v: 1,
  uid: 'SP-' + randomCode(4),
  secret: randomCode(8),
  createdAt: new Date().toISOString(),
  nick: '',
  ref: null,
  profile: null,        // quiz answers: { goal, level, location, days, injuries } — set once
  settings: { days: null, split: null },
  rotation: 0,          // index into the split's day list
  painful: {},          // exId -> ISO date it was tagged painful (skipped in future plans)
  lastWeights: {},      // exId -> { w, r, date }
  history: [],          // saved workouts, newest last
  active: null,         // workout in progress
  queue: [],            // events not yet delivered
  disliked: {},         // exId -> ISO date the user swapped it out with "don't want"
  lastWhere: 'gym',
  theme: 'system',
});

let cache = null;

export function load() {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    cache = raw ? { ...fresh(), ...JSON.parse(raw) } : fresh();
  } catch {
    cache = fresh();
  }
  return cache;
}

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch { /* storage full or blocked */ }
}

export function replace(next) {
  cache = { ...fresh(), ...next };
  save();
  return cache;
}

export function reset() {
  try { localStorage.removeItem(KEY); } catch {}
  cache = fresh();
  save();
  return cache;
}

// Snapshot for server backup: everything except the outgoing queue and the secret
// (the server keeps only its SHA-256; restore() re-attaches the secret the user typed).
export function snapshot() {
  const { queue, secret, ...rest } = cache;
  return rest;
}
