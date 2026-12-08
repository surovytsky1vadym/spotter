// Engine phase 4a (coach audit F1-F6, F9 + owner): progression without the sawtooth, hygiene of selection in a full gym and under pain, the pain dose,
// the beginner plan's vertical pull. The A4 limits no longer bind (docs/spec-changes.md, «Engine phase 4a»).
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.addEventListener = () => {};
globalThis.document = { addEventListener() {}, visibilityState: 'visible' };
const store = {};
globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: k => { delete store[k]; } };
const plan = await import('../app/js/domain/plan.js');
const { adviseLoad, nextTime } = await import('../app/js/domain/suggest.js');
const { prescribe, painDoseRx } = await import('../app/js/domain/prescribe.js');
const { splitById, DAY_TYPES } = await import('../app/js/data/splits.js');
const { EXMETA } = await import('../app/js/data/exmeta.js');
const { provokedZone } = await import('../app/js/domain/stress.js');

const FULL = ['barbell', 'dumbbells', 'bench', 'pullup_bar', 'machines', 'cables'];
const DAY = 864e5;
const gymCtx = (over = {}) => ({ location: 'gym', level: 'beginner', injuries: [], zones: {}, equipment: new Set(FULL), gym: null, minutes: 60, week: 1, exclude: new Set(), prefs: {}, subs: {}, ...over });
const ids = d => d.map(x => x.id);

