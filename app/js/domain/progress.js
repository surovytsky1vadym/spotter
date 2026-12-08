// Progress maths. Pure functions over state.history (v1 record shape + `planned`).
// Record: { wid, date, split, dayType, where, checkin, notes, durationMin, planned, fit?,
//           exercises: [{ id, name, muscle, pain, skipped, swappedFrom, sets: [{ w, r }] }] }

const DAY = 864e5;

export const e1rm = (w, r) => {
  if (!(w > 0) || !(r > 0)) return 0;
  return r === 1 ? w : w * (1 + r / 30); // Epley
};
const round1 = n => Math.round(n * 10) / 10;

const history = state => (Array.isArray(state?.history) ? state.history : [])
  .filter(r => r && r.date && Array.isArray(r.exercises))
  .slice()
  .sort((a, b) => new Date(a.date) - new Date(b.date));

export function weekStart(d = new Date()) {
  const x = new Date(d);
  const day = (x.getDay() + 6) % 7; // Monday first
  x.setHours(0, 0, 0, 0);
  x.setDate(x.getDate() - day);
  return x;
}
const dayKey = d => { const x = new Date(d); return `${x.getFullYear()}-${x.getMonth() + 1}-${x.getDate()}`; };
const startOfDay = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };

export const doneSets = rec => rec.exercises.reduce((a, x) => a + (x.skipped ? 0 : (x.sets || []).length), 0);
export const volume = rec => rec.exercises.reduce((a, x) =>
  a + (x.skipped ? 0 : (x.sets || []).reduce((b, s) => b + (Number(s.w) || 0) * (Number(s.r) || 0), 0)), 0);

// Per-record summary used by cards (history feed, home recent activity).
export function recordStats(rec) {
  const done = rec.exercises.filter(x => !x.skipped && (x.sets || []).length);
  return {
    sets: doneSets(rec),
    planned: rec.planned || rec.exercises.reduce((a, x) => a + (x.sets?.length || 0), 0),
    volume: Math.round(volume(rec)),
    minutes: rec.durationMin || 0,
    exercises: done.length,
    skipped: rec.exercises.filter(x => x.skipped).length,
    pain: rec.exercises.filter(x => x.pain).length,
    swapped: rec.exercises.filter(x => x.swappedFrom).length,
    muscles: [...new Set(done.map(x => x.muscle))],
  };
}

// This week vs targets: the three activity rings.
export function weekSummary(state, now = new Date()) {
  const start = weekStart(now);
  const recs = history(state).filter(r => new Date(r.date) >= start && new Date(r.date) <= now);
  const days = Number(state?.settings?.days) || 3;
  const sets = recs.reduce((a, r) => a + doneSets(r), 0);
  const checkins = recs.filter(r => r.checkin && r.checkin.energy != null).length;
  return {
    workouts: recs.length, workoutsTarget: days,
    sets, setsTarget: days * 18,
    checkins, checkinsTarget: days,
    volume: Math.round(recs.reduce((a, r) => a + volume(r), 0)),
    minutes: recs.reduce((a, r) => a + (r.durationMin || 0), 0),
  };
}

// Volume of this week so far vs the same point of last week (Monday 00:00 -> same weekday/time minus 7 days).
// A partial week is never compared with a whole one. delta is null when last week had nothing by then.
export function weekOverWeek(state, now = new Date()) {
  const start = weekStart(now);
  const lastStart = new Date(start); lastStart.setDate(lastStart.getDate() - 7);
  const lastCut = new Date(now); lastCut.setDate(lastCut.getDate() - 7);
  const cur = weekSummary(state, now).volume;
  const prev = Math.round(history(state).filter(r => { const d = new Date(r.date); return d >= lastStart && d <= lastCut; }).reduce((a, r) => a + volume(r), 0));
  return { cur, prev, delta: prev > 0 ? Math.round(((cur - prev) / prev) * 100) : null };
}

