import { h, icon, svg, toast, sheet, confirmSheet, fmtDate, fmtKg, plural, isStandalone, isIOS } from './ui.js';
import { load, save, reset, replace } from './state.js';
import { track, flush, beacon, restore } from './events.js';
import { SPLITS, DAY_TYPES, splitById, splitFits } from './splits.js';
import { buildDay, checkinRules, swapCandidate, candidates, exById, dayLabel, dayColor, TIMED } from './plan.js';
import { MUSCLE, EQUIP, GOALS, LEVELS, LOCATIONS, AREAS, SWAP_REASONS, ENERGY, PRIVACY } from './labels.js';
import { CONFIG } from './config.js';

let s = load();
const app = document.getElementById('app');

// ---------- helpers ----------

const go = hash => { if (location.hash === hash) route(); else location.hash = hash; };
const ctxFor = where => ({
  location: where,
  level: s.profile.level,
  injuries: s.profile.injuries,
  exclude: new Set([...Object.keys(s.painful), ...Object.keys(s.disliked || {})]),
});
const currentSplit = () => splitById(s.settings.split);
const nextDayType = () => { const sp = currentSplit(); return sp ? sp.days[s.rotation % sp.days.length] : null; };
const defaultWhere = () => (s.profile.location === 'both' ? s.lastWhere || 'gym' : s.profile.location);
const savedWorkouts = () => s.history.length;

function weekStart(d = new Date()) {
  const x = new Date(d); const day = (x.getDay() + 6) % 7;
  x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - day); return x;
}
const thisWeekCount = () => s.history.filter(w => new Date(w.date) >= weekStart()).length;

function plate(dayType, size = 'md') {
  return h('span', { class: `plate plate-${size} c-${dayColor(dayType)}`, 'aria-hidden': 'true' });
}

// Barbell with one plate per finished set; planned sets show as outlines.
function barbell(planned, done, color) {
  const W = 220, H = 64, cx = W / 2, pw = 9, gap = 3;
  const kids = [svg('rect', { x: 6, y: H / 2 - 2, width: W - 12, height: 4, rx: 2, class: 'bar' })];
  for (let i = 0; i < planned; i++) {
    const filled = i < done;
    const off = 30 + i * (pw + gap);
    for (const x of [cx - off - pw, cx + off]) {
      kids.push(svg('rect', { x, y: 8, width: pw, height: H - 16, rx: 3, class: filled ? `plate-fill c-${color}` : 'plate-ghost' }));
    }
  }
  kids.push(svg('rect', { x: cx - 26, y: H / 2 - 5, width: 52, height: 10, rx: 3, class: 'grip' }));
  return svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'barbell', role: 'img', 'aria-label': `Виконано ${done} з ${planned} підходів` }, kids);
}

// Loaded bar for the welcome screen: plates sized like real bumpers, 25 → 10 kg.
function heroBarbell() {
  const W = 300, H = 120, cx = W / 2;
  const plates = [['push', 104], ['pull', 92], ['legs', 78], ['full', 64]];
  const kids = [svg('rect', { x: 0, y: H / 2 - 3, width: W, height: 6, rx: 3, class: 'bar' })];
  plates.forEach(([c, ph], i) => {
    const off = 44 + i * 17;
    for (const x of [cx - off - 14, cx + off]) kids.push(svg('rect', { x, y: (H - ph) / 2, width: 14, height: ph, rx: 4, class: `plate-fill c-${c} d${i}` }));
  });
  kids.push(svg('rect', { x: cx - 30, y: H / 2 - 6, width: 60, height: 12, rx: 4, class: 'grip' }));
  return svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'barbell barbell-hero' }, kids);
}

function screen({ title, back, tabs, body, footer, className = '' }) {
  document.title = title ? `${title} — Spotter` : 'Spotter';
  const header = (back || title) && h('header', { class: 'topbar' },
    back ? h('a', { class: 'icon-btn', href: back, 'aria-label': 'Назад' }, icon('back')) : h('span', { class: 'icon-btn-spacer' }),
    h('h1', { class: 'topbar-title' }, title || ''),
    h('span', { class: 'icon-btn-spacer' }));
  const main = h('main', { id: 'main', class: `screen ${className}`, tabindex: '-1' }, body);
  const foot = footer && h('div', { class: 'footer-bar' }, footer);
  const nav = tabs && tabbar(tabs);
  return [header, main, foot, nav];
}

function tabbar(active) {
  const tab = (id, label, ic) => h('a', { class: 'tab' + (active === id ? ' active' : ''), href: `#/${id}`, 'aria-current': active === id ? 'page' : null },
    icon(ic), h('span', {}, label));
  return h('nav', { class: 'tabbar', 'aria-label': 'Розділи' },
    tab('today', 'Сьогодні', 'today'), tab('history', 'Історія', 'history'), tab('profile', 'Профіль', 'profile'));
}

function choiceList(name, options, value, onPick, { multi = false } = {}) {
  return h('div', { class: 'choices', role: multi ? 'group' : 'radiogroup', 'aria-labelledby': `${name}-label` },
    options.map(o => {
      const on = multi ? value.includes(o.id) : value === o.id;
      return h('button', {
        class: 'choice' + (on ? ' on' : ''), type: 'button',
        role: multi ? 'checkbox' : 'radio', 'aria-checked': String(on),
        onclick: () => onPick(o.id),
      }, h('span', { class: 'choice-text' }, h('span', { class: 'choice-label' }, o.label), o.hint && h('span', { class: 'choice-hint' }, o.hint)),
        h('span', { class: 'choice-mark', 'aria-hidden': 'true' }, on ? icon('check', 18) : null));
    }));
}

function fieldError(id, text) {
  return h('p', { class: 'field-error', id, role: 'alert' }, text);
}

// ---------- welcome / install / restore ----------

function welcome() {
  const startHref = isIOS() && !isStandalone() ? '#/install' : '#/quiz/1';
  return screen({
    className: 'welcome',
    body: [
      h('div', { class: 'hero' },
        h('div', { class: 'hero-mark', 'aria-hidden': 'true' }, heroBarbell()),
        h('p', { class: 'wordmark', translate: 'no' }, 'Spotter'),
        h('h1', { class: 'hero-title' }, 'План тренувань, який пам’ятає тебе'),
        h('p', { class: 'hero-text' }, 'Перед кожним тренуванням питає про сон і самопочуття, підлаштовує підходи, швидко замінює вправу, якщо щось болить, і пам’ятає твої ваги.')),
      h('div', { class: 'hero-actions' },
  h('p', { class: 'fine consent' }, 'Навчальний прототип команди 6 KSE. Ми збираємо дані про твої тренування й самопочуття під випадковим кодом і нікнеймом, без пошти й телефону. ',
        h('button', { type: 'button', class: 'link-btn', onclick: privacySheet }, 'Що саме і навіщо')),
        h('a', { class: 'btn btn-primary btn-lg', href: startHref, onclick: () => track('consent_given', {}) }, 'Погоджуюсь і починаю'),
        CONFIG.endpoint && h('a', { class: 'btn btn-quiet', href: '#/restore' }, 'У мене вже є код відновлення')),

    ],
  });
}

function privacySheet() {
  let close;
  close = sheet(h('div', { class: 'sheet-body' },
    h('h2', { class: 'sheet-title' }, 'Які дані ми збираємо'),
    h('p', { class: 'sheet-text' }, PRIVACY),
    h('button', { class: 'btn btn-primary', type: 'button', autofocus: true, onclick: () => close() }, 'Зрозуміло')), { label: 'Які дані ми збираємо' });
}

function install() {
  const step = (n, title, text) => h('li', { class: 'install-step' },
    h('span', { class: 'install-num', 'aria-hidden': 'true' }, String(n)),
    h('div', {}, h('p', { class: 'install-title' }, title), text && h('p', { class: 'install-text' }, text)));
  return screen({
    title: 'Встановлення', back: '#/welcome',
    body: [
      h('p', { class: 'lead' }, 'Spotter працює як застосунок з головного екрана. Так дані не зітруться, а тренування відкриваються в один дотик.'),
      h('ol', { class: 'install-list' },
        step(1, 'Натисни «Поділитися»', 'Квадрат зі стрілкою вгору внизу Safari.'),
        step(2, 'Обери «На початковий екран»', 'Прогорни список дій, якщо пункту не видно. В англійському iOS це «Add to Home Screen».'),
        step(3, 'Відкрий Spotter з головного екрана', 'Проходь опитування вже там: Safari і застосунок зберігають дані окремо.')),
      h('div', { class: 'callout' }, icon('info', 20), h('p', {}, 'Якщо пройдеш опитування тут, у Safari, після встановлення доведеться почати знову.')),
    ],
    footer: h('a', { class: 'btn btn-quiet', href: '#/quiz/1' }, 'Продовжити в браузері'),
  });
}

