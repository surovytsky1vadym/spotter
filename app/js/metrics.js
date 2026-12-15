// Spotter team metrics (A3: North Star + inputs, AARRR, HEART, research).
// Pure functions over raw events. No DOM, no network, no Date.now() unless passed in.
// Event shape (CONTRACT.md): { id, uid, ts, type, props, v, tz }.

export const DAY_MS = 86400000;
const HOUR_MS = 3600000;

// A check-in counts for the next workout_started of the same user within this window
// (checkin_submitted has no wid in the contract, so we link by time).
export const CHECKIN_LINK_WINDOW_MS = 6 * HOUR_MS;

export const TARGETS = {
  northStar: { min: 1.6, max: 2.0 },
  checkinRate: 0.8,
  memoryLogging: 0.8,
  secondWorkout: 0.6,
  acquisition: 0.5,
  activation: 0.8,
  retentionW4: 0.6,
  referral: 0.2,
  happiness: 4,
  engagement: 2,
  adoption: 0.8,
  taskSuccess: 0.8,
};

// ---------- normalisation ----------

/** Accepts an array, {events:[...]}, or sheet rows with props_json. Returns valid events sorted by time, deduped by id. */
export function normalizeEvents(input) {
  const list = Array.isArray(input) ? input : (input && Array.isArray(input.events) ? input.events : []);
  const seen = new Set();
  const out = [];
  for (const raw of list) {
    if (!raw || typeof raw !== 'object') continue;
    const { id, uid, ts, type } = raw;
    if (typeof id !== 'string' || typeof uid !== 'string' || typeof type !== 'string' || typeof ts !== 'string') continue;
    const t = Date.parse(ts);
    if (!Number.isFinite(t) || seen.has(id)) continue;
    let props = raw.props;
    if (props === undefined && typeof raw.props_json === 'string') {
      try { props = JSON.parse(raw.props_json); } catch { props = {}; }
    }
    if (typeof props === 'string') {
      try { props = JSON.parse(props); } catch { props = {}; }
    }
    if (!props || typeof props !== 'object' || Array.isArray(props)) props = {};
    seen.add(id);
    out.push({ id, uid, ts, type, props, tz: typeof raw.tz === 'string' ? raw.tz : '', t });
  }
  out.sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : 1));
  return aliasUids(out);
}

/** «Почати спочатку» gives a new uid and sends uid_linked { prev, chain }. Every uid in a chain becomes the earliest (canonical) one, so one person is one user. */
export function aliasUids(events) {
  const parent = new Map(); // uid -> the uid it replaced
  for (const e of events) {
    if (e.type !== 'uid_linked') continue;
    const chain = Array.isArray(e.props.chain) ? e.props.chain.filter((x) => typeof x === 'string' && x) : [];
    if (typeof e.props.prev === 'string' && e.props.prev && !chain.includes(e.props.prev)) chain.push(e.props.prev);
    let child = e.uid;
    for (let i = chain.length - 1; i >= 0; i--) {
      if (chain[i] !== child && !parent.has(child)) parent.set(child, chain[i]);
      child = chain[i];
    }
  }
  if (!parent.size) return events;
  const canon = (uid) => {
    const seen = new Set([uid]);
    while (parent.has(uid) && !seen.has(parent.get(uid))) { uid = parent.get(uid); seen.add(uid); }
    return uid;
  };
  return events.map((e) => (parent.has(e.uid) ? { ...e, uid: canon(e.uid) } : e));
}

// ---------- calendar helpers ----------

const fmtCache = new Map();
function dateFormatter(tz) {
  const key = tz || 'UTC';
  if (!fmtCache.has(key)) {
    let f;
    try {
      f = new Intl.DateTimeFormat('en-CA', { timeZone: key, year: 'numeric', month: '2-digit', day: '2-digit' });
    } catch {
      f = new Intl.DateTimeFormat('en-CA', { timeZone: 'UTC', year: 'numeric', month: '2-digit', day: '2-digit' });
    }
    fmtCache.set(key, f);
  }
  return fmtCache.get(key);
}

/** Local calendar date 'YYYY-MM-DD' of an event in its own timezone (UTC fallback). */
export function localDate(t, tz) {
  const parts = dateFormatter(tz).formatToParts(new Date(t));
  const get = (k) => parts.find((p) => p.type === k).value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}

