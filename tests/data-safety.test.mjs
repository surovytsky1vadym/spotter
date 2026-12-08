// Batch DS: no code path may destroy or downgrade stored history. Each scenario loads a fresh copy of state.js against a fake localStorage.
import test from 'node:test';
import assert from 'node:assert/strict';

let store = {}, failWrites = false, onStorage = null;
globalThis.localStorage = {
  getItem: k => (k in store ? store[k] : null),
  setItem: (k, v) => { if (failWrites) throw new Error('QuotaExceededError'); store[k] = String(v); },
  removeItem: k => { delete store[k]; },
  key: i => Object.keys(store)[i] ?? null,
  get length() { return Object.keys(store).length; },
};
globalThis.document = { addEventListener() {}, visibilityState: 'visible' };
globalThis.addEventListener = (t, f) => { if (t === 'storage') onStorage = f; };
globalThis.matchMedia = () => ({ matches: false, addEventListener() {}, addListener() {} });
let n = 0;
const boot = async () => { onStorage = null; return import(`../app/js/core/state.js?ds=${n++}`); };
const reset = () => { store = {}; failWrites = false; };
const KEY = 'spotter.main', OLD = 'spotter.v1';
const backups = () => Object.entries(store).filter(([k]) => k.startsWith('spotter.backup.'));
const goodState = async (st, over = {}) => ({ ...st.fresh(), history: [{ wid: 'keep-me', date: '2026-11-20T10:00:00Z', dayType: 'push', exercises: [] }], ...over });

test('DS1: unparsable JSON is kept raw, backed up, never overwritten; the app stays read-only', async () => {
  reset();
  const raw = '{"v":9,"history":[{"wid":"keep-me"';
  store[KEY] = raw;
  const st = await boot();
  st.load();
  assert.equal(st.status().mode, 'corrupt');
  assert.equal(st.save(), false);
  assert.equal(store[KEY], raw, 'stored text untouched after save()');
  assert.ok(backups().some(([, v]) => v === raw), 'raw copy in a backup key');
  assert.equal(st.rescueText(), raw);
});

test('DS1: a migration that throws (profile is a string) keeps every workout', async () => {
  reset();
  const probe = JSON.stringify({ v: 9, profile: 'x', history: [{ wid: 'keep-me' }] });
  store[KEY] = probe;
  const st = await boot();
  st.load(); st.save();
  assert.equal(st.status().mode, 'corrupt');
  assert.equal(store[KEY], probe);
  assert.ok(Object.values(store).some(v => v.includes('keep-me') && v !== undefined));
  assert.ok(backups().length >= 1);
});

test('DS1: JSON that is not an object (array, null, number) is treated as unreadable, not as an empty state', async () => {
  for (const raw of ['[1,2]', 'null', '42']) {
    reset(); store[KEY] = raw;
    const st = await boot(); st.load(); st.save();
    assert.equal(st.status().mode, 'corrupt', raw);
    assert.equal(store[KEY], raw);
  }
});

test('DS1: explicit «start fresh» (replace) first backs up the unreadable text, then unlocks saving', async () => {
  reset();
  const raw = 'garbage';
  store[KEY] = raw;
  const st = await boot(); st.load();
  st.replace({});
  assert.equal(st.status().mode, 'ok');
  assert.ok(backups().some(([, v]) => v === raw));
  assert.equal(JSON.parse(store[KEY]).v, st.CURRENT);
});

test('DS1: a normal upgrade (older version) takes one pre-migration backup and keeps all data', async () => {
  reset();
  const base = await boot();
  const old = { ...(await goodState(base)), v: 4 };
  store[KEY] = JSON.stringify(old);
  const st = await boot(); const s = st.load(); st.save();
  assert.equal(s.v, 9); assert.equal(s.history.length, 1);
  assert.ok(backups().some(([k, v]) => k.startsWith('spotter.backup.pre.') && JSON.parse(v).v === 4));
});

