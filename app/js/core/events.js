import { CONFIG } from './config.js';
import { load, save, snapshot } from './state.js';

const MAX_QUEUE = 2000;
let flushing = false;

export function track(type, props = {}) {
  const s = load();
  s.queue.push({
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2),
    uid: s.uid,
    ts: new Date().toISOString(),
    type,
    props,
    v: 1,
    tz: Intl.DateTimeFormat().resolvedOptions().timeZone || '',
  });
  if (s.queue.length > MAX_QUEUE) s.queue.splice(0, s.queue.length - MAX_QUEUE);
  save();
  queueMicrotask(flush);
}

// Test traffic (local dev server, unit tests, Playwright) is queued like any other but never leaves the device.
const LOCAL_HOSTS = ['', 'localhost', '127.0.0.1', '::1', '[::1]'];
export function sendAllowed(env) {
  const host = env ? env.hostname : (typeof location !== 'undefined' ? location.hostname : '');
  const driven = env ? env.webdriver : (typeof navigator !== 'undefined' && navigator.webdriver);
  return !LOCAL_HOSTS.includes(String(host || '').toLowerCase()) && driven !== true;
}

function body(events, withBackup) {
  const s = load();
  const payload = { events };
  if (withBackup && s.profile) payload.backup = { uid: s.uid, secret: s.secret, state: snapshot() };
  return JSON.stringify(payload);
}

// text/plain keeps the request "simple", so Apps Script needs no CORS preflight.
export async function flush({ backup = false } = {}) {
  const s = load();
  if (!CONFIG.endpoint || !sendAllowed() || flushing || !navigator.onLine) return false;
  if (!s.queue.length && !backup) return true;
  flushing = true;
  const batch = s.queue.slice(0, 200);
  try {
    const res = await fetch(CONFIG.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: body(batch, backup),
    });
    if (!res.ok) throw new Error(res.status);
    // Apps Script always answers 200; a real failure (busy, rate_limited, bad_json) is ok:false in the body.
    const reply = await res.json().catch(() => null);
    if (!reply || reply.ok !== true) throw new Error(reply && reply.error || 'bad-reply');
    const sent = new Set(batch.map(e => e.id));
    s.queue = s.queue.filter(e => !sent.has(e.id));
    save();
    return true;
  } catch {
    return false;
  } finally {
    flushing = false;
  }
}

// Last-chance delivery when the app goes to the background.
export function beacon() {
  const s = load();
  if (!CONFIG.endpoint || !sendAllowed() || !s.queue.length || !navigator.sendBeacon) return;
  const batch = s.queue.slice(0, 200);
  const ok = navigator.sendBeacon(CONFIG.endpoint, new Blob([body(batch, true)], { type: 'text/plain;charset=utf-8' }));
  if (ok) {
    const sent = new Set(batch.map(e => e.id));
    s.queue = s.queue.filter(e => !sent.has(e.id));
    save();
  }
}

export async function restore(uid, secret) {
  if (!CONFIG.endpoint) throw new Error('no-endpoint');
  const url = `${CONFIG.endpoint}?action=restore&uid=${encodeURIComponent(uid)}&secret=${encodeURIComponent(secret)}`;
  const res = await fetch(url);
  const data = await res.json();
  if (!data || !data.state || typeof data.state !== 'object' || Array.isArray(data.state)) throw new Error('not-found');
  // The backup never contains the secret, so put back the pair the user just proved they hold.
  return { ...data.state, uid, secret };
}

if (typeof addEventListener === 'function') addEventListener('online', () => flush());
