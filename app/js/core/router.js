// Hash router with iOS-style transitions.
//   push / pop  : horizontal slide with parallax + dim (UINavigationController feel)
//   fade        : tab switches (crossfade + 6px rise)
//   up / down   : full-screen modal (check-in, finish)
//   morph       : View Transitions API shared element (hero card → workout), else push
// Views return { title, node, footer?, tab?, chrome:'tabs'|'none'|'back', className?, onMount?(el), onLeave?() } or null (redirected).
// The URL is updated in the same task as the DOM swap, so `location.hash` never runs ahead of the screen.
import { h } from '../ui/dom.js';
import { animate, reduced, EASE } from './motion.js';

const routes = [];
let stage = null;
let current = null;           // { hash, el, view, depth, tab, scroller }
let seq = 0;
let idx = 0;
// The router owns the sheet stack: every navigation (go, hashchange, popstate) closes open sheets.
const sheetStack = [];
export const registerSheet = close => { sheetStack.push(close); return () => { const i = sheetStack.indexOf(close); if (i >= 0) sheetStack.splice(i, 1); }; };
export const closeSheets = () => { for (const c of [...sheetStack].reverse()) { try { c(); } catch {} } };
let hooks = { chrome: () => {}, guard: () => null, after: () => {} };

export function addRoute(re, fn, { depth = 1, auth = false, name = '' } = {}) {
  routes.push({ re, fn, depth, auth, name });
}
export function configure(opts) { hooks = { ...hooks, ...opts }; }
export const currentHash = () => current?.hash || location.hash || '#/';
export const currentView = () => current?.view || null;
export const currentEl = () => current?.el || null;

function match(hash) {
  for (const r of routes) {
    const m = hash.match(r.re);
    if (m) return { r, m };
  }
  return null;
}

// Navigate. opts: { replace, dir: 'push'|'pop'|'fade'|'up'|'down'|'morph'|'none' }
export function go(hash, opts = {}) {
  render(hash, { ...opts, write: opts.replace ? 'replace' : 'push' });
}
// Re-render the current screen in place (state changed), keeping scroll.
export function refresh() {
  if (current) render(current.hash, { dir: 'none', write: null, keepScroll: true });
}

function writeUrl(hash, mode) {
  if (location.hash === hash && mode !== 'replace') return;
  try {
    if (mode === 'replace') history.replaceState({ i: idx }, '', hash);
    else history.pushState({ i: ++idx }, '', hash);
  } catch { location.hash = hash; }
}

function render(hash, nav) {
  const found = match(hash);
  if (!found) return go('#/', { replace: true, dir: 'none' });
  const redirect = hooks.guard(found.r, hash);
  if (redirect && redirect !== hash) return go(redirect, { replace: true, dir: nav.dir || 'none' });
  const token = ++seq;
  const out = found.r.fn(found.m);
  const finish = view => {
    if (token !== seq || !view) return;
    mount(hash, found.r, view, nav);
  };
  if (out && typeof out.then === 'function') out.then(finish, err => { console.error(err); });
  else finish(out);
}

function kindFor(route, view, nav) {
  if (nav.dir) return nav.dir;
  if (!current) return 'none';
  const tabs = view.chrome === 'tabs' && current.view.chrome === 'tabs';
  if (tabs) return 'fade';
  if (route.depth < current.depth) return 'pop';
  if (route.depth > current.depth) return 'push';
  return 'fade';
}

function build(view, route) {
  const el = h('section', { class: 'view ' + (view.className || '') + (view.footer ? ' has-footer' : ''), 'data-route': route.name || '', tabindex: '-1' });
  el.append(view.node);
  if (view.footer) el.append(h('div', { class: 'footer-bar' }, h('div', { class: 'footer-inner' }, view.footer)));
  return el;
}

