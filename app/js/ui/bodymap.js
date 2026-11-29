// Anatomical body map with ember heat. Paths from ui/bodymap-paths.js (illustrator).
// bodyMap({ heat: { muscle: 0..1 }, view: 'front'|'back'|'both', size, toggle, mini, label })
import { h, svg } from './dom.js';
import { VIEWBOX, BODY } from './bodymap-paths.js';
import { MUSCLE } from '../data/labels.js';
import { reducedMotion, mix } from './charts.js';

let n = 0;
const [, , VW, VH] = VIEWBOX.split(/\s+/).map(Number);

// Ember ramp: cool ember at low heat, white-hot orange at the top.
const STOPS = [[0, '#7A2A12'], [0.35, '#C2410C'], [0.65, '#FF5A1F'], [1, '#FFB36B']];
export function heatColor(t) {
  t = Math.max(0, Math.min(1, t));
  for (let i = 1; i < STOPS.length; i++) {
    if (t <= STOPS[i][0]) {
      const [a, ca] = STOPS[i - 1], [b, cb] = STOPS[i];
      return mix(ca, cb, (t - a) / (b - a));
    }
  }
  return STOPS[STOPS.length - 1][1];
}

function figure(view, heat, size, mini) {
  const id = `bm${++n}`;
  const body = BODY[view];
  const defs = svg('defs', {},
    svg('linearGradient', { id: `${id}s`, x1: 0, y1: 0, x2: 0, y2: 1 },
      svg('stop', { offset: '0%', class: 'bm-sil-top' }),
      svg('stop', { offset: '100%', class: 'bm-sil-bot' })),
    svg('filter', { id: `${id}g`, x: '-30%', y: '-30%', width: '160%', height: '160%' },
      svg('feGaussianBlur', { stdDeviation: mini ? 2 : 4 })));
  const glow = svg('g', { filter: `url(#${id}g)`, class: 'bm-glow' });
  const parts = svg('g', { class: 'bm-parts' });
  for (const d of body.other || []) parts.append(svg('path', { d, class: 'bm-other' }));
  for (const [m, paths] of Object.entries(body.muscles || {})) {
    const t = heat[m] || 0;
    for (const d of paths) {
      if (t > 0.02) {
        const c = heatColor(t);
        parts.append(svg('path', { d, fill: c, 'fill-opacity': (0.55 + 0.45 * t).toFixed(2), class: 'bm-m bm-hot', 'data-m': m }));
        if (t > 0.45) glow.append(svg('path', { d, fill: c, 'fill-opacity': ((t - 0.45) * 0.9).toFixed(2) }));
      } else {
        parts.append(svg('path', { d, class: 'bm-m bm-base', 'data-m': m }));
      }
    }
  }
  const w = Math.round(size * VW / VH);
  return svg('svg', { viewBox: VIEWBOX, width: w, height: size, class: `bm-svg bm-${view}`, 'aria-hidden': 'true' }, defs,
    svg('path', { d: body.outline, fill: `url(#${id}s)`, class: 'bm-sil' }),
    svg('path', { d: body.outline, fill: 'none', class: 'bm-rim' }),
    glow, parts);
}

export function heatSummary(heat, { hotLabel = 'Найбільше навантаження', none = 'Ще без навантаження' } = {}) {
  const hot = Object.entries(heat || {}).filter(([, v]) => v > 0.05).sort((a, b) => b[1] - a[1]).map(([m]) => MUSCLE[m] || m);
  return hot.length ? `${hotLabel}: ${hot.slice(0, 5).join(', ')}.` : `${none}.`;
}

export function bodyMap({ heat = {}, view = 'front', size = 280, toggle = false, mini = false, label } = {}) {
  const wrap = h('figure', { class: `bm${mini ? ' bm-mini' : ''}` });
  const summary = label || heatSummary(heat);
  wrap.setAttribute('role', 'img');
  wrap.setAttribute('aria-label', summary);
  const stage = h('div', { class: 'bm-stage' });
  wrap.append(stage);
  if (view === 'both') {
    stage.append(figure('front', heat, size, mini), figure('back', heat, size, mini));
    return wrap;
  }
  let cur = view;
  stage.append(figure(cur, heat, size, mini));
  if (!toggle) return wrap;
  wrap.removeAttribute('role');
  wrap.removeAttribute('aria-label');
  stage.setAttribute('role', 'img');
  stage.setAttribute('aria-label', summary);
  const btn = (v, text) => h('button', { type: 'button', class: 'bm-tab', 'aria-pressed': String(v === cur), 'data-v': v, onclick: () => set(v) }, text);
  const seg = h('div', { class: 'bm-seg', role: 'group', 'aria-label': 'Вигляд тіла' }, btn('front', 'Спереду'), btn('back', 'Ззаду'));
  function set(v) {
    if (v === cur) return;
    cur = v;
    seg.querySelectorAll('.bm-tab').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
    const next = figure(v, heat, size, mini);
    const old = stage.firstElementChild;
    if (reducedMotion() || !old?.animate) { stage.replaceChildren(next); return; }
    const dir = v === 'back' ? 1 : -1;
    old.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `perspective(600px) rotateY(${dir * 70}deg) scale(.96)` }], { duration: 180, easing: 'ease-in', fill: 'forwards' })
      .onfinish = () => {
        stage.replaceChildren(next);
        next.animate([{ opacity: 0, transform: `perspective(600px) rotateY(${-dir * 70}deg) scale(.96)` }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.22,1,.36,1)' });
      };
  }
  wrap.append(seg);
  return wrap;
}

// Legend: ember ramp strip with labels.
export function heatLegend(lo = 'Свіжі', hi = 'Навантажені') {
  return h('div', { class: 'bm-legend', 'aria-hidden': 'true' }, h('span', {}, lo), h('i', { class: 'bm-ramp' }), h('span', {}, hi));
}