function restoreScreen() {
  const err = h('p', { class: 'field-error', role: 'alert' });
  const input = h('input', { class: 'input', id: 'restore-code', name: 'restore', autocomplete: 'off', autocapitalize: 'characters',
    spellcheck: 'false', placeholder: 'SP-4821-ABCD2345…', 'aria-describedby': 'restore-help' });
  const submit = async e => {
    e.preventDefault();
    const m = input.value.trim().toUpperCase().match(/^(SP-[0-9A-Z]{4,8})-([0-9A-Z]{8})$/);
    if (!m) { err.textContent = 'Код має вигляд SP-XXXX-XXXXXXXX'; input.focus(); return; }
    btn.disabled = true; btn.textContent = 'Відновлюю…';
    try {
      const state = await restore(m[1], m[2]);
      s = replace(sanitize(state));
      toast('Дані відновлено');
      go('#/today');
    } catch {
      err.textContent = 'Не вдалося знайти дані за цим кодом. Перевір код і підключення до інтернету.';
      btn.disabled = false; btn.textContent = 'Відновити';
    }
  };
  const btn = h('button', { class: 'btn btn-primary', type: 'submit' }, 'Відновити');
  return screen({
    title: 'Відновлення', back: '#/welcome',
    body: h('form', { class: 'stack', onsubmit: submit },
      h('label', { class: 'label', for: 'restore-code' }, 'Код відновлення'),
      input,
      h('p', { class: 'help', id: 'restore-help' }, 'Його видно в профілі на старому пристрої.'),
      err, btn),
  });
}

// Restored backups come from the network: keep only well-formed fields.
function sanitize(st) {
  const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  const out = { ...st, queue: [] };
  out.settings = obj(st.settings);
  if (!splitById(out.settings.split)) out.settings.split = null;
  const d = Number(out.settings.days); out.settings.days = d >= 1 && d <= 6 ? d : 3;
  out.history = Array.isArray(st.history) ? st.history.filter(w => w && Array.isArray(w.exercises) && DAY_TYPES[w.dayType]) : [];
  out.painful = obj(st.painful); out.lastWeights = obj(st.lastWeights);
  out.rotation = Number.isInteger(st.rotation) && st.rotation >= 0 ? st.rotation : 0;
  out.active = null;
  out.nick = typeof st.nick === 'string' ? st.nick.slice(0, 24) : '';
  const p = obj(st.profile);
  out.profile = p.goal && p.level && p.location ? { ...p, injuries: Array.isArray(p.injuries) ? p.injuries : [] } : null;
  return out;
}

// ---------- quiz ----------

// Quiz answers survive a reload (sessionStorage), so a refresh mid-quiz never yields a plan without a goal.
const QUIZ_KEY = 'spotter.quiz';
const quiz = { goal: null, level: null, location: null, days: null, injuries: [], nick: '', split: null };
try { Object.assign(quiz, JSON.parse(sessionStorage.getItem(QUIZ_KEY) || '{}')); } catch {}
const keepQuiz = () => { try { sessionStorage.setItem(QUIZ_KEY, JSON.stringify(quiz)); } catch {} };
// First step whose answer is still missing.
const QUIZ_NEEDS = [['goal', 'Спершу обери мету'], ['level', 'Обери свій досвід'], ['location', 'Обери, де тренуєшся'], ['days', 'Обери кількість днів']];
const firstMissing = () => QUIZ_NEEDS.findIndex(([k]) => !quiz[k]);
const QUIZ_STEPS = 7;
let quizError = null;

function quizStep(n) {
  if (s.profile) return go('#/today');
  const miss = firstMissing();
  if (miss !== -1 && n > miss + 1) { quizError = QUIZ_NEEDS[miss][1]; return go(`#/quiz/${miss + 1}`); }
  const err = quizError; quizError = null;
  const next = () => go(`#/quiz/${n + 1}`);
  const rerender = () => { keepQuiz(); route(); };
  const need = (ok, msg) => () => { if (ok()) next(); else { quizError = msg; rerender(); } };

  let title, sub, content, action;
  if (n === 1) {
    title = 'Яка твоя мета?'; sub = 'Від неї залежить кількість повторень.';
    content = choiceList('goal', GOALS, quiz.goal, id => { quiz.goal = id; rerender(); });
    action = need(() => quiz.goal, 'Спершу обери мету');
  } else if (n === 2) {
    title = 'Який у тебе досвід?'; sub = 'Якщо тільки починаєш, план буде простішим.';
    content = choiceList('level', LEVELS, quiz.level, id => { quiz.level = id; rerender(); });
    action = need(() => quiz.level, 'Обери свій досвід');
  } else if (n === 3) {
    title = 'Де тренуєшся?'; sub = 'Вдома план буде без тренажерів і штанги.';
    content = choiceList('location', LOCATIONS, quiz.location, id => { quiz.location = id; rerender(); });
    action = need(() => quiz.location, 'Обери, де тренуєшся');
  } else if (n === 4) {
    title = 'Скільки днів на тиждень?'; sub = 'Чесно, без запасу. Змінити можна в профілі.';
    content = h('div', { class: 'days-grid', role: 'radiogroup', 'aria-labelledby': 'days-label' },
      [1, 2, 3, 4, 5, 6].map(d => h('button', {
        class: 'day-pick' + (quiz.days === d ? ' on' : ''), type: 'button', role: 'radio', 'aria-checked': String(quiz.days === d),
        'aria-label': `${d} ${plural(d, ['день', 'дні', 'днів'])}`, onclick: () => { quiz.days = d; rerender(); },
      }, h('span', { class: 'num' }, String(d)), h('span', { class: 'day-pick-unit' }, plural(d, ['день', 'дні', 'днів'])))));
    action = need(() => quiz.days, 'Обери кількість днів');
  } else if (n === 5) {
    title = 'Що треба берегти?'; sub = 'Вправи, які навантажують ці зони, не потраплять у план.';
    const none = quiz.injuries.length === 0 && quiz._noneTapped;
    content = [
      h('button', { class: 'choice choice-none' + (none ? ' on' : ''), type: 'button', role: 'checkbox', 'aria-checked': String(!!none),
        onclick: () => { quiz.injuries = []; quiz._noneTapped = true; rerender(); } },
        h('span', { class: 'choice-text' }, h('span', { class: 'choice-label' }, 'Нічого не турбує')),
        h('span', { class: 'choice-mark', 'aria-hidden': 'true' }, none ? icon('check', 18) : null)),
      choiceList('injuries', AREAS, quiz.injuries, id => {
        quiz._noneTapped = false;
        quiz.injuries = quiz.injuries.includes(id) ? quiz.injuries.filter(x => x !== id) : [...quiz.injuries, id];
        rerender();
      }, { multi: true }),
    ];
    action = need(() => quiz.injuries.length || quiz._noneTapped, 'Обери зони або «Нічого не турбує»');
  } else if (n === 6) {
    title = 'Як до тебе звертатися?'; sub = 'Ім’я або нікнейм. Команда бачить його лише поруч з анонімним кодом.';
    const input = h('input', { class: 'input', id: 'nick', name: 'nickname', autocomplete: 'nickname', maxlength: 24, spellcheck: 'false',
      placeholder: 'Наприклад, Джеймс…', value: quiz.nick, oninput: e => {
        quiz.nick = e.target.value; keepQuiz();
        const btn = document.querySelector('.footer-bar .btn');
        if (btn) btn.textContent = quiz.nick.trim() ? 'Далі' : 'Пропустити';
      } });
    content = h('form', { class: 'stack', onsubmit: e => { e.preventDefault(); next(); } },
      h('label', { class: 'label', for: 'nick' }, 'Нікнейм'), input);
    action = next;
  } else {
    return splitPicker('quiz', err);
  }
  const progress = h('div', { class: 'progress', role: 'progressbar', 'aria-valuemin': 1, 'aria-valuemax': QUIZ_STEPS, 'aria-valuenow': n,
    'aria-label': `Крок ${n} з ${QUIZ_STEPS}` }, h('span', { class: 'progress-fill', style: { width: `${(n / QUIZ_STEPS) * 100}%` } }));
  return screen({
    title: `Крок ${n} з ${QUIZ_STEPS}`, back: n === 1 ? '#/welcome' : `#/quiz/${n - 1}`, className: 'quiz',
    body: [progress,
      h('h2', { class: 'q-title', id: ['goal', 'level', 'location', 'days', 'injuries', 'nick'][n - 1] + '-label' }, title),
      h('p', { class: 'q-sub' }, sub),
      content,
      err && fieldError('quiz-error', err)],
    footer: h('button', { class: 'btn btn-primary btn-lg', type: 'button', onclick: action }, n === 6 && !quiz.nick.trim() ? 'Пропустити' : 'Далі'),
  });
}

