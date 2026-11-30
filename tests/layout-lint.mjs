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
const SEEDED = ['#/home', '#/library', '#/progress', '#/progress/activity', '#/profile', '#/checkin', '#/workout', '#/history/w014', '#/exercise/bench_press', '#/settings/split', '#/settings/equipment', '#/settings/gym', '#/settings/theme', '#/settings/weekdays', '#/calendar', '#/plan/edit/push'];
const FRESH = ['#/welcome', '#/quiz/1'];
const TABS = ['#/home', '#/library', '#/progress', '#/profile'];

// Card-like classes whose padding must be equal on all four sides.
const CARD_SEL = '.b-card, .b-tile, .card, .b-prcards > .b-row, .rest-banner, .equip, .b-loc-card, .split, .b-stat-card, [class*="-card"], [class*="tile"]';
// Intentional exceptions (selector -> why). Rows inside list cards, media/overlay cards and
// padding-free wrappers are not judged: only boxes that actually have padding.
export const CARD_PADDING_ALLOW = [
  ['.equip-bw', 'full-width bodyweight tile reserves a wider right inset for the check mark'],
  ['.ex-preview', 'home exercise preview: a list wrapper that only pads vertically; every row carries its own horizontal inset'],
];

// Runs inside the page; returns findings for the current screen.
function lintInPage({ gutter, cardSel, allow }) {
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
    let base = layers.length && layers[layers.length - 1][3] >= .999 ? layers.pop() : [10, 10, 11, 1]; // page --bg dark fallback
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
      if (r.height - pad - parseFloat(cs.borderTopWidth) - parseFloat(cs.borderBottomWidth) > lh * 1.6) out.push(`one-line label wrapped ${label} (h ${r.height.toFixed(0)}, line ${lh.toFixed(0)})`);
    }
    // 7 contrast (own text only)
    const fg = parseC(cs.color); if (!fg) continue;
    const bg = bgOf(el);
    if (!bg) { stats.imageBg++; continue; }
    const f = over([fg[0], fg[1], fg[2], fg[3] * opac(el)], bg);
    const cr = ratio(f, bg);
    if (cr < 4.5) { const k = `${sel(el)}|${fg}|${bg}`; if (!seenC.has(k)) { seenC.add(k); out.push(`low contrast ${cr.toFixed(2)}:1 ${label} rgb(${f.slice(0, 3).map(Math.round)}) on rgb(${bg.slice(0, 3).map(Math.round)})`); } }
  }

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

export async function runLayoutLint(browser, base, { log = () => {} } = {}) {
  const fails = []; let screens = 0, skipped = 0;
  for (const vp of LINT_VIEWPORTS) {
    for (const seeded of [true, false]) {
      const ctx = await browser.newContext({ ...vp.dev, colorScheme: 'dark', serviceWorkers: 'block', locale: 'uk-UA', timezoneId: 'Europe/Kyiv' });
      if (seeded) await ctx.addInitScript(x => { try { if (!localStorage.getItem('spotter.v1')) localStorage.setItem('spotter.v1', JSON.stringify(x)); } catch {} }, buildSeed(new Date()));
      const page = await ctx.newPage(); const hdr = {};
      for (const route of seeded ? SEEDED : FRESH) {
        await page.goto(base + route); await page.waitForTimeout(1300);
        const hash = await page.evaluate(() => location.hash);
        if (hash !== route) { skipped++; log(`skip ${vp.key} ${route} (redirected to ${hash})`); continue; }
        screens++;
        const res = await page.evaluate(lintInPage, { gutter: GUTTER, cardSel: CARD_SEL, allow: CARD_PADDING_ALLOW.map(a => a[0]) });
        for (const m of res.out) fails.push(`${vp.key} ${route}: ${m}`);
        if (res.hdr) hdr[route] = res.hdr;
        // 11: scroll the view and judge the sticky headers once their transitions have settled
        if (await page.evaluate(() => { const v = document.querySelector('.view:not(.leaving)'); if (!v || v.scrollHeight <= v.clientHeight + 60) return false; v.scrollTop = 400; v.dispatchEvent(new Event('scroll')); return true; })) {
          await page.waitForTimeout(500);
          for (const m of await page.evaluate(headerMaterialInPage)) fails.push(`${vp.key} ${route}: ${m}`);
        }
        if (TABS.includes(route)) for (const m of await tabbarProblems(page)) fails.push(`${vp.key} ${route}: tab bar: ${m}`);
        log(`${res.out.length ? 'FAIL' : 'ok  '} ${vp.key} ${route} (${res.stats.checked} text nodes, ${res.stats.imageBg} on images skipped for contrast)`);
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
