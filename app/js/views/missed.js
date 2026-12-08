// «Пропущено…»: the Home card and the options sheet (coach audit Part E). The app asks; it never decides silently.
import { h } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { sheet, sheetHead } from '../ui/components.js';
import { refresh } from '../core/router.js';
import { plural } from '../core/format.js';
import { MUSCLE } from '../data/labels.js';
import { dayTitle } from '../domain/plan.js';
import { mergeNote, weekAhead } from '../domain/missed.js';
import { load } from '../core/state.js';
import { button } from '../ui/components.js';
import { currentSplit, variantLetter, missedAsk, chooseMissed } from '../core/session.js';

const WD_ACC = ['понеділок', 'вівторок', 'середу', 'четвер', 'п’ятницю', 'суботу', 'неділю'];
const WD_NOM = ['Понеділок', 'Вівторок', 'Середа', 'Четвер', 'Пʼятниця', 'Субота', 'Неділя'];
const dkey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// Day name for the copy: «Push Day», with A/B/C only when the split repeats the day.
const nameOf = (dt, v) => dayTitle(dt, variantLetter(currentSplit(), v, dt));
export const whenLabel = (date, now = new Date()) => {
  const days = Math.round((new Date(date.getFullYear(), date.getMonth(), date.getDate()) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
  return days === 0 ? 'сьогодні' : days === 1 ? 'завтра' : `у ${WD_ACC[(date.getDay() + 6) % 7]}`;
};
export const missedTitle = offer => (offer.n === 1
  ? `Пропущено «${nameOf(offer.missed[0].dayType, offer.missed[0].variant)}»`
  : `Пропущено ${offer.n} ${plural(offer.n, ['тренування', 'тренування', 'тренувань'])}`);

export function missedCard(onAnswered) {
  const offer = missedAsk();
  if (!offer) return null;
  const open = () => openMissed(offer, onAnswered);
  return h('button', { type: 'button', class: 'card missed-card', onclick: open },
    h('span', { class: 'next-ic' }, icon('calendar', 18)),
    h('span', { class: 'min0 grow mc-main' },
      h('span', { class: 'mc-title' }, missedTitle(offer)),
      h('span', { class: 'mc-text' }, 'Що зробимо? Обери варіант.')),
    icon('chevron', 18));
}

// Small secondary entry on Home: the same sheet, for a day the app could not detect («Я пропустив тренування»).
export function manualMissedLink() {
  const offer = missedAsk(new Date(), { manual: true });
  if (!offer) return null;
  return h('div', { class: 'missed-manual' }, h('button', { type: 'button', class: 'link-btn missed-manual-btn', onclick: () => openMissed(offer) }, 'Я пропустив тренування'));
}

const fitsChip = (fits, over, always = null) => h('span', { class: `chip mo-chip ${fits ? 'mo-fits' : 'mo-over'}` }, always || (fits ? 'вміщається у твій час' : over));
const row = (title, sub, { chip, onClick, disabled, sub2 } = {}) => h('button', { type: 'button', class: 'missed-opt' + (disabled ? ' is-off' : ''), disabled: !!disabled, onclick: onClick },
  h('span', { class: 'min0 grow mo-main' }, h('span', { class: 'mo-title' }, title), sub && h('span', { class: 'mo-sub num' }, sub), sub2 && h('span', { class: 'mo-sub' }, sub2), chip || null),
  disabled ? null : icon('chevron', 16));

const muscles = ms => ms.map(m => (MUSCLE[m] || m).toLowerCase()).join(', ');

export function openMissed(offer, onAnswered) {
  let close;
  const body = h('div', { class: 'sheet-body missed-sheet' });
  // After an answer the sheet stays open one more step: what the week looks like now (same dates as Home and the calendar).
  const done = id => (choice) => { chooseMissed({ id, ...(offer.manual ? { manual: true } : {}), ...choice }); onAnswered?.(); result(id); };
  const result = id => {
    const week = weekAhead(load(), new Date(), 4);
    const title = { A: 'Зробимо його наступним', D: 'Пропустили, йдемо далі', C: 'Перенесли', B: 'Додали до іншого дня', F: 'Лишили останнє' }[id] || 'Готово';
    body.replaceChildren(h('h2', { class: 'sheet-title' }, title), h('p', { class: 'sheet-sub' }, 'Так виглядає твій тиждень тепер'),
      h('ul', { class: 'missed-week' }, week.map(w => h('li', {},
        h('span', { class: 'mw-when' }, whenLabel(w.date)),
        h('span', { class: 'mw-what' }, nameOf(w.dayType, w.variant), w.moved ? ' (перенесене)' : '', w.extra ? ` + головне з «${nameOf(w.extra.dayType, w.extra.variant)}»` : '')))),
      button('Добре', { size: 'lg', cls: 'b-full', onClick: () => { close(); refresh(); } }));
  };
  const head = () => sheetHead(`${missedTitle(offer)}. Що зробимо?`, { sub: `Твій час: ~${offer.budget} хв`, close: () => close() });
  const list = () => {
    body.replaceChildren(head(), h('div', { class: 'missed-list' }, offer.options.map(o => optionRow(o))));
  };
  const back = title => h('button', { type: 'button', class: 'mo-back', onclick: list }, icon('chevron', 16), title);
  const optionRow = o => {
    const nm = nameOf(o.dayType, o.variant);
    if (o.id === 'A' || o.id === 'F') {
      const only = o.id === 'F';
      const title = only ? `Лише «${nm}», решту пропустити` : offer.n > 1 ? `По черзі, спочатку «${nm}»` : `Зробити «${nm}» наступним`;
      if (o.blocked) return row(title, null, { disabled: true, sub2: `${muscles(o.blocked.muscles)} тренувались ${o.blocked.hours} год тому. Краще інший варіант.` });
      return row(title, `~${o.minutes} хв`, { chip: fitsChip(o.fits, 'більше за твій час'), onClick: () => done(o.id)({}) });
    }
    if (o.id === 'B') return row('Додати до іншого дня', 'Головне з цього дня разом з іншим тренуванням', { chip: fitsChip(o.fits, '', mergeNote(o.targets)), onClick: () => stepB(o) });
    if (o.id === 'C') return row('Перенести на інший день', 'Окреме тренування у вільний день тижня', { chip: fitsChip(o.fits, 'більше за твій час'), onClick: () => stepC(o) });
    // Today's own slot is skipped: Home offers the next day right away, so the row says so instead of promising «завтра».
    const when = offer.manual ? ', можна вже сьогодні' : o.nextDate ? `, ${whenLabel(o.nextDate)}` : '';
    return row('Пропустити й іти далі', `Далі: «${nameOf(o.next, o.nextVariant)}»${when}`, { onClick: () => done('D')({}) });
  };
  const stepB = o => body.replaceChildren(back('Назад'), h('h2', { class: 'sheet-title' }, 'До якого тренування додати?'),
    h('p', { class: 'sheet-sub' }, `Твій час: ~${offer.budget} хв`),
    h('div', { class: 'missed-list' }, o.targets.map(t => row(`«${nameOf(t.dayType, t.variant)}», ${whenLabel(t.date)}`,
      `~${t.minutes} хв (+${t.delta} хв)`, { sub2: `+ ${t.extraCount} ${plural(t.extraCount, ['вправа', 'вправи', 'вправ'])} з «${nameOf(offer.missed[0].dayType, offer.missed[0].variant)}»`,
        chip: fitsChip(t.fits, 'більше за твій час'), onClick: () => done('B')({ at: t.at }) }))));
  const stepC = o => body.replaceChildren(back('Назад'), h('h2', { class: 'sheet-title' }, 'На який день перенести?'),
    h('p', { class: 'sheet-sub' }, `Твій час: ~${offer.budget} хв`),
    h('div', { class: 'missed-list' }, o.dates.map(d => row(`${WD_NOM[d.weekday - 1]}, ${d.date.getDate()}.${String(d.date.getMonth() + 1).padStart(2, '0')}`, `~${d.minutes} хв`,
      { chip: fitsChip(d.fits, 'більше за твій час'), onClick: () => done('C')({ date: d.key }) }))));
  list();
  close = sheet(body, { label: 'Пропущене тренування' });
  return close;
}
