// Missed sessions (coach audit Part E): detection, which options are offered, merge minutes vs budget, and the choice applied to the next sessions.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = {};
globalThis.addEventListener = () => {};
globalThis.document = { addEventListener() {}, visibilityState: 'visible' };
globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: k => { delete store[k]; } };
const { load, replace, fresh, migrate } = await import('../app/js/core/state.js');
const session = await import('../app/js/core/session.js');
const M = await import('../app/js/domain/missed.js');
const plan = await import('../app/js/domain/plan.js');
const { dateKey } = await import('../app/js/domain/calendar.js');
const { deleteRecord } = await import('../app/js/domain/history.js');

// 2026-12-01 is a Tuesday. Local times, like the app.
const at = (off, h = 10, m = 0) => new Date(2026, 10, 30 + off, h, m);   // days after Monday 2026-11-30
const WD = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };

const setup = ({ split, weekdays = null, days = 3, rotation = 0, minutes = 60, level = 'intermediate' }) => {
  const st = fresh();
  st.profile = { goal: 'muscle', level, location: 'gym', injuries: [], equipment: ['barbell', 'dumbbells', 'bench', 'pullup_bar', 'machines', 'cables'] };
  st.settings.split = split; st.settings.weekdays = weekdays; st.settings.days = days; st.settings.minutes = minutes;
  st.rotation = rotation;
  replace(st);
  return load();
};
let wid = 0;
// A saved workout of `dayType` (variant v) done at `when`, with the user's real plan for it.
const done = (s, dayType, when, variant = 0) => {
  const items = session.planFor(dayType, variant);
  s.history.push({ wid: `W${++wid}`, date: when.toISOString(), split: s.settings.split, dayType, durationMin: 50, exercises: items.map(x => ({ id: x.id, muscle: x.muscle, sets: Array.from({ length: x.sets }, () => ({ w: 40, r: 8 })) })) });
};
const offer = (s, now) => M.missedOffer(s, now, (dt, v) => session.planFor(dt, v));
const ids = o => o.options.map(x => x.id);
const opt = (o, id) => o.options.find(x => x.id === id);

