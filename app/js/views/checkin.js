// Check-in (A4 S2): sleep, energy (required), where (if both), pain per exercise.
import { h } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { button, segmented, fieldError, muscleDot, cover, genderPick, sheet } from '../ui/components.js';
import { go, refresh } from '../core/router.js';
import { load, save } from '../core/state.js';
import { track } from '../core/events.js';
import { fmtKg, plural } from '../core/format.js';
import { haptic, animate, EASE } from '../core/motion.js';
import { ENERGY } from '../data/labels.js';
import { needsGender } from '../domain/suggest.js';
import { exById, exName, dayTitle, dayColor, checkinRules } from '../domain/plan.js';
import { planPreview, defaultWhere, trainingLocation, startWorkout, recordPain, returnOffer, takeBack, snoozeReturn } from '../core/session.js';
import { ZONE_NOTE, RETURN_FACTOR, currentZone } from '../domain/pain.js';
import { AREAS } from '../data/labels.js';

// Batch 13: energy starts at 3 («Нормально»): nobody gets a red error for not picking it; sleep stays unanswered until moved (a dash, saved as «не вказано» in the history, counted as a normal night). Batch 20: the screen never shows a number that is not saved.
const DEFAULT_ENERGY = 3;
const ci = { sleep: null, energy: DEFAULT_ENERGY, pains: [], where: null, error: null };
const SLEEP_MIN = 4, SLEEP_MAX = 10;
const sleepText = v => (v == null ? '—' : v <= SLEEP_MIN ? `≤${SLEEP_MIN}` : v >= SLEEP_MAX ? `${SLEEP_MAX}+` : fmtKg(v));

// Engine phase 4b (F10): the first workout starts only after the sex question. It sets the cold-start weights (an unknown sex is the cautious column); «Не вказувати» is an answer.
let genderSheetOpen = false;
function askGender() {
  if (genderSheetOpen) return;
  genderSheetOpen = true;
  let close = null;
  const done = () => { genderSheetOpen = false; const st = load(); (st.dismissed ||= {}).genderAsked = true; save(); close?.(); };
  close = sheet(h('div', { class: 'sheet-body' },
    h('h2', { class: 'sheet-title' }, 'Для першої ваги'),
    h('p', { class: 'sheet-text' }, 'Стартову вагу рахуємо за статтю й рівнем. Якщо не вкажеш, візьмемо обережну: це безпечніше, а після першого підходу ми підлаштуємось.'),
    genderPick({ value: load().profile?.gender, onPick: id => { const st = load(); if (st.profile) { st.profile.gender = id === 'male' || id === 'female' ? id : null; save(); } } }),
    h('div', { class: 'sheet-actions' }, button('Далі', { size: 'lg', onClick: done }))),
  { label: 'Стать для першої ваги', dismissible: false, onClose: () => { genderSheetOpen = false; } });
}

