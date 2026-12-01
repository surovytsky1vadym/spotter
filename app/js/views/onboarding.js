// Onboarding: photo carousel + consent, install guide, restore.
import { h } from '../ui/dom.js';
import { icon, brandMark } from '../ui/icons.js';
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
import { installSteps, privacySheet } from './settings.js';

const SLIDES = [
  { kicker: 'Пам’ять', title: ['План, який', 'пам’ятає тебе'], text: 'Ваги з минулого тренування вже в плані. Продовжуй з того самого місця.' },
  { kicker: 'Самопочуття', title: ['Слухає', 'твоє тіло'], text: 'Сон і енергія перед кожним тренуванням. Мало сил — менше підходів, та сама вага.' },
  { kicker: 'Заміна', title: ['Болить?', 'Замінимо'], text: 'Заміна на той самий м’яз за два дотики. Те, що болить, не повернеться в план.' },
];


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
      h('p', { class: 'wordmark', translate: 'no' }, brandMark(26), 'Spotter')),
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
  // One calm card: the tip, one line of why, the steps folded away. «Продовжити тут» is the primary action.
  const steps = h('div', { class: 'install-steps', hidden: true }, installSteps());
  const showBtn = button('Покажи як', { variant: 'secondary', size: 'lg', onClick: () => {
    steps.hidden = !steps.hidden; showBtn.querySelector('.btn-label').textContent = steps.hidden ? 'Покажи як' : 'Сховати кроки';
    if (!steps.hidden) steps.scrollIntoView({ block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' });
  } });
  return {
    title: 'Встановлення', chrome: 'back', className: 'view-install',
    node: h('div', {},
      navHeader({ title: 'Порада: додай Spotter на головний екран', back: '#/welcome' }),
      h('div', { class: 'page install-body' },
        h('span', { class: 'install-tile', 'aria-hidden': 'true' }, brandMark(44)),
        h('p', { class: 'install-lede' }, 'Так тренування відкривається в один дотик, а твої дані точно не зітруться.'),
        steps)),
    footer: h('div', { class: 'install-actions' },
      button('Продовжити тут', { size: 'lg', onClick: () => go('#/quiz/1', { dir: 'push' }) }),
      showBtn,
      h('p', { class: 'install-later' }, 'Можна й пізніше: Профіль → Встановлення')),
  };
}

export function restoreView() {
  const err = fieldError('restore-error', '');
  const input = h('input', { class: 'input input-code', id: 'restore-code', name: 'restore', autocomplete: 'off', autocapitalize: 'characters',
    spellcheck: 'false', placeholder: 'SP-XXXX-XXXXXXXX', 'aria-describedby': 'restore-help restore-error' });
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
