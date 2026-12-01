// Profile settings sections: days, split, equipment, location, rest, removed, theme, invite, install, data.
import { h } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { load, save, reset } from '../core/state.js';
import { go, refresh } from '../core/router.js';
import { track, flush } from '../core/events.js';
import { applyTheme } from '../core/theme.js';
import { CONFIG } from '../core/config.js';
import { plural, isStandalone } from '../core/format.js';
import { SPLITS, DAY_TYPES, splitById, splitFits, splitLabel } from '../data/splits.js';
import { MACHINES, MACHINE_CATS, MACHINE_IDS } from '../data/machines.js';
import { EQUIPMENT, LOCATIONS, REST_OPTIONS, PRIVACY, MUSCLE } from '../data/labels.js';
import { PHOTOS, focusOf } from '../data/photos.js';
import { exById } from '../domain/plan.js';
import { effectiveWeekdays } from '../domain/calendar.js';
import { planPool, enableGymGroups, rebuildActive } from '../core/session.js';
import { clearSub } from '../domain/swapmemory.js';
import { weekStrip, genderPick, navHeader, wireHeader, toast, confirmSheet, button, iconButton, sheet, sheetHead } from '../ui/components.js';
import { exTile } from './library.js';
import { splitCard } from './quiz.js';

const DAYS_SHORT = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];
const SPREAD = { 1: [0], 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 3, 4], 6: [0, 1, 2, 3, 4, 5], 7: [0, 1, 2, 3, 4, 5, 6] };

export const SECTION_TITLES = {
  days: 'Днів на тиждень', weekdays: 'Дні тренувань', split: 'Спліт', equipment: 'Обладнання', gym: 'Мій зал', location: 'Де тренуєшся', rest: 'Пауза між підходами', gender: 'Стать',
  removed: 'Прибрані вправи', subs: 'Постійні заміни', theme: 'Тема', invite: 'Запросити друзів', install: 'Встановлення', data: 'Дані й приватність',
};

function screen(section, body, { footer, sub } = {}) {
  const node = h('div', { class: 'b-page b-settings' }, navHeader({ title: SECTION_TITLES[section], sub, back: '#/profile' }), body);
  return { title: SECTION_TITLES[section], node, footer, chrome: 'back', back: '#/profile', className: 'b-view', onMount: el => wireHeader(el) };
}

const changed = (field, from, to) => { if (from !== to) track('settings_changed', { field, from, to }); };

export { weekStrip };

// ---------- days ----------
function daysSection(s) {
  const cur = s.settings.days;
  const sp = splitById(s.settings.split);
  const pick = v => {
    if (v === cur) return;
    s.settings.days = v; save(); changed('days', cur, v); refresh();
  };
  return screen('days', [
    h('div', { class: 'b-bigpick', role: 'radiogroup', 'aria-label': 'Днів на тиждень' }, [1, 2, 3, 4, 5, 6].map(v =>
      h('button', { type: 'button', role: 'radio', 'aria-checked': String(v === cur), class: 'b-bigpick-btn' + (v === cur ? ' on' : ''), onclick: () => pick(v) },
        h('span', { class: 'b-bigpick-n num' }, String(v)), h('span', { class: 'b-bigpick-l' }, plural(v, ['день', 'дні', 'днів']))))),
    sp && h('div', { class: 'b-card b-pad' },
      h('p', { class: 'b-row-title' }, splitLabel(sp)),
      weekStrip(sp, cur),
      h('p', { class: 'b-help' }, splitFits(sp, cur)
        ? 'Спліт якраз під твій графік.'
        : `У спліті ${sp.days.length} ${plural(sp.days.length, ['день', 'дні', 'днів'])} у циклі, а ти тренуєшся ${cur}. Дні просто йтимуть по колу.`),
      !splitFits(sp, cur) && button('Підібрати спліт', { variant: 'secondary', size: 'sm', onClick: () => go('#/settings/split') })),
  ], { sub: 'Скільки разів на тиждень плануєш тренуватися' });
}