export function checkinView() {
  const s = load();
  if (s.active) { go('#/workout', { replace: true }); return null; }
  if (needsGender(s)) setTimeout(askGender, 0);
  if (!ci.where) ci.where = defaultWhere();
  const { dayType, exercises, variant, gaps } = planPreview(ci.where);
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
    sleepNote.textContent = ci.sleep == null ? 'Не обрано: рахуємо як норму' : ci.sleep < 5 ? 'Мало сну: сьогодні на підхід менше' : ci.sleep >= 7 ? 'Сон у нормі' : 'Нормально';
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
      energyNote.textContent = v <= 2 ? 'Сьогодні на підхід менше, вага та сама' : '';
    } },
  h('span', { class: 'display num' }, String(v))));
  const energyNote = h('p', { class: 'ci-note warn' }, ci.energy && ci.energy <= 2 ? 'Сьогодні на підхід менше, вага та сама' : '');
  const energyField = h('section', { class: 'ci-card card' + (ci.error ? ' has-error' : ''), 'aria-labelledby': 'energy-label' },
    h('div', { class: 'ci-head' }, h('span', { class: 'ci-ic c-energy' }, icon('bolt', 18)), h('h2', { class: 'ci-q', id: 'energy-label' }, 'Скільки сил сьогодні?')),
    h('div', { class: 'energy', role: 'radiogroup', 'aria-labelledby': 'energy-label', 'aria-describedby': 'energy-error' }, ebtns),
    h('p', { class: 'energy-ends', 'aria-hidden': 'true' }, h('span', {}, '1 — без сил'), h('span', {}, '5 — повний бак')),
    energyLabel, energyNote, err);

  // --- where ---
  const where = trainingLocation() === 'both' && h('section', { class: 'ci-card card', 'aria-labelledby': 'where-label' },
    h('div', { class: 'ci-head' }, h('span', { class: 'ci-ic' }, icon('location', 18)), h('h2', { class: 'ci-q', id: 'where-label' }, 'Де тренуєшся сьогодні?')),
    segmented({ options: [{ id: 'gym', label: 'У залі' }, { id: 'home', label: 'Вдома' }], value: ci.where, size: 'lg', label: 'Де тренуєшся сьогодні?',
      onChange: v => { ci.where = v; setTimeout(refresh, 220); } }));

  // --- pain per flagged region (engine phase 1): the level sets the zone, the zone sets what the plan may contain ---
  const LEVELS = [{ id: '0', label: '0', lv: 0 }, { id: '2', label: '1–3', lv: 2 }, { id: '4', label: '4–5', lv: 4 }, { id: '7', label: '6+', lv: 7 }];
  const levelId = lv => (lv == null ? null : lv <= 0 ? '0' : lv <= 3 ? '2' : lv <= 5 ? '4' : '7');
  const regionCards = (s.profile?.injuries || []).map(r => {
    const label = AREAS.find(a => a.id === r)?.label || r;
    const entry = s.model?.pain?.[r];
    const zoneNow = currentZone(entry, Date.now());
    const note = h('p', { class: 'ci-note' + (zoneNow === 'red' ? ' warn' : '') }, ZONE_NOTE[zoneNow]);
    const seg = segmented({ options: LEVELS.map(o => ({ id: o.id, label: o.label })), value: levelId(entry?.level), size: 'lg', label: `Біль: ${label}`,
      onChange: id => {
        const next = recordPain(r, LEVELS.find(o => o.id === id).lv, 'checkin');
        note.textContent = ZONE_NOTE[next.zone]; note.classList.toggle('warn', next.zone === 'red');
        setTimeout(refresh, 260);
      } });
    return h('section', { class: 'ci-card card', 'aria-label': `Біль: ${label}` },
      h('div', { class: 'ci-head' }, h('span', { class: 'ci-ic' }, icon('pain', 18)), h('h2', { class: 'ci-q' }, `${label}: біль зараз, з 10`)),
      seg, note);
  });
  const back = returnOffer(ci.where);
  const backCard = back && h('section', { class: 'ci-card card', 'aria-label': 'Повернути вправу' },
    h('div', { class: 'ci-head' }, h('span', { class: 'ci-ic' }, icon('rotate', 18)), h('h2', { class: 'ci-q' }, 'Повернути вправу?')),
    h('p', { class: 'help' }, `Три тренування без болю (${AREAS.find(a => a.id === back.region)?.label.toLowerCase()}). Повернути «${back.name}»? Перший раз з вагою ${Math.round(RETURN_FACTOR * 100)}% від минулої.`),
    h('div', { class: 'sheet-actions' },
      button('Повернути', { size: 'lg', onClick: () => { takeBack(back.region, back.id); haptic(10); refresh(); } }),
      button('Пізніше', { variant: 'quiet', size: 'lg', onClick: () => { snoozeReturn(back.region); refresh(); } })));
  // What the plan could not keep (said once here and again in the workout notes).
  const gapCard = gaps?.length ? h('section', { class: 'ci-card card', 'aria-label': 'Що не вдалося зберегти' },
    h('div', { class: 'ci-head' }, h('span', { class: 'ci-ic' }, icon('info', 18)), h('h2', { class: 'ci-q' }, 'Що ми змінили')),
    gaps.map(g => h('p', { class: 'help' }, g.why))) : null;

  // --- pain ---
  const pains = h('section', { class: 'ci-card card', 'aria-labelledby': 'pain-label' },
    h('div', { class: 'ci-head' }, h('span', { class: 'ci-ic c-pain' }, icon('pain', 18)), h('h2', { class: 'ci-q', id: 'pain-label' }, 'Щось болить?')),
    h('p', { class: 'help' }, 'Познач вправу, і ми замінимо її на іншу для того самого м’яза.'),
    h('ul', { class: 'pain-list', role: 'group', 'aria-labelledby': 'pain-label' }, exercises.map(x => {
      const e = exById(x.id);
      const btn = h('button', { type: 'button', class: 'pain-item', role: 'checkbox', 'aria-checked': String(ci.pains.includes(x.id)),
        onclick: () => {
          const on = ci.pains.includes(x.id);
          ci.pains = on ? ci.pains.filter(p => p !== x.id) : [...ci.pains, x.id];
          btn.setAttribute('aria-checked', String(!on)); haptic(6);
        } },
      muscleDot(e),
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
    Object.assign(ci, { sleep: null, energy: DEFAULT_ENERGY, pains: [], where: null, error: null });
    go('#/workout', { dir: 'push', replace: true });
  };

  const node = h('div', { class: `checkin c-${fam}` },
    h('div', { class: 'ci-hero' },
      cover({ key: `day:${dayType}`, family: fam, scrim: 'full', vt: 'hero-cover' }),
      h('div', { class: 'ci-top' },
        h('button', { class: 'icon-btn icon-btn-glass', type: 'button', 'aria-label': 'Закрити', onclick: () => go('#/home', { dir: 'down', replace: true }) }, icon('close', 20))),
      h('div', { class: 'ci-hero-body' },
        h('p', { class: 'kicker kicker-light' }, `${dayTitle(dayType, variant)} · ${exercises.length} ${plural(exercises.length, ['вправа', 'вправи', 'вправ'])}`),
        h('h1', { class: 'ci-title' }, 'Як ти сьогодні?'),
        h('p', { class: 'ci-sub' }, 'Три питання, щоб підлаштувати план.'))),
    h('div', { class: 'page ci-page' },
      where,
      h('section', { class: 'ci-card card', 'aria-labelledby': 'sleep-label' },
        h('div', { class: 'ci-head' }, h('span', { class: 'ci-ic c-sleep' }, icon('moon', 18)), h('h2', { class: 'ci-q', id: 'sleep-label' }, 'Скільки спав(ла)?')),
        h('div', { class: 'ci-readout' }, big, unit),
        range, ticks, sleepNote),
      energyField,
      ...regionCards, backCard, gapCard,
      pains));
  return {
    title: 'Як ти сьогодні?', chrome: 'none', className: 'full-bleed view-checkin', node,
    footer: exercises.length ? button('Почати тренування', { size: 'lg', onClick: start }) : button('Змінити обмеження', { size: 'lg', onClick: () => go('#/profile') }),
  };
}

export { checkinRules, EASE };
