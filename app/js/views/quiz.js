// Quiz → split picker → "Building your plan" → plan reveal.
import { h } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { cover, button, genderPick, fieldError, chip, weekStrip, avatar, WEEKDAYS, WEEK_PATTERN } from '../ui/components.js';
import { go, refresh } from '../core/router.js';
import { load, save } from '../core/state.js';
import { track, flush } from '../core/events.js';
import { plural, pl } from '../core/format.js';
import { haptic, stagger, animate, EASE, reduced } from '../core/motion.js';
import { plateLoader } from '../ui/components.js';
import { GOALS, LEVELS, LOCATIONS, AREAS, EQUIPMENT, defaultEquipment } from '../data/labels.js';
import { MACHINES, MACHINE_IDS } from '../data/machines.js';
import { gymPicker } from '../ui/gym-picker.js';
import { gymWarning } from '../domain/gym-audit.js';
import { bodyWeightField, seedRows, minutesField } from '../ui/loads-form.js';
import { clampMinutes, DEFAULT_MINUTES } from '../domain/prescribe.js';
import { normEquip } from '../domain/loads.js';
import { LOAD_REF } from '../data/exload.js';
import { SPLITS, DAY_TYPES, splitById, splitFits, splitLabel, splitChoices } from '../data/splits.js';
import { buildDay, exName, dayColor, dayTitle, exById } from '../domain/plan.js';
import { ctxFor, adaptationLines, enableGymGroups } from '../core/session.js';
import { DEFAULT_WEEKDAYS } from '../domain/calendar.js';
import { muscleTile } from '../ui/components.js';
import { injuryMap } from '../ui/bodymap.js';

// Quiz answers survive a reload (sessionStorage), so a refresh mid-quiz never yields a plan without a goal.
const QUIZ_KEY = 'spotter.quiz';
const blank = () => ({ goal: null, level: null, location: null, equipment: null, gym: [], days: null, injuries: [], nick: '', gender: null, split: null, _noneTapped: false, bw: null, seeds: {}, minutes: DEFAULT_MINUTES });
const quiz = blank();
try { Object.assign(quiz, JSON.parse(sessionStorage.getItem(QUIZ_KEY) || '{}')); } catch {}
const keep = () => { try { sessionStorage.setItem(QUIZ_KEY, JSON.stringify(quiz)); } catch {} };
export const resetQuiz = () => { Object.assign(quiz, blank()); try { sessionStorage.removeItem(QUIZ_KEY); } catch {} };

// Steps: 1 goal, 2 level, 3 location, 4 equipment (skipped for «У залі»: everything is ticked, a chip on step 3 edits it),
// 8 «Мій зал» (only for «У залі», skippable; comes after the location), 5 days, 6 injuries, 9 body weight + remembered weights (optional, skippable; engine phase 2), 7 split.
// Name and gender come after the plan reveal.
const gymSkips = () => quiz.location === 'gym';
const stepList = () => (gymSkips() ? [1, 2, 3, 8, 5, 6, 9, 7] : [1, 2, 3, 4, 5, 6, 9, 7]);
const STEPS = 7;
// Required answers and the step that asks for them.
const NEEDS = [['goal', 1, 'Спершу обери мету'], ['level', 2, 'Обери свій досвід'], ['location', 3, 'Обери, де тренуєшся'], ['days', 5, 'Обери кількість днів']];
const firstMissing = () => NEEDS.find(([k]) => !quiz[k]) || null;
let quizError = null;

// Where N training days fall in a week (rest days between when possible).
export { WEEK_PATTERN };

// Progress segments follow the active step list (7 steps for the gym with «Мій зал», 7 otherwise) and repaint when the location changes.
function paintSegs(segs, n) {
  const list = stepList(), at = list.indexOf(n) < 0 ? list.indexOf(3) : list.indexOf(n), pos = at + 1, total = list.length;
  segs.setAttribute('aria-valuemax', total); segs.setAttribute('aria-valuenow', pos); segs.setAttribute('aria-label', `Крок ${pos} з ${total}`);
  segs.replaceChildren(...Array.from({ length: total }, (_, k) => h('span', { class: 'q-seg' + (k < pos - 1 ? ' done' : k === pos - 1 ? ' now' : '') })));
}

