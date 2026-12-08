// Shared UI kit (Builder A). B's views import from here; keep signatures stable.
import { h, svg } from './dom.js';
import { icon, brandMark } from './icons.js';
import { registerSheet } from '../core/router.js';
import { animate, EASE, reduced, haptic } from '../core/motion.js';
import { FAMILY_COLOR, MUSCLE_FAMILY, GENDERS, TERMS } from '../data/labels.js';
import { PHOTOS, dayPhoto, focusOf } from '../data/photos.js';
import { muscleTile as bmTile } from './bodymap.js';
import { DAY_TYPES } from '../data/splits.js';
import { load } from '../core/state.js';

// ---------- buttons ----------
// variant: primary | secondary | quiet | danger | glass ; size: lg | md | sm
export function button(label, { variant = 'primary', size = 'md', icon: ic, iconRight, onClick, href, type = 'button', cls = '', attrs = {} } = {}) {
  const kids = [ic && icon(ic, size === 'sm' ? 18 : 20), label != null && h('span', { class: 'btn-label' }, label), iconRight && icon(iconRight, 18)];
  const c = `btn btn-${variant} btn-${size} ${cls}`.trim();
  if (href) return h('a', { class: c, href, onclick: onClick, ...attrs }, kids);
  return h('button', { class: c, type, onclick: onClick, ...attrs }, kids);
}
export const iconButton = (name, label, onClick, { cls = '', size = 22, variant = 'glass' } = {}) =>
  h('button', { class: `icon-btn icon-btn-${variant} ${cls}`.trim(), type: 'button', 'aria-label': label, onclick: onClick }, icon(name, size));

export const chip = (text, { color, cls = '', ic } = {}) =>
  h('span', { class: `chip ${color ? 'chip-' + color : ''} ${cls}`.trim() }, ic && icon(ic, 14), text);

export const tag = (text, cls = '') => h('span', { class: `tag ${cls}`.trim() }, text);

// ---------- toast (Dynamic-Island-like pill at the top) ----------
let toastTimer;
export function toast(text, { tone = 'default', ic, ms = 2600, action } = {}) {
  const el = document.getElementById('toast');
  if (!el) return;
  // action: { label, onClick } adds a text button (undo); the toast then waits a bit longer and takes taps.
  const act = action && h('button', { type: 'button', class: 'toast-action', onclick: () => { clearTimeout(toastTimer); el.classList.remove('show'); action.onClick(); } }, action.label);
  el.replaceChildren(ic || tone !== 'default' ? icon(ic || (tone === 'error' ? 'info' : 'check'), 18) : '', h('span', { class: 'toast-text' }, text), act || '');
  el.dataset.tone = tone;
  el.classList.toggle('has-action', !!act);
  el.classList.remove('show');
  void el.offsetWidth;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), act ? Math.max(ms, 5000) : ms);
}
// Jargon with a dotted underline: a tap opens a one-sentence explanation sheet.
export function term(label, key, { cls = '' } = {}) {
  const t = TERMS[key];
  if (!t) return label;
  return h('button', { type: 'button', class: `term ${cls}`.trim(), 'aria-label': `Що таке ${t.title}?`, onclick: ev => {
    ev.preventDefault(); ev.stopPropagation();
    let close;
    close = sheet(h('div', { class: 'sheet-body' }, sheetHead(t.title, { sub: t.text, close: () => close() })), { label: t.title });
  } }, label);
}
export const hideToast = () => document.getElementById('toast')?.classList.remove('show');

