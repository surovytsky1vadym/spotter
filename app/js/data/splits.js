// Day types: which muscles fill the slots (in priority order: the first is the day's main lift, the last goes first when the time budget is short; 5 are used without a budget, up to 7 with one), plus colour family. altFirst: the «Сила» variant B order. Names are Ukrainian display labels (the ids are the stable keys).
export const DAY_TYPES = {
  full:      { code: 'ВТ', name: 'Все тіло', title: 'Все тіло', short: 'Все тіло',    color: 'full', slots: ['quads', 'chest', 'back', 'hamstrings', 'shoulders', 'lats', 'triceps'], altFirst: ['hamstrings', 'chest', 'back', 'quads', 'shoulders', 'lats', 'triceps'],
    varSlots: [null, ['quads', 'chest', 'lats', 'hamstrings', 'shoulders', 'back', 'triceps'], null] },
  upper:     { code: 'ВР', name: 'Верх', title: 'Верх', short: 'Верх',    color: 'pull', slots: ['chest', 'back', 'shoulders', 'lats', 'triceps', 'biceps', 'side_delts'], altFirst: ['shoulders', 'chest', 'back', 'lats', 'triceps', 'biceps', 'side_delts'] },
  lower:     { code: 'НЗ', name: 'Низ', title: 'Низ', short: 'Низ',   color: 'legs', slots: ['quads', 'hamstrings', 'glutes', 'calves', 'core', 'quads', 'hamstrings'], altFirst: ['hamstrings', 'quads', 'glutes', 'calves', 'core', 'quads', 'hamstrings'] },
  push:      { code: 'ЖМ', name: 'Жими', title: 'Жими', short: 'Жими',  color: 'push', slots: ['chest', 'shoulders', 'chest', 'side_delts', 'triceps', 'triceps', 'side_delts'] },
  pull:      { code: 'ТЯ', name: 'Тяги', title: 'Тяги', short: 'Тяги',  color: 'pull', slots: ['back', 'lats', 'back', 'rear_delts', 'biceps', 'biceps', 'rear_delts'] },
  legs:      { code: 'НГ', name: 'Ноги', title: 'Ноги', short: 'Ноги',  color: 'legs', slots: ['quads', 'hamstrings', 'glutes', 'quads', 'calves', 'quads', 'hamstrings'] },
  push_full: { code: 'ЖН', name: 'Жими + ноги', title: 'Жими + ноги', short: 'Жими + ноги',  color: 'push', slots: ['quads', 'chest', 'shoulders', 'triceps', 'calves', 'side_delts', 'chest'] },
  pull_full: { code: 'ТН', name: 'Тяги + ноги', title: 'Тяги + ноги', short: 'Тяги + ноги',  color: 'pull', slots: ['hamstrings', 'lats', 'back', 'biceps', 'core', 'back', 'rear_delts'] },
  chest_back:{ code: 'ГС', name: 'Груди й спина', tile: 'Груди, спина', title: 'Груди й спина', short: 'Груди й спина',   color: 'push', slots: ['chest', 'back', 'chest', 'lats', 'back', 'core', 'rear_delts'] },
  arms_delts:{ code: 'ПР', name: 'Плечі й руки', tile: 'Плечі, руки', title: 'Плечі й руки', short: 'Плечі й руки',   color: 'arms', slots: ['shoulders', 'side_delts', 'biceps', 'triceps', 'rear_delts', 'biceps', 'triceps'] },
  chest:     { code: 'ГР', name: 'Груди', title: 'Груди', short: 'Груди',  color: 'push', slots: ['chest', 'chest', 'chest', 'triceps', 'chest', 'side_delts', 'core'] },
  back:      { code: 'СП', name: 'Спина', title: 'Спина', short: 'Спина',  color: 'pull', slots: ['back', 'lats', 'back', 'lats', 'rear_delts', 'biceps', 'back'] },
  delts:     { code: 'ПЛ', name: 'Плечі', title: 'Плечі', short: 'Плечі',  color: 'arms', slots: ['shoulders', 'side_delts', 'rear_delts', 'shoulders', 'side_delts', 'rear_delts', 'side_delts'] },
  arms:      { code: 'РК', name: 'Руки', title: 'Руки', short: 'Руки',  color: 'arms', slots: ['biceps', 'triceps', 'biceps', 'triceps', 'biceps', 'triceps', 'core'] },
};

