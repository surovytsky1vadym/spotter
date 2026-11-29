// Anatomical body map with ember heat. Paths from ui/bodymap-paths.js (illustrator).
// bodyMap({ heat: { muscle: 0..1 }, view: 'front'|'back'|'both', size, toggle, mini, label })
import { h, svg } from './dom.js';
import { VIEWBOX, BODY } from './bodymap-paths.js';
import { MUSCLE } from '../data/labels.js';
import { reducedMotion, mix } from './charts.js';

let n = 0;
const [, , VW, VH] = VIEWBOX.split(/\s+/).map(Number);

// Readiness ramp (owner request): green = recovered / ready, amber = middling, red = fatigued / sore.
const STOPS = [[0, '#34D399'], [0.5, '#FFB020'], [1, '#E5484D']];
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

function figure(view, heat, size, mini, crop, flat, tint) {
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
      if (t > 0.02 && tint) {
        // tile: one family colour (var(--fam)); secondary = lighter tint of it, never the green→red scale
        parts.append(svg('path', { d, class: `bm-m bm-hot bm-tint-${tint[m] === 'secondary' ? 2 : 1}`, 'data-m': m }));
      } else if (t > 0.02) {
        const c = heatColor(t);
        parts.append(svg('path', { d, fill: c, 'fill-opacity': (0.55 + 0.45 * t).toFixed(2), class: 'bm-m bm-hot', 'data-m': m }));
        if (t > 0.45 && !flat) glow.append(svg('path', { d, fill: c, 'fill-opacity': ((t - 0.45) * 0.9).toFixed(2) }));
      } else {
        parts.append(svg('path', { d, class: 'bm-m bm-base', 'data-m': m }));
      }
    }
  }
  const [, , cw, ch] = crop ? crop.split(/\s+/).map(Number) : [0, 0, VW, VH];
  const w = Math.round(size * cw / ch);
  return svg('svg', { viewBox: crop || VIEWBOX, width: w, height: size, preserveAspectRatio: 'xMidYMid slice', class: `bm-svg bm-${view}`, 'aria-hidden': 'true' }, defs,
    svg('path', { d: body.outline, fill: `url(#${id}s)`, class: 'bm-sil' }),
    svg('path', { d: body.outline, fill: 'none', class: 'bm-rim' }),
    glow, parts);
}

export function heatSummary(heat, { hotLabel = 'Найбільше навантаження', none = 'Ще без навантаження' } = {}) {
  const hot = Object.entries(heat || {}).filter(([, v]) => v > 0.05).sort((a, b) => b[1] - a[1]).map(([m]) => MUSCLE[m] || m);
  return hot.length ? `${hotLabel}: ${hot.slice(0, 5).join(', ')}.` : `${none}.`;
}

// Zoomed crops of the 200×420 figure, for small exercise tiles.
export const REGION_CROP = {
  upper: '38 52 124 124', arms: '24 62 152 152', core: '58 86 84 84', lower: '40 196 120 120', calves: '52 290 96 96',
};
const MUSCLE_REGION = {
  chest: 'upper', back: 'upper', lats: 'upper', shoulders: 'upper', side_delts: 'upper', rear_delts: 'upper',
  biceps: 'arms', triceps: 'arms', core: 'core', quads: 'lower', hamstrings: 'lower', glutes: 'lower', calves: 'calves',
};
const BACK_MUSCLES = new Set(['back', 'lats', 'rear_delts', 'triceps', 'hamstrings', 'glutes', 'calves']);
export const viewFor = m => (BACK_MUSCLES.has(m) ? 'back' : 'front');

// Rendered exercise tile: the worked region of the figure, zoomed, primary muscle hot, synergists warm.
// Neutral surface with a faint family wash (critique G1: replaces YouTube stills as UI imagery).
export function muscleTile(muscle, { secondary = [], size = 48, family = 'full', cls = '' } = {}) {
  const heat = { [muscle]: 0.72, ...Object.fromEntries(secondary.filter(m => m !== muscle).map(m => [m, 0.3])) };
  const box = h('span', { class: `bm-tile c-${family} ${cls}`.trim(), 'aria-hidden': 'true' });
  box.style.width = box.style.height = `${size}px`;
  const tint = { [muscle]: 'primary', ...Object.fromEntries(secondary.filter(m => m !== muscle).map(m => [m, 'secondary'])) };
  box.append(figure(viewFor(muscle), heat, size, true, REGION_CROP[MUSCLE_REGION[muscle] || 'upper'], true, tint));
  return box;
}

// Tappable muscle picker map (front + back). onPick(muscle|null). selected: muscle key.
export function musclePickerMap({ selected = null, size = 260, onPick } = {}) {
  const heat = selected ? { [selected]: 1 } : {};
  const wrap = h('div', { class: 'bm bm-pick' });
  const stage = h('div', { class: 'bm-stage' }, figure('front', heat, size, false), figure('back', heat, size, false));
  stage.addEventListener('click', e => {
    const p = e.target.closest && e.target.closest('[data-m]');
    if (!p) return;
    const m = p.getAttribute('data-m');
    onPick?.(m === selected ? null : m);
  });
  wrap.append(stage);
  return wrap;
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

// Legend: green→red ramp strip with labels.
export function heatLegend(lo = 'Відновлено', hi = 'Втома') {
  return h('div', { class: 'bm-legend', 'aria-hidden': 'true' }, h('span', {}, lo), h('i', { class: 'bm-ramp' }), h('span', {}, hi));
}

// Injury picker: front + back figure with tappable joint hotspots. Area ids match AREAS (knee, lower_back, ...).
// Left/right are one area (mirrored). The visible list of checkboxes in the quiz stays as the accessible fallback.
const INJURY_SPOTS = {
  front: [['neck', 100, 56, 14], ['shoulder', 52, 92, 17, true], ['elbow', 45, 152, 15, true], ['wrist', 40, 206, 14, true], ['hip', 74, 206, 16, true], ['knee', 74, 296, 17, true]],
  back: [['neck', 100, 56, 14], ['shoulder', 52, 92, 17, true], ['elbow', 45, 152, 15, true], ['lower_back', 100, 172, 22], ['hip', 74, 214, 16, true], ['knee', 74, 296, 17, true]],
};
export function injuryMap({ selected = [], size = 320, onToggle } = {}) {
  const wrap = h('div', { class: 'bm bm-inj' });
  const stage = h('div', { class: 'bm-stage' });
  const spots = [];
  for (const view of ['front', 'back']) {
    const fig = figure(view, {}, size, false, null, true);
    const g = svg('g', { class: 'inj-spots' });
    for (const [id, x, y, r, mirror] of INJURY_SPOTS[view]) {
      for (const cx of mirror ? [x, 200 - x] : [x]) {
        const c = svg('g', { class: 'inj-spot', 'data-a': id, transform: `translate(${cx} ${y})` },
          svg('circle', { class: 'inj-hit', r: r + 4 }), svg('circle', { class: 'inj-halo', r }), svg('circle', { class: 'inj-dot', r: 4.5 }));
        g.append(c); spots.push(c);
      }
    }
    fig.append(g);
    stage.append(fig);
  }
  const paint = sel => spots.forEach(c => c.classList.toggle('on', sel.includes(c.getAttribute('data-a'))));
  stage.addEventListener('click', e => {
    const p = e.target.closest && e.target.closest('[data-a]');
    if (p) onToggle?.(p.getAttribute('data-a'));
  });
  paint(selected);
  wrap.append(stage);
  wrap.paint = paint;
  return wrap;
}
