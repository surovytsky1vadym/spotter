// Layout lint: every tab/screen x 3 viewports, dark. Static rules over computed layout, no screenshots.
//  1 clipped text (overflow hidden/clip, scrollWidth > clientWidth; intentional text-overflow:ellipsis is allowed)
//  2 text past the 16px gutter (text boxes outside [16, width-16]; horizontal scrollers and full-bleed media excluded)
//  3 one-line labels/chips that wrapped (height > 1.6 line-heights)
//  4 content visible below/through the tab bar (tests/lib/tabbar.mjs)
//  5 tab headers (eyebrow + large title) at different x/y across the four tabs
//  6 numeric stat columns (.wk-val) not aligned on the slash
//  8 card insets: card-like boxes whose computed padding-top/right/bottom/left differ (allowlist below, each with a reason)
//  7 text contrast < 4.5:1 (computed colour over the nearest opaque background; image/gradient backgrounds are counted, not judged)
//  9 literal "null" / "undefined" / "NaN" in text
// 10 text truncated with an ellipsis (text-overflow:ellipsis that is actually cutting) or line-clamped in labels/legends/chips/rows
// 11 sticky/fixed headers without an opaque (>= 0.9 alpha) or blurred material, checked at the top AND after scrolling 400px
// 12 overlapping interactive elements (buttons/links/inputs whose boxes intersect and are not nested)
// 13 decimal separator: a visible number with a dot decimal («47.5») where the app uses a comma (uk-UA), text and input values
// 14 tap targets: buttons/links/inputs smaller than 44x44 (the hit box; allowlist TAP_ALLOW below, each with a reason)
// 15 back/close buttons overlapping text of the screen (a chevron drawn over a title)
// 16 toast: a shown toast must be a compact pill (height <= 64, inside the gutters) on every screen that can raise one
// 17 uncaught page errors / console errors while a screen renders or is interacted with (a view that throws can leave the previous one on screen)
// 18 a lone numeric text node next to element siblings (a stray «0» from `count && h(...)`), see Batch 9 I-31
// Quiz steps 1-7 (home draft), #/quiz/3 and #/quiz/5 (gym draft) and the install card are linted with a seeded quiz draft; SE also runs in light mode (Batch 9 I-32)
// Usage: node tests/layout-lint.mjs   (needs the app at http://127.0.0.1:8765/; BASE env overrides)
// Also exported: runLayoutLint(browser, base) -> { fails, lines } for tests/acceptance.mjs.
import { webkit, devices } from 'playwright';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSeed } from './fixtures/seed.mjs';
import { tabbarProblems } from './lib/tabbar.mjs';

const GUTTER = 16;
export const LINT_VIEWPORTS = [
  { key: 'ip15', dev: devices['iPhone 15'] },
  { key: 'se', dev: { ...devices['iPhone 15'], viewport: { width: 375, height: 667 }, screen: { width: 375, height: 667 }, deviceScaleFactor: 2 } },
  { key: 'ip13pro', dev: devices['iPhone 13 Pro'] },
];
const SEEDED = ['#/home', '#/library', '#/progress', '#/progress/activity', '#/profile', '#/checkin', '#/workout', '#/history/w014', '#/exercise/bench_press', '#/exercise/machine_incline_press', '#/settings/split', '#/settings/equipment', '#/settings/gym', '#/settings/weights', '#/settings/minutes', '#/settings/rest', '#/settings/theme', '#/settings/weekdays', '#/calendar', '#/plan/edit/push'];
const FRESH = ['#/welcome', '#/install', '#/quiz/1', '#/quiz/2', '#/quiz/3', '#/quiz/4', '#/quiz/5', '#/quiz/6', '#/quiz/9', '#/quiz/7'];
// Two quiz drafts: the home draft lints the home equipment step (#/quiz/4) and the rest; the gym draft lints the location and days steps (the «Мій зал» step was removed in batch 13).
const HOME_DRAFT = { goal: 'gain', level: 'beginner', location: 'home', equipment: ['dumbbells'], days: 3, injuries: [], nick: '', gender: null, split: null, _noneTapped: true };
const GYM_DRAFT = { goal: 'gain', level: 'beginner', location: 'gym', gym: [], equipment: ['barbell', 'dumbbells', 'bench', 'pullup_bar', 'machines', 'cables'], days: 3, injuries: [], nick: '', gender: null, split: null, _noneTapped: true };
const MODES = [{ key: 'seeded', routes: SEEDED }, { key: 'home', draft: HOME_DRAFT, routes: FRESH }, { key: 'gym', draft: GYM_DRAFT, routes: ['#/quiz/3', '#/quiz/5'] }];
const TABS = ['#/home', '#/library', '#/progress', '#/profile'];