// Split picker — used at the end of the quiz and from settings. No default selection.
function splitPicker(mode, err) {
  const days = mode === 'quiz' ? quiz.days : s.settings.days;
  const selected = mode === 'quiz' ? quiz.split : (splitPicker.pending ?? s.settings.split);
  const pickId = id => { if (mode === 'quiz') { quiz.split = id; keepQuiz(); } else splitPicker.pending = id; route(); };
  const groups = {};
  for (const sp of SPLITS) (groups[sp.days.length] ||= []).push(sp);
  const order = Object.keys(groups).map(Number).sort((a, b) => (a === days ? -1 : b === days ? 1 : a - b));

  const card = sp => {
    const on = selected === sp.id;
    return h('button', { class: 'split' + (on ? ' on' : ''), type: 'button', role: 'radio', 'aria-checked': String(on), onclick: () => pickId(sp.id) },
      h('span', { class: 'split-head' }, h('span', { class: 'split-name' }, sp.name), h('span', { class: 'choice-mark', 'aria-hidden': 'true' }, on ? icon('check', 18) : null)),
      h('span', { class: 'split-days', 'aria-hidden': 'true' }, sp.days.map(d => h('span', { class: `chip c-${dayColor(d)}` }, DAY_TYPES[d].short))),
      h('span', { class: 'split-about' }, sp.about));
  };

  const finish = () => {
    const id = mode === 'quiz' ? quiz.split : splitPicker.pending;
    if (!id) { if (mode === 'quiz') { quizError = 'Обери спліт'; route(); } return; }
    if (mode === 'quiz' && firstMissing() !== -1) { const m = firstMissing(); quizError = QUIZ_NEEDS[m][1]; go(`#/quiz/${m + 1}`); return; }
    const sp = splitById(id);
    if (mode === 'quiz') {
      s.profile = { goal: quiz.goal, level: quiz.level, location: quiz.location, days: quiz.days, injuries: [...quiz.injuries] };
      s.nick = quiz.nick.trim().slice(0, 24);
      s.settings = { days: quiz.days, split: id };
      s.rotation = 0;
      save();
      try { sessionStorage.removeItem(QUIZ_KEY); } catch {}
      track('quiz_completed', { ...s.profile, nick: s.nick });
      track('split_chosen', { split: id, splitDays: sp.days.length, userDays: quiz.days, fits: splitFits(sp, quiz.days), first: true });
      flush({ backup: true });
      go('#/today');
    } else {
      const from = s.settings.split;
      if (from !== id) {
        s.settings.split = id; s.rotation = 0; save();
        track('settings_changed', { field: 'split', from, to: id });
        track('split_chosen', { split: id, splitDays: sp.days.length, userDays: s.settings.days, fits: splitFits(sp, s.settings.days), first: false });
        flush({ backup: true });
        toast('Спліт змінено. Історія й ваги збережені');
      }
      splitPicker.pending = null;
      go('#/profile');
    }
  };

  return screen({
    title: mode === 'quiz' ? `Крок ${QUIZ_STEPS} з ${QUIZ_STEPS}` : 'Спліт', back: mode === 'quiz' ? `#/quiz/${QUIZ_STEPS - 1}` : '#/profile', className: 'quiz',
    body: [
      mode === 'quiz' && h('div', { class: 'progress', 'aria-hidden': 'true' }, h('span', { class: 'progress-fill', style: { width: '100%' } })),
      h('h2', { class: 'q-title', id: 'split-label' }, 'Як розбити тиждень?'),
      h('p', { class: 'q-sub' }, `Спліт — це те, які м’язи ти тренуєш у який день. Вибір за тобою: дні йдуть по колу, тож працює будь-який спліт. Твоїм ${days} ${plural(days, ['дню', 'дням', 'дням'])} на тиждень відповідають варіанти зверху.`),
      h('div', { role: 'radiogroup', 'aria-labelledby': 'split-label', class: 'split-groups' },
        order.map(n => h('section', { class: 'split-group' },
          h('h3', { class: 'group-title' }, `${n} ${plural(n, ['день', 'дні', 'днів'])} у циклі`, n === days && h('span', { class: 'fit-badge' }, 'під твій графік')),
          groups[n].map(card)))),
      err && fieldError('split-error', err),
    ],
    footer: h('button', { class: 'btn btn-primary btn-lg', type: 'button', onclick: finish }, mode === 'quiz' ? 'Створити план' : 'Зберегти спліт'),
  });
}

// ---------- today ----------

function previewDay(where = defaultWhere()) {
  const dt = nextDayType();
  return { dayType: dt, exercises: buildDay(dt, ctxFor(where), s.profile.goal) };
}

function today() {
  const sp = currentSplit();
  const dt = nextDayType();
  const { exercises } = previewDay();
  const done = thisWeekCount();
  const target = s.settings.days;
  const last = s.history[s.history.length - 1];
  const greet = s.nick ? `Привіт, ${s.nick}` : 'Привіт';
  const cycleIdx = (s.rotation % sp.days.length) + 1;

  const resume = s.active && h('a', { class: 'card resume', href: '#/workout' },
    h('span', { class: 'resume-text' }, h('strong', {}, 'Тренування триває'), h('span', {}, `${dayLabel(s.active.dayType)}, почато ${fmtDate(s.active.startedAt, { hour: '2-digit', minute: '2-digit' })}`)),
    icon('chevron'));

  const week = h('div', { class: 'week', role: 'img', 'aria-label': `Цього тижня ${done} з ${target} тренувань` },
    Array.from({ length: Math.max(target, done) }, (_, i) => h('span', { class: 'week-dot' + (i < done ? ' on' : '') })),
    h('span', { class: 'week-text' }, `${done} з ${target} цього тижня`));

  const next = h('section', { class: `card next c-${dayColor(dt)}`, 'aria-labelledby': 'next-title' },
    h('div', { class: 'next-head' },
      plate(dt, 'lg'),
      h('div', { class: 'min0' },
        h('p', { class: 'next-kicker' }, `Наступне, день ${cycleIdx} з ${sp.days.length}`),
        h('h2', { class: 'next-title', id: 'next-title' }, dayLabel(dt)))),
    h('ol', { class: 'ex-preview' }, exercises.map(x => {
      const e = exById(x.id); const mem = s.lastWeights[x.id];
      return h('li', {}, h('span', { class: 'ex-preview-name' }, e.name),
        h('span', { class: 'ex-preview-meta' }, mem && !e.bw ? `${fmtKg(mem.w)} кг` : `${x.sets}×${x.reps}`));
    })),
    exercises.length < 5 && h('p', { class: 'help' }, shortNote(exercises.length)));

  const memory = last
    ? h('section', { class: 'card memory' },
        h('h2', { class: 'card-title' }, 'Пам’ять'),
        h('p', { class: 'memory-text' }, `Останнє тренування ${fmtDate(last.date)}: ${dayLabel(last.dayType).toLowerCase()}, ${last.exercises.filter(x => !x.skipped).length} ${plural(last.exercises.filter(x => !x.skipped).length, ['вправа', 'вправи', 'вправ'])}.`),
        h('p', { class: 'memory-text muted' }, (() => {
          const n = exercises.filter(x => s.lastWeights[x.id] && !exById(x.id).bw).length;
          return n ? `У наступному плані вже стоять твої ваги для ${n} ${plural(n, ['вправи', 'вправ', 'вправ'])}.` : 'Ваги підставляться, коли ці вправи повторяться.';
        })()))
    : h('section', { class: 'card memory empty' },
        h('h2', { class: 'card-title' }, 'Ще немає збережених результатів'),
        h('p', { class: 'memory-text muted' }, 'План складено за твоєю метою, рівнем і місцем тренувань. Після першого тренування тут з’являться твої ваги.'));

  return screen({
    tabs: 'today', className: 'today',
    body: [
      h('div', { class: 'today-head' },
        h('h1', { class: 'page-title' }, greet),
        h('p', { class: 'page-sub' }, sp.name)),
      week, resume, next, memory,
    ],
    footer: !s.active && h('a', { class: 'btn btn-primary btn-lg', href: '#/checkin' }, 'Почати тренування'),
  });
}