// ---------- detection ----------
test('detect: nothing to ask in the first week, with no history', () => {
  const s = setup({ split: 'ppl', weekdays: [1, 3, 5] });
  assert.deepEqual(M.detectMissed(s, at(WD.Fri)), []);
});
test('detect: a planned weekday after the last workout is missed; today is not', () => {
  const s = setup({ split: 'ppl', weekdays: [1, 3, 5], rotation: 1 });
  done(s, 'push', at(WD.Mon, 18));
  assert.deepEqual(M.detectMissed(s, at(WD.Wed, 8)), []);                       // Wednesday is today: still possible
  const m = M.detectMissed(s, at(WD.Thu, 8));
  assert.equal(m.length, 1); assert.equal(m[0].key, '2026-12-02'); assert.equal(m[0].dayType, 'pull');
});
test('detect: a gap over several planned days lists each with its rotation day type', () => {
  const s = setup({ split: 'ulppl', weekdays: [1, 2, 3, 4, 5], rotation: 1 });
  done(s, 'upper', at(WD.Mon, 18));
  const m = M.detectMissed(s, at(WD.Fri, 8));
  assert.deepEqual(m.map(x => x.key), ['2026-12-01', '2026-12-02', '2026-12-03']);
  assert.deepEqual(m.map(x => x.dayType), ['lower', 'push', 'pull']);
});
test('detect: a day with a workout on it, or a workout on a later day, is not missed', () => {
  const s = setup({ split: 'ppl', weekdays: [1, 3, 5], rotation: 2 });
  done(s, 'push', at(WD.Mon, 18)); done(s, 'pull', at(WD.Tue, 18));              // trained Tuesday instead of Wednesday
  assert.deepEqual(M.detectMissed(s, at(WD.Thu, 8)), []);
  done(s, 'legs', at(WD.Thu, 7));
  assert.deepEqual(M.detectMissed(s, at(WD.Thu, 20)), []);                       // trained today
});
test('detect: weekday schedules use the chosen weekdays; without them the default spread for the days', () => {
  const s = setup({ split: 'ppl', weekdays: [2, 4, 6], rotation: 1 });
  done(s, 'push', at(WD.Tue, 18));
  assert.deepEqual(M.detectMissed(s, at(WD.Fri, 8)).map(x => x.key), ['2026-12-03']);   // Thursday; Mon/Wed/Fri are rest days here
  const d = setup({ split: 'ppl', weekdays: null, days: 3, rotation: 1 });         // default spread: Mon, Wed, Fri
  done(d, 'push', at(WD.Mon, 18));
  assert.deepEqual(M.detectMissed(d, at(WD.Thu, 8)).map(x => x.key), ['2026-12-02']);
});
test('detect: not asked for a long break, another split, a workout in progress, or after the answer', () => {
  const s = setup({ split: 'ppl', weekdays: [1, 3, 5], rotation: 1 });
  done(s, 'push', new Date(2026, 10, 2, 18));                                    // 4 weeks ago: the return path, not a missed day
  assert.deepEqual(M.detectMissed(s, at(WD.Thu, 8)), []);
  const o = setup({ split: 'ppl', weekdays: [1, 3, 5], rotation: 1 }); done(o, 'push', at(WD.Mon, 18)); o.history[0].split = 'ul';
  assert.deepEqual(M.detectMissed(o, at(WD.Thu, 8)), []);
  const a = setup({ split: 'ppl', weekdays: [1, 3, 5], rotation: 1 }); done(a, 'push', at(WD.Mon, 18)); a.active = { wid: 'x' };
  assert.deepEqual(M.detectMissed(a, at(WD.Thu, 8)), []);
  const h = setup({ split: 'ppl', weekdays: [1, 3, 5], rotation: 1 }); done(h, 'push', at(WD.Mon, 18));
  h.missed.handled = { through: '2026-12-02', wid: null };
  assert.deepEqual(M.detectMissed(h, at(WD.Thu, 8)), []);                        // answered
  assert.deepEqual(M.detectMissed(h, at(7, 8)).map(x => x.key), ['2026-12-04']);   // a new miss (Friday) is asked again, the answered Wednesday is not
});

// ---------- ULPPL: Push missed, today Pull ----------
const ulpplPush = () => {
  const s = setup({ split: 'ulppl', weekdays: [1, 2, 3, 4, 5], rotation: 2 });
  done(s, 'upper', at(WD.Mon, 18)); done(s, 'lower', at(WD.Tue, 18));
  return s;
};
test('ULPPL, Push missed on Wednesday, Thursday 60 min: every option, in the right order, with real minutes', () => {
  const s = ulpplPush();
  const o = offer(s, at(WD.Thu, 10));
  assert.equal(o.n, 1); assert.equal(o.missed[0].dayType, 'push'); assert.equal(o.budget, 60);
  assert.deepEqual(new Set(ids(o)), new Set(['A', 'B', 'C', 'D']));
  assert.equal(ids(o).at(-1), 'D');
  const A = opt(o, 'A');
  assert.equal(A.blocked, null);
  assert.ok(A.minutes >= 40 && A.minutes <= 65, `Push ~${A.minutes} min`);                  // 5-7 exercises fitted to 60 min
  const B = opt(o, 'B');
  assert.deepEqual(B.targets.map(t => t.dayType), ['pull', 'legs']);                         // the next Upper (overlaps Push) is not offered
  const pull = B.targets[0];
  assert.ok(pull.extraIds.includes('bench_press'), 'the missed main lift comes along');
  assert.ok(pull.extraCount >= 1 && pull.extraCount <= 3);
  assert.equal(pull.delta, pull.minutes - pull.baseMinutes);
  assert.ok(pull.delta >= 10 && pull.delta <= 40, `+${pull.delta} min`);
  assert.ok(pull.minutes <= 60 + 30);
  assert.equal(pull.fits, pull.minutes <= 65);
  const C = opt(o, 'C');
  assert.deepEqual(C.dates.map(d => d.key), ['2026-12-05', '2026-12-06']);                    // Sat and Sun: the rest days of the week
  assert.equal(C.dates[0].minutes, A.minutes);
  assert.equal(opt(o, 'D').next, 'pull');
});
test('options that do not fit the free time are listed after those that do; skip is always last', () => {
  const s = ulpplPush(); s.settings.minutes = 30;
  const o = offer(s, at(WD.Thu, 10));
  const rank = x => (x.id === 'D' ? 3 : x.blocked ? 2 : x.fits ? 0 : 1);
  const r = o.options.map(rank);
  assert.deepEqual(r, [...r].sort((a, b) => a - b));
  assert.equal(ids(o).at(-1), 'D');
  for (const t of opt(o, 'B')?.targets || []) assert.ok(t.minutes <= 30 + 30);               // never offered beyond budget + 30
});
test('a bigger budget fits the merge; the merged day keeps all of the target day\'s own exercises', () => {
  const s = ulpplPush(); s.settings.minutes = 120;
  const o = offer(s, at(WD.Thu, 10));
  const t = opt(o, 'B').targets[0];
  assert.equal(t.fits, true);
  const own = session.planFor('pull', 0).map(x => x.id);
  const merged = M.mergePlans(session.planFor('pull', 0), session.planFor('push', 0), { budget: 120, settings: s.settings }).items.map(x => x.id);
  for (const id of own) assert.ok(merged.includes(id), `${id} stays`);
  assert.equal(merged.length, own.length + t.extraCount);
});