/** Monday of the local week, as 'YYYY-MM-DD'. */
export function weekKey(t, tz) {
  const d = new Date(localDate(t, tz) + 'T00:00:00Z');
  const dow = (d.getUTCDay() + 6) % 7; // 0 = Monday
  d.setUTCDate(d.getUTCDate() - dow);
  return d.toISOString().slice(0, 10);
}

// ---------- shared derivations ----------

const ratio = (num, den) => (den > 0 ? num / den : null);
const byType = (events, type) => events.filter((e) => e.type === type);
const firstBy = (events, type) => {
  const m = new Map();
  for (const e of events) if (e.type === type && !m.has(e.uid)) m.set(e.uid, e);
  return m;
};
const wkey = (uid, wid) => `${uid}|${wid}`;

/** Map "uid|wid" -> checkin_submitted event that preceded that workout_started. */
export function linkCheckinsToWorkouts(events) {
  const linked = new Map();
  const pending = new Map(); // uid -> last unconsumed checkin
  for (const e of events) {
    if (e.type === 'checkin_submitted') {
      if (typeof e.props.wid === 'string') linked.set(wkey(e.uid, e.props.wid), e);
      else pending.set(e.uid, e);
    } else if (e.type === 'workout_started' && typeof e.props.wid === 'string') {
      const k = wkey(e.uid, e.props.wid);
      const c = pending.get(e.uid);
      if (!linked.has(k) && c && e.t - c.t >= 0 && e.t - c.t <= CHECKIN_LINK_WINDOW_MS) linked.set(k, c);
      pending.delete(e.uid);
    }
  }
  return linked;
}

/** workout_started events, first per uid+wid. */
export function startedWorkouts(events) {
  const m = new Map();
  for (const e of events) {
    if (e.type === 'workout_started' && typeof e.props.wid === 'string') {
      const k = wkey(e.uid, e.props.wid);
      if (!m.has(k)) m.set(k, e);
    }
  }
  return m;
}

/** workout_saved events, first per uid+wid. */
export function savedWorkouts(events) {
  const m = new Map();
  for (const e of events) {
    if (e.type === 'workout_saved' && typeof e.props.wid === 'string') {
      const k = wkey(e.uid, e.props.wid);
      if (!m.has(k)) m.set(k, e);
    }
  }
  return m;
}

/** North Star unit: workout_saved whose wid had a check-in. */
export function workoutsWithCheckinAndMemory(events) {
  const linked = linkCheckinsToWorkouts(events);
  return [...savedWorkouts(events).entries()].filter(([k]) => linked.has(k)).map(([, e]) => e);
}

/** week -> Set(uid) of active users (>=1 workout with check-in and saved memory that week, per A3). */
export function activeUsersByWeek(events) {
  const m = new Map();
  for (const e of workoutsWithCheckinAndMemory(events)) {
    const w = weekKey(e.t, e.tz);
    if (!m.has(w)) m.set(w, new Set());
    m.get(w).add(e.uid);
  }
  return m;
}

// ---------- North Star + inputs ----------

export function northStar(events) {
  const ns = workoutsWithCheckinAndMemory(events);
  const weeks = new Map();
  for (const e of ns) {
    const w = weekKey(e.t, e.tz);
    if (!weeks.has(w)) weeks.set(w, { week: w, workouts: 0, users: new Set() });
    const b = weeks.get(w);
    b.workouts += 1;
    b.users.add(e.uid);
  }
  const series = [...weeks.values()]
    .sort((a, b) => (a.week < b.week ? -1 : 1))
    .map((b) => ({ week: b.week, workouts: b.workouts, activeUsers: b.users.size, value: b.workouts / b.users.size }));
  const userWeeks = series.reduce((s, w) => s + w.activeUsers, 0);
  const value = ratio(ns.length, userWeeks);
  return { value, numerator: ns.length, denominator: userWeeks, n: userWeeks, series };
}