// ---------- sheets ----------
// sheet(content, { label, detent: 'auto'|'large'|'full', onClose, cls, dismissible })
// Grabber + drag-to-dismiss (pointer events), glass scrim, focus trap via inert. Returns close().
const openSheets = [];
export function sheet(content, { label = '', detent = 'auto', onClose, cls = '', dismissible = true } = {}) {
  const prev = document.activeElement;
  const scroll = h('div', { class: 'sheet-scroll' }, content);
  const grab = h('div', { class: 'sheet-grabber', 'aria-hidden': 'true' }, h('span'));
  const panel = h('div', { class: `sheet sheet-${detent} ${cls}`.trim(), role: 'dialog', 'aria-modal': 'true', 'aria-label': label, tabindex: '-1' }, grab, scroll);
  const scrim = h('div', { class: 'scrim' }, panel);
  scrim.addEventListener('click', e => { if (e.target === scrim && dismissible) close(); });
  const onKey = e => { if (e.key === 'Escape' && dismissible && openSheets[openSheets.length - 1] === close) close(); };
  let closed = false;
  function close() {
    if (closed) return; closed = true;
    document.removeEventListener('keydown', onKey);
    openSheets.splice(openSheets.indexOf(close), 1);
    unregister();
    scrim.classList.add('leaving');
    const t = panel.getBoundingClientRect().top;
    const a = animate(panel, [{ transform: getComputedStyle(panel).transform === 'none' ? 'translateY(0)' : getComputedStyle(panel).transform }, { transform: `translateY(${innerHeight - t + 40}px)` }], { duration: 300, easing: EASE.ios });
    animate(scrim, [{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: 'ease-out' });
    Promise.resolve(a.finished).catch(() => {}).then(() => scrim.remove());
    setTimeout(() => scrim.remove(), 420);
    if (!openSheets.length) { const app = document.getElementById('app'); if (app) app.inert = false; }
    if (prev && prev.focus && prev.isConnected) prev.focus({ preventScroll: true });
    onClose && onClose();
  }
  document.addEventListener('keydown', onKey);
  document.body.append(scrim);
  openSheets.push(close);
  const unregister = registerSheet(close);
  const app = document.getElementById('app'); if (app) app.inert = true;
  animate(scrim, [{ opacity: 0 }, { opacity: 1 }], { duration: 280, easing: 'ease-out' });
  animate(panel, [{ transform: 'translateY(100%)' }, { transform: 'translateY(0)' }], { duration: 460, easing: EASE.ios, fill: 'none' });
  requestAnimationFrame(() => (panel.querySelector('[autofocus],[data-autofocus]') || panel).focus({ preventScroll: true }));
  if (dismissible) dragToDismiss(panel, scroll, close);
  return close;
}

function dragToDismiss(panel, scroll, close) {
  let y0 = null, dy = 0, t0 = 0, dragging = false, id = null;
  panel.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    const onGrab = e.target.closest('.sheet-grabber, .sheet-head');
    if (!onGrab && scroll.scrollTop > 0) return;
    if (!onGrab && e.target.closest('input, textarea, select, iframe, [data-nodrag]')) return;
    y0 = e.clientY; dy = 0; t0 = performance.now(); dragging = false; id = e.pointerId;
  });
  panel.addEventListener('pointermove', e => {
    if (y0 == null || e.pointerId !== id) return;
    const d = e.clientY - y0;
    if (!dragging && d > 8) { dragging = true; try { panel.setPointerCapture(id); } catch {} panel.classList.add('dragging'); }
    if (!dragging) return;
    dy = Math.max(0, d) + Math.min(0, d) * .2;
    panel.style.transform = `translateY(${dy}px)`;
  });
  const end = e => {
    if (y0 == null || (e && e.pointerId !== id)) return;
    const v = dy / Math.max(1, performance.now() - t0);
    y0 = null; panel.classList.remove('dragging');
    if (!dragging) return;
    dragging = false;
    if (dy > 110 || v > .6) { close(); return; }
    const from = panel.style.transform; panel.style.transform = '';
    animate(panel, [{ transform: from }, { transform: 'translateY(0)' }], { duration: 380, easing: EASE.spring, fill: 'none' });
  };
  panel.addEventListener('pointerup', end);
  panel.addEventListener('pointercancel', end);
  // A drag that started on a button must not also click it.
  panel.addEventListener('click', e => { if (dy > 8) { e.stopPropagation(); e.preventDefault(); dy = 0; } }, true);
}

