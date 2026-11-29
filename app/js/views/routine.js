// Collapsible routine card: general warm-up (workout preview) and cool-down (finish). Skippable, never blocks anything.
import { h } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { button } from '../ui/components.js';
import { AREAS } from '../data/labels.js';

const area = id => (AREAS.find(a => a.id === id)?.label || id).toLowerCase();

// state: null | 'done' | 'skipped'. onState(next) persists it. Options: title, ok, hint, doneText, skippedText.
export function routineCard({ moves, minutes, spared = [], state, onState, title, ok = 'Зроблено', hint = 'без важких ваг', doneText, skippedText }) {
  let cur = state || null, open = false;
  const host = h('section', { class: 'rt-card' });
  const paint = () => {
    host.className = 'rt-card' + (cur ? ' settled ' + cur : '') + (open ? ' open' : '');
    const sub = cur === 'done' ? doneText : cur === 'skipped' ? skippedText : `${moves.length} ${moves.length === 1 ? 'рух' : moves.length < 5 ? 'рухи' : 'рухів'}, ${hint}`;
    const head = h('button', { type: 'button', class: 'rt-head', 'aria-expanded': String(open), onclick: () => { open = !open; paint(); } },
      h('span', { class: 'rt-ic' }, icon(cur === 'done' ? 'check' : 'timer', 18, cur === 'done' ? { stroke: 2.6 } : {})),
      h('span', { class: 'rt-main min0' }, h('span', { class: 'rt-title' }, title, h('span', { class: 'rt-min num' }, `${minutes} хв`)), h('span', { class: 'rt-sub' }, sub)),
      icon('chevronDown', 18));
    const body = open && h('div', { class: 'rt-body' },
      h('ol', { class: 'rt-list' }, moves.map(m => h('li', {}, h('span', { class: 'rt-move' }, m.name), h('span', { class: 'rt-dose' }, m.dose)))),
      spared.length > 0 && h('p', { class: 'rt-spare' }, `Без навантаження на: ${spared.map(area).join(', ')}.`),
      h('div', { class: 'rt-actions' },
        button('Пропустити', { variant: 'quiet', size: 'sm', onClick: () => { cur = 'skipped'; open = false; onState(cur); paint(); } }),
        button(ok, { variant: 'secondary', size: 'sm', onClick: () => { cur = 'done'; open = false; onState(cur); paint(); } })));
    host.replaceChildren(head, ...(body ? [body] : []));
  };
  paint();
  return host;
}
