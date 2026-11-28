export const MUSCLE = {
  chest: 'Груди', back: 'Спина', lats: 'Широкі м’язи спини', shoulders: 'Плечі',
  side_delts: 'Середні дельти', rear_delts: 'Задні дельти', biceps: 'Біцепс', triceps: 'Трицепс',
  quads: 'Квадрицепси', hamstrings: 'Задня поверхня стегна', glutes: 'Сідниці', calves: 'Литки', core: 'Прес і кор',
};
export const EQUIP = { barbell: 'Штанга', dumbbell: 'Гантелі', machine: 'Тренажер', cable: 'Блок', bodyweight: 'Власна вага' };
export const GOALS = [
  { id: 'gain', label: 'Набрати м’язову масу', hint: 'Більше ваги, 10 повторень' },
  { id: 'cut', label: 'Скинути вагу', hint: 'Більше повторень, 12 у підході' },
  { id: 'maintain', label: 'Тримати форму', hint: 'Рівний темп, 10 повторень' },
];
export const LEVELS = [
  { id: 'beginner', label: 'Новачок', hint: 'Тренуюся менше пів року' },
  { id: 'intermediate', label: 'Тренуюся регулярно', hint: 'Від пів року до двох років' },
  { id: 'advanced', label: 'Досвідчений', hint: 'Понад два роки без перерв' },
  { id: 'returning', label: 'Повертаюсь після перерви', hint: 'Була довга перерва, починаю знову' },
];
export const LOCATIONS = [
  { id: 'gym', label: 'У залі', hint: 'Штанга, тренажери, блоки' },
  { id: 'home', label: 'Вдома', hint: 'Власна вага й гантелі' },
  { id: 'both', label: 'І там, і там', hint: 'Спитаю перед кожним тренуванням' },
];
export const AREAS = [
  { id: 'knee', label: 'Коліна' }, { id: 'lower_back', label: 'Поперек' }, { id: 'shoulder', label: 'Плечі' },
  { id: 'elbow', label: 'Лікті' }, { id: 'wrist', label: 'Зап’ястя' }, { id: 'neck', label: 'Шия' }, { id: 'hip', label: 'Кульшові суглоби' },
];
export const SWAP_REASONS = [
  { id: 'pain', label: 'Болить' },
  { id: 'busy', label: 'Тренажер зайнятий' },
  { id: 'no_equipment', label: 'Немає обладнання' },
  { id: 'dislike', label: 'Не хочу цю вправу' },
];
export const ENERGY = ['Сил немає', 'Втома', 'Нормально', 'Бадьоро', 'На максимум'];
