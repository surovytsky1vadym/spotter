// Workout preview / overview (#/workout): cover, adapted notes, exercise rows with Change, Go / Save.
import { h } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { cover, button, muscleTile, tag } from '../ui/components.js';
import { go, refresh } from '../core/router.js';
import { load, save } from '../core/state.js';
import { fmtKg, plural, pl, clock } from '../core/format.js';
import { stagger } from '../core/motion.js';
import { MUSCLE, EQUIPMENT } from '../data/labels.js';
import { splitById } from '../data/splits.js';
import { exById, exName, dayTitle, dayColor, estMinutes } from '../domain/plan.js';
import { saveFlow, cancelFlow, openPicker, totals, doneSets } from './workout.js';

export function previewView() {
  const s = load(); const w = s.active;
  if (!w) { go('#/home', { replace: true }); return null; }
  const fam = dayColor(w.dayType);
  const { done, total } = totals(w);
  const hasMemory = Object.keys(s.lastWeights).length > 0;
  const began = !!w.began || done > 0;
  const live = w.exercises.filter(x => !x.skipped);

  const rows = w.exercises.map((x, i) => {
    const e = exById(x.id); const d = doneSets(x);
    const state = x.skipped ? 'Пропущено' : d === x.sets ? 'Готово' : d ? `${d} з ${x.sets}` : `${x.sets}×${x.reps}`;
    const sub = x.prefill != null && !e.bw ? `Минулого разу ${fmtKg(x.prefill)} кг` : MUSCLE[x.muscle];
    const pct = x.skipped ? 0 : d / x.sets;
    const row = h('button', { type: 'button', class: 'ex-row' + (x.skipped ? ' skipped' : d === x.sets ? ' complete' : ''),
      onclick: () => { if (!w.began) { w.began = new Date().toISOString(); save(); } go(`#/ex/${i}`, { dir: 'push' }); } },
      h('span', { class: 'ex-row-thumb' }, muscleTile(e, 56, { cls: 'row-thumb' }), h('span', { class: 'ex-row-ring', 'aria-hidden': 'true' }),
        d === x.sets && !x.skipped ? h('span', { class: 'ex-row-done' }, icon('check', 16, { stroke: 3 })) : null),
      h('span', { class: 'ex-row-main min0' },
        h('span', { class: 'ex-row-name' }, exName(e)),
        h('span', { class: 'ex-row-sub' }, h('span', { class: 'min0 ellip' }, sub),
          x.swappedFrom && tag('Замінено', 'tag-swap'), x.pain && tag('Біль', 'tag-pain'))),
      h('span', { class: 'ex-row-state num' }, state));
    row.querySelector('.ex-row-ring').style.setProperty('--p', String(pct));
    const change = !x.skipped && h('button', { type: 'button', class: 'ex-change', onclick: () => openPicker(i, 'preview'), 'aria-label': `Змінити: ${exName(e)}` }, icon('swap', 16), 'Змінити');
    return h('li', { class: 'ex-li' }, row, change);
  });

  const notes = w.notes.length > 0 && h('div', { class: 'note' }, h('span', { class: 'note-ic' }, icon(w.checkin.energy <= 2 ? 'bolt' : 'moon', 18)),
    h('div', { class: 'min0' }, w.notes.map(n => h('p', { class: 'note-text' }, n)), h('p', { class: 'note-sub' }, 'Сьогодні по 3 підходи замість 4, вага та сама.')));
  const info = (w.info || []).map(n => h('p', { class: 'note note-info' }, h('span', { class: 'note-ic' }, icon('info', 18)), h('span', { class: 'note-text' }, n)));
  const adapt = (w.adapt || []).length > 0 && h('div', { class: 'note note-info note-adapt' }, h('span', { class: 'note-ic' }, icon('sparkle', 18)),
    h('div', { class: 'min0' }, h('p', { class: 'note-sub adapt-h' }, 'Що змінено під тебе'), w.adapt.map(n => h('p', { class: 'note-text adapt-line' }, n))));
  const swaps = w.exercises.filter(x => x.swappedFrom && x.swapReason === 'pain' && !w.began);

  const elapsed = h('span', { class: 'num' }, began ? clock((Date.now() - new Date(w.began || w.startedAt)) / 1000) : `~${estMinutes(live, s.settings.restSec)}`);
  let tick;
  const node = h('div', { class: `preview c-${fam}` },
    h('div', { class: 'pv-hero' },
      cover({ key: `day:${w.dayType}`, family: fam, scrim: 'bottom', vt: 'hero-cover' }),
      h('div', { class: 'pv-top' },
        h('button', { class: 'icon-btn icon-btn-glass', type: 'button', 'aria-label': 'Згорнути', onclick: () => go('#/home', { dir: 'down' }) }, icon('chevronDown', 22)),
        h('span', { class: 'chip chip-glass' }, splitById(w.split)?.name || '')),
      h('div', { class: 'pv-hero-body' },
        h('p', { class: 'kicker kicker-light' }, began ? 'Тренування триває' : 'Сьогодні'),
        h('h1', { class: 'display pv-title' }, dayTitle(w.dayType, w.variant)),
        h('div', { class: 'pv-stats' },
          h('span', { class: 'pv-stat' }, h('span', { class: 'pv-stat-v display num' }, String(live.length)), h('span', { class: 'pv-stat-l' }, plural(live.length, ['вправа', 'вправи', 'вправ']))),
          h('span', { class: 'pv-stat workout-count' }, h('span', { class: 'pv-stat-v display num' }, String(done)), h('span', { class: 'pv-stat-l' }, ` з ${total} підходів`)),
          h('span', { class: 'pv-stat' }, h('span', { class: 'pv-stat-v display num pv-time' }, elapsed), h('span', { class: 'pv-stat-l' }, began ? 'минуло' : 'хвилин'))))),
    h('div', { class: 'page pv-page' },
      (notes || adapt || info.length || !hasMemory || swaps.length) ? h('div', { class: 'stack' },
        notes, adapt, info,
        swaps.map(x => h('p', { class: 'note note-info note-swap' }, h('span', { class: 'note-ic' }, icon('swap', 18)), h('span', { class: 'note-text' }, `${exName(x.swappedFrom)} болить — замість неї ${exName(x.id)}`))),
        !hasMemory && h('div', { class: 'callout' }, h('span', { class: 'note-ic' }, icon('sparkle', 18)), h('p', {},
          h('strong', {}, 'Ще немає збережених результатів. '), 'План складено за твоєю метою, рівнем і обладнанням. Ваги запам’ятаються після цього тренування.'))) : null,
      h('section', { class: 'sect' },
        h('div', { class: 'sect-head' }, h('h2', { class: 'sect-title' }, 'Вправи'), h('span', { class: 'sect-note num' }, `${w.sets} × ${w.exercises[0]?.reps || 10}`)),
        h('ol', { class: 'ex-list' }, rows)),
      h('div', { class: 'pv-danger' }, button('Скасувати тренування', { variant: 'quiet', cls: 'btn-danger-text', onClick: cancelFlow }))));

  const firstOpen = () => { const i = w.exercises.findIndex(x => !x.skipped && x.log.some(l => !l.done)); return i < 0 ? 0 : i; };
  const footer = began
    ? h('div', { class: 'footer-row' },
      button('Зберегти тренування', { variant: 'secondary', size: 'lg', onClick: saveFlow }),
      button('Продовжити', { size: 'lg', onClick: () => go(`#/ex/${firstOpen()}`, { dir: 'push' }) }))
    : button('Поїхали', { size: 'lg', icon: 'play', onClick: () => { w.began = new Date().toISOString(); save(); go(`#/ex/${firstOpen()}`, { dir: 'push' }); } });

  return {
    title: dayTitle(w.dayType, w.variant), chrome: 'none', className: 'full-bleed view-preview', node, footer,
    onMount: el => {
      stagger(el.querySelectorAll('.ex-li'), { step: 45, y: 10, delay: 80 });
      if (began) tick = setInterval(() => { elapsed.textContent = clock((Date.now() - new Date(w.began || w.startedAt)) / 1000); }, 1000);
    },
    onLeave: () => clearInterval(tick),
  };
}

export { EQUIPMENT, pl };
