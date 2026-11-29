// Onboarding: photo carousel + consent, install guide, restore.
import { h } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { cover, sheet, sheetHead, toast, button, navHeader, fieldError } from '../ui/components.js';
import { go } from '../core/router.js';
import { track, restore } from '../core/events.js';
import { replace } from '../core/state.js';
import { isIOS, isStandalone } from '../core/format.js';
import { reduced, animate, EASE } from '../core/motion.js';
import { CONFIG } from '../core/config.js';
import { PRIVACY } from '../data/labels.js';
import { DAY_TYPES } from '../data/splits.js';
import { sanitize } from '../core/session.js';

const SLIDES = [
  { kicker: 'Пам’ять', title: ['План, який', 'пам’ятає тебе'], text: 'Ваги з минулого разу вже стоять у плані. Продовжуй з того місця, де зупинилися минулого разу.' },
  { kicker: 'Самопочуття', title: ['Слухає', 'твоє тіло'], text: 'Сон і енергія перед кожним тренуванням. Мало сил — менше підходів, та сама вага.' },
  { kicker: 'Заміна', title: ['Болить?', 'Замінимо'], text: 'Інша вправа на той самий м’яз за два дотики. Те, що болить, не повернеться в план.' },
];

export function privacySheet() {
  let close;
  close = sheet(h('div', { class: 'sheet-body' },
    sheetHead('Які дані ми збираємо', { close: () => close() }),
    h('div', { class: 'privacy-points' },
      point('lock', 'Без імені, пошти й телефону', 'Лише випадковий код SP-XXXX і нікнейм, який ти обираєш.'),
      point('heart', 'Травми й біль — це дані про здоров’я', 'Обробляємо їх тільки для курсового дослідження KSE.'),
      point('play', 'Відео з YouTube', 'Прев’ю й відео вантажаться з YouTube, тож Google бачить твою IP-адресу.')),
    h('p', { class: 'sheet-text' }, PRIVACY),
    button('Зрозуміло', { size: 'lg', onClick: () => close(), attrs: { autofocus: true } })), { label: 'Які дані ми збираємо', detent: 'large' });
}
const point = (ic, title, text) => h('div', { class: 'privacy-point' }, h('span', { class: 'pp-ic' }, icon(ic, 20)),
  h('div', { class: 'min0' }, h('p', { class: 'pp-title' }, title), h('p', { class: 'pp-text' }, text)));

export function welcomeView() {
  let i = 0, timer = null, x0 = null, dx = 0;
  const slides = SLIDES.map((sl, n) => h('div', { class: 'onb-slide' + (n === 0 ? ' active' : ''), 'aria-hidden': n === 0 ? 'false' : 'true' },
    cover({ key: `onb:${n + 1}`, kenBurns: true, scrim: 'full', family: ['push', 'pull', 'legs'][n] })));
  const texts = SLIDES.map((sl, n) => h('div', { class: 'onb-copy' + (n === 0 ? ' active' : ''), 'aria-hidden': n === 0 ? 'false' : 'true' },
    h('p', { class: 'kicker onb-kicker' }, sl.kicker),
    h('h1', { class: 'display onb-title' }, sl.title[0], h('br'), sl.title[1]),
    h('p', { class: 'onb-text' }, sl.text)));
  const bars = SLIDES.map(() => h('span', { class: 'onb-bar' }, h('span', { class: 'onb-bar-fill' })));
  const show = n => {
    i = (n + SLIDES.length) % SLIDES.length;
    slides.forEach((el, k) => { el.classList.toggle('active', k === i); el.setAttribute('aria-hidden', String(k !== i)); });
    texts.forEach((el, k) => { el.classList.toggle('active', k === i); el.setAttribute('aria-hidden', String(k !== i)); });
    bars.forEach((b, k) => { b.classList.toggle('done', k < i); b.classList.toggle('now', k === i); });
    bars.forEach(b => b.firstChild.getAnimations().forEach(a => a.cancel()));
    const fill = bars[i].firstChild;
    if (!reduced()) animate(fill, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 5000, easing: 'linear', fill: 'forwards', force: true });
    clearTimeout(timer);
    timer = setTimeout(() => show(i + 1), 5000);
  };
  const stage = h('div', { class: 'onb-stage' }, slides);
  stage.addEventListener('pointerdown', e => { x0 = e.clientX; dx = 0; });
  stage.addEventListener('pointermove', e => { if (x0 != null) dx = e.clientX - x0; });
  const endSwipe = () => {
    if (x0 == null) return;
    if (Math.abs(dx) > 40) show(i + (dx < 0 ? 1 : -1));
    else if (Math.abs(dx) < 6) show(i + 1);
    x0 = null;
  };
  stage.addEventListener('pointerup', endSwipe);
  stage.addEventListener('pointercancel', () => { x0 = null; });

  const startHref = isIOS() && !isStandalone() ? '#/install' : '#/quiz/1';
  const node = h('div', { class: 'onb' },
    stage,
    h('div', { class: 'onb-top' },
      h('div', { class: 'onb-bars', 'aria-hidden': 'true' }, bars),
      h('p', { class: 'wordmark', translate: 'no' }, 'Spotter')),
    h('div', { class: 'onb-bottom' },
      h('div', { class: 'onb-copies', 'aria-live': 'polite' }, texts),
      h('div', { class: 'onb-actions' },
        button('Почати', { size: 'lg', cls: 'onb-start', onClick: () => { track('consent_given', {}); go(startHref, { dir: 'push' }); } }),
        h('p', { class: 'onb-consent' }, 'Натискаючи «Почати», ти погоджуєшся, що ми збираємо дані про тренування й самопочуття під випадковим кодом, без пошти й телефону. ',
          h('button', { type: 'button', class: 'link-btn', onclick: privacySheet }, 'Що саме і навіщо')),
        h('button', { type: 'button', class: 'onb-restore', onclick: () => go('#/restore', { dir: 'push' }) }, icon('key', 18), 'У мене є код відновлення'))));
  return {
    title: '', node, chrome: 'none', className: 'full-bleed view-onb',
    onMount: () => show(0),
    onLeave: () => clearTimeout(timer),
  };
}

