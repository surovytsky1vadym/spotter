// Calendar: the next ~4 weeks. Each planned date shows the day type the rotation will give; done workouts are marked.
import { h } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { load, save, TIME_RE } from '../core/state.js';
import { go } from '../core/router.js';
import { plural } from '../core/format.js';
import { DAY_TYPES } from '../data/splits.js';
import { planEditHref } from './plan-edit.js';
import { navHeader, wireHeader, button, toast } from '../ui/components.js';
import { planDates, effectiveWeekdays, buildIcs, downloadIcs } from '../domain/calendar.js';

const WD = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];
const MON = ['січ', 'лют', 'бер', 'кві', 'тра', 'чер', 'лип', 'сер', 'вер', 'жов', 'лис', 'гру'];
const range = (a, b) => `${a.getDate()} ${MON[a.getMonth()]} – ${b.getDate()} ${MON[b.getMonth()]}`;

function row(d, rec = null) {
  const dt = (rec ? rec.dayType : d.dayType) && DAY_TYPES[rec ? rec.dayType : d.dayType];
  const cls = 'cal-row' + (d.today ? ' today' : '') + (rec ? ' done' : '') + (dt ? ` c-${dt.color}` : '');
  return h('li', { class: cls, 'aria-current': d.today ? 'date' : null },
    h('span', { class: 'cal-date' }, h('span', { class: 'cal-wd' }, WD[d.weekday - 1]), h('span', { class: 'cal-n num' }, String(d.date.getDate()))),
    dt ? h('span', { class: 'cal-bar', 'aria-hidden': 'true' }) : null,
    h('span', { class: 'cal-name' }, dt ? dt.name : 'Відпочинок'),
    rec ? h('span', { class: 'cal-state ok' }, icon('check', 14, { stroke: 2.6 }), 'Зроблено')
      : d.today ? h('span', { class: 'cal-state' }, 'Сьогодні') : null,
    dt && !rec ? h('button', { type: 'button', class: 'cal-edit', 'aria-label': `Редагувати план: ${dt.name}`, onclick: () => go(planEditHref(d.dayType), { dir: 'push' }) }, icon('chevron', 16)) : null);   // chevron, not a pencil on every row (r1 #87)
}

export function calendarView() {
  const s = load();
  const days = planDates(s, new Date(), 4);
  const chosen = !!s.settings.weekdays?.length;
  const weeks = [];
  for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7));
  const blocks = weeks.map((w, i) => {
    const rows = w.filter(d => d.planned || d.done || d.today);
    return h('section', { class: 'cal-week' },
      h('h2', { class: 'cal-wk-title' }, i === 0 ? 'Цей тиждень' : range(w[0].date, w[6].date), i === 0 ? h('span', { class: 'cal-wk-range' }, range(w[0].date, w[6].date)) : null),
      rows.length ? h('ul', { class: 'card cal-list' }, rows.flatMap(d => (d.records.length ? d.records.map(r => row(d, r)) : [row(d)]))) : h('p', { class: 'b-help' }, 'Без тренувань'));
  });
  const input = h('input', { type: 'time', class: 'cal-time', value: s.settings.reminderTime, 'aria-label': 'Час тренування',
    onchange: e => { s.settings.reminderTime = TIME_RE.test(e.target.value) ? e.target.value : '18:00'; e.target.value = s.settings.reminderTime; save(); } });
  const add = () => {
    const wd = effectiveWeekdays(s.settings);
    downloadIcs(buildIcs({ weekdays: wd, time: s.settings.reminderTime, from: new Date(), uid: s.uid || 'spotter' }));
    toast('Файл календаря збережено', { tone: 'success' });
  };
  const wd = effectiveWeekdays(s.settings);
  const node = h('div', { class: 'b-page b-calendar' },
    navHeader({ title: 'Календар', sub: 'Найближчі 4 тижні за твоїм сплітом', back: '#/home' }),
    !chosen && h('div', { class: 'card cal-hint' },
      h('p', { class: 'b-help' }, 'Дні тренувань ще не обрано, тому розклад орієнтовний.'),
      button('Обрати дні', { variant: 'secondary', size: 'sm', onClick: () => go('#/settings/weekdays') })),
    blocks,
    h('section', { class: 'card cal-ics' },
      h('h2', { class: 'card-title' }, 'Нагадування'),
      h('p', { class: 'b-help' }, `Щотижня в обраний час, ${wd.length} ${plural(wd.length, ['день', 'дні', 'днів'])}: ${wd.map(d => WD[d - 1]).join(', ')}. Нагадування через календар телефону, за 30 хвилин до тренування.`),
      h('label', { class: 'cal-time-row' }, h('span', {}, 'Час'), input),
      button('Додати в календар', { icon: 'download', onClick: add, cls: 'b-full' })));
  return { title: 'Календар', node, chrome: 'back', back: '#/home', className: 'b-view', onMount: el => wireHeader(el) };
}
