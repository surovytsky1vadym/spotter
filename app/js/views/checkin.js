// Check-in (A4 S2): sleep, energy (required), where (if both), pain per exercise.
import { h } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { button, segmented, fieldError, muscleTile, cover } from '../ui/components.js';
import { go, refresh } from '../core/router.js';
import { load } from '../core/state.js';
import { track } from '../core/events.js';
import { fmtKg } from '../core/format.js';
import { haptic, animate, EASE } from '../core/motion.js';
import { ENERGY } from '../data/labels.js';
import { exById, exName, dayTitle, dayColor, checkinRules } from '../domain/plan.js';
import { planPreview, defaultWhere, trainingLocation, startWorkout } from '../core/session.js';

const ci = { sleep: null, energy: null, pains: [], where: null, error: null };
const SLEEP_MIN = 4, SLEEP_MAX = 10;
const sleepText = v => (v == null ? '7,5' : v <= SLEEP_MIN ? `≤${SLEEP_MIN}` : v >= SLEEP_MAX ? `${SLEEP_MAX}+` : fmtKg(v));

export function checkinView() {
  const s = load();
  if (s.active) { go('#/workout', { replace: true }); return null; }
  if (!ci.where) ci.where = defaultWhere();
  const { dayType, exercises, variant } = planPreview(ci.where);
  ci.pains = ci.pains.filter(id => exercises.some(x => x.id === id));
  const fam = dayColor(dayType);

  // --- sleep slider ---
  const big = h('span', { class: 'display ci-big num' }, sleepText(ci.sleep));
  const unit = h('span', { class: 'ci-unit' }, 'год');
  const sleepNote = h('p', { class: 'ci-note' }, '');
  const range = h('input', { type: 'range', class: 'ci-range', id: 'sleep', min: SLEEP_MIN, max: SLEEP_MAX, step: 0.5,
    value: ci.sleep ?? 7.5, 'aria-label': 'Скільки годин сну', 'aria-valuetext': ci.sleep == null ? 'не вказано' : `${sleepText(ci.sleep)} год` });
  const paintRange = () => {
    const v = ci.sleep ?? 7.5;
    range.style.setProperty('--p', `${((v - SLEEP_MIN) / (SLEEP_MAX - SLEEP_MIN)) * 100}%`);
    range.classList.toggle('untouched', ci.sleep == null);
    big.textContent = sleepText(ci.sleep);
    big.classList.toggle('ghost', ci.sleep == null);
    sleepNote.textContent = ci.sleep == null ? 'Посунь повзунок' : ci.sleep < 5 ? 'Мало сну — сьогодні по 3 підходи замість 4' : ci.sleep >= 7 ? 'Добре відновився' : 'Нормально';
    sleepNote.classList.toggle('warn', ci.sleep != null && ci.sleep < 5);
  };
  let lastInt = null;
  range.addEventListener('input', () => {
    ci.sleep = Number(range.value);
    range.setAttribute('aria-valuetext', `${sleepText(ci.sleep)} год`);
    if (Math.floor(ci.sleep) !== lastInt) { lastInt = Math.floor(ci.sleep); haptic(4); }
    paintRange();
  });
  paintRange();
  const ticks = h('div', { class: 'ci-ticks', 'aria-hidden': 'true' },
    Array.from({ length: SLEEP_MAX - SLEEP_MIN + 1 }, (_, k) => h('span', {}, k === 0 ? `≤${SLEEP_MIN}` : k === SLEEP_MAX - SLEEP_MIN ? `${SLEEP_MAX}+` : String(SLEEP_MIN + k))));

  // --- energy ---
  const energyLabel = h('p', { class: 'ci-energy-label' }, ci.energy ? ENERGY[ci.energy - 1] : 'Обери від 1 до 5');
  const err = fieldError('energy-error', ci.error || '');
  const ebtns = [1, 2, 3, 4, 5].map(v => h('button', { type: 'button', class: `energy-btn e${v}`, role: 'radio', 'aria-checked': String(ci.energy === v),
    'aria-label': `${v} з 5, ${ENERGY[v - 1].toLowerCase()}`,
    onclick: () => {
      ci.energy = v; ci.error = null; err.textContent = ''; haptic(8);
      ebtns.forEach((b, k) => b.setAttribute('aria-checked', String(k + 1 === v)));
      energyLabel.textContent = ENERGY[v - 1];
      energyField.classList.remove('has-error');
      energyNote.textContent = v <= 2 ? 'Сьогодні по 3 підходи замість 4, вага та сама' : '';
    } },
  h('span', { class: 'display num' }, String(v)), h('span', { class: 'energy-bars', 'aria-hidden': 'true' }, Array.from({ length: v }, () => h('i')))));
  const energyNote = h('p', { class: 'ci-note warn' }, ci.energy && ci.energy <= 2 ? 'Сьогодні по 3 підходи замість 4, вага та сама' : '');
  const energyField = h('section', { class: 'ci-card card' + (ci.error ? ' has-error' : ''), 'aria-labelledby': 'energy-label' },
    h('div', { class: 'ci-head' }, h('span', { class: 'ci-ic c-energy' }, icon('bolt', 18)), h('h2', { class: 'ci-q', id: 'energy-label' }, 'Скільки енергії?')),
    h('div', { class: 'energy', role: 'radiogroup', 'aria-labelledby': 'energy-label', 'aria-describedby': 'energy-error' }, ebtns),
    energyLabel, energyNote, err);

  // --- where ---
  const where = trainingLocation() === 'both' && h('section', { class: 'ci-card card', 'aria-labelledby': 'where-label' },
    h('div', { class: 'ci-head' }, h('span', { class: 'ci-ic' }, icon('location', 18)), h('h2', { class: 'ci-q', id: 'where-label' }, 'Де тренуєшся сьогодні?')),
    segmented({ options: [{ id: 'gym', label: 'У залі' }, { id: 'home', label: 'Вдома' }], value: ci.where, size: 'lg', label: 'Де тренуєшся сьогодні?',
      onChange: v => { ci.where = v; setTimeout(refresh, 220); } }));

  // --- pain ---
  const pains = h('section', { class: 'ci-card card', 'aria-labelledby': 'pain-label' },
    h('div', { class: 'ci-head' }, h('span', { class: 'ci-ic c-pain' }, icon('pain', 18)), h('h2', { class: 'ci-q', id: 'pain-label' }, 'Щось болить у цих вправах?')),
    h('p', { class: 'help' }, 'Познач, і ми замінимо вправу іншою на той самий м’яз.'),
    h('ul', { class: 'pain-list', role: 'group', 'aria-labelledby': 'pain-label' }, exercises.map(x => {
      const e = exById(x.id);
      const btn = h('button', { type: 'button', class: 'pain-item', role: 'checkbox', 'aria-checked': String(ci.pains.includes(x.id)),
        onclick: () => {
          const on = ci.pains.includes(x.id);
          ci.pains = on ? ci.pains.filter(p => p !== x.id) : [...ci.pains, x.id];
          btn.setAttribute('aria-checked', String(!on)); haptic(6);
        } },
      muscleTile(e, 40, { cls: 'pain-thumb' }),
      h('span', { class: 'min0 grow pain-name' }, exName(e)),
      h('span', { class: 'pain-tag' }, icon('pain', 14), 'Болить'));
      return h('li', {}, btn);
    })));

  const start = () => {
    if (ci.energy == null) {
      ci.error = 'Оціни енергію від 1 до 5';
      err.textContent = ci.error;
      energyField.classList.add('has-error');
      track('checkin_blocked', { reason: 'energy_missing' });
      haptic([20, 40, 20]);
      energyField.scrollIntoView({ block: 'center', behavior: 'smooth' });
      animate(energyField, [{ transform: 'translateX(0)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(7px)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(0)' }], { duration: 380, easing: 'ease-out', fill: 'none' });
      return;
    }
    startWorkout({ sleep: ci.sleep, energy: ci.energy, pains: [...ci.pains], where: ci.where });
    Object.assign(ci, { sleep: null, energy: null, pains: [], where: null, error: null });
    go('#/workout', { dir: 'push', replace: true });
  };

  const node = h('div', { class: `checkin c-${fam}` },
    h('div', { class: 'ci-hero' },
      cover({ key: `day:${dayType}`, family: fam, scrim: 'full', vt: 'hero-cover' }),
      h('div', { class: 'ci-top' },
        h('button', { class: 'icon-btn icon-btn-glass', type: 'button', 'aria-label': 'Закрити', onclick: () => go('#/home', { dir: 'down', replace: true }) }, icon('close', 20))),
      h('div', { class: 'ci-hero-body' },
        h('p', { class: 'kicker kicker-light' }, `${dayTitle(dayType, variant)} · ${exercises.length} вправ`),
        h('h1', { class: 'ci-title' }, 'Як ти сьогодні?'),
        h('p', { class: 'ci-sub' }, 'Три питання — і план підлаштується під тебе.'))),
    h('div', { class: 'page ci-page' },
      where,
      h('section', { class: 'ci-card card', 'aria-labelledby': 'sleep-label' },
        h('div', { class: 'ci-head' }, h('span', { class: 'ci-ic c-sleep' }, icon('moon', 18)), h('h2', { class: 'ci-q', id: 'sleep-label' }, 'Скільки годин сну?')),
        h('div', { class: 'ci-readout' }, big, unit),
        range, ticks, sleepNote),
      energyField,
      pains));
  return {
    title: 'Як ти сьогодні?', chrome: 'none', className: 'full-bleed view-checkin', node,
    footer: button('Почати тренування', { size: 'lg', onClick: start }),
  };
}

export { checkinRules, EASE };
