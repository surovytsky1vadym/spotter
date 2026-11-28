// Tiny DOM helpers. All text goes through textContent, so user input is never parsed as HTML.
export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style') Object.assign(el.style, v);
    else if (k === 'html') throw new Error('raw html not allowed');
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, v);
  }
  for (const kid of kids.flat(Infinity)) {
    if (kid == null || kid === false) continue;
    el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return el;
}

const SVG_NS = 'http://www.w3.org/2000/svg';
export function svg(tag, attrs = {}, ...kids) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) el.setAttribute(k, v);
  for (const kid of kids.flat()) if (kid) el.append(kid);
  return el;
}

// Line icons, 24px grid, stroke = currentColor.
const ICONS = {
  back: 'M15 5l-7 7 7 7',
  close: 'M6 6l12 12M18 6L6 18',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  swap: 'M7 7h11l-3-3M17 17H6l3 3',
  play: 'M8 5.5v13l11-6.5z',
  today: 'M4 10h16M8 3v4M16 3v4M5 6h14a1 1 0 011 1v12a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1z',
  history: 'M4 12a8 8 0 108-8 8 8 0 00-6 2.7M4 4v4h4M12 8v4l3 2',
  profile: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 20c1.5-3.5 4.5-5 8-5s6.5 1.5 8 5',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  share: 'M12 15V4M8 8l4-4 4 4M5 13v6a1 1 0 001 1h12a1 1 0 001-1v-6',
  bolt: 'M13 3L5 13h6l-1 8 8-10h-6z',
  moon: 'M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z',
  pain: 'M12 3v10M12 17.5v.5',
  skip: 'M6 5l9 7-9 7zM18 5v14',
  info: 'M12 11v6M12 7.5v.5',
  chevron: 'M9 5l7 7-7 7',
  retry: 'M4 12a8 8 0 1 0 2.5-5.8M4 4v5h5',
  home: 'M4 11l8-7 8 7M6 9.5V20h12V9.5',
  dumbbell: 'M3 10v4M6 8v8M18 8v8M21 10v4M6 12h12',
};
export function icon(name, size = 24) {
  return svg('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
    'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', class: 'icon' },
    svg('path', { d: ICONS[name] || '' }));
}

// Live region for toasts and validation.
let toastTimer;
export function toast(text) {
  const el = document.getElementById('toast');
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

// Bottom sheet with focus handling. Returns a close() function.
export function sheet(content, { label = '', onClose } = {}) {
  const prev = document.activeElement;
  const panel = h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': label, tabindex: '-1' },
    h('div', { class: 'sheet-grip', 'aria-hidden': 'true' }), content);
  const scrim = h('div', { class: 'scrim', onclick: e => { if (e.target === scrim) close(); } }, panel);
  const onKey = e => { if (e.key === 'Escape') close(); };
  function close() {
    document.removeEventListener('keydown', onKey);
    scrim.classList.add('leaving');
    setTimeout(() => scrim.remove(), 180);
    document.getElementById('app').inert = false;
    if (prev && prev.focus) prev.focus();
    onClose && onClose();
  }
  document.addEventListener('keydown', onKey);
  document.body.append(scrim);
  document.getElementById('app').inert = true;
  requestAnimationFrame(() => (panel.querySelector('[autofocus]') || panel).focus());
  return close;
}

// Confirm dialog as a sheet. Resolves true/false.
export function confirmSheet({ title, text, ok, cancel = 'Скасувати', danger = false }) {
  return new Promise(resolve => {
    let done = false;
    const finish = v => { if (!done) { done = true; resolve(v); close(); } };
    const close = sheet(h('div', { class: 'sheet-body' },
      h('h2', { class: 'sheet-title' }, title),
      text && h('p', { class: 'sheet-text' }, text),
      h('div', { class: 'sheet-actions' },
        h('button', { class: danger ? 'btn btn-danger' : 'btn btn-primary', onclick: () => finish(true), autofocus: true }, ok),
        h('button', { class: 'btn btn-quiet', onclick: () => finish(false) }, cancel))),
      { label: title, onClose: () => { if (!done) { done = true; resolve(false); } } });
  });
}

export const fmtDate = (iso, opts = { day: 'numeric', month: 'long' }) =>
  new Intl.DateTimeFormat('uk-UA', opts).format(new Date(iso));

export const fmtKg = n => new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 1 }).format(n);

// Ukrainian plural: plural(5, ['вправа','вправи','вправ'])
export function plural(n, [one, few, many]) {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}

export const isStandalone = () =>
  matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

export const isIOS = () =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
