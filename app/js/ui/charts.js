// Spotter charts: rings, line, bars, heatmap, count-up. Pure SVG, CSP-safe
// (no style attributes: presentation via attributes, classes and CSSOM only).
import { h, svg } from './dom.js';

let uidN = 0;
const uid = p => `${p}${++uidN}`;
export const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const EASE = 'cubic-bezier(.22,1,.36,1)';

const nf = new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 1 });
export const fmtNum = n => nf.format(Math.round(n * 10) / 10);
export const fmtCompact = n => (Math.abs(n) >= 10000 ? `${nf.format(Math.round(n / 100) / 10)} т` : fmtNum(n));
const MONTHS = ['січ', 'лют', 'бер', 'кві', 'тра', 'чер', 'лип', 'сер', 'вер', 'жов', 'лис', 'гру'];
const MONTHS_G = ['січня', 'лютого', 'березня', 'квітня', 'травня', 'червня', 'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня'];
export const fmtDay = d => `${d.getDate()} ${MONTHS[d.getMonth()]}`;
export const fmtDayLong = d => `${d.getDate()} ${MONTHS_G[d.getMonth()]}`;

// Run fn once the element is on screen (or immediately without IntersectionObserver).
export function onVisible(el, fn, threshold = 0.25) {
  if (typeof IntersectionObserver !== 'function') { requestAnimationFrame(fn); return; }
  const io = new IntersectionObserver(entries => {
    if (entries.some(e => e.isIntersecting)) { io.disconnect(); fn(); }
  }, { threshold });
  io.observe(el);
}

