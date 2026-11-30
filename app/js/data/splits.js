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
  { id: 'fb1',   name: 'Full Body ×1',      days: ['full'],                                       about: 'Одне тренування на тиждень на все тіло. Мінімум, щоб тримати форму.' },
  { id: 'fb2',   name: 'Full Body ×2',      days: ['full', 'full'],                               about: 'Двічі на тиждень тренуємо все тіло. Просто, і цього вже вистачає, щоб рости.' },
  { id: 'fb3',   name: 'Full Body ×3',      days: ['full', 'full', 'full'],                       about: 'Усе тіло 3 рази на тиждень — найкраще для старту. Кожен м’яз встигає відпочити між тренуваннями.' },
  { id: 'pp',    name: 'Push / Pull',       days: ['push_full', 'pull_full'],                     about: 'Один день жимових вправ разом з ногами, інший — тягових.' },
  { id: 'ul',    name: 'Upper / Lower',     days: ['upper', 'lower'],                             about: 'Один день на верх тіла, інший — на низ.' },
  { id: 'fbul',  name: 'Full Body + Upper / Lower', days: ['full', 'upper', 'lower'],             about: 'Спочатку все тіло, потім окремо верх і низ.' },
  { id: 'ppl',   name: 'PPL',               days: ['push', 'pull', 'legs'],                       about: 'Три дні: груди й плечі, спина й біцепс, ноги.' },
  { id: 'arnold',name: 'Arnold',            days: ['chest_back', 'arms_delts', 'legs'],           about: 'Груди зі спиною, плечі з руками, ноги.' },
  { id: 'ul2',   name: 'Upper / Lower ×2',  days: ['upper', 'lower', 'upper', 'lower'],           about: 'Верх і низ тіла, кожен по два рази на тиждень.' },
  { id: 'pp2',   name: 'Push / Pull ×2',    days: ['push_full', 'pull_full', 'push_full', 'pull_full'], about: 'Жимові й тягові дні, кожен по два рази на тиждень.' },
  { id: 'ulull', name: 'Upper / Lower ×2 + Legs', days: ['upper', 'lower', 'upper', 'lower', 'legs'], about: 'Верх і низ двічі, плюс окремий день ніг.' },
  { id: 'ulppl', name: 'ULPPL', label: 'Верх / Низ + PPL',             days: ['upper', 'lower', 'push', 'pull', 'legs'],     about: 'П’ять днів: верх, низ, потім груди з плечима, спина й ноги.' },
  { id: 'bro',   name: 'Bro Split',         days: ['chest', 'back', 'delts', 'arms', 'legs'],     about: 'Кожен день — одна група м’язів: груди, спина, плечі, руки, ноги.' },
  { id: 'ppl2',  name: 'PPL ×2',            days: ['push', 'pull', 'legs', 'push', 'pull', 'legs'], about: 'Три різні дні, які повторюються двічі: кожен м’яз працює двічі на тиждень.' },
  { id: 'arnold2', name: 'Arnold ×2',       days: ['chest_back', 'arms_delts', 'legs', 'chest_back', 'arms_delts', 'legs'], about: 'Цикл «груди зі спиною, плечі з руками, ноги» двічі на тиждень.' },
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
  3: { novice: ['fb3', 'ppl', 'fbul'], expert: ['ppl', 'fb3', 'fbul'] },
  4: { novice: ['ul2', 'pp2'], expert: ['ul2', 'pp2'] },
  5: { novice: ['ulppl', 'ulull', 'bro'], expert: ['ulppl', 'bro', 'ulull'] },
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