function shell(n, { title, sub, content, footer, err, topAction }) {
  const list = stepList(), at = list.indexOf(n) < 0 ? list.indexOf(3) : list.indexOf(n), pos = at + 1, total = list.length;   // gym: the equipment editor counts as step 3
  const segs = h('div', { class: 'q-progress', role: 'progressbar', 'aria-valuemin': 1 });
  paintSegs(segs, n);
  const back = () => go(n === 1 ? '#/welcome' : `#/quiz/${list.indexOf(n) < 0 ? 3 : list[at - 1] ?? n - 1}`, { dir: 'pop', replace: true });
  const node = h('div', { class: 'quiz' },
    h('header', { class: 'q-top' },
      h('button', { class: 'nav-back', type: 'button', 'aria-label': 'Назад', onclick: back }, icon('back', 24)),
      segs,
      topAction || h('span', { 'aria-hidden': 'true' })),   // no numeric counter: the segments say it (r1 #89)
    h('div', { class: 'q-body' },
      h('h1', { class: 'q-title', id: `q${n}-label` }, title),
      sub && h('p', { class: 'q-sub' }, sub),
      content,
      err ? fieldError('quiz-error', err) : null));
  return { title: `Крок ${pos} з ${total}`, node, footer, chrome: 'none', className: 'view-quiz' };
}

const next = n => {
  const L = stepList(), i = L.indexOf(n) < 0 ? L.indexOf(3) : L.indexOf(n);
  go(`#/quiz/${L[i + 1] ?? n + 1}`, { dir: 'push' });
};
// «Продовжити» keeps the ember look; a tap with no answer shakes the options and explains what is missing.
let nextSync = () => {};
const nextBtn = (n, ok, msg, label = 'Продовжити') => {
  // Always the same ember button (it is tappable); with no answer a tap shakes the options and says what is missing.
  const b = button(label, { size: 'lg', cls: 'q-next', onClick: () => {
    if (ok()) next(n);
    else {
      quizError = typeof msg === 'function' ? msg() : msg; keep(); refresh(); haptic([20, 40, 20]);
      setTimeout(() => { const o = document.querySelector('.view:not(.leaving) .choices, .view:not(.leaving) .area-grid'); if (o && !reduced()) animate(o, [{ transform: 'translateX(0)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(7px)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(0)' }], { duration: 380, easing: 'ease-out' }); }, 30);
    }
  } });
  nextSync = () => {};
  return b;
};

// Single choice: select, then the user taps «Продовжити».
function choiceCards(n, key, options, { photos = false, onChange } = {}) {
  const wrap = h('div', { class: 'choices' + (photos ? ' choices-photo' : ''), role: 'radiogroup', 'aria-labelledby': `q${n}-label` });
  const cards = options.map(o => {
    const on = quiz[key] === o.id;
    const el = h('button', { class: 'choice' + (photos ? ' choice-photo' : ''), type: 'button', role: 'radio', 'aria-checked': String(on),
      onclick: () => {
        quiz[key] = o.id; quizError = null;
        if (key === 'location' && !quiz._eqTouched) quiz.equipment = defaultEquipment(o.id);
        keep(); haptic(8);
        cards.forEach(c => c.setAttribute('aria-checked', String(c === el)));
        document.getElementById('quiz-error')?.remove();
        nextSync(); onChange?.();
      } },
      photos && cover({ key: o.photo.replace('_', ':').replace('goal:', 'goal:').replace('loc:', 'loc:'), scrim: 'left', family: 'full' }),
      h('span', { class: 'choice-text' }, h('span', { class: 'choice-label' }, o.label), o.hint && h('span', { class: 'choice-hint' }, o.hint)),
      h('span', { class: 'choice-mark', 'aria-hidden': 'true' }, icon('check', 16, { stroke: 2.6 })));
    return el;
  });
  wrap.append(...cards);
  return wrap;
}