// Number count-up into a text node. Respects reduced motion.
export function countUp(el, to, { format = fmtNum, duration = 900, from = 0 } = {}) {
  el.textContent = format(reducedMotion() ? to : from);
  if (reducedMotion() || to === from) { el.textContent = format(to); return el; }
  onVisible(el, () => {
    const t0 = performance.now();
    const step = t => {
      const k = Math.min(1, (t - t0) / duration);
      const e = 1 - Math.pow(1 - k, 3);
      el.textContent = format(k < 1 ? from + (to - from) * e : to);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
  return el;
}

function gradient(id, color, { x2 = 0, y2 = 1, light = 0.35 } = {}) {
  return svg('linearGradient', { id, x1: 0, y1: 0, x2, y2 },
    svg('stop', { offset: '0%', 'stop-color': color }),
    svg('stop', { offset: '100%', 'stop-color': mix(color, '#ffffff', light) }));
}
// Hex mix helper for gradient partners.
export function mix(a, b, t) {
  const p = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

// ---------- rings ----------
// Apple-style concentric activity rings. rings: [{ value, max, color, label }] outermost first.
export function rings({ rings: list = [], size = 160, stroke, gap } = {}) {
  const sw = stroke || Math.max(8, Math.round(size * 0.115));
  const g = gap ?? Math.max(2, Math.round(sw * 0.2));
  const c = size / 2;
  const defs = svg('defs');
  const body = [];
  const arcs = [];
  list.forEach((r, i) => {
    const rad = c - sw / 2 - i * (sw + g);
    if (rad <= sw / 2) return;
    const frac = r.max > 0 ? Math.max(0, r.value / r.max) : 0;
    const id = uid('rg');
    defs.append(svg('linearGradient', { id, gradientUnits: 'userSpaceOnUse', x1: c, y1: c - rad, x2: c, y2: c + rad },
      svg('stop', { offset: '0%', 'stop-color': mix(r.color, '#ffffff', 0.28) }),
      svg('stop', { offset: '100%', 'stop-color': r.color })));
    body.push(svg('circle', { cx: c, cy: c, r: rad, fill: 'none', stroke: mix(r.color, '#ffffff', 0.4), 'stroke-opacity': 0.3, 'stroke-width': sw, class: 'ring-track' }));
    const shown = Math.min(frac, 1);
    const arc = svg('circle', {
      cx: c, cy: c, r: rad, fill: 'none', stroke: `url(#${id})`, 'stroke-width': sw, 'stroke-linecap': 'round',
      pathLength: 100, 'stroke-dasharray': '100 100', 'stroke-dashoffset': shown > 0 ? 100 - Math.max(shown * 100, 0.01) : 100,
      transform: `rotate(-90 ${c} ${c})`, class: 'ring-arc', opacity: shown > 0 ? 1 : 0,
    });
    body.push(arc);
    // Overfilled ring: a dot at the end marks the second lap start (Apple-like).
    if (frac >= 1) {
      const ang = (frac % 1) * Math.PI * 2 - Math.PI / 2;
      body.push(svg('circle', { cx: c + rad * Math.cos(ang), cy: c + rad * Math.sin(ang), r: sw / 2, fill: r.color, class: 'ring-cap' }));
    }
    arcs.push([arc, shown]);
  });
  const label = list.map(r => `${r.label}: ${fmtNum(r.value)} з ${fmtNum(r.max)}`).join('; ');
  const el = svg('svg', { viewBox: `0 0 ${size} ${size}`, width: size, height: size, class: 'rings', role: 'img', 'aria-label': label }, defs, body);
  if (!reducedMotion()) {
    for (const [arc] of arcs) arc.setAttribute('stroke-dashoffset', 100);
    onVisible(el, () => arcs.forEach(([arc, shown], i) => {
      const to = 100 - Math.max(shown * 100, 0.01);
      const a = arc.animate([{ strokeDashoffset: 100 }, { strokeDashoffset: to }], { duration: 900, delay: i * 120, easing: EASE, fill: 'forwards' });
      a.onfinish = () => { arc.setAttribute('stroke-dashoffset', to); try { a.cancel(); } catch {} };
    }));
  }
  return el;
}

// ---------- line chart ----------
// Monotone cubic (Fritsch–Carlson): smooth without overshooting the data.
function monotonePath(pts) {
  const n = pts.length;
  if (n === 0) return '';
  if (n === 1) return `M${pts[0][0]},${pts[0][1]}`;
  const dx = [], dy = [], m = [];
  for (let i = 0; i < n - 1; i++) { dx[i] = pts[i + 1][0] - pts[i][0]; dy[i] = pts[i + 1][1] - pts[i][1]; m[i] = dx[i] ? dy[i] / dx[i] : 0; }
  const t = [m[0]];
  for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2;
  t[n - 1] = m[n - 2];
  for (let i = 0; i < n - 1; i++) {
    if (m[i] === 0) { t[i] = 0; t[i + 1] = 0; continue; }
    const a = t[i] / m[i], b = t[i + 1] / m[i], s = a * a + b * b;
    if (s > 9) { const k = 3 / Math.sqrt(s); t[i] = k * a * m[i]; t[i + 1] = k * b * m[i]; }
  }
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const h3 = dx[i] / 3;
    d += `C${(pts[i][0] + h3).toFixed(1)},${(pts[i][1] + t[i] * h3).toFixed(1)} ${(pts[i + 1][0] - h3).toFixed(1)},${(pts[i + 1][1] - t[i + 1] * h3).toFixed(1)} ${pts[i + 1][0].toFixed(1)},${pts[i + 1][1].toFixed(1)}`;
  }
  return d;
}

const niceStep = range => {
  const raw = range / 3;
  const p = Math.pow(10, Math.floor(Math.log10(raw || 1)));
  return [1, 2, 2.5, 5, 10].map(k => k * p).find(s => s >= raw) || p * 10;
};

// points: [{ x: Date, y: Number }]. opts: { color, height, width, unit, label, format }
export function lineChart(points, { color = '#FF5A1F', height = 180, width = 335, unit = 'кг', label = 'Робоча вага', format = fmtNum, compare } = {}) {
  const wrap = h('figure', { class: 'ch ch-line' });
  const data = (points || []).filter(p => p && p.x && Number.isFinite(p.y));
  if (!data.length) { wrap.append(h('p', { class: 'ch-empty' }, 'Ще немає збережених результатів')); return wrap; }
  const padL = 12, padR = 40, padT = 22, padB = 26;   // r2 #22: 12px inset so the first point is never clipped at the edge
  const W = width, H = height, iw = W - padL - padR, ih = H - padT - padB;
  const ys = data.map(p => p.y).concat(compare ? compare.map(p => p.y) : []);
  let lo = Math.min(...ys), hi = Math.max(...ys);
  if (hi === lo) { lo -= 5; hi += 5; }
  const step = niceStep(hi - lo);
  lo = Math.max(0, Math.floor(lo / step) * step); hi = Math.ceil(hi / step) * step;
  const t0 = +data[0].x, t1 = +data[data.length - 1].x;
  const X = d => padL + (data.length === 1 ? iw / 2 : ((+d - t0) / (t1 - t0 || 1)) * iw);
  const Y = v => padT + ih - ((v - lo) / (hi - lo)) * ih;
  const pts = data.map(p => [X(p.x), Y(p.y)]);
  const gid = uid('lg');
  const defs = svg('defs', {}, svg('linearGradient', { id: gid, x1: 0, y1: 0, x2: 0, y2: 1 },
    svg('stop', { offset: '0%', 'stop-color': color, 'stop-opacity': 0.32 }),
    svg('stop', { offset: '100%', 'stop-color': color, 'stop-opacity': 0 })));
  const grid = [];
  for (let v = lo; v <= hi + 1e-9; v += step) {
    grid.push(svg('line', { x1: padL, x2: padL + iw, y1: Y(v), y2: Y(v), class: 'ch-grid' }));
    grid.push(svg('text', { x: W - 2, y: Y(v) + 4, 'text-anchor': 'end', class: 'ch-tick' }, format(v)));
  }
  const line = monotonePath(pts);
  const area = `${line}L${pts[pts.length - 1][0].toFixed(1)},${padT + ih}L${pts[0][0].toFixed(1)},${padT + ih}Z`;
  const areaEl = svg('path', { d: area, fill: `url(#${gid})`, class: 'ch-area' });
  const lineEl = svg('path', { d: line, fill: 'none', stroke: color, 'stroke-width': 2.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', pathLength: 1, 'stroke-dasharray': '1 1', class: 'ch-path' });
  const cmp = compare && compare.length > 1 ? svg('path', { d: monotonePath(compare.map(p => [X(p.x), Y(p.y)])), fill: 'none', class: 'ch-compare' }) : null;
  // Min / max direct labels (sparingly): max above its point, min below, only when distinct.
  const iMax = data.reduce((b, p, i) => (p.y > data[b].y ? i : b), 0);
  const iMin = data.reduce((b, p, i) => (p.y < data[b].y ? i : b), 0);
  const lab = (i, above) => {
    const [x, y] = pts[i];
    const anchor = x < 24 ? 'start' : x > padL + iw - 24 ? 'end' : 'middle';
    return svg('text', { x, y: above ? y - 10 : y + 18, 'text-anchor': anchor, class: 'ch-val' }, format(data[i].y));
  };
  const labels = data[iMax].y === hi ? [] : [lab(iMax, true)];   // the top axis tick already says this value (it was printed twice)
  // Min label only when it sits mid-chart (at the edges the axis ticks/dates already carry it).
  if (data[iMin].y !== data[iMax].y && iMin > 0 && iMin < data.length - 1 && pts[iMin][1] < padT + ih - 20) labels.push(lab(iMin, false));
  const dots = data.length <= 16 ? pts.slice(0, -1).map(([x, y]) => svg('circle', { cx: x, cy: y, r: 2.5, class: 'ch-dot' })) : [];
  const [lx, ly] = pts[pts.length - 1];
  const last = svg('g', { class: 'ch-last' },
    svg('circle', { cx: lx, cy: ly, r: 9, fill: color, opacity: 0.18, class: 'ch-halo' }),
    svg('circle', { cx: lx, cy: ly, r: 5, fill: color, class: 'ch-end' }));
  const xl = [svg('text', { x: pts[0][0], y: H - 6, 'text-anchor': 'start', class: 'ch-axis' }, fmtDay(data[0].x))];
  if (data.length > 1) xl.push(svg('text', { x: lx, y: H - 6, 'text-anchor': 'end', class: 'ch-axis' }, fmtDay(data[data.length - 1].x)));
  if (data.length > 3) for (const f of [0.5]) { const i = Math.round((data.length - 1) * f); xl.push(svg('text', { x: pts[i][0], y: H - 6, 'text-anchor': 'middle', class: 'ch-axis' }, fmtDay(data[i].x))); }
  // Hover / scrub layer.
  const cross = svg('line', { x1: 0, x2: 0, y1: padT - 8, y2: padT + ih, class: 'ch-cross', opacity: 0 });
  const hot = svg('circle', { cx: 0, cy: 0, r: 5, fill: color, class: 'ch-hot', opacity: 0 });
  const hit = svg('rect', { x: 0, y: 0, width: W, height: H, fill: 'transparent', class: 'ch-hit' });
  const svgEl = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'ch-svg', 'aria-hidden': 'true', preserveAspectRatio: 'xMidYMid meet' },
    defs, grid, areaEl, cmp, lineEl, dots, labels, last, xl, cross, hot, hit);
  const tip = h('div', { class: 'ch-tip', 'aria-hidden': 'true' });
  const first = data[0].y, lastV = data[data.length - 1].y;
  const delta = lastV - first;
  const summary = `${label}: ${data.length} ${data.length === 1 ? 'тренування' : 'тренувань'}, від ${format(first)} до ${format(lastV)} ${unit}` +
    `${delta ? `, ${delta > 0 ? 'плюс' : 'мінус'} ${format(Math.abs(delta))} ${unit}` : ''}. Найбільше ${format(data[iMax].y)} ${unit}.`;
  wrap.append(svgEl, tip, h('figcaption', { class: 'sr' }, summary));
  wrap.setAttribute('role', 'img'); wrap.setAttribute('aria-label', summary);
  const show = ev => {
    const r = svgEl.getBoundingClientRect();
    if (!r.width) return;
    const sx = ((ev.clientX - r.left) / r.width) * W;
    let i = 0; let best = Infinity;
    pts.forEach(([x], j) => { const dd = Math.abs(x - sx); if (dd < best) { best = dd; i = j; } });
    const [x, y] = pts[i];
    cross.setAttribute('x1', x); cross.setAttribute('x2', x); cross.setAttribute('opacity', 1);
    hot.setAttribute('cx', x); hot.setAttribute('cy', y); hot.setAttribute('opacity', 1);
    tip.replaceChildren(h('b', { class: 'num' }, `${format(data[i].y)} ${unit}`), h('span', {}, fmtDay(data[i].x)));
    tip.style.top = `${(y / H) * 100}%`;
    tip.classList.add('on');
    const full = wrap.getBoundingClientRect().width || r.width, half = tip.offsetWidth / 2;   // r2 #22: keep the whole tooltip inside the plot with 8px padding
    const cx = ((x / W) * r.width) + (r.left - wrap.getBoundingClientRect().left);
    tip.style.left = `${Math.min(Math.max(cx, half + 8), full - half - 8)}px`;
  };
  const hide = () => { cross.setAttribute('opacity', 0); hot.setAttribute('opacity', 0); tip.classList.remove('on'); };
  svgEl.addEventListener('pointerdown', show);
  svgEl.addEventListener('pointermove', show);
  svgEl.addEventListener('pointerleave', hide);
  svgEl.addEventListener('pointercancel', hide);
  svgEl.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') setTimeout(hide, 1400); });
  if (reducedMotion()) { lineEl.setAttribute('stroke-dasharray', 'none'); }
  else {
    lineEl.setAttribute('stroke-dashoffset', 1);
    areaEl.setAttribute('opacity', 0);
    last.setAttribute('opacity', 0);
    onVisible(wrap, () => {
      const a = lineEl.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 1000, easing: EASE, fill: 'forwards' });
      a.onfinish = () => { lineEl.setAttribute('stroke-dashoffset', 0); lineEl.setAttribute('stroke-dasharray', 'none'); try { a.cancel(); } catch {} };
      const b = areaEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, delay: 350, fill: 'forwards' });
      b.onfinish = () => { areaEl.setAttribute('opacity', 1); try { b.cancel(); } catch {} };
      const c = last.animate([{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 420, delay: 900, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'forwards' });
      c.onfinish = () => { last.setAttribute('opacity', 1); try { c.cancel(); } catch {} };
    });
  }
  return wrap;
}

