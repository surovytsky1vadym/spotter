// Engine phase 1: exercise metadata, pain zones, pattern-keeping swaps, gaps, return path, state migration.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = {};
globalThis.addEventListener = () => {};
globalThis.document = { addEventListener() {}, visibilityState: 'visible' };
globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: k => { delete store[k]; } };

const { EXERCISES, exById, candidates, buildDay, buildDayReport, swapCandidate, easierVariant, movementOf } = await import('../app/js/domain/plan.js');
const { EXMETA, CHAINS, regionsOf, chainOf, meta } = await import('../app/js/data/exmeta.js');
const { blockedFor, stressBlocked, ZONES } = await import('../app/js/domain/stress.js');
const pain = await import('../app/js/domain/pain.js');
const { DAY_TYPES } = await import('../app/js/data/splits.js');
const { AREAS } = await import('../app/js/data/labels.js');
const { migrate, fresh, replace, load, save } = await import('../app/js/core/state.js');
const session = await import('../app/js/core/session.js');

const REGIONS = AREAS.map(a => a.id);
const FULL = ['barbell', 'dumbbells', 'bench', 'pullup_bar', 'machines', 'cables'];
const SMALL_GYM = ['power_rack', 'flat_bench', 'dumbbell_rack', 'cable_crossover', 'lat_pulldown_m', 'seated_row_m', 'leg_press', 'pullup_station'];
const CONFIGS = {
  home: { location: 'home', equipment: ['dumbbells'], gym: null },
  'small gym': { location: 'gym', equipment: FULL, gym: SMALL_GYM },
  'full gym': { location: 'gym', equipment: FULL, gym: null },
};
const ctxOf = (cfg, injuries, zone, level = 'intermediate') => ({
  location: cfg.location, level, injuries, equipment: new Set(cfg.equipment), gym: cfg.gym, exclude: new Set(),
  zones: Object.fromEntries(injuries.map(r => [r, zone])), allow: new Set(),
});

// ---------- metadata ----------
test('metadata: every exercise has a row, regionsOf(meta) is a superset of the legacy loads, chains are real', () => {
  for (const e of EXERCISES) {
    assert.ok(EXMETA[e.id], `no metadata for ${e.id}`);
    const r = regionsOf(e.id);
    for (const l of e.loads || []) assert.ok(r.includes(l), `${e.id}: legacy load ${l} missing from regionsOf`);
  }
  for (const id of Object.keys(EXMETA)) assert.ok(exById(id), `metadata for unknown exercise ${id}`);
  for (const [name, ids] of Object.entries(CHAINS)) {
    assert.equal(new Set(ids).size, ids.length, `${name}: duplicate`);
    for (const id of ids) { assert.ok(exById(id), `${name}: ${id}`); assert.equal(EXMETA[id].pattern, name, `${name}: ${id} is ${EXMETA[id].pattern}`); }
  }
  assert.equal(meta('not_an_exercise', { loads: ['knee'] }).regions[0], 'knee');   // defaults for a new catalogue entry, no crash
});

test('new gentle presses exist with Ukrainian names and technique cues', () => {
  for (const id of ['neutral_grip_db_press', 'cable_chest_press', 'incline_push_up']) {
    const e = exById(id);
    assert.ok(e && /[а-яіїє]/i.test(e.name) && e.cues.length === 3 && e.gentle === true && movementOf(id) === 'hpush', id);
  }
});

test('chain walk always terminates, forward only', () => {
  for (const e of EXERCISES) {
    const chain = chainOf(e.id);
    if (!chain) continue;
    let at = chain.indexOf(e.id), steps = 0;
    while (at < chain.length - 1) { at += 1; steps += 1; assert.ok(steps <= chain.length); }
  }
  // the runtime walk: keep taking the easier variant until none is left
  const ctx = ctxOf(CONFIGS['full gym'], [], 'caution');
  for (const start of ['bench_press', 'squat', 'barbell_row', 'lat_pulldown', 'romanian_deadlift', 'overhead_press']) {
    const w = { exercises: [{ id: start }] };
    let slot = { id: start, muscle: exById(start).muscle, history: [] }, n = 0;
    for (;;) {
      const next = easierVariant(slot, w, ctx);
      if (!next) break;
      assert.ok(++n <= 20, `${start} does not end`);
      assert.ok(chainOf(start).indexOf(next.id) > chainOf(start).indexOf(slot.id));
      slot = { id: next.id, muscle: slot.muscle, history: [] };
      w.exercises = [slot];
    }
  }
});