// Card-like classes whose padding must be equal on all four sides.
const CARD_SEL = '.b-card, .b-tile, .card, .b-prcards > .b-row, .rest-banner, .equip, .b-loc-card, .split, .b-stat-card, [class*="-card"], [class*="tile"]';
// Intentional exceptions (selector -> why). Rows inside list cards, media/overlay cards and
// padding-free wrappers are not judged: only boxes that actually have padding.
export const CARD_PADDING_ALLOW = [
  ['.equip-bw', 'full-width bodyweight tile reserves a wider right inset for the check mark'],
  ['.ex-preview', 'home exercise preview: a list wrapper that only pads vertically; every row carries its own horizontal inset'],
];

// Interactive elements allowed below 44x44 (selector -> why). Keep this list short; fix the CSS instead.
export const TAP_ALLOW = [
  ['.sr, .sr-only', 'screen-reader only'],
];

// Runs inside the page; returns findings for the current screen.
function lintInPage({ gutter, cardSel, allow, tapAllow }) {
  const out = []; const stats = { imageBg: 0, checked: 0 };
  const view = document.querySelector('.view:not(.leaving)');
  if (!view) return { out: ['no view rendered'], stats };
  const W = innerWidth;
  const sel = el => { const c = (typeof el.className === 'string' ? el.className : '').trim().split(/\s+/).slice(0, 2).join('.'); return el.tagName.toLowerCase() + (c ? '.' + c : ''); };
  const visible = el => { const r = el.getBoundingClientRect(); if (!r.width || !r.height) return false; for (let e = el; e && e !== document.documentElement; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return false; } return true; };
  const hasText = el => [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
  const scroller = el => { for (let e = el.parentElement; e && e !== view; e = e.parentElement) { const o = getComputedStyle(e).overflowX; if ((o === 'auto' || o === 'scroll') && e.scrollWidth > e.clientWidth + 1) return e; } return null; };
  const parseC = s => { let m = s.match(/rgba?\(([^)]+)\)/); if (m) { const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; }
    m = s.match(/color\(srgb ([^)]+)\)/); if (m) { const p = m[1].split(/[ \/]+/).filter(Boolean).map(Number); return [p[0] * 255, p[1] * 255, p[2] * 255, p.length > 3 ? p[3] : 1]; } return null; };
  const over = (f, b) => { const a = f[3]; return [f[0] * a + b[0] * (1 - a), f[1] * a + b[1] * (1 - a), f[2] * a + b[2] * (1 - a), 1]; };
  const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  // effective opacity of an element (product over ancestors)
  const opac = el => { let o = 1; for (let e = el; e; e = e.parentElement) o *= +getComputedStyle(e).opacity; return o; };
  // background colour behind an element's text: walk up until opaque; null when an image/gradient is hit
  const bgOf = el => { const layers = []; let e = el;
    for (; e; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.backgroundImage && cs.backgroundImage !== 'none') return null; const c = parseC(cs.backgroundColor); if (c && c[3] > 0) { layers.push(c); if (c[3] >= .999) break; } }
    let base = layers.length && layers[layers.length - 1][3] >= .999 ? layers.pop() : (parseC(getComputedStyle(document.body).backgroundColor) || [10, 10, 11, 1]); // page --bg fallback (dark or light)
    while (layers.length) base = over(layers.pop(), base); return base; };

  const seenC = new Set(), seenW = new Set(), seenP = new Set();
  for (const el of view.querySelectorAll('*')) {
    // refinement: screen-reader-only text (.sr: 1px, clipped) is never painted, so it is not judged
    if (el.closest('svg') || el.closest('.sr, .sr-only, .visually-hidden') || !hasText(el) || !visible(el)) continue;
    const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); stats.checked++;
    const label = `${sel(el)} "${el.textContent.trim().replace(/\s+/g, ' ').slice(0, 24)}"`;
    // 1 clipped
    if ((cs.overflowX === 'hidden' || cs.overflowX === 'clip') && el.scrollWidth > el.clientWidth + 1 && cs.textOverflow !== 'ellipsis' && !cs.webkitLineClamp?.match?.(/^[1-9]/)) out.push(`clipped text ${label} (${el.scrollWidth}>${el.clientWidth})`);
    // 2 gutter (precise text boxes)
    const sc = scroller(el); const rg = document.createRange();
    if (!sc && !el.closest('.tabbar') && cs.position !== 'fixed') {
      let L = 1e9, R = -1e9; for (const n of el.childNodes) if (n.nodeType === 3 && n.textContent.trim()) { rg.selectNodeContents(n); for (const q of rg.getClientRects()) if (q.width) { L = Math.min(L, q.left); R = Math.max(R, q.right); } }
      if (R > -1e9 && R > 0 && L < W && (L < gutter - .5 || R > W - gutter + .5)) { const k = label + 'g'; if (!seenW.has(k)) { seenW.add(k); out.push(`text outside the ${gutter}px gutter ${label} (${L.toFixed(1)}..${R.toFixed(1)} of ${W})`); } }
    }
    // 3 wrapped chips/labels
    if (el.matches('.chip, .lib-chip, .hero-meta > *, .filter-row > *, [class*="chip"], [class*="badge"], .b-tag, .tab-label, .tab span, .eyebrow, .kicker, .tab-kicker, .wk-val, .wk-of, .btn, .stat-label, .pill')) {
      const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2; const pad = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
      const rgq = document.createRange(); rgq.selectNodeContents(el); const lines = rgq.getBoundingClientRect().height;   // the text's own box: a fixed-height pill centring one line is not a wrapped label
      if (r.height - pad - parseFloat(cs.borderTopWidth) - parseFloat(cs.borderBottomWidth) > lh * 1.6 && lines > lh * 1.6) out.push(`one-line label wrapped ${label} (h ${r.height.toFixed(0)}, line ${lh.toFixed(0)})`);
    }
    // 7 contrast (own text only)
    const fg = parseC(cs.color); if (!fg) continue;
    const bg = bgOf(el);
    if (!bg) { stats.imageBg++; continue; }
    // light page: near-white text sits on photo covers or accent fills (a sibling image the walk cannot see), so it is counted, not judged
    if (bg[0] > 200 && fg[0] >= 240 && fg[1] >= 240 && fg[2] >= 240) { stats.imageBg++; continue; }
    const f = over([fg[0], fg[1], fg[2], fg[3] * opac(el)], bg);
    const cr = ratio(f, bg);
    if (cr < 4.5) { const k = `${sel(el)}|${fg}|${bg}`; if (!seenC.has(k)) { seenC.add(k); out.push(`low contrast ${cr.toFixed(2)}:1 ${label} rgb(${f.slice(0, 3).map(Math.round)}) on rgb(${bg.slice(0, 3).map(Math.round)})`); } }
  }

  // 18 a bare number as the only text of an element that also holds other elements
  { const seen18 = new Set();
    for (const el of view.querySelectorAll('*')) {
      if (el.closest('svg, .sr, .num') || !visible(el) || !el.children.length) continue;
      const own = [...el.childNodes].filter(n => n.nodeType === 3 && n.textContent.trim()).map(n => n.textContent.trim());
      if (own.length === 1 && /^\d+$/.test(own[0])) { const k = sel(el); if (!seen18.has(k)) { seen18.add(k); out.push(`lone numeric text node "${own[0]}" in ${sel(el)} (stray «0»?)`); } }
    } }
  // 9 literal null/undefined/NaN in rendered text
  { const walker = document.createTreeWalker(view, NodeFilter.SHOW_TEXT); const seen9 = new Set();
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const t = n.textContent; const par = n.parentElement;
      if (!par || par.closest('script,style,svg,.sr') || !/(^|[^\p{L}\p{N}_])(null|undefined|NaN)([^\p{L}\p{N}_]|$)/u.test(t) || !visible(par)) continue;
      const k = t.trim().slice(0, 30); if (seen9.has(k)) continue; seen9.add(k); out.push(`literal "${t.match(/null|undefined|NaN/)[0]}" in text ${sel(par)} "${k}"`);
    } }
  // 10 truncation: ellipsis that cuts text, line-clamp that cuts text, in any visible element with its own text
  { const seen10 = new Set();
    for (const el of view.querySelectorAll('*')) {
      if (el.closest('svg, .sr') || !hasText(el) || !visible(el)) continue;
      const cs = getComputedStyle(el);
      const ell = cs.textOverflow === 'ellipsis' && (cs.overflowX === 'hidden' || cs.overflowX === 'clip') && el.scrollWidth > el.clientWidth + 1;
      const clampN = parseInt(cs.webkitLineClamp, 10) > 0 && cs.overflowY !== 'visible' && el.scrollHeight > el.clientHeight + 2;
      const clipY = (cs.overflowY === 'hidden' || cs.overflowY === 'clip') && !clampN && el.scrollHeight > el.clientHeight + 2 && cs.display !== 'flex' && cs.display !== 'grid' && !el.matches('.cover, .cover *, [class*="hero"]');
      if (!(ell || clampN || clipY)) continue;
      const k = sel(el) + (ell ? 'e' : clampN ? 'c' : 'y'); if (seen10.has(k)) continue; seen10.add(k);
      out.push(`${ell ? 'text truncated with ellipsis' : clampN ? 'text cut by line-clamp' : 'text clipped vertically'} ${sel(el)} "${el.textContent.trim().replace(/\s+/g, ' ').slice(0, 28)}"`);
    } }
  // 12 overlapping interactive elements (not nested in each other, both with real size)
  { const ints = [...view.querySelectorAll('a[href], button, input, select, textarea, [role="button"], [tabindex="0"]')].filter(e => visible(e) && !e.closest('.sr, .tabbar') && !e.closest('.footer-bar, .b-herobar') /* sticky CTA zone / hero overlay bar are layered by design */ && getComputedStyle(e).position !== 'fixed' && !e.disabled);
    const R = ints.map(e => e.getBoundingClientRect()); const seen12 = new Set();
    for (let a = 0; a < ints.length; a++) for (let b = a + 1; b < ints.length; b++) {
      if (ints[a].contains(ints[b]) || ints[b].contains(ints[a]) || ints[a].closest('label') && ints[a].closest('label') === ints[b].closest('label')) continue;
      const x = Math.min(R[a].right, R[b].right) - Math.max(R[a].left, R[b].left), y = Math.min(R[a].bottom, R[b].bottom) - Math.max(R[a].top, R[b].top);
      if (x > 4 && y > 4) { const k = sel(ints[a]) + '|' + sel(ints[b]); if (!seen12.has(k)) { seen12.add(k); out.push(`overlapping interactive elements ${sel(ints[a])} "${(ints[a].textContent || ints[a].getAttribute('aria-label') || '').trim().slice(0, 16)}" x ${sel(ints[b])} "${(ints[b].textContent || ints[b].getAttribute('aria-label') || '').trim().slice(0, 16)}" (${x.toFixed(0)}x${y.toFixed(0)}px)`); } }
    } }
  // 13 decimal separator
  { const seen13 = new Set(); const re = /(^|[^\d.,])\d+\.\d{1,2}(?![\d.])/;
    const walker = document.createTreeWalker(view, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) { const par = n.parentElement; if (!par || par.closest('script,style,svg,.sr') || !re.test(n.textContent) || !visible(par)) continue; const k = n.textContent.trim().slice(0, 30); if (!seen13.has(k)) { seen13.add(k); out.push(`dot decimal in text ${sel(par)} "${k}"`); } }
    for (const inp of view.querySelectorAll('input:not([type=range])')) if (visible(inp) && re.test(inp.value || '') && !seen13.has(inp.value)) { seen13.add(inp.value); out.push(`dot decimal in input ${sel(inp)} "${inp.value}"`); } }
  // 14 tap targets: the 44x44 box centred on the control must hit the control itself (its own box, padding or a stretched ::after count; a neighbour in the way does not)
  { const seen14 = new Set(); const saved = view.scrollTop;
    for (const el of view.querySelectorAll('a[href], button, input:not([type=hidden]):not([type=range]), select, textarea, [role="button"], [role="radio"], [role="checkbox"], [role="tab"]')) {
      if (!visible(el) || el.disabled || tapAllow.some(a => el.matches(a)) || el.closest('.sr')) continue;
      let r = el.getBoundingClientRect(); if (r.width >= 43.5 && r.height >= 43.5) continue;
      const lab = el.closest('label'); if (lab) { const q = lab.getBoundingClientRect(); if (q.width >= 43.5 && q.height >= 43.5) continue; }
      const footTop = view.querySelector('.footer-bar')?.getBoundingClientRect().top ?? innerHeight;   // the sticky CTA grows while the rest pill is up (Batch A: a 3-row warm-up ramp sits just above it)
      if (r.top < 110 || r.bottom > Math.min(innerHeight, footTop) - 110) {   // clear of sticky headers and the tab bar / CTA zone
         el.scrollIntoView({ block: 'center' }); r = el.getBoundingClientRect(); }
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2, hw = Math.max(r.width, 44) / 2 - 1, hh = Math.max(r.height, 44) / 2 - 1;
      const pts = [[cx - hw, cy - hh], [cx + hw, cy - hh], [cx - hw, cy + hh], [cx + hw, cy + hh], [cx, cy - hh], [cx, cy + hh], [cx - hw, cy], [cx + hw, cy]]
        .filter(([x, y]) => x > 0 && y > 0 && x < innerWidth && y < innerHeight);
      const bad = pts.filter(([x, y]) => { const t = document.elementFromPoint(x, y); return !(t && (el.contains(t) || t.closest('label') === lab && lab)); });
      if (!bad.length) continue;
      const k = sel(el) + Math.round(r.width) + 'x' + Math.round(r.height); if (seen14.has(k)) continue; seen14.add(k);
      out.push(`tap target below 44x44 ${sel(el)} "${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 16)}" (${r.width.toFixed(0)}x${r.height.toFixed(0)})`);
    }
    view.scrollTop = saved; }
  // 15 back/close/nav buttons over text
  { const seen15 = new Set(); const rg2 = document.createRange();
    for (const b of view.querySelectorAll('.nav-back, .b-herobar button, .nav-bar button')) {
      if (!visible(b)) continue; const br = b.getBoundingClientRect();
      for (const el of view.querySelectorAll('h1, h2, h3, p, .large-title, [class*="title"], [class*="name"]')) {
        if (b.contains(el) || el.contains(b) || !hasText(el) || !visible(el) || el.closest('.nav-bar, .b-herobar')) continue;
        let hit = null; for (const n of el.childNodes) if (n.nodeType === 3 && n.textContent.trim()) { rg2.selectNodeContents(n); for (const q of rg2.getClientRects()) { const x = Math.min(q.right, br.right) - Math.max(q.left, br.left), y = Math.min(q.bottom, br.bottom) - Math.max(q.top, br.top); if (x > 2 && y > 2) hit = q; } }
        if (hit) { const k = sel(b) + sel(el); if (!seen15.has(k)) { seen15.add(k); out.push(`nav button ${sel(b)} overlaps text ${sel(el)} "${el.textContent.trim().slice(0, 24)}"`); } }
      } } }
  // 8 card padding equal on all sides (cards that have no padding at all are fine: their rows carry it)
  for (const el of view.querySelectorAll(cardSel)) {
    if (!visible(el) || allow.some(a => el.matches(a))) continue;
    const cs = getComputedStyle(el); const p = [cs.paddingTop, cs.paddingRight, cs.paddingBottom, cs.paddingLeft].map(parseFloat);
    if (p.every(v => !v) || p.every(v => Math.abs(v - p[0]) < .5)) continue;
    const k = sel(el) + p.join('/'); if (seenP.has(k)) continue; seenP.add(k);
    out.push(`unequal card padding ${sel(el)} (top ${p[0]} right ${p[1]} bottom ${p[2]} left ${p[3]})`);
  }
  // 6 slash alignment
  const wk = [...view.querySelectorAll('.wk-val')].filter(visible).map(e => { const bb = e.querySelector('b'), ofe = e.querySelector('.wk-of'); if (!bb || !ofe) { out.push('stat .wk-val is missing its <b> or .wk-of'); return null; } const b = bb.getBoundingClientRect(), of = ofe.getBoundingClientRect(); return { bEnd: +b.right.toFixed(1), ofL: +of.left.toFixed(1) }; }).filter(Boolean);
  if (wk.length > 1 && (new Set(wk.map(x => x.bEnd)).size > 1 || new Set(wk.map(x => x.ofL)).size > 1)) out.push(`stat columns not aligned on the slash ${JSON.stringify(wk)}`);
  const hd = view.querySelector('.tab-head .lt-text')?.getBoundingClientRect(), tk = view.querySelector('.tab-kicker')?.getBoundingClientRect();
  const sw = document.documentElement.scrollWidth; if (sw > W) out.push(`horizontal overflow ${sw}>${W}`);
  return { out, stats, hdr: hd && { th: [hd.left, hd.top], tk: tk && [tk.left, tk.top] } };
}


