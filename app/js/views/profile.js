// Profile tab: identity card with totals, then grouped settings rows.
import { h } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { load } from '../core/state.js';
import { go } from '../core/router.js';
import { CONFIG } from '../core/config.js';
import { plural, isStandalone, fmtKg } from '../core/format.js';
import { splitById, splitLabel } from '../data/splits.js';
import { MACHINES } from '../data/machines.js';
import { EQUIPMENT, LOCATIONS, GOALS } from '../data/labels.js';
import { totals, streak, achievements } from '../domain/progress.js';
import { clampCap } from '../domain/pain.js';
import { restLabel } from '../domain/prescribe.js';
import { countUp, plateBadge } from '../ui/charts.js';
import { fmtDate } from '../core/format.js';
import { largeTitle } from './history.js';
import { avatar } from '../ui/components.js';
import { weekStrip, invite, settingsRow, settingsGroup, settingsValues } from './settings.js';

const MONTHS_G = ['січня', 'лютого', 'березня', 'квітня', 'травня', 'червня', 'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня'];

const row = settingsRow;
const group = settingsGroup;

function achievementsSection(s) {
  const list = achievements(s);
  const got = list.filter(a => a.date).length;
  // Three most recent medals + «Усі N»; locked medals only appear when expanded (dimmed, no "Попереду" label).
  const recent = list.filter(a => a.date).sort((a, b) => new Date(b.date) - new Date(a.date));
  const first = (recent.length ? recent : list).slice(0, 3);
  const item = a => h('li', { class: 'b-ach-item' + (a.date ? '' : ' off'), title: a.date ? '' : a.hint },
    plateBadge(a, { size: 64 }),
    h('span', { class: 'b-ach-title' }, a.title),
    a.date && h('span', { class: 'b-ach-date' }, fmtDate(a.date, { day: 'numeric', month: 'short' })));
  const ul = h('ul', { class: 'b-card b-ach' });
  const more = h('li', { class: 'b-ach-item' }, h('button', { type: 'button', class: 'b-ach-all', onclick: () => { ul.replaceChildren(...list.map(item)); } }, h('span', { class: 'b-ach-n num' }, String(list.length)), h('span', { class: 'b-ach-title' }, 'Усі')));
  ul.replaceChildren(...first.map(item), list.length > first.length && more);
  return h('section', { class: 'b-sec tight' },
    h('div', { class: 'b-sec-head' }, h('h2', { class: 'b-h2 sm' }, 'Досягнення'), h('span', { class: 'b-sec-hint' }, `${got} з ${list.length}`)),
    ul);
}