test('easier variant: bench press -> a gentler press of the same muscle, never a second exercise of today', () => {
  const ctx = ctxOf(CONFIGS['full gym'], [], 'caution');
  const bench = { id: 'bench_press', muscle: 'chest', history: [] };
  const easy = easierVariant(bench, { exercises: [bench] }, ctx);
  assert.ok(easy && movementOf(easy.id) === 'hpush' && easy.muscle === 'chest');
  const busy = easierVariant(bench, { exercises: [bench, { id: easy.id }] }, ctx);
  assert.notEqual(busy?.id, easy.id);
});

test('swap keeps the movement pattern when an allowed exercise of that pattern exists', () => {
  const ctx = ctxOf(CONFIGS['full gym'], [], 'caution');
  for (const id of ['bench_press', 'squat', 'overhead_press', 'barbell_row', 'lat_pulldown', 'romanian_deadlift']) {
    const slot = { id, muscle: exById(id).muscle, history: [] };
    const alt = swapCandidate(slot, { exercises: [slot] }, ctx);
    assert.equal(movementOf(alt.id), movementOf(id), `${id} -> ${alt.id}`);
  }
});

// ---------- pain zones ----------
test('zones: level to zone with the configurable cap (default 3)', () => {
  assert.equal(pain.CAP_DEFAULT, 3);
  assert.deepEqual([0, 2, 3, 4, 5, 6, 9].map(l => pain.zoneForLevel(l)), ['caution', 'caution', 'caution', 'amber', 'amber', 'red', 'red']);
  assert.deepEqual([2, 3, 4, 5, 6].map(l => pain.zoneForLevel(l, 5)), ['caution', 'caution', 'caution', 'caution', 'red']);
  assert.deepEqual([1, 2, 3].map(l => pain.zoneForLevel(l, 2)), ['caution', 'caution', 'amber']);
  assert.equal(pain.clampCap(9), 3); assert.equal(pain.clampCap(1), 3); assert.equal(pain.clampCap('x'), 3); assert.equal(pain.clampCap(5), 5); assert.equal(pain.clampCap(2), 2);
});

test('zones: stress gate per zone, caution is the phase-0 rule', () => {
  const sh = id => ({ id, ...exById(id) });
  assert.ok(blockedFor(sh('bench_press'), 'shoulder', 'caution'));            // sh_endrange:2 provokes
  assert.equal(blockedFor(sh('db_floor_press'), 'shoulder', 'caution'), null);
  assert.equal(blockedFor(sh('incline_db_press'), 'shoulder', 'caution'), null);   // sh_hpress:2 is not a provoking tag
  assert.ok(blockedFor(sh('incline_db_press'), 'shoulder', 'amber'));         // amber: any level >= 2
  assert.equal(blockedFor(sh('db_floor_press'), 'shoulder', 'amber'), null);  // level 1 stays
  assert.ok(blockedFor(sh('db_floor_press'), 'shoulder', 'red'));             // red: any level >= 1
  assert.equal(blockedFor(sh('squat'), 'shoulder', 'red'), null);             // a region the exercise does not load is never judged
  assert.equal(blockedFor(sh('deadbug'), 'shoulder', 'red'), null);
  assert.ok(blockedFor({ id: 'x', loads: ['wrist'] }, 'wrist', 'amber'));     // untagged + loads = blocked in every zone
  assert.equal(stressBlocked(exById('bench_press'), new Set(['shoulder']), { shoulder: 'caution' }, new Set(['bench_press'])), false);   // taken back
  assert.equal(stressBlocked(exById('bench_press'), new Set(['shoulder']), { shoulder: 'amber' }, new Set(['bench_press'])), true);       // not when it got worse
});

