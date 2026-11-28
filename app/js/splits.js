// Day types: which muscles fill the 5 slots, plus colour family (bumper-plate code).
export const DAY_TYPES = {
  full:      { name: 'Усе тіло',        short: 'Усе тіло',   color: 'full', slots: ['quads', 'chest', 'back', 'hamstrings', 'shoulders'] },
  upper:     { name: 'Верх тіла',       short: 'Верх',       color: 'pull', slots: ['chest', 'back', 'shoulders', 'lats', 'biceps'] },
  lower:     { name: 'Низ тіла',        short: 'Низ',        color: 'legs', slots: ['quads', 'hamstrings', 'glutes', 'calves', 'core'] },
  push:      { name: 'Груди, плечі, трицепс',             short: 'Жим',        color: 'push', slots: ['chest', 'shoulders', 'chest', 'side_delts', 'triceps'] },
  pull:      { name: 'Спина й біцепс',            short: 'Тяга',       color: 'pull', slots: ['lats', 'back', 'rear_delts', 'biceps', 'back'] },
  legs:      { name: 'Ноги',            short: 'Ноги',       color: 'legs', slots: ['quads', 'hamstrings', 'glutes', 'quads', 'calves'] },
  push_full: { name: 'Жимовий день з ногами', short: 'Жим + ноги', color: 'push', slots: ['quads', 'chest', 'shoulders', 'triceps', 'calves'] },
  pull_full: { name: 'Тяговий день з ногами', short: 'Тяга + ноги', color: 'pull', slots: ['hamstrings', 'lats', 'back', 'biceps', 'core'] },
  chest_back:{ name: 'Груди і спина',   short: 'Груди + спина', color: 'push', slots: ['chest', 'back', 'chest', 'lats', 'core'] },
  arms_delts:{ name: 'Плечі й руки',    short: 'Плечі + руки', color: 'arms', slots: ['shoulders', 'side_delts', 'biceps', 'triceps', 'rear_delts'] },
  chest:     { name: 'Груди',           short: 'Груди',      color: 'push', slots: ['chest', 'chest', 'triceps', 'side_delts', 'core'] },
  back:      { name: 'Спина',           short: 'Спина',      color: 'pull', slots: ['lats', 'back', 'rear_delts', 'biceps', 'core'] },
  delts:     { name: 'Плечі',           short: 'Плечі',      color: 'arms', slots: ['shoulders', 'side_delts', 'rear_delts', 'triceps', 'core'] },
  arms:      { name: 'Руки',            short: 'Руки',       color: 'arms', slots: ['biceps', 'triceps', 'biceps', 'triceps', 'core'] },
};

// Splits the user chooses from. No default — the choice itself is research data.
export const SPLITS = [
  { id: 'fb1',   name: 'Усе тіло, 1 раз',        days: ['full'],                                       about: 'Одне повне тренування на тиждень. Мінімум, щоб тримати форму.' },
  { id: 'fb2',   name: 'Усе тіло, 2 рази',       days: ['full', 'full'],                               about: 'Два однакові тренування на все тіло.' },
  { id: 'fb3',   name: 'Усе тіло, 3 рази',       days: ['full', 'full', 'full'],                       about: 'Класика для старту: кожен м’яз тричі на тиждень.' },
  { id: 'pp',    name: 'Жим / тяга',             days: ['push_full', 'pull_full'],                     about: 'Два дні: жимові рухи з квадрицепсами, потім тягові із задньою поверхнею.' },
  { id: 'ul',    name: 'Верх / низ',             days: ['upper', 'lower'],                             about: 'Один день на верх тіла, один на ноги.' },
  { id: 'fbul',  name: 'Усе тіло + верх / низ',  days: ['full', 'upper', 'lower'],                     about: 'Три дні: повне тренування, далі окремо верх і низ.' },
  { id: 'ppl',   name: 'Жим / тяга / ноги',      days: ['push', 'pull', 'legs'],                       about: 'Груди, плечі й трицепс; спина й біцепс; ноги.' },
  { id: 'arnold',name: 'Арнольд',                days: ['chest_back', 'arms_delts', 'legs'],           about: 'Груди зі спиною, плечі з руками, ноги.' },
  { id: 'ul2',   name: 'Верх / низ ×2',          days: ['upper', 'lower', 'upper', 'lower'],           about: 'Чотири дні, кожна половина тіла двічі.' },
  { id: 'pp2',   name: 'Жим / тяга ×2',          days: ['push_full', 'pull_full', 'push_full', 'pull_full'], about: 'Чотири дні, жим і тяга двічі.' },
  { id: 'ulull', name: 'Верх / низ ×2 + ноги',   days: ['upper', 'lower', 'upper', 'lower', 'legs'],   about: 'П’ять днів, з додатковим днем ніг.' },
  { id: 'ulppl', name: 'Верх / низ + жим / тяга / ноги', days: ['upper', 'lower', 'push', 'pull', 'legs'], about: 'П’ять днів: два гібридні, потім три цільові.' },
  { id: 'bro',   name: 'Кожен м’яз окремо',      days: ['chest', 'back', 'delts', 'arms', 'legs'],     about: 'П’ять днів, по одній групі м’язів на день.' },
  { id: 'ppl2',  name: 'Жим / тяга / ноги ×2',   days: ['push', 'pull', 'legs', 'push', 'pull', 'legs'], about: 'Шість днів, кожен м’яз двічі.' },
  { id: 'arnold2', name: 'Арнольд ×2',           days: ['chest_back', 'arms_delts', 'legs', 'chest_back', 'arms_delts', 'legs'], about: 'Шість днів, цикл Арнольда двічі.' },
];

export const splitById = id => SPLITS.find(s => s.id === id) || null;

// A split "fits" when one pass of its days matches the days the user trains per week.
export const splitFits = (split, userDays) => split.days.length === userDays;