export function quizView(n) {
  const s = load();
  if (s.profile) { go('#/home', { replace: true }); return null; }
  const miss = firstMissing();
  const at = k => { const L = stepList(), i = L.indexOf(k); return i < 0 ? L.indexOf(3) : i; };   // step order (8 sits between 3 and 5 for the gym)
  if (miss && at(n) > at(miss[1])) { quizError = miss[2]; go(`#/quiz/${miss[1]}`, { replace: true, dir: 'pop' }); return null; }
  const err = quizError; quizError = null;

  if (n === 1) return shell(1, { title: 'Яка твоя мета?', sub: 'Від неї залежить кількість повторень.', err,
    content: choiceCards(1, 'goal', GOALS, { photos: true }), footer: nextBtn(1, () => quiz.goal, 'Спершу обери мету') });
  if (n === 2) return shell(2, { title: 'Який у тебе досвід?', sub: 'Якщо тільки починаєш, план буде простішим.', err,
    content: choiceCards(2, 'level', LEVELS), footer: nextBtn(2, () => quiz.level, 'Обери свій досвід') });
  if (n === 3) return shell(3, { title: 'Де тренуєшся?', sub: 'Вдома план буде без тренажерів і штанги.', err,
    content: locationContent(), footer: nextBtn(3, () => quiz.location, 'Обери, де тренуєшся') });
  if (n === 4) return equipmentStep(err);
  if (n === 8) return gymStep(err);
  if (n === 5) return daysStep(err);
  if (n === 6) return injuriesStep(err);
  if (n === 9) return weightStep(err);
  return splitStep(err);
}

// Gym: the equipment step is skipped (everything ticked); this chip shows it and opens the step to change it.
function locationContent() {
  const host = h('div', { class: 'eq-chip-host' });
  const paint = () => {
    const pg = document.querySelector('.view:not(.leaving) .q-progress'); if (pg) paintSegs(pg, 3);
    if (!gymSkips()) { host.replaceChildren(); return; }
    const all = !Array.isArray(quiz.equipment) || quiz.equipment.length === EQUIPMENT.length;
    const label = all ? 'усе' : `${quiz.equipment.length} з ${EQUIPMENT.length}`;
    host.replaceChildren(h('button', { type: 'button', class: 'eq-chip', onclick: () => { if (!Array.isArray(quiz.equipment)) quiz.equipment = defaultEquipment('gym'); keep(); go('#/quiz/4', { dir: 'push' }); } },
      icon('dumbbell', 16), h('span', {}, `Обладнання: ${label}`), h('span', { class: 'eq-chip-edit' }, '· Змінити')));
  };
  paint();
  return [choiceCards(3, 'location', LOCATIONS, { photos: true, onChange: paint }), host];
}

function equipmentStep(err) {
  if (!Array.isArray(quiz.equipment)) quiz.equipment = defaultEquipment(quiz.location);
  const cells = [];
  const bwOn = () => quiz.equipment.length === 0;
  const sync = () => {
    cells.forEach(([e, b]) => b.setAttribute('aria-checked', String(e ? quiz.equipment.includes(e.id) : bwOn())));
    hint.textContent = eqHint();
  };
  const bw = h('button', { class: 'equip equip-bw', type: 'button', role: 'checkbox', 'aria-checked': String(bwOn()), onclick: () => {
    quiz.equipment = []; quiz._eqTouched = true; keep(); haptic(6); sync();
  } },
  h('span', { class: 'equip-ic' }, icon('profile', 22, { stroke: 1.6 })),
  h('span', { class: 'equip-txt' }, h('span', { class: 'equip-label' }, 'Тільки власна вага'), h('span', { class: 'equip-hint' }, 'Без нічого або лише килимок')),
  h('span', { class: 'choice-mark', 'aria-hidden': 'true' }, icon('check', 14, { stroke: 2.8 })));
  cells.push([null, bw]);
  const grid = h('div', { class: 'equip-grid', role: 'group', 'aria-labelledby': 'q4-label' }, bw,
    EQUIPMENT.map(e => {
      const on = () => quiz.equipment.includes(e.id);
      const b = h('button', { class: 'equip', type: 'button', role: 'checkbox', 'aria-checked': String(on()), onclick: () => {
        quiz.equipment = on() ? quiz.equipment.filter(x => x !== e.id) : [...quiz.equipment, e.id];
        quiz._eqTouched = true; keep(); haptic(6); sync();
      } },
      h('span', { class: 'equip-ic' }, icon(e.icon, 22, { stroke: 1.6 })),
      h('span', { class: 'equip-txt' }, h('span', { class: 'equip-label' }, e.label), h('span', { class: 'equip-hint' }, e.hint)),
      h('span', { class: 'choice-mark', 'aria-hidden': 'true' }, icon('check', 14, { stroke: 2.8 })));
      cells.push([e, b]);
      return b;
    }));
  const eqHint = () => quiz.equipment.length ? `Обрано: ${quiz.equipment.length} з ${EQUIPMENT.length}. Вправи з власною вагою доступні завжди.` : 'Лише власна вага. З гантелями план буде різноманітнішим.';
  const hint = h('p', { class: 'q-hint', 'aria-live': 'polite' }, eqHint());
  return shell(4, { title: 'Що є під рукою?', sub: quiz.location === 'home' ? 'Познач, що є вдома. Вправи без цього не потраплять у план.' : 'Познач обладнання, яке є у твоєму залі.',
    err, content: [grid, hint], footer: nextBtn(4, () => true, '') });
}