// ---------- bar chart ----------
// data: [{ label, value, current? }]. Rounded columns, current one highlighted in the accent.
export function barChart(data, { color = '#FF5A1F', height = 168, width = 335, unit = 'кг', format = fmtCompact, label = 'Обсяг за тиждень' } = {}) {
  const wrap = h('figure', { class: 'ch ch-bar' });
  const list = data || [];
  const W = width, H = height, padT = 24, padB = 24, ih = H - padT - padB;
  const n = list.length || 1;
  const slot = W / n;
  const bw = Math.min(24, slot * 0.56);
  const max = Math.max(1, ...list.map(d => d.value));
  const gid = uid('bg');
  const defs = svg('defs', {}, gradient(gid, color, { light: 0.25 }));
  const curIdx = list.findIndex(d => d.current);
  const bars = [];
  const geo = [];
  list.forEach((d, i) => {
    const x = i * slot + (slot - bw) / 2;
    const bh = d.value > 0 ? Math.max(6, (d.value / max) * ih) : 0;
    const y = padT + ih - bh;
    const r = Math.min(6, bw / 2, bh);
    geo.push([x + bw / 2, y]);
    // Ghost slot so empty weeks still read as a week.
    bars.push(svg('rect', { x, y: padT, width: bw, height: ih, rx: Math.min(6, bw / 2), class: 'ch-slot' }));
    if (bh > 0) {
      const p = `M${x},${padT + ih}V${y + r}Q${x},${y} ${x + r},${y}H${x + bw - r}Q${x + bw},${y} ${x + bw},${y + r}V${padT + ih}Z`;
      const bar = svg('path', { d: p, class: 'ch-barfill' + (d.current ? ' cur' : '') });
      if (d.current) bar.style.fill = `url(#${gid})`;
      bars.push(bar);
    }
    bars.push(svg('text', { x: x + bw / 2, y: H - 6, 'text-anchor': 'middle', class: 'ch-axis' + (d.current ? ' cur' : '') }, d.label));
  });
  // Direct labels: the current week and the best week.
  const iBest = list.reduce((b, d, i) => (d.value > (list[b]?.value ?? -1) ? i : b), 0);
  const tags = new Set([iBest, curIdx].filter(i => i >= 0 && list[i]?.value > 0));
  for (const i of tags) bars.push(svg('text', { x: geo[i][0], y: geo[i][1] - 8, 'text-anchor': 'middle', class: 'ch-val' + (i === curIdx ? ' cur' : '') }, format(list[i].value)));
  const avg = list.filter(d => !d.current && d.value > 0);
  const mean = avg.length ? avg.reduce((a, d) => a + d.value, 0) / avg.length : 0;
  if (mean > 0) {
    const y = padT + ih - (mean / max) * ih;
    bars.push(svg('line', { x1: 0, x2: W, y1: y, y2: y, class: 'ch-avg' }));
  }
  const svgEl = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'ch-svg', 'aria-hidden': 'true' }, defs, bars);
  const tip = h('div', { class: 'ch-tip', 'aria-hidden': 'true' });
  const summary = `${label}: ` + list.map(d => `${d.label} ${format(d.value)} ${unit}`).join(', ') + '.';
  wrap.append(svgEl, tip);
  wrap.setAttribute('role', 'img'); wrap.setAttribute('aria-label', summary);
  const show = ev => {
    const r = svgEl.getBoundingClientRect();
    if (!r.width) return;
    const i = Math.max(0, Math.min(n - 1, Math.floor(((ev.clientX - r.left) / r.width) * n)));
    const d = list[i]; if (!d) return;
    tip.replaceChildren(h('b', { class: 'num' }, `${format(d.value)} ${unit}`), h('span', {}, `${d.sets ?? 0} підх. · ${d.label}`));
    tip.style.left = `${(geo[i][0] / W) * 100}%`;
    tip.style.top = `${(Math.min(geo[i][1], padT + ih) / H) * 100}%`;
    tip.classList.add('on');
  };
  const hide = () => tip.classList.remove('on');
  svgEl.addEventListener('pointerdown', show);
  svgEl.addEventListener('pointermove', show);
  svgEl.addEventListener('pointerleave', hide);
  svgEl.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') setTimeout(hide, 1400); });
  if (!reducedMotion()) {
    const fills = [...svgEl.querySelectorAll('.ch-barfill')];
    fills.forEach(f => f.setAttribute('class', f.getAttribute('class') + ' grow'));
    onVisible(wrap, () => fills.forEach((f, i) => {
      const a = f.animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], { duration: 700, delay: i * 45, easing: EASE, fill: 'backwards' });
      a.onfinish = () => f.setAttribute('class', f.getAttribute('class').replace(' grow', ''));
    }));
  }
  return wrap;
}