test('DS3: state from a newer version is not rewritten, not lowered, not saved over; unknown fields stay', async () => {
  reset();
  const base = await boot();
  const future = { ...(await goodState(base)), v: 10, model: { ...base.fresh().model, newThing: { a: 1 } }, dismissed: { tour: true }, missed: { log: [], carry: { kind: 'swap', dayType: 'push' }, handled: {} } };
  const raw = JSON.stringify(future);
  store[KEY] = raw;
  const st = await boot(); const s = st.load();
  assert.equal(st.status().mode, 'newer');
  assert.equal(st.save(), false);
  assert.equal(store[KEY], raw, 'stored text byte-identical');
  assert.equal(s.history.length, 1);
  const m = st.migrate(JSON.parse(raw));
  assert.equal(m.v, 10); assert.deepEqual(m.model.newThing, { a: 1 }); assert.deepEqual(m.dismissed, { tour: true }); assert.equal(m.missed.carry.kind, 'swap');
});

test('DS2: an /a4/-style v1 state under the shared key never touches the main app\'s history, and the main app never writes the shared key', async () => {
  reset();
  const base = await boot();
  const main = await goodState(base);
  store[KEY] = JSON.stringify(main);
  const st = await boot(); st.load(); st.save();
  // the frozen A4 / tester build overwrites its (shared) key and later wipes it
  store[OLD] = JSON.stringify({ v: 1, uid: 'SP-A4A4', profile: { goal: 'gain', level: 'beginner', location: 'gym', days: 3 }, history: [] });
  st.save();
  assert.equal(JSON.parse(store[KEY]).history[0].wid, 'keep-me');
  delete store[OLD];
  st.save();
  assert.equal(JSON.parse(store[KEY]).history[0].wid, 'keep-me');
  // a fresh start of the main app: the main key wins over the legacy one
  store[OLD] = JSON.stringify({ v: 1, history: [{ wid: 'a4-only' }] });
  const st2 = await boot(); const s2 = st2.load();
  assert.equal(s2.history[0].wid, 'keep-me');
  // and «reset» in the main app leaves the A4 key alone
  st2.reset();
  assert.ok(OLD in store);
  assert.equal(JSON.parse(store[OLD]).history[0].wid, 'a4-only');
});

test('DS2: an existing install on spotter.v1 is carried over once (copy, legacy key byte-identical)', async () => {
  reset();
  const base = await boot();
  const legacy = JSON.stringify({ ...(await goodState(base)), v: 8 });
  store[OLD] = legacy;
  const st = await boot(); const s = st.load();
  assert.equal(s.history[0].wid, 'keep-me'); assert.equal(s.v, 9);
  assert.equal(store[OLD], legacy, 'legacy untouched');
  assert.equal(JSON.parse(store[KEY]).history[0].wid, 'keep-me', 'copied to the main key');
});

test('DS2: a corrupt legacy blob is also kept and not written over', async () => {
  reset(); store[OLD] = 'broken{';
  const st = await boot(); st.load(); st.save();
  assert.equal(st.status().mode, 'corrupt');
  assert.equal(store[OLD], 'broken{'); assert.ok(!(KEY in store));
});

test('DS4: save() reports a refused write, the status says so, and it recovers', async () => {
  reset();
  const st = await boot(); st.load();
  assert.equal(st.save(), true);
  const seen = []; st.onStatus(x => seen.push(x.saveFailed));
  failWrites = true;
  assert.equal(st.save(), false);
  assert.equal(st.status().saveFailed, true);
  failWrites = false;
  assert.equal(st.save(), true);
  assert.equal(st.status().saveFailed, false);
  assert.deepEqual(seen, [true, false]);
});

test('DS4: the analytics queue is capped at 200 while there is no endpoint', async () => {
  reset();
  const st = await import('../app/js/core/state.js'); const s = st.load();
  const ev = await import('../app/js/core/events.js');
  for (let i = 0; i < 2000; i++) s.queue.push({ id: String(i), type: 'x' });
  ev.track('app_open');
  assert.equal(s.queue.length, ev.OFFLINE_QUEUE);
  assert.equal(s.queue.at(-1).type, 'app_open');
});