// Splits that hold two overlapping day types (Низ + Ноги, Верх + Жими) give each of them its own slot order and exercise leanings, so the days do not repeat each other.
// DISTINCT[dayType] = { when: the other day type that must be in the split, slots, prefer: { slotIndex: [exercise ids, first available wins] } }
export const DISTINCT = {
  lower: { when: 'legs', slots: ['hamstrings', 'glutes', 'quads', 'core', 'calves', 'hamstrings', 'quads'],
    prefer: { 0: ['deadlift', 'romanian_deadlift'], 2: ['bulgarian_split_squat', 'lunges_db', 'db_step_up', 'leg_press'], 4: ['seated_calf_raise', 'standing_calf_raise'], 5: ['seated_leg_curl', 'lying_leg_curl'], 6: ['goblet_squat', 'lunges_db', 'db_step_up', 'reverse_lunge'] } },
  legs: { when: 'lower', slots: ['quads', 'quads', 'hamstrings', 'calves', 'quads', 'hamstrings', 'glutes'],
    prefer: { 1: ['leg_press', 'hack_squat'], 2: ['lying_leg_curl', 'seated_leg_curl'], 4: ['leg_extension'], 5: ['romanian_deadlift', 'db_rdl'], 6: ['hip_abduction_machine', 'cable_kickback'] } },
  upper: { when: 'push', slots: ['chest', 'back', 'lats', 'shoulders', 'biceps', 'triceps', 'rear_delts'],
    prefer: { 0: ['neutral_grip_db_press', 'chest_press_machine', 'cable_chest_press'], 3: ['db_shoulder_press', 'machine_shoulder_press', 'landmine_press'] } },
  push: { when: 'upper', slots: ['chest', 'shoulders', 'chest', 'side_delts', 'triceps', 'chest', 'side_delts'],
    prefer: { 2: ['incline_db_press', 'machine_incline_press', 'chest_press_machine'], 5: ['cable_fly', 'pec_deck'] } },
};
// The day definition for a split: the plain day type, or its distinct version when the split holds the overlapping day too.
export const dayDefFor = (dayType, splitDays) => {
  const day = DAY_TYPES[dayType], d = DISTINCT[dayType];
  return day && d && Array.isArray(splitDays) && splitDays.includes(d.when) ? { ...day, slots: d.slots, altFirst: null, prefer: d.prefer } : day;
};