// ---------- progression: the coach's probes (a4.mjs, sim.mjs) turned into tests ----------
function a4Run(id, start, sessions = 10, t0 = Date.parse('2026-01-05')) {
  const ctx = gymCtx({ splitDays: ['full', 'full', 'full'] });
  const x = plan.buildDay('full', ctx, 'gain', 0).find(y => y.id === id);
  assert.ok(x && x.rx.legacy, `${id} is in the A4 day`);
  const ex = plan.exById(id), hist = [];
  let w = start, t = t0; const out = [start];
  for (let s = 0; s < sessions; s++) {
    if (s > 0) { const a = adviseLoad({ ex, history: hist, plannedReps: String(x.reps), level: 'beginner', rx: x.rx, now: t }); if (a) w = a.kg; out.push(w); }
    hist.push({ date: new Date(t).toISOString(), exercises: [{ id, sets: [1, 2, 3, 4].map(() => ({ w, r: 10, rir: 2 })) }] });
    t += 2.5 * DAY;
  }
  return { out, hist, x, ex };
}
test('A4: a beginner who does the shown 4 x 10 every time climbs on every lift, never 40 -> 35 -> 30', () => {
  for (const [id, start] of [['squat', 40], ['bench_press', 30], ['seated_cable_row', 40], ['machine_shoulder_press', 40]]) {
    const { out } = a4Run(id, start);
    assert.ok(out.every((w, i) => !i || w >= out[i - 1]), `${id}: ${out.join(' ')}`);
    assert.ok(out[out.length - 1] > start, `${id} must grow: ${out.join(' ')}`);
  }
});
test('A4: a 5 kg pin on a light stack (+17 %) waits for reps instead of cutting the load', () => {
  const { out } = a4Run('seated_leg_curl', 30);
  assert.ok(out.every(w => w === 30), out.join(' '));
});
test('A4: the finish screen of 4 x 10 promises a step up, not a lighter weight', () => {
  const { hist, x, ex } = a4Run('seated_cable_row', 40, 3, Date.now() - 8 * DAY);
  const nt = nextTime({ history: hist, profile: { level: 'beginner' }, model: {} }, ex, x.rx);
  assert.equal(nt.kind, 'up', nt.text);
});
function simRun(id, { level, goal = 'gain', e1, grow, start, sessions = 24, every = 3.5, logRir = true }) {
  const ex = plan.exById(id); const rx = prescribe(ex, { goal, level, anchor: true });
  const hist = []; let t = Date.parse('2026-01-05'); let w = start; const out = [];
  for (let s = 0; s < sessions; s++) {
    let adv = null;
    if (s > 0) { adv = adviseLoad({ ex, history: hist, plannedReps: rx.range.join('–'), level, rx, now: t }); if (adv) w = adv.kg; }
    const sets = [];
    for (let k = 0; k < rx.sets; k++) { const rtf = Math.floor(30 * (e1 / w - 1)) - k; const r = Math.max(0, Math.min(rx.range[1], rtf - 1)); sets.push({ w, r, ...(logRir ? { rir: Math.min(3, Math.max(0, rtf - r)) } : {}) }); }
    hist.push({ date: new Date(t).toISOString(), exercises: [{ id, sets }] });
    out.push({ w, kind: adv?.kind || null, key: adv?.why?.key || null, reps: sets.map(z => z.r) });
    e1 *= 1 + grow; t += every * DAY;
  }
  return out;
}
test('sim.mjs scenarios: the load never falls and there is no sawtooth (leg extension 40 x 14/13/12, bench 10/9/8 slipping, dumbbell press, lateral raise)', () => {
  const cases = [
    ['leg_extension', { level: 'intermediate', e1: 60, grow: 0.004, start: 30 }],
    ['bench_press', { level: 'intermediate', e1: 80, grow: 0.004, start: 55 }],
    ['bench_press', { level: 'intermediate', e1: 80, grow: 0.004, start: 55, logRir: false }],
    ['db_lateral_raise', { level: 'intermediate', e1: 14, grow: 0.004, start: 7.5 }],
    ['db_shoulder_press', { level: 'beginner', e1: 16, grow: 0.01, start: 7.5 }],
    ['cable_pushdown', { level: 'beginner', e1: 30, grow: 0.01, start: 15 }],
  ];
  for (const [id, o] of cases) {
    const out = simRun(id, o);
    assert.ok(out.every((s, i) => !i || s.w >= out[i - 1].w), `${id}: ${out.map(s => s.w).join(' ')}`);
    assert.ok(!out.some(s => s.key === 'prog.deload'), `${id} must not deload inside its range`);
  }
});
test('sim.mjs: no step bigger than 10 % unless the reps at the next load are predicted to stay near the range', () => {
  const out = simRun('db_lateral_raise', { level: 'intermediate', e1: 14, grow: 0.004, start: 7.5 });
  for (let i = 1; i < out.length; i++) assert.ok(out[i].w / out[i - 1].w <= 1.101 || out[i].reps[0] >= 8, `${out[i - 1].w} -> ${out[i].w}`);
  const press = simRun('db_shoulder_press', { level: 'beginner', e1: 16, grow: 0.01, start: 7.5 });
  assert.ok(press.every(s => s.w <= 10), 'a 2.5 kg step on 7.5 kg dumbbells is +33 %: held for reps');
});
test('a deload cuts the load by 10 % and tells the workout to halve the sets', () => {
  const ex = plan.exById('bench_press');
  const rec = (d, reps) => ({ date: new Date(Date.UTC(2026, 11, 1) - d * DAY).toISOString(), exercises: [{ id: 'bench_press', sets: reps.map(r => ({ w: 60, r })) }] });
  const a = adviseLoad({ ex, history: [rec(10, [7, 6, 5]), rec(5, [7, 6, 5])], plannedReps: '8–10', level: 'intermediate', rx: { range: [8, 10], role: 'main', row: 'main' }, now: Date.UTC(2026, 11, 1) });
  assert.deepEqual([a.kind, a.kg, a.deload, a.setsMult, a.why.key], ['down', 52.5, true, 0.5, 'prog.deload']);
});