export const sheetHead = (title, { sub, close, kicker } = {}) => h('div', { class: 'sheet-head' },
  h('div', { class: 'min0' }, kicker && h('p', { class: 'kicker' }, kicker), h('h2', { class: 'sheet-title' }, title), sub && h('p', { class: 'sheet-sub' }, sub)),
  close && iconButton('close', 'Закрити', close, { variant: 'soft', size: 18, cls: 'sheet-x' }));

// Confirm dialog as a sheet. Resolves true/false.
export function confirmSheet({ title, text, ok, cancel = 'Скасувати', danger = false, ic }) {
  return new Promise(resolve => {
    let done = false;
    const finish = v => { if (!done) { done = true; resolve(v); close(); } };
    const close = sheet(h('div', { class: 'sheet-body sheet-confirm' },
      h('h2', { class: 'sheet-title' }, title),
      text && h('p', { class: 'sheet-text' }, text),
      h('div', { class: 'sheet-actions' },
        h('button', { class: danger ? 'btn btn-danger btn-lg' : 'btn btn-primary btn-lg', type: 'button', onclick: () => finish(true) }, ok),
        h('button', { class: 'btn btn-quiet btn-lg', type: 'button', onclick: () => finish(false) }, cancel))),
    { label: title, onClose: () => { if (!done) { done = true; resolve(false); } } });
  });
}

// ---------- segmented control (sliding thumb) ----------
export function segmented({ options, value, onChange, label, cls = '', size = 'md' }) {
  const wrap = h('div', { class: `seg seg-${size} ${cls}`.trim(), role: 'radiogroup', 'aria-label': label });
  const thumb = h('span', { class: 'seg-thumb', 'aria-hidden': 'true' });
  wrap.append(thumb);
  const btns = options.map(o => {
    const b = h('button', { type: 'button', class: 'seg-btn', role: 'radio', 'aria-checked': String(o.id === value), 'aria-label': o.aria || null,
      onclick: () => { set(o.id); onChange && onChange(o.id); } }, o.label);
    wrap.append(b);
    return b;
  });
  const place = () => {
    const i = options.findIndex(o => o.id === value);
    wrap.classList.toggle('has-value', i >= 0);
    if (i < 0) return;
    const b = btns[i];
    thumb.style.width = b.offsetWidth + 'px';
    thumb.style.transform = `translateX(${b.offsetLeft}px)`;
  };
  function set(v) {
    value = v;
    btns.forEach((b, i) => b.setAttribute('aria-checked', String(options[i].id === v)));
    place(); haptic(6);
  }
  requestAnimationFrame(place);
  new ResizeObserver(place).observe(wrap);
  wrap.set = set;
  return wrap;
}

// ---------- headers ----------
// Large-title header: compact glass bar (back / title / trailing) + 34px large title that collapses on scroll.
export function navHeader({ title, back, onBack, trailing, large = true, kicker, sub, cls = '' }) {
  const backBtn = (back || onBack) && h('button', { class: 'nav-back', type: 'button', 'aria-label': 'Назад', onclick: onBack || (() => import('../core/router.js').then(r => r.go(back, { dir: 'pop', replace: true }))) },
    icon('back', 24));
  const bar = h('header', { class: `nav-bar ${large ? 'is-large' : 'is-compact'} ${cls}`.trim() },
    h('div', { class: 'nav-side' }, backBtn || null),
    h('p', { class: 'nav-title', 'aria-hidden': large ? 'true' : null }, title),
    h('div', { class: 'nav-side nav-trailing' }, trailing || null));
  if (!large) return bar;
  const lt = h('div', { class: 'large-title' },
    kicker && h('p', { class: 'kicker' }, kicker),
    h('h1', { class: 'lt-text' }, title),
    sub && h('p', { class: 'lt-sub' }, sub));
  return h('div', { class: 'nav-wrap' }, bar, lt);
}