test('readings: check-in moves the zone both ways, a tap after a set only worsens', () => {
  const now = '2026-12-01T10:00:00.000Z';
  let e = pain.applyReading(null, 4, { cap: 3, source: 'checkin', now });
  assert.equal(e.zone, 'amber'); assert.equal(e.level, 4);
  e = pain.applyReading(e, 1, { cap: 3, source: 'set', now });
  assert.equal(e.zone, 'amber');                                              // a set tap cannot calm the zone
  e = pain.applyReading(e, 1, { cap: 3, source: 'checkin', now });
  assert.equal(e.zone, 'caution');
  e = pain.applyReading(e, 7, { cap: 3, source: 'set', now });
  assert.equal(e.zone, 'red'); assert.equal(e.clearStreak, 0);
  // three readings that each rise by 2+ end in red even at moderate levels
  let w = pain.applyReading(null, 0, { source: 'checkin', now });
  for (const l of [2, 4]) w = pain.applyReading(w, l, { source: 'checkin', now });
  assert.equal(w.worseStreak, 2);
  assert.equal(pain.applyReading(w, 6, { source: 'checkin', now }).zone, 'red');
});

test('return path: offered after 3 pain-free sessions, only from caution, snooze waits for 3 more', () => {
  let e = pain.newEntry('x');
  assert.equal(pain.offerDue(e, 5), false);
  for (let i = 0; i < 3; i++) e = pain.closeSession(e, null, 'x');
  assert.equal(e.clearStreak, 3); assert.equal(pain.offerDue(e, 5), true);
  assert.equal(pain.offerDue({ ...e, zone: 'amber' }, 5), false); assert.equal(pain.offerDue({ ...e, zone: 'red' }, 5), false);
  assert.equal(pain.offerDue({ ...e, snoozeAt: 5 }, 7), false); assert.equal(pain.offerDue({ ...e, snoozeAt: 5 }, 8), true);
  assert.equal(pain.closeSession(e, 4, 'x').clearStreak, 0);
  assert.equal(pain.returnLoad(100), 70); assert.equal(pain.returnLoad(42.5), 30); assert.equal(pain.returnLoad(0), null);
  assert.deepEqual(['ok', 'mild', 'bad'].map(i => pain.followUpLevel(i)), [0, 3, 4]);
});

// ---------- plans under pain ----------
test('blocked tags never present: every region x zone x setup, all day types and variants, plus swaps', () => {
  for (const region of REGIONS) for (const zone of ['caution', 'amber', 'red']) for (const [name, cfg] of Object.entries(CONFIGS)) for (const level of ['beginner', 'intermediate']) {
    const ctx = ctxOf(cfg, [region], zone, level);
    for (const dt of Object.keys(DAY_TYPES)) for (const v of [0, 1, 2]) {
      const day = buildDay(dt, ctx, 'gain', v);
      for (const x of day) assert.equal(blockedFor(exById(x.id), region, zone), null, `${region}/${zone}/${name}/${level}/${dt}${v}: ${x.id}`);
      const w = { exercises: day.map(x => ({ ...x, history: [] })) };
      for (const slot of w.exercises) {
        const alt = swapCandidate(slot, w, ctx);
        if (alt) assert.equal(blockedFor(alt, region, zone), null, `swap ${slot.id} -> ${alt.id} (${region}/${zone}/${name})`);
      }
    }
  }
});