// ---------- weekdays: the one «Дні тренувань» screen (count + specific days) ----------
function weekdaysSection(s) {
  const explicit = !!s.settings.weekdays?.length;
  const cur = new Set(explicit ? s.settings.weekdays : effectiveWeekdays(s.settings));   // not chosen yet: the default spread is shown (and used), not an empty row
  const days = s.settings.days;
  const n = explicit ? cur.size : 0;
  const sp = splitById(s.settings.split);
  const toggle = k => {
    const before = [...cur].sort((a, b) => a - b);
    const fromDays = s.settings.days;
    cur.has(k) ? cur.delete(k) : cur.add(k);
    const next = [...cur].sort((a, b) => a - b);
    s.settings.weekdays = next.length ? next : null;
    if (next.length) s.settings.days = next.length;   // the count follows the weekdays picked
    save();
    changed('weekdays', before.join(',') || null, next.join(',') || null);
    if (s.settings.days !== fromDays) changed('days', fromDays, s.settings.days);
    refresh();
  };
  const step = d => {
    const v = Math.min(7, Math.max(1, (days || 3) + d));
    if (v === days) return;
    s.settings.days = v; save(); changed('days', days, v); refresh();
  };
  const stepBtn = (d, ico, label) => h('button', { type: 'button', class: 'b-dn-btn', 'aria-label': label, disabled: !!n || (d < 0 ? (days || 3) <= 1 : (days || 3) >= 7), onclick: () => step(d) }, icon(ico, 18, { stroke: 2.4 }));
  return screen('weekdays', [
    h('div', { class: 'b-card b-row b-stepper' },
      h('span', { class: 'b-row-main' }, h('span', { class: 'b-row-title' }, 'Днів на тиждень'),
        h('span', { class: 'b-row-sub' }, n ? 'За обраними днями' : 'Або обери дні нижче')),
      stepBtn(-1, 'minus', 'Менше днів'),
      h('span', { class: 'b-dn-v num', 'aria-live': 'polite' }, String(days || '—')),
      stepBtn(1, 'plus', 'Більше днів')),
    h('div', { class: 'b-wd', role: 'group', 'aria-label': 'Дні тренувань' }, DAYS_SHORT.map((d, k) =>
      h('button', { type: 'button', class: 'b-wd-btn' + (cur.has(k + 1) ? ' on' : ''), 'aria-pressed': String(cur.has(k + 1)), onclick: () => toggle(k + 1) }, cur.has(k + 1) ? icon('check', 14, { stroke: 2.8 }) : null, d))),
    h('p', { class: 'b-help' }, !n
      ? `Показуємо звичайний розклад: ${[...cur].map(d => DAYS_SHORT[d - 1]).join(', ')}. Торкнись днів, щоб обрати свої й додати нагадування.`
      : `${n} ${plural(n, ['день', 'дні', 'днів'])} на тиждень. Кількість дописується сама з обраних днів.`),
    sp && !splitFits(sp, days) && h('div', { class: 'b-card b-pad' },
      h('p', { class: 'b-row-title' }, splitLabel(sp)),
      h('p', { class: 'b-help' }, `У спліті ${sp.days.length} ${plural(sp.days.length, ['день', 'дні', 'днів'])} у циклі, а ти тренуєшся ${days}. Дні просто йтимуть по колу.`),
      button('Підібрати спліт', { variant: 'secondary', size: 'sm', onClick: () => go('#/settings/split') })),
    button('Календар і нагадування', { variant: 'secondary', icon: 'calendar', onClick: () => go('#/calendar') }),
  ], { sub: 'Скільки разів на тиждень і в які дні' });
}

