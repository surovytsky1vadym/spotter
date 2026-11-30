// Day types: which muscles fill the 5 slots, plus colour family. Names are English proper names.
export const DAY_TYPES = {
  full:      { code: 'FB', name: 'Full Body',        title: 'Full Body',        short: 'Все тіло',    color: 'full', slots: ['quads', 'chest', 'back', 'hamstrings', 'shoulders'] },
  upper:     { code: 'UP', name: 'Upper',            title: 'Upper Body',       short: 'Верх',    color: 'pull', slots: ['chest', 'back', 'shoulders', 'lats', 'biceps'] },
  lower:     { code: 'LO', name: 'Lower',            title: 'Lower Body',       short: 'Низ',   color: 'legs', slots: ['quads', 'hamstrings', 'glutes', 'calves', 'core'] },
  push:      { code: 'PU', name: 'Push',             title: 'Push Day',         short: 'Жим',  color: 'push', slots: ['chest', 'shoulders', 'chest', 'side_delts', 'triceps'] },
  pull:      { code: 'PL', name: 'Pull',             title: 'Pull Day',         short: 'Тяга',  color: 'pull', slots: ['lats', 'back', 'rear_delts', 'biceps', 'back'] },
  legs:      { code: 'LG', name: 'Legs',             title: 'Leg Day',          short: 'Ноги',  color: 'legs', slots: ['quads', 'hamstrings', 'glutes', 'quads', 'calves'] },
  push_full: { code: 'PU', name: 'Push + Legs',      title: 'Push + Legs',      short: 'Жим + ноги',  color: 'push', slots: ['quads', 'chest', 'shoulders', 'triceps', 'calves'] },
  pull_full: { code: 'PL', name: 'Pull + Legs',      title: 'Pull + Legs',      short: 'Тяга + ноги',  color: 'pull', slots: ['hamstrings', 'lats', 'back', 'biceps', 'core'] },
  chest_back:{ code: 'CB', name: 'Chest & Back',     title: 'Chest & Back',     short: 'Груди + спина',   color: 'push', slots: ['chest', 'back', 'chest', 'lats', 'core'] },
  arms_delts:{ code: 'SA', name: 'Shoulders & Arms', title: 'Shoulders & Arms', short: 'Плечі + руки',   color: 'arms', slots: ['shoulders', 'side_delts', 'biceps', 'triceps', 'rear_delts'] },
  chest:     { code: 'CH', name: 'Chest',            title: 'Chest Day',        short: 'Груди',  color: 'push', slots: ['chest', 'chest', 'triceps', 'side_delts', 'core'] },
  back:      { code: 'BK', name: 'Back',             title: 'Back Day',         short: 'Спина',  color: 'pull', slots: ['lats', 'back', 'rear_delts', 'biceps', 'core'] },
  delts:     { code: 'SH', name: 'Shoulders',        title: 'Shoulder Day',     short: 'Плечі',  color: 'arms', slots: ['shoulders', 'side_delts', 'rear_delts', 'triceps', 'core'] },
  arms:      { code: 'AR', name: 'Arms',             title: 'Arm Day',          short: 'Руки',  color: 'arms', slots: ['biceps', 'triceps', 'biceps', 'triceps', 'core'] },
};

// Splits the user chooses from. No default — the choice itself is research data.
export const SPLITS = [
  { id: 'fb1',   name: 'Full Body ×1',      days: ['full'],                                       about: 'Одне повне тренування на тиждень. Мінімум, щоб тримати форму.' },
  { id: 'fb2',   name: 'Full Body ×2',      days: ['full', 'full'],                               about: 'Два тренування на все тіло.' },
  { id: 'fb3',   name: 'Full Body ×3',      days: ['full', 'full', 'full'],                       about: 'Класика для старту: кожен м’яз тричі на тиждень.' },
  { id: 'pp',    name: 'Push / Pull',       days: ['push_full', 'pull_full'],                     about: 'Жимові рухи з квадрицепсами, потім тягові із задньою поверхнею.' },
  { id: 'ul',    name: 'Upper / Lower',     days: ['upper', 'lower'],                             about: 'Один день на верх тіла, один на ноги.' },
  { id: 'fbul',  name: 'Full Body + Upper / Lower', days: ['full', 'upper', 'lower'],             about: 'Повне тренування, далі окремо верх і низ.' },
  { id: 'ppl',   name: 'PPL',               days: ['push', 'pull', 'legs'],                       about: 'Push, Pull, Legs: груди й плечі, спина й біцепс, ноги.' },
  { id: 'arnold',name: 'Arnold',            days: ['chest_back', 'arms_delts', 'legs'],           about: 'Груди зі спиною, плечі з руками, ноги.' },
  { id: 'ul2',   name: 'Upper / Lower ×2',  days: ['upper', 'lower', 'upper', 'lower'],           about: 'Кожна половина тіла двічі на тиждень.' },
  { id: 'pp2',   name: 'Push / Pull ×2',    days: ['push_full', 'pull_full', 'push_full', 'pull_full'], about: 'Жим і тяга двічі на тиждень.' },
  { id: 'ulull', name: 'Upper / Lower ×2 + Legs', days: ['upper', 'lower', 'upper', 'lower', 'legs'], about: 'Верх і низ двічі, плюс окремий день ніг.' },
  { id: 'ulppl', name: 'ULPPL', label: 'Верх / Низ + PPL',             days: ['upper', 'lower', 'push', 'pull', 'legs'],     about: 'Два гібридні дні, потім три цільові.' },
  { id: 'bro',   name: 'Bro Split',         days: ['chest', 'back', 'delts', 'arms', 'legs'],     about: 'По одній групі м’язів на день.' },
  { id: 'ppl2',  name: 'PPL ×2',            days: ['push', 'pull', 'legs', 'push', 'pull', 'legs'], about: 'Кожен м’яз двічі на тиждень.' },
  { id: 'arnold2', name: 'Arnold ×2',       days: ['chest_back', 'arms_delts', 'legs', 'chest_back', 'arms_delts', 'legs'], about: 'Цикл Arnold двічі на тиждень.' },
];

// Readable split name for chips and headers (falls back to the code name).
export const splitLabel = sp => sp?.label || sp?.name || '';

export const splitById = id => SPLITS.find(s => s.id === id) || null;

// A split "fits" when one pass of its days matches the days the user trains per week.
export const splitFits = (split, userDays) => !!split && split.days.length === userDays;