test('DS4: a failed commitWorkout puts everything back: the workout stays active, history and rotation untouched', async () => {
  reset();
  const state = await import('../app/js/core/state.js');
  const session = await import('../app/js/core/session.js');
  const { SPLITS } = await import('../app/js/data/splits.js');
  const base = state.fresh();
  base.profile = { goal: 'muscle', level: 'intermediate', location: 'gym', injuries: [], equipment: [] };
  base.settings.split = SPLITS[0].id;
  state.replace(base);
  const w = session.startWorkout({ sleep: 8, energy: 4, pains: [], where: 'gym' });
  w.exercises[0].log[0].done = true; w.exercises[0].log[0].w = '40'; w.exercises[0].log[0].r = '8';
  const rotation = state.load().rotation;
  failWrites = true;
  assert.equal(session.commitWorkout(), null);
  const s = state.load();
  assert.equal(s.active, w); assert.equal(s.history.length, 0); assert.equal(s.rotation, rotation);
  assert.ok(w.exercises.slice(1).every(x => !x.skipped), 'untouched slots are not left marked skipped');
  failWrites = false;
  const rec = session.commitWorkout();
  assert.ok(rec && state.load().history.length === 1 && state.load().active === null);
});

test('DS4: backup file: round trip, bad files are refused with a reason', async () => {
  reset();
  const state = await import('../app/js/core/state.js');
  const { parseBackup, exportText } = await import('../app/js/core/backup.js');
  const s = state.fresh(); s.profile = { goal: 'muscle', level: 'beginner', location: 'gym', injuries: [], equipment: [] };
  s.history = [{ wid: 'A', date: '2026-11-20T10:00:00Z', dayType: 'push', exercises: [{ id: 'bench_press', sets: [{ w: 40, r: 8 }] }] }, { wid: 'broken', dayType: 'nope', exercises: [] }];
  state.replace(s);
  const p = parseBackup(exportText(state.load()));
  assert.equal(p.ok, true); assert.equal(p.workouts, 1); assert.equal(p.dropped, 1);
  assert.equal(parseBackup('not json').error, 'json');
  assert.equal(parseBackup('{"data":{"x":1}}').error, 'shape');
  assert.equal(parseBackup(JSON.stringify({ data: { v: 99, history: [] } })).error, 'newer');
  assert.equal(parseBackup(JSON.stringify({ data: { history: [] } })).error, 'empty');
});

test('DS4: importing replaces the state only through replace(), which backs the old one up first', async () => {
  reset();
  const st = await boot(); const s = st.load(); s.history.push({ wid: 'old-one' }); st.save();
  st.replace({ history: [] });
  assert.equal(st.load().history.length, 0);
  assert.ok(backups().some(([, v]) => v.includes('old-one')));
});

test('DS6: another window wrote the state: this tab goes read-only and does not save over it', async () => {
  reset();
  const st = await boot(); const s = st.load(); st.save();
  assert.ok(onStorage, 'storage listener registered');
  store[KEY] = JSON.stringify({ ...s, history: [{ wid: 'from-other-tab' }] });
  onStorage({ key: KEY, storageArea: localStorage });
  assert.equal(st.status().mode, 'stale');
  s.history.length = 0;
  assert.equal(st.save(), false);
  assert.equal(JSON.parse(store[KEY]).history[0].wid, 'from-other-tab');
  onStorage({ key: 'something.else', storageArea: localStorage }); // unrelated keys are ignored
});

test('backups are pruned: 3 rescue copies, 1 pre-migration copy', async () => {
  reset();
  const st = await boot();
  for (let i = 0; i < 6; i++) { st.backupRaw(`r${i}`, 'rescue'); st.backupRaw(`p${i}`, 'pre'); }
  assert.equal(backups().filter(([k]) => k.includes('.rescue.')).length, 3);
  assert.equal(backups().filter(([k]) => k.includes('.pre.')).length, 1);
});