// ---------- split ----------
let pendingSplit = null;
function splitSection(s) {
  const days = s.settings.days;
  const selected = pendingSplit ?? s.settings.split;
  const groups = {};
  for (const sp of SPLITS) (groups[sp.days.length] ||= []).push(sp);
  const order = Object.keys(groups).map(Number).sort((a, b) => (a === days ? -1 : b === days ? 1 : a - b));
  const card = sp => splitCard(sp, { selected, userDays: days, onPick: id => { pendingSplit = id; refresh(); } });
  const saveSplit = () => {
    const id = pendingSplit;
    pendingSplit = null;
    if (!id || id === s.settings.split) { go('#/profile', { dir: 'pop' }); return; }
    const from = s.settings.split;
    const sp = splitById(id);
    s.settings.split = id; s.rotation = 0; save();
    changed('split', from, id);
    track('split_chosen', { split: id, splitDays: sp.days.length, userDays: days, fits: splitFits(sp, days), first: false });
    flush({ backup: true });
    toast('Спліт змінено. Історія й ваги збережені', { tone: 'success' });
    go('#/profile', { dir: 'pop' });
  };
  return screen('split', [
    h('p', { class: 'b-lead' }, `Спліт — це розклад м’язів по днях. Зверху ті, що пасують до твоїх ${days} ${plural(days, ['дня', 'днів', 'днів'])}. Історія й ваги збережуться.`),
    h('div', { role: 'radiogroup', 'aria-label': 'Спліт', class: 'b-split-groups' }, order.map(n => h('section', { class: 'b-sec tight' },
      h('div', { class: 'b-sec-head' }, h('h2', { class: 'b-h2' }, n === days ? `Під твої ${n} ${plural(n, ['дні', 'дні', 'днів'])}` : `${n} ${plural(n, ['день', 'дні', 'днів'])} у циклі`)),
      groups[n].map(card)))),
  ], { footer: button(pendingSplit && pendingSplit !== s.settings.split ? 'Зберегти спліт' : 'Зберегти', { size: 'lg', onClick: saveSplit, cls: 'b-full' }) });
}

// ---------- equipment ----------
let pendingEq = null;
function equipmentSection(s) {
  const cur = s.profile.equipment || [];
  const set = new Set(pendingEq ?? cur);
  const tiles = EQUIPMENT.map(eq => {
    const on = set.has(eq.id);
    return h('button', { type: 'button', role: 'checkbox', 'aria-checked': String(on), class: 'equip',
      onclick: () => { on ? set.delete(eq.id) : set.add(eq.id); pendingEq = [...set]; refresh(); } },
      h('span', { class: 'equip-ic' }, icon(eq.icon, 30, { stroke: 1.6 })),
      h('span', { class: 'equip-txt' }, h('span', { class: 'equip-label' }, eq.label), h('span', { class: 'equip-hint' }, eq.hint)),
      h('span', { class: 'choice-mark', 'aria-hidden': 'true' }, icon('check', 14, { stroke: 2.8 })));
  });
  const commit = () => {
    const next = EQUIPMENT.map(e => e.id).filter(id => set.has(id));
    pendingEq = null;
    if (next.join() !== cur.join()) {
      s.profile.equipment = next; save();
      track('equipment_set', { items: next });
      track('settings_changed', { field: 'equipment', from: cur.join(',') || null, to: next.join(',') || null });
      toast('Обладнання збережено', { tone: 'success' });
    }
    go('#/profile', { dir: 'pop' });
  };
  return screen('equipment', [
    h('div', { class: 'equip-grid', role: 'group', 'aria-label': 'Обладнання' }, tiles),
    h('p', { class: 'b-help pad' }, set.size ? 'План братиме лише вправи, для яких усе це є. Вправи з власною вагою доступні завжди.' : 'Без обладнання план складатиметься з вправ із власною вагою.'),
  ], { sub: 'Що є там, де ти тренуєшся', footer: button('Зберегти', { size: 'lg', onClick: commit, cls: 'b-full' }) });
}