// 11 sticky/fixed header material, evaluated after scrolling (runs in the page). Returns findings.
// A header that sticks at the top must paint an opaque (>= .9 alpha) or backdrop-blurred (>= .75 alpha + blur) background
// (own, or its ::before layer, gradients included) so scrolled content never reads through its title.
function headerMaterialInPage() {
  const out = []; const view = document.querySelector('.view:not(.leaving)'); if (!view) return out;
  const alphaOf = c => { const m = c.match(/rgba?\(([^)]+)\)/); if (m) { const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return p.length > 3 ? p[3] : 1; }
    const q = c.match(/color\(srgb ([^)]+)\)/); if (q) { const p = q[1].split(/[ \/]+/).filter(Boolean).map(Number); return p.length > 3 ? p[3] : 1; } return 0; };
  const layerAlpha = (cs) => { let a = alphaOf(cs.backgroundColor); const bi = cs.backgroundImage;
    if (bi && bi !== 'none') { let m = bi.match(/(rgba?\([^)]*\)|color\(srgb [^)]*\))/g) || []; if (m.length > 2) m = m.slice(0, -1);   // the last stop is the soft fade-out below the bar
      if (m.length) a = Math.max(a, Math.min(...m.map(alphaOf))); } return a; };
  const sel = el => { const c = (typeof el.className === 'string' ? el.className : '').trim().split(/\s+/).slice(0, 2).join('.'); return el.tagName.toLowerCase() + (c ? '.' + c : ''); };
  for (const el of document.querySelectorAll('.view:not(.leaving) *')) {
    const cs = getComputedStyle(el); if (cs.position !== 'sticky' && cs.position !== 'fixed') continue;
    if (el.matches('.footer-bar, .tabbar, .toast, .sheet, .scrim, .rest-pill, .onb-top') || el.closest('.tabbar, .sheet')) continue;
    const r = el.getBoundingClientRect(); if (!r.width || !r.height || r.top > 90 || r.height > 160 || r.bottom < 20) continue;   // header-like: stuck at the top
    if (!el.textContent.trim() && !el.querySelector('button, a, svg')) continue;
    const blur = (cs.backdropFilter || cs.webkitBackdropFilter || 'none') !== 'none';
    let a = layerAlpha(cs);
    const bs = getComputedStyle(el, '::before'); if (bs.content !== 'none') { a = Math.max(a, layerAlpha(bs) * (bs.opacity === '' ? 1 : +bs.opacity) * (bs.zIndex === '-1' || bs.position === 'absolute' ? 1 : 0)); if ((bs.backdropFilter || 'none') !== 'none') { /* blur on the layer */ } }
    const blurAny = blur || (bs.backdropFilter || bs.webkitBackdropFilter || 'none') !== 'none';
    if (a < .9) out.push(`sticky header without material ${sel(el)} (alpha ${a.toFixed(2)}${blurAny ? ', blur does not count: headless/Low Power/Reduce Transparency show none' : ''}) overlaps scrolled content`);
  }
  return out;
}