const FALLBACK_DAYS = 4902, WITH_GAPS = 68366;   // Engine phase 4a: slots stay in their push / pull / legs family and no press fills a freed slot under a shoulder flag, so more days use the fallback (2478 → 4902) and report their gap (61828 → 68366), see docs/spec-changes.md. Earlier: Batch 19 part 2: an intermediate / advanced whole-body day 2 now carries the vertical pull in slot 3, so a flagged shoulder reports it as a gap on 250 more days, 61578 → 61828. Batch 13 part 2: the landmine press (a gentle vertical press) fills more shoulder-flag gaps, 62740 → 61578. Batch A: new day templates (no core slot on delts days, arms and legs at the tail) need the fallback on 480 more days and 3 790 more days report a gap; every one is still reported
const regionSets = [[], ...REGIONS.map(r => [r]), ['shoulder', 'lower_back'], ['knee', 'hip'], ['shoulder', 'elbow', 'wrist'], REGIONS];
test('sweep: injury x zone x location x level x equipment x day type x variant has no silently empty day', () => {
  const eq = { dumbbells: ['dumbbells'], 'dumbbells + bench': ['dumbbells', 'bench'], full: FULL, 'no equipment': [], 'barbell + bench': ['barbell', 'bench'] };
  let days = 0, withGaps = 0, empty = 0, fallbackDays = 0;
  for (const loc of ['home', 'gym']) for (const level of ['beginner', 'returning', 'intermediate', 'advanced'])
    for (const [en, equipment] of Object.entries(eq)) for (const gym of [null, SMALL_GYM]) for (const injuries of regionSets) for (const zone of injuries.length ? ['caution', 'amber', 'red'] : ['caution'])
      for (const dt of Object.keys(DAY_TYPES)) for (const v of [0, 1, 2]) {
        const ctx = { location: loc, level, injuries, equipment: new Set(equipment), gym, exclude: new Set(), zones: Object.fromEntries(injuries.map(r => [r, zone])) };
        const { exercises, gaps } = buildDayReport(dt, ctx, 'gain', v);
        days++;
        const tag = `${loc}/${level}/${en}/${gym ? 'small' : 'all'}/${injuries.join('+') || 'none'}/${zone}/${dt}${v}`;
        if (!exercises.length) { empty++; assert.ok(gaps.length > 0, `empty day without a reported gap: ${tag}`); }
        if (gaps.some(g => g.muscle === 'fallback')) {   // the safe fallback day: nothing in it may load a flagged region beyond its zone
          fallbackDays++;
          for (const x of exercises) for (const r of injuries) assert.equal(blockedFor(exById(x.id), r, zone), null, `fallback ${x.id} loads ${r}/${zone}: ${tag}`);
        }
        if (exercises.length < Math.min(5, DAY_TYPES[dt].slots.length)) assert.ok(gaps.length > 0, `short day without a reported gap: ${tag}`);
        if (gaps.length) withGaps++;
        for (const g of gaps) assert.ok(/[а-яіїє]/i.test(g.why) && g.why.length > 20, `gap text: ${tag}: ${g.why}`);
        assert.equal(new Set(gaps.map(g => g.pattern || g.muscle)).size, gaps.length, `a gap is reported once: ${tag}`);
      }
  assert.equal(days, 114240);
  assert.equal(empty, 0, 'a realistic combination must never give an empty day (safe fallback); only a user who removed every safe exercise can');
  assert.equal(fallbackDays, FALLBACK_DAYS, 'days that needed the fallback');
  assert.equal(withGaps, WITH_GAPS, 'days with at least one reported gap');
  console.log(`# sweep: ${days} days, ${empty} empty, ${fallbackDays} on the fallback, ${withGaps} with at least one gap`);
});

test('P3: shoulder caution, small gym, UL: neutral grip press, no overhead stress, vertical push gap reported once', () => {
  const ctx = { ...ctxOf(CONFIGS['small gym'], ['shoulder'], 'caution'), allow: new Set() };
  const { exercises, gaps } = buildDayReport('upper', ctx, 'gain', 0);
  const ids = exercises.map(x => x.id);
  assert.equal(ids[0], 'neutral_grip_db_press', ids.join());
  assert.ok(ids.includes('landmine_press'), ids.join());   // batch 13: the landmine press (overhead stress 1) is the vertical press that stays, so the slot is not lost
  for (const id of ids) assert.ok((EXMETA[id].stress.sh_overhead || 0) < 2, id);
  assert.equal(gaps.filter(g => g.pattern === 'vpush').length, 0);
  const push = buildDay('push', ctx, 'gain', 0).map(x => x.id);
  assert.ok(push.includes('neutral_grip_db_press') && push.includes('cable_chest_press'), push.join());
});