/** Input 1: workouts started with a check-in / workouts started. */
export function checkinRate(events) {
  const linked = linkCheckinsToWorkouts(events);
  const started = [...startedWorkouts(events).entries()];
  const num = started.filter(([k]) => linked.has(k)).length;
  const weeks = new Map();
  for (const [k, e] of started) {
    const w = weekKey(e.t, e.tz);
    if (!weeks.has(w)) weeks.set(w, { week: w, num: 0, den: 0 });
    weeks.get(w).den += 1;
    if (linked.has(k)) weeks.get(w).num += 1;
  }
  const series = [...weeks.values()].sort((a, b) => (a.week < b.week ? -1 : 1)).map((w) => ({ ...w, value: w.num / w.den }));
  return { value: ratio(num, started.length), numerator: num, denominator: started.length, n: started.length, series };
}

/** Input 2: workout_saved / workout_started (by wid). Also exercise-level variant from A3 card 1.3. */
export function memoryLoggingRate(events) {
  const started = startedWorkouts(events);
  const saved = savedWorkouts(events);
  let num = 0;
  for (const k of started.keys()) if (saved.has(k)) num += 1;
  let exDone = 0;
  let exPlanned = 0;
  for (const [k, s] of started) {
    const planned = Array.isArray(s.props.exercises) ? s.props.exercises.length : 0;
    exPlanned += planned;
    const sv = saved.get(k);
    if (sv && Number.isFinite(sv.props.done)) exDone += Math.min(sv.props.done, planned || sv.props.done);
  }
  return {
    value: ratio(num, started.size), numerator: num, denominator: started.size, n: started.size,
    exerciseLevel: { value: ratio(exDone, exPlanned), numerator: exDone, denominator: exPlanned },
  };
}

/** Input 3: users with >=2 saved workouts / users with >=1 saved workout. */
export function secondWorkoutRate(events) {
  const counts = new Map();
  for (const e of savedWorkouts(events).values()) counts.set(e.uid, (counts.get(e.uid) || 0) + 1);
  const den = counts.size;
  const num = [...counts.values()].filter((c) => c >= 2).length;
  return { value: ratio(num, den), numerator: num, denominator: den, n: den };
}

// ---------- AARRR ----------

/** Acquisition: users who completed the quiz / invitees (typed in by the team). */
export function acquisition(events, invitees) {
  const quizUsers = firstBy(events, 'quiz_completed').size;
  const den = Number.isFinite(invitees) && invitees > 0 ? invitees : 0;
  return { value: ratio(quizUsers, den), numerator: quizUsers, denominator: den, n: den };
}

/**
 * Activation (AHA): second workout with check-in + saved memory within 14 days of the first check-in.
 * Cohort = users with a first check-in whose 14-day window has closed by `now`, plus anyone already activated.
 */
export function activation(events, now) {
  const firstCheckin = firstBy(events, 'checkin_submitted');
  const nsByUser = groupByUid(workoutsWithCheckinAndMemory(events));
  let num = 0;
  let den = 0;
  for (const [uid, c] of firstCheckin) {
    const list = nsByUser.get(uid) || [];
    const second = list[1];
    const ok = !!second && second.t - c.t <= 14 * DAY_MS;
    if (ok) { num += 1; den += 1; } else if (now - c.t >= 14 * DAY_MS) den += 1;
  }
  return { value: ratio(num, den), numerator: num, denominator: den, n: den, pending: firstCheckin.size - den };
}

/** Retention week 4: active (workout with check-in + memory) on days 22–28 after the quiz. Cohort = quiz users 28+ days old. */
export function retentionWeek4(events, now) {
  const start = firstStartByUser(events);
  const nsByUser = groupByUid(workoutsWithCheckinAndMemory(events));
  let num = 0;
  let den = 0;
  for (const [uid, t0] of start) {
    if (now - t0 < 28 * DAY_MS) continue;
    den += 1;
    const list = nsByUser.get(uid) || [];
    if (list.some((e) => e.t - t0 >= 21 * DAY_MS && e.t - t0 < 28 * DAY_MS)) num += 1;
  }
  return { value: ratio(num, den), numerator: num, denominator: den, n: den, pending: start.size - den };
}