// ---------- recovery ----------
test('A is blocked when the missed muscles were trained hard < 48 h ago, with the hours', () => {
  const s = setup({ split: 'fb2', weekdays: [1, 2, 3], days: 2, rotation: 1 });
  done(s, 'full', at(WD.Tue, 22));                                                           // trained on Tuesday night instead
  const o = offer(s, at(WD.Thu, 8));                                                         // Wednesday passed: missed
  assert.equal(o.n, 1);
  const A = opt(o, 'A');
  assert.ok(A.blocked && A.blocked.hours === 34, JSON.stringify(A.blocked));                 // Tue 22:00 -> Thu 08:00
  assert.ok(A.blocked.muscles.includes('quads'));
  assert.ok(o.options.findIndex(x => x.id === 'A') > o.options.findIndex(x => x.id === 'D') - 2, 'blocked goes after the usable ones');
});
test('recentLoad: a main lift or 4+ sets is hard; 3 light sets is not; older than 48 h is ignored', () => {
  const s = { history: [
    { date: at(WD.Wed, 8).toISOString(), exercises: [{ id: 'bicep_curl', muscle: 'biceps', sets: [{}, {}, {}] }] },
    { date: at(WD.Wed, 9).toISOString(), exercises: [{ id: 'bench_press', muscle: 'chest', sets: [{}] }] },
    { date: at(WD.Mon, 9).toISOString(), exercises: [{ id: 'squat', muscle: 'quads', sets: [{}, {}, {}, {}] }] }] };
  const l = M.recentLoad(s, at(WD.Thu, 9));
  assert.equal(M.conflicts([{ muscle: 'biceps' }], l).muscles.length, 0);
  assert.deepEqual(M.conflicts([{ muscle: 'chest' }], l), { muscles: ['chest'], hours: 24 });
  assert.equal(l.quads, undefined);
});