test('P4: lower back amber, beginner, home dumbbells: goblet squat, no loaded hinge or row-bend, the hinge gap is reported once', () => {
  const ctx = ctxOf(CONFIGS.home, ['lower_back'], 'amber', 'beginner');
  const { exercises, gaps } = buildDayReport('full', ctx, 'maintain', 0);
  const ids = exercises.map(x => x.id);
  assert.ok(ids.some(id => ['squat', 'lunge'].includes(movementOf(id))), ids.join());   // the squat pattern stays (goblet or lunge, both lb <= 1)
  const hinge = gaps.filter(g => g.pattern === 'hinge');                       // the loaded hinge is out: reported once, with the reason
  assert.equal(hinge.length, 1); assert.match(hinge[0].why, /поперек/);
  for (const id of ids) for (const [k, lv] of Object.entries(EXMETA[id].stress)) if (k.startsWith('lb_')) assert.ok(lv <= 1, `${id} ${k}:${lv}`);
  assert.ok(!ids.includes('db_rdl') && !ids.includes('db_bent_over_row'));
});

test('the gentle presses stay out of plans for people without a matching flag', () => {
  const none = ctxOf(CONFIGS['full gym'], [], 'caution');
  for (const m of ['chest']) assert.ok(!candidates(m, none).some(e => e.gentle));
  assert.ok(!candidates('chest', ctxOf(CONFIGS['full gym'], ['knee'], 'caution')).some(e => e.gentle));
  assert.ok(candidates('chest', ctxOf(CONFIGS['full gym'], ['shoulder'], 'caution')).some(e => e.id === 'neutral_grip_db_press'));
});

// ---------- state: v4 -> v5 ----------
test('state v4 -> v5: pain model per flagged region, painCap default, old data untouched, idempotent', () => {
  const v4 = { ...fresh(), v: 4, profile: { goal: 'gain', level: 'beginner', location: 'gym', days: 3, injuries: ['shoulder', 'knee'], equipment: FULL }, history: [{ wid: 'a' }], painful: { x: '2026' } };
  delete v4.model; delete v4.settings.painCap;
  const s = migrate(v4);
  assert.equal(s.v, 9); assert.equal(s.settings.painCap, 3);
  assert.deepEqual(Object.keys(s.model.pain).sort(), ['knee', 'shoulder']);
  for (const e of Object.values(s.model.pain)) assert.deepEqual({ ...e, since: 0, lastChange: 0 }, { zone: 'caution', level: null, since: 0, lastChange: 0, clearStreak: 0, worseStreak: 0, snoozeAt: null });
  assert.deepEqual(s.model.returns, {});
  assert.equal(s.history.length, 1); assert.deepEqual(s.painful, { x: '2026' });
  assert.deepEqual(migrate(JSON.parse(JSON.stringify(s))), s);
});

test('state v5 sanitising: junk zones, levels, regions and returns are dropped', () => {
  const st = { ...fresh(), profile: { goal: 'gain', level: 'beginner', location: 'gym', days: 3, injuries: ['shoulder', 'nonsense'], equipment: FULL },
    settings: { painCap: 9 },
    model: { pain: { shoulder: { zone: 'purple', level: 55, clearStreak: -2, worseStreak: 'x', snoozeAt: 'y', since: 'not a date' }, wrist: { zone: 'red' } },
      returns: { bench_press: { region: 'shoulder', used: true, at: '2026-11-01T00:00:00.000Z' }, nope: { region: 'shoulder' }, squat: { region: 'bogus' }, db_rdl: 'x' } } };
  const s = migrate(st);
  assert.equal(s.settings.painCap, 3);
  assert.deepEqual(Object.keys(s.model.pain), ['shoulder']);
  const e = s.model.pain.shoulder;
  assert.equal(e.zone, 'caution'); assert.equal(e.level, null); assert.equal(e.clearStreak, 0); assert.equal(e.worseStreak, 0); assert.equal(e.snoozeAt, null);
  assert.ok(!Number.isNaN(Date.parse(e.since)));
  assert.deepEqual(Object.keys(s.model.returns), ['bench_press']); assert.equal(s.model.returns.bench_press.used, true);
  assert.equal(migrate({ ...fresh(), model: 'junk', settings: {} }).model.returns && true, true);
  // a flagged region keeps its zone through a round trip; a removed flag drops the entry
  const keep = migrate(JSON.parse(JSON.stringify(migrate({ ...st, model: { pain: { shoulder: { zone: 'amber', level: 4, clearStreak: 2 } }, returns: {} }, settings: { painCap: 4 } }))));
  assert.equal(keep.model.pain.shoulder.zone, 'amber'); assert.equal(keep.model.pain.shoulder.clearStreak, 2); assert.equal(keep.settings.painCap, 4);
  assert.deepEqual(Object.keys(migrate({ ...keep, profile: { ...keep.profile, injuries: [] } }).model.pain), []);
});