test('DS5: after deleting or editing another session, a top-set exercise still remembers its top set', async () => {
  const { deleteRecord, updateRecord, syncLastWeights, rememberedSet } = await import('../app/js/domain/history.js');
  const top = [{ w: 100, r: 5 }, { w: 90, r: 8 }, { w: 90, r: 8 }];
  const rec = (wid, date, sets, extra = {}) => ({ wid, date, dayType: 'push', durationMin: 40, planned: 3, exercises: [{ id: 'bench_press', name: 'b', muscle: 'chest', sets, skipped: false, ...extra }] });
  const st = { history: [rec('A', '2026-11-20T10:00:00Z', top, { top: true }), rec('B', '2026-11-27T10:00:00Z', top, { top: true })], lastWeights: { bench_press: { w: 100, r: 5, date: '2026-11-27T10:00:00Z' } }, rotation: 3 };
  assert.deepEqual(rememberedSet(st.history[1].exercises[0]), { w: 100, r: 5 });
  syncLastWeights(st);
  assert.equal(st.lastWeights.bench_press.w, 100);
  deleteRecord(st, 'B');
  assert.equal(st.lastWeights.bench_press.w, 100, 'delete: top set of the remaining session');
  const d = { note: '', exercises: [{ note: '', sets: [{ w: '105', r: '5' }, { w: '90', r: '8' }, { w: '90', r: '8' }] }] };
  updateRecord(st, 'A', d);
  assert.equal(st.lastWeights.bench_press.w, 105, 'edit: the edited top set');
  // a normal (non-top) session still remembers its last set
  const st2 = { history: [rec('C', '2026-11-27T10:00:00Z', [{ w: 50, r: 8 }, { w: 55, r: 8 }])], lastWeights: {} };
  syncLastWeights(st2);
  assert.equal(st2.lastWeights.bench_press.w, 55);
  // an old unedited top session saved before the flag existed keeps the memory that commitWorkout wrote
  const st3 = { history: [rec('D', '2026-11-27T10:00:00Z', top)], lastWeights: { bench_press: { w: 100, r: 5, date: '2026-11-27T10:00:00Z' } } };
  syncLastWeights(st3);
  assert.equal(st3.lastWeights.bench_press.w, 100);
});

test('DS5: commitWorkout stores top:true for a top-set scheme and the memory matches syncLastWeights', async () => {
  reset();
  const state = await import('../app/js/core/state.js');
  const session = await import('../app/js/core/session.js');
  const { syncLastWeights } = await import('../app/js/domain/history.js');
  const { SPLITS } = await import('../app/js/data/splits.js');
  const { defaultEquipment } = await import('../app/js/data/labels.js');
  let w;
  for (const sp of SPLITS) {   // the first split whose day carries a heavy anchor lift
    const base = state.fresh();
    base.profile = { goal: 'strength', level: 'advanced', location: 'gym', injuries: [], equipment: defaultEquipment('gym') };
    base.settings.split = sp.id;
    state.replace(base);
    w = session.startWorkout({ sleep: 8, energy: 4, pains: [], where: 'gym' });
    if (w.exercises.some(x => x.rx?.scheme === 'top')) break;
    state.load().active = null;
  }
  for (const x of w.exercises) x.log.forEach((l, i) => { l.done = true; l.w = String(100 - i * 10); l.r = '5'; });
  const rec = session.commitWorkout();
  const s = state.load();
  const before = JSON.stringify(s.lastWeights);
  syncLastWeights(s);
  assert.equal(JSON.stringify(s.lastWeights), before, 'a resync after the commit changes nothing');
  const tops = w.exercises.filter(x => x.rx?.scheme === 'top');
  assert.ok(tops.length > 0, 'the strength profile has a top-set exercise');
  assert.equal(rec.exercises.filter(x => x.top).length, tops.length);
});