// Consecutive weeks with at least one workout. The current week counts only if it has one,
// but an empty current week does not break the streak (the week is not over yet).
export function streak(state, now = new Date()) {
  const recs = history(state);
  const weeks = new Set(recs.map(r => weekStart(r.date).getTime()));
  let cur = weekStart(now);
  const thisWeek = weeks.has(cur.getTime());
  if (!thisWeek) cur.setDate(cur.getDate() - 7);
  let n = 0;
  while (weeks.has(weekStart(cur).getTime())) { n++; cur.setDate(cur.getDate() - 7); }
  // Consecutive training days ending today or yesterday.
  const daySet = new Set(recs.map(r => dayKey(r.date)));
  let d = startOfDay(now);
  if (!daySet.has(dayKey(d))) d.setDate(d.getDate() - 1);
  let days = 0;
  while (daySet.has(dayKey(d))) { days++; d.setDate(d.getDate() - 1); }
  return { weeks: n, days, thisWeek };
}

export function totals(state) {
  const recs = history(state);
  return {
    workouts: recs.length,
    sets: recs.reduce((a, r) => a + doneSets(r), 0),
    volume: Math.round(recs.reduce((a, r) => a + volume(r), 0)),
    minutes: recs.reduce((a, r) => a + (r.durationMin || 0), 0),
    first: recs[0]?.date || null,
  };
}

// Best values per exercise over the given records.
function bests(recs) {
  const out = new Map();
  for (const r of recs) {
    for (const x of r.exercises) {
      if (x.skipped) continue;
      for (const s of x.sets || []) {
        const w = Number(s.w) || 0, reps = Number(s.r) || 0;
        let b = out.get(x.id);
        if (!b) { b = { id: x.id, name: x.name, muscle: x.muscle, weight: null, e1rm: null, sessions: new Set() }; out.set(x.id, b); }
        b.sessions.add(r.wid);
        b.name = x.name || b.name;
        if (w > 0 && (!b.weight || w > b.weight.w || (w === b.weight.w && reps > b.weight.r))) b.weight = { w, r: reps, date: r.date, wid: r.wid };
        const e = e1rm(w, reps);
        if (e > 0 && (!b.e1rm || e > b.e1rm.value)) b.e1rm = { value: round1(e), w, r: reps, date: r.date, wid: r.wid };
      }
    }
  }
  return out;
}

// Personal records: best top-set weight and best estimated 1RM per exercise, latest PR first.
export function prs(state) {
  return [...bests(history(state)).values()]
    .filter(b => b.weight)
    .map(b => ({ id: b.id, name: b.name, muscle: b.muscle, weight: b.weight, e1rm: b.e1rm, sessions: b.sessions.size }))
    .sort((a, b) => new Date(b.weight.date) - new Date(a.weight.date) || b.weight.w - a.weight.w);
}

// PRs set by `record` compared with everything saved before it. First-ever attempts are not PRs.
export function newPRs(state, record) {
  if (!record) return [];
  const before = history(state).filter(r => r.wid !== record.wid && new Date(r.date) < new Date(record.date || Date.now()));
  const prev = bests(before);
  const cur = bests([{ ...record, date: record.date || new Date().toISOString() }]);
  const out = [];
  for (const [id, c] of cur) {
    const p = prev.get(id);
    if (!p || !c.weight) continue;
    if (p.weight && c.weight.w > p.weight.w) out.push({ id, name: c.name, kind: 'weight', value: c.weight.w, reps: c.weight.r, prev: p.weight.w });
    else if (p.e1rm && c.e1rm && c.e1rm.value > p.e1rm.value) out.push({ id, name: c.name, kind: 'e1rm', value: c.e1rm.value, w: c.e1rm.w, reps: c.e1rm.r, prev: p.e1rm.value });
  }
  return out;
}