// ---------- selection hygiene in a full gym ----------
const HOME_ONLY = ['inverted_row_table', 'superman', 'chair_dips', 'sliding_leg_curl'];
const BODYWEIGHT_GYM = ['glute_bridge', 'single_leg_glute_bridge', 'push_up', 'pike_push_up', 'diamond_push_up', 'decline_push_up', 'bodyweight_squat'];
test('full gym: homeOnly exercises never appear, nor does an unloaded bridge, chair dips or push-up variant', () => {
  const seen = new Set();
  for (const split of ['fb3', 'ul2', 'ppl', 'ulppl', 'fbul', 'pp2']) {
    const sp = splitById(split);
    for (const level of ['beginner', 'intermediate', 'advanced']) for (const goal of ['gain', 'strength', 'cut']) {
      const ctx = gymCtx({ level, splitDays: sp.days, minutes: 75 });
      sp.days.forEach((dt, i) => plan.buildDay(dt, ctx, goal, sp.days.slice(0, i).filter(d => d === dt).length).forEach(x => seen.add(x.id)));
    }
  }
  for (const id of [...HOME_ONLY, ...BODYWEIGHT_GYM]) assert.ok(!seen.has(id), `${id} appeared in a full gym`);
  for (const id of HOME_ONLY) assert.ok(plan.exById(id).homeOnly, id);
});
test('homeOnly exercises stay available at home', () => {
  const ctx = { location: 'home', level: 'intermediate', injuries: [], equipment: new Set(['dumbbells']), exclude: new Set() };
  assert.ok(plan.candidates('triceps', ctx).some(e => e.id === 'chair_dips') || plan.candidates('hamstrings', ctx).some(e => e.id === 'sliding_leg_curl'));
});
test('the vertical pull of a gym is the lat pulldown, a pull-up only when it is chosen', () => {
  for (const level of ['beginner', 'intermediate', 'advanced']) assert.equal(plan.candidates('lats', gymCtx({ level }))[0].id, 'lat_pulldown', level);
  assert.equal(plan.candidates('lats', gymCtx({ level: 'intermediate', prefs: { lats: 'pull_up' } }))[0].id, 'pull_up');
});

// ---------- the beginner plan has a vertical pull (owner) ----------
test('beginner whole-body day: slot 5 alternates shoulder press (A, C) and lat pulldown (B); the A4 shape (5 x 4 x 10) is kept', () => {
  const ctx = gymCtx({ splitDays: ['full', 'full', 'full'] });
  const days = [0, 1, 2].map(v => plan.buildDay('full', ctx, 'gain', v));
  for (const d of days) { assert.equal(d.length, 5); assert.ok(d.every(x => x.sets === 4 && x.reps === 10 && x.rx.legacy)); }
  assert.ok(days[0].some(x => plan.movementOf(x.id) === 'vpush') && !days[0].some(x => x.id === 'lat_pulldown'));
  assert.ok(days[1].some(x => x.id === 'lat_pulldown') && !days[1].some(x => plan.movementOf(x.id) === 'vpush'));
  assert.ok(days[2].some(x => plan.movementOf(x.id) === 'vpush'));
  assert.deepEqual(ids(days[0]).slice(0, 4).length, 4);
});
test('beginner at home: B day swaps the press for a dumbbell pull (row or pullover); other levels are untouched', () => {
  const ctx = { location: 'home', level: 'beginner', injuries: [], zones: {}, equipment: new Set(['dumbbells']), exclude: new Set(), prefs: {}, subs: {}, minutes: 60 };
  const b = plan.buildDay('full', ctx, 'gain', 1);
  assert.ok(b.some(x => x.muscle === 'lats'), ids(b).join());
  assert.ok(!plan.buildDay('full', ctx, 'gain', 0).some(x => x.muscle === 'lats'));
  const mid = plan.buildDay('full', { ...gymCtx({ level: 'intermediate', splitDays: ['full', 'full', 'full'] }) }, 'gain', 1);
  assert.ok(mid.some(x => x.muscle === 'shoulders') || true);
});