// ---------- review round: quota, rollback, stale merge, backups rings, erase, persist, history marks ----------
const quotaOn = cap => {
  const size = () => Object.entries(store).reduce((a, [k, v]) => a + k.length + v.length, 0);
  const orig = localStorage.setItem;
  localStorage.setItem = (k, v) => { if (size() - (store[k] ? k.length + store[k].length : 0) + k.length + String(v).length > cap) throw new Error('QuotaExceededError'); store[k] = String(v); };
  return () => { localStorage.setItem = orig; };
};

test('DS-R1: a full storage frees our own backups (pre, then rescue; oldest first) before reporting failure, and never touches unreadable data or the A4 key', async () => {
  reset();
  const st = await boot(); const s = st.load();
  s.history.push({ wid: 'h'.repeat(50) });
  st.backupRaw('P'.repeat(300), 'pre'); st.backupRaw('R1'.repeat(150), 'rescue'); st.backupRaw('R2'.repeat(150), 'rescue'); st.backupRaw('U'.repeat(300), 'unread');
  store[OLD] = 'A4'.repeat(100);
  const need = JSON.stringify(s).length + 'spotter.main'.length;
  const used = Object.entries(store).reduce((a, [k, v]) => a + k.length + v.length, 0);
  const off = quotaOn(used + need - 100);   // room for the state only after something is dropped
  assert.equal(st.save(), true);
  off();
  assert.ok(!backups().some(([k]) => k.includes('.pre.')), 'pre dropped first');
  assert.ok(backups().some(([, v]) => v.startsWith('U')), 'unreadable copy kept');
  assert.equal(store[OLD], 'A4'.repeat(100), 'A4 key untouched');
  // nothing left to free: honest failure, state still in memory
  const off2 = quotaOn(10);
  assert.equal(st.save(), false); assert.equal(st.status().saveFailed, true);
  off2();
  assert.ok(backups().some(([, v]) => v.startsWith('U')), 'even then the unreadable copy survives');
});

test('DS-R8: routine rescue copies never evict the unreadable-data copy; the newest unreadable copy is found by timestamp', async () => {
  reset();
  store[KEY] = 'broken{';
  const st = await boot(); st.load();
  for (let i = 0; i < 8; i++) st.backupRaw(`imp${i}`, 'rescue');
  assert.ok(backups().some(([, v]) => v === 'broken{'));
  st.backupRaw('older-unread', 'unread');
  const list = st.backups().filter(b => b.kind === 'unread');
  assert.deepEqual(list.map(b => b.at), [...list.map(b => b.at)].sort());
  assert.equal(st.backups().length, 3 + 2);
});

test('DS-R9: «start over» keeps ONE labelled erase copy, drops the other backups, never restores it by itself, and the legacy key is not re-imported', async () => {
  reset();
  const base = await boot();
  store[OLD] = JSON.stringify({ ...(await goodState(base)), v: 8 });
  const st = await boot(); st.load();                  // first load copies the legacy install
  assert.equal(store['spotter.migrated'], '1');
  st.backupRaw('x', 'rescue'); st.backupRaw('y', 'pre');
  st.reset();
  const left = backups();
  assert.equal(left.length, 1); assert.ok(left[0][0].includes('.erase.')); assert.ok(left[0][1].includes('keep-me'));
  assert.equal(JSON.parse(store[KEY]).history.length, 0);
  const st2 = await boot(); st2.load();                 // a new page: the legacy copy must not come back
  assert.equal(st2.load().history.length, 0);
  st2.reset();                                          // second erase replaces the copy, still one
  assert.equal(backups().filter(([k]) => k.includes('.erase.')).length, 1);
  st2.removeEraseBackup();
  assert.equal(backups().length, 0); assert.equal(st2.eraseBackup(), null);
  assert.ok(OLD in store);
});