// ---------- my gym (machine catalogue) ----------
let pendingGym = null;
const norm = t => String(t || '').toLowerCase().replace(/ё/g, 'е').trim();
function gymSection(s) {
  const cur = s.gym || [];
  const set = new Set(pendingGym ?? cur);
  const total = MACHINES.length;
  const eqIcon = id => EQUIPMENT.find(e => e.id === id)?.icon || 'machine';
  const eqLabel = id => EQUIPMENT.find(e => e.id === id)?.label || '';
  const cards = new Map();
  const count = h('span', { class: 'gym-count', 'aria-live': 'polite' });
  const note = h('p', { class: 'b-help' });
  const empty = h('p', { class: 'b-help gym-empty', hidden: true }, 'Нічого не знайдено');
  let saveBtn;
  const sync = () => {
    pendingGym = [...set];
    for (const [id, el] of cards) el.setAttribute('aria-checked', String(set.has(id)));
    count.textContent = set.size ? `Обрано ${set.size} з ${total}` : 'Нічого не обрано';
    note.textContent = set.size >= total ? 'Обрано все: у плані будуть усі тренажери з каталогу.' : set.size ? 'План і заміни братимуть тренажери лише з цього списку. Вільні ваги й власна вага доступні за обладнанням.' : 'Нічого не обрано — план зі стандартних вправ.';
  };
  const toggle = id => { set.has(id) ? set.delete(id) : set.add(id); sync(); };
  const card = m => {
    const el = h('button', { type: 'button', role: 'checkbox', 'aria-checked': 'false', class: 'equip gym-card', onclick: () => toggle(m.id) },
      h('span', { class: 'equip-ic' }, icon(eqIcon(m.group), 30, { stroke: 1.6 })),
      h('span', { class: 'equip-txt' }, h('span', { class: 'equip-label gym-label' }, m.name), h('span', { class: 'equip-hint' }, eqLabel(m.group))),
      h('span', { class: 'choice-mark', 'aria-hidden': 'true' }, icon('check', 14, { stroke: 2.8 })));
    cards.set(m.id, el);
    return el;
  };
  const sections = MACHINE_CATS.map(cat => {
    const list = MACHINES.filter(m => m.cat === cat);
    const grid = h('div', { class: 'equip-grid', role: 'group', 'aria-label': cat }, list.map(card));
    const sec = h('section', { class: 'b-sec tight gym-sec' }, h('div', { class: 'b-sec-head' }, h('h2', { class: 'b-h2 sm' }, cat)), grid);
    return { sec, list };
  });
  const input = h('input', { class: 'b-search-input', type: 'search', inputmode: 'search', enterkeyhint: 'search', placeholder: `Пошук серед ${total} тренажерів`, 'aria-label': 'Пошук тренажерів',
    autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', oninput: () => filter() });
  const clear = h('button', { type: 'button', class: 'b-search-clear', 'aria-label': 'Очистити пошук', onclick: () => { input.value = ''; filter(); input.focus(); } }, icon('close', 16));
  function filter() {
    const q = norm(input.value);
    let any = false;
    for (const { sec, list } of sections) {
      let vis = 0;
      for (const m of list) {
        const show = !q || norm(m.name).includes(q) || norm(m.cat).includes(q) || norm(eqLabel(m.group)).includes(q);
        cards.get(m.id).hidden = !show; if (show) vis++;
      }
      sec.hidden = !vis; if (vis) any = true;
    }
    empty.hidden = any;
  }
  const commit = () => {
    const next = MACHINE_IDS.filter(id => set.has(id));
    pendingGym = null;
    let msg = null;   // shown after the route change: the router hides toasts when the next view mounts
    const val = next.length ? next : null;   // empty = unset; all ticked is a real choice, saved as the array
    if (JSON.stringify(val) !== JSON.stringify(s.gym ?? null)) {
      const before = planPool();
      s.gym = val;
      const added = enableGymGroups(val, MACHINES);   // a picked machine switches its equipment group on, or the pick would change nothing
      save();
      if (s.active && !s.active.began) rebuildActive();
      track('settings_changed', { field: 'gym', from: cur.length ? cur.length : null, to: next.length || null });
      if (added.length) track('settings_changed', { field: 'equipment', from: null, to: added.join(',') });
      const after = planPool();
      const n = [...after].filter(id => !before.has(id)).length;
      msg = (!val ? 'Вибір залу скинуто: стандартні вправи'
        : n > 0 ? `План оновлено: +${n} ${plural(n, ['вправа', 'вправи', 'вправ'])} із твого залу`
          : 'План не змінився: у твоєму залі немає нових вправ для цього спліту');
    }
    // back to where the user came from (Home card, Profile, or the exercise search)
    if ((history.state?.i || 0) > 0) history.back(); else go('#/profile', { dir: 'pop' });
    if (msg) setTimeout(() => toast(msg, { tone: 'success', ms: 3400 }), 450);
  };
  saveBtn = button('Зберегти', { size: 'lg', onClick: commit, cls: 'b-full' });
  const body = h('div', { class: 'gym-wrap' },
    h('div', { class: 'b-search' }, icon('search', 18), input, clear),
    h('div', { class: 'gym-bar' }, count,
      h('span', { class: 'gym-acts' },
        h('button', { type: 'button', class: 'link-btn', onclick: () => { MACHINE_IDS.forEach(id => set.add(id)); sync(); } }, 'Обрати все'),
        h('button', { type: 'button', class: 'link-btn', onclick: () => { set.clear(); sync(); } }, 'Очистити'))),
    note,
    ...sections.map(x => x.sec),
    empty);
  const view = screen('gym', body, { sub: 'Які тренажери є у твоєму залі', footer: saveBtn });
  sync();
  return view;
}

// ---------- location ----------
function locationSection(s) {
  const cur = s.settings.location || s.profile.location;
  const pick = id => {
    if (id === cur) return;
    s.settings.location = id; save(); changed('location', cur, id);
    toast('Місце збережено', { tone: 'success' }); refresh();
  };
  return screen('location', h('div', { class: 'b-loc', role: 'radiogroup', 'aria-label': 'Де тренуєшся' }, LOCATIONS.map(l => {
    const on = l.id === cur;
    const img = h('img', { src: PHOTOS.location[l.id], alt: '', class: 'b-photo', decoding: 'async' });
    img.style.objectPosition = focusOf(PHOTOS.location[l.id]);
    return h('button', { type: 'button', role: 'radio', 'aria-checked': String(on), class: 'b-loc-card' + (on ? ' on' : ''), onclick: () => pick(l.id) },
      img, h('span', { class: 'b-hero-scrim' }),
      h('span', { class: 'b-loc-text' }, h('span', { class: 'b-loc-name' }, l.label), h('span', { class: 'b-loc-hint' }, l.hint)),
      h('span', { class: 'choice-mark', 'aria-hidden': 'true' }, icon('check', 14, { stroke: 2.8 })));
  })), { sub: 'Від цього залежать вправи в плані' });
}

// ---------- gender (optional, display only) ----------
function genderSection(s) {
  return screen('gender', [
    genderPick({ value: s.profile.gender, onPick: id => { s.profile.gender = id; save(); toast('Збережено', { tone: 'success' }); } }),
    h('p', { class: 'b-help' }, 'Показується лише в профілі, план від цього не змінюється.'),
  ], { sub: 'Необов’язково' });
}

// ---------- rest ----------
function restSection(s) {
  const cur = s.settings.restSec || 90;
  const pick = v => { if (v === cur) return; s.settings.restSec = v; save(); changed('restSec', cur, v); refresh(); };
  const fmt = v => (v % 60 === 0 ? `${v / 60}:00` : `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`);
  const hint = { 60: 'Ізоляція', 90: 'Більшість вправ', 120: 'Базові вправи', 180: 'Важкі підходи' };
  return screen('rest', [
    h('div', { class: 'b-bigpick cols2', role: 'radiogroup', 'aria-label': 'Відпочинок' }, REST_OPTIONS.map(v =>
      h('button', { type: 'button', role: 'radio', 'aria-checked': String(v === cur), class: 'b-bigpick-btn wide' + (v === cur ? ' on' : ''), onclick: () => pick(v) },
        h('span', { class: 'b-bigpick-n num' }, fmt(v)), h('span', { class: 'b-bigpick-l' }, hint[v])))),
    h('p', { class: 'b-help pad' }, 'Таймер стартує, щойно ти позначаєш підхід. Його можна подовжити на 15 секунд або пропустити.'),
  ], { sub: 'Таймер після кожного підходу' });
}

// ---------- removed ----------
function removedSection(s) {
  const items = [
    ...Object.entries(s.painful || {}).map(([id, d]) => ({ id, key: 'painful', why: 'Боліла', d })),
    ...Object.entries(s.disliked || {}).map(([id, d]) => ({ id, key: 'disliked', why: 'Прибрано вручну', d })),
  ].filter(x => exById(x.id));
  const restore = x => {
    delete s[x.key][x.id]; save();
    track('settings_changed', { field: x.key + '_restore', from: x.id, to: null });
    toast('Вправа знову в плані', { tone: 'success' });
    refresh();
  };
  return screen('removed', items.length
    ? [h('ul', { class: 'b-card b-list' }, items.map(x => {
      const e = exById(x.id);
      return h('li', { class: 'b-row' }, exTile(e, 48),
        h('span', { class: 'b-row-main' }, h('span', { class: 'b-row-title' }, e.name),
          h('span', { class: 'b-row-sub' }, h('span', { class: 'b-tag ' + (x.key === 'painful' ? 'b-tag-pain' : 'b-tag-skip') }, x.key === 'painful' ? 'Біль' : 'Не хочу'), ` ${MUSCLE[e.muscle]}`)),
        iconButton('rotate', `Повернути: ${e.name}`, () => restore(x), { variant: 'soft', size: 18, cls: 'b-restore' }));   // 36px icon button: the 112px text button truncated the name (r1 #50)
    })), h('p', { class: 'b-help pad' }, 'Ці вправи не з’являються в плані. Поверни, коли захочеш.')]
    : h('div', { class: 'b-empty' }, icon('check', 28), h('p', { class: 'b-empty-title' }, 'Нічого не прибрано'),
      h('p', { class: 'b-empty-text' }, 'Вправи з позначкою «Біль» або прибрані вручну з’являться тут. Повернути можна будь-коли.')));
}

// ---------- always-substitutions (swap memory) ----------
function subsSection(s) {
  const items = Object.entries(s.subs || {}).filter(([a, b]) => exById(a) && exById(b));
  const clear = (from, to) => { clearSub(s, from); save(); track('settings_changed', { field: 'sub_clear', from, to: null }); toast('Заміну скасовано', { tone: 'success' }); refresh(); };
  return screen('subs', items.length
    ? [h('ul', { class: 'b-card b-list' }, items.map(([a, b]) => {
      const e = exById(b);
      return h('li', { class: 'b-row' }, exTile(e, 48),
        h('span', { class: 'b-row-main' }, h('span', { class: 'b-row-title' }, e.name),
          h('span', { class: 'b-row-sub' }, `Замість ${exById(a).name}`)),
        button('Скасувати', { variant: 'secondary', size: 'sm', onClick: () => clear(a, b) }));
    })), h('p', { class: 'b-help pad' }, 'У плані ці вправи стоять замість початкових, коли доступні.')]
    : h('div', { class: 'b-empty' }, icon('swap', 28), h('p', { class: 'b-empty-title' }, 'Постійних замін немає'),
      h('p', { class: 'b-empty-text' }, 'Якщо двічі замінити одну вправу іншою, Spotter запропонує робити так завжди.')));
}

// ---------- theme ----------
function themeSection(s) {
  const cur = s.theme || 'system';
  const opts = [['system', 'Як у системі'], ['dark', 'Темна'], ['light', 'Світла']];
  const pick = v => { if (v === cur) return; s.theme = v; save(); applyTheme(); changed('theme', cur, v); refresh(); };
  return screen('theme', h('div', { class: 'b-themes', role: 'radiogroup', 'aria-label': 'Тема' }, opts.map(([v, l]) =>
    h('button', { type: 'button', role: 'radio', 'aria-checked': String(v === cur), class: 'b-theme' + (v === cur ? ' on' : ''), onclick: () => pick(v) },
      h('span', { class: `b-theme-prev t-${v}`, 'aria-hidden': 'true' }, h('i'), h('i'), h('i')),
      h('span', { class: 'b-theme-l' }, l),
      h('span', { class: 'choice-mark', 'aria-hidden': 'true' }, icon('check', 14, { stroke: 2.8 }))))));
}

// ---------- invite ----------
export const refLink = s => `${CONFIG.publicOrigin || location.origin}${CONFIG.publicOrigin ? '/' : location.pathname}?ref=${s.uid}`;
export async function invite(s = load()) {
  const link = refLink(s);
  const text = 'Тренуюся зі Spotter: він пам’ятає мої ваги. Спробуй:';
  try {
    if (navigator.share) { await navigator.share({ title: 'Spotter', text, url: link }); track('invite_shared', { method: 'share' }); return; }
  } catch (err) { if (err && err.name === 'AbortError') return; }
  await copy(link); track('invite_shared', { method: 'copy' });
}
export async function copy(text) {
  try { await navigator.clipboard.writeText(text); toast('Скопійовано', { tone: 'success' }); } catch { toast(text); }
}
function inviteSection(s) {
  const link = refLink(s);
  return screen('invite', [
    h('div', { class: 'b-invite' },
      h('div', { class: 'b-invite-art', 'aria-hidden': 'true' }, h('span', { class: 'av a1' }, (s.nick || 'S').slice(0, 1).toUpperCase()), h('span', { class: 'av a2' }, '+'), h('span', { class: 'av a3' }, icon('profile', 22))),
      h('p', { class: 'b-invite-title' }, 'Тренуйся разом із друзями'),
      h('p', { class: 'b-invite-text' }, 'Кожен отримає власний план під свою мету й обладнання. За посиланням ми бачимо, скільки людей прийшло від тебе.'),
      h('div', { class: 'b-linkbox' }, h('span', { class: 'b-linkbox-t', translate: 'no' }, s.uid),   // only the code: a localhost URL was shown here (r1 #61)
        h('button', { type: 'button', class: 'b-linkbox-btn', onclick: () => { copy(link); track('invite_shared', { method: 'copy' }); } }, 'Копіювати'))),
  ], { footer: button('Поділитися посиланням', { size: 'lg', icon: 'share', onClick: () => invite(s), cls: 'b-full' }) });
}

// ---------- install ----------
export function installSteps() {
  const step = (n, title, text, ic) => h('li', { class: 'b-step' },
    h('span', { class: 'b-step-n num', 'aria-hidden': 'true' }, String(n)),
    h('div', { class: 'b-step-main' }, h('p', { class: 'b-step-title' }, title), text && h('p', { class: 'b-step-text' }, text)),
    ic && h('span', { class: 'b-step-ico', 'aria-hidden': 'true' }, icon(ic, 22)));
  return h('ol', { class: 'b-card b-steps' },
    step(1, 'Натисни «Поділитися»', 'Квадрат зі стрілкою вгору внизу Safari.', 'share'),
    step(2, 'Обери «На початковий екран»', 'Прогорни список дій, якщо пункту не видно. В англійському iOS це «Add to Home Screen».', 'plus'),
    step(3, 'Відкрий Spotter з головного екрана', 'Safari і застосунок зберігають дані окремо, тож тренуйся вже там.', 'home'));
}
function installSection() {
  return screen('install', [
    isStandalone() && h('p', { class: 'b-banner ok' }, icon('check', 18), 'Spotter уже встановлено на головний екран.'),
    h('p', { class: 'b-lead' }, 'Spotter працює як застосунок з головного екрана: на весь екран, без панелей браузера, і дані не зітруться.'),
    installSteps(),
  ]);
}

// ---------- data & privacy ----------
function exportData(s) {
  const { queue, secret, ...data } = s;
  const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), data, events: queue }, null, 2)], { type: 'application/json' });
  const a = h('a', { href: URL.createObjectURL(blob), download: `spotter-${s.uid}.json` });
  document.body.append(a); a.click(); a.remove();
  track('settings_changed', { field: 'export', from: null, to: 'json' });
}
export function privacySheet() {
  let close;
  close = sheet(h('div', { class: 'sheet-body' },
    sheetHead('Які дані ми збираємо', { close: () => close() }),
    h('div', { class: 'privacy-points' },
      point('lock', 'Без імені, пошти й телефону', 'Лише випадковий код SP-XXXX і нікнейм, який ти обираєш.'),
      point('heart', 'Травми й біль — це дані про здоров’я', 'Обробляємо їх тільки для курсового дослідження KSE.'),
      point('play', 'Відео з YouTube', 'Прев’ю й відео вантажаться з YouTube, тож Google бачить твою IP-адресу.')),
    (() => { const full = h('p', { class: 'sheet-text', hidden: true }, PRIVACY);   // the 15-line wall sits behind «Детальніше» (r1 #78)
      const more = h('button', { type: 'button', class: 'link-btn', 'aria-expanded': 'false', onclick: () => { full.hidden = !full.hidden; more.setAttribute('aria-expanded', String(!full.hidden)); more.textContent = full.hidden ? 'Детальніше' : 'Сховати'; } }, 'Детальніше');
      return h('div', { class: 'stack' }, more, full); })(),
    button('Зрозуміло', { size: 'lg', onClick: () => close() })), { label: 'Які дані ми збираємо' });
}
const point = (ic, title, text) => h('div', { class: 'privacy-point' }, h('span', { class: 'pp-ic' }, icon(ic, 20)),
  h('div', { class: 'min0' }, h('p', { class: 'pp-title' }, title), h('p', { class: 'pp-text' }, text)));