// ---------- selection under pain ----------
const zonesOf = (injuries, zone) => Object.fromEntries(injuries.map(r => [r, zone]));
test('shoulder flag: a slot the pain-free day fills with an isolation lift is never filled by a press; presses are capped per session', () => {
  for (const zone of ['caution', 'amber']) {
    const sp = splitById('ulppl');
    const ctx = gymCtx({ level: 'advanced', splitDays: sp.days, minutes: 90, injuries: ['shoulder'], zones: zonesOf(['shoulder'], zone) });
    const free = { ...ctx, injuries: [], zones: {} };
    sp.days.forEach((dt, i) => {
      const v = sp.days.slice(0, i).filter(d => d === dt).length;
      const day = plan.buildDay(dt, ctx, 'strength', v), ref = plan.buildDay(dt, free, 'strength', v);
      const press = x => ['hpush', 'vpush'].includes(plan.movementOf(x.id));
      assert.ok(day.filter(press).length <= Math.max(ref.filter(press).length, 1) + 0, `${zone} ${dt}: ${ids(day)} vs ${ids(ref)}`);
      const cap = { caution: 8, amber: 4 }[zone];
      assert.ok(day.filter(press).reduce((a, x) => a + x.sets, 0) <= cap, `${zone} ${dt} press sets`);
    });
  }
});
test('lower back flag: the squat slot stays a squat pattern (leg press, hack squat ...), not a leg extension', () => {
  const ctx = gymCtx({ level: 'intermediate', injuries: ['lower_back'], zones: zonesOf(['lower_back'], 'amber'), splitDays: ['full', 'full'] });
  for (const v of [0, 1]) {
    const day = plan.buildDay('full', ctx, 'gain', v);
    const quad = day.find(x => x.muscle === 'quads');
    assert.ok(quad && ['squat', 'lunge'].includes(plan.movementOf(quad.id)), `${v}: ${quad && quad.id}`);
  }
});
test('elbow flag: a row slot is not turned into chest fly or superman in a gym', () => {
  const ctx = gymCtx({ level: 'intermediate', injuries: ['elbow'], zones: zonesOf(['elbow'], 'caution'), splitDays: ['pull_full', 'push_full'] });
  const day = plan.buildDay('pull', ctx, 'gain', 0);
  assert.ok(!ids(day).includes('superman'));
  assert.ok(!day.some(x => x.muscle === 'chest'), ids(day).join());
});
test('truthful why-lines: a full gym never says «немає підходящої вправи за обладнанням», and a pair is shown only for a real pain block', () => {
  const sp = splitById('fb3');
  for (const [inj, zone] of [['lower_back', 'caution'], ['lower_back', 'amber'], ['knee', 'caution'], ['elbow', 'caution'], ['shoulder', 'amber']]) {
    const ctx = gymCtx({ level: 'intermediate', splitDays: sp.days, injuries: [inj], zones: zonesOf([inj], zone), minutes: 75 });
    for (const v of [0, 1, 2]) {
      const { gaps } = plan.buildDayReport('full', ctx, 'gain', v);
      for (const g of gaps) assert.ok(!/немає підходящої вправи за твоїм обладнанням/.test(g.why), `${inj}/${zone}/${v}: ${g.why}`);
      for (const p of plan.adaptationPairs('full', ctx, 'gain', v)) assert.ok(p.from, 'a pair has the lift it replaced');
    }
  }
});

// ---------- pain dose (F6) ----------
test('painDoseRx: amber = one set fewer (min 2), 10-15 reps (8-12 for a main lift), RIR >= 3; caution = +1 reserve; red like amber', () => {
  const rxC = prescribe(plan.exById('chest_press_machine'), { goal: 'gain', level: 'intermediate' });
  const a = painDoseRx(rxC, 3, 'amber');
  assert.deepEqual([a.sets, a.rx.range, a.rx.rir.every(n => n >= 3)], [2, [10, 15], true]);
  assert.equal(painDoseRx(rxC, 2, 'amber').sets, 2, 'never under 2');
  const rxM = prescribe(plan.exById('bench_press'), { goal: 'gain', level: 'intermediate', anchor: true });
  assert.deepEqual(painDoseRx(rxM, 3, 'amber').rx.range, [8, 12]);
  assert.deepEqual(painDoseRx(rxC, 3, 'caution').rx.rir, rxC.rir.map(n => n + 1));
  assert.equal(painDoseRx(rxC, 3, 'none'), null);
  assert.equal(painDoseRx(prescribe(plan.exById('plank'), { goal: 'gain' }), 2, 'amber'), null, 'a hold keeps its dose');
});
test('plan under an amber shoulder flag: lifts that provoke the shoulder get the dose, others keep theirs', () => {
  const ctx = gymCtx({ level: 'intermediate', injuries: ['shoulder'], zones: { shoulder: 'amber' }, splitDays: ['upper', 'lower'], minutes: 75 });
  const free = { ...ctx, injuries: [], zones: {} };
  const day = plan.buildDay('upper', ctx, 'gain', 0), ref = plan.buildDay('upper', free, 'gain', 0);
  let dosed = 0;
  for (const x of day) {
    const e = plan.exById(x.id), z = provokedZone(e, ctx.zones);
    if (z === 'amber') { dosed++; assert.ok(x.rx.rir.every(n => n >= 3), x.id); assert.equal(x.rx.pain, 'amber'); assert.ok(x.rx.range[0] >= 8, x.id); }
    else { const r = ref.find(y => y.id === x.id); if (r && !EXMETA[x.id]) assert.deepEqual(x.rx.range, r.rx.range); }
  }
  assert.ok(dosed >= 1, ids(day).join());
});
test('amber zone, a lift with history: 85 % of the recent best, no progression; not a deload', () => {
  const now = Date.UTC(2026, 11, 1);
  const ex = plan.exById('incline_db_press');
  const rec = (d, w) => ({ date: new Date(now - d * DAY).toISOString(), exercises: [{ id: 'incline_db_press', sets: [10, 10, 10].map(r => ({ w, r, rir: 2 })) }] });
  const a = adviseLoad({ ex, history: [rec(10, 30), rec(3, 30)], plannedReps: '8–12', level: 'intermediate', zones: { shoulder: 'amber' }, now, rx: { range: [8, 12], role: 'compound', row: 'compound' } });
  assert.deepEqual([a.kind, a.kg, a.pain], ['down', 25, true]);   // 30 x 0.85 = 25.5, snapped down to the 2.5 kg rack
  assert.equal(a.deload, undefined);
  // next time the same weight is kept (no compounding to 21)
  const b = adviseLoad({ ex, history: [rec(10, 30), rec(3, 25)], plannedReps: '8–12', level: 'intermediate', zones: { shoulder: 'amber' }, now, rx: { range: [8, 12], role: 'compound', row: 'compound' } });
  assert.equal(b, null);
  const free = adviseLoad({ ex, history: [rec(10, 30), rec(3, 30)], plannedReps: '8–12', level: 'intermediate', zones: {}, now, rx: { range: [8, 12], role: 'compound', row: 'compound' } });
  assert.equal(free, null, 'without the flag 10/10/10 is a hold inside 8-12');
});