// ---------- session: readings, follow-up, return path ----------
test('session: readings change the plan zone; three pain-free sessions offer the return at -30%', () => {
  const st = fresh();
  st.profile = { goal: 'gain', level: 'intermediate', location: 'gym', injuries: ['shoulder'], equipment: FULL };
  st.settings.split = 'fb3'; st.settings.location = 'gym'; st.settings.days = 3;
  replace(st);
  assert.equal(session.ctxFor('gym').zones.shoulder, 'caution');
  session.recordPain('shoulder', 4, 'checkin');
  assert.equal(session.ctxFor('gym').zones.shoulder, 'amber');
  session.recordPain('shoulder', 5, 'set');
  assert.equal(load().model.pain.shoulder.zone, 'amber');
  session.recordPain('shoulder', 2, 'checkin');
  assert.equal(session.ctxFor('gym').zones.shoulder, 'caution');
  assert.equal(session.recordPain('knee', 2), null);                         // not a flagged region
  assert.equal(session.returnOffer('gym'), null);                            // no clear sessions yet

  session.recordPain('shoulder', 0, 'checkin');                              // today: no pain
  // three workouts that load the shoulder without pain
  for (let i = 0; i < 3; i++) {
    const w = session.startWorkout({ sleep: 8, energy: 4, pains: [], where: 'gym' });
    w.exercises.forEach(x => { x.log.forEach(l => { l.w = '20'; l.done = true; }); });
    session.commitWorkout();
  }
  assert.equal(load().model.pain.shoulder.clearStreak, 3);
  const offer = session.returnOffer('gym');
  assert.ok(offer && offer.region === 'shoulder', JSON.stringify(offer));
  assert.ok(blockedFor(exById(offer.id), 'shoulder', 'caution'));
  session.snoozeReturn('shoulder');
  assert.equal(session.returnOffer('gym'), null);
  load().model.pain.shoulder.snoozeAt = 0; save();                           // 3 more sessions later
  const again = session.returnOffer('gym');
  assert.equal(again.id, offer.id);
  session.takeBack('shoulder', offer.id);
  assert.ok(session.ctxFor('gym').allow.has(offer.id));
  // the first session back starts 30% lighter than the last logged weight
  load().lastWeights[offer.id] = { w: 100, r: 5, date: 'x' };
  assert.equal(session.slotFor(offer.id, exById(offer.id).muscle, 4, 10).log[0].w, '70');
  // amber ends the offer and hides the exercise again
  session.recordPain('shoulder', 4, 'checkin');
  assert.equal(session.returnOffer('gym'), null);
  assert.ok(!candidates(exById(offer.id).muscle, session.ctxFor('gym')).some(e => e.id === offer.id && blockedFor(e, 'shoulder', 'amber')));
});