// «Мій зал» for gym users: the same picker as Settings → Мій зал. Nothing ticked = skip (every machine of the catalogue stays available).
function gymStep(err) {
  if (!gymSkips()) { go('#/quiz/3', { replace: true, dir: 'pop' }); return null; }   // deep link for a home user
  const equipment = () => (Array.isArray(quiz.equipment) ? quiz.equipment : defaultEquipment('gym'));
  const picker = gymPicker({ initial: Array.isArray(quiz.gym) ? quiz.gym : [], onChange: ids => { quiz.gym = ids; keep(); },
    warn: ids => gymWarning({ equipment: equipment(), injuries: quiz.injuries, level: quiz.level }, ids) });
  const skip = h('button', { type: 'button', class: 'link-btn q-skip', onclick: () => { quiz.gym = []; keep(); next(8); } }, 'Пропустити');
  return shell(8, { title: 'Що є у твоєму залі?', sub: 'Познач тренажери, які там є, і план братиме лише їх. Можна пропустити й змінити пізніше в профілі.', err,
    content: picker.node, footer: [nextBtn(8, () => true, ''), skip] });
}

function daysStep(err) {
  const wrap = h('div', { class: 'days choices', role: 'radiogroup', 'aria-labelledby': 'q5-label' });
  const cells = [1, 2, 3, 4, 5, 6].map(d => {
    const b = h('button', { class: 'day-pick', type: 'button', role: 'radio', 'aria-checked': String(quiz.days === d),
      'aria-label': `${d} ${plural(d, ['день', 'дні', 'днів'])}`,
      onclick: () => {
        if (quiz.days !== d) quiz.split = null;
        quiz.days = d; quizError = null; keep(); haptic(8);
        cells.forEach(c => c.setAttribute('aria-checked', String(c === b)));
        week(d);
        nextSync();
      } },
    h('span', { class: 'display day-num num' }, String(d)), h('span', { class: 'day-unit' }, plural(d, ['день', 'дні', 'днів'])));
    return b;
  });
  wrap.append(...cells);
  const strip = h('div', { class: 'week-strip q-week', 'aria-hidden': 'true' });
  const week = d => { strip.hidden = !d; strip.replaceChildren(...(d ? WEEKDAYS.map((w, k) => h('span', { class: 'ws-day' + (d && WEEK_PATTERN[d].includes(k) ? ' on' : '') }, h('span', { class: 'ws-dot' }), w)) : [])); };
  week(quiz.days);
  const mins = minutesField({ value: clampMinutes(quiz.minutes) ?? '', onChange: v => { quiz.minutes = v; quizError = null; keep(); } });
  return shell(5, { title: 'Скільки днів на тиждень?', sub: 'Реально, а не в ідеальний тиждень. Змінити можна будь-коли в профілі.', err,
    content: [wrap, strip, mins], footer: nextBtn(5, () => quiz.days && clampMinutes(quiz.minutes) && Number.isInteger(quiz.minutes), () => (quiz.days ? 'Вкажи від 20 до 150 хвилин' : 'Обери кількість днів')) });
}