// ---------- UL x2, FB x3, PPL ----------
test('UL x2: Upper missed, Lower trained two days ago: Upper is offered; merging puts the main upper lifts into the next Lower', () => {
  const s = setup({ split: 'ul2', weekdays: [1, 3, 4, 5], days: 4, rotation: 2 });
  done(s, 'upper', at(WD.Mon, 18)); done(s, 'lower', at(WD.Wed, 18));
  const o = offer(s, at(WD.Fri, 10));
  assert.equal(o.missed[0].dayType, 'upper'); assert.equal(o.missed[0].key, '2026-12-03');
  assert.equal(opt(o, 'A').blocked, null);
  const t = opt(o, 'B').targets;
  assert.deepEqual(t.map(x => [x.dayType, x.key]), [['lower', '2026-12-04'], ['lower', '2026-12-09']]);   // the Upper in between is the same muscles: not offered
  assert.ok(t[0].extraIds.some(id => plan.exById(id).muscle === 'chest' || plan.exById(id).muscle === 'back'));
  // per-muscle cap: primary 1 set, secondary 0.5 set, at most 10 per muscle in the merged day (computed here from the catalogue)
  const merged = M.mergePlans(session.planFor('lower', 1), session.planFor('upper', 0)).items;
  const frac = {};
  for (const x of merged) { frac[x.muscle] = (frac[x.muscle] || 0) + x.sets; for (const m of plan.exById(x.id).secondary || []) frac[m] = (frac[m] || 0) + x.sets / 2; }
  for (const [m, v] of Object.entries(frac)) assert.ok(v <= 10, `${m} ${v}`);
});
test('Full Body x3: Wednesday missed, opened on Thursday: do it next is offered; merging is never offered (same muscles)', () => {
  const s = setup({ split: 'fb3', weekdays: [1, 3, 5], rotation: 1 });
  done(s, 'full', at(WD.Mon, 18));
  const o = offer(s, at(WD.Thu, 10));
  assert.equal(o.missed[0].key, '2026-12-02');
  assert.equal(opt(o, 'A').blocked, null);
  assert.equal(opt(o, 'B'), undefined);
  assert.deepEqual(opt(o, 'C').dates.map(d => d.key), ['2026-12-05', '2026-12-06', '2026-12-08']);   // the next three days off
  assert.equal(opt(o, 'D').next, 'full');
});
test('PPL: Pull missed; merge targets are Legs and the next Push, never the next Pull', () => {
  const s = setup({ split: 'ppl', weekdays: [1, 3, 5], rotation: 1 });
  done(s, 'push', at(WD.Mon, 18));
  const o = offer(s, at(WD.Thu, 10));
  assert.equal(o.missed[0].dayType, 'pull');
  assert.deepEqual(opt(o, 'B').targets.map(t => [t.dayType, t.key]), [['legs', '2026-12-04'], ['push', '2026-12-07']]);
  assert.equal(opt(o, 'D').nextDate.getDate(), 4);                                           // the next training day: Friday 4 Dec
});
test('several missed days are asked once: in order, only the latest, or skip all', () => {
  const s = setup({ split: 'ulppl', weekdays: [1, 2, 3, 4, 5], rotation: 1 });
  done(s, 'upper', at(WD.Mon, 18));
  const o = offer(s, at(WD.Thu, 10));
  assert.equal(o.n, 2); assert.deepEqual(o.missed.map(m => m.dayType), ['lower', 'push']);
  assert.deepEqual(new Set(ids(o)), new Set(['A', 'F', 'D']));
  assert.equal(opt(o, 'F').dayType, 'push'); assert.equal(opt(o, 'A').dayType, 'lower');
});

// ---------- the choice, applied to the next sessions ----------
const nextTypes = (n, startRot) => { const sp = session.currentSplit(); return Array.from({ length: n }, (_, i) => sp.days[(startRot + i) % sp.days.length]); };
const choose = (s, now, choice) => { const m = M.detectMissed(s, now); return M.applyChoice(s, choice, now, m); };

