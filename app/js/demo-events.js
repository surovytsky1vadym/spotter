// Synthetic events for previewing the team dashboard. NOT real data.
// Deterministic for a given seed so screenshots stay stable.

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const EX = ['bench_press', 'squat', 'incline_db_press', 'goblet_squat', 'lunges_db', 'push_up', 'chest_press_machine', 'bulgarian_split_squat'];
const NICKS = ['Оля', 'Макс', 'Ірина', 'Денис', 'Софія', 'Тарас', 'Аня', 'Богдан', 'Юля', 'Олег'];

/** ~10 users over 5 weeks ending at `now` (ms). */
export function generateDemoEvents({ seed = 6, now = Date.now(), users = 10 } = {}) {
  const r = rng(seed);
  const pick = (arr) => arr[Math.floor(r() * arr.length)];
  const DAY = 86400000;
  const out = [];
  let n = 0;
  const push = (uid, t, type, props) => out.push({ id: `demo_${seed}_${++n}`, uid, ts: new Date(t).toISOString(), type, props, v: 1, tz: 'Europe/Kyiv' });

  for (let u = 0; u < users; u++) {
    const uid = `SP-${(4800 + u * 37).toString()}`;
    const start = now - (35 - Math.floor(r() * 14)) * DAY + Math.floor(r() * 10) * 3600000;
    const days = pick([2, 3, 3, 4, 4, 5]);
    const goal = pick(['muscle', 'strength', 'fat_loss', 'health']);
    const level = pick(['beginner', 'beginner', 'intermediate', 'advanced']);
    const location = pick(['gym', 'gym', 'gym', 'home']);
    const injuries = r() < 0.4 ? [pick(['knee', 'lower_back', 'shoulder', 'wrist'])] : [];
    const split = days <= 3 ? pick(['full_body', 'full_body', 'upper_lower']) : pick(['upper_lower', 'ppl', 'full_body']);
    const ref = u > 2 && r() < 0.3 ? `SP-${4800 + Math.floor(r() * u) * 37}` : undefined;

    push(uid, start, 'app_open', ref ? { standalone: r() < 0.5, ref } : { standalone: r() < 0.5 });
    push(uid, start + 60000, 'quiz_completed', { goal, level, location, days, injuries, nickname: NICKS[u % NICKS.length] });
    push(uid, start + 120000, 'split_chosen', { split, splitDays: days, userDays: days, fits: r() < 0.85, first: true });
    if (r() < 0.25) push(uid, start + 2 * DAY, 'settings_changed', { field: 'split', from: split, to: pick(['full_body', 'upper_lower', 'ppl']) });

    const engagement = 0.35 + r() * 0.6; // per-user chance to train on a planned day
    let w = 0;
    for (let d = 0; d < 35; d++) {
      const t = start + d * DAY + (8 + Math.floor(r() * 10)) * 3600000;
      if (t > now) break;
      if (d % 7 >= days * 2 || (d % 2) !== 0 || r() > engagement) continue;
      const wid = `w${u}_${++w}`;
      const withCheckin = r() < 0.85;
      const energy = pick(['low', 'mid', 'mid', 'high']);
      const sleep = pick(['bad', 'ok', 'ok', 'good']);
      const reduced = energy === 'low' || sleep === 'bad';
      if (withCheckin) {
        push(uid, t, 'checkin_submitted', {
          sleep, energy, pains: injuries.length && r() < 0.3 ? ['squat'] : [], reduced,
          reasons: reduced ? [energy === 'low' ? 'energy' : 'sleep'] : [], where: location,
        });
      }
      const exercises = [pick(EX), pick(EX), pick(EX), pick(EX), pick(EX)];
      push(uid, t + 120000, 'workout_started', { wid, split, dayType: pick(['push', 'pull', 'legs', 'full']), exercises, sets: 15, prefilled: w > 1 ? 3 + Math.floor(r() * 3) : 0 });
      if (r() < 0.35) {
        const slot = Math.floor(r() * 5);
        push(uid, t + 600000, 'swap', { wid, slot, from: exercises[slot], to: pick(EX), reason: pick(['pain', 'busy', 'no_equipment', 'dislike']), attempt: 1 });
        if (r() < 0.2) push(uid, t + 660000, 'swap', { wid, slot, from: exercises[slot], to: pick(EX), reason: 'pain', attempt: 2 });
      }
      if (r() < 0.88) {
        const done = 3 + Math.floor(r() * 3);
        push(uid, t + 3600000, 'workout_saved', { wid, done, skipped: 5 - done, painTags: 0, prefilled: 0, durationMin: 40 + Math.floor(r() * 30), split, dayType: 'full' });
        if (r() < 0.8) push(uid, t + 3660000, 'fit_rating', { wid, score: Math.min(5, 3 + Math.floor(r() * 3)) });
      }
    }
  }
  return out.sort((a, b) => (a.ts < b.ts ? -1 : 1));
}