function injuriesStep(err) {
  const none = h('button', { class: 'choice choice-none', type: 'button', role: 'checkbox', 'aria-checked': String(!quiz.injuries.length && !!quiz._noneTapped),
    onclick: () => { quiz.injuries = []; quiz._noneTapped = true; quizError = null; keep(); haptic(6); refresh(); } },
  h('span', { class: 'choice-ic' }, icon('heart', 22)),
  h('span', { class: 'choice-text' }, h('span', { class: 'choice-label' }, 'Нічого не турбує')),
  h('span', { class: 'choice-mark', 'aria-hidden': 'true' }, icon('check', 16, { stroke: 2.6 })));
  const chips = h('div', { class: 'area-grid', role: 'group', 'aria-labelledby': 'q6-label' },
    AREAS.map(a => {
      const on = quiz.injuries.includes(a.id);
      return h('button', { class: 'area', type: 'button', role: 'checkbox', 'aria-checked': String(on), onclick: () => {
        quiz._noneTapped = false; quizError = null;
        quiz.injuries = on ? quiz.injuries.filter(x => x !== a.id) : [...quiz.injuries, a.id];
        keep(); haptic(6); refresh();
      } }, h('span', { class: 'area-dot', 'aria-hidden': 'true' }), a.label);
    }));
  const map = injuryMap({ selected: quiz.injuries, size: 320, onToggle: id => {
    quiz._noneTapped = false; quizError = null;
    quiz.injuries = quiz.injuries.includes(id) ? quiz.injuries.filter(x => x !== id) : [...quiz.injuries, id];
    keep(); haptic(6); refresh();
  } });
  return shell(6, { title: 'Що треба берегти?', sub: quiz.location === 'home' ? 'Вправи, які навантажують ці зони, не потраплять у план. Підберемо м’якші.' : 'Вправи з вільною вагою, які навантажують ці зони, не потраплять у план. Тренажери залишаться.', err,
    content: h('div', { class: 'stack-lg' }, none,
      h('div', { class: 'stack' }, h('p', { class: 'kicker' }, 'Торкнись зон на тілі'), map, h('p', { class: 'inj-cap' }, 'Ліва й права сторона разом')),
      h('div', { class: 'stack' }, h('p', { class: 'kicker' }, 'Або обери зі списку'), chips)),
    footer: nextBtn(6, () => quiz.injuries.length || quiz._noneTapped, 'Обери зони або «Нічого не турбує»') });
}

// Week strip for a split: training days coloured by day type.
export const splitWeek = weekStrip;

export function splitCard(sp, { selected, userDays, onPick, badge }) {
  const on = selected === sp.id;
  const fits = splitFits(sp, userDays);
  return h('button', { class: 'split' + (on ? ' on' : '') + (fits ? ' fits' : '') + (badge ? ' rec' : ''), type: 'button', role: 'radio', 'aria-checked': String(on), onclick: () => onPick(sp.id) },
    badge && h('span', { class: 'split-badge' }, badge),
    h('span', { class: 'split-head' },
      h('span', { class: 'split-name display' }, splitLabel(sp)),
      h('span', { class: 'choice-mark', 'aria-hidden': 'true' }, icon('check', 16, { stroke: 2.6 }))),
    splitWeek(sp, userDays),
    new Set(sp.days.map(d => DAY_TYPES[d].name)).size > 1 ? h('span', { class: 'split-days' }, sp.days.map(d => DAY_TYPES[d].name).join(' · ')) : null,   // r2 #36: a line that repeats one name three times says nothing
    h('span', { class: 'split-about' }, sp.about));
}

// Optional: body weight (starting loads) and, for lifters with a past, the weights they remember. Nothing here is required.
// Remembered weights from the quiz draft: only for lifters with a past; «returning» ones are flagged so the first load is re-entry-careful.
function seedsFromQuiz(q) {
  if (!q.level || q.level === 'beginner') return {};
  const t = new Date().toISOString();
  return Object.fromEntries(Object.entries(q.seeds || {}).filter(([id, v]) => id in LOAD_REF && v && v.w > 0 && v.w <= 500 && Number.isInteger(v.r) && v.r >= 1 && v.r <= 30).map(([id, v]) => [id, { w: v.w, r: v.r, stale: q.level === 'returning', t }]));
}

function weightStep(err) {
  const past = quiz.level && quiz.level !== 'beginner';
  const skip = h('button', { type: 'button', class: 'link-btn q-skip', onclick: () => { quiz.bw = null; quiz.seeds = {}; keep(); next(9); } }, 'Пропустити');
  const content = h('div', { class: 'stack-lg' },
    bodyWeightField({ value: quiz.bw, onChange: v => { quiz.bw = v; keep(); } }),
    past && h('div', { class: 'stack' }, h('p', { class: 'kicker' }, 'Пам’ятаєш робочі ваги?'),
      seedRows({ seeds: quiz.seeds || {}, onChange: v => { quiz.seeds = v; keep(); } }),
      h('p', { class: 'q-hint' }, 'Вага × повторень, як пам’ятаєш. Можна залишити порожнім: тоді стартуємо обережно й підберемо за першим підходом.')));
  return shell(9, { title: 'Твоя вага', sub: 'Необов’язково. З нею стартові ваги підбираються точніше. Лишається на цьому телефоні.', err, content, footer: [nextBtn(9, () => true, ''), skip] });
}