/** Referral: users who arrived with a ref code / all users. Also counts referrers (ref values that are known uids). */
export function referral(events) {
  const users = new Set(events.map((e) => e.uid));
  const referred = new Set();
  const referrers = new Set();
  for (const e of events) {
    if (e.type === 'app_open' && typeof e.props.ref === 'string' && e.props.ref && e.props.ref !== e.uid) {
      referred.add(e.uid);
      if (users.has(e.props.ref)) referrers.add(e.props.ref);
    }
  }
  return { value: ratio(referred.size, users.size), numerator: referred.size, denominator: users.size, n: users.size, referrers: referrers.size };
}

// ---------- HEART ----------

export function happiness(events) {
  const lastByWorkout = new Map();
  for (const e of byType(events, 'fit_rating')) {
    const s = Number(e.props.score);
    if (s >= 1 && s <= 5) lastByWorkout.set(wkey(e.uid, String(e.props.wid ?? e.id)), s);
  }
  const scores = [...lastByWorkout.values()];
  const sum = scores.reduce((a, b) => a + b, 0);
  return { value: ratio(sum, scores.length), numerator: sum, denominator: scores.length, n: scores.length };
}

/** Engagement: check-ins per active user per week (pooled over weeks with active users). */
export function engagement(events) {
  const active = activeUsersByWeek(events);
  const checkinsByWeek = new Map();
  for (const e of byType(events, 'checkin_submitted')) {
    const w = weekKey(e.t, e.tz);
    checkinsByWeek.set(w, (checkinsByWeek.get(w) || 0) + 1);
  }
  let num = 0;
  let den = 0;
  const series = [];
  for (const [w, users] of [...active.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
    const c = checkinsByWeek.get(w) || 0;
    num += c;
    den += users.size;
    series.push({ week: w, checkins: c, activeUsers: users.size, value: c / users.size });
  }
  return { value: ratio(num, den), numerator: num, denominator: den, n: den, series };
}

/** Is this started workout adapted? reduced check-in, a swap on it, or prefilled weights from memory. */
export function adaptedWorkoutKeys(events) {
  const linked = linkCheckinsToWorkouts(events);
  const swapped = new Set(byType(events, 'swap').map((e) => wkey(e.uid, String(e.props.wid))));
  const keys = new Set();
  for (const [k, e] of startedWorkouts(events)) {
    const c = linked.get(k);
    if ((c && c.props.reduced === true) || swapped.has(k) || Number(e.props.prefilled) > 0) keys.add(k);
  }
  return keys;
}

/** Adoption: new users with an adapted workout_started within 7 days of quiz. Cohort = 7+ days old or already adopted. */
export function adoption(events, now) {
  const start = firstStartByUser(events);
  const adapted = adaptedWorkoutKeys(events);
  const started = startedWorkouts(events);
  let num = 0;
  let den = 0;
  for (const [uid, t0] of start) {
    let ok = false;
    for (const [k, e] of started) {
      if (e.uid === uid && adapted.has(k) && e.t - t0 >= 0 && e.t - t0 <= 7 * DAY_MS) { ok = true; break; }
    }
    if (ok) { num += 1; den += 1; } else if (now - t0 >= 7 * DAY_MS) den += 1;
  }
  return { value: ratio(num, den), numerator: num, denominator: den, n: den, pending: start.size - den };
}

/** Task success: first-attempt swaps with no later re-swap (attempt>=2) or skip on the same uid+wid+slot. */
export function taskSuccess(events) {
  const slotOf = (e) => `${e.uid}|${e.props.wid}|${e.props.slot}`;
  const attemptOf = (e) => (Number.isFinite(e.props.attempt) ? e.props.attempt : 1);
  const followUps = events.filter((e) => (e.type === 'swap' && attemptOf(e) >= 2) || e.type === 'swap_skipped');
  const firsts = events.filter((e) => e.type === 'swap' && attemptOf(e) <= 1);
  const ok = firsts.filter((f) => !followUps.some((x) => slotOf(x) === slotOf(f) && x.t >= f.t)).length;
  return { value: ratio(ok, firsts.length), numerator: ok, denominator: firsts.length, n: firsts.length };
}

// ---------- research panel ----------

function countValues(values) {
  const m = new Map();
  for (const v of values) {
    if (v === undefined || v === null || v === '') continue;
    const k = String(v);
    m.set(k, (m.get(k) || 0) + 1);
  }
  return [...m.entries()].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count || (a.label < b.label ? -1 : 1));
}