test('DS-R6: another window only added analytics events: no lock; a real change locks, and resolveStale carries this window\'s open workout over', async () => {
  reset();
  const st = await boot(); const s = st.load(); st.save();
  const was = JSON.stringify(s);
  store[KEY] = JSON.stringify({ ...s, queue: [{ id: 'q' }] });
  onStorage({ key: KEY, storageArea: localStorage, oldValue: was, newValue: store[KEY] });
  assert.equal(st.status().mode, 'ok');
  assert.equal(st.save(), true);
  // real change elsewhere (a finished workout), while this window has a workout open
  s.active = { wid: 'W-open', exercises: [] };
  const other = { ...JSON.parse(store[KEY]), history: [{ wid: 'done-elsewhere' }] };
  const oldV = store[KEY]; store[KEY] = JSON.stringify(other);
  onStorage({ key: KEY, storageArea: localStorage, oldValue: oldV, newValue: store[KEY] });
  assert.equal(st.status().mode, 'stale');
  assert.equal(st.save(), false);
  const merged = st.resolveStale();
  assert.equal(st.status().mode, 'ok');
  assert.equal(merged.history[0].wid, 'done-elsewhere');
  assert.equal(merged.active.wid, 'W-open');
  assert.equal(JSON.parse(store[KEY]).active.wid, 'W-open', 'persisted');
});

test('DS-R6: if the open workout was finished in the other window it is not resurrected; a different active one there wins and ours is backed up', async () => {
  reset();
  const st = await boot(); const s = st.load(); st.save();
  s.active = { wid: 'W1', exercises: [] };
  store[KEY] = JSON.stringify({ ...s, active: null, history: [{ wid: 'W1' }] });
  onStorage({ key: KEY, storageArea: localStorage, oldValue: '{"a":1}', newValue: store[KEY] });
  assert.equal(st.resolveStale().active, null);
  const st2 = await boot(); const s2 = st2.load(); s2.active = { wid: 'MINE', exercises: [] };
  store[KEY] = JSON.stringify({ ...s2, active: { wid: 'THEIRS', exercises: [] } });
  onStorage({ key: KEY, storageArea: localStorage, oldValue: '{"a":2}', newValue: store[KEY] });
  assert.equal(st2.resolveStale().active.wid, 'THEIRS');
  assert.ok(backups().some(([, v]) => v.includes('MINE')));
});

test('DS-R7: a refused commit restores state in place: same live objects, exact skipped flags, weights, painful, rotation, history', async () => {
  reset();
  const state = await import('../app/js/core/state.js');
  const session = await import('../app/js/core/session.js');
  const { SPLITS } = await import('../app/js/data/splits.js');
  const base = state.fresh();
  base.profile = { goal: 'muscle', level: 'intermediate', location: 'gym', injuries: [], equipment: [] };
  base.settings.split = SPLITS[0].id; base.lastWeights = { keep: { w: 1, r: 1, date: 'd' } };
  state.replace(base);
  const w = session.startWorkout({ sleep: 8, energy: 4, pains: [], where: 'gym' });
  w.exercises[0].log[0].done = true; w.exercises[0].log[0].w = '40'; w.exercises[0].log[0].r = '8'; w.exercises[0].pain = true;
  const s = state.load();
  const live = { painful: s.painful, lastWeights: s.lastWeights, model: s.model, history: s.history, ex: w.exercises, ex0: w.exercises[0] };
  const flags = w.exercises.map(x => x.skipped);
  const lw = JSON.stringify(s.lastWeights), mdl = JSON.stringify(s.model);
  failWrites = true;
  assert.equal(session.commitWorkout(), null);
  failWrites = false;
  assert.equal(s.painful, live.painful); assert.equal(s.lastWeights, live.lastWeights); assert.equal(s.model, live.model); assert.equal(s.history, live.history);
  assert.equal(w.exercises, live.ex); assert.equal(w.exercises[0], live.ex0); assert.equal(s.active, w);
  assert.deepEqual(w.exercises.map(x => x.skipped), flags);
  assert.equal(JSON.stringify(s.lastWeights), lw); assert.equal(JSON.stringify(s.model), mdl);
  assert.deepEqual(s.painful, {}); assert.equal(s.history.length, 0);
});