function splitStep(err) {
  const days = quiz.days;
  const { rec, alt, rest } = splitChoices(days, quiz.level);
  if (!quiz.split) { quiz.split = rec.id; keep(); }   // preselected: the recommendation is one tap away from «Створити план»
  const pickId = id => { quiz.split = id; quizError = null; keep(); haptic(8);
    document.querySelectorAll('.view:not(.leaving) .split').forEach(c => { const on = c.dataset.id === id; c.classList.toggle('on', on); c.setAttribute('aria-checked', String(on)); });
    document.getElementById('quiz-error')?.remove(); };
  const card = (sp, badge) => { const c = splitCard(sp, { selected: quiz.split, userDays: days, onPick: pickId, badge }); c.dataset.id = sp.id; return c; };
  // «Інші варіанти»: every other split, grouped by days per week. Open by default when the chosen split lives there.
  const groups = {};
  for (const sp of rest) (groups[sp.days.length] ||= []).push(sp);
  const order = Object.keys(groups).map(Number).sort((a, b) => (a === days ? -1 : b === days ? 1 : a - b));
  const others = h('div', { class: 'split-others', hidden: !rest.some(sp => sp.id === quiz.split) },
    order.map(n => h('section', { class: 'split-group' }, h('h2', { class: 'group-title' }, `${pl(n, ['день', 'дні', 'днів'])} у циклі`), groups[n].map(sp => card(sp)))));
  const toggle = h('button', { type: 'button', class: 'split-more', 'aria-expanded': String(!others.hidden), onclick: () => {
    others.hidden = !others.hidden; toggle.setAttribute('aria-expanded', String(!others.hidden)); toggle.classList.toggle('open', !others.hidden);
  } }, h('span', {}, 'Інші варіанти (для досвідчених)'), icon('chevron', 16));
  toggle.classList.toggle('open', !others.hidden);
  const list = h('div', { class: 'split-groups', role: 'radiogroup', 'aria-labelledby': 'q7-label' },
    h('section', { class: 'split-group' }, card(rec, 'Рекомендуємо')),
    alt.length > 0 && h('section', { class: 'split-group' }, h('h2', { class: 'group-title' }, 'Теж підходять'), alt.map(sp => card(sp))),
    h('section', { class: 'split-group' }, toggle, others));
  const create = () => {
    const miss = firstMissing();
    if (miss) { quizError = miss[2]; go(`#/quiz/${miss[1]}`, { dir: 'pop', replace: true }); return; }
    if (!quiz.split) { quizError = 'Обери спліт'; refresh(); return; }
    const s = load();
    const sp = splitById(quiz.split);
    const equipment = Array.isArray(quiz.equipment) ? quiz.equipment : defaultEquipment(quiz.location);
    s.profile = { goal: quiz.goal, level: quiz.level, location: quiz.location, days: quiz.days, injuries: [...quiz.injuries], equipment, gender: null };
    const eqNow = normEquip(s.model?.equip);
    s.model = { ...s.model, equip: normEquip({ ...eqNow, bw: quiz.bw }), seed: seedsFromQuiz(quiz) };
    // «Мій зал»: gym users only; empty = skipped = every machine available (null). A ticked machine switches its equipment group on.
    s.gym = quiz.location === 'gym' && Array.isArray(quiz.gym) && quiz.gym.length ? MACHINE_IDS.filter(id => quiz.gym.includes(id)) : null;
    if (s.gym) enableGymGroups(s.gym, MACHINES);
    s.nick = '';   // name and gender are asked after the plan reveal (optional)
    s.settings = { ...s.settings, days: quiz.days, split: sp.id, location: quiz.location, weekdays: [...(DEFAULT_WEEKDAYS[quiz.days] || [])], minutes: clampMinutes(quiz.minutes) };   // the split preview's weekdays are the starting choice
    s.rotation = 0;
    save();
    track('quiz_completed', { goal: quiz.goal, level: quiz.level, location: quiz.location, days: quiz.days, injuries: [...quiz.injuries], nick: '' });
    track('settings_changed', { field: 'minutes', from: null, to: s.settings.minutes });
    track('equipment_set', { items: s.profile.equipment });
    if (s.gym) track('settings_changed', { field: 'gym', from: null, to: s.gym.length });
    track('split_chosen', { split: sp.id, splitDays: sp.days.length, userDays: quiz.days, fits: splitFits(sp, quiz.days), first: true, recommended: sp.id === rec.id });
    flush({ backup: true });
    resetQuiz();
    go('#/building', { dir: 'fade', replace: true });
  };
  return shell(7, { title: 'Як розподілимо м’язи по днях', sub: `Ми вже вибрали найкращий варіант під твої ${pl(days, ['день', 'дні', 'днів'])}. Можеш залишити його або обрати інший.`, err,
    content: list, footer: button('Створити план', { size: 'lg', onClick: create }) });
}