test('A: the rotation waits, the answer is remembered and not asked again until the next workout', () => {
  const s = ulpplPush();
  const e = choose(s, at(WD.Thu, 10), { id: 'A' });
  assert.equal(s.rotation, 2); assert.equal(session.nextDayType(), 'push');
  assert.deepEqual({ d: e.dayType, c: e.choice, date: e.date }, { d: 'push', c: 'A', date: '2026-12-02' });
  assert.deepEqual(M.detectMissed(s, at(WD.Fri, 10)), []);
  done(s, 'push', at(WD.Fri, 18)); s.rotation = 3;
  assert.deepEqual(M.detectMissed(s, at(9, 10)).map(x => [x.key, x.dayType]), [['2026-12-07', 'pull'], ['2026-12-08', 'legs']]);   // Wednesday 9 Dec: Mon and Tue passed
});
test('D: skip the missed day; ULPPL continues with Pull, then Legs, Upper, Lower, Push', () => {
  const s = ulpplPush();
  choose(s, at(WD.Thu, 10), { id: 'D' });
  assert.equal(s.rotation, 3);
  assert.deepEqual(nextTypes(5, s.rotation), ['pull', 'legs', 'upper', 'lower', 'push']);
  assert.equal(session.nextDayType(), 'pull');
  assert.deepEqual(M.detectMissed(s, at(WD.Thu, 12)), []);                                   // answered for this occurrence
  assert.equal(s.missed.log.at(-1).choice, 'D');
});
test('D on UL x2 and FB x3 and PPL moves the rotation by one day type', () => {
  const ul = setup({ split: 'ul2', weekdays: [1, 3, 4, 5], days: 4, rotation: 2 }); done(ul, 'lower', at(WD.Wed, 18));
  choose(ul, at(WD.Fri, 10), { id: 'D' }); assert.equal(session.nextDayType(), 'lower'); assert.equal(session.nextVariant(), 1);
  const fb = setup({ split: 'fb3', weekdays: [1, 3, 5], rotation: 1 }); done(fb, 'full', at(WD.Mon, 18));
  choose(fb, at(WD.Thu, 10), { id: 'D' }); assert.equal(fb.rotation, 2); assert.equal(session.nextVariant(), 2);   // the third Full Body of the week: C
  const pp = setup({ split: 'ppl', weekdays: [1, 3, 5], rotation: 1 }); done(pp, 'push', at(WD.Mon, 18));
  choose(pp, at(WD.Thu, 10), { id: 'D' }); assert.equal(session.nextDayType(), 'legs');
});
test('several missed: F keeps only the latest, D skips all, A keeps the order', () => {
  const mk = () => { const s = setup({ split: 'ulppl', weekdays: [1, 2, 3, 4, 5], rotation: 1 }); done(s, 'upper', at(WD.Mon, 18)); return s; };
  let s = mk(); choose(s, at(WD.Thu, 10), { id: 'F' }); assert.equal(session.nextDayType(), 'push'); assert.equal(s.missed.log.at(-1).n, 2);
  s = mk(); choose(s, at(WD.Thu, 10), { id: 'D' }); assert.equal(session.nextDayType(), 'pull');
  s = mk(); choose(s, at(WD.Thu, 10), { id: 'A' }); assert.equal(session.nextDayType(), 'lower');
});
test('B: the next sessions are unchanged except the target day, which gets the missed main lift on top of all its own exercises', () => {
  const s = ulpplPush();
  const o = offer(s, at(WD.Thu, 10));
  const t = opt(o, 'B').targets[0];
  choose(s, at(WD.Thu, 10), { id: 'B', at: t.at });
  assert.equal(s.rotation, 3); assert.deepEqual(s.missed.carry, { kind: 'merge', dayType: 'push', variant: 0, at: 3, into: 'pull' });
  assert.equal(session.nextDayType(), 'pull');
  const base = session.planFor('pull', 0).map(x => x.id);
  const pv = session.planPreview();
  assert.ok(pv.merged && pv.merged.dayType === 'push');
  for (const id of base) assert.ok(pv.exercises.some(x => x.id === id), `${id} not cut`);
  assert.ok(pv.exercises.some(x => x.id === 'bench_press'));
  const w = session.startWorkout({ sleep: 8, energy: 4, pains: [], where: 'gym' });
  assert.equal(w.fromMiss, 'merge'); assert.ok(w.exercises.some(x => x.id === 'bench_press'));
  w.exercises.forEach(x => x.log.forEach(l => { l.done = true; l.w = l.w || '40'; }));
  session.commitWorkout();
  assert.equal(load().rotation, 4); assert.equal(load().missed.carry, null); assert.equal(session.nextDayType(), 'legs');
  assert.equal(session.planPreview().merged, null);
});
test('B for a later day: the days between are untouched; a passed target day expires the merge', () => {
  const s = ulpplPush();
  const t = opt(offer(s, at(WD.Thu, 10)), 'B').targets[1];
  assert.equal(t.dayType, 'legs');
  choose(s, at(WD.Thu, 10), { id: 'B', at: t.at });
  assert.equal(session.planPreview().merged, null);                                           // Pull as usual
  s.rotation = 4; assert.ok(session.planPreview().merged);                                   // Legs: merged
  s.rotation = 5; assert.equal(M.expireCarry(s, at(WD.Fri)), true); assert.equal(s.missed.carry, null);
});
test('C: moved to a day off; the rotation continues, the moved session sits outside it and does not advance it', () => {
  const s = ulpplPush();
  choose(s, at(WD.Thu, 10), { id: 'C', date: '2099-01-01' });
  assert.equal(s.rotation, 3); assert.equal(session.nextDayType(), 'pull');                   // not due: the rotation as usual
  s.missed.carry.date = dateKey(new Date());                                                  // the day arrives
  assert.equal(session.nextDayType(), 'push'); assert.equal(session.nextVariant(), 0);
  const w = session.startWorkout({ sleep: 8, energy: 4, pains: [], where: 'gym' });
  assert.equal(w.dayType, 'push'); assert.equal(w.fromMiss, 'move');
  w.exercises.forEach(x => x.log.forEach(l => { l.done = true; l.w = l.w || '40'; }));
  const rec = session.commitWorkout();
  assert.equal(rec.fromMiss, 'move'); assert.equal(load().rotation, 3); assert.equal(load().missed.carry, null);
  assert.equal(session.nextDayType(), 'pull');
  deleteRecord(load(), rec.wid); assert.equal(load().rotation, 3);                           // deleting it does not step the rotation back
});
test('C: a moved session that nobody did for 4 days is dropped', () => {
  const s = ulpplPush();
  choose(s, at(WD.Thu, 10), { id: 'C', date: '2026-12-05' });
  assert.equal(M.expireCarry(s, at(WD.Sun)), false);
  assert.equal(M.expireCarry(s, at(9)), true); assert.equal(s.missed.carry, null);
});

