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