// ---------- building moment ----------
// ~3.5 s: spinner + plates, plan facts tick in one by one, captions rotate (purely visual). Reduced motion: static, ~0.9 s, no spinner.
const BUILD_CAPTIONS = ['Аналізую відповіді…', 'Підбираю вправи…', 'Балансую навантаження…', 'Готово'];
export function buildingView() {
  const s = load();
  if (!s.profile) { go('#/welcome', { replace: true }); return null; }
  const eq = (s.profile.equipment || []).map(id => EQUIPMENT.find(e => e.id === id)?.label).filter(Boolean);
  const inj = (s.profile.injuries || []).map(id => AREAS.find(a => a.id === id)?.label.toLowerCase()).filter(Boolean);
  const lines = [
    `Мета: ${GOALS.find(g => g.id === s.profile.goal)?.label.toLowerCase()}`,
    eq.length ? `Обладнання: ${eq.slice(0, 3).join(', ')}${eq.length > 3 ? ' +' + (eq.length - 3) : ''}` : 'Тільки власна вага',
    inj.length ? `Бережемо: ${inj.join(', ')}` : 'Без обмежень',
    `Спліт: ${splitLabel(splitById(s.settings.split))}`,
    `${pl(s.settings.days, ['тренування', 'тренування', 'тренувань'])} на тиждень`,
  ];
  const still = reduced();
  const items = lines.map(l => h('li', { class: 'build-line' + (still ? ' done' : '') },
    h('span', { class: 'build-mark', 'aria-hidden': 'true' }, h('i', { class: 'build-spin' }), icon('check', 14, { stroke: 2.8 })), h('span', {}, l)));
  const list = h('ul', { class: 'build-lines' }, items);
  const caption = h('p', { class: 'build-caption', role: 'status', 'aria-live': 'polite' }, still ? 'Готово' : BUILD_CAPTIONS[0]);
  const timers = [];
  const spin = !still ? h('i', { class: 'build-spin big', 'aria-hidden': 'true' }) : null;
  return {
    title: 'Складаємо план', chrome: 'none', className: 'full-bleed view-building',
    node: h('div', { class: 'building' },
      h('div', { class: 'build-glow', 'aria-hidden': 'true' }),
      plateLoader(),
      h('h1', { class: 'display build-title' }, 'Складаємо', h('br'), 'твій план'),
      h('div', { class: 'build-status' }, spin, caption),
      list),
    onMount: () => {
      if (still) { timers.push(setTimeout(() => go('#/reveal', { replace: true, dir: 'fade' }), 900)); return; }
      stagger(items, { delay: 300, step: 120, y: 8 });
      items.forEach((li, i) => timers.push(setTimeout(() => li.classList.add('done'), 600 + i * 480)));
      BUILD_CAPTIONS.slice(1).forEach((c, i) => timers.push(setTimeout(() => { caption.textContent = c; if (i === BUILD_CAPTIONS.length - 2) spin?.remove(); }, 900 * (i + 1))));
      timers.push(setTimeout(() => go('#/reveal', { replace: true, dir: 'fade' }), 3500));
    },
    onLeave: () => timers.forEach(clearTimeout),
  };
}