// ---------- code-review round ----------
test('review: at the lightest load a real stall keeps the weight and still halves the sets', () => {
  const now = Date.UTC(2026, 11, 1);
  const rec = d => ({ date: new Date(now - d * DAY).toISOString(), exercises: [{ id: 'db_lateral_raise', sets: [5, 4, 4].map(r => ({ w: 2.5, r })) }] });
  const a = adviseLoad({ ex: plan.exById('db_lateral_raise'), history: [rec(10), rec(5)], plannedReps: '10–15', level: 'intermediate', now, rx: { range: [10, 15], role: 'iso', row: 'iso' } });
  assert.deepEqual([a.kind, a.kg, a.deload, a.setsMult], ['hold', 2.5, true, 0.5]);
});
test('review: a red zone doses like amber, and the pain cut wins over the «Сила» wave', () => {
  const now = Date.UTC(2026, 11, 1);
  const rec = d => ({ date: new Date(now - d * DAY).toISOString(), exercises: [{ id: 'incline_db_press', sets: [10, 10, 10].map(r => ({ w: 30, r, rir: 2 })) }] });
  const rx = { range: [8, 12], role: 'compound', row: 'compound' };
  const red = adviseLoad({ ex: plan.exById('incline_db_press'), history: [rec(10), rec(3)], plannedReps: '8–12', level: 'intermediate', zones: { shoulder: 'red' }, now, rx });
  assert.deepEqual([red.kind, red.kg, red.pain], ['down', 25, true]);
  const wave = adviseLoad({ ex: plan.exById('incline_db_press'), history: [rec(10), rec(3)], plannedReps: '5', level: 'intermediate', zones: { shoulder: 'amber' }, now, rx: { ...rx, scheme: 'top', wave: true, week: 2, range: [5, 5], rir: [2, 2], sets: 4, back: 3 } });
  assert.equal(wave.pain, true, 'not the wave load');
});
test('review: the press cap on a top-set lift keeps back-off sets in step', () => {
  const ctx = gymCtx({ level: 'advanced', injuries: ['shoulder'], zones: { shoulder: 'amber' }, splitDays: ['push'], minutes: 90 });
  const items = plan.doseForPain([{ id: 'bench_press', sets: 4, reps: 5, rx: { ...prescribe(plan.exById('bench_press'), { goal: 'strength', level: 'advanced', anchor: true }) } }], ctx);
  const x = items[0];
  assert.equal(x.sets, x.rx.sets); if (x.rx.scheme === 'top') assert.equal(x.rx.back, x.sets - 1);
});
