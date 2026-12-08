// Realistic 6-week PPL history for tests and screenshots.
// buildSeed(now) → full state object for localStorage 'spotter.main'.
const DAYS = {
  push: [['bench_press', 'chest', 'Жим штанги лежачи', 50, 2.5], ['overhead_press', 'shoulders', 'Жим штанги стоячи', 30, 2.5],
    ['incline_db_press', 'chest', 'Жим гантелей на похилій лаві', 18, 1], ['db_lateral_raise', 'side_delts', 'Махи гантелями в сторони', 7, 0.5],
    ['cable_pushdown', 'triceps', 'Розгинання рук на блоці', 20, 2.5]],
  pull: [['lat_pulldown', 'lats', 'Тяга верхнього блока', 45, 2.5], ['barbell_row', 'back', 'Тяга штанги в нахилі', 40, 2.5],
    ['face_pull', 'rear_delts', 'Тяга канату до обличчя', 15, 2.5], ['barbell_curl', 'biceps', 'Згинання рук зі штангою', 20, 2.5],
    ['seated_cable_row', 'back', 'Тяга нижнього блока', 40, 2.5]],
  legs: [['squat', 'quads', 'Присідання зі штангою', 60, 2.5], ['romanian_deadlift', 'hamstrings', 'Румунська тяга', 50, 2.5],
    ['hip_thrust', 'glutes', 'Ягідний міст зі штангою', 60, 5], ['leg_press', 'quads', 'Жим ногами', 100, 5],
    ['standing_calf_raise', 'calves', 'Підйоми на носки стоячи', 40, 2.5]],
};
const ORDER = ['push', 'pull', 'legs'];

export function buildSeed(now = new Date(), { workouts = 14 } = {}) {
  const history = [];
  // Training roughly Mon / Wed / Fri (+ one extra), going back ~6 weeks.
  const offsets = [];
  let d = 1;
  while (offsets.length < workouts) { offsets.push(d); d += [2, 3, 4][offsets.length % 3]; }
  offsets.reverse(); // oldest first
  const lastWeights = {};
  offsets.forEach((daysAgo, i) => {
    const type = ORDER[i % 3];
    const cycle = Math.floor(i / 3);
    const date = new Date(now); date.setDate(date.getDate() - daysAgo); date.setHours(18 + (i % 3), 10 + i * 3 % 40, 0, 0);
    const energy = [4, 3, 4, 5, 3, 2, 4, 3, 4, 4, 5, 3, 4, 4][i] ?? 4;
    const sleep = [7.5, 6.5, 8, 7, 6, 5.5, 7.5, 7, 8, 6.5, 7, 7.5, 8, 7][i] ?? 7;
    const reduced = energy <= 2;
    const sets = reduced ? 3 : 4;
    const exs = DAYS[type].map(([id, muscle, name, base, inc], j) => {
      const skipped = i === 6 && j === 3; // one skipped exercise
      const pain = i === 13 && id === 'barbell_row'; // one pain tag
      const w = base + inc * cycle;
      const reps = 10;
      const list = skipped ? [] : Array.from({ length: pain ? 2 : sets }, (_, k) => ({ w: k === 0 ? w - inc * 2 > 0 ? w - inc * 2 : w : w, r: k === sets - 1 ? 8 : reps }));
      if (!skipped) lastWeights[id] = { w, r: 8, date: date.toISOString() };
      return { id, name, muscle, pain, skipped, swappedFrom: null, sets: list };
    });
    if (i === 4) exs[1] = { ...exs[1], id: 'chest_supported_row', name: 'Тяга гантелей з упором у лаву', swappedFrom: 'barbell_row', sets: exs[1].sets.map(x => ({ ...x, w: 16 })) };
    history.push({
      wid: `w${String(i + 1).padStart(3, '0')}`, date: date.toISOString(), split: 'ppl', dayType: type, where: 'gym',
      checkin: { sleep, energy, pains: [], where: 'gym' },
      notes: reduced ? ['Підходи зменшено: мало енергії'] : [],
      durationMin: 44 + (i * 7) % 18,
      planned: DAYS[type].length * sets,
      fit: [4, 5, 4, 4, 3, 3, 4, 5, 4, 3, 5, 4, 4, 5][i] ?? 4,
      exercises: exs,
    });
  });
  const created = new Date(now); created.setDate(created.getDate() - 45);
  return {
    v: 1, uid: 'SP-7Q4K', secret: 'ABCD2345', createdAt: created.toISOString(), nick: 'Вадим', ref: null,
    profile: { goal: 'gain', level: 'intermediate', location: 'gym', days: 3, injuries: [], equipment: ['barbell', 'dumbbells', 'bench', 'pullup_bar', 'machines', 'cables'] },
    settings: { days: 3, split: 'ppl', restSec: 90, location: 'gym' },
    rotation: workouts, painful: { barbell_row: history[13].date }, lastWeights, history, active: null, queue: [],
    disliked: { skull_crusher: history[3].date }, prefs: {}, lastWhere: 'gym', theme: 'system',
  };
}