function mount(hash, route, view, nav) {
  stage ||= document.getElementById('stage');
  const prev = current;
  const el = build(view, route);
  const kind = nav.keepScroll ? 'none' : kindFor(route, view, nav);
  const keepTop = nav.keepScroll && prev ? prev.el.scrollTop : 0;

  const swap = () => {
    if (!nav.keepScroll) closeSheets();
    if (prev) { try { prev.view.onLeave?.(); } catch {} }
    if (kind === 'none' && prev) prev.el.replaceWith(el); else stage.append(el);
    if (keepTop) el.scrollTop = keepTop;
    current = { hash, el, view, depth: route.depth, tab: view.tab, route };
    if (nav.write) writeUrl(hash, nav.write);
    document.title = view.title ? `${view.title} — Spotter` : 'Spotter';
    hooks.chrome(view, kind, el);
    try { view.onMount?.(el); } catch (e) { console.error(e); }
    if (!nav.keepScroll) {
      const target = el.querySelector('[data-autofocus]') || el;
      target.focus({ preventScroll: true });
    }
    hooks.after(view, hash, el);
  };

  if (kind === 'morph' && document.startViewTransition && !reduced() && prev) {
    document.documentElement.dataset.vt = 'morph';
    const vt = document.startViewTransition(() => { prev.el.remove(); swap(); });
    vt.finished.finally(() => { delete document.documentElement.dataset.vt; });
    return;
  }
  swap();
  if (!prev || kind === 'none') { if (prev && prev.el !== el && prev.el.isConnected && kind !== 'none') prev.el.remove(); return; }
  transition(prev.el, el, kind === 'morph' ? 'push' : kind);
}

function transition(oldEl, newEl, kind) {
  oldEl.classList.add('leaving'); oldEl.inert = true;
  const done = () => { oldEl.remove(); newEl.classList.remove('entering'); };
  newEl.classList.add('entering');
  const D = 460;
  let a, b;
  if (reduced()) {
    a = animate(oldEl, [{ opacity: 1 }, { opacity: 0 }], { duration: 140, force: true });
    b = animate(newEl, [{ opacity: 0 }, { opacity: 1 }], { duration: 180, force: true });
  } else if (kind === 'push') {
    newEl.classList.add('top');
    b = animate(newEl, [{ transform: 'translateX(100%)' }, { transform: 'translateX(0)' }], { duration: D, easing: EASE.ios });
    a = animate(oldEl, [{ transform: 'translateX(0)', filter: 'brightness(1)' }, { transform: 'translateX(-28%)', filter: 'brightness(.6)' }], { duration: D, easing: EASE.ios });
  } else if (kind === 'pop') {
    oldEl.classList.add('top');
    a = animate(oldEl, [{ transform: 'translateX(0)' }, { transform: 'translateX(100%)' }], { duration: D - 60, easing: EASE.ios });
    b = animate(newEl, [{ transform: 'translateX(-28%)', filter: 'brightness(.6)' }, { transform: 'translateX(0)', filter: 'brightness(1)' }], { duration: D - 60, easing: EASE.ios });
  } else if (kind === 'up') {
    newEl.classList.add('top');
    b = animate(newEl, [{ transform: 'translateY(100%)' }, { transform: 'translateY(0)' }], { duration: 520, easing: EASE.ios });
    a = animate(oldEl, [{ transform: 'scale(1)', filter: 'brightness(1)' }, { transform: 'scale(.94)', filter: 'brightness(.5)' }], { duration: 520, easing: EASE.ios });
  } else if (kind === 'down') {
    oldEl.classList.add('top');
    a = animate(oldEl, [{ transform: 'translateY(0)' }, { transform: 'translateY(100%)' }], { duration: 420, easing: EASE.ios });
    b = animate(newEl, [{ transform: 'scale(.94)', filter: 'brightness(.5)' }, { transform: 'scale(1)', filter: 'brightness(1)' }], { duration: 420, easing: EASE.ios });
  } else {
    a = animate(oldEl, [{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: 'ease-out' });
    b = animate(newEl, [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 280, easing: EASE.out });
  }
  Promise.all([a.finished, b.finished]).catch(() => {}).then(() => {
    newEl.classList.remove('top');
    newEl.getAnimations?.().forEach(x => x.cancel());
    done();
  });
}

export function start() {
  stage = document.getElementById('stage');
  try { idx = history.state?.i || 0; } catch {}
  addEventListener('popstate', e => {
    const i = e.state?.i ?? 0;
    const dir = i < idx ? 'pop' : 'push';
    idx = i;
    if (location.hash !== current?.hash) render(location.hash || '#/', { dir, write: null });
  });
  addEventListener('hashchange', () => {
    if ((location.hash || '#/') !== current?.hash) render(location.hash || '#/', { dir: 'fade', write: null });
  });
  render(location.hash || '#/', { dir: 'none', write: null });
}