// Honest note when injuries or location leave fewer than 5 exercises.
function shortNote(n) {
  const areas = s.profile.injuries.map(id => AREAS.find(a => a.id === id)?.label.toLowerCase()).filter(Boolean);
  const why = areas.length ? `Щоб берегти ${areas.join(', ')}, сьогодні` : 'Сьогодні';
  return `${why} ${n} ${plural(n, ['вправа', 'вправи', 'вправ'])} замість 5.`;
}

// ---------- check-in ----------

const ci = { sleep: null, energy: null, pains: [], where: null, error: null };

function checkin() {
  if (s.active) return go('#/workout');
  if (!ci.where) ci.where = defaultWhere();
  const { dayType, exercises } = previewDay(ci.where);
  ci.pains = ci.pains.filter(id => exercises.some(x => x.id === id));
  const rerender = () => route();

  const sleepOpts = [4, 5, 6, 7, 8, 9];
  const sleep = h('div', { class: 'seg', role: 'radiogroup', 'aria-labelledby': 'sleep-label' },
    sleepOpts.map(v => h('button', { type: 'button', class: 'seg-btn' + (ci.sleep === v ? ' on' : ''), role: 'radio', 'aria-checked': String(ci.sleep === v),
      'aria-label': v === 4 ? '4 години або менше' : v === 9 ? '9 годин або більше' : `${v} год`,
      onclick: () => { ci.sleep = ci.sleep === v ? null : v; rerender(); } }, v === 4 ? '≤4' : v === 9 ? '9+' : String(v))));

  const energy = h('div', { class: 'energy', role: 'radiogroup', 'aria-labelledby': 'energy-label', 'aria-describedby': ci.error ? 'energy-error' : null },
    [1, 2, 3, 4, 5].map(v => h('button', { type: 'button', class: 'energy-btn' + (ci.energy === v ? ' on' : ''), role: 'radio', 'aria-checked': String(ci.energy === v),
      'aria-label': `${v} з 5, ${ENERGY[v - 1].toLowerCase()}`,
      onclick: () => { ci.energy = v; ci.error = null; rerender(); } }, h('span', { class: 'num' }, String(v)))));
  const energyScale = h('p', { class: 'scale', 'aria-hidden': 'true' },
    ci.energy ? h('span', { class: 'scale-now' }, ENERGY[ci.energy - 1]) : [h('span', {}, ENERGY[0]), h('span', {}, ENERGY[4])]);

  const where = s.profile.location === 'both' && h('div', { class: 'field' },
    h('h2', { class: 'field-title', id: 'where-label' }, 'Де тренуєшся сьогодні?'),
    h('div', { class: 'seg seg-2', role: 'radiogroup', 'aria-labelledby': 'where-label' },
      [['gym', 'У залі'], ['home', 'Вдома']].map(([id, label]) => h('button', { type: 'button', class: 'seg-btn' + (ci.where === id ? ' on' : ''), role: 'radio',
        'aria-checked': String(ci.where === id), onclick: () => { ci.where = id; rerender(); } }, label))));

  const pains = h('div', { class: 'field' },
    h('h2', { class: 'field-title', id: 'pain-label' }, 'Щось болить під час цих вправ?'),
    h('p', { class: 'help' }, 'Познач, і вправу буде замінено іншою на той самий м’яз.'),
    h('div', { class: 'pain-list', role: 'group', 'aria-labelledby': 'pain-label' },
      exercises.map(x => {
        const on = ci.pains.includes(x.id);
        return h('button', { type: 'button', class: 'pain-item' + (on ? ' on' : ''), role: 'checkbox', 'aria-checked': String(on),
          onclick: () => { ci.pains = on ? ci.pains.filter(p => p !== x.id) : [...ci.pains, x.id]; rerender(); } },
          h('span', { class: 'min0' }, exById(x.id).name), h('span', { class: 'pain-tag' }, 'Болить'));
      })));

  const start = () => {
    if (ci.energy == null) {
      ci.error = 'Оціни енергію від 1 до 5';
      track('checkin_blocked', { reason: 'energy_missing' });
      rerender();
      document.getElementById('energy-label')?.scrollIntoView({ block: 'center' });
      return;
    }
    startWorkout(dayType);
  };

  return screen({
    title: 'Як ти сьогодні?', back: '#/today', className: 'checkin',
    body: [
      h('p', { class: 'lead' }, `${dayLabel(dayType)}. Три питання, і план підлаштується під тебе.`),
      where,
      h('div', { class: 'field' }, h('h2', { class: 'field-title', id: 'sleep-label' }, 'Скільки годин сну?'), sleep,
        h('p', { class: 'help' }, 'Менше 5 годин — зробимо по 3 підходи замість 4.')),
      h('div', { class: 'field' + (ci.error ? ' has-error' : '') }, h('h2', { class: 'field-title', id: 'energy-label' }, 'Скільки енергії?'), energy, energyScale,
        ci.error && fieldError('energy-error', ci.error)),
      pains,
    ],
    footer: h('button', { class: 'btn btn-primary btn-lg', type: 'button', onclick: start }, 'Почати тренування'),
  });
}

function startWorkout(dayType) {
  const where = ci.where;
  const ctx = ctxFor(where);
  const plan = buildDay(dayType, ctx, s.profile.goal);
  const { sets, notes } = checkinRules(ci);
  const wid = 'W' + Date.now().toString(36);
  const workout = { wid, startedAt: new Date().toISOString(), split: s.settings.split, dayType, where, sets, notes,
    checkin: { sleep: ci.sleep, energy: ci.energy, pains: [...ci.pains], where }, exercises: [] };
  workout.exercises = plan.map(x => slotFor(x.id, x.muscle, sets, x.reps));
  if (plan.length < 5) (workout.info ||= []).push(shortNote(plan.length));
  // Replace exercises flagged painful at check-in with another one for the same muscle.
  workout.exercises.forEach((slot, i) => {
    if (!ci.pains.includes(slot.id)) return;
    slot.history.push(slot.id);
    const alt = swapCandidate(slot, workout, { ...ctx, exclude: new Set([...ctx.exclude, ...ci.pains]) });
    if (alt) Object.assign(workout.exercises[i], slotFor(alt.id, slot.muscle, sets, slot.reps), { history: slot.history, swappedFrom: slot.history[0], swapReason: 'pain' });
    else { Object.assign(slot, { skipped: true, swappedFrom: null }); (workout.info ||= []).push(`«${exById(slot.id).name}» болить, а заміни немає, тому її пропущено`); }
  });
  s.active = workout;
  if (s.profile.location === 'both') s.lastWhere = where;
  save();
  const reduced = sets < 4;
  track('checkin_submitted', { wid, sleep: ci.sleep, energy: ci.energy, pains: [...ci.pains], reduced, reasons: notes, where });
  track('workout_started', { wid, split: s.settings.split, dayType, exercises: workout.exercises.map(x => x.id), sets,
    prefilled: workout.exercises.filter(x => x.prefill != null).length });
  Object.assign(ci, { sleep: null, energy: null, pains: [], where: null, error: null });
  go('#/workout');
}

function slotFor(id, muscle, sets, reps) {
  const e = exById(id);
  const mem = s.lastWeights[id];
  const w = mem ? String(mem.w) : e.bw ? '0' : '';
  return { id, muscle, sets, reps, history: [], swappedFrom: null, prefill: mem ? mem.w : null, pain: false, skipped: false,
    log: Array.from({ length: sets }, () => ({ w, r: String(mem?.r || reps), done: false })) };
}

// ---------- workout ----------