// Splits the user chooses from. No default — the choice itself is research data.
export const SPLITS = [
  { id: 'fb1',   name: 'Full Body ×1', label: 'Все тіло ×1',      days: ['full'],                                       about: 'Одне тренування на тиждень на все тіло. Мінімум, щоб тримати форму.' },
  { id: 'fb2',   name: 'Full Body ×2', label: 'Все тіло ×2',      days: ['full', 'full'],                               about: 'Двічі на тиждень тренуємо все тіло. Просто, і цього вже вистачає, щоб рости.' },
  { id: 'fb3',   name: 'Full Body ×3', label: 'Все тіло ×3',      days: ['full', 'full', 'full'],                       about: 'Усе тіло 3 рази на тиждень — найкраще для старту. Кожен м’яз встигає відпочити між тренуваннями.' },
  { id: 'pp',    name: 'Push / Pull', label: 'Жими / Тяги',       days: ['push_full', 'pull_full'],                     about: 'Один день жимових вправ разом з ногами, інший — тягових.' },
  { id: 'ul',    name: 'Upper / Lower', label: 'Верх / Низ',     days: ['upper', 'lower'],                             about: 'Один день на верх тіла, інший — на низ.' },
  { id: 'fbul',  name: 'Full Body + Upper / Lower', label: 'Все тіло + Верх / Низ', days: ['full', 'upper', 'lower'],             about: 'Спочатку все тіло, потім окремо верх і низ.' },
  { id: 'ppl',   name: 'PPL', label: 'Жими / Тяги / Ноги',               days: ['push', 'pull', 'legs'],                       about: 'Три дні: груди й плечі, спина й біцепс, ноги.' },
  { id: 'arnold',name: 'Arnold', label: 'Арнольд',            days: ['chest_back', 'arms_delts', 'legs'],           about: 'Груди зі спиною, плечі з руками, ноги.' },
  { id: 'ul2',   name: 'Upper / Lower ×2', label: 'Верх / Низ ×2',  days: ['upper', 'lower', 'upper', 'lower'],           about: 'Верх і низ тіла, кожен по два рази на тиждень.' },
  { id: 'pp2',   name: 'Push / Pull ×2', label: 'Жими / Тяги ×2',    days: ['push_full', 'pull_full', 'push_full', 'pull_full'], about: 'Жимові й тягові дні, кожен по два рази на тиждень.' },
  { id: 'ulull', name: 'Upper / Lower ×2 + Legs', label: 'Верх / Низ ×2 + Ноги', days: ['upper', 'lower', 'upper', 'lower', 'legs'], about: 'Верх і низ двічі, плюс окремий день ніг.' },
  { id: 'ulppl', name: 'ULPPL', label: 'Верх / Низ + Жими / Тяги / Ноги',             days: ['upper', 'lower', 'push', 'pull', 'legs'],     about: 'П’ять днів: верх, низ, потім груди з плечима, спина й ноги.' },
  { id: 'bro',   name: 'Bro Split', label: 'Один м’яз на день',         days: ['chest', 'back', 'delts', 'arms', 'legs'],     about: 'Кожен день — одна група м’язів: груди, спина, плечі, руки, ноги.' },
  { id: 'ppl2',  name: 'PPL ×2', label: 'Жими / Тяги / Ноги ×2',            days: ['push', 'pull', 'legs', 'push', 'pull', 'legs'], about: 'Три різні дні, які повторюються двічі: кожен м’яз працює двічі на тиждень.' },
  { id: 'arnold2', name: 'Arnold ×2', label: 'Арнольд ×2',       days: ['chest_back', 'arms_delts', 'legs', 'chest_back', 'arms_delts', 'legs'], about: 'Цикл «груди зі спиною, плечі з руками, ноги» двічі на тиждень.' },
];

// Readable split name for chips and headers (falls back to the code name).
export const splitLabel = sp => sp?.label || sp?.name || '';

export const splitById = id => SPLITS.find(s => s.id === id) || null;

// A split "fits" when one pass of its days matches the days the user trains per week.
export const splitFits = (split, userDays) => !!split && split.days.length === userDays;

// Quiz split step: one preselected recommendation plus two good alternatives for the chosen days; everything else is "other".
// Beginners and returning lifters start with whole-body or simple halves; experienced lifters get the classic splits.
const REC = {
  1: { novice: ['fb1'] },
  2: { novice: ['fb2', 'ul', 'pp'], expert: ['ul', 'fb2', 'pp'] },
  3: { novice: ['fb3', 'ppl', 'fbul'], expert: ['fb3', 'fbul', 'ppl'] },   // coach audit C.4 #14: 3 days → whole body or full-body + upper/lower, not PPL once a week per muscle
  4: { novice: ['ul2', 'pp2'], expert: ['ul2', 'pp2'] },
  5: { novice: ['ulppl', 'ulull', 'bro'], expert: ['ulppl', 'ulull', 'bro'] },
  6: { novice: ['ppl2', 'arnold2'], expert: ['ppl2', 'arnold2'] },
};
// → { rec: split, alt: [split, ...] (up to 2), rest: [split, ...] (all remaining) }
export function splitChoices(days, level) {
  const row = REC[days] || {};
  const ids = (level === 'advanced' || level === 'intermediate' ? row.expert : row.novice) || row.novice || [];
  const fit = ids.map(splitById).filter(Boolean);
  const rec = fit[0] || SPLITS.find(sp => splitFits(sp, days)) || SPLITS[2];
  const alt = fit.slice(1, 3);
  const used = new Set([rec, ...alt].map(sp => sp.id));
  return { rec, alt, rest: SPLITS.filter(sp => !used.has(sp.id)) };
}
