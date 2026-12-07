// Workout preview / overview (#/workout): cover, adapted notes, exercise rows with Change, Go / Save.
import { h } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { cover, button, muscleTile, tag } from '../ui/components.js';
import { go, refresh } from '../core/router.js';
import { load, save } from '../core/state.js';
import { fmtKg, plural, pl, clock, rangeLabel, ofSets } from '../core/format.js';
import { stagger } from '../core/motion.js';
import { MUSCLE, EQUIPMENT } from '../data/labels.js';
import { splitById, splitLabel } from '../data/splits.js';
import { exById, exName, dayTitle, dayColor, estMinutes, timedSec } from '../domain/plan.js';
import { routineCard } from './routine.js';
import { setsRepsOf } from '../domain/prescribe.js';
import { generalWarmup } from '../domain/warmup.js';
import { planEditHref } from './plan-edit.js';
import { saveFlow, cancelFlow, openPicker, totals, doneSets } from './workout.js';

// «4 × 10» for a uniform plan; «3–4 × 8–10» when exercises differ. Timed holds (seconds) are left out of the reps part.
export const setsReps = list => {
  const reps = rangeLabel(list.filter(x => !timedSec(exById(x.id))).flatMap(x => (x.rx?.range && x.rx.row !== 'hold' && !x.rx.legacy ? x.rx.range : [x.reps])));
  return `${rangeLabel(list.map(x => x.sets))}${reps ? ` × ${reps}` : ''}`;
};

export function previewView() {
  const s = load(); const w = s.active;
  if (!w) { go('#/home', { replace: true }); return null; }
  const fam = dayColor(w.dayType);
  const { done, total } = totals(w);
  const hasMemory = Object.keys(s.lastWeights).length > 0;
  const hasSeeds = Object.keys(s.model?.seed || {}).length > 0;   // working weights typed in the quiz count as saved results
  const began = !!w.began || done > 0;
  const live = w.exercises.filter(x => !x.skipped);

  const rows = w.exercises.map((x, i) => {
    const e = exById(x.id); const d = doneSets(x);
    const state = x.skipped ? 'Пропущено' : d === x.sets ? 'Готово' : d ? `${d} з ${x.sets}` : setsRepsOf(x);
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

  // One card for everything that changed today (B21): the A4 check-in notes word for word, then the rest as quiet lines.
  const CI_DUP = /^(Сон < 5 год|Мало енергії):/;   // restated by the check-in notes, so not repeated
  const swaps = w.exercises.filter(x => x.swappedFrom && x.swapReason === 'pain' && !w.began);
  const lines = [
    ...(w.notes.length ? [h('p', { class: 'note-sub adapt-line' }, 'Сьогодні на підхід менше в кожній вправі, вага та сама.')] : []),
    ...(w.adapt || []).filter(n => !(w.notes.length && CI_DUP.test(n))).map(n => h('p', { class: 'note-sub adapt-line' }, n)),
    ...swaps.map(x => h('p', { class: 'note-sub adapt-line' }, `${exName(x.swappedFrom)} → ${exName(x.id)}, бо болить`)),
    ...(w.info || []).map(n => h('p', { class: 'note-sub adapt-line' }, n)),
  ];
  const changes = (w.notes.length || lines.length) ? h('div', { class: 'note note-merged' },
    h('span', { class: 'note-ic' }, icon(w.notes.length ? (w.checkin.energy <= 2 ? 'bolt' : 'moon') : 'sparkle', 18)),
    h('div', { class: 'min0' },
      h('p', { class: 'note-sub adapt-h' }, 'Що змінено під тебе'),
      w.notes.map(n => h('p', { class: 'note-text' }, n)),
      lines)) : null;   // never `0 && …`: a bare 0 rendered as a stray digit


  // Skippable general warm-up before the first exercise: chosen by day type, avoids the injured areas from the body map.
  const gw = generalWarmup(w.dayType, s.profile?.injuries || []);
  const warmCard = !began && routineCard({ title: 'Розминка', minutes: gw.minutes, moves: gw.moves, spared: gw.spared, state: w.generalWarmup,
    doneText: 'Зроблено. Можна братися до вправ', skippedText: 'Пропущено. Перший підхід зроби легшим',
    onState: v => { w.generalWarmup = v; save(); } });

  const elapsed = h('span', { class: 'num' }, began ? clock((Date.now() - new Date(w.began || w.startedAt)) / 1000) : `~${estMinutes(live, s.settings)}`);
  let tick;
  const node = h('div', { class: `preview c-${fam}` },
    h('div', { class: 'pv-hero' },
      cover({ key: `day:${w.dayType}`, family: fam, scrim: 'bottom', vt: 'hero-cover' }),
      h('div', { class: 'pv-top' },
        h('button', { class: 'icon-btn icon-btn-glass', type: 'button', 'aria-label': 'Згорнути', onclick: () => go('#/home', { dir: 'down' }) }, icon('chevronDown', 22)),
        h('span', { class: 'chip chip-glass' }, splitLabel(splitById(w.split)))),
      h('div', { class: 'pv-hero-body' },
        h('p', { class: 'kicker kicker-light' }, began ? 'Тренування триває' : 'Сьогодні'),
        h('h1', { class: 'display pv-title' }, dayTitle(w.dayType, w.variant)),
        h('div', { class: 'pv-stats' },
          h('span', { class: 'pv-stat' }, h('span', { class: 'pv-stat-v display num' }, String(live.length)), h('span', { class: 'pv-stat-l' }, plural(live.length, ['вправа', 'вправи', 'вправ']))),
          h('span', { class: 'pv-stat workout-count' }, h('span', { class: 'pv-stat-v display num' }, String(done)), h('span', { class: 'pv-stat-l' }, ` з ${ofSets(total)}`)),
          h('span', { class: 'pv-stat' }, h('span', { class: 'pv-stat-v display num pv-time' }, elapsed), h('span', { class: 'pv-stat-l' }, began ? 'минуло' : 'хвилин'))))),
    h('div', { class: 'page pv-page' },
      (changes || !hasMemory || hasSeeds) ? h('div', { class: 'stack' },
        changes,
        hasSeeds && !hasMemory && h('div', { class: 'callout' }, h('span', { class: 'note-ic' }, icon('sparkle', 18)), h('p', {},
          h('strong', {}, 'Стартові ваги з твоїх робочих. '), 'Для вправ, яких ти не вказував, вага розрахована за схожою вправою (жим у тренажері, гантелі) і трохи нижча, щоб почати обережно.')),
        !hasMemory && !hasSeeds && h('div', { class: 'callout' }, h('span', { class: 'note-ic' }, icon('sparkle', 18)), h('p', {},
          h('strong', {}, 'Ще немає збережених результатів. '), 'План складено за твоєю метою, досвідом і обладнанням. Ваги запам’ятаються після цього тренування.'))) : null,
      warmCard || null,
      h('section', { class: 'sect' },
        h('div', { class: 'sect-head' }, h('h2', { class: 'sect-title' }, 'Вправи'), h('span', { class: 'sect-note num' }, setsReps(live))),
        h('ol', { class: 'ex-list' }, rows),
        !began && h('div', { class: 'pv-edit' }, button('Редагувати план', { variant: 'quiet', icon: 'edit', cls: 'b-full', onClick: () => go(planEditHref(w.dayType, true), { dir: 'push' }) }))),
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