function workout() {
  const w = s.active;
  if (!w) return go('#/today');
  const doneSets = x => x.log.filter(l => l.done).length;
  const hasMemory = Object.keys(s.lastWeights).length > 0;

  const list = h('ol', { class: 'ex-list' }, w.exercises.map((x, i) => {
    const e = exById(x.id);
    const d = doneSets(x);
    const state = x.skipped ? 'Пропущено' : d === x.sets ? 'Готово' : d ? `${d} з ${x.sets}` : `${x.sets}×${x.reps}`;
    return h('li', {}, h('a', { class: 'ex-row' + (x.skipped ? ' skipped' : d === x.sets ? ' complete' : ''), href: `#/ex/${i}` },
      h('span', { class: 'ex-row-num', 'aria-hidden': 'true' }, String(i + 1)),
      h('span', { class: 'ex-row-main min0' },
        h('span', { class: 'ex-row-name' }, e.name),
        h('span', { class: 'ex-row-sub' }, x.prefill != null && !e.bw ? `Минулого разу ${fmtKg(x.prefill)} кг` : MUSCLE[x.muscle],
          x.swappedFrom && h('span', { class: 'tag' }, 'Замінено'), x.pain && h('span', { class: 'tag tag-pain' }, 'Біль'))),
      h('span', { class: 'ex-row-state' }, state), icon('chevron', 20)));
  }));

  const totalDone = w.exercises.reduce((a, x) => a + doneSets(x), 0);
  const total = w.exercises.filter(x => !x.skipped).reduce((a, x) => a + x.sets, 0);

  return screen({
    title: dayLabel(w.dayType), back: '#/today', className: `workout c-${dayColor(w.dayType)}`,
    body: [
      h('div', { class: `workout-hero c-${dayColor(w.dayType)}` },
        barbell(Math.min(total, 6), Math.round((totalDone / Math.max(total, 1)) * Math.min(total, 6)), dayColor(w.dayType)),
        h('p', { class: 'workout-count' }, h('span', { class: 'num' }, String(totalDone)), ` з ${total} підходів`)),
      w.notes.length > 0 && h('div', { class: 'note' }, icon(w.checkin.energy <= 2 ? 'bolt' : 'moon', 18),
        h('div', {}, w.notes.map(n => h('p', {}, n)), h('p', { class: 'note-sub' }, 'Сьогодні по 3 підходи замість 4, вага та сама.'))),
      (w.info || []).map(n => h('p', { class: 'note note-info' }, icon('info', 18), n)),
      !hasMemory && h('div', { class: 'callout callout-compact' }, icon('info', 20), h('p', {},
        h('strong', {}, 'Ще немає збережених результатів. '), 'План складено за твоєю метою, рівнем і місцем.')),
      list,
      h('button', { class: 'btn btn-quiet btn-danger-text', type: 'button', onclick: cancelWorkout }, 'Скасувати тренування'),
    ],
    footer: h('button', { class: 'btn btn-primary btn-lg', type: 'button', onclick: saveWorkout }, 'Зберегти тренування'),
  });
}

async function cancelWorkout() {
  const ok = await confirmSheet({ title: 'Скасувати тренування?', text: 'Внесені ваги не збережуться, і наступного разу їх не буде в плані.', ok: 'Скасувати тренування', cancel: 'Продовжити', danger: true });
  if (!ok) return;
  track('workout_cancelled', { wid: s.active.wid });
  s.active = null; save(); go('#/today');
}

const WEIGHT_RE = /^\d{1,3}([.,]\d{1,2})?$/;
const parseWeight = v => { const t = String(v).trim(); if (!WEIGHT_RE.test(t)) return NaN; const n = Number(t.replace(',', '.')); return n >= 0 && n <= 300 ? n : NaN; };
const parseReps = v => { const n = Number(String(v).trim()); return Number.isInteger(n) && n >= 0 && n <= 100 ? n : NaN; };

async function saveWorkout() {
  const w = s.active;
  // Validate first: nothing is saved if any weight is out of range.
  for (const [i, x] of w.exercises.entries()) {
    if (x.skipped) continue;
    for (const [j, l] of x.log.entries()) {
      if (!l.done && String(l.w).trim() === '') continue;
      if (Number.isNaN(parseWeight(l.w))) {
        track('validation_error', { field: 'weight' });
        s.ui = { errorAt: [i, j] };
        go(`#/ex/${i}`);
        toast('Вага має бути числом від 0 до 300 кг');
        return;
      }
    }
  }
  const untouched = w.exercises.filter(x => !x.skipped && !x.log.some(l => l.done));
  if (untouched.length === w.exercises.length) {
    toast('Познач хоча б один виконаний підхід');
    return;
  }
  if (untouched.length) {
    const n = untouched.length;
    const ok = await confirmSheet({ title: `${n} ${plural(n, ['вправа', 'вправи', 'вправ'])} без підходів`,
      text: 'Вони збережуться як пропущені.', ok: 'Зберегти', cancel: 'Повернутися' });
    if (!ok) return;
    untouched.forEach(x => { x.skipped = true; });
  }
  const now = new Date();
  const record = {
    wid: w.wid, date: now.toISOString(), split: w.split, dayType: w.dayType, where: w.where, checkin: w.checkin, notes: w.notes,
    durationMin: Math.round((now - new Date(w.startedAt)) / 60000),
    planned: w.exercises.reduce((a, x) => a + x.sets, 0),
    exercises: w.exercises.map(x => ({
      id: x.id, name: exById(x.id).name, muscle: x.muscle, pain: x.pain, skipped: x.skipped, swappedFrom: x.swappedFrom,
      sets: x.skipped ? [] : x.log.filter(l => l.done).map(l => ({ w: parseWeight(l.w), r: Number.isNaN(parseReps(l.r)) ? x.reps : parseReps(l.r) })),
    })),
  };
  for (const x of record.exercises) {
    if (x.pain) s.painful[x.id] = record.date;
    if (x.sets.length) { const lastSet = x.sets[x.sets.length - 1]; s.lastWeights[x.id] = { w: lastSet.w, r: lastSet.r, date: record.date }; }
  }
  s.history.push(record);
  s.rotation += 1;
  s.active = null;
  delete s.ui;
  save();
  track('workout_saved', { wid: w.wid, done: record.exercises.filter(x => !x.skipped).length, skipped: record.exercises.filter(x => x.skipped).length,
    painTags: record.exercises.filter(x => x.pain).length, prefilled: w.exercises.filter(x => x.prefill != null).length,
    durationMin: record.durationMin, split: w.split, dayType: w.dayType });
  flush({ backup: true });
  go(`#/done/${w.wid}`);
}

// ---------- exercise ----------

function videoBlock(e) {
  const box = h('div', { class: 'video' });
  if (!e.video) {
    box.append(h('div', { class: 'video-none' }, icon('dumbbell', 28), h('p', {}, 'Відео для цієї вправи поки немає. Орієнтуйся на підказки нижче.')));
    return box;
  }
  const fail = () => {
    track('video_failed', { ex: e.id });
    box.replaceChildren(h('button', { type: 'button', class: 'video-fail', onclick: poster }, icon('retry', 28),
      h('span', {}, 'Відео недоступне. Натисни, щоб спробувати ще раз')));
  };
  function poster() {
    if (!navigator.onLine) return fail();
    const img = h('img', { src: `https://i.ytimg.com/vi/${e.video}/hqdefault.jpg`, alt: '', width: 480, height: 360, decoding: 'async', referrerpolicy: 'no-referrer', onerror: fail });
    box.replaceChildren(h('button', { type: 'button', class: 'video-poster', 'aria-label': `Відео: ${e.name}`, onclick: () => player(e) },
      img, h('span', { class: 'video-play' }, icon('play', 26)), h('span', { class: 'video-len' }, 'до 60 с')));
  }
  poster();
  return box;
}