// 16 runs in the page: a shown toast (long and short copy) must be a compact pill inside the gutters
function toastInPage() {
  const out = []; const W = innerWidth;
  for (const txt of ['Остання вправа готова', 'Запам’ятали заміну: Жим лежачи замість жиму гантелей, ще раз']) {
    const t = document.createElement('div'); t.className = 'toast show'; t.setAttribute('data-lint', '1'); t.textContent = txt; document.body.append(t);
    const r = t.getBoundingClientRect(); t.remove();
    if (r.height > 64.5) out.push(`toast too tall (${r.width.toFixed(0)}x${r.height.toFixed(0)}) "${txt.slice(0, 20)}"`);
    if (r.left < 15.5 || r.right > W - 15.5) out.push(`toast outside the gutters (${r.left.toFixed(0)}..${r.right.toFixed(0)} of ${W}) "${txt.slice(0, 20)}"`);
  }
  return out;
}

export async function runLayoutLint(browser, base, { log = () => {} } = {}) {
  const fails = []; let screens = 0, skipped = 0;
  const passes = LINT_VIEWPORTS.flatMap(vp => [{ vp, scheme: 'dark' }, ...(vp.key === 'se' ? [{ vp, scheme: 'light' }] : [])]);
  for (const { vp: vp0, scheme } of passes) {
    const vp = scheme === 'light' ? { ...vp0, key: vp0.key + '-light' } : vp0;
    for (const mode of MODES) {
      const seeded = mode.key === 'seeded';
      const ctx = await browser.newContext({ ...vp0.dev, colorScheme: scheme, serviceWorkers: 'block', locale: 'uk-UA', timezoneId: 'Europe/Kyiv' });
      if (!seeded) await ctx.addInitScript(d => { try { if (!sessionStorage.getItem('spotter.quiz')) sessionStorage.setItem('spotter.quiz', JSON.stringify(d)); } catch {} }, mode.draft);
      if (seeded) await ctx.addInitScript(x => { try { if (!localStorage.getItem('spotter.main')) localStorage.setItem('spotter.main', JSON.stringify(x)); } catch {} }, buildSeed(new Date()));
      const page = await ctx.newPage(); const hdr = {}; const errs = [];
      page.on('pageerror', e => errs.push(`page error: ${String(e.message || e).slice(0, 90)}`));
      page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::|ytimg|youtube/i.test(m.text())) errs.push(`console error: ${m.text().slice(0, 90)}`); });
      const lintHere = async (route, label) => {
        screens++;
        for (const m of errs.splice(0)) fails.push(`${vp.key} ${label}: ${m}`);
        await page.evaluate(() => { const v = document.querySelector('.view:not(.leaving)'); if (v) { v.scrollTop = 0; if (v.classList.contains('view-live') && v.firstElementChild) v.firstElementChild.scrollTop = 0; } });   // the live workout scrolls inside its first child (Batch 19)
        const res = await page.evaluate(lintInPage, { gutter: GUTTER, cardSel: CARD_SEL, allow: CARD_PADDING_ALLOW.map(a => a[0]), tapAllow: TAP_ALLOW.map(a => a[0]) });
        for (const m of res.out) fails.push(`${vp.key} ${label}: ${m}`);
        if (res.hdr) hdr[route] = res.hdr;
        // 11: scroll the view and judge the sticky headers once their transitions have settled
        if (await page.evaluate(() => { const v = document.querySelector('.view:not(.leaving)'); if (!v || v.scrollHeight <= v.clientHeight + 60) return false; v.scrollTop = 400; v.dispatchEvent(new Event('scroll')); return true; })) {
          await page.waitForTimeout(500);
          for (const m of await page.evaluate(headerMaterialInPage)) fails.push(`${vp.key} ${label}: ${m}`);
        }
        // 16 toast shape: raise one the way the app does and measure it
        for (const m of await page.evaluate(toastInPage)) fails.push(`${vp.key} ${label}: ${m}`);
        if (TABS.includes(route)) for (const m of await tabbarProblems(page)) fails.push(`${vp.key} ${label}: tab bar: ${m}`);
        log(`${res.out.length ? 'FAIL' : 'ok  '} ${vp.key} ${label} (${res.stats.checked} text nodes, ${res.stats.imageBg} on images skipped for contrast)`);
      };
      for (const route of mode.routes) {
        await page.goto(base + route); await page.waitForTimeout(1300);
        const hash = await page.evaluate(() => location.hash);
        if (hash !== route) { skipped++; log(`skip ${vp.key} ${route} (redirected to ${hash})`); continue; }
        await lintHere(route, route);
      }
      if (seeded) {   // the live workout (the plain #/workout route redirects without an active session): check-in -> preview -> set card -> rest -> last-set toast
        try {
          const wait = ms => page.waitForTimeout(ms);
          await page.goto(base + '#/home'); await wait(1000);
          await page.locator('.hero-cta').click(); await wait(900);
          await page.locator('#sleep').evaluate(el => { el.value = '7.5'; el.dispatchEvent(new Event('input', { bubbles: true })); });
          await page.getByRole('radio', { name: /^4 з 5/ }).click();
          await page.getByRole('button', { name: 'Почати тренування', exact: true }).click(); await wait(1200);
          await lintHere('#/workout', '#/workout (preview)');
          await page.getByRole('button', { name: 'Поїхали', exact: true }).click(); await wait(1200);
          await lintHere('#/ex/0', '#/ex/0 (set card)');
          await page.locator('.set-check').nth(0).click(); await wait(900);
          await lintHere('#/ex/0', '#/ex/0 (rest)');
          // Batch 19: floating things (rest pill, toast, sticky CTA band) never cover a field, a button or the pain toggle of the set card, at any scroll position
          const cover = await page.evaluate(async () => {
            const sc = document.querySelector('.view:not(.leaving) > :first-child'); if (!sc) return ['no live scroller'];
            const out = [], seen = new Set();
            const over = () => [...document.querySelectorAll('.rest-pill, #toast.show, .view:not(.leaving) .footer-bar')].map(e => [e.className || e.id, e.getBoundingClientRect()]).filter(([, r]) => r.width && r.height);
            const things = () => [...sc.querySelectorAll('input, button, summary, [role="switch"], [role="checkbox"], .toggle, .ex-note-in')].filter(e => { const r = e.getBoundingClientRect(); const c = getComputedStyle(e); return r.width && r.height && c.visibility !== 'hidden' && c.display !== 'none'; });
            const steps = [0, .25, .5, .75, 1];
            for (const f of steps) {
              sc.scrollTop = (sc.scrollHeight - sc.clientHeight) * f; await new Promise(r => setTimeout(r, 120));
              const vp = sc.getBoundingClientRect();
              for (const e of things()) {
                const q = e.getBoundingClientRect();
                if (q.bottom <= vp.top + 2 || q.top >= vp.bottom - 2 || e.closest('.wk-top')) continue;   // not on screen in the scroller (or in the header itself)
                const r = { left: q.left, right: q.right, top: Math.max(q.top, vp.top), bottom: Math.min(q.bottom, vp.bottom) };   // only the part the scroller shows
                for (const [n, o] of over()) {
                  const w = Math.min(r.right, o.right) - Math.max(r.left, o.left), h = Math.min(r.bottom, o.bottom) - Math.max(r.top, o.top);
                  if (w > 2 && h > 2 && !e.closest('.rest-pill, #toast, .footer-bar')) { const k = (e.className || e.tagName) + '|' + n; if (!seen.has(k)) { seen.add(k); out.push(`${n.toString().split(' ')[0]} covers ${(e.className || e.tagName).toString().split(' ')[0]} "${(e.textContent || e.value || '').trim().slice(0, 16)}" at scroll ${f}`); } }
                }
              }
            }
            return out;
          });
          for (const m of cover) fails.push(`${vp.key} #/ex/0 (rest): ${m}`);
        } catch (e) { fails.push(`${vp.key} workout journey could not run: ${String(e).split('\n')[0]}`); }
      }
      if (seeded) { const ref = hdr['#/home']; for (const r of TABS.slice(1)) { const h = hdr[r]; if (ref && h && !(Math.abs(h.th[0] - ref.th[0]) < 1 && Math.abs(h.th[1] - ref.th[1]) < 1 && h.tk && ref.tk && Math.abs(h.tk[0] - ref.tk[0]) < 1 && Math.abs(h.tk[1] - ref.tk[1]) < 1)) fails.push(`${vp.key} ${r}: header at ${JSON.stringify(h)} vs home ${JSON.stringify(ref)}`); } }
      await ctx.close();
    }
  }
  return { fails, screens, skipped };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const b = await webkit.launch();
  const { fails, screens, skipped } = await runLayoutLint(b, process.env.BASE || 'http://127.0.0.1:8765/', { log: console.log });
  await b.close();
  for (const f of fails) console.log('LINT', f);
  console.log(`layout lint: ${fails.length ? fails.length + ' finding(s)' : 'PASS'} (${screens} screens x viewports, ${skipped} skipped)`);
  process.exit(fails.length ? 1 : 0);
}