// Called by the router after mount: collapse large titles on scroll.
export function wireHeader(viewEl) {
  const bar = viewEl.querySelector('.nav-bar');
  if (!bar) return;
  const lt = viewEl.querySelector('.large-title');
  const on = () => {
    const y = viewEl.scrollTop;
    bar.classList.toggle('scrolled', y > 4);
    if (lt) bar.classList.toggle('show-title', y > lt.offsetTop + lt.offsetHeight - 52);
  };
  viewEl.addEventListener('scroll', on, { passive: true });
  on();
}

// One large-title header for all four tab roots (Home / Progress / Library / Profile).
// 34/800 title right under the status bar, optional kicker, optional trailing node (avatar).
// A compact glass bar (title only) fades in once the large title scrolls away; it takes no space before that.
export function tabHeader({ title, kicker, trailing } = {}) {
  const bar = navHeader({ title, large: false, cls: 'tab-compact b-tabcompact' });
  const head = h('header', { class: 'tab-head' },
    h('div', { class: 'tab-head-text' }, kicker && h('p', { class: 'tab-kicker' }, kicker), h('h1', { class: 'lt-text' }, title)),
    trailing || null);
  const onMount = el => {
    const on = () => bar.classList.toggle('solid', el.scrollTop > head.offsetTop + head.offsetHeight - 40);
    el.addEventListener('scroll', on, { passive: true }); on();
  };
  return { node: h('div', { class: 'tab-wrap' }, bar, head), onMount };
}