function player(e) {
  if (!navigator.onLine) { toast('Відео недоступне без інтернету'); return; }
  track('video_opened', { ex: e.id });
  const frame = h('iframe', { class: 'player-frame', src: `https://www.youtube-nocookie.com/embed/${e.video}?autoplay=1&playsinline=1&rel=0&modestbranding=1`,
    title: e.name, allow: 'autoplay; encrypted-media; picture-in-picture', allowfullscreen: true, referrerpolicy: 'strict-origin-when-cross-origin' });
  let close;
  close = sheet(h('div', { class: 'sheet-body player' },
    h('div', { class: 'player-head' }, h('h2', { class: 'sheet-title' }, e.name),
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Закрити відео', onclick: () => close() }, icon('close'))),
    h('div', { class: 'player-box' }, frame),
    h('ol', { class: 'cues cues-compact' }, e.cues.map(c => h('li', {}, c)))), { label: `Відео: ${e.name}` });
}

function exercise(i) {
  const w = s.active;
  if (!w || !w.exercises[i]) return go('#/workout');
  const x = w.exercises[i];
  const e = exById(x.id);
  const errorAt = s.ui?.errorAt; if (s.ui) delete s.ui;
  const color = dayColor(w.dayType);
  const persist = () => save();

  const bar = h('div', { class: 'ex-bar' }, barbell(x.sets, x.log.filter(l => l.done).length, color));
  const refreshBar = () => bar.replaceChildren(barbell(x.sets, x.log.filter(l => l.done).length, color));
  const timed = TIMED[x.id] != null;
  const WEIGHT_ERR = 'Вага має бути числом від 0 до 300 кг';

  const inputs = [];
  const rows = x.log.map((l, j) => {
    const invalid = errorAt && errorAt[1] === j;
    const err = h('p', { class: 'field-error set-error', id: `err-${j}`, role: 'alert' }, invalid ? WEIGHT_ERR : '');
    const setErr = on => { wIn?.classList.toggle('invalid', on); wIn?.setAttribute('aria-invalid', String(on)); err.textContent = on ? WEIGHT_ERR : ''; };
    const wIn = e.bw ? null : h('input', { class: 'input input-num' + (invalid ? ' invalid' : ''), id: `w-${j}`, name: `weight-${j}`, inputmode: 'decimal', autocomplete: 'off',
      value: l.w, 'aria-label': `Вага, підхід ${j + 1}, кг`, 'aria-invalid': invalid ? 'true' : null, 'aria-describedby': `err-${j}`,
      oninput: ev => {
        const prev = l.w; l.w = ev.target.value; setErr(false);
        // Carry the new weight to later sets that still hold the old value.
        x.log.forEach((k, m) => { if (m > j && !k.done && (k.w === '' || k.w === prev)) { k.w = l.w; inputs[m].value = l.w; } });
        persist();
      } });
    inputs[j] = wIn;
    const rIn = h('input', { class: 'input input-num', id: `r-${j}`, name: `reps-${j}`, inputmode: 'numeric', autocomplete: 'off', value: l.r,
      'aria-label': timed ? `Секунди, підхід ${j + 1}` : `Повторення, підхід ${j + 1}`, oninput: ev => { l.r = ev.target.value; persist(); } });
    const check = h('button', { type: 'button', class: 'set-check' + (l.done ? ' on' : ''), 'aria-pressed': String(l.done), 'aria-label': `Підхід ${j + 1} виконано`,
      onclick: () => {
        if (!l.done && !e.bw) {
          // An empty set repeats the previous one.
          if (String(l.w).trim() === '' && j > 0 && x.log[j - 1].w !== '') { l.w = x.log[j - 1].w; wIn.value = l.w; }
          if (Number.isNaN(parseWeight(l.w))) { setErr(true); wIn.focus(); track('validation_error', { field: 'weight' }); return; }
        }
        if (e.bw) l.w = '0';
        l.done = !l.done; check.classList.toggle('on', l.done); check.setAttribute('aria-pressed', String(l.done));
        row.classList.toggle('done', l.done); persist(); refreshBar();
        if (document.activeElement && document.activeElement.blur && document.activeElement.tagName === 'INPUT') document.activeElement.blur();
        if (l.done && navigator.vibrate) navigator.vibrate(12);
      } }, icon('check', 22));
    const row = h('div', { class: 'set-row' + (l.done ? ' done' : '') },
      h('span', { class: 'set-num' }, String(j + 1)),
      e.bw ? h('span', { class: 'set-bw' }, 'Власна вага') : h('label', { class: 'set-field' }, wIn, h('span', { class: 'set-unit' }, 'кг')),
      h('label', { class: 'set-field' }, rIn, h('span', { class: 'set-unit' }, timed ? 'с' : 'повт.')),
      check);
    return h('div', {}, row, err);
  });

  const quickSwap = () => {
    let close;
    const choose = reason => {
      close();
      const ctx = ctxFor(w.where);
      const alt = swapCandidate(x, w, ctx);
      if (!alt) {
        track('swap_none', { wid: w.wid, slot: i, from: x.id });
        const msg = w.where === 'home' ? 'Немає альтернативи для цього м’яза вдома. Пропустити?' : 'Немає альтернативи для цього м’яза. Пропустити?';
        confirmSheet({ title: msg, ok: 'Пропустити', cancel: 'Залишити вправу' }).then(ok => {
          if (!ok) return;
          x.skipped = true; save();
          track('swap_skipped', { wid: w.wid, slot: i, ex: x.id });
          go('#/workout');
        });
        return;
      }
      const from = x.id;
      const history = [...x.history, from];
      const now = new Date().toISOString();
      if (reason === 'pain') s.painful[from] = now;
      if (reason === 'dislike') (s.disliked ||= {})[from] = now;
      Object.assign(x, slotFor(alt.id, x.muscle, x.sets, x.reps), { history, swappedFrom: history[0], swapReason: reason });
      save();
      track('swap', { wid: w.wid, slot: i, from, to: alt.id, reason, attempt: history.length });
      lastHash = null; route();
    };
    close = sheet(h('div', { class: 'sheet-body' },
      h('h2', { class: 'sheet-title' }, 'Чому замінюємо?'),
      h('p', { class: 'sheet-text' }, `Буде інша вправа на ${MUSCLE[x.muscle].toLowerCase()} з тими ж ${x.sets}×${x.reps}.`),
      h('div', { class: 'reason-list' }, SWAP_REASONS.map(r => h('button', { type: 'button', class: 'reason', onclick: () => choose(r.id) }, r.label))),
      h('button', { type: 'button', class: 'btn btn-quiet', onclick: () => close() }, 'Скасувати')),
      { label: 'Швидка заміна' });
  };

  const painBtn = h('button', { type: 'button', class: 'toggle' + (x.pain ? ' on' : ''), 'aria-pressed': String(x.pain),
    onclick: () => { x.pain = !x.pain; painBtn.classList.toggle('on', x.pain); painBtn.setAttribute('aria-pressed', String(x.pain)); save(); } },
    h('span', { class: 'toggle-dot', 'aria-hidden': 'true' }), 'Болить під час вправи');

  const skip = async () => {
    if (x.skipped) { x.skipped = false; save(); route(); return; }
    x.skipped = true; save();
    track('exercise_skipped', { wid: w.wid, slot: i, ex: x.id });
    go(i + 1 < w.exercises.length ? `#/ex/${i + 1}` : '#/workout');
  };

  const reasonText = { pain: 'бо боліла', busy: 'тренажер був зайнятий', no_equipment: 'не було обладнання', dislike: 'на твоє прохання' };
  const nextHref = i + 1 < w.exercises.length ? `#/ex/${i + 1}` : '#/workout';
  return screen({
    title: `Вправа ${i + 1} з ${w.exercises.length}`, back: '#/workout', className: `exercise c-${color}`,
    body: [
      h('div', { class: 'ex-head' },
        h('p', { class: 'ex-muscle' }, `${MUSCLE[x.muscle]}, ${EQUIP[e.equip].toLowerCase()}`),
        h('h2', { class: 'ex-title' }, e.name),
        x.swappedFrom && h('p', { class: 'ex-swapped' }, `Замість «${exById(x.swappedFrom).name}»${x.swapReason ? ', ' + reasonText[x.swapReason] : ''}`),
        !x.skipped && h('button', { type: 'button', class: 'btn btn-secondary btn-swap', onclick: quickSwap }, icon('swap', 20), 'Швидка заміна')),
      videoBlock(e),
      h('section', { 'aria-labelledby': 'cues-title' }, h('h3', { class: 'section-title', id: 'cues-title' }, 'Головне в техніці'),
        h('ol', { class: 'cues' }, e.cues.map(c => h('li', {}, c)))),
      x.skipped
        ? h('div', { class: 'callout' }, icon('skip', 20), h('p', {}, 'Вправу пропущено. Вона збережеться в історії з позначкою «Пропущено».'))
        : h('section', { 'aria-labelledby': 'sets-title' },
          h('div', { class: 'sets-head' }, h('h3', { class: 'section-title', id: 'sets-title' }, `${x.sets} ${plural(x.sets, ['підхід', 'підходи', 'підходів'])} по ${x.reps}${timed ? ' с' : ''}`),
            x.prefill != null && !e.bw ? h('span', { class: 'memory-chip' }, `Минулого разу ${fmtKg(x.prefill)} кг`) : null),
          bar, h('div', { class: 'sets' }, rows), painBtn),
      h('div', { class: 'ex-actions' },
        h('button', { type: 'button', class: 'btn btn-quiet', onclick: skip }, x.skipped ? 'Повернути вправу' : 'Пропустити вправу')),
    ],
    footer: h('a', { class: 'btn btn-primary btn-lg', href: nextHref }, i + 1 < w.exercises.length ? 'Наступна вправа' : 'До списку вправ'),
  });
}

// ---------- done ----------

function doneScreen(wid) {
  const rec = s.history.find(r => r.wid === wid);
  if (!rec) return go('#/today');
  const done = rec.exercises.filter(x => !x.skipped);
  const volume = done.reduce((a, x) => a + x.sets.reduce((b, st) => b + st.w * st.r, 0), 0);
  const sets = done.reduce((a, x) => a + x.sets.length, 0);
  const remembered = done.filter(x => x.sets.length && x.sets[x.sets.length - 1].w > 0);
  const planned = rec.planned || sets;
  const plates = Math.min(planned, 6);
  const color = dayColor(rec.dayType);

  const rate = h('div', { class: 'rate', role: 'radiogroup', 'aria-labelledby': 'rate-label' },
    [1, 2, 3, 4, 5].map(v => h('button', { type: 'button', class: 'rate-btn' + (rec.fit === v ? ' on' : ''), role: 'radio', 'aria-checked': String(rec.fit === v),
      'aria-label': `${v} з 5`, onclick: () => {
        const first = rec.fit == null; rec.fit = v; save();
        track('fit_rating', { wid, score: v, first });
        route();
      } }, h('span', { class: 'num' }, String(v)))));

  return screen({
    className: 'done',
    body: [
      h('div', { class: `done-hero c-${color}` },
        barbell(plates, Math.round((sets / Math.max(planned, 1)) * plates), color),
        h('h1', { class: 'done-title' }, 'Тренування збережено'),
        h('p', { class: 'done-sub' }, `${dayLabel(rec.dayType)}, ${fmtDate(rec.date)}`),
        h('p', { class: 'done-line' }, h('span', { class: 'num' }, `${sets} з ${planned}`), ` ${plural(planned, ['підходу', 'підходів', 'підходів'])}`,
          volume > 0 ? [', ', h('span', { class: 'num' }, fmtKg(Math.round(volume))), ' кг загалом'] : '')),
      remembered.length > 0 && h('section', { class: 'card' },
        h('h3', { class: 'card-title' }, 'Збережено на наступний раз'),
        h('ul', { class: 'mem-list' }, remembered.map(x => h('li', {}, h('span', { class: 'min0' }, x.name), h('span', { class: 'num' }, `${fmtKg(x.sets[x.sets.length - 1].w)} кг`))))),
      h('section', { class: 'card' },
        h('h3', { class: 'card-title', id: 'rate-label' }, 'Наскільки тренування тобі підійшло?'),
        rate, h('div', { class: 'rate-scale', 'aria-hidden': 'true' }, h('span', {}, 'Зовсім ні'), h('span', {}, 'Ідеально'))),
    ],
    footer: h('a', { class: 'btn btn-primary btn-lg', href: '#/today' }, 'Готово'),
  });
}

// ---------- history ----------

function historyList() {
  const items = [...s.history].reverse();
  if (!items.length) {
    return screen({ tabs: 'history', title: 'Історія', body: h('div', { class: 'empty' },
      barbell(4, 0, 'pull'),
      h('h2', { class: 'empty-title' }, 'Тут з’являться твої тренування'),
      h('p', { class: 'muted' }, 'Кожне збережене тренування, з вагами, болем і замінами.'),
      h('a', { class: 'btn btn-primary', href: '#/checkin' }, 'Почати перше тренування')) });
  }
  return screen({
    tabs: 'history', title: 'Історія',
    body: h('ol', { class: 'hist' }, items.map(r => {
      const done = r.exercises.filter(x => !x.skipped).length;
      const skipped = r.exercises.length - done;
      const pain = r.exercises.some(x => x.pain);
      return h('li', {}, h('a', { class: 'hist-row', href: `#/history/${r.wid}` },
        plate(r.dayType, 'sm'),
        h('span', { class: 'min0 grow' },
          h('span', { class: 'hist-title' }, dayLabel(r.dayType)),
          h('span', { class: 'hist-sub' }, fmtDate(r.date, { weekday: 'short', day: 'numeric', month: 'long' }), `, ${done} ${plural(done, ['вправа', 'вправи', 'вправ'])}`,
            skipped > 0 && h('span', { class: 'tag' }, `Пропущено ${skipped}`), pain && h('span', { class: 'tag tag-pain' }, 'Біль'))),
        icon('chevron', 20)));
    })),
  });
}

function historyDetail(wid) {
  const r = s.history.find(x => x.wid === wid);
  if (!r) return go('#/history');
  return screen({
    title: fmtDate(r.date), back: '#/history', className: 'hist-detail',
    body: [
      h('div', { class: 'detail-head' }, plate(r.dayType, 'lg'), h('div', {},
        h('h2', { class: 'next-title' }, dayLabel(r.dayType)),
        h('p', { class: 'muted' }, fmtDate(r.date, { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })))),
      r.checkin && h('p', { class: 'muted' }, `Перед тренуванням: сон ${r.checkin.sleep != null ? r.checkin.sleep + ' год' : 'не вказано'}, енергія ${r.checkin.energy} з 5.`),
      (r.notes || []).map(n => h('p', { class: 'note' }, icon('moon', 18), n)),
      h('ol', { class: 'detail-list' }, r.exercises.map(x => h('li', { class: 'detail-ex' + (x.skipped ? ' skipped' : '') },
        h('div', { class: 'detail-ex-head' }, h('span', { class: 'detail-ex-name min0' }, x.name),
          x.skipped && h('span', { class: 'tag' }, 'Пропущено'), x.pain && h('span', { class: 'tag tag-pain' }, 'Біль'), x.swappedFrom && h('span', { class: 'tag' }, 'Замінено')),
        !x.skipped && h('p', { class: 'detail-sets num' }, x.sets.map(st => `${fmtKg(st.w)} кг × ${st.r}`).join(',  '))))),
      r.fit && h('p', { class: 'muted' }, `Оцінка тренування: ${r.fit} з 5`),
    ],
  });
}

// ---------- profile ----------

function profile() {
  const sp = currentSplit();
  const removed = [...Object.keys(s.painful).map(id => [id, 'painful', 'Боліла']), ...Object.keys(s.disliked || {}).map(id => [id, 'disliked', 'Не хочу'])]
    .filter(([id]) => exById(id));
  const daysStepper = h('div', { class: 'stepper' },
    h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Менше днів', disabled: s.settings.days <= 1, onclick: () => changeDays(-1) }, icon('minus')),
    h('span', { class: 'stepper-val', 'aria-live': 'polite' }, h('span', { class: 'num' }, String(s.settings.days)), ` ${plural(s.settings.days, ['день', 'дні', 'днів'])}`),
    h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Більше днів', disabled: s.settings.days >= 6, onclick: () => changeDays(1) }, icon('plus')));
  const fits = splitFits(sp, s.settings.days);
  const code = `${s.uid}-${s.secret}`;
  const refLink = `${location.origin}${location.pathname}?ref=${s.uid}`;

  return screen({
    tabs: 'profile', title: 'Профіль',
    body: [
      h('div', { class: 'profile-head' },
        h('span', { class: 'avatar', 'aria-hidden': 'true' }, (s.nick || 'S').slice(0, 1).toUpperCase()),
        h('div', { class: 'min0' }, h('h2', { class: 'profile-name' }, s.nick || 'Без нікнейму'),
          h('p', { class: 'muted' }, `Мета: ${GOALS.find(g => g.id === s.profile.goal).label.toLowerCase()}`))),
      h('section', { class: 'group' }, h('h3', { class: 'group-title' }, 'Графік'),
        h('div', { class: 'row' }, h('span', {}, 'Днів на тиждень'), daysStepper),
        h('a', { class: 'row row-link', href: '#/splits' }, h('span', { class: 'min0' }, h('span', { class: 'row-label' }, 'Спліт'), h('span', { class: 'row-value' }, sp.name)), icon('chevron', 20)),
        !fits && h('p', { class: 'help pad' }, `Цей спліт має ${sp.days.length} ${plural(sp.days.length, ['день', 'дні', 'днів'])} у циклі, а ти тренуєшся ${s.settings.days}. Дні просто йтимуть по колу. Можна обрати інший спліт.`)),
      h('section', { class: 'group' }, h('h3', { class: 'group-title' }, 'Прибрані з плану'),
        removed.length
          ? removed.map(([id, key, why]) => h('div', { class: 'row' }, h('span', { class: 'min0' }, h('span', { class: 'row-value' }, exById(id).name), h('span', { class: 'row-label' }, why)),
            h('button', { type: 'button', class: 'btn btn-small', onclick: () => {
              delete s[key][id]; save(); track('settings_changed', { field: key + '_restore', from: id, to: null }); route(); toast('Вправа знову в плані');
            } }, 'Повернути')))
          : h('p', { class: 'help pad' }, 'Вправи, які боліли або які ти прибираєш з причиною «Не хочу цю вправу», більше не з’являться в плані. Тут їх можна повернути.')),
      h('section', { class: 'group' }, h('h3', { class: 'group-title' }, 'Поділитися зі знайомими'),
        h('p', { class: 'help pad' }, 'Кожен отримає власний план. Твоє посилання допоможе нам порахувати рекомендації.'),
        h('div', { class: 'pad' }, h('button', { type: 'button', class: 'btn btn-secondary', onclick: () => invite(refLink) }, icon('share', 20), 'Поділитися посиланням'))),
      h('section', { class: 'group' }, h('h3', { class: 'group-title' }, 'Дані'),
        h('div', { class: 'row' }, h('span', { class: 'min0' }, h('span', { class: 'row-label' }, 'Код тестувальника'), h('span', { class: 'row-value num', translate: 'no' }, s.uid))),
        CONFIG.endpoint && h('div', { class: 'row' }, h('span', { class: 'min0' }, h('span', { class: 'row-label' }, 'Код відновлення'), h('span', { class: 'row-value num code', translate: 'no' }, code)),
          h('button', { type: 'button', class: 'btn btn-small', onclick: () => copy(code) }, 'Копіювати')),
        h('div', { class: 'row' }, h('span', {}, 'Тема'), themeSeg()),
        h('div', { class: 'pad' }, h('button', { type: 'button', class: 'btn btn-quiet', onclick: exportData }, 'Завантажити мої дані')),
        h('p', { class: 'help pad' }, 'Ми збираємо дані про тренування й самопочуття під кодом тестувальника й нікнеймом, без пошти й телефону. ',
          h('button', { type: 'button', class: 'link-btn', onclick: privacySheet }, 'Детальніше')),
        h('div', { class: 'pad' }, h('button', { type: 'button', class: 'btn btn-quiet btn-danger-text', onclick: startOver }, 'Почати спочатку'))),
      !isStandalone() && h('p', { class: 'help pad' }, h('a', { href: '#/install' }, 'Як встановити на головний екран')),
      h('p', { class: 'fine' }, `Spotter ${CONFIG.appVersion}, команда 6, KSE`),
    ],
  });
}

function changeDays(d) {
  const from = s.settings.days;
  const to = Math.min(6, Math.max(1, from + d));
  if (to === from) return;
  s.settings.days = to; save();
  track('settings_changed', { field: 'days', from, to });
  route();
}

function themeSeg() {
  const opts = [['system', 'Як у системі'], ['light', 'Світла'], ['dark', 'Темна']];
  return h('select', { class: 'select', 'aria-label': 'Тема', onchange: e => { s.theme = e.target.value; save(); applyTheme(); } },
    opts.map(([v, l]) => h('option', { value: v, selected: s.theme === v }, l)));
}

async function invite(link) {
  const text = 'Я тренуюся зі Spotter: план, який пам’ятає ваги й підлаштовується під самопочуття. Спробуй:';
  try {
    if (navigator.share) { await navigator.share({ title: 'Spotter', text, url: link }); track('invite_shared', { method: 'share' }); return; }
  } catch (err) { if (err && err.name === 'AbortError') return; }
  copy(link); track('invite_shared', { method: 'copy' });
}

async function copy(text) {
  try { await navigator.clipboard.writeText(text); toast('Скопійовано'); }
  catch { toast(text); }
}

function exportData() {
  const { queue, secret, ...data } = s;
  const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), data, events: queue }, null, 2)], { type: 'application/json' });
  const a = h('a', { href: URL.createObjectURL(blob), download: `spotter-${s.uid}.json` });
  document.body.append(a); a.click(); a.remove();
}