// ---------- schema v8 -> v9 ----------
test('state v8 -> v9: missed added with defaults, junk dropped, idempotent', () => {
  const v8 = { ...fresh(), v: 8 }; delete v8.missed;
  const s = migrate(v8);
  assert.equal(s.v, 9);
  assert.deepEqual(s.missed, { log: [], carry: null, handled: { through: null, wid: null } });
  const j = migrate({ ...fresh(), missed: { log: [{ dayType: 'push', date: '2026-12-02', n: 1, choice: 'D', at: '2026-12-03T10:00:00.000Z' }, { dayType: 'push', date: 'x', choice: 'D' }, 5, { dayType: 'push', date: '2026-12-02', choice: 'Z' }],
    carry: { kind: 'move', dayType: 'nope', date: '2026-12-05' }, handled: { through: 'junk', wid: 4 } } });
  assert.equal(j.missed.log.length, 1); assert.equal(j.missed.carry, null); assert.deepEqual(j.missed.handled, { through: null, wid: null });
  const k = migrate({ ...fresh(), missed: { carry: { kind: 'merge', dayType: 'push', variant: 0, at: 3, into: 'pull' }, handled: { through: '2026-12-02', wid: 'W1' } } });
  assert.deepEqual(k.missed.carry, { kind: 'merge', dayType: 'push', variant: 0, at: 3, into: 'pull' }); assert.equal(k.missed.handled.wid, 'W1');
  assert.deepEqual(migrate(JSON.parse(JSON.stringify(k))), k);
  assert.deepEqual(migrate(null === 1 ? {} : { ...fresh(), missed: 7 }).missed.log, []);
});