async function startOver() {
  const ok = await confirmSheet({ title: 'Почати спочатку?', text: 'Історія, ваги й план зітруться з цього пристрою. Опитування доведеться пройти знову.', ok: 'Стерти й почати', danger: true, ic: 'info' });
  if (!ok) return;
  track('reset', {});
  await flush();
  reset();
  try { sessionStorage.removeItem('spotter.quiz'); } catch {}
  go('#/welcome', { replace: true, dir: 'fade' });
}
function dataSection(s) {
  const code = `${s.uid}-${s.secret}`;
  const row = (label, value, action) => h('div', { class: 'b-row' },
    h('span', { class: 'b-row-main' }, h('span', { class: 'b-row-sub' }, label), h('span', { class: 'b-row-title num code', translate: 'no' }, value)), action || null);
  return screen('data', [
    h('section', { class: 'b-sec tight' }, h('h2', { class: 'b-h2' }, 'Коди'),
      h('div', { class: 'b-card b-list' },
        row('Код тестувальника', s.uid, button('Копіювати', { variant: 'secondary', size: 'sm', onClick: () => copy(s.uid) })),
        CONFIG.endpoint && row('Код відновлення', code, button('Копіювати', { variant: 'secondary', size: 'sm', onClick: () => copy(code) }))),
      h('p', { class: 'b-help pad' }, CONFIG.endpoint
        ? 'Код відновлення переносить тренування на новий телефон. Не показуй його іншим.'
        : 'Надішли код тестувальника команді, якщо захочеш видалити свої дані.')),
    h('section', { class: 'b-sec tight' }, h('h2', { class: 'b-h2' }, 'Приватність'),
      h('div', { class: 'b-card b-pad' },
        h('p', { class: 'b-text' }, 'Ми збираємо дані про тренування й самопочуття під кодом тестувальника й нікнеймом, без пошти й телефону.'),
        button('Що саме і навіщо', { variant: 'quiet', size: 'sm', onClick: privacySheet, cls: 'b-linkish' }))),
    h('div', { class: 'b-card b-list' },
      h('button', { type: 'button', class: 'b-row b-row-btn', onclick: () => exportData(s) },
        h('span', { class: 'b-row-ico' }, icon('download', 20)), h('span', { class: 'b-row-main' }, h('span', { class: 'b-row-title' }, 'Завантажити мої дані'), h('span', { class: 'b-row-sub' }, 'Файл JSON з усією історією')), icon('chevron', 16)),
      h('button', { type: 'button', class: 'b-row b-row-btn danger', onclick: startOver },
        h('span', { class: 'b-row-ico t-danger' }, icon('retry', 20)), h('span', { class: 'b-row-main' }, h('span', { class: 'b-row-title' }, 'Почати спочатку'), h('span', { class: 'b-row-sub' }, 'Стерти все з цього пристрою')))),
  ]);
}

const SECTIONS = { days: daysSection, weekdays: weekdaysSection, split: splitSection, equipment: equipmentSection, gym: gymSection, location: locationSection, rest: restSection, gender: genderSection, removed: removedSection, subs: subsSection, theme: themeSection, invite: inviteSection, install: installSection, data: dataSection };

export function settingsView(section) {
  const s = load();
  const fn = SECTIONS[section];
  if (!fn || !s.profile) { go('#/profile', { replace: true }); return null; }
  if (section !== 'split') pendingSplit = null;
  if (section !== 'equipment') pendingEq = null;
  if (section !== 'gym') pendingGym = null;
  return fn(s);
}