async function startOver() {
  const ok = await confirmSheet({ title: 'Почати спочатку?', text: 'Історія, ваги й план зітруться з цього пристрою. Опитування доведеться пройти знову.', ok: 'Стерти й почати', danger: true });
  if (!ok) return;
  track('reset', {});
  await flush();
  s = reset();
  Object.assign(quiz, { goal: null, level: null, location: null, days: null, injuries: [], nick: '', split: null, _noneTapped: false });
  try { sessionStorage.removeItem(QUIZ_KEY); } catch {}
  go('#/welcome');
}

// ---------- shell ----------

function applyTheme() {
  const t = s.theme || 'system';
  if (t === 'system') document.documentElement.removeAttribute('data-theme');
  else document.documentElement.setAttribute('data-theme', t);
  const dark = t === 'dark' || (t === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.querySelector('meta[name="theme-color"]').setAttribute('content', dark ? '#0E131B' : '#F4F6F8');
}

const ROUTES = [
  [/^#\/?$/, () => go(s.profile ? '#/today' : '#/welcome')],
  [/^#\/welcome$/, () => (s.profile ? go('#/today') : welcome())],
  [/^#\/install$/, install],
  [/^#\/restore$/, restoreScreen],
  [/^#\/quiz\/([1-7])$/, m => quizStep(+m[1])],
  [/^#\/today$/, today, true],
  [/^#\/checkin$/, checkin, true],
  [/^#\/workout$/, workout, true],
  [/^#\/ex\/(\d)$/, m => exercise(+m[1]), true],
  [/^#\/done\/([\w-]+)$/, m => doneScreen(m[1]), true],
  [/^#\/history$/, historyList, true],
  [/^#\/history\/([\w-]+)$/, m => historyDetail(m[1]), true],
  [/^#\/profile$/, profile, true],
  [/^#\/splits$/, () => splitPicker('settings'), true],
];

let lastHash = null;
function route() {
  const hash = location.hash || '#/';
  if (hash !== lastHash) document.getElementById('toast')?.classList.remove('show');
  for (const [re, fn, needsProfile] of ROUTES) {
    const m = hash.match(re);
    if (!m) continue;
    if (needsProfile && !s.profile) return go('#/welcome');
    if (needsProfile && !currentSplit() && !hash.startsWith('#/splits')) return go('#/splits');
    const nodes = fn(m);
    if (!nodes) return; // redirected
    const scrollY = hash === lastHash ? scrollY_() : 0;
    app.replaceChildren(...[nodes].flat().filter(Boolean));
    window.scrollTo(0, scrollY);
    if (hash !== lastHash) document.getElementById('main')?.focus({ preventScroll: true });
    lastHash = hash;
    return;
  }
  go('#/');
}
const scrollY_ = () => window.scrollY;

function boot() {
  applyTheme();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
  const params = new URLSearchParams(location.search);
  const ref = params.get('ref');
  if (ref && /^SP-[0-9A-Z]{4,8}$/.test(ref) && !s.profile && !s.ref) { s.ref = ref; save(); }
  track('app_open', { standalone: isStandalone(), ref: s.ref || undefined, ios: isIOS() });
  addEventListener('hashchange', route);
  addEventListener('pagehide', beacon);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') beacon(); });
  route();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
}

boot();