export function profileView() {
  const s = load();
  const t = totals(s);
  const st = streak(s);
  const sp = splitById(s.settings.split);
  const since = new Date(s.createdAt || Date.now());
  const goal = GOALS.find(g => g.id === s.profile?.goal);
  const v = settingsValues(s);
  const home = v.home;
  const tonnes = t.volume / 1000;
  const stat = (n, label, fmt = v => String(Math.round(v))) => {
    const el = h('span', { class: 'num' });
    countUp(el, n, { format: fmt });
    return h('div', { class: 'b-pstat' }, h('span', { class: 'b-pstat-v' }, el), h('span', { class: 'b-pstat-l' }, label));
  };
  // a fraction takes the genitive singular («12,2 години»), a whole number the usual one/few/many form
  const pluralNum = (n, forms) => Number.isInteger(n) ? plural(n, forms) : forms[1];
  const tShown = tonnes >= 100 ? Math.round(tonnes) : Math.round(tonnes * 10) / 10, hShown = Math.round(t.minutes / 60 * 10) / 10;
  const nick = (s.nick || '').trim();
  const head = h('div', { class: 'b-pcard' },
    h('div', { class: 'b-pcard-top' },
      avatar(nick, { size: 'lg' }),
      h('div', { class: 'b-pcard-id' },
        h('p', { class: 'b-pcard-name' + (nick ? '' : ' muted') }, nick || 'Без імені'),
        goal && h('p', { class: 'b-pcard-goal' }, goal.label))),
    h('div', { class: 'b-pstats' },
      stat(t.workouts, plural(t.workouts, ['тренування', 'тренування', 'тренувань'])),
      stat(tonnes, pluralNum(tShown, ['тонна', 'тонни', 'тонн']), v => fmtKg(tonnes >= 100 ? Math.round(v) : Math.round(v * 10) / 10)),
      stat(t.minutes / 60, pluralNum(hShown, ['година', 'години', 'годин']), v => fmtKg(Math.round(v * 10) / 10)),
      h('div', { class: 'b-pstat streak' }, h('span', { class: 'b-pstat-v' }, h('span', { class: 'num' }, String(st.weeks)), icon('flame', 18)),
        h('span', { class: 'b-pstat-l' }, 'тиж. поспіль'))));

  const lt = largeTitle('Профіль', { kicker: `З нами з ${since.getDate()} ${MONTHS_G[since.getMonth()]}` });   // not the recovery code: that lives under «Дані й приватність» (r1 #48)
  const node = h('div', { class: 'b-page b-profile' },
    lt.node,
    head,
    achievementsSection(s),
    group('Графік', [
      row({ ico: 'calendar', tint: 'n', title: 'Дні тренувань', value: s.settings.weekdays?.length ? s.settings.weekdays.map(d => ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'][d - 1]).join(' · ') : `${s.settings.days || 3} на тиждень`, href: '#/settings/weekdays' }),
      row({ ico: 'rotate', tint: 'n', title: 'Спліт', value: sp ? splitLabel(sp) : 'Обери', href: '#/settings/split' }),
      sp && h('div', { class: 'b-row b-row-strip' }, weekStrip(sp, s.settings.days)),
      row({ ico: 'calendar', tint: 'n', title: 'Календар', sub: 'Найближчі 4 тижні й нагадування', href: '#/calendar' }),
    ]),
    group('Тренування', [
      row({ ico: 'location', tint: 'n', title: 'Місце й обладнання', value: v.location, sub: home ? null : 'Обладнання, ваги й зал', href: '#/settings/gear' }),
      row({ ico: 'timer', tint: 'n', title: 'Під час тренування', value: v.rest, sub: 'Тривалість, паузи' + (s.profile?.injuries?.length ? ', біль' : ''), href: '#/settings/during' }),
      row({ ico: 'thumbDown', tint: 'n', title: 'Вправи', value: v.removedCount || v.subsCount ? `${v.removedCount + v.subsCount}` : 'Немає', sub: 'Прибрані й постійні заміни', href: '#/settings/exercises' }),
      row({ ico: 'profile', tint: 'n', title: 'Про мене', value: v.body, sub: 'Вага тіла, стать', href: '#/settings/me' }),
    ]),
    group('Застосунок', [
      row({ ico: 'moon', tint: 'n', title: 'Тема', value: { system: 'Як у системі', dark: 'Темна', light: 'Світла' }[s.theme || 'system'], href: '#/settings/theme' }),
      row({ ico: 'share', tint: 'n', title: 'Запросити друзів', sub: 'Посилання з твоїм кодом', href: '#/settings/invite' }),
      !isStandalone() && row({ ico: 'download', tint: 'n', title: 'Встановити на iPhone', href: '#/settings/install' }),
    ]),
    group('Дані', [
      row({ ico: 'lock', tint: 'n', title: 'Дані, копії й код відновлення', sub: 'Коди, приватність, «Почати спочатку»', href: '#/settings/data' }),
    ]),
    h('p', { class: 'b-fine' }, `Spotter ${CONFIG.appVersion} · Команда 6, KSE`));
  return { title: 'Профіль', node, tab: 'profile', chrome: 'tabs', className: 'b-view tab-root', onMount: lt.onMount };
}

export { invite };