// ---------- plan reveal ----------
// Optional name + gender, asked only once the user has seen the plan (they were quiz steps before).
function nameCard() {
  const s0 = load();
  const av = avatar(s0.nick || '', { size: 'md', cls: 'reveal-av' });
  if (!(s0.nick || '').trim()) av.replaceChildren(icon('profile', 26, { stroke: 1.6 }));
  const input = h('input', { class: 'input', id: 'nick', name: 'nickname', autocomplete: 'nickname', maxlength: 24, spellcheck: 'false', placeholder: 'Нік або ім’я', value: s0.nick || '', 'aria-labelledby': 'nick-label',
    oninput: e => {
      const st = load(); st.nick = e.target.value.trim().slice(0, 24); save();
      av.replaceChildren(st.nick ? st.nick[0].toUpperCase() : icon('profile', 26, { stroke: 1.6 }));
    }, onchange: () => track('settings_changed', { field: 'nick' }) });
  return h('section', { class: 'reveal-name' },
    h('p', { class: 'kicker', id: 'nick-label' }, 'Як тебе звати? Можна пропустити'),
    h('div', { class: 'reveal-name-row' }, av, input),
    genderPick({ value: s0.profile?.gender, onPick: id => { const st = load(); if (st.profile) { st.profile.gender = id === 'male' || id === 'female' ? id : null; save(); } } }));
}

export function revealView() {
  const s = load();
  const sp = splitById(s.settings.split);
  const where = s.settings.location === 'both' ? 'gym' : s.settings.location;
  const cards = sp.days.map((dt, i) => {
    const ex = buildDay(dt, ctxFor(where), s.profile.goal);
    return h('article', { class: `reveal-card c-${dayColor(dt)}` },
      cover({ key: `day:${dt}`, family: dayColor(dt), scrim: 'bottom' }),
      h('div', { class: 'reveal-body' },
        h('p', { class: 'kicker kicker-light' }, `День ${i + 1}`),
        h('h2', { class: 'display reveal-title' }, dayTitle(dt)),
        h('div', { class: 'reveal-ex' }, ex.slice(0, 5).map(x => h('span', { class: 'reveal-ex-row' }, muscleTile(exById(x.id), 28, { cls: 'reveal-thumb' }), h('span', { class: 'min0' }, exName(x.id))))),
        h('p', { class: 'reveal-meta num' }, `${ex.length} ${plural(ex.length, ['вправа', 'вправи', 'вправ'])} · ${ex.length ? ex[0].sets : 4}×${ex.length ? ex[0].reps : 10}`)));
  });
  const rail = h('div', { class: 'reveal-rail' }, cards);
  const removed = [...new Set(sp.days.flatMap(dt => adaptationLines(where, dt)))];
  const inj = (s.profile.injuries || []).map(id => AREAS.find(a => a.id === id)?.label.toLowerCase()).filter(Boolean);
  const locLbl = { home: 'вдома', gym: 'у залі', both: 'вдома й у залі' }[s.settings.location] || '';
  const echo = removed.length ? `${pl(s.settings.days, ['день', 'дні', 'днів'])} · ${locLbl} · бережемо ${inj.join(', ')} → ось що прибрали з плану` : '';
  return {
    title: 'Твій план', chrome: 'none', className: 'view-reveal',
    node: h('div', { class: 'reveal' },
      h('div', { class: 'reveal-head' },
        h('p', { class: 'kicker accent-text' }, 'План готовий'),
        h('h1', { class: 'display reveal-h1' }, splitLabel(sp)),
        echo && h('p', { class: 'reveal-echo' }, echo),
        h('p', { class: 'lead' }, `${pl(s.settings.days, ['тренування', 'тренування', 'тренувань'])} на тиждень, по 4 підходи. Перед кожним спитаємо про сон і енергію.`)),
      removed.length > 0 && h('ul', { class: 'reveal-adapt' }, removed.map(n => h('li', {}, n))),
      rail,
      nameCard(),
      h('p', { class: 'health-note' }, 'Spotter не замінює лікаря. Якщо маєш травми чи хронічні захворювання, порадься з фахівцем.')),   // footnote under the plan, not a card above it (r1 #24)
    footer: button('До першого тренування', { size: 'lg', onClick: () => go('#/home', { dir: 'fade', replace: true }) }),
    onMount: () => stagger(cards, { delay: 120, step: 90, y: 24, dur: 600 }),
  };
}

export { EASE, animate, chip };