// ---------- heatmap ----------
// days: [{ date, value, future? }] in chronological order starting on a Monday. Columns = weeks.
export function heatmap(days, { cell = 20, gap = 4, label = 'Календар тренувань' } = {}) {
  const wrap = h('figure', { class: 'ch ch-heat' });
  const list = days || [];
  const weeks = Math.ceil(list.length / 7);
  const left = 18, top = 18;
  const W = left + weeks * (cell + gap) - gap, H = top + 7 * (cell + gap) - gap;
  const max = Math.max(1, ...list.map(d => d.value));
  const level = v => (v <= 0 ? 0 : Math.min(4, 1 + Math.floor((v / max) * 3.999)));
  const kids = [];
  ['П', '', 'С', '', 'П', '', 'Н'].forEach((t, r) => t && kids.push(svg('text', { x: 0, y: top + r * (cell + gap) + cell * 0.7, class: 'ch-axis' }, t)));
  let lastMonth = -1;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  list.forEach((d, i) => {
    const col = Math.floor(i / 7), row = i % 7;
    const date = new Date(d.date);
    if (row === 0 && date.getMonth() !== lastMonth) {
      // Month label above the first column whose Monday is in a new month.
      if (col <= weeks - 2 || lastMonth === -1) kids.push(svg('text', { x: left + col * (cell + gap), y: 11, class: 'ch-axis' }, MONTHS[date.getMonth()]));
      lastMonth = date.getMonth();
    }
    const isToday = +date === +today;
    kids.push(svg('rect', {
      x: left + col * (cell + gap), y: top + row * (cell + gap), width: cell, height: cell, rx: 6,
      class: `hm hm-${d.future ? 'f' : level(d.value)}${isToday ? ' hm-today' : ''}`,
      'data-i': i,
    }));
  });
  const svgEl = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'ch-svg', 'aria-hidden': 'true' }, kids);
  const active = list.filter(d => d.value > 0).length;
  const summary = `${label}: ${active} ${active === 1 ? 'день' : active >= 2 && active <= 4 ? 'дні' : 'днів'} з тренуванням за ${weeks} тижнів.`;
  const legend = h('div', { class: 'hm-legend', 'aria-hidden': 'true' }, h('span', {}, 'Менше'),
    [0, 1, 2, 3, 4].map(l => h('i', { class: `hm-key hm-key-${l}` })), h('span', {}, 'Більше'));
  const tip = h('div', { class: 'ch-tip', 'aria-hidden': 'true' });
  wrap.append(svgEl, tip, legend);
  wrap.setAttribute('role', 'img'); wrap.setAttribute('aria-label', summary);
  const show = ev => {
    const t = ev.target.closest && ev.target.closest('rect.hm');
    if (!t) return;
    const i = +t.getAttribute('data-i'); const d = list[i];
    const date = new Date(d.date);
    tip.replaceChildren(h('b', {}, d.value ? `${d.value} підх.` : 'Відпочинок'), h('span', {}, fmtDayLong(date)));
    const col = Math.floor(i / 7), row = i % 7;
    tip.style.left = `${((left + col * (cell + gap) + cell / 2) / W) * 100}%`;
    tip.style.top = `${((top + row * (cell + gap)) / H) * 100}%`;
    tip.classList.add('on');
  };
  svgEl.addEventListener('pointerdown', show);
  svgEl.addEventListener('pointermove', show);
  svgEl.addEventListener('pointerleave', () => tip.classList.remove('on'));
  svgEl.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') setTimeout(() => tip.classList.remove('on'), 1400); });
  return wrap;
}

