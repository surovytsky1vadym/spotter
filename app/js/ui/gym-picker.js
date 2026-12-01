// «Мій зал» picker: search, per-category machine cards, «Обрати все» / «Очистити», a status line and an optional warning.
// Shared by Settings → Мій зал and the quiz step for gym users.
import { h } from './dom.js';
import { icon } from './icons.js';
import { MACHINES, MACHINE_CATS, MACHINE_IDS } from '../data/machines.js';
import { EQUIPMENT } from '../data/labels.js';

const norm = t => String(t || '').toLowerCase().replace(/ё/g, 'е').trim();

// initial: array of machine ids (empty = nothing ticked). onChange(ids[]) runs on every toggle.
// warn(ids[]) → string | null: a line shown under the status when the setup leaves no press, row, squat or hinge.
// → { node, ids() }
export function gymPicker({ initial = [], onChange, warn } = {}) {
  const set = new Set(initial);
  const total = MACHINES.length;
  const eqIcon = id => EQUIPMENT.find(e => e.id === id)?.icon || 'machine';
  const eqLabel = id => EQUIPMENT.find(e => e.id === id)?.label || '';
  const cards = new Map();
  const count = h('span', { class: 'gym-count', 'aria-live': 'polite' });
  const note = h('p', { class: 'b-help' });
  const warnEl = h('p', { class: 'gym-warn', role: 'status', hidden: true });
  const empty = h('p', { class: 'b-help gym-empty', hidden: true }, 'Нічого не знайдено');
  const ids = () => MACHINE_IDS.filter(id => set.has(id));
  const sync = () => {
    for (const [id, el] of cards) el.setAttribute('aria-checked', String(set.has(id)));
    count.textContent = set.size ? `Обрано ${set.size} з ${total}` : 'Нічого не обрано';
    note.textContent = set.size >= total ? 'Обрано все: у плані будуть усі тренажери з каталогу.' : set.size ? 'План і заміни братимуть тренажери лише з цього списку. Вільні ваги й власна вага доступні за обладнанням.' : 'Нічого не обрано — план зі стандартних вправ.';
    const w = warn ? warn(ids()) : null;
    warnEl.hidden = !w; warnEl.textContent = w || '';
    onChange?.(ids());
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
  const node = h('div', { class: 'gym-wrap' },
    h('div', { class: 'b-search' }, icon('search', 18), input, clear),
    h('div', { class: 'gym-bar' }, count,
      h('span', { class: 'gym-acts' },
        h('button', { type: 'button', class: 'link-btn', onclick: () => { MACHINE_IDS.forEach(id => set.add(id)); sync(); } }, 'Обрати все'),
        h('button', { type: 'button', class: 'link-btn', onclick: () => { set.clear(); sync(); } }, 'Очистити'))),
    note, warnEl,
    ...sections.map(x => x.sec),
    empty);
  sync();
  return { node, ids };
}
