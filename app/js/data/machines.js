// "My gym" catalogue: machines and stations a gym may have. state.gym is null (everything available)
// or a list of these ids. `group` is the equipment id (data/labels.js EQUIPMENT_IDS) the station belongs to.
export const MACHINE_CATS = ['Груди', 'Спина', 'Ноги', 'Плечі', 'Руки', 'Кор', 'Вільні ваги', 'Кардіо'];

const M = (id, name, cat, group) => ({ id, name, cat, group });
export const MACHINES = [
  // Груди
  M('chest_press', 'Жим від грудей', 'Груди', 'machines'),
  M('incline_press_m', 'Жим на похилій (тренажер)', 'Груди', 'machines'),
  M('pec_deck', 'Метелик (пек-дек)', 'Груди', 'machines'),
  M('cable_crossover', 'Кросовер', 'Груди', 'cables'),
  M('dip_station', 'Бруси', 'Груди', 'pullup_bar'),
  // Спина
  M('lat_pulldown_m', 'Верхній блок для тяги', 'Спина', 'cables'),
  M('seated_row_m', 'Горизонтальна тяга', 'Спина', 'machines'),
  M('high_row_m', 'Вертикальна тяга', 'Спина', 'machines'),
  M('iso_row_m', 'Тяга з упором на груди', 'Спина', 'machines'),
  M('assisted_pullup_m', 'Гравітрон', 'Спина', 'machines'),
  M('pullover_m', 'Пулловер-тренажер', 'Спина', 'machines'),
  M('back_extension_m', 'Гіперекстензія', 'Спина', 'machines'),
  M('t_bar_station', 'Т-тяга', 'Спина', 'barbell'),
  // Ноги
  M('leg_press', 'Жим ногами', 'Ноги', 'machines'),
  M('hack_squat_m', 'Гакк-присідання', 'Ноги', 'machines'),
  M('belt_squat_m', 'Присідання з поясом', 'Ноги', 'machines'),
  M('leg_extension_m', 'Розгинання ніг', 'Ноги', 'machines'),
  M('seated_leg_curl_m', 'Згинання ніг сидячи', 'Ноги', 'machines'),
  M('lying_leg_curl_m', 'Згинання ніг лежачи', 'Ноги', 'machines'),
  M('hip_abduction_m', 'Відведення стегна', 'Ноги', 'machines'),
  M('hip_adduction_m', 'Зведення стегон', 'Ноги', 'machines'),
  M('glute_kickback_m', 'Відведення ноги назад', 'Ноги', 'machines'),
  M('hip_thrust_m', 'Сідничний міст (тренажер)', 'Ноги', 'machines'),
  M('reverse_hyper_m', 'Реверс-гіперекстензія', 'Ноги', 'machines'),
  M('ghd_m', 'Тренажер GHD', 'Ноги', 'machines'),
  M('standing_calf_m', 'Литки стоячи', 'Ноги', 'machines'),
  M('seated_calf_m', 'Литки сидячи', 'Ноги', 'machines'),
  M('smith_machine', 'Машина Сміта', 'Ноги', 'machines'),
  // Плечі
  M('shoulder_press_m', 'Жим на плечі (тренажер)', 'Плечі', 'machines'),
  M('lateral_raise_m', 'Махи в сторони (тренажер)', 'Плечі', 'machines'),
  M('reverse_pec_deck', 'Зворотний метелик', 'Плечі', 'machines'),
  M('landmine', 'Лендмайн', 'Плечі', 'barbell'),
  // Руки
  M('preacher_curl_m', 'Лава Скотта (тренажер)', 'Руки', 'machines'),
  M('biceps_curl_m', 'Згинання на біцепс', 'Руки', 'machines'),
  M('triceps_ext_m', 'Розгинання на трицепс', 'Руки', 'machines'),
  M('dip_machine', 'Тренажер для брусів', 'Руки', 'machines'),
  M('cable_tower', 'Блочна рама', 'Руки', 'cables'),
  M('ez_bar', 'EZ-гриф', 'Руки', 'barbell'),
  // Кор
  M('ab_crunch_m', 'Тренажер для преса', 'Кор', 'machines'),
  M('rotary_torso_m', 'Ротація корпусу', 'Кор', 'machines'),
  M('captains_chair', 'Римський стілець', 'Кор', 'pullup_bar'),
  M('ab_bench', 'Лава для преса', 'Кор', 'bench'),
  // Вільні ваги
  M('power_rack', 'Силова рама', 'Вільні ваги', 'barbell'),
  M('flat_bench', 'Лава горизонтальна', 'Вільні ваги', 'bench'),
  M('adjustable_bench', 'Лава регульована', 'Вільні ваги', 'bench'),
  M('dumbbell_rack', 'Стійка з гантелями', 'Вільні ваги', 'dumbbells'),
  M('trap_bar', 'Трап-гриф', 'Вільні ваги', 'barbell'),
  M('kettlebells', 'Гирі', 'Вільні ваги', 'dumbbells'),
  M('pullup_station', 'Турнік', 'Вільні ваги', 'pullup_bar'),
  // Кардіо
  M('treadmill', 'Бігова доріжка', 'Кардіо', 'machines'),
  M('exercise_bike', 'Велотренажер', 'Кардіо', 'machines'),
  M('elliptical', 'Еліпс', 'Кардіо', 'machines'),
  M('rowing_machine', 'Гребний тренажер', 'Кардіо', 'machines'),
  M('stair_climber', 'Степер', 'Кардіо', 'machines'),
];
export const MACHINE_IDS = MACHINES.map(m => m.id);
const BY_ID = new Map(MACHINES.map(m => [m.id, m]));
export const machineById = id => BY_ID.get(id) || null;
export const machineName = id => BY_ID.get(id)?.name || '';