// Tiny trend line for list rows (no axes, no interaction).
export function sparkline(values, { color = '#FF5A1F', width = 64, height = 24 } = {}) {
  const v = (values || []).filter(Number.isFinite);
  if (v.length < 2) return svg('svg', { width, height, viewBox: `0 0 ${width} ${height}`, class: 'spark', 'aria-hidden': 'true' });
  const lo = Math.min(...v), hi = Math.max(...v);
  const pts = v.map((y, i) => [2 + (i / (v.length - 1)) * (width - 6), hi === lo ? height / 2 : 3 + (1 - (y - lo) / (hi - lo)) * (height - 6)]);
  const [lx, ly] = pts[pts.length - 1];
  return svg('svg', { width, height, viewBox: `0 0 ${width} ${height}`, class: 'spark', 'aria-hidden': 'true' },
    svg('path', { d: monotonePath(pts), fill: 'none', stroke: color, 'stroke-width': 2, 'stroke-linecap': 'round', class: 'spark-line' }),
    svg('circle', { cx: lx, cy: ly, r: 2.75, fill: color }));
}

// ---------- plate badge (achievements) ----------
// A bumper plate seen face-on: rim highlight, raised inner ring, steel hub, label in display type.
export function plateBadge(a, { size = 72 } = {}) {
  const c = size / 2, r = c - 1;
  const earned = !!a.date;
  const id = uid('pb');
  const defs = svg('defs', {},
    svg('radialGradient', { id: `${id}f`, cx: '38%', cy: '32%', r: '75%' },
      svg('stop', { offset: '0%', 'stop-color': earned ? '#FF9A5A' : 'currentColor', 'stop-opacity': earned ? 1 : 0.10 }),
      svg('stop', { offset: '100%', 'stop-color': earned ? '#E0430D' : 'currentColor', 'stop-opacity': earned ? 1 : 0.06 })),
    svg('linearGradient', { id: `${id}h`, x1: 0, y1: 0, x2: 0, y2: 1 },
      svg('stop', { offset: '0%', 'stop-color': '#E9E9EC' }), svg('stop', { offset: '100%', 'stop-color': '#8E8E96' })));
  const label = a.plate || '';
  return svg('svg', { viewBox: `0 0 ${size} ${size}`, width: size, height: size, class: 'plate-badge' + (earned ? ' on' : ''), role: 'img',
    'aria-label': `${a.title}: ${earned ? 'отримано' : 'ще попереду'}` },
    defs,
    svg('circle', { cx: c, cy: c, r, fill: `url(#${id}f)`, class: 'pb-body' }),
    svg('circle', { cx: c, cy: c, r: r - 1.5, fill: 'none', class: 'pb-rim', 'stroke-width': 1.5 }),
    svg('circle', { cx: c, cy: c, r: r * 0.72, fill: 'none', class: 'pb-ring', 'stroke-width': 1 }),
    svg('circle', { cx: c, cy: c, r: r * 0.2, fill: earned ? `url(#${id}h)` : 'none', class: 'pb-hub', 'stroke-width': 1 }),
    svg('circle', { cx: c, cy: c, r: r * 0.08, class: 'pb-hole' }),
    svg('text', { x: c, y: c - r * 0.47, 'text-anchor': 'middle', 'dominant-baseline': 'central', class: 'pb-label', 'font-size': size * (label.length > 2 ? 0.17 : 0.2) }, label));
}