// Records in the strict sense, the one definition the workout detail, Home and the finish screen already use (newPRs): a best that beat an earlier result.
// A first attempt is a starting point, not a record. → the prs() rows whose best weight or best e1RM came in a session that newPRs flags for that exercise.
export function records(state) {
  const flagged = new Map();                                   // wid -> Set of exercise ids that session set a record on
  for (const r of history(state)) flagged.set(r.wid, new Set(newPRs(state, r).map(p => p.id)));
  return prs(state).filter(p => flagged.get(p.weight.wid)?.has(p.id) || (p.e1rm && flagged.get(p.e1rm.wid)?.has(p.id)));
}

// One point per session where the exercise was done: top-set weight and best e1RM.
export function exerciseSeries(state, id) {
  const out = [];
  for (const r of history(state)) {
    const x = r.exercises.find(e => e.id === id && !e.skipped && (e.sets || []).length);
    if (!x) continue;
    let top = null, best = 0, vol = 0;
    for (const s of x.sets) {
      const w = Number(s.w) || 0, reps = Number(s.r) || 0;
      if (!top || w > top.w || (w === top.w && reps > top.r)) top = { w, r: reps };
      best = Math.max(best, e1rm(w, reps));
      vol += w * reps;
    }
    out.push({ x: new Date(r.date), y: top.w, reps: top.r, e1rm: round1(best), volume: Math.round(vol), sets: x.sets.map(s => ({ w: Number(s.w) || 0, r: Number(s.r) || 0 })), wid: r.wid, pain: !!x.pain });
  }
  return out;
}

// Exercises the user has logged, most recent first, with a compact trend.
export function exerciseIndex(state) {
  const map = new Map();
  for (const r of history(state)) {
    for (const x of r.exercises) {
      if (x.skipped || !(x.sets || []).length) continue;
      const top = Math.max(...x.sets.map(s => Number(s.w) || 0));
      let m = map.get(x.id);
      if (!m) { m = { id: x.id, name: x.name, muscle: x.muscle, sessions: 0, first: top, last: top, best: top, lastDate: r.date, tops: [] }; map.set(x.id, m); }
      m.sessions++; m.last = top; m.best = Math.max(m.best, top); m.lastDate = r.date; m.name = x.name || m.name;
      m.tops.push(top);
    }
  }
  return [...map.values()].map(m => ({ ...m, delta: round1(m.last - m.first) }))
    .sort((a, b) => new Date(b.lastDate) - new Date(a.lastDate));
}

// Weekly tonnage for the last `weeks` weeks, oldest first, the current week last.
export function weeklyVolume(state, weeks = 8, now = new Date()) {
  const recs = history(state);
  const cur = weekStart(now);
  const out = [];
  for (let i = weeks - 1; i >= 0; i--) {
    const start = new Date(cur); start.setDate(start.getDate() - i * 7);
    const end = new Date(start); end.setDate(end.getDate() + 7);
    const wk = recs.filter(r => { const d = new Date(r.date); return d >= start && d < end; });
    out.push({
      start, label: `${start.getDate()}.${String(start.getMonth() + 1).padStart(2, '0')}`,
      value: Math.round(wk.reduce((a, r) => a + volume(r), 0)),
      sets: wk.reduce((a, r) => a + doneSets(r), 0),
      workouts: wk.length,
      current: i === 0,
    });
  }
  return out;
}

// Daily activity for the heatmap: last `weeks` full weeks ending with the current one (Mon..Sun columns).
export function activityDays(state, weeks = 12, now = new Date()) {
  const recs = history(state);
  const byDay = new Map();
  for (const r of recs) {
    const k = dayKey(r.date);
    const v = byDay.get(k) || { sets: 0, volume: 0, workouts: 0, dayType: r.dayType };
    v.sets += doneSets(r); v.volume += volume(r); v.workouts++;
    byDay.set(k, v);
  }
  const first = weekStart(now); first.setDate(first.getDate() - (weeks - 1) * 7);
  const today = startOfDay(now);
  const out = [];
  for (let i = 0; i < weeks * 7; i++) {
    const d = new Date(first); d.setDate(first.getDate() + i);
    const v = byDay.get(dayKey(d));
    out.push({ date: d, value: v ? v.sets : 0, workouts: v?.workouts || 0, dayType: v?.dayType || null, future: d > today });
  }
  return out;
}

