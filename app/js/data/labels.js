// Display labels. Muscles and equipment are Ukrainian; exercise, day-type and split names stay English
// (display only: ids and stored values never change).
export const MUSCLE = {
  chest: 'Груди', back: 'Спина', lats: 'Найширші', shoulders: 'Плечі',
  side_delts: 'Середні дельти', rear_delts: 'Задні дельти', biceps: 'Біцепс', triceps: 'Трицепс',
  quads: 'Квадрицепси', hamstrings: 'Біцепс стегна', glutes: 'Сідниці', calves: 'Литки', core: 'Кор',
};
export const MUSCLES = Object.keys(MUSCLE);
// Accusative, for «Головна вправа на …».
export const MUSCLE_ACC = { chest: 'груди', back: 'спину', lats: 'найширші', shoulders: 'плечі', side_delts: 'середні дельти', rear_delts: 'задні дельти', biceps: 'біцепс', triceps: 'трицепс', quads: 'квадрицепси', hamstrings: 'біцепс стегна', glutes: 'сідниці', calves: 'литки', core: 'кор' };
// Colour family of each muscle (rings, chips, body map).
export const MUSCLE_FAMILY = {
  chest: 'push', shoulders: 'push', triceps: 'push', side_delts: 'push', rear_delts: 'push',
  back: 'pull', lats: 'pull', biceps: 'arms', quads: 'legs', hamstrings: 'legs', glutes: 'legs', calves: 'legs', core: 'core',
};
export const FAMILY_COLOR = { push: '#FF5A5F', pull: '#A78BFA', legs: '#FFB020', full: '#34D399', arms: '#2DD4BF', core: '#F472B6' };

// v1 `equip` values (one per exercise) → English label.
export const EQUIP = { barbell: 'Штанга', dumbbell: 'Гантелі', machine: 'Тренажери', cable: 'Блоки', bodyweight: 'Власна вага' };

// Equipment the user can have (quiz step + settings). `needs` on exercises uses these ids.
export const EQUIPMENT = [
  { id: 'barbell', label: 'Штанга', hint: 'Зі стійкою', icon: 'barbell' },
  { id: 'dumbbells', label: 'Гантелі', hint: 'Пара гантелей', icon: 'dumbbell' },
  { id: 'bench', label: 'Лава', hint: 'Рівна чи регульована', icon: 'bench' },
  { id: 'pullup_bar', label: 'Турнік', hint: 'Підтягування', icon: 'pullup' },
  { id: 'machines', label: 'Тренажери', hint: 'Силові станції', icon: 'machine' },
  { id: 'cables', label: 'Блоки', hint: 'Верхній і нижній блок', icon: 'cable' },
];
export const EQUIPMENT_IDS = EQUIPMENT.map(e => e.id);
// Sensible starting set for a training location.
export const defaultEquipment = location => (location === 'home' ? ['dumbbells'] : [...EQUIPMENT_IDS]);

export const GOALS = [
  { id: 'gain', label: 'Набрати м’язову масу', hint: '6–12 повторень, більше ваги', photo: 'goal_gain' },
  { id: 'cut', label: 'Скинути вагу', hint: 'Тренуємося важко, щоб зберегти м’язи', photo: 'goal_cut' },
  { id: 'maintain', label: 'Тримати форму', hint: '10 повторень, рівний ритм', photo: 'goal_maintain' },
  { id: 'strength', label: 'Стати сильнішим', hint: 'Менше повторень, більша вага, довший відпочинок', photo: 'goal_strength' },
];
export const LEVELS = [
  { id: 'beginner', label: 'Тільки починаю', hint: 'Тренуюся менше пів року' },
  { id: 'intermediate', label: 'Тренуюся регулярно', hint: 'Від пів року до двох років' },
  { id: 'advanced', label: 'Великий досвід', hint: 'Понад два роки без довгих перерв' },
  { id: 'returning', label: 'Повертаюся після перерви', hint: 'Була довга перерва, починаю знову' },
];
export const LOCATIONS = [
  { id: 'gym', label: 'У залі', hint: 'Штанга, тренажери, блоки', photo: 'loc_gym' },
  { id: 'home', label: 'Вдома', hint: 'Гантелі та власна вага', photo: 'loc_home' },
  { id: 'both', label: 'І там, і там', hint: 'Спитаю перед кожним тренуванням', photo: 'loc_both' },
];
// Optional profile question; display only, never changes the plan.
export const GENDERS = [
  { id: 'male', label: 'Чоловіча' }, { id: 'female', label: 'Жіноча' }, { id: null, label: 'Не вказувати' },
];
export const AREAS = [
  { id: 'knee', label: 'Коліна' }, { id: 'lower_back', label: 'Поперек' }, { id: 'shoulder', label: 'Плечі' },
  { id: 'elbow', label: 'Лікті' }, { id: 'wrist', label: 'Зап’ястя' }, { id: 'neck', label: 'Шия' }, { id: 'hip', label: 'Кульшові суглоби' },
];
export const SWAP_REASONS = [
  { id: 'pain', label: 'Болить', icon: 'pain' },
  { id: 'busy', label: 'Тренажер зайнятий', icon: 'clock', gymOnly: true },
  { id: 'no_equipment', label: 'Немає обладнання', icon: 'dumbbell', needsEquipment: true },
  { id: 'dislike', label: 'Не хочу цю вправу', icon: 'thumbDown' },
];
export const ENERGY = ['Сил немає', 'Втома', 'Нормально', 'Бадьоро', 'На максимум'];
// Tap-to-explain jargon: one sentence each (see `term()` in ui/components.js).
export const TERMS = {
  volume: { title: 'Обсяг', text: 'Обсяг — це скільки всього піднято: сума «кг × повторів» за всі підходи. Показує, скільки роботи ти зробив(ла).' },
  e1rm: { title: '1ПМ (максимум на 1 повтор)', text: '1ПМ — приблизна вага, яку ти підняв(ла) б один раз. Це не треба перевіряти: рахуємо її за твоїми звичайними підходами.' },
  reps: { title: 'Повт', text: 'Повт — повторення: скільки разів поспіль ти піднімаєш вагу за один підхід.' },
  warm: { title: 'Р — розминка', text: 'Р — розминочний підхід: легка вага перед робочими. Він не входить у підсумок і рекорди.' },
  split: { title: 'Спліт', text: 'Спліт — це розклад м’язів по днях тижня: що тренуємо в який день.' },
};
export const REST_OPTIONS = [60, 90, 120, 180];

export const PRIVACY = 'Spotter — навчальний прототип команди 6 KSE. Щоб перевірити ідею, ми збираємо події використання: відповіді опитування (мета, досвід, обладнання, дні, травми), сон і енергію перед тренуванням, виконані, замінені й пропущені вправи, ваги та оцінки. Усе прив’язано до випадкового коду SP-XXXX і нікнейму, який ти обираєш сам (не пиши справжнє ім’я). Ми не збираємо ім’я, пошту, телефон чи геолокацію. Травми й біль — це дані про здоров’я: продовжуючи, ти погоджуєшся на їх обробку для курсового дослідження. Дані бачить лише команда, і ми видалимо їх після завершення курсу. Прев’ю й відео вправ вантажаться з YouTube, тож Google бачить твою IP-адресу. Щоб видалити свої дані, надішли команді код із профілю.';