// ---------- tab bar (floating glass pill + Ember Train button) ----------
const TABS = [
  ['home', 'Головна', 'home'], ['progress', 'Прогрес', 'progress'], null, ['library', 'Вправи', 'library'], ['profile', 'Профіль', 'profile'],
];
export function tabbar({ onTab, onTrain }) {
  const items = TABS.map(t => {
    if (!t) {
      return h('button', { class: 'tab-train', type: 'button', 'aria-label': 'Тренування', onclick: onTrain },
        h('span', { class: 'tab-train-glow', 'aria-hidden': 'true' }), brandMark(28));
    }
    const [id, label, ic] = t;
    return h('a', { class: 'tab', href: `#/${id}`, 'data-tab': id, 'aria-label': label, onclick: e => { e.preventDefault(); onTab(id); } },
      h('span', { class: 'tab-ic' }, icon(ic, 24)), h('span', { class: 'tab-label' }, label));
  });
  const nav = h('nav', { class: 'tabbar', 'aria-label': 'Розділи' }, h('div', { class: 'tabbar-pill' }, items));
  nav.setActive = id => nav.querySelectorAll('.tab').forEach(a => {
    const on = a.dataset.tab === id;
    a.classList.toggle('active', on);
    if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  return nav;
}

// ---------- rings (fallback when B's charts.js isn't loaded) ----------
export function ringsFallback({ rings, size = 120 }) {
  const stroke = Math.max(9, size * .11), gap = 3;
  const kids = [];
  rings.forEach((r, i) => {
    const rad = size / 2 - stroke / 2 - i * (stroke + gap);
    const c = 2 * Math.PI * rad;
    const p = Math.min(1, r.max ? r.value / r.max : 0);
    kids.push(svg('circle', { cx: size / 2, cy: size / 2, r: rad, fill: 'none', stroke: r.color, 'stroke-opacity': .3, 'stroke-width': stroke }));
    const arc = svg('circle', { cx: size / 2, cy: size / 2, r: rad, fill: 'none', stroke: r.color, 'stroke-width': stroke, 'stroke-linecap': 'round',
      'stroke-dasharray': `${c} ${c}`, 'stroke-dashoffset': String(c * (1 - p)), transform: `rotate(-90 ${size / 2} ${size / 2})`, class: 'ring-arc' });
    kids.push(arc);
  });
  return svg('svg', { viewBox: `0 0 ${size} ${size}`, width: size, height: size, class: 'rings', role: 'img',
    'aria-label': rings.map(r => `${r.label}: ${r.value} з ${r.max}`).join(', ') }, kids);
}

// ---------- photos & covers ----------
// Keys: 'day:<dayType>', 'goal:<id>', 'loc:<id>', 'onb:<1-3>', 'empty'.
const DARK_PHOTOS = new Set([PHOTOS.day.full, PHOTOS.location.gym]);
// A home-only user never sees gym photography: day covers fall back to the home photo (key suffix ':home' / ':gym' forces it).
const homeOnly = () => { try { const s = load(); return (s.settings?.location || s.profile?.location) === 'home'; } catch { return false; } };
export function photoFor(key) {
  const [g, k, force] = String(key).split(':');
  let src = null;
  if (g === 'day') src = (force ? force === 'home' : homeOnly()) ? PHOTOS.location.home : dayPhoto(k);
  else if (g === 'goal') src = PHOTOS.goal[k];
  else if (g === 'loc') src = PHOTOS.location[k];
  else if (g === 'onb') src = PHOTOS.onboarding[+k - 1];
  else if (g === 'empty') src = homeOnly() ? PHOTOS.location.home : PHOTOS.empty;
  return src ? { src, pos: focusOf(src), dark: DARK_PHOTOS.has(src) } : null;
}
export const dayPhotoKey = dayType => 'day:' + dayType;
export const setPhotos = () => {};

// Photo cover with gradient placeholder underneath (always looks intentional), scrim on top.
export function cover({ key, family = 'full', cls = '', kenBurns = false, scrim = 'bottom', vt } = {}) {
  const p = key ? photoFor(key) : null;
  const el = h('div', { class: `cover c-${family} ${kenBurns ? 'ken' : ''} scrim-${scrim} ${cls}`.trim(), 'aria-hidden': 'true' },
    h('div', { class: 'cover-art' }, plateArt()));
  if (vt) el.style.viewTransitionName = vt;
  if (p) {
    const img = h('img', { class: 'cover-img', src: p.src, alt: '', decoding: 'async', draggable: 'false' });
    if (p.pos) img.style.objectPosition = p.pos;
    if (p.dark) el.classList.add('photo-dark');
    img.addEventListener('load', () => el.classList.add('loaded'));
    img.addEventListener('error', () => img.remove());
    el.append(img);
  }
  el.append(h('div', { class: 'cover-scrim' }));
  return el;
}
// Decorative oversize bumper-plate rings for placeholder covers.
function plateArt() {
  return svg('svg', { viewBox: '0 0 400 300', preserveAspectRatio: 'xMidYMid slice', class: 'plate-art' },
    svg('circle', { cx: 320, cy: 90, r: 150, class: 'pa-1' }),
    svg('circle', { cx: 320, cy: 90, r: 104, class: 'pa-2' }),
    svg('circle', { cx: 320, cy: 90, r: 26, class: 'pa-3' }),
    svg('circle', { cx: 320, cy: 90, r: 10, class: 'pa-4' }));
}

// Rendered muscle-map tile for an exercise (critique G1: replaces video stills as UI imagery).
// The SVG markup is generated once per exercise id + size, then re-instantiated with fresh gradient ids.
const TILE_CACHE = new Map();
let tileN = 0;
export function muscleTile(e, size = 48, { cls = '' } = {}) {
  if (!e) e = {};
  const key = `${e.id || e.muscle}:${size}`;
  let html = TILE_CACHE.get(key);
  if (!html) {
    html = bmTile(e.muscle, { secondary: e.secondary || [], size, family: MUSCLE_FAMILY[e.muscle] || 'full' }).innerHTML;
    TILE_CACHE.set(key, html);
  }
  const box = h('span', { class: `bm-tile c-${MUSCLE_FAMILY[e.muscle] || 'full'} ${cls}`.trim(), 'aria-hidden': 'true' });
  box.style.width = box.style.height = `${size}px`;
  box.innerHTML = html.replace(/bm\d+(s|g)\b/g, `bmt${++tileN}$1`);
  return box;
}

// Exercise marker: a 8px dot in the muscle-family colour. Replaces the 40-56px torso tiles (13 near-identical chest rows carried no information).
export const muscleDot = (e, { cls = '' } = {}) => h('span', { class: `mdot c-${MUSCLE_FAMILY[e?.muscle] || 'full'} ${cls}`.trim(), 'aria-hidden': 'true' });

// YouTube Short thumbnail (vertical video inside a 4:3 frame → cropped by CSS).
// r2 #15: the app's own poster covers a player frame until it has loaded, so no foreign thumbnail (creator avatar, burned-in headline) shows
export function playerPoster(frame) {
  const p = h('div', { class: 'player-poster', 'aria-hidden': 'true' }, icon('play', 28));
  frame.addEventListener('load', () => setTimeout(() => { p.classList.add('gone'); setTimeout(() => p.remove(), 350); }, 900));
  return p;
}

export function ytThumb(videoId, { cls = '', onError } = {}) {
  const wrap = h('span', { class: `yt-thumb ${cls}`.trim() });
  if (!videoId) { wrap.classList.add('none'); wrap.append(icon('dumbbell', 22)); return wrap; }
  const img = h('img', { src: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`, alt: '', loading: 'lazy', decoding: 'async', referrerpolicy: 'no-referrer', width: 480, height: 360 });
  img.addEventListener('error', () => { wrap.classList.add('none'); img.remove(); wrap.append(icon('dumbbell', 22)); onError && onError(); });
  wrap.append(img);
  return wrap;
}

// ---------- bumper plates ----------
// Realistic bumper plate profile (side view): body + rim highlight + hub.
function plateRect(x, y, w, hgt, color, { ghost = false, cls = '' } = {}) {
  if (ghost) return svg('rect', { x, y, width: w, height: hgt, rx: Math.min(4, w / 2), class: 'plate-ghost ' + cls });
  return svg('g', { class: 'plate ' + cls },
    svg('rect', { x, y, width: w, height: hgt, rx: Math.min(4, w / 2), fill: color }),
    svg('rect', { x: x + 1.2, y: y + 3, width: Math.max(1, w * .22), height: hgt - 6, rx: 1, fill: '#fff', 'fill-opacity': .28 }),
    svg('rect', { x, y: y + hgt * .5 - 5, width: w, height: 10, fill: '#000', 'fill-opacity': .18 }));
}
// Barbell with one plate pair per finished set; planned sets show as ghosts.
export function barbell({ planned, done, color = FAMILY_COLOR.full, colors = null, label = true, width = 260, home = false } = {}) {
  if (home) return dumbbells({ planned, done, color, label, width });
  const W = width, H = 72, cx = W / 2, pw = 10, gap = 3;
  const kids = [svg('rect', { x: 4, y: H / 2 - 2.5, width: W - 8, height: 5, rx: 2.5, class: 'bar-steel' })];
  const n = Math.min(planned, 8);
  for (let i = 0; i < n; i++) {
    const filled = i < done;
    const off = 34 + i * (pw + gap);
    const ph = H - 10 - Math.max(0, i - 3) * 6;
    for (const x of [cx - off - pw, cx + off]) kids.push(plateRect(x, (H - ph) / 2, pw, ph, colors ? colors[i % colors.length] : color, { ghost: !filled, cls: filled && i === done - 1 ? 'just' : '' }));
  }
  kids.push(svg('rect', { x: cx - 28, y: H / 2 - 4, width: 56, height: 8, rx: 3, class: 'bar-grip' }));
  kids.push(svg('rect', { x: cx - 32, y: H / 2 - 7, width: 4, height: 14, rx: 1.5, class: 'bar-collar' }));
  kids.push(svg('rect', { x: cx + 28, y: H / 2 - 7, width: 4, height: 14, rx: 1.5, class: 'bar-collar' }));
  return svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'barbell', role: label ? 'img' : null, 'aria-hidden': label ? null : 'true', 'aria-label': label ? `Виконано ${done} з ${planned} підходів` : null }, kids);
}
// Home variant of the set meter: one dumbbell per set (no bar, no plates). Planned sets are ghosts.
function dumbbells({ planned, done, color, label, width }) {
  const n = Math.min(planned, 8), W = width, H = 72, step = Math.min(44, (W - 8) / Math.max(n, 1)), x0 = (W - step * n) / 2;
  const kids = [];
  for (let i = 0; i < n; i++) {
    const filled = i < done, cx = x0 + step * i + step / 2, hw = Math.min(8, step / 5);
    const cls = filled && i === done - 1 ? 'just' : '';
    if (!filled) { kids.push(svg('rect', { x: cx - step * .38, y: H / 2 - 13, width: step * .76, height: 26, rx: 5, class: 'plate-ghost' })); continue; }
    kids.push(svg('g', { class: 'plate ' + cls },
      svg('rect', { x: cx - step * .3, y: H / 2 - 3, width: step * .6, height: 6, rx: 3, class: 'bar-steel' }),
      svg('rect', { x: cx - step * .38, y: H / 2 - 14, width: hw, height: 28, rx: 3, fill: color }),
      svg('rect', { x: cx + step * .38 - hw, y: H / 2 - 14, width: hw, height: 28, rx: 3, fill: color })));
  }
  return svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'barbell dumbbells', role: label ? 'img' : null, 'aria-hidden': label ? null : 'true', 'aria-label': label ? `Виконано ${done} з ${planned} підходів` : null }, kids);
}
// Loader: a bar with 4 bumper plates per side, one family colour. Each plate is a cylinder in perspective
// (thickness block + back ellipse + face ellipse with rim, inner ring and hub). Plates slide on one by one (CSS, --i).
export function plateLoader({ plates = 4 } = {}) {
  const W = 320, H = 150, cx = W / 2, cy = H / 2, rx = 15, ry = 60, th = 9;
  const id = 'pg' + (++plateGrad);
  const defs = svg('defs', {},
    svg('linearGradient', { id: `${id}f`, x1: 0, y1: 0, x2: 1, y2: 1 }, svg('stop', { offset: '0%', 'stop-color': '#FF8A3D' }), svg('stop', { offset: '100%', 'stop-color': '#E5400F' })),
    svg('linearGradient', { id: `${id}s`, x1: 0, y1: 0, x2: 0, y2: 1 }, svg('stop', { offset: '0%', 'stop-color': '#B7B7C0' }), svg('stop', { offset: '50%', 'stop-color': '#E8E8EC' }), svg('stop', { offset: '100%', 'stop-color': '#7C7C86' })));
  const kids = [defs, svg('rect', { x: 6, y: cy - 4, width: W - 12, height: 8, rx: 4, fill: `url(#${id}s)` })];
  const plate = (x, dir, i) => {
    // x = face centre; the thickness extends away from the viewer-facing side (dir -1 = face on the left).
    const bx = x - dir * th;
    return svg('g', { class: `pl pl-${dir < 0 ? 'l' : 'r'}`, style: `--i:${i}` },
      svg('rect', { x: Math.min(x, bx), y: cy - ry, width: th, height: ry * 2, fill: '#A92D08' }),
      svg('ellipse', { cx: bx, cy, rx, ry, fill: '#8C2406' }),
      svg('ellipse', { cx: x, cy, rx, ry, fill: `url(#${id}f)`, stroke: '#FFB98A', 'stroke-opacity': .55, 'stroke-width': 1.5 }),
      svg('ellipse', { cx: x, cy, rx: rx * .74, ry: ry * .74, fill: 'none', stroke: '#7A1E04', 'stroke-opacity': .55, 'stroke-width': 1.4 }),
      svg('ellipse', { cx: x, cy, rx: rx * .3, ry: ry * .2, fill: `url(#${id}s)`, stroke: '#5A5A62', 'stroke-width': 1 }),
      svg('path', { d: `M${x - rx * .55} ${cy - ry * .86} Q${x - rx * .95} ${cy - ry * .3} ${x - rx * .6} ${cy - ry * .1}`, fill: 'none', stroke: '#fff', 'stroke-opacity': .35, 'stroke-width': 2, 'stroke-linecap': 'round' }));
  };
  for (let i = 0; i < plates; i++) {
    const off = 40 + i * (th + 5);
    kids.push(plate(cx - off - th, -1, i * 2), plate(cx + off + th, 1, i * 2 + 1));
  }
  kids.push(svg('rect', { x: cx - 30, y: cy - 6, width: 60, height: 12, rx: 4, fill: `url(#${id}s)` }));
  return svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'plate-loader', 'aria-hidden': 'true' }, kids);
}
let plateGrad = 0;

// ---------- week strip ----------
// One component for the quiz split card, Settings and Profile: 7 equal columns, 40px cells, 12/700 upright labels.
export const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];
export const WEEK_PATTERN = { 1: [0], 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5] };
export function weekStrip(sp, userDays) {
  const n = Math.min(Math.max(userDays || sp.days.length, 1), 6);
  const pattern = WEEK_PATTERN[n];
  return h('div', { class: 'week-strip', 'aria-hidden': 'true' }, WEEKDAYS.map((w, k) => {
    const slot = pattern.indexOf(k);
    if (slot < 0) return h('span', { class: 'ws-day rest' }, h('span', { class: 'ws-bar' }), w);
    const dt = sp.days[slot % sp.days.length];
    return h('span', { class: `ws-day on c-${DAY_TYPES[dt]?.color || 'full'}` }, h('span', { class: 'ws-bar' }, DAY_TYPES[dt].tile || DAY_TYPES[dt].short), w);   // the day's name in the tile (no 2-letter codes: «ВТ» next to «Вт» read as a clash)
  }));
}

// ---------- misc ----------
export const section = (title, kids, { action, cls = '', id } = {}) => h('section', { class: `sect ${cls}`.trim(), 'aria-labelledby': id || null },
  title && h('div', { class: 'sect-head' }, h('h2', { class: 'sect-title', id: id || null }, title), action || null), kids);

export const emptyState = ({ title, text, action, photo = 'empty', cls = '' }) => h('div', { class: `empty ${cls}`.trim() },
  cover({ key: photo, family: 'full', cls: 'empty-cover' }),
  h('div', { class: 'empty-body' }, h('h3', { class: 'empty-title card-title' }, title), text && h('p', { class: 'empty-text' }, text), action || null));

export function avatar(nick, { size = 'md', onClick, cls = '' } = {}) {
  const ch = (nick || '').trim().slice(0, 1).toUpperCase() || 'S';
  const attrs = { class: `avatar avatar-${size} ${cls}`.trim(), 'aria-label': onClick ? 'Профіль' : null };
  return onClick ? h('button', { ...attrs, type: 'button', onclick: onClick }, ch) : h('span', { ...attrs, 'aria-hidden': 'true' }, ch);
}

// Field error under a control (role=alert so screen readers hear it).
export const fieldError = (id, text) => h('p', { class: 'field-error', id, role: 'alert' }, text || '');

export { reduced };

// Optional, never required: no pick = «Не вказувати». Display only, it does not change the plan.
export function genderPick({ value, onPick }) {
  let cur = value || null;
  const btns = GENDERS.map(g => {
    const b = h('button', { class: 'gender-opt', type: 'button', role: 'radio', 'aria-checked': String((g.id || null) === cur), onclick: () => {
      cur = g.id; onPick(g.id); haptic(6);
      btns.forEach(x => x.setAttribute('aria-checked', String(x === b)));
    } }, g.label);
    return b;
  });
  return h('div', { class: 'gender-pick' }, h('p', { class: 'kicker', id: 'gender-label' }, 'Стать (необов’язково)'),
    h('div', { class: 'gender-row', role: 'radiogroup', 'aria-labelledby': 'gender-label' }, btns));
}