// Sets per muscle in the last `days` days (primary 1, secondary 0.5) → for "muscles this week".
export function muscleSets(state, { days = 7, now = new Date(), secondaryOf = () => [] } = {}) {
  const since = now.getTime() - days * DAY;
  const out = {};
  for (const r of history(state)) {
    const t = new Date(r.date).getTime();
    if (t < since || t > now.getTime()) continue;
    for (const x of r.exercises) {
      if (x.skipped) continue;
      const n = (x.sets || []).length;
      if (!n) continue;
      out[x.muscle] = (out[x.muscle] || 0) + n;
      for (const m of secondaryOf(x.id, x.muscle)) if (m !== x.muscle) out[m] = (out[m] || 0) + n * 0.5;
    }
  }
  return out;
}

// Last saved sets for an exercise (for exercise detail).
export function lastSession(state, id) {
  const s = exerciseSeries(state, id);
  return s.length ? s[s.length - 1] : null;
}

// ---------- achievements ----------
// Plate badges. Each def: id, title (UA), short label on the plate, test over the (sorted) history → date earned | null.
export const ACHIEVEMENTS = [
  { id: 'first', title: 'Перше тренування', plate: '1', hint: 'Збережи перше тренування',
    test: recs => recs[0]?.date || null },
  { id: 'first_pr', title: 'Перший рекорд', plate: 'PR', hint: 'Побий свою найкращу вагу у вправі',
    test: recs => { for (let i = 1; i < recs.length; i++) if (newPRs({ history: recs.slice(0, i) }, recs[i]).length) return recs[i].date; return null; } },
  { id: 's5', title: '5 тренувань', plate: '5', hint: 'Збережи 5 тренувань', test: recs => recs[4]?.date || null },
  { id: 's10', title: '10 тренувань', plate: '10', hint: 'Збережи 10 тренувань', test: recs => recs[9]?.date || null },
  { id: 's25', title: '25 тренувань', plate: '25', hint: 'Збережи 25 тренувань', test: recs => recs[24]?.date || null },
  { id: 'streak4', title: '4 тижні поспіль', plate: '×4', hint: 'Тренуйся хоча б раз на тиждень 4 тижні поспіль',
    test: recs => {
      let run = 0, prev = null;
      for (const r of recs) {
        const w = weekStart(r.date).getTime();
        if (w === prev) continue;
        run = prev != null && w - prev <= 8 * 864e5 ? run + 1 : 1;
        prev = w;
        if (run >= 4) return r.date;
      }
      return null;
    } },
  { id: 't10', title: '10 тонн загалом', plate: '10т', hint: 'Підніми разом 10 000 кг',
    test: recs => { let acc = 0; for (const r of recs) { acc += volume(r); if (acc >= 10000) return r.date; } return null; } },
];

// All achievements with earned date (or null), in definition order.
export function achievements(state) {
  const recs = history(state);
  return ACHIEVEMENTS.map(({ test, ...a }) => ({ ...a, date: test(recs) }));
}

// Achievements unlocked by `record` (compared with history before it). For the Finish screen.
export function newAchievements(state, record) {
  if (!record) return [];
  const before = history(state).filter(r => r.wid !== record.wid && new Date(r.date) <= new Date(record.date || Date.now()));
  const after = [...before, { ...record, date: record.date || new Date().toISOString() }].sort((a, b) => new Date(a.date) - new Date(b.date));
  return ACHIEVEMENTS.filter(a => !a.test(before) && a.test(after)).map(({ test, ...a }) => ({ ...a, date: record.date || new Date().toISOString() }));
}