test('session: a workout with a pain reading above 1 does not count as pain-free; a pain swap raises the worsening streak', () => {
  const st = fresh();
  st.profile = { goal: 'gain', level: 'intermediate', location: 'gym', injuries: ['shoulder'], equipment: FULL };
  st.settings.split = 'fb3'; st.settings.location = 'gym'; st.settings.days = 3;
  replace(st);
  session.recordPain('shoulder', 0, 'checkin');
  let w = session.startWorkout({ sleep: 8, energy: 4, pains: [], where: 'gym' });
  w.exercises.forEach(x => x.log.forEach(l => { l.w = '20'; l.done = true; }));
  session.commitWorkout();
  assert.equal(load().model.pain.shoulder.clearStreak, 1);
  session.recordPain('shoulder', 4, 'checkin');
  w = session.startWorkout({ sleep: 8, energy: 4, pains: [], where: 'gym' });
  // the first shoulder-loading slot that has a gentler stand-in (the landmine press is the only shoulder-safe vertical press, so it has none)
  const i = w.exercises.findIndex(x => x.muscle === 'chest' && session.regionsFor(x.id).includes('shoulder'));
  assert.ok(i >= 0);
  assert.equal(session.quickSwap(i, 'pain').ok, true);                       // «Болить» as the swap reason
  assert.equal(load().model.pain.shoulder.worseStreak, 2);                   // 0 -> 4 at the check-in, then the pain swap
  w.exercises.forEach(x => x.log.forEach(l => { l.w = '20'; l.done = true; }));
  session.commitWorkout();
  assert.equal(load().model.pain.shoulder.clearStreak, 0);
});

// ---------- review fixes ----------
test('fallback day: a bodyweight home legs day with a hip flag is not empty; only a user who removed every safe exercise gets a bare gap', () => {
  const ctx = { location: 'home', level: 'beginner', injuries: ['hip'], equipment: new Set(), gym: null, exclude: new Set(), zones: { hip: 'caution' } };
  const { exercises, gaps } = buildDayReport('legs', ctx, 'gain', 0);
  assert.ok(exercises.length >= 1 && exercises.length <= 3, exercises.map(x => x.id).join());
  for (const x of exercises) assert.equal(blockedFor(exById(x.id), 'hip', 'caution'), null, x.id);
  assert.ok(gaps.some(g => g.muscle === 'fallback' && /щадні/.test(g.why)));
  assert.ok(gaps.some(g => g.muscle !== 'fallback'), 'the empty slots are still reported');
  // a non-empty day is untouched
  assert.ok(!buildDayReport('legs', { ...ctx, injuries: [], zones: {} }, 'gain', 0).gaps.some(g => g.muscle === 'fallback'));
  // everything flagged and red: the one exercise that loads nothing
  const all = buildDayReport('legs', { ...ctx, injuries: REGIONS, zones: Object.fromEntries(REGIONS.map(r => [r, 'red'])) }, 'gain', 0);
  assert.deepEqual(all.exercises.map(x => x.id), ['dead_bug']);
  // genuinely impossible: the user removed every exercise that is left -> empty plus a reported gap
  const left = new Set(EXERCISES.filter(e => e.home).map(e => e.id));
  const none = buildDayReport('legs', { ...ctx, exclude: left }, 'gain', 0);
  assert.equal(none.exercises.length, 0); assert.ok(none.gaps.length > 0);
});

test('returned exercise bypasses the gate only for the region it was taken back for', () => {
  const bench = exById('bench_press');                                        // blocked at caution by the shoulder (sh_endrange:2)
  const withBack = new Map([['bench_press', 'shoulder']]);
  assert.equal(stressBlocked(bench, new Set(['shoulder']), { shoulder: 'caution' }, withBack), false);
  const both = { ...bench, loads: [...bench.loads, 'knee'] };               // also blocked by an untagged knee load
  assert.equal(stressBlocked(both, new Set(['shoulder', 'knee']), { shoulder: 'caution', knee: 'caution' }, withBack), true);
  assert.equal(stressBlocked(both, new Set(['shoulder', 'knee']), { shoulder: 'caution', knee: 'caution' }, new Set(['bench_press'])), false);   // the plain Set keeps its any-region meaning
  assert.equal(stressBlocked(bench, new Set(['shoulder']), { shoulder: 'amber' }, withBack), true);
});

test('worsening streak from pain swaps cannot keep the zone red after a pain-free reading', () => {
  const now = '2026-12-01T10:00:00.000Z';
  let e = pain.applyReading(null, 0, { source: 'checkin', now });
  for (let i = 0; i < 3; i++) e = pain.applyPainSwap(e, now);
  assert.equal(e.zone, 'red');
  const back = pain.applyReading(e, 1, { source: 'checkin', now });          // rose by 1, but it is pain-free
  assert.equal(back.worseStreak, 0); assert.equal(back.zone, 'caution');
  assert.equal(pain.applyReading(e, 0, { source: 'checkin', now }).zone, 'caution');
});

