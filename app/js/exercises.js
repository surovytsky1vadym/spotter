// Spotter — exercise library (see CONTRACT.md, "Exercise library").
// Every `video` id was verified via YouTube oEmbed (2026-11-29) and is a vertical
// Short of ≤60 s; the comment shows the oEmbed title | channel (author_name). Human review list: docs/videos-review.md

export const EXERCISES = [
  // ───────────── chest ─────────────
  {
    id: 'bench_press', name: 'Жим штанги лежачи', muscle: 'chest', equip: 'barbell', home: false, level: 1,
    loads: ['shoulder', 'elbow', 'wrist'],
    cues: ['Лопатки зведені й опущені', 'Опускай гриф на низ грудей', 'Стопи впираються в підлогу'],
    video: '0cXAp6WhSj4', // The PERFECT Bench Press (5 Steps) | Jeremy Ethier
    bw: false,
  },
  {
    id: 'incline_db_press', name: 'Жим гантелей на похилій лаві', muscle: 'chest', equip: 'dumbbell', home: false, level: 1,
    loads: ['shoulder', 'elbow', 'wrist'],
    cues: ['Кут лави 30–45 градусів', 'Лікті під кутом 45° до тулуба', 'Опускай гантелі до рівня грудей'],
    video: 'ljyqdC4ydrM', // Incline Dumbbell Bench Press - Under 60s How-to - Schaum Fitness | Chris Schaum
    bw: false,
  },
  {
    id: 'chest_press_machine', name: 'Жим від грудей у тренажері', muscle: 'chest', equip: 'machine', home: false, level: 1,
    loads: ['shoulder', 'elbow'],
    cues: ['Рукоятки на рівні середини грудей', 'Спина й лопатки притиснуті до спинки', 'Не випрямляй лікті до кінця'],
    video: 'Qu7-ceCvq7w', // The PERFECT Machine Chest Press | Andrew Kwong (DeltaBolic)
    bw: false,
  },
  {
    id: 'cable_fly', name: 'Зведення рук у кросовері', muscle: 'chest', equip: 'cable', home: false, level: 2,
    loads: ['shoulder'],
    cues: ['Лікті злегка зігнуті й зафіксовані', 'Зводь руки по дузі, а не тисни', 'Повертай руки повільно'],
    video: 'R9kv8-l7STM', // Cable Chest Fly Angles | Andrew Kwong (DeltaBolic)
    bw: false,
  },
  {
    id: 'push_up', name: 'Віджимання від підлоги', muscle: 'chest', equip: 'bodyweight', home: true, level: 1,
    loads: ['shoulder', 'elbow', 'wrist'],
    cues: ['Тіло — пряма лінія від голови до п’ят', 'Лікті під кутом 45° до тулуба', 'Торкайся грудьми майже підлоги'],
    video: 'ba8tr1NzwXU', // The Perfect Push Up! | SaturnoMovement
    bw: true,
  },
  {
    id: 'db_floor_press', name: 'Жим гантелей лежачи на підлозі', muscle: 'chest', equip: 'dumbbell', home: true, level: 1,
    loads: ['shoulder', 'elbow', 'wrist'],
    cues: ['Коліна зігнуті, стопи на підлозі', 'Опускай, доки плечі не торкнуться підлоги', 'Тисни гантелі вгору над грудьми'],
    video: 'maCG2yJl34o', // How to PROPERLY Dumbbell Floor Press #chestworkout #fitness #musclebuilding | Colossus Fitness
    bw: false,
  },

  // ───────────── back (horizontal rows) ─────────────
  {
    id: 'barbell_row', name: 'Тяга штанги в нахилі', muscle: 'back', equip: 'barbell', home: false, level: 2,
    loads: ['lower_back', 'elbow'],
    cues: ['Нахил корпусу близько 45°', 'Спина рівна, прес напружений', 'Тягни гриф до низу живота'],
    video: 'phVtqawIgbk', // ✅ The PERFECT Barbell Row | Andrew Kwong (DeltaBolic)
    bw: false,
  },
  {
    id: 'seated_cable_row', name: 'Тяга нижнього блока сидячи', muscle: 'back', equip: 'cable', home: false, level: 1,
    loads: ['elbow'],
    cues: ['Груди вперед, спина рівна', 'Тягни ліктями назад, до живота', 'Не розгойдуй корпус'],
    video: 'wAU8VdcRAMQ', // The PERFECT Cable Row | Andrew Kwong (DeltaBolic)
    bw: false,
  },
  {
    id: 'chest_supported_row', name: 'Тяга гантелей лежачи на похилій лаві', muscle: 'back', equip: 'dumbbell', home: false, level: 1,
    loads: ['elbow'],
    cues: ['Груди притиснуті до лави', 'Зводь лопатки вгорі', 'Опускай гантелі до повного розтягнення'],
    video: '2ByilQ4NaAs', // The PERFECT Chest-Supported Dumbbell Rows | Andrew Kwong (DeltaBolic)
    bw: false,
  },
  {
    id: 'one_arm_db_row', name: 'Тяга гантелі однією рукою з упором', muscle: 'back', equip: 'dumbbell', home: true, level: 1,
    loads: ['elbow'],
    cues: ['Упрись рукою в стілець чи лаву', 'Спина паралельна підлозі', 'Тягни лікоть угору й назад'],
    video: 'WkFX6_GxAs8', // The PERFECT Dumbbell Row | Andrew Kwong (DeltaBolic)
    bw: false,
  },
  {
    id: 'db_bent_over_row', name: 'Тяга гантелей у нахилі', muscle: 'back', equip: 'dumbbell', home: true, level: 2,
    loads: ['lower_back', 'elbow'],
    cues: ['Таз відведи назад, коліна м’які', 'Спина рівна весь підхід', 'Тягни гантелі до пояса'],
    video: 'ha3CnSZheb4', // The PERFECT Two-Arm Dumbbell Row | Andrew Kwong (DeltaBolic)
    bw: false,
  },

  // ───────────── lats (vertical pulls) ─────────────
  {
    id: 'lat_pulldown', name: 'Тяга верхнього блока', muscle: 'lats', equip: 'cable', home: false, level: 1,
    loads: ['shoulder', 'elbow'],
    cues: ['Стегна щільно під валиками', 'Тягни гриф до верху грудей', 'Опускай лікті вниз, а не назад'],
    video: 'bNmvKpJSWKM', // ✅ The PERFECT Lat Pulldown (DO THIS!) | Andrew Kwong (DeltaBolic)
    bw: false,
  },
  {
    id: 'pull_up', name: 'Підтягування', muscle: 'lats', equip: 'bodyweight', home: false, level: 3,
    loads: ['shoulder', 'elbow'],
    cues: ['Почни з повного вису', 'Опусти плечі, потім тягнись', 'Підборіддя над перекладиною'],
    video: 'ZPG8OsHKXLw', // The PERFECT Pull-Up (5 Steps) | Jeremy Ethier Shorts
    bw: true,
  },
  {
    id: 'straight_arm_pulldown', name: 'Тяга прямими руками на верхньому блоці', muscle: 'lats', equip: 'cable', home: false, level: 2,
    loads: ['shoulder'],
    cues: ['Руки майже прямі весь рух', 'Невеликий нахил уперед', 'Тягни гриф до стегон по дузі'],
    video: 'lnec6DdscJU', // How To Do The PERFECT Straight Arm Pulldown | Andrew Kwong (DeltaBolic)
    bw: false,
  },
  {
    id: 'db_pullover', name: 'Пуловер з гантеллю лежачи на підлозі', muscle: 'lats', equip: 'dumbbell', home: true, level: 1,
    loads: ['shoulder', 'elbow'],
    cues: ['Тримай гантель обома руками над грудьми', 'Лікті злегка зігнуті', 'Заводь за голову без болю в плечі'],
    video: 'fUDUiefmvRo', // How To Do A Dumbbell Pull Over #shorts | Heather Robertson
    bw: false,
  },
  {
    id: 'db_lat_row', name: 'Тяга гантелі до стегна однією рукою', muscle: 'lats', equip: 'dumbbell', home: true, level: 1,
    loads: ['elbow'],
    cues: ['Упрись рукою в стілець', 'Лікоть ковзає близько до тулуба', 'Тягни гантель до стегна, не вгору'],
    video: 'fZ0QGss3nJ0', // Single Arm Dumbbell Row Tip for Better Lat Activation | SET FOR SET
    bw: false,
  },

  // ───────────── shoulders (presses) ─────────────
  {
    id: 'overhead_press', name: 'Жим штанги стоячи', muscle: 'shoulders', equip: 'barbell', home: false, level: 2,
    loads: ['shoulder', 'elbow', 'wrist', 'lower_back'],
    cues: ['Сідниці й прес напружені', 'Не прогинайся в попереку', 'Голова проходить уперед під грифом'],
    video: '4LBVP2Oe7fg', // ✅ The PERFECT Barbell Overhead Press | Andrew Kwong (DeltaBolic)
    bw: false,
  },
  {
    id: 'machine_shoulder_press', name: 'Жим на плечі в тренажері', muscle: 'shoulders', equip: 'machine', home: false, level: 1,
    loads: ['shoulder', 'elbow'],
    cues: ['Рукоятки на рівні плечей', 'Передпліччя вертикальні', 'Спина притиснута до спинки'],
    video: '6v4nrRVySj0', // ✅ The PERFECT Machine Shoulder Press! | Andrew Kwong (DeltaBolic)
    bw: false,
  },
  {
    id: 'db_shoulder_press', name: 'Жим гантелей сидячи', muscle: 'shoulders', equip: 'dumbbell', home: true, level: 1,
    loads: ['shoulder', 'elbow'],
    cues: ['Сядь рівно, спина притиснута', 'Опускай гантелі до рівня вух', 'Тисни вгору без удару гантелями'],
    video: 'JmJzqda_0XQ', // Seated Dumbbell Shoulder Press - Under 60s How-to - Schaum Fitness | Chris Schaum
    bw: false,
  },
  {
    id: 'pike_push_up', name: 'Віджимання в позі «пайк»', muscle: 'shoulders', equip: 'bodyweight', home: true, level: 2,
    loads: ['shoulder', 'elbow', 'wrist'],
    cues: ['Таз високо, тіло — перевернута V', 'Опускай голову між руками', 'Лікті не розводь широко'],
    video: 'YHAQ3x19kOU', // Pike Push Up | Do It Right | Andrew Alinda
    bw: true,
  },

  // ───────────── side delts ─────────────
  {
    id: 'db_lateral_raise', name: 'Махи гантелями в сторони', muscle: 'side_delts', equip: 'dumbbell', home: true, level: 1,
    loads: ['shoulder'],
    cues: ['Лікті злегка зігнуті', 'Піднімай до рівня плечей', 'Не здіймай плечі до вух'],
    video: 'lMYs7FY8os4', // ✅ The PERFECT Lateral Raise | Andrew Kwong (DeltaBolic)
    bw: false,
  },
  {
    id: 'cable_lateral_raise', name: 'Махи в сторону на нижньому блоці', muscle: 'side_delts', equip: 'cable', home: false, level: 2,
    loads: ['shoulder'],
    cues: ['Стань боком до блока', 'Веди руку ліктем убік і вгору', 'Опускай повільно, без ривка'],
    video: 'JlT2xB92lY8', // Cable Lateral Raise Complete Guide | Andrew Kwong (DeltaBolic)
    bw: false,
  },
  {
    id: 'machine_lateral_raise', name: 'Махи в сторони в тренажері', muscle: 'side_delts', equip: 'machine', home: false, level: 1,
    loads: ['shoulder'],
    cues: ['Плечі на рівні осі тренажера', 'Тисни валики ліктями, а не кистями', 'Затримайся вгорі на мить'],
    video: 'wRe2-fwSE_Y', // How to PROPERLY Use The Lateral Raise Machine #shoulderworkout #shoulder #shoulder | Colossus Fitness
    bw: false,
  },
  {
    id: 'db_upright_row', name: 'Тяга гантелей до підборіддя', muscle: 'side_delts', equip: 'dumbbell', home: true, level: 2,
    loads: ['shoulder', 'wrist'],
    cues: ['Гантелі тримай ближче до тіла', 'Лікті ведуть рух і вищі за кисті', 'Зупиняйся на рівні грудей'],
    video: 'CgAdfBs9JfA', // FORM TIP Tuesday - How to do an Upright Row with Dumbbells | CHRISTINA DORNER
    bw: false,
  },

  // ───────────── rear delts ─────────────
  {
    id: 'face_pull', name: 'Тяга канату до обличчя', muscle: 'rear_delts', equip: 'cable', home: false, level: 1,
    loads: ['shoulder'],
    cues: ['Блок трохи вище голови', 'Тягни канат до лоба, лікті високо', 'Наприкінці розверни кулаки назад'],
    video: '0OSH-u5SkPg', // Cable Face Pulls | Paragon Training Methods | Paragon Training Methods
    bw: false,
  },
  {
    id: 'reverse_pec_deck', name: 'Зворотні розведення в «метелику»', muscle: 'rear_delts', equip: 'machine', home: false, level: 1,
    loads: ['shoulder'],
    cues: ['Сядь обличчям до спинки', 'Руки на рівні плечей', 'Розводь руками, не зводь лопатки'],
    video: 'H5UxZFl0lgk', // ✅ The PERFECT Rear Delt Machine Fly (DO THIS!) | Andrew Kwong (DeltaBolic)
    bw: false,
  },
  {
    id: 'db_rear_delt_fly', name: 'Розведення гантелей у нахилі', muscle: 'rear_delts', equip: 'dumbbell', home: true, level: 1,
    loads: ['shoulder', 'lower_back'],
    cues: ['Нахились майже паралельно підлозі', 'Розводь руки в сторони, не назад', 'Бери легку вагу'],
    video: 'LsT-bR_zxLo', // The PERFECT Dumbbell Rear Delt Fly (DO THIS!) | Andrew Kwong (DeltaBolic)
    bw: false,
  },
  {
    id: 'db_rear_delt_row', name: 'Тяга гантелей у нахилі з розведеними ліктями', muscle: 'rear_delts', equip: 'dumbbell', home: true, level: 2,
    loads: ['shoulder', 'elbow', 'lower_back'],
    cues: ['Лікті розведені під 90° до тулуба', 'Тягни гантелі до рівня грудей', 'Спина рівна, шия нейтральна'],
    video: 'PymKj8hi-Ks', // Rear Delt Row - Dumbbell | Jessie Gardner Hilgenberg
    bw: false,
  },

  // ───────────── biceps ─────────────
  {
    id: 'barbell_curl', name: 'Підйом штанги на біцепс', muscle: 'biceps', equip: 'barbell', home: false, level: 1,
    loads: ['elbow', 'wrist'],
    cues: ['Лікті притиснуті до боків', 'Зап’ястя рівні', 'Не розгойдуй корпус'],
    video: '54x2WF1_Suc', // The Perfect Barbell Bicep Curl (DO THIS!) | Andrew Kwong (DeltaBolic)
    bw: false,
  },
  {
    id: 'cable_curl', name: 'Згинання рук на нижньому блоці', muscle: 'biceps', equip: 'cable', home: false, level: 1,
    loads: ['elbow'],
    cues: ['Плечі нерухомі', 'Стисни біцепс у верхній точці', 'Опускай до повного розгинання'],
    video: 'CrbTqNOlFgE', // ✅ The PERFECT Cable Bicep Curl | Andrew Kwong (DeltaBolic)
    bw: false,
  },
  {
    id: 'db_curl', name: 'Підйом гантелей на біцепс', muscle: 'biceps', equip: 'dumbbell', home: true, level: 1,
    loads: ['elbow', 'wrist'],
    cues: ['Лікті біля тулуба', 'Розвертай долоні вгору під час підйому', 'Опускай повільно'],
    video: 'NdJ_y2BCNkI', // How to do bicep curls with dumbbells | Nuffield Health
    bw: false,
  },
  {
    id: 'hammer_curl', name: 'Молоткові згинання з гантелями', muscle: 'biceps', equip: 'dumbbell', home: true, level: 1,
    loads: ['elbow'],
    cues: ['Долоні дивляться одна на одну', 'Лікті не виходять уперед', 'Без ривків і розгойдування'],
    video: 'NyW2fT2gQhM', // Hammer Curls - Form Tip Do's and Don'ts | CHRISTINA DORNER
    bw: false,
  },

  // ───────────── triceps ─────────────
  {
    id: 'cable_pushdown', name: 'Розгинання рук на верхньому блоці', muscle: 'triceps', equip: 'cable', home: false, level: 1,
    loads: ['elbow'],
    cues: ['Лікті притиснуті до боків', 'Розгинай руки до кінця', 'Корпус нерухомий'],
    video: '-PqzEk57xiw', // ✅ The PERFECT Triceps Pushdown | Andrew Kwong (DeltaBolic)
    bw: false,
  },
  {
    id: 'skull_crusher', name: 'Французький жим лежачи', muscle: 'triceps', equip: 'barbell', home: false, level: 2,
    loads: ['elbow'],
    cues: ['Лікті дивляться в стелю', 'Опускай гриф до лоба або за голову', 'Рухаються лише передпліччя'],
    video: 'RetiLFQobXU', // ✅  The PERFECT Skull Crusher | Andrew Kwong (DeltaBolic)
    bw: false,
  },
  {
    id: 'overhead_db_extension', name: 'Розгинання гантелі з-за голови', muscle: 'triceps', equip: 'dumbbell', home: true, level: 1,
    loads: ['elbow', 'shoulder'],
    cues: ['Тримай гантель обома руками за диск', 'Лікті вузько, дивляться вперед', 'Прес напружений, не прогинайся'],
    video: 'b_r_LW4HEcM', // ✅ The PERFECT Overhead DB Tricep Extension | Andrew Kwong (DeltaBolic)
    bw: false,
  },
  {
    id: 'chair_dips', name: 'Зворотні віджимання від стільця', muscle: 'triceps', equip: 'bodyweight', home: true, level: 1,
    loads: ['shoulder', 'elbow', 'wrist'],
    cues: ['Стілець стійкий, притулений до стіни', 'Спина ковзає близько до сидіння', 'Опускайся до 90° у ліктях'],
    video: 'jDafIn0WMUw', // HOW TO DO TRICEP DIPS - FORM TIP TUESDAY CDORNERFITNESS | CHRISTINA DORNER
    bw: true,
  },

  // ───────────── quads ─────────────
  {
    id: 'squat', name: 'Присідання зі штангою', muscle: 'quads', equip: 'barbell', home: false, level: 2,
    loads: ['knee', 'lower_back', 'hip'],
    cues: ['Гриф на трапеціях, лікті вниз', 'Коліна йдуть у напрямку носків', 'Сідай до паралелі, спина рівна'],
    video: 'dW3zj79xfrc', // ✅ The PERFECT Barbell Squat | Andrew Kwong (DeltaBolic)
    bw: false,
  },
  {
    id: 'leg_press', name: 'Жим ногами', muscle: 'quads', equip: 'machine', home: false, level: 1,
    loads: ['knee', 'hip'],
    cues: ['Поперек притиснутий до спинки', 'Стопи на ширині плечей', 'Не випрямляй коліна до замку'],
    video: 'EotSw18oR9w', // ✅ The PERFECT Leg Press | Andrew Kwong (DeltaBolic)
    bw: false,
  },
  {
    id: 'leg_extension', name: 'Розгинання ніг у тренажері', muscle: 'quads', equip: 'machine', home: false, level: 1,
    loads: ['knee'],
    cues: ['Коліна на рівні осі тренажера', 'Валик над щиколотками', 'Затримайся вгорі на секунду'],
    video: 'uM86QE59Tgc', // The PERFECT Leg Extension | Andrew Kwong (DeltaBolic)
    bw: false,
  },
  {
    id: 'goblet_squat', name: 'Гоблет-присідання з гантеллю', muscle: 'quads', equip: 'dumbbell', home: true, level: 1,
    loads: ['knee', 'hip'],
    cues: ['Тримай гантель біля грудей', 'Лікті йдуть між колінами', 'Груди підняті, п’яти на підлозі'],
    video: '7-80HiXX1K8', // Goblet Squat [How To] | Le Sweat
    bw: false,
  },
  {
    id: 'lunges_db', name: 'Випади з гантелями', muscle: 'quads', equip: 'dumbbell', home: true, level: 1,
    loads: ['knee', 'hip'],
    cues: ['Крок достатньо довгий', 'Заднє коліно майже торкається підлоги', 'Корпус вертикальний'],
    video: 'UFh1v8Gbnyg', // Dumbbell Walking Lunges | John Rusin
    bw: false,
  },
  {
    id: 'bulgarian_split_squat', name: 'Болгарські випади', muscle: 'quads', equip: 'dumbbell', home: true, level: 2,
    loads: ['knee', 'hip'],
    cues: ['Задня стопа на стільці чи дивані', 'Опускайся вертикально вниз', 'Вага на п’яті передньої ноги'],
    video: 'Cow3ESXmrTU', // ✅ The PERFECT Bulgarian Split Squat | Andrew Kwong (DeltaBolic)
    bw: false,
  },

  // ───────────── hamstrings ─────────────
  {
    id: 'romanian_deadlift', name: 'Румунська тяга', muscle: 'hamstrings', equip: 'barbell', home: false, level: 2,
    loads: ['lower_back', 'hip'],
    cues: ['Відводь таз назад, коліна м’які', 'Гриф ковзає по стегнах', 'Спина рівна до кінця руху'],
    video: 'q9vTsNHhTlQ', // Perfect Romanian Deadlift (RDL) | RNT Fitness
    bw: false,
  },
  {
    id: 'seated_leg_curl', name: 'Згинання ніг сидячи в тренажері', muscle: 'hamstrings', equip: 'machine', home: false, level: 1,
    loads: ['knee'],
    cues: ['Коліна на рівні осі тренажера', 'Нахились трохи вперед', 'Повертай ноги повільно'],
    video: 'PrOgYZiv3cM', // Seated Hamstring Curl - Under 60s How-to - Schaum Fitness | Chris Schaum
    bw: false,
  },
  {
    id: 'db_rdl', name: 'Румунська тяга з гантелями', muscle: 'hamstrings', equip: 'dumbbell', home: true, level: 1,
    loads: ['lower_back', 'hip'],
    cues: ['Гантелі близько до ніг', 'Відводь таз назад до натягу ззаду стегна', 'Спина рівна, погляд униз'],
    video: 'hu3jRvTc_po', // The PERFECT Dumbbell Romanian Deadlift | Andrew Kwong (DeltaBolic)
    bw: false,
  },
  {
    id: 'single_leg_rdl', name: 'Румунська тяга на одній нозі', muscle: 'hamstrings', equip: 'dumbbell', home: true, level: 2,
    loads: ['lower_back', 'hip'],
    cues: ['Гантель у руці навпроти опорної ноги', 'Таз рівний, не розвертай його', 'Задня нога й корпус — одна лінія'],
    video: '0jB1ZWv9Gy8', // Single Leg Deadlift (Single Dumbbell) #howtoexercise #exercisedemo | FIT Sisters - Lucy & Rosie
    bw: false,
  },

  // ───────────── glutes ─────────────
  {
    id: 'hip_thrust', name: 'Хіп-траст зі штангою', muscle: 'glutes', equip: 'barbell', home: false, level: 2,
    loads: ['hip', 'lower_back'],
    cues: ['Лопатки на краю лави', 'Підборіддя притиснуте, погляд уперед', 'Вгорі стисни сідниці, не прогинайся'],
    video: '-GEVlyzVbcg', // Perfect Hip Thrust Form in 30 Seconds! #workout #glutes #tutorial | Mixed Fitness Arts
    bw: false,
  },
  {
    id: 'cable_kickback', name: 'Відведення ноги назад на нижньому блоці', muscle: 'glutes', equip: 'cable', home: false, level: 1,
    loads: ['hip'],
    cues: ['Тримайся за стійку, корпус нерухомий', 'Відводь ногу сідницею, не попереком', 'Повертай ногу повільно'],
    video: '2aSf_yYjT4E', // Try This Cable Kickback To Feel Your Glutes | Markow Training Systems
    bw: false,
  },
  {
    id: 'glute_bridge', name: 'Сідничний міст', muscle: 'glutes', equip: 'bodyweight', home: true, level: 1,
    loads: ['hip'],
    cues: ['П’яти близько до сідниць', 'Тисни п’ятами в підлогу', 'Вгорі стисни сідниці на секунду'],
    video: 'omXcDmLBtzc', // How To Do Glute Bridge | Correct Form | Calixpert
    bw: true,
  },
  {
    id: 'single_leg_glute_bridge', name: 'Сідничний міст на одній нозі', muscle: 'glutes', equip: 'bodyweight', home: true, level: 2,
    loads: ['hip', 'lower_back'],
    cues: ['Вільну ногу тримай угорі', 'Таз піднімай рівно, без перекосу', 'Тисни п’ятою опорної ноги'],
    video: 'KJ6p9yG_4aA', // Single Leg Glute Bridge | Thinking Clinically
    bw: true,
  },

  // ───────────── calves (exactly ONE home option — spec S4) ─────────────
  {
    id: 'standing_calf_raise', name: 'Підйом на носки стоячи в тренажері', muscle: 'calves', equip: 'machine', home: false, level: 1,
    loads: ['lower_back'],
    cues: ['П’яти опускай нижче платформи', 'Піднімайся на максимум угору', 'Без пружинення внизу'],
    video: '95itLfMBG40', // Standing Calf Raise (Machine) | BrooklynFitness
    bw: false,
  },
  {
    id: 'seated_calf_raise', name: 'Підйом на носки сидячи в тренажері', muscle: 'calves', equip: 'machine', home: false, level: 1,
    loads: [],
    cues: ['Валик щільно на стегнах', 'Повна амплітуда вниз і вгору', 'Затримайся вгорі на секунду'],
    video: 'Vvep_tQLy84', // Seated Machine Calf Raise: Physio Exercise for Soleus Strength & Achilles Tendon Loading | The BeFit Physio Method
    bw: false,
  },
  {
    id: 'db_calf_raise', name: 'Підйом на носки з гантелями', muscle: 'calves', equip: 'dumbbell', home: true, level: 1,
    loads: [],
    cues: ['Стань носками на сходинку', 'Опускай п’яти нижче краю', 'Піднімайся повільно до кінця'],
    video: 'C8gR_i25oI0', // Dumbbell Calf Raise from Deficit | Girls Gone Strong | Women's Health & Fitness
    bw: false,
  },

  // ───────────── core ─────────────
  {
    id: 'plank', name: 'Планка', muscle: 'core', equip: 'bodyweight', home: true, level: 1,
    loads: ['shoulder', 'lower_back'],
    cues: ['Лікті під плечима', 'Сідниці й прес напружені', 'Таз не провисає й не задирається'],
    video: 'nVIeqNLGLa0', // Form Review: How to Do a Proper Plank | FitnessBlender
    bw: true,
  },
  {
    id: 'dead_bug', name: 'Мертвий жук', muscle: 'core', equip: 'bodyweight', home: true, level: 1,
    loads: [],
    cues: ['Поперек притиснутий до підлоги', 'Опускай протилежні руку й ногу', 'Видихай під час руху'],
    video: 'twDnCxAx9LM', // How to Improve Core Stability: Dead Bugs Exercise | Orillia Sports Medicine And Rehabilitation
    bw: true,
  },
  {
    id: 'hanging_leg_raise', name: 'Підйом ніг у висі', muscle: 'core', equip: 'bodyweight', home: false, level: 3,
    loads: ['shoulder', 'lower_back', 'hip'],
    cues: ['Не розгойдуйся', 'Підкручуй таз угору наприкінці', 'Опускай ноги повільно'],
    video: '0wSUjj5j1xo', // How To Do Hanging Leg Raises | Correct Form | Calixpert
    bw: true,
  },
  {
    id: 'cable_crunch', name: 'Скручування на верхньому блоці', muscle: 'core', equip: 'cable', home: false, level: 2,
    loads: ['lower_back'],
    cues: ['Стань на коліна, канат біля голови', 'Скручуй хребет, таз нерухомий', 'Не тягни руками'],
    video: 'ByZJuk85YuE', // ❌ Cable Crunch Mistakes (FIX THESE!) | Andrew Kwong (DeltaBolic)
    bw: false,
  },
];
