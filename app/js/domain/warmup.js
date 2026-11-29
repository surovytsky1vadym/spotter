// General warm-up (3-5 min before the workout) and cool-down (2-3 min after). Pure: no DOM, no state.
// Moves that load an injured area (areas from the injury body map: knee, lower_back, shoulder, elbow, wrist, neck, hip)
// are left out; the rest of the list is topped up from the safe moves so the block never shrinks below 3 moves.

const M = (name, dose, loads = []) => ({ name, dose, loads });

const CARDIO = M('Легкий кардіо-старт: ходьба або велотренажер', '2 хв');
const UPPER = [
  M('Кола руками', '10 вперед і 10 назад', ['shoulder']),
  M('Кола зап’ястями', '10 в кожен бік', ['wrist']),
  M('Розворот грудного відділу на колінах', '8 на сторону'),
  M('Нахили й повороти шиї', '5 в кожен бік повільно', ['neck']),
  M('Віджимання від лави або стіни', '10 повторень', ['shoulder', 'wrist', 'elbow']),
  M('Зведення лопаток', '12 повторень'),
  M('Кішка-корова', '8 повторень'),
];
const LOWER = [
  M('Присід із власною вагою', '10 повторень', ['knee', 'hip']),
  M('Махи ногою вперед-назад', '10 на ногу', ['hip']),
  M('Місток для сідниць', '12 повторень'),
  M('Підйоми на носки', '15 повторень'),
  M('Кола в гомілкостопі', '10 в кожен бік'),
  M('Розворот грудного відділу на колінах', '8 на сторону'),
  M('Нахил з прямою спиною без ваги', '8 повторень', ['lower_back']),
];
const FULL = [UPPER[0], LOWER[2], LOWER[0], UPPER[5], LOWER[1], UPPER[2], LOWER[3]];

const COOL = {
  upper: [M('Розтяжка грудей біля одвірка', '30 с на сторону', ['shoulder']), M('Розтяжка спини: руки на лаву, таз назад', '30 с', ['shoulder']),
    M('Розтяжка трицепса за головою', '30 с на руку', ['shoulder', 'elbow']), M('Розтяжка передпліч', '20 с на руку', ['wrist']), M('Поза дитини', '40 с'), M('Спокійне дихання лежачи', '1 хв')],
  lower: [M('Розтяжка квадрицепса стоячи', '30 с на ногу', ['knee']), M('Розтяжка задньої поверхні стегна', '30 с на ногу', ['lower_back']),
    M('Розтяжка сідниць лежачи', '30 с на сторону', ['hip']), M('Розтяжка литок біля стіни', '30 с на ногу'), M('Поза дитини', '40 с'), M('Спокійне дихання лежачи', '1 хв')],
};
COOL.full = [COOL.upper[0], COOL.lower[1], COOL.lower[2], COOL.lower[3], COOL.upper[4], COOL.upper[5]];

const LOWER_DAYS = new Set(['legs', 'lower']);
const FULL_DAYS = new Set(['full', 'push_full', 'pull_full']);
export const regionOf = dayType => (LOWER_DAYS.has(dayType) ? 'lower' : FULL_DAYS.has(dayType) ? 'full' : 'upper');

const safe = (list, hurt) => list.filter(m => !m.loads.some(a => hurt.has(a)));

// → { minutes, moves: [{ name, dose }], spared: [area] }  (spared: injured areas that removed at least one move)
export function generalWarmup(dayType, injuries = []) {
  const r = regionOf(dayType), hurt = new Set(injuries);
  const pool = r === 'lower' ? LOWER : r === 'full' ? FULL : UPPER;
  const moves = [CARDIO, ...safe(pool, hurt).slice(0, 4)];
  const spared = [...hurt].filter(a => pool.some(m => m.loads.includes(a)));
  return { minutes: 4, moves: moves.map(({ name, dose }) => ({ name, dose })), spared };
}

export function coolDown(dayType, injuries = []) {
  const r = regionOf(dayType), hurt = new Set(injuries);
  const own = safe(COOL[r], hurt).slice(0, 4);
  // Top up from the other regions' safe stretches so the block never drops below 3 moves.
  const extra = safe([...COOL.upper, ...COOL.lower], hurt).filter(m => !own.some(o => o.name === m.name));
  const moves = own.length >= 3 ? own : [...own, ...extra].slice(0, 3);
  const spared = [...hurt].filter(a => COOL[r].some(m => m.loads.includes(a)));
  return { minutes: moves.length >= 4 ? 3 : 2, moves: moves.map(({ name, dose }) => ({ name, dose })), spared };
}