test('stale amber/red expire to caution; a fresh confirmation keeps them; caution never expires', () => {
  const t0 = Date.parse('2026-12-01T10:00:00.000Z'), day = 864e5;
  const red = pain.applyReading(null, 7, { source: 'checkin', now: new Date(t0).toISOString() });
  assert.equal(red.zone, 'red');
  assert.equal(pain.currentZone(red, t0 + 13 * day), 'red');
  assert.equal(pain.currentZone(red, t0 + 15 * day), 'caution');
  assert.equal(pain.currentZone(red, null), 'red');                          // no clock: unchanged
  const again = pain.applyReading(red, 7, { source: 'checkin', now: new Date(t0 + 14 * day).toISOString() });
  assert.equal(pain.currentZone(again, t0 + 20 * day), 'red');
  assert.deepEqual(pain.zonesOf({ shoulder: red }, ['shoulder', 'knee'], t0 + 30 * day), { shoulder: 'caution', knee: 'caution' });
  // an entry without readAt (migrated) falls back to lastChange
  assert.equal(pain.currentZone({ zone: 'amber', lastChange: new Date(t0).toISOString() }, t0 + 30 * day), 'caution');
  assert.equal(pain.currentZone({ zone: 'amber', lastChange: 'junk', since: 'junk' }, t0), 'amber');
  // migration keeps readAt
  const st = { ...fresh(), profile: { goal: 'gain', level: 'beginner', location: 'gym', days: 3, injuries: ['shoulder'], equipment: FULL }, model: { pain: { shoulder: { zone: 'red', level: 7, readAt: new Date(t0).toISOString() } }, returns: {} } };
  assert.equal(migrate(JSON.parse(JSON.stringify(migrate(st)))).model.pain.shoulder.readAt, new Date(t0).toISOString());
});

test('threshold change re-derives the zone from the last level (not a red from a worsening streak)', () => {
  const now = '2026-12-01T10:00:00.000Z';
  const e = pain.applyReading(null, 4, { cap: 3, source: 'checkin', now });
  assert.equal(e.zone, 'amber');
  assert.equal(pain.recap(e, 5, now).zone, 'caution'); assert.equal(pain.recap(e, 2, now).zone, 'amber');
  assert.equal(pain.recap({ ...e, zone: 'red', worseStreak: 3 }, 5, now).zone, 'red');
  assert.equal(pain.recap({ ...pain.newEntry(now) }, 5, now).zone, 'caution');   // never reported: unchanged
});

test('session: a stale red does not come back through a harmless tap; a session with the region only in skipped exercises does not count', () => {
  const st = fresh();
  st.profile = { goal: 'gain', level: 'intermediate', location: 'gym', injuries: ['shoulder'], equipment: FULL };
  st.settings.split = 'fb3'; st.settings.location = 'gym'; st.settings.days = 3;
  replace(st);
  session.recordPain('shoulder', 7, 'checkin');
  load().model.pain.shoulder.readAt = new Date(Date.now() - 20 * 864e5).toISOString(); save();
  assert.equal(session.ctxFor('gym').zones.shoulder, 'caution');
  assert.equal(session.recordPain('shoulder', 0, 'set').zone, 'caution');
  session.recordPain('shoulder', 0, 'checkin');
  const w = session.startWorkout({ sleep: 8, energy: 4, pains: [], where: 'gym' });
  w.exercises.forEach(x => { if (!session.regionsFor(x.id).includes('shoulder')) x.log.forEach(l => { l.w = '20'; l.done = true; }); });   // the shoulder exercises are left untouched = skipped
  session.commitWorkout();
  assert.equal(load().model.pain.shoulder.clearStreak, 0);
  const w2 = session.startWorkout({ sleep: 8, energy: 4, pains: [], where: 'gym' });
  w2.exercises.forEach(x => x.log.forEach(l => { l.w = '20'; l.done = true; }));
  session.commitWorkout();
  assert.equal(load().model.pain.shoulder.clearStreak, 1);
});