/** Latest known profile per user: quiz answers overridden by later settings_changed. */
export function latestProfiles(events) {
  const profiles = new Map();
  for (const e of events) {
    if (e.type === 'quiz_completed') {
      const { goal, level, location, days, injuries } = e.props;
      profiles.set(e.uid, { ...(profiles.get(e.uid) || {}), goal, level, location, days, injuries: Array.isArray(injuries) ? injuries : [] });
    } else if (e.type === 'settings_changed' && typeof e.props.field === 'string' && !['__proto__', 'constructor', 'prototype'].includes(e.props.field)) {
      const p = profiles.get(e.uid) || {};
      p[e.props.field] = e.props.to;
      profiles.set(e.uid, p);
    }
  }
  return profiles;
}

export function researchSummary(events) {
  const profiles = [...latestProfiles(events).values()];
  const checkins = byType(events, 'checkin_submitted');
  const splitChosen = byType(events, 'split_chosen');
  const reduced = checkins.filter((c) => c.props.reduced === true).length;
  return {
    splitChosen: countValues(splitChosen.map((e) => e.props.split)),
    splitChanged: countValues(byType(events, 'settings_changed').filter((e) => e.props.field === 'split').map((e) => e.props.to)),
    splitNotFitting: splitChosen.filter((e) => e.props.fits === false).length,
    days: countValues(profiles.map((p) => p.days)),
    goals: countValues(profiles.map((p) => p.goal)),
    levels: countValues(profiles.map((p) => p.level)),
    locations: countValues(profiles.map((p) => p.location)),
    injuries: countValues(profiles.flatMap((p) => (Array.isArray(p.injuries) ? p.injuries : []))),
    energy: countValues(checkins.map((c) => c.props.energy)),
    sleep: countValues(checkins.map((c) => c.props.sleep)),
    reduced: { count: reduced, total: checkins.length, value: ratio(reduced, checkins.length) },
    reducedReasons: countValues(checkins.flatMap((c) => (Array.isArray(c.props.reasons) ? c.props.reasons : []))),
    pains: countValues(checkins.flatMap((c) => (Array.isArray(c.props.pains) ? c.props.pains : []))),
    swapReasons: countValues(byType(events, 'swap').map((e) => e.props.reason)),
    swapNone: byType(events, 'swap_none').length,
    profiles: profiles.length,
  };
}

// ---------- per-user table ----------

export function userTable(events) {
  const users = new Map();
  for (const e of events) {
    if (!users.has(e.uid)) users.set(e.uid, { uid: e.uid, nickname: '', firstSeen: e.ts, lastActive: e.ts, workoutsSaved: 0 });
    const u = users.get(e.uid);
    u.lastActive = e.ts;
    // The app sends `nick` (quiz_completed); older/demo data uses `nickname`.
    const nick = typeof e.props.nick === 'string' ? e.props.nick : e.props.nickname;
    if (typeof nick === 'string' && nick.trim()) u.nickname = nick.trim().slice(0, 40);
  }
  for (const e of savedWorkouts(events).values()) users.get(e.uid).workoutsSaved += 1;
  return [...users.values()].sort((a, b) => (a.firstSeen < b.firstSeen ? -1 : 1));
}

// ---------- helpers ----------

function groupByUid(list) {
  const m = new Map();
  for (const e of list) {
    if (!m.has(e.uid)) m.set(e.uid, []);
    m.get(e.uid).push(e);
  }
  for (const arr of m.values()) arr.sort((a, b) => a.t - b.t);
  return m;
}

/** Trial start per user: first quiz_completed, else first check-in. */
function firstStartByUser(events) {
  const m = new Map();
  for (const [uid, e] of firstBy(events, 'quiz_completed')) m.set(uid, e.t);
  for (const [uid, e] of firstBy(events, 'checkin_submitted')) if (!m.has(uid)) m.set(uid, e.t);
  return m;
}

// ---------- assembled cards ----------

function card(base, result, passFn) {
  const has = result.value !== null && result.value !== undefined;
  return {
    ...base,
    value: has ? result.value : null,
    numerator: result.numerator,
    denominator: result.denominator,
    n: result.n,
    pass: has ? passFn(result.value) : null,
  };
}

