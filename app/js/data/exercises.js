// Spotter — exercise library, canonical location (see CONTRACT.md, "Exercise library"; DESIGN.md "Language").
// v2 fields: nameEn (English proper name shown in UI), secondary (0–3 muscle keys for the recovery map),
// needs (subset of barbell|dumbbells|machines|cables|pullup_bar|bench; [] = pure bodyweight), timed (hold in seconds).
// app/js/exercises.js is the v1 copy, kept for old imports.
// Every `video` id was verified via YouTube oEmbed (2026-11-29) and is a vertical
// Short of ≤60 s; the comment shows the oEmbed title | channel (author_name). Human review list: docs/videos-review.md
// v6b: `machine` = id from data/machines.js (my-gym picker); `catalog: true` = hidden from plans until the user picks their gym (state.gym array).
// `swapOnly: true` = a stand-in offered only when a swap is for a busy machine or missing equipment (plans and pickers never list it, so existing plans stay as they were).
// `gentle: true` = pain-friendly variant (engine phase 1): offered only while a region is flagged, so plans of users without pain stay as they were.
// Rules: home:true only if needs ⊆ [dumbbells]; calves keep EXACTLY ONE home:true option (spec S4 negative case).

export const EXERCISES = [
  // ───────────── chest ─────────────
  {
    id: 'bench_press', name: 'Жим штанги лежачи', muscle: 'chest', equip: 'barbell', home: false, level: 1,
    nameEn: 'Barbell Bench Press', secondary: ['triceps', 'shoulders'], needs: ['barbell', 'bench'],
    loads: ['shoulder', 'elbow', 'wrist'],
    cues: ['Лопатки зведені й опущені', 'Опускай гриф на низ грудей', 'Стопи впираються в підлогу'],
    video: '0cXAp6WhSj4', // The PERFECT Bench Press (5 Steps) | Jeremy Ethier
    bw: false,
  },
  {
    id: 'incline_db_press', name: 'Жим гантелей на похилій лаві', muscle: 'chest', equip: 'dumbbell', home: false, level: 1,
    nameEn: 'Incline Dumbbell Press', secondary: ['shoulders', 'triceps'], needs: ['dumbbells', 'bench'],
    loads: ['shoulder', 'elbow', 'wrist'],
    cues: ['Кут лави 30–45 градусів', 'Лікті під кутом 45° до тулуба', 'Опускай гантелі до рівня грудей'],
    video: 'ljyqdC4ydrM', // Incline Dumbbell Bench Press - Under 60s How-to - Schaum Fitness | Chris Schaum
    bw: false,
  },
  {
    id: 'chest_press_machine', name: 'Жим від грудей у тренажері', muscle: 'chest', equip: 'machine', home: false, level: 1,
    nameEn: 'Machine Chest Press', secondary: ['triceps', 'shoulders'], needs: ['machines'],
    loads: ['shoulder', 'elbow'],
    cues: ['Рукоятки на рівні середини грудей', 'Спина й лопатки притиснуті до спинки', 'Не випрямляй лікті до кінця'],
    video: 'Qu7-ceCvq7w', // The PERFECT Machine Chest Press | Andrew Kwong (DeltaBolic)
    machine: 'chest_press',
    bw: false,
  },
  {
    id: 'cable_fly', name: 'Зведення рук у кросовері', muscle: 'chest', equip: 'cable', home: false, level: 2,
    nameEn: 'Cable Fly', secondary: ['shoulders'], needs: ['cables'],
    loads: ['shoulder'],
    cues: ['Лікті злегка зігнуті й зафіксовані', 'Зводь руки по дузі, а не тисни', 'Повертай руки повільно'],
    video: 'R9kv8-l7STM', // Cable Chest Fly Angles | Andrew Kwong (DeltaBolic)
    machine: 'cable_crossover',
    bw: false,
  },
  {
    id: 'push_up', name: 'Віджимання від підлоги', muscle: 'chest', equip: 'bodyweight', home: true, level: 1,
    nameEn: 'Push-up', secondary: ['triceps', 'shoulders', 'core'], needs: [],
    loads: ['shoulder', 'elbow', 'wrist'],
    cues: ['Тіло — пряма лінія від голови до п’ят', 'Лікті під кутом 45° до тулуба', 'Торкайся грудьми майже підлоги'],
    video: 'ba8tr1NzwXU', // The Perfect Push Up! | SaturnoMovement
    bw: true,
  },
  {
    id: 'db_floor_press', name: 'Жим гантелей лежачи на підлозі', muscle: 'chest', equip: 'dumbbell', home: true, level: 1,
    nameEn: 'Dumbbell Floor Press', secondary: ['triceps', 'shoulders'], needs: ['dumbbells'],
    loads: ['shoulder', 'elbow', 'wrist'],
    cues: ['Коліна зігнуті, стопи на підлозі', 'Опускай, доки плечі не торкнуться підлоги', 'Тисни гантелі вгору над грудьми'],
    video: 'maCG2yJl34o', // How to PROPERLY Dumbbell Floor Press #chestworkout #fitness #musclebuilding | Colossus Fitness
    bw: false,
  },
  {
    id: 'decline_push_up', name: 'Віджимання з ногами на підвищенні', muscle: 'chest', equip: 'bodyweight', home: true, level: 2,
    nameEn: 'Decline Push-up', secondary: ['shoulders', 'triceps'], needs: [],
    loads: ['shoulder', 'elbow', 'wrist'],
    cues: ['Стопи на стільці чи дивані', 'Тіло пряме, таз не провисає', 'Опускайся, доки груди майже біля підлоги'],
    video: 'dcV-ATSeryA', // STOP doing DECLINE PUSH-UPS like this! | Max Euceda
    bw: true,
  },
  {
    id: 'pec_deck', name: 'Зведення рук у тренажері «метелик»', muscle: 'chest', equip: 'machine', home: false, level: 1,
    nameEn: 'Pec Deck Fly', secondary: ['shoulders'], needs: ['machines'],
    loads: ['shoulder'],
    cues: ['Рукоятки на рівні грудей', 'Лікті злегка зігнуті весь рух', 'Зводь руки грудьми, повертай повільно'],
    video: 'a9vQ_hwIksU', // ✅ The PERFECT Pec Dec Fly | Andrew Kwong (DeltaBolic)
    machine: 'pec_deck',
    bw: false,
  },

  // ───────────── back (horizontal rows) ─────────────
  {
    id: 'barbell_row', name: 'Тяга штанги в нахилі', muscle: 'back', equip: 'barbell', home: false, level: 2,
    nameEn: 'Barbell Bent-Over Row', secondary: ['lats', 'rear_delts', 'biceps'], needs: ['barbell'],
    loads: ['lower_back', 'elbow'],
    cues: ['Нахил корпусу близько 45°', 'Спина рівна, прес напружений', 'Тягни гриф до низу живота'],
    video: 'phVtqawIgbk', // ✅ The PERFECT Barbell Row | Andrew Kwong (DeltaBolic)
    bw: false,
  },
  {
    id: 'seated_cable_row', name: 'Тяга нижнього блока сидячи', muscle: 'back', equip: 'cable', home: false, level: 1,
    nameEn: 'Seated Cable Row', secondary: ['lats', 'rear_delts', 'biceps'], needs: ['cables'],
    loads: ['elbow'],
    cues: ['Груди вперед, спина рівна', 'Тягни ліктями назад, до живота', 'Не розгойдуй корпус'],
    video: 'wAU8VdcRAMQ', // The PERFECT Cable Row | Andrew Kwong (DeltaBolic)
    bw: false,
  },
  {
    id: 'chest_supported_row', name: 'Тяга гантелей лежачи на похилій лаві', muscle: 'back', equip: 'dumbbell', home: false, level: 1,
    nameEn: 'Chest-Supported Dumbbell Row', secondary: ['rear_delts', 'lats', 'biceps'], needs: ['dumbbells', 'bench'],
    loads: ['elbow'],
    cues: ['Груди притиснуті до лави', 'Зводь лопатки вгорі', 'Опускай гантелі до повного розтягнення'],
    video: '2ByilQ4NaAs', // The PERFECT Chest-Supported Dumbbell Rows | Andrew Kwong (DeltaBolic)
    bw: false,
  },
  {
    id: 'one_arm_db_row', name: 'Тяга гантелі однією рукою з упором', muscle: 'back', equip: 'dumbbell', home: true, level: 1,
    nameEn: 'One-Arm Dumbbell Row', secondary: ['lats', 'biceps', 'rear_delts'], needs: ['dumbbells'],
    loads: ['elbow'],
    cues: ['Упрись рукою в стілець чи лаву', 'Спина паралельна підлозі', 'Тягни лікоть угору й назад'],
    video: 'WkFX6_GxAs8', // The PERFECT Dumbbell Row | Andrew Kwong (DeltaBolic)
    bw: false,
  },
  {
    id: 'db_bent_over_row', name: 'Тяга гантелей у нахилі', muscle: 'back', equip: 'dumbbell', home: true, level: 2,
    nameEn: 'Dumbbell Bent-Over Row', secondary: ['lats', 'rear_delts', 'biceps'], needs: ['dumbbells'],
    loads: ['lower_back', 'elbow'],
    cues: ['Таз відведи назад, коліна м’які', 'Спина рівна весь підхід', 'Тягни гантелі до пояса'],
    video: 'ha3CnSZheb4', // The PERFECT Two-Arm Dumbbell Row | Andrew Kwong (DeltaBolic)
    bw: false,
  },
  {
    id: 't_bar_row', name: 'Т-тяга', muscle: 'back', equip: 'barbell', home: false, level: 2,
    nameEn: 'T-Bar Row', secondary: ['lats', 'rear_delts', 'biceps'], needs: ['barbell'],
    loads: ['lower_back', 'elbow'],
    cues: ['Гриф між ногами, нахил близько 45°', 'Спина рівна, прес напружений', 'Тягни рукоять до низу грудей'],
    video: '8pR3JoZ0iBU', // T-Bar Rows Setup in 10 Seconds ✅ | Aakash Wadhwani
    machine: 't_bar_station',
    bw: false,
  },
  {
    id: 'inverted_row_table', name: 'Австралійська тяга під столом', muscle: 'back', equip: 'bodyweight', home: true, homeOnly: true, level: 2,
    nameEn: 'Inverted Row (Table)', secondary: ['lats', 'biceps', 'rear_delts'], needs: [],
    loads: ['shoulder', 'elbow'],
    cues: ['Стіл міцний і не перекидається', 'Тіло пряме, п’яти на підлозі', 'Тягни груди до краю стільниці'],
    video: 'jjSaYXeKiNk', // Inverted Row with Table | coachshellie
    bw: true,
  },
  {
    id: 'superman', name: 'Супермен лежачи на животі', muscle: 'back', equip: 'bodyweight', home: true, homeOnly: true, level: 1,
    nameEn: 'Superman', secondary: ['glutes', 'hamstrings'], needs: [],
    loads: ['lower_back'],
    cues: ['Ляж на живіт, руки витягни вперед', 'Підніми руки й ноги, погляд униз', 'Затримайся на 1–2 с і повільно опусти'],
    video: 'ZH0FS5Gp_eg', // Superman exercise - Fit Family Physical Therapy | Fit Family Physical Therapy
    bw: true,
  },

  // ───────────── lats (vertical pulls) ─────────────
  {
    id: 'lat_pulldown', name: 'Тяга верхнього блока', muscle: 'lats', equip: 'cable', home: false, level: 1,
    nameEn: 'Lat Pulldown', secondary: ['biceps', 'back', 'rear_delts'], needs: ['cables'],
    loads: ['shoulder', 'elbow'],
    cues: ['Стегна щільно під валиками', 'Тягни гриф до верху грудей', 'Опускай лікті вниз, а не назад'],
    video: 'bNmvKpJSWKM', // ✅ The PERFECT Lat Pulldown (DO THIS!) | Andrew Kwong (DeltaBolic)
    machine: 'lat_pulldown_m',
    bw: false,
  },
  {
    id: 'pull_up', name: 'Підтягування', muscle: 'lats', equip: 'bodyweight', home: false, level: 3,
    nameEn: 'Pull-up', secondary: ['biceps', 'back', 'core'], needs: ['pullup_bar'],
    loads: ['shoulder', 'elbow'],
    cues: ['Почни з повного вису', 'Опусти плечі, потім тягнись', 'Підборіддя над перекладиною'],
    video: 'ZPG8OsHKXLw', // The PERFECT Pull-Up (5 Steps) | Jeremy Ethier Shorts
    machine: 'pullup_station',
    bw: true,
  },
  {
    id: 'straight_arm_pulldown', name: 'Тяга прямими руками на верхньому блоці', muscle: 'lats', equip: 'cable', home: false, level: 2,
    nameEn: 'Straight-Arm Pulldown', secondary: ['triceps', 'core'], needs: ['cables'],
    loads: ['shoulder'],
    cues: ['Руки майже прямі весь рух', 'Невеликий нахил уперед', 'Тягни гриф до стегон по дузі'],
    video: 'lnec6DdscJU', // How To Do The PERFECT Straight Arm Pulldown | Andrew Kwong (DeltaBolic)
    bw: false,
  },
  {
    id: 'db_pullover', name: 'Пуловер з гантеллю лежачи на підлозі', muscle: 'lats', equip: 'dumbbell', home: true, level: 1,
    nameEn: 'Dumbbell Pullover', secondary: ['chest', 'triceps'], needs: ['dumbbells'],
    loads: ['shoulder', 'elbow'],
    cues: ['Тримай гантель обома руками над грудьми', 'Лікті злегка зігнуті', 'Заводь за голову без болю в плечі'],
    video: 'fUDUiefmvRo', // How To Do A Dumbbell Pull Over #shorts | Heather Robertson
    bw: false,
  },
  {
    id: 'db_lat_row', name: 'Тяга гантелі до стегна однією рукою', muscle: 'lats', equip: 'dumbbell', home: true, level: 1,
    nameEn: 'Single-Arm Dumbbell Lat Row', secondary: ['back', 'biceps'], needs: ['dumbbells'],
    loads: ['elbow'],
    cues: ['Упрись рукою в стілець', 'Лікоть ковзає близько до тулуба', 'Тягни гантель до стегна, не вгору'],
    video: 'fZ0QGss3nJ0', // Single Arm Dumbbell Row Tip for Better Lat Activation | SET FOR SET
    bw: false,
  },
  {
    id: 'chin_up', name: 'Підтягування зворотним хватом', muscle: 'lats', equip: 'bodyweight', home: false, level: 2,
    nameEn: 'Chin-up', secondary: ['biceps', 'back'], needs: ['pullup_bar'],
    loads: ['shoulder', 'elbow'],
    cues: ['Хват долонями до себе на ширині плечей', 'Почни з повного вису, плечі опущені', 'Тягни груди до перекладини'],
    video: 'Oi3bW9nQmGI', // ✅ HOW to do CHIN UPS | SaturnoMovement
    machine: 'pullup_station',
    bw: true,
  },

  // ───────────── shoulders (presses) ─────────────
  {
    id: 'overhead_press', name: 'Жим штанги стоячи', muscle: 'shoulders', equip: 'barbell', home: false, level: 2,
    nameEn: 'Barbell Overhead Press', secondary: ['triceps', 'side_delts', 'core'], needs: ['barbell'],
    loads: ['shoulder', 'elbow', 'wrist', 'lower_back'],
    cues: ['Сідниці й прес напружені', 'Не прогинайся в попереку', 'Голова проходить уперед під грифом'],
    video: '4LBVP2Oe7fg', // ✅ The PERFECT Barbell Overhead Press | Andrew Kwong (DeltaBolic)
    bw: false,
  },
  {
    id: 'machine_shoulder_press', name: 'Жим на плечі в тренажері', muscle: 'shoulders', equip: 'machine', home: false, level: 1,
    nameEn: 'Machine Shoulder Press', secondary: ['triceps', 'side_delts'], needs: ['machines'],
    loads: ['shoulder', 'elbow'],
    cues: ['Рукоятки на рівні плечей', 'Передпліччя вертикальні', 'Спина притиснута до спинки'],
    video: '6v4nrRVySj0', // ✅ The PERFECT Machine Shoulder Press! | Andrew Kwong (DeltaBolic)
    machine: 'shoulder_press_m',
    bw: false,
  },
  {
    id: 'db_shoulder_press', name: 'Жим гантелей сидячи', muscle: 'shoulders', equip: 'dumbbell', home: true, level: 1,
    nameEn: 'Seated Dumbbell Press', secondary: ['triceps', 'side_delts'], needs: ['dumbbells'],
    loads: ['shoulder', 'elbow'],
    cues: ['Сядь рівно, спина притиснута', 'Опускай гантелі до рівня вух', 'Тисни вгору без удару гантелями'],
    video: 'JmJzqda_0XQ', // Seated Dumbbell Shoulder Press - Under 60s How-to - Schaum Fitness | Chris Schaum
    bw: false,
  },
  {
    id: 'pike_push_up', name: 'Віджимання в позі «пайк»', muscle: 'shoulders', equip: 'bodyweight', home: true, level: 2,
    nameEn: 'Pike Push-up', secondary: ['triceps', 'chest'], needs: [],
    loads: ['shoulder', 'elbow', 'wrist'],
    cues: ['Таз високо, тіло — перевернута V', 'Опускай голову між руками', 'Лікті не розводь широко'],
    video: 'YHAQ3x19kOU', // Pike Push Up | Do It Right | Andrew Alinda
    bw: true,
  },
  {
    id: 'smith_shoulder_press', name: 'Жим на плечі в тренажері Сміта', muscle: 'shoulders', equip: 'machine', home: false, level: 1,
    nameEn: 'Smith Machine Shoulder Press', secondary: ['triceps', 'side_delts'], needs: ['machines', 'bench'],
    loads: ['shoulder', 'elbow'],
    cues: ['Лава під грифом, спинка вертикальна', 'Опускай гриф до рівня підборіддя', 'Передпліччя вертикальні'],
    video: 'E7ngsffMPR0', // ✅ The PERFECT Smith Machine Shoulder Press | Andrew Kwong (DeltaBolic)
    machine: 'smith_machine',
    bw: false,
  },

  // ───────────── side delts ─────────────
  {
    id: 'db_lateral_raise', name: 'Махи гантелями в сторони', muscle: 'side_delts', equip: 'dumbbell', home: true, level: 1,
    nameEn: 'Dumbbell Lateral Raise', secondary: [], needs: ['dumbbells'],
    loads: ['shoulder'],
    cues: ['Лікті злегка зігнуті', 'Піднімай до рівня плечей', 'Не здіймай плечі до вух'],
    video: 'lMYs7FY8os4', // ✅ The PERFECT Lateral Raise | Andrew Kwong (DeltaBolic)
    bw: false,
  },
  {
    id: 'cable_lateral_raise', name: 'Махи в сторону на нижньому блоці', muscle: 'side_delts', equip: 'cable', home: false, level: 2,
    nameEn: 'Cable Lateral Raise', secondary: [], needs: ['cables'],
    loads: ['shoulder'],
    cues: ['Стань боком до блока', 'Веди руку ліктем убік і вгору', 'Опускай повільно, без ривка'],
    video: 'JlT2xB92lY8', // Cable Lateral Raise Complete Guide | Andrew Kwong (DeltaBolic)
    bw: false,
  },
  {
    id: 'machine_lateral_raise', name: 'Махи в сторони в тренажері', muscle: 'side_delts', equip: 'machine', home: false, level: 1,
    nameEn: 'Machine Lateral Raise', secondary: [], needs: ['machines'],
    loads: ['shoulder'],
    cues: ['Плечі на рівні осі тренажера', 'Тисни валики ліктями, а не кистями', 'Затримайся вгорі на мить'],
    video: 'wRe2-fwSE_Y', // How to PROPERLY Use The Lateral Raise Machine #shoulderworkout #shoulder #shoulder | Colossus Fitness
    machine: 'lateral_raise_m',
    bw: false,
  },
  {
    id: 'db_upright_row', name: 'Тяга гантелей до підборіддя', muscle: 'side_delts', equip: 'dumbbell', home: true, level: 2,
    nameEn: 'Dumbbell Upright Row', secondary: ['shoulders', 'biceps'], needs: ['dumbbells'],
    loads: ['shoulder', 'wrist'],
    cues: ['Гантелі тримай ближче до тіла', 'Лікті ведуть рух і вищі за кисті', 'Зупиняйся на рівні грудей'],
    video: 'CgAdfBs9JfA', // FORM TIP Tuesday - How to do an Upright Row with Dumbbells | CHRISTINA DORNER
    bw: false,
  },
  {
    id: 'cable_y_raise', name: 'Y-підйоми на нижньому блоці', muscle: 'side_delts', equip: 'cable', home: false, level: 2,
    nameEn: 'Cable Y Raise', secondary: ['rear_delts'], needs: ['cables'],
    loads: ['shoulder'],
    cues: ['Тримай рукоятки нижніх блоків', 'Піднімай руки вгору й назовні буквою Y', 'Плечі опущені, без розгойдування'],
    video: 'Zy0M8JMLnD0', // CABLE Y RAISE QUICK TUTORIAL | Bradley Bowden
    bw: false,
  },

  // ───────────── rear delts ─────────────
  {
    id: 'face_pull', name: 'Тяга канату до обличчя', muscle: 'rear_delts', equip: 'cable', home: false, level: 1,
    nameEn: 'Face Pull', secondary: ['back', 'side_delts'], needs: ['cables'],
    loads: ['shoulder'],
    cues: ['Блок трохи вище голови', 'Тягни канат до лоба, лікті високо', 'Наприкінці розверни кулаки назад'],
    video: '0OSH-u5SkPg', // Cable Face Pulls | Paragon Training Methods | Paragon Training Methods
    bw: false,
  },
  {
    id: 'reverse_pec_deck', name: 'Зворотні розведення в «метелику»', muscle: 'rear_delts', equip: 'machine', home: false, level: 1,
    nameEn: 'Reverse Pec Deck', secondary: ['back'], needs: ['machines'],
    loads: ['shoulder'],
    cues: ['Сядь обличчям до спинки', 'Руки на рівні плечей', 'Розводь руками, не зводь лопатки'],
    video: 'H5UxZFl0lgk', // ✅ The PERFECT Rear Delt Machine Fly (DO THIS!) | Andrew Kwong (DeltaBolic)
    machine: 'reverse_pec_deck',
    bw: false,
  },
  {
    id: 'db_rear_delt_fly', name: 'Розведення гантелей у нахилі', muscle: 'rear_delts', equip: 'dumbbell', home: true, level: 1,
    nameEn: 'Dumbbell Rear Delt Fly', secondary: ['back'], needs: ['dumbbells'],
    loads: ['shoulder', 'lower_back'],
    cues: ['Нахились майже паралельно підлозі', 'Розводь руки в сторони, не назад', 'Бери легку вагу'],
    video: 'LsT-bR_zxLo', // The PERFECT Dumbbell Rear Delt Fly (DO THIS!) | Andrew Kwong (DeltaBolic)
    bw: false,
  },
  {
    id: 'db_rear_delt_row', name: 'Тяга гантелей у нахилі з розведеними ліктями', muscle: 'rear_delts', equip: 'dumbbell', home: true, level: 2,
    nameEn: 'Dumbbell Rear Delt Row', secondary: ['back', 'biceps'], needs: ['dumbbells'],
    loads: ['shoulder', 'elbow', 'lower_back'],
    cues: ['Лікті розведені під 90° до тулуба', 'Тягни гантелі до рівня грудей', 'Спина рівна, шия нейтральна'],
    video: 'PymKj8hi-Ks', // Rear Delt Row - Dumbbell | Jessie Gardner Hilgenberg
    bw: false,
  },
  {
    id: 'cable_rear_delt_fly', name: 'Зворотні розведення в кросовері', muscle: 'rear_delts', equip: 'cable', home: false, level: 2,
    nameEn: 'Cable Rear Delt Fly', secondary: ['back'], needs: ['cables'],
    loads: ['shoulder'],
    cues: ['Блоки на рівні плечей, троси навхрест', 'Розводь руки в сторони, лікті м’які', 'Не зводь лопатки, працюють плечі'],
    video: 'FeERX9UwspY', // The PERFECT Rear Delt Cable Fly | Andrew Kwong (DeltaBolic)
    bw: false,
  },

  // ───────────── biceps ─────────────
  {
    id: 'barbell_curl', name: 'Підйом штанги на біцепс', muscle: 'biceps', equip: 'barbell', home: false, level: 1,
    nameEn: 'Barbell Curl', secondary: [], needs: ['barbell'],
    loads: ['elbow', 'wrist'],
    cues: ['Лікті притиснуті до боків', 'Зап’ястя рівні', 'Не розгойдуй корпус'],
    video: '54x2WF1_Suc', // The Perfect Barbell Bicep Curl (DO THIS!) | Andrew Kwong (DeltaBolic)
    bw: false,
  },
  {
    id: 'cable_curl', name: 'Згинання рук на нижньому блоці', muscle: 'biceps', equip: 'cable', home: false, level: 1,
    nameEn: 'Cable Curl', secondary: [], needs: ['cables'],
    loads: ['elbow'],
    cues: ['Плечі нерухомі', 'Стисни біцепс у верхній точці', 'Опускай до повного розгинання'],
    video: 'CrbTqNOlFgE', // ✅ The PERFECT Cable Bicep Curl | Andrew Kwong (DeltaBolic)
    bw: false,
  },
  {
    id: 'db_curl', name: 'Підйом гантелей на біцепс', muscle: 'biceps', equip: 'dumbbell', home: true, level: 1,
    nameEn: 'Dumbbell Curl', secondary: [], needs: ['dumbbells'],
    loads: ['elbow', 'wrist'],
    cues: ['Лікті біля тулуба', 'Розвертай долоні вгору під час підйому', 'Опускай повільно'],
    video: 'NdJ_y2BCNkI', // How to do bicep curls with dumbbells | Nuffield Health
    bw: false,
  },
  {
    id: 'hammer_curl', name: 'Молоткові згинання з гантелями', muscle: 'biceps', equip: 'dumbbell', home: true, level: 1,
    nameEn: 'Hammer Curl', secondary: [], needs: ['dumbbells'],
    loads: ['elbow'],
    cues: ['Долоні дивляться одна на одну', 'Лікті не виходять уперед', 'Без ривків і розгойдування'],
    video: 'NyW2fT2gQhM', // Hammer Curls - Form Tip Do's and Don'ts | CHRISTINA DORNER
    bw: false,
  },
  {
    id: 'preacher_curl', name: 'Згинання рук у тренажері Скотта', muscle: 'biceps', equip: 'machine', home: false, level: 1,
    nameEn: 'Machine Preacher Curl', secondary: [], needs: ['machines'],
    loads: ['elbow'],
    cues: ['Пахви щільно на краю подушки', 'Опускай до майже прямих рук', 'Не відривай лікті від подушки'],
    video: 'S4dDLfp3e8w', // The PERFECT Machine Preacher Curl | Andrew Kwong (DeltaBolic)
    machine: 'preacher_curl_m',
    bw: false,
  },
  {
    id: 'incline_db_curl', name: 'Згинання рук з гантелями на похилій лаві', muscle: 'biceps', equip: 'dumbbell', home: false, level: 2,
    nameEn: 'Incline Dumbbell Curl', secondary: [], needs: ['dumbbells', 'bench'],
    loads: ['elbow', 'shoulder'],
    cues: ['Кут лави близько 45–60°', 'Руки висять вертикально за тулубом', 'Лікті нерухомі, опускай повільно'],
    video: 'uH3eBjuvhvI', // The PERFECT Incline Bicep Curl | Andrew Kwong (DeltaBolic)
    bw: false,
  },
  {
    id: 'towel_curl', name: 'Згинання рук з рушником', muscle: 'biceps', equip: 'bodyweight', home: true, level: 1,
    nameEn: 'Towel Biceps Curl', secondary: [], needs: [],
    loads: ['elbow'],
    cues: ['Прокинь рушник під стопу', 'Тягни рушник угору, нога чинить опір', 'Лікті біля тулуба, опускай повільно'],
    video: 'zZm6sxq5s8E', // Towel Bicep Curls Option 1 | Tommy Venuti
    bw: true,
  },

  // ───────────── triceps ─────────────
  {
    id: 'cable_pushdown', name: 'Розгинання рук на верхньому блоці', muscle: 'triceps', equip: 'cable', home: false, level: 1,
    nameEn: 'Triceps Pushdown', secondary: [], needs: ['cables'],
    loads: ['elbow'],
    cues: ['Лікті притиснуті до боків', 'Розгинай руки до кінця', 'Корпус нерухомий'],
    video: '-PqzEk57xiw', // ✅ The PERFECT Triceps Pushdown | Andrew Kwong (DeltaBolic)
    bw: false,
  },
  {
    id: 'skull_crusher', name: 'Французький жим лежачи', muscle: 'triceps', equip: 'barbell', home: false, level: 2,
    nameEn: 'Skull Crusher', secondary: [], needs: ['barbell', 'bench'],
    loads: ['elbow'],
    cues: ['Лікті дивляться в стелю', 'Опускай гриф до лоба або за голову', 'Рухаються лише передпліччя'],
    video: 'RetiLFQobXU', // ✅  The PERFECT Skull Crusher | Andrew Kwong (DeltaBolic)
    bw: false,
  },
  {
    id: 'overhead_db_extension', name: 'Розгинання гантелі з-за голови', muscle: 'triceps', equip: 'dumbbell', home: true, level: 1,
    nameEn: 'Overhead Dumbbell Extension', secondary: [], needs: ['dumbbells'],
    loads: ['elbow', 'shoulder'],
    cues: ['Тримай гантель обома руками за диск', 'Лікті вузько, дивляться вперед', 'Прес напружений, не прогинайся'],
    video: 'b_r_LW4HEcM', // ✅ The PERFECT Overhead DB Tricep Extension | Andrew Kwong (DeltaBolic)
    bw: false,
  },
  {
    id: 'chair_dips', name: 'Зворотні віджимання від стільця', muscle: 'triceps', equip: 'bodyweight', home: true, homeOnly: true, level: 1,
    nameEn: 'Chair Dip', secondary: ['chest', 'shoulders'], needs: [],
    loads: ['shoulder', 'elbow', 'wrist'],
    cues: ['Стілець стійкий, притулений до стіни', 'Спина ковзає близько до сидіння', 'Опускайся до 90° у ліктях'],
    video: 'jDafIn0WMUw', // HOW TO DO TRICEP DIPS - FORM TIP TUESDAY CDORNERFITNESS | CHRISTINA DORNER
    bw: true,
  },
  {
    id: 'cable_overhead_extension', name: 'Розгинання рук з-за голови на блоці', muscle: 'triceps', equip: 'cable', home: false, level: 2,
    nameEn: 'Cable Overhead Extension', secondary: [], needs: ['cables'],
    loads: ['elbow', 'shoulder'],
    cues: ['Стань спиною до блока, канат за головою', 'Лікті вузько й нерухомо біля голови', 'Розгинай руки вперед і вгору до кінця'],
    video: 'NTk0Igxqcsk', // The PERFECT High Cable Overhead Triceps Extension | Andrew Kwong (DeltaBolic)
    bw: false,
  },
  {
    id: 'diamond_push_up', name: 'Віджимання «діамант»', muscle: 'triceps', equip: 'bodyweight', home: true, level: 2,
    nameEn: 'Diamond Push-up', secondary: ['chest', 'shoulders'], needs: [],
    loads: ['elbow', 'wrist', 'shoulder'],
    cues: ['Кисті разом, пальці утворюють ромб', 'Лікті ковзають уздовж тулуба', 'Тіло пряме, прес напружений'],
    video: 'PPTj-MW2tcs', // ✅ How to Do the Perfect Diamond Push-Up #shorts | Andrew Kwong (DeltaBolic)
    bw: true,
  },

  // ───────────── quads ─────────────
  {
    id: 'squat', name: 'Присідання зі штангою', muscle: 'quads', equip: 'barbell', home: false, level: 2,
    nameEn: 'Barbell Back Squat', secondary: ['glutes', 'hamstrings', 'core'], needs: ['barbell'],
    loads: ['knee', 'lower_back', 'hip'],
    cues: ['Гриф на трапеціях, лікті вниз', 'Коліна йдуть у напрямку носків', 'Сідай до паралелі, спина рівна'],
    video: 'dW3zj79xfrc', // ✅ The PERFECT Barbell Squat | Andrew Kwong (DeltaBolic)
    bw: false,
  },
  {
    id: 'leg_press', name: 'Жим ногами', muscle: 'quads', equip: 'machine', home: false, level: 1,
    nameEn: 'Leg Press', secondary: ['glutes', 'hamstrings'], needs: ['machines'],
    loads: ['knee', 'hip'],
    cues: ['Поперек притиснутий до спинки', 'Стопи на ширині плечей', 'Не випрямляй коліна до замку'],
    video: 'EotSw18oR9w', // ✅ The PERFECT Leg Press | Andrew Kwong (DeltaBolic)
    machine: 'leg_press',
    bw: false,
  },
  {
    id: 'leg_extension', name: 'Розгинання ніг у тренажері', muscle: 'quads', equip: 'machine', home: false, level: 1,
    nameEn: 'Leg Extension', secondary: [], needs: ['machines'],
    loads: ['knee'],
    cues: ['Коліна на рівні осі тренажера', 'Валик над щиколотками', 'Затримайся вгорі на секунду'],
    video: 'uM86QE59Tgc', // The PERFECT Leg Extension | Andrew Kwong (DeltaBolic)
    machine: 'leg_extension_m',
    bw: false,
  },
  {
    id: 'goblet_squat', name: 'Гоблет-присідання з гантеллю', muscle: 'quads', equip: 'dumbbell', home: true, level: 1,
    nameEn: 'Goblet Squat', secondary: ['glutes', 'core'], needs: ['dumbbells'],
    loads: ['knee', 'hip'],
    cues: ['Тримай гантель біля грудей', 'Лікті йдуть між колінами', 'Груди підняті, п’яти на підлозі'],
    video: '7-80HiXX1K8', // Goblet Squat [How To] | Le Sweat
    bw: false,
  },
  {
    id: 'lunges_db', name: 'Випади з гантелями', muscle: 'quads', equip: 'dumbbell', home: true, level: 1,
    nameEn: 'Dumbbell Lunge', secondary: ['glutes', 'hamstrings'], needs: ['dumbbells'],
    loads: ['knee', 'hip'],
    cues: ['Крок достатньо довгий', 'Заднє коліно майже торкається підлоги', 'Корпус вертикальний'],
    video: 'UFh1v8Gbnyg', // Dumbbell Walking Lunges | John Rusin
    bw: false,
  },
  {
    id: 'bulgarian_split_squat', name: 'Болгарські випади', muscle: 'quads', equip: 'dumbbell', home: true, level: 2,
    nameEn: 'Bulgarian Split Squat', secondary: ['glutes', 'hamstrings'], needs: ['dumbbells'],
    loads: ['knee', 'hip'],
    cues: ['Задня стопа на стільці чи дивані', 'Опускайся вертикально вниз', 'Вага на п’яті передньої ноги'],
    video: 'Cow3ESXmrTU', // ✅ The PERFECT Bulgarian Split Squat | Andrew Kwong (DeltaBolic)
    bw: false,
  },
  {
    id: 'hack_squat', name: 'Гак-присідання в тренажері', muscle: 'quads', equip: 'machine', home: false, level: 2,
    nameEn: 'Hack Squat', secondary: ['glutes'], needs: ['machines'],
    loads: ['knee', 'hip'],
    cues: ['Спина й плечі щільно до подушок', 'Стопи на ширині плечей посередині', 'Опускайся глибоко, коліна в бік носків'],
    video: 'g9i05umL5vc', // How to Hack Squat #beginner #fitnesstip #howto | Jeremy Sry
    machine: 'hack_squat_m',
    bw: false,
  },
  {
    id: 'bodyweight_squat', name: 'Присідання без ваги', muscle: 'quads', equip: 'bodyweight', home: true, level: 1,
    nameEn: 'Bodyweight Squat', secondary: ['glutes'], needs: [],
    loads: ['knee', 'hip'],
    cues: ['Стопи на ширині плечей', 'Таз назад і вниз, груди підняті', 'Коліна йдуть у напрямку носків'],
    video: 'eFEVKmp3M4g', // How to squat ✅ | Oliver Sjostrom
    bw: true,
  },
  {
    id: 'reverse_lunge', name: 'Зворотні випади', muscle: 'quads', equip: 'bodyweight', home: true, level: 1,
    nameEn: 'Reverse Lunge', secondary: ['glutes', 'hamstrings'], needs: [],
    loads: ['knee', 'hip'],
    cues: ['Крокуй назад, корпус вертикальний', 'Заднє коліно майже торкається підлоги', 'Відштовхуйся п’ятою передньої ноги'],
    video: 'b_2qgdXT_QQ', // Body Weight Reverse Lunge | Face-Off Fitness
    bw: true,
  },

  // ───────────── hamstrings ─────────────
  {
    id: 'romanian_deadlift', name: 'Румунська тяга', muscle: 'hamstrings', equip: 'barbell', home: false, level: 2,
    nameEn: 'Romanian Deadlift', secondary: ['glutes', 'back'], needs: ['barbell'],
    loads: ['lower_back', 'hip'],
    cues: ['Відводь таз назад, коліна м’які', 'Гриф ковзає по стегнах', 'Спина рівна до кінця руху'],
    video: 'q9vTsNHhTlQ', // Perfect Romanian Deadlift (RDL) | RNT Fitness
    bw: false,
  },
  {
    id: 'seated_leg_curl', name: 'Згинання ніг сидячи в тренажері', muscle: 'hamstrings', equip: 'machine', home: false, level: 1,
    nameEn: 'Seated Leg Curl', secondary: [], needs: ['machines'],
    loads: ['knee'],
    cues: ['Коліна на рівні осі тренажера', 'Нахились трохи вперед', 'Повертай ноги повільно'],
    video: 'PrOgYZiv3cM', // Seated Hamstring Curl - Under 60s How-to - Schaum Fitness | Chris Schaum
    machine: 'seated_leg_curl_m',
    bw: false,
  },
  {
    id: 'db_rdl', name: 'Румунська тяга з гантелями', muscle: 'hamstrings', equip: 'dumbbell', home: true, level: 1,
    nameEn: 'Dumbbell Romanian Deadlift', secondary: ['glutes', 'back'], needs: ['dumbbells'],
    loads: ['lower_back', 'hip'],
    cues: ['Гантелі близько до ніг', 'Відводь таз назад до натягу ззаду стегна', 'Спина рівна, погляд униз'],
    video: 'hu3jRvTc_po', // The PERFECT Dumbbell Romanian Deadlift | Andrew Kwong (DeltaBolic)
    bw: false,
  },
  {
    id: 'single_leg_rdl', name: 'Румунська тяга на одній нозі', muscle: 'hamstrings', equip: 'dumbbell', home: true, level: 2,
    nameEn: 'Single-Leg Romanian Deadlift', secondary: ['glutes', 'core'], needs: ['dumbbells'],
    loads: ['lower_back', 'hip'],
    cues: ['Гантель у руці навпроти опорної ноги', 'Таз рівний, не розвертай його', 'Задня нога й корпус — одна лінія'],
    video: '0jB1ZWv9Gy8', // Single Leg Deadlift (Single Dumbbell) #howtoexercise #exercisedemo | FIT Sisters - Lucy & Rosie
    bw: false,
  },
  {
    id: 'lying_leg_curl', name: 'Згинання ніг лежачи в тренажері', muscle: 'hamstrings', equip: 'machine', home: false, level: 1,
    nameEn: 'Lying Leg Curl', secondary: [], needs: ['machines'],
    loads: ['knee'],
    cues: ['Коліна трохи за краєм лави', 'Валик над п’ятами, таз притиснутий', 'Повертай ноги повільно'],
    video: '5T2-sL81fMU', // Lying leg curl machine | Caro_Fit_Coach
    machine: 'lying_leg_curl_m',
    bw: false,
  },
  {
    id: 'sliding_leg_curl', name: 'Згинання ніг лежачи з рушником', muscle: 'hamstrings', equip: 'bodyweight', home: true, homeOnly: true, level: 2,
    nameEn: 'Sliding Leg Curl', secondary: ['glutes'], needs: [],
    loads: ['knee', 'hip'],
    cues: ['П’яти на рушнику на гладкій підлозі', 'Підніми таз у сідничний міст', 'Підтягуй п’яти до себе, таз не опускай'],
    video: 'TtCGepVWDQc', // Towel Hamstring Curl | Girls Gone Strong | Women's Health & Fitness
    bw: true,
  },

  // ───────────── glutes ─────────────
  {
    id: 'hip_thrust', name: 'Хіп-траст зі штангою', muscle: 'glutes', equip: 'barbell', home: false, level: 2,
    nameEn: 'Barbell Hip Thrust', secondary: ['hamstrings', 'quads'], needs: ['barbell', 'bench'],
    loads: ['hip', 'lower_back'],
    cues: ['Лопатки на краю лави', 'Підборіддя притиснуте, погляд уперед', 'Вгорі стисни сідниці, не прогинайся'],
    video: '-GEVlyzVbcg', // Perfect Hip Thrust Form in 30 Seconds! #workout #glutes #tutorial | Mixed Fitness Arts
    bw: false,
  },
  {
    id: 'db_hip_thrust', name: 'Хіп-траст з гантелею', muscle: 'glutes', equip: 'dumbbell', home: false, level: 1,
    nameEn: 'Dumbbell Hip Thrust', secondary: ['hamstrings', 'quads'], needs: ['dumbbells', 'bench'],
    loads: ['hip', 'lower_back'],
    cues: ['Лопатки на краю лави, гантеля на тазі', 'Підборіддя притиснуте, погляд уперед', 'Вгорі стисни сідниці, не прогинайся'],
    swapOnly: true,
    video: null,
    bw: false,
  },
  {
    id: 'cable_kickback', name: 'Відведення ноги назад на нижньому блоці', muscle: 'glutes', equip: 'cable', home: false, level: 1,
    nameEn: 'Cable Glute Kickback', secondary: ['hamstrings'], needs: ['cables'],
    loads: ['hip'],
    cues: ['Тримайся за стійку, корпус нерухомий', 'Відводь ногу сідницею, не попереком', 'Повертай ногу повільно'],
    video: '2aSf_yYjT4E', // Try This Cable Kickback To Feel Your Glutes | Markow Training Systems
    bw: false,
  },
  {
    id: 'glute_bridge', name: 'Сідничний міст', muscle: 'glutes', equip: 'bodyweight', home: true, level: 1,
    nameEn: 'Glute Bridge', secondary: ['hamstrings', 'core'], needs: [],
    loads: ['hip'],
    cues: ['П’яти близько до сідниць', 'Тисни п’ятами в підлогу', 'Вгорі стисни сідниці на секунду'],
    video: 'omXcDmLBtzc', // How To Do Glute Bridge | Correct Form | Calixpert
    bw: true,
  },
  {
    id: 'single_leg_glute_bridge', name: 'Сідничний міст на одній нозі', muscle: 'glutes', equip: 'bodyweight', home: true, level: 2,
    nameEn: 'Single-Leg Glute Bridge', secondary: ['hamstrings', 'core'], needs: [],
    loads: ['hip', 'lower_back'],
    cues: ['Вільну ногу тримай угорі', 'Таз піднімай рівно, без перекосу', 'Тисни п’ятою опорної ноги'],
    video: 'KJ6p9yG_4aA', // Single Leg Glute Bridge | Thinking Clinically
    bw: true,
  },
  {
    id: 'hip_abduction_machine', name: 'Розведення ніг у тренажері', muscle: 'glutes', equip: 'machine', home: false, level: 1,
    nameEn: 'Hip Abduction Machine', secondary: [], needs: ['machines'],
    loads: ['hip'],
    cues: ['Сядь глибоко, спина до спинки', 'Розводь коліна зусиллям сідниць', 'Повертай повільно, без удару вагою'],
    video: 'tu4o4quPv2k', // Hip Abduction Machine (KNOW THE DIFFERENCE!) | Andrew Kwong (DeltaBolic)
    machine: 'hip_abduction_m',
    bw: false,
  },

  // ───────────── calves (exactly ONE home option — spec S4) ─────────────
  {
    id: 'standing_calf_raise', name: 'Підйом на носки стоячи в тренажері', muscle: 'calves', equip: 'machine', home: false, level: 1,
    nameEn: 'Standing Calf Raise', secondary: [], needs: ['machines'],
    loads: ['lower_back'],
    cues: ['П’яти опускай нижче платформи', 'Піднімайся на максимум угору', 'Без пружинення внизу'],
    video: '95itLfMBG40', // Standing Calf Raise (Machine) | BrooklynFitness
    machine: 'standing_calf_m',
    bw: false,
  },
  {
    id: 'seated_calf_raise', name: 'Підйом на носки сидячи в тренажері', muscle: 'calves', equip: 'machine', home: false, level: 1,
    nameEn: 'Seated Calf Raise', secondary: [], needs: ['machines'],
    loads: [],
    cues: ['Валик щільно на стегнах', 'Повна амплітуда вниз і вгору', 'Затримайся вгорі на секунду'],
    video: 'Vvep_tQLy84', // Seated Machine Calf Raise: Physio Exercise for Soleus Strength & Achilles Tendon Loading | The BeFit Physio Method
    machine: 'seated_calf_m',
    bw: false,
  },
  {
    id: 'db_calf_raise', name: 'Підйом на носки з гантелями', muscle: 'calves', equip: 'dumbbell', home: true, level: 1,
    nameEn: 'Dumbbell Calf Raise', secondary: [], needs: ['dumbbells'],
    loads: [],
    cues: ['Стань носками на сходинку', 'Опускай п’яти нижче краю', 'Піднімайся повільно до кінця'],
    video: 'C8gR_i25oI0', // Dumbbell Calf Raise from Deficit | Girls Gone Strong | Women's Health & Fitness
    bw: false,
  },
  {
    id: 'leg_press_calf_raise', name: 'Підйом на носки в тренажері для жиму ногами', muscle: 'calves', equip: 'machine', home: false, level: 1,
    nameEn: 'Leg Press Calf Raise', secondary: [], needs: ['machines'],
    loads: [],
    cues: ['Носки на нижньому краю платформи', 'Коліна прямі, але не в замку', 'Повна амплітуда, затримайся вгорі'],
    video: 'DvEnixpoSg0', // Leg Press Calf Raise | Build Programming
    machine: 'leg_press',
    bw: false,
  },

  // ───────────── core ─────────────
  {
    id: 'plank', name: 'Планка', muscle: 'core', equip: 'bodyweight', home: true, level: 1,
    nameEn: 'Plank', secondary: ['shoulders'], needs: [], timed: true,
    loads: ['shoulder', 'lower_back'],
    cues: ['Лікті під плечима', 'Сідниці й прес напружені', 'Таз не провисає й не задирається'],
    video: 'nVIeqNLGLa0', // Form Review: How to Do a Proper Plank | FitnessBlender
    bw: true,
  },
  {
    id: 'dead_bug', name: 'Мертвий жук', muscle: 'core', equip: 'bodyweight', home: true, level: 1,
    nameEn: 'Dead Bug', secondary: [], needs: [],
    loads: [],
    cues: ['Поперек притиснутий до підлоги', 'Опускай протилежні руку й ногу', 'Видихай під час руху'],
    video: 'twDnCxAx9LM', // How to Improve Core Stability: Dead Bugs Exercise | Orillia Sports Medicine And Rehabilitation
    bw: true,
  },
  {
    id: 'hanging_leg_raise', name: 'Підйом ніг у висі', muscle: 'core', equip: 'bodyweight', home: false, level: 3,
    nameEn: 'Hanging Leg Raise', secondary: ['lats'], needs: ['pullup_bar'],
    loads: ['shoulder', 'lower_back', 'hip'],
    cues: ['Не розгойдуйся', 'Підкручуй таз угору наприкінці', 'Опускай ноги повільно'],
    video: '0wSUjj5j1xo', // How To Do Hanging Leg Raises | Correct Form | Calixpert
    bw: true,
  },
  {
    id: 'cable_crunch', name: 'Скручування на верхньому блоці', muscle: 'core', equip: 'cable', home: false, level: 2,
    nameEn: 'Cable Crunch', secondary: [], needs: ['cables'],
    loads: ['lower_back'],
    cues: ['Стань на коліна, канат біля голови', 'Скручуй хребет, таз нерухомий', 'Не тягни руками'],
    video: 'ByZJuk85YuE', // ❌ Cable Crunch Mistakes (FIX THESE!) | Andrew Kwong (DeltaBolic)
    bw: false,
  },
  {
    id: 'side_plank', name: 'Бокова планка', muscle: 'core', equip: 'bodyweight', home: true, level: 1,
    nameEn: 'Side Plank', secondary: ['glutes'], needs: [], timed: true,
    loads: ['shoulder'],
    cues: ['Лікоть під плечем', 'Тіло — пряма лінія, таз угорі', 'Дихай рівно, прес напружений'],
    video: 'BtM0a9x1F5o', // Side plank proper form #fitness #shorts | Nerd Fitness
    bw: true,
  },
  {
    id: 'hanging_knee_raise', name: 'Підйом колін у висі', muscle: 'core', equip: 'bodyweight', home: false, level: 2,
    nameEn: 'Hanging Knee Raise', secondary: [], needs: ['pullup_bar'],
    loads: ['shoulder', 'hip'],
    cues: ['Повисни на прямих руках, без розгойдування', 'Підтягуй коліна до грудей', 'Опускай ноги повільно й під контролем'],
    video: 'Fl8rJJ7mZJM', // How To Do Hanging Knee Raises | M0TTA
    bw: true,
  },

  // ───────────── machine catalogue (data/machines.js): listed only once the user picks their gym ─────────────
  {
    id: 'machine_incline_press', name: 'Жим у тренажері на похилій', muscle: 'chest', equip: 'machine', home: false, level: 1,
    nameEn: 'Machine Incline Press', secondary: ['shoulders', 'triceps'], needs: ['machines'],
    loads: ['shoulder', 'elbow'],
    cues: ['Спина притиснута до спинки', 'Тисни рукоятки вгору й уперед', 'Опускай повільно, лікті не розводь'],
    machine: 'incline_press_m', catalog: true,
    video: null,
    bw: false,
  },
  {
    id: 'low_to_high_cable_fly', name: 'Зведення рук у кросовері знизу вгору', muscle: 'chest', equip: 'cable', home: false, level: 2,
    nameEn: 'Low-to-High Cable Fly', secondary: ['shoulders'], needs: ['cables'],
    loads: ['shoulder'],
    cues: ['Блоки внизу, зводь руки до рівня очей', 'Лікті злегка зігнуті й нерухомі', 'Не розгойдуй корпус'],
    machine: 'cable_crossover', catalog: true,
    video: null,
    bw: false,
  },
  {
    id: 'smith_bench_press', name: 'Жим лежачи в машині Сміта', muscle: 'chest', equip: 'machine', home: false, level: 1,
    nameEn: 'Smith Machine Bench Press', secondary: ['triceps', 'shoulders'], needs: ['machines', 'bench'],
    loads: ['shoulder', 'elbow', 'wrist'],
    cues: ['Лава під грифом на рівні грудей', 'Лопатки зведені, стопи на підлозі', 'Опускай гриф до низу грудей'],
    machine: 'smith_machine', catalog: true,
    video: null,
    bw: false,
  },
  {
    id: 'parallel_bar_dip', name: 'Віджимання на брусах', muscle: 'chest', equip: 'bodyweight', home: false, level: 3,
    nameEn: 'Parallel Bar Dip', secondary: ['triceps', 'shoulders'], needs: ['pullup_bar'],
    loads: ['shoulder', 'elbow', 'wrist'],
    cues: ['Корпус трохи нахилений уперед', 'Опускайся до кута в плечі 90°', 'Не розгойдуйся, піднімайся плавно'],
    machine: 'dip_station', catalog: true,
    video: null,
    bw: true,
  },
  {
    id: 'close_grip_pulldown', name: 'Тяга верхнього блока вузьким хватом', muscle: 'lats', equip: 'cable', home: false, level: 1,
    nameEn: 'Close-Grip Lat Pulldown', secondary: ['biceps', 'back'], needs: ['cables'],
    loads: ['shoulder', 'elbow'],
    cues: ['Нейтральний хват, груди вперед', 'Тягни лікті вниз до боків', 'Не відкидайся назад'],
    machine: 'lat_pulldown_m', catalog: true,
    video: null,
    bw: false,
  },
  {
    id: 'single_arm_pulldown', name: 'Тяга верхнього блока однією рукою', muscle: 'lats', equip: 'cable', home: false, level: 2,
    nameEn: 'Single-Arm Cable Pulldown', secondary: ['biceps'], needs: ['cables'],
    loads: ['shoulder', 'elbow'],
    cues: ['Сядь боком, лікоть веди до тазу', 'Не скручуй корпус', 'Повертай руку повільно вгору'],
    machine: 'lat_pulldown_m', catalog: true,
    video: null,
    bw: false,
  },
  {
    id: 'machine_row', name: 'Горизонтальна тяга в тренажері', muscle: 'back', equip: 'machine', home: false, level: 1,
    nameEn: 'Machine Seated Row', secondary: ['lats', 'biceps'], needs: ['machines'],
    loads: ['lower_back', 'elbow'],
    cues: ['Груди притиснуті до упору', 'Тягни лікті назад, зводь лопатки', 'Не округляй спину при поверненні'],
    machine: 'seated_row_m', catalog: true,
    video: null,
    bw: false,
  },
  {
    id: 'machine_high_row', name: 'Вертикальна тяга в тренажері', muscle: 'back', equip: 'machine', home: false, level: 1,
    nameEn: 'Machine High Row', secondary: ['lats', 'rear_delts'], needs: ['machines'],
    loads: ['shoulder', 'elbow'],
    cues: ['Сядь рівно, груди до упору', 'Тягни рукоятки до верху грудей', 'Затримайся на мить, лопатки разом'],
    machine: 'high_row_m', catalog: true,
    video: null,
    bw: false,
  },
  {
    id: 'iso_lateral_row', name: 'Тяга з упором на груди (Iso-lateral)', muscle: 'back', equip: 'machine', home: false, level: 1,
    nameEn: 'Iso-Lateral Row', secondary: ['lats', 'rear_delts'], needs: ['machines'],
    loads: ['elbow'],
    cues: ['Груди на упорі, плечі опущені', 'Тягни кожною рукою окремо чи разом', 'Не відштовхуйся корпусом'],
    machine: 'iso_row_m', catalog: true,
    video: null,
    bw: false,
  },
  {
    id: 'smith_row', name: 'Тяга в нахилі в машині Сміта', muscle: 'back', equip: 'machine', home: false, level: 2,
    nameEn: 'Smith Machine Row', secondary: ['lats', 'biceps'], needs: ['machines'],
    loads: ['lower_back', 'elbow'],
    cues: ['Нахил корпусу близько 45°', 'Тягни гриф до низу живота', 'Спина пряма, коліна м’які'],
    machine: 'smith_machine', catalog: true,
    video: null,
    bw: false,
  },
  {
    id: 'assisted_pull_up', name: 'Підтягування в гравітроні', muscle: 'lats', equip: 'machine', home: false, level: 1,
    nameEn: 'Assisted Pull-up', secondary: ['biceps', 'back'], needs: ['machines'],
    loads: ['shoulder', 'elbow'],
    cues: ['Підбери вагу, що дає 8–10 повторень', 'Тягни груди до перекладини', 'Опускайся повністю й повільно'],
    machine: 'assisted_pullup_m', catalog: true,
    video: null,
    bw: false,
  },
  {
    id: 'machine_pullover', name: 'Пулловер у тренажері', muscle: 'lats', equip: 'machine', home: false, level: 1,
    nameEn: 'Machine Pullover', secondary: ['chest', 'triceps'], needs: ['machines'],
    loads: ['shoulder'],
    cues: ['Плечі під віссю тренажера', 'Тисни ліктями вниз і до себе', 'Не прогинай поперек'],
    machine: 'pullover_m', catalog: true,
    video: null,
    bw: false,
  },
  {
    id: 'back_extension', name: 'Гіперекстензія', muscle: 'back', equip: 'bodyweight', home: false, level: 1,
    nameEn: 'Back Extension', secondary: ['glutes', 'hamstrings'], needs: [],
    loads: ['lower_back'],
    cues: ['Опора на верх стегон, спина пряма', 'Піднімайся до прямої лінії з ногами', 'Без прогину в попереку нагорі'],
    machine: 'back_extension_m', catalog: true,
    video: null,
    bw: true,
  },
  {
    id: 'smith_squat', name: 'Присідання в машині Сміта', muscle: 'quads', equip: 'machine', home: false, level: 1,
    nameEn: 'Smith Machine Squat', secondary: ['glutes'], needs: ['machines'],
    loads: ['knee', 'lower_back', 'hip'],
    cues: ['Стопи трохи попереду грифа', 'Опускайся, поки стегна паралельні підлозі', 'Коліна йдуть за носками'],
    machine: 'smith_machine', catalog: true,
    video: null,
    bw: false,
  },
  {
    id: 'belt_squat', name: 'Присідання з поясом у тренажері', muscle: 'quads', equip: 'machine', home: false, level: 2,
    nameEn: 'Belt Squat', secondary: ['glutes'], needs: ['machines'],
    loads: ['knee', 'hip'],
    cues: ['Пояс щільно на стегнах', 'Корпус вертикально, спина пряма', 'Опускайся глибоко, стопи не відривай'],
    machine: 'belt_squat_m', catalog: true,
    video: null,
    bw: false,
  },
  {
    id: 'one_leg_press', name: 'Жим однією ногою', muscle: 'quads', equip: 'machine', home: false, level: 2,
    nameEn: 'Single-Leg Press', secondary: ['glutes'], needs: ['machines'],
    loads: ['knee', 'hip'],
    cues: ['Стопа посередині платформи', 'Таз не відривай від сидіння', 'Не випрямляй коліно до кінця'],
    machine: 'leg_press', catalog: true,
    video: null,
    bw: false,
  },
  {
    id: 'hip_adduction_machine', name: 'Зведення стегон у тренажері', muscle: 'glutes', equip: 'machine', home: false, level: 1,
    nameEn: 'Hip Adduction Machine', secondary: [], needs: ['machines'],
    loads: ['hip'],
    cues: ['Сядь рівно, подушки по внутрішній стороні', 'Зводь ноги плавно, без ривка', 'Повертай повільно, не скидай вагу'],
    machine: 'hip_adduction_m', catalog: true,
    video: null,
    bw: false,
  },
  {
    id: 'glute_kickback_machine', name: 'Відведення ноги назад у тренажері', muscle: 'glutes', equip: 'machine', home: false, level: 1,
    nameEn: 'Glute Kickback Machine', secondary: ['hamstrings'], needs: ['machines'],
    loads: ['hip', 'lower_back'],
    cues: ['Спирайся грудьми на упор', 'Штовхай п’ятою назад, без прогину в попереку', 'Затримайся нагорі, потім повільно вниз'],
    machine: 'glute_kickback_m', catalog: true,
    video: null,
    bw: false,
  },
  {
    id: 'machine_hip_thrust', name: 'Сідничний міст у тренажері', muscle: 'glutes', equip: 'machine', home: false, level: 1,
    nameEn: 'Machine Hip Thrust', secondary: ['hamstrings'], needs: ['machines'],
    loads: ['lower_back', 'hip'],
    cues: ['Лопатки на упорі, стопи на ширині плечей', 'Піднімай таз, стискаючи сідниці', 'Підборіддя до грудей, без прогину'],
    machine: 'hip_thrust_m', catalog: true,
    video: null,
    bw: false,
  },
  {
    id: 'reverse_hyper', name: 'Реверс-гіперекстензія', muscle: 'glutes', equip: 'machine', home: false, level: 2,
    nameEn: 'Reverse Hyperextension', secondary: ['hamstrings', 'back'], needs: ['machines'],
    loads: ['lower_back', 'hip'],
    cues: ['Лежи животом на подушці, руки тримаються', 'Піднімай ноги до лінії тулуба', 'Без розгойдування, опускай повільно'],
    machine: 'reverse_hyper_m', catalog: true,
    video: null,
    bw: false,
  },
  {
    id: 'glute_ham_raise', name: 'Підйом на тренажері GHD', muscle: 'hamstrings', equip: 'machine', home: false, level: 3,
    nameEn: 'Glute-Ham Raise', secondary: ['glutes', 'back'], needs: ['machines'],
    loads: ['knee', 'lower_back'],
    cues: ['Стопи зафіксовані, коліна на подушці', 'Тягнись корпусом униз під контролем', 'Піднімайся силою задньої поверхні стегон'],
    machine: 'ghd_m', catalog: true,
    video: null,
    bw: false,
  },
  {
    id: 'smith_calf_raise', name: 'Підйом на носки в машині Сміта', muscle: 'calves', equip: 'machine', home: false, level: 1,
    nameEn: 'Smith Machine Calf Raise', secondary: [], needs: ['machines'],
    loads: [],
    cues: ['Носки на підвищенні, гриф на плечах', 'Повністю опускай п’яти', 'Піднімайся на максимум, пауза нагорі'],
    machine: 'smith_machine', catalog: true,
    video: null,
    bw: false,
  },
  {
    id: 'machine_biceps_curl', name: 'Згинання на біцепс у тренажері', muscle: 'biceps', equip: 'machine', home: false, level: 1,
    nameEn: 'Machine Biceps Curl', secondary: [], needs: ['machines'],
    loads: ['elbow'],
    cues: ['Плечі опущені, лікті на подушці', 'Згинай до пікового скорочення', 'Опускай повільно, не скидай вагу'],
    machine: 'biceps_curl_m', catalog: true,
    video: null,
    bw: false,
  },
  {
    id: 'rope_hammer_curl', name: 'Молотковий підйом на блоці з канатом', muscle: 'biceps', equip: 'cable', home: false, level: 1,
    nameEn: 'Cable Rope Hammer Curl', secondary: [], needs: ['cables'],
    loads: ['elbow', 'wrist'],
    cues: ['Лікті притиснуті до боків', 'Нейтральний хват, канат до плечей', 'Опускай повільно до повного випрямлення'],
    machine: 'cable_tower', catalog: true,
    video: null,
    bw: false,
  },
  {
    id: 'machine_triceps_extension', name: 'Розгинання на трицепс у тренажері', muscle: 'triceps', equip: 'machine', home: false, level: 1,
    nameEn: 'Machine Triceps Extension', secondary: [], needs: ['machines'],
    loads: ['elbow'],
    cues: ['Лікті на подушках, плечі опущені', 'Розгинай руки до кінця без ривка', 'Повертай повільно, не здіймай плечі'],
    machine: 'triceps_ext_m', catalog: true,
    video: null,
    bw: false,
  },
  {
    id: 'seated_dip_machine', name: 'Віджимання в тренажері сидячи', muscle: 'triceps', equip: 'machine', home: false, level: 1,
    nameEn: 'Seated Dip Machine', secondary: ['chest', 'shoulders'], needs: ['machines'],
    loads: ['shoulder', 'elbow'],
    cues: ['Спина на спинці, лікті біля тулуба', 'Тисни рукоятки вниз до розгинання', 'Не піднімай плечі до вух'],
    machine: 'dip_machine', catalog: true,
    video: null,
    bw: false,
  },
  {
    id: 'machine_crunch', name: 'Скручування в тренажері для преса', muscle: 'core', equip: 'machine', home: false, level: 1,
    nameEn: 'Machine Crunch', secondary: [], needs: ['machines'],
    loads: ['lower_back'],
    cues: ['Підтягуй груди до тазу, а не руками', 'Видихай на скручуванні', 'Повертайся повільно, прес напружений'],
    machine: 'ab_crunch_m', catalog: true,
    video: null,
    bw: false,
  },
  {
    id: 'rotary_torso', name: 'Ротація корпусу в тренажері', muscle: 'core', equip: 'machine', home: false, level: 1,
    nameEn: 'Rotary Torso Machine', secondary: [], needs: ['machines'],
    loads: ['lower_back'],
    cues: ['Таз зафіксований, повертай лише корпус', 'Мала вага, рух плавний', 'Не скручуй шию, дивись уперед'],
    machine: 'rotary_torso_m', catalog: true,
    video: null,
    bw: false,
  },
  {
    id: 'captains_chair_leg_raise', name: 'Підйом ніг у римському стільці', muscle: 'core', equip: 'bodyweight', home: false, level: 2,
    nameEn: 'Roman Chair Leg Raise', secondary: [], needs: ['pullup_bar'],
    loads: ['shoulder', 'hip'],
    cues: ['Спина притиснута, лікті на упорах', 'Піднімай коліна до грудей', 'Опускай ноги повільно, без розгойдування'],
    machine: 'captains_chair', catalog: true,
    video: null,
    bw: true,
  },
  {
    id: 'decline_sit_up', name: 'Скручування на похилій лаві', muscle: 'core', equip: 'bodyweight', home: false, level: 2,
    nameEn: 'Decline Sit-up', secondary: [], needs: ['bench'],
    loads: ['lower_back', 'neck'],
    cues: ['Ноги зафіксовані, руки на грудях', 'Скручуйся, відриваючи лопатки', 'Опускайся повільно без ривка'],
    machine: 'ab_bench', catalog: true,
    video: null,
    bw: true,
  },
  {
    id: 'cable_woodchop', name: 'Дроворуб на блоці', muscle: 'core', equip: 'cable', home: false, level: 2,
    nameEn: 'Cable Woodchop', secondary: ['shoulders'], needs: ['cables'],
    loads: ['lower_back'],
    cues: ['Тягни блок по діагоналі, повертаючи корпус', 'Руки майже прямі, таз стабільний', 'Контролюй повернення без ривка'],
    machine: 'cable_tower', catalog: true,
    video: null,
    bw: false,
  },
  {
    id: 'front_squat', name: 'Фронтальні присідання', muscle: 'quads', equip: 'barbell', home: false, level: 3,
    nameEn: 'Barbell Front Squat', secondary: ['glutes', 'core'], needs: ['barbell'],
    loads: ['knee', 'lower_back', 'wrist'],
    cues: ['Гриф на передніх дельтах, лікті високо', 'Корпус вертикально, спина пряма', 'Опускайся глибоко, коліна над носками'],
    machine: 'power_rack', catalog: true,
    video: null,
    bw: false,
  },
  {
    id: 'close_grip_bench_press', name: 'Жим штанги лежачи вузьким хватом', muscle: 'triceps', equip: 'barbell', home: false, level: 2,
    nameEn: 'Close-Grip Bench Press', secondary: ['chest', 'shoulders'], needs: ['barbell', 'bench'],
    loads: ['shoulder', 'elbow', 'wrist'],
    cues: ['Хват трохи вужчий за плечі', 'Лікті близько до тулуба', 'Опускай гриф до низу грудей'],
    machine: 'flat_bench', catalog: true,
    video: null,
    bw: false,
  },
  {
    id: 'incline_barbell_press', name: 'Жим штанги на похилій лаві', muscle: 'chest', equip: 'barbell', home: false, level: 2,
    nameEn: 'Incline Barbell Press', secondary: ['shoulders', 'triceps'], needs: ['barbell', 'bench'],
    loads: ['shoulder', 'elbow', 'wrist'],
    cues: ['Кут лави 30–45 градусів', 'Опускай гриф до верху грудей', 'Лопатки зведені, стопи на підлозі'],
    machine: 'adjustable_bench', catalog: true,
    video: null,
    bw: false,
  },
  {
    id: 'db_step_up', name: 'Зашагування на лаву з гантелями', muscle: 'quads', equip: 'dumbbell', home: false, level: 1,
    nameEn: 'Dumbbell Step-up', secondary: ['glutes'], needs: ['dumbbells'],
    loads: ['knee', 'hip'],
    cues: ['Ставай усією стопою на опору', 'Піднімайся силою ведучої ноги', 'Опускайся повільно, без поштовху'],
    machine: 'dumbbell_rack', catalog: true,
    video: null,
    bw: false,
  },
  {
    id: 'landmine_press', name: 'Жим із лендмайном', muscle: 'shoulders', equip: 'barbell', home: false, level: 2,
    nameEn: 'Landmine Press', secondary: ['chest', 'triceps'], needs: ['barbell'],
    loads: ['shoulder', 'elbow'],
    cues: ['Кінець грифа біля плеча, лікоть вперед', 'Тисни вгору й трохи вперед', 'Корпус стабільний, прес напружений'],
    gentle: true,
    video: null,
    bw: false,
  },
  {
    id: 'ez_bar_curl', name: 'Підйом EZ-грифа на біцепс', muscle: 'biceps', equip: 'barbell', home: false, level: 1,
    nameEn: 'EZ-Bar Curl', secondary: [], needs: ['barbell'],
    loads: ['elbow', 'wrist'],
    cues: ['Лікті притиснуті до боків', 'Не розгойдуй корпус', 'Опускай гриф повільно до кінця'],
    machine: 'ez_bar', catalog: true,
    video: null,
    bw: false,
  },
  {
    id: 'trap_bar_deadlift', name: 'Станова тяга з трап-грифом', muscle: 'hamstrings', equip: 'barbell', home: false, level: 2,
    nameEn: 'Trap Bar Deadlift', secondary: ['glutes', 'back'], needs: ['barbell'],
    loads: ['lower_back', 'knee', 'hip'],
    cues: ['Стань усередині грифа, спина пряма', 'Тисни підлогу ногами, корпус піднімай разом', 'Опускай контрольовано, не кидай гриф'],
    machine: 'trap_bar', catalog: true,
    video: null,
    bw: false,
  },
  {
    id: 'kettlebell_swing', name: 'Махи гирею', muscle: 'glutes', equip: 'dumbbell', home: false, level: 2,
    nameEn: 'Kettlebell Swing', secondary: ['hamstrings', 'core'], needs: ['dumbbells'],
    loads: ['lower_back', 'hip'],
    cues: ['Рух від стегон, не від рук', 'Спина пряма, гирю викидай тазом', 'Нагорі випрямляйся повністю'],
    machine: 'kettlebells', catalog: true,
    video: null,
    bw: false,
  },
  {
    id: 'cable_pull_through', name: 'Протяжка на блоці', muscle: 'glutes', equip: 'cable', home: false, level: 2,
    nameEn: 'Cable Pull-Through', secondary: ['hamstrings'], needs: ['cables'],
    loads: ['lower_back', 'hip'],
    cues: ['Спиною до блока, канат між ногами', 'Відводь таз назад, спина пряма', 'Випрямляйся, стискаючи сідниці'],
    machine: 'cable_tower', catalog: true,
    video: null,
    bw: false,
  },
  {
    id: 'cable_upright_row', name: 'Тяга до підборіддя на блоці', muscle: 'side_delts', equip: 'cable', home: false, level: 2,
    nameEn: 'Cable Upright Row', secondary: ['shoulders'], needs: ['cables'],
    loads: ['shoulder', 'wrist'],
    cues: ['Лікті ведуть рух вище кистей', 'Піднімай до рівня грудей', 'Опускай повільно, без ривка'],
    machine: 'cable_tower', catalog: true,
    video: null,
    bw: false,
  },
  // ───────────── engine phase 1: gentler presses (no media yet: the card uses the muscle-map fallback) ─────────────
  {
    id: 'neutral_grip_db_press', name: 'Жим гантелей нейтральним хватом', muscle: 'chest', equip: 'dumbbell', home: false, level: 1,
    nameEn: 'Neutral-Grip Dumbbell Press', secondary: ['triceps', 'shoulders'], needs: ['dumbbells', 'bench'],
    loads: ['shoulder', 'elbow'],
    cues: ['Долоні дивляться одна на одну', 'Лікті під кутом 45° до тулуба', 'Опускай до рівня грудей, не глибше'],
    gentle: true,
    video: null,
    bw: false,
  },
  {
    id: 'cable_chest_press', name: 'Жим від грудей на блоках', muscle: 'chest', equip: 'cable', home: false, level: 2,
    nameEn: 'Cable Chest Press', secondary: ['triceps', 'shoulders'], needs: ['cables'],
    loads: ['shoulder', 'elbow'],
    cues: ['Рукоятки на рівні середини грудей', 'Одна нога попереду, корпус стабільний', 'Не випрямляй лікті до кінця'],
    machine: 'cable_crossover',
    gentle: true,
    video: null,
    bw: false,
  },
  {
    id: 'incline_push_up', name: 'Віджимання від підвищення', muscle: 'chest', equip: 'bodyweight', home: true, level: 1,
    nameEn: 'Incline Push-up', secondary: ['triceps', 'shoulders', 'core'], needs: [],
    loads: ['shoulder', 'elbow', 'wrist'],
    cues: ['Руки на лаві, столі чи стійкій опорі', 'Тіло пряме від голови до п’ят', 'Чим вища опора, тим легше'],
    gentle: true,
    video: null,
    bw: true,
  },
  {
    id: 'deadlift', name: 'Станова тяга', muscle: 'hamstrings', equip: 'barbell', home: false, level: 2,
    nameEn: 'Conventional Deadlift', secondary: ['glutes', 'back', 'core'], needs: ['barbell'],
    loads: ['lower_back', 'knee', 'hip'],
    cues: ['Гриф над серединою стопи, лопатки над грифом', 'Набери повітря в живіт і «зламай» гриф від підлоги, спина рівна', 'Тисни підлогу ногами, вгорі випрямись без прогину в попереку'],
    video: null,
    bw: false,
  },
];