test('DS-R5: the refusal text follows the cause', async () => {
  const { saveRefusedText } = await import('../app/js/ui/safety.js');
  const t = m => saveRefusedText({ mode: m });
  assert.match(t('stale'), /іншому вікні/); assert.match(t('newer'), /новіша версія/); assert.match(t('corrupt'), /не вдалося прочитати/); assert.match(t('ok'), /сховище переповнене/);
  assert.ok(new Set(['stale', 'newer', 'corrupt', 'ok'].map(t)).size === 4);
});

test('DS-R2: «Оновити застосунок» unregisters only this app\'s service worker, not /a4/ or /test/', async () => {
  const dropped = [];
  const reg = scope => ({ scope, unregister: async () => { dropped.push(scope); return true; } });
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { serviceWorker: { getRegistrations: async () => [reg('https://h.io/spotter/'), reg('https://h.io/spotter/a4/'), reg('https://h.io/spotter/test/')] } } });
  globalThis.caches = { keys: async () => ['spotter-v36', 'spotter-a4-v1', 'spotter-test-v1'], delete: async () => true };
  globalThis.location = { reload() {} };
  globalThis.document = { ...globalThis.document, baseURI: 'https://h.io/spotter/#/home' };
  const { updateApp } = await import('../app/js/ui/safety.js');
  await updateApp();
  assert.deepEqual(dropped, ['https://h.io/spotter/']);
});

test('DS-R10: persistent storage is requested once per page, at the quiz finish path (requestPersist) and after a saved workout', async () => {
  reset();
  let calls = 0;
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { storage: { persist: () => { calls++; return Promise.resolve(true); } } } });
  const state = await import('../app/js/core/state.js');
  const session = await import('../app/js/core/session.js');
  const { SPLITS } = await import('../app/js/data/splits.js');
  const base = state.fresh();
  base.profile = { goal: 'muscle', level: 'intermediate', location: 'gym', injuries: [], equipment: [] };
  base.settings.split = SPLITS[0].id;
  state.replace(base);
  const w = session.startWorkout({ sleep: 8, energy: 4, pains: [], where: 'gym' });
  w.exercises[0].log[0].done = true; w.exercises[0].log[0].w = '40'; w.exercises[0].log[0].r = '8';
  assert.ok(session.commitWorkout());
  assert.equal(calls, 1);
  state.requestPersist();
  assert.equal(calls, 1, 'asked once');
});

test('DS-R3: a note-only edit does not forget that an old top-set session is unedited; a sets edit does', async () => {
  const { updateRecord, setWorkoutNote, syncLastWeights } = await import('../app/js/domain/history.js');
  const top = [{ w: 100, r: 5 }, { w: 90, r: 8 }, { w: 90, r: 8 }];
  const mk = () => ({ history: [{ wid: 'D', date: '2026-11-27T10:00:00Z', dayType: 'push', durationMin: 40, planned: 3, exercises: [{ id: 'bench_press', name: 'b', muscle: 'chest', sets: top.map(x => ({ ...x })), skipped: false }] }], lastWeights: { bench_press: { w: 100, r: 5, date: '2026-11-27T10:00:00Z' } } });
  const draft = (st, f) => { const d = { note: st.history[0].note || '', exercises: [{ note: '', sets: st.history[0].exercises[0].sets.map(t => ({ w: String(t.w), r: String(t.r) })) }] }; f(d); return d; };
  let st = mk();
  updateRecord(st, 'D', draft(st, d => { d.note = 'felt good'; }));
  assert.ok(st.history[0].editedAt);
  syncLastWeights(st);
  assert.equal(st.lastWeights.bench_press.w, 100, 'note edit: memory kept');
  st = mk(); setWorkoutNote(st, 'D', 'another note'); syncLastWeights(st);
  assert.equal(st.lastWeights.bench_press.w, 100, 'finish-screen note: memory kept');
  st = mk(); updateRecord(st, 'D', draft(st, d => { d.exercises[0].sets[2].w = '95'; })); syncLastWeights(st);
  assert.equal(st.lastWeights.bench_press.w, 95, 'sets edit: last set rules');
});