/**
 * All metric cards. `unit` is 'ratio' (0–1, shown as %), 'avg' (decimal), or 'none'.
 * pass: true / false / null (no data).
 */
export function computeAll(rawEvents, { invitees = null, now = null } = {}) {
  const events = normalizeEvents(rawEvents);
  const nowMs = Number.isFinite(now) ? now : (events.length ? events[events.length - 1].t : 0);
  const ns = northStar(events);
  const ci = checkinRate(events);
  const ml = memoryLoggingRate(events);
  const sw = secondWorkoutRate(events);
  const acq = acquisition(events, invitees);
  const act = activation(events, nowMs);
  const ret = retentionWeek4(events, nowMs);
  const ref = referral(events);
  const h = happiness(events);
  const eng = engagement(events);
  const ad = adoption(events, nowMs);
  const ts = taskSuccess(events);
  const T = TARGETS;

  const cards = [
    card({ id: 'north_star', group: 'North Star', name: 'North Star', title: 'Тренування з чек-іном і збереженою пам’яттю на активного користувача за тиждень', unit: 'avg',
      targetText: '1,6–2,0 до 2-го тижня',
      formula: 'Кількість workout_saved, перед якими був checkin_submitted ÷ сума активних користувачів по тижнях. Активний = має хоча б одне таке тренування за тиждень (A3, 2.1).' },
      ns, (v) => v >= T.northStar.min),
    card({ id: 'checkin_rate', group: 'Inputs', name: 'Input 1. Weekly check-in rate', title: 'Частка розпочатих тренувань із чек-іном', unit: 'ratio',
      targetText: '≥ 80%',
      formula: 'workout_started, яким передував checkin_submitted (до 6 год, той самий uid) ÷ усі workout_started.' },
      ci, (v) => v >= T.checkinRate),
    card({ id: 'memory_logging', group: 'Inputs', name: 'Input 2. Memory logging rate', title: 'Частка розпочатих тренувань, збережених у пам’ять', unit: 'ratio',
      targetText: '≥ 80%',
      formula: 'workout_saved ÷ workout_started (за унікальним wid). Додатково: виконані вправи ÷ заплановані вправи (варіант картки 1.3).',
      extra: ml.exerciseLevel.value === null ? null : `За вправами: ${ml.exerciseLevel.numerator} з ${ml.exerciseLevel.denominator}` },
      ml, (v) => v >= T.memoryLogging),
    card({ id: 'second_workout', group: 'Inputs', name: 'Input 3. Second workout completion', title: 'Користувачі з 2+ збереженими тренуваннями', unit: 'ratio',
      targetText: '≥ 60%',
      formula: 'Користувачі з ≥ 2 workout_saved ÷ користувачі з ≥ 1 workout_saved.' },
      sw, (v) => v >= T.secondWorkout),
    card({ id: 'acquisition', group: 'AARRR', name: 'Acquisition', title: 'Пройшли квіз серед запрошених', unit: 'ratio',
      targetText: '≥ 50%',
      formula: 'Унікальні uid з quiz_completed ÷ кількість запрошених (вводить команда).',
      extra: acq.denominator ? null : 'Введіть кількість запрошених' },
      acq, (v) => v >= T.acquisition),
    card({ id: 'activation', group: 'AARRR', name: 'Activation', title: 'Друге тренування з чек-іном за 14 днів від першого чек-іну', unit: 'ratio',
      targetText: '≥ 80%',
      formula: 'Користувачі, чиє 2-ге тренування з чек-іном і збереженням відбулося ≤ 14 днів після першого checkin_submitted ÷ користувачі з чек-іном, у яких 14 днів уже минули (або вже активовані).',
      extra: act.pending ? `Ще в процесі: ${act.pending}` : null },
      act, (v) => v >= T.activation),
    card({ id: 'retention_w4', group: 'AARRR', name: 'Retention, week 4', title: 'Активні на 22–28 день після квізу', unit: 'ratio',
      targetText: '≥ 60%',
      formula: 'Користувачі з тренуванням (чек-ін + збереження) на 22–28 день після quiz_completed ÷ користувачі, у яких минуло ≥ 28 днів від квізу.',
      extra: ret.pending ? `Ще не дійшли до 4-го тижня: ${ret.pending}` : null },
      ret, (v) => v >= T.retentionW4),
    card({ id: 'referral', group: 'AARRR', name: 'Referral', title: 'Прийшли за запрошенням', unit: 'ratio',
      targetText: '≥ 20%',
      formula: 'Унікальні uid, у яких app_open мав ref ÷ усі uid. Окремо: скільки користувачів привели когось (ref = відомий uid).',
      extra: `Привели когось: ${ref.referrers}` },
      ref, (v) => v >= T.referral),
    { id: 'revenue', group: 'AARRR', name: 'Revenue', title: 'Перехід із тесту в оплату', unit: 'none', value: null, n: 0, pass: null,
      targetText: '≥ 40% (A3)', notMeasured: true,
      formula: 'Не вимірюється в прототипі: оплати немає. За A3 рахується вручну після 28-денного тесту.' },
    card({ id: 'happiness', group: 'HEART', name: 'H. Happiness', title: 'Середня оцінка «тренування підійшло»', unit: 'avg',
      targetText: '≥ 4,0 з 5',
      formula: 'Сума fit_rating.score ÷ кількість оцінок (остання оцінка на тренування).' },
      h, (v) => v >= T.happiness),
    card({ id: 'engagement', group: 'HEART', name: 'E. Engagement', title: 'Чек-іни на активного користувача за тиждень', unit: 'avg',
      targetText: '≥ 2,0',
      formula: 'Усі checkin_submitted у тижні ÷ активні користувачі тижня; зведено по всіх тижнях з активними користувачами.' },
      eng, (v) => v >= T.engagement),
    card({ id: 'adoption', group: 'HEART', name: 'A. Adoption', title: 'Перше адаптоване тренування за 7 днів', unit: 'ratio',
      targetText: '≥ 80%',
      formula: 'Нові користувачі, які за 7 днів від квізу почали адаптоване тренування (чек-ін з reduced:true, swap у цьому тренуванні або prefilled > 0) ÷ нові користувачі, у яких 7 днів минули (або вже адаптували).',
      extra: ad.pending ? `Ще в процесі: ${ad.pending}` : null },
      ad, (v) => v >= T.adoption),
    card({ id: 'task_success', group: 'HEART', name: 'T. Task success', title: 'Quick Swap з першої спроби', unit: 'ratio',
      targetText: '≥ 80%',
      formula: 'swap з attempt = 1, після якого на тому ж wid і slot не було swap з attempt ≥ 2 і swap_skipped ÷ усі swap з attempt = 1.' },
      ts, (v) => v >= T.taskSuccess),
  ];

  return {
    events,
    now: nowMs,
    cards,
    weekly: { northStar: ns.series, checkinRate: ci.series, engagement: eng.series },
    research: researchSummary(events),
    users: userTable(events),
  };
}

// ---------- formatting + CSV ----------

export function formatValue(c) {
  if (c.notMeasured) return 'Не вимірюється';
  if (c.value === null || c.value === undefined) return 'Немає даних';
  if (c.unit === 'ratio') return `${Math.round(c.value * 100)}%`;
  return c.value.toFixed(2).replace('.', ',');
}

export function statusText(c) {
  if (c.notMeasured) return 'Не вимірюється';
  if (c.pass === null) return 'Недостатньо даних';
  return c.pass ? 'Ціль досягнута' : 'Нижче цілі';
}

function csvCell(v) {
  let s = v === null || v === undefined ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // keep spreadsheets from treating cells as formulas
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function summaryToCSV(cards) {
  const head = ['group', 'metric', 'value', 'value_display', 'target', 'status', 'numerator', 'denominator', 'n', 'formula'];
  const rows = cards.map((c) => [
    c.group, c.name, c.value === null || c.value === undefined ? '' : (Math.round(c.value * 1000) / 1000),
    formatValue(c), c.targetText, statusText(c), c.numerator ?? '', c.denominator ?? '', c.n ?? 0, c.formula,
  ]);
  return [head, ...rows].map((r) => r.map(csvCell).join(',')).join('\n');
}