export function installView() {
  const step = (n, ic, title, text) => h('li', { class: 'install-step' },
    h('span', { class: 'install-num' }, icon(ic, 22)),
    h('div', { class: 'min0' }, h('p', { class: 'install-title' }, h('span', { class: 'install-n num' }, `${n}`), title), text && h('p', { class: 'install-text' }, text)));
  return {
    title: 'Встановлення', chrome: 'back', className: 'view-install',
    node: h('div', {},
      navHeader({ title: 'На головний екран', back: '#/welcome', kicker: 'Крок 0' }),
      h('div', { class: 'page' },
        h('p', { class: 'lead' }, 'Spotter працює як застосунок з головного екрана: дані не зітруться, а тренування відкривається в один дотик.'),
        h('ol', { class: 'install-list' },
          step(1, 'share', 'Натисни «Поділитися»', 'Квадрат зі стрілкою вгору внизу Safari.'),
          step(2, 'plus', 'Обери «На початковий екран»', 'Прогорни список дій, якщо пункту не видно. В англійському iOS — «Add to Home Screen».'),
          step(3, 'barbell', 'Відкрий Spotter з головного екрана', 'Проходь опитування вже там: Safari і застосунок зберігають дані окремо.')),
        h('div', { class: 'callout' }, icon('info', 20), h('p', {}, 'Якщо пройдеш опитування тут, у Safari, після встановлення доведеться почати знову.')))),
    footer: button('Продовжити в браузері', { variant: 'secondary', size: 'lg', onClick: () => go('#/quiz/1', { dir: 'push' }) }),
  };
}

export function restoreView() {
  const err = fieldError('restore-error', '');
  const input = h('input', { class: 'input input-code', id: 'restore-code', name: 'restore', autocomplete: 'off', autocapitalize: 'characters',
    spellcheck: 'false', placeholder: 'SP-4821-ABCD2345', 'aria-describedby': 'restore-help restore-error' });
  const btn = button('Відновити', { size: 'lg', type: 'submit' });
  const submit = async e => {
    e.preventDefault();
    const m = input.value.trim().toUpperCase().match(/^(SP-[0-9A-Z]{4,8})-([0-9A-Z]{8})$/);
    if (!m) { err.textContent = 'Код має вигляд SP-XXXX-XXXXXXXX'; input.classList.add('invalid'); input.focus(); return; }
    btn.disabled = true; btn.querySelector('.btn-label').textContent = 'Відновлюю…';
    try {
      const state = await restore(m[1], m[2]);
      replace(sanitize(state, DAY_TYPES));
      toast('Дані відновлено', { tone: 'ok' });
      go('#/home', { replace: true, dir: 'fade' });
    } catch {
      err.textContent = CONFIG.endpoint ? 'Не вдалося знайти дані за цим кодом. Перевір код і підключення до інтернету.' : 'Сервер відновлення ще не підключено. Спробуй пізніше.';
      btn.disabled = false; btn.querySelector('.btn-label').textContent = 'Відновити';
    }
  };
  return {
    title: 'Відновлення', chrome: 'back',
    node: h('div', {},
      navHeader({ title: 'Відновлення', back: '#/welcome', sub: 'Перенеси свої тренування з іншого пристрою.' }),
      h('form', { class: 'page stack', onsubmit: submit },
        h('label', { class: 'label', for: 'restore-code' }, 'Код відновлення'),
        input,
        h('p', { class: 'help', id: 'restore-help' }, 'Його видно в профілі на старому пристрої, у розділі «Дані».'),
        err, btn)),
  };
}

export { EASE };
