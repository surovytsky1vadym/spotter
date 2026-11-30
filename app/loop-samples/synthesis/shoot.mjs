// Shots for synthesis r4: iPhone 15 (393x852), DPR 1, WebKit, dark + light. Usage: node app/loop-samples/synthesis/shoot.mjs [lint]
import { webkit, devices } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../..');
const OUT = path.join(ROOT, 'shots/loop/samples-r4');
fs.mkdirSync(OUT, { recursive: true });
const BASE = 'http://127.0.0.1:8765/loop-samples/synthesis/';
const SAMPLES = ['home-nophoto', 'set', 'set-dumbbell', 'rest', 'stats', 'list', 'glyphs'];
const b = await webkit.launch();
const dev = { ...devices['iPhone 15'], viewport: { width: 393, height: 852 }, deviceScaleFactor: 1 };
const ctxFor = async (scheme, extra = {}) => b.newContext({ ...dev, colorScheme: scheme, ...extra });
const ready = async p => { await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(250); };
const lint = async (p, name) => p.evaluate(name => {
  const out = [];
  const W = 393;
  // text overflow past 16 px gutters
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const n = walker.currentNode; if (!n.textContent.trim()) continue;
    const el = n.parentElement; if (el.closest('.sb,svg,.tabbar,.story,.isz')) continue;
    const r = document.createRange(); r.selectNodeContents(n); const b = r.getBoundingClientRect();
    if (b.width && (b.right > W - 16 + .5 || b.left < 16 - .5)) out.push(`gutter: "${n.textContent.trim().slice(0, 30)}" ${b.left.toFixed(1)}–${b.right.toFixed(1)}`);
  }
  document.querySelectorAll('[data-fit]').forEach(e => { if (e.scrollWidth > e.clientWidth + .5) out.push(`fit overflow: ${e.textContent} ${e.scrollWidth}>${e.clientWidth}`); });
  document.querySelectorAll('a').forEach(a => { const r = a.getBoundingClientRect(); if (r.width && (r.height < 43.5 || r.width < 43.5)) out.push(`target <44: "${a.textContent.trim().slice(0, 20)}" ${r.width.toFixed(0)}x${r.height.toFixed(0)}`); });
  // contrast of text
  const lum = c => { const m = c.match(/[\d.]+/g).map(Number); const [r, g, bb] = m.slice(0, 3).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return [.2126 * r + .7152 * g + .0722 * bb, m[3] ?? 1]; };
  const bgOf = el => { while (el) { const c = getComputedStyle(el).backgroundColor; if (c && !/rgba\(0, 0, 0, 0\)|transparent/.test(c)) { const a = c.match(/[\d.]+/g); if (!a[3] || +a[3] > .5) return c; } el = el.parentElement; } return getComputedStyle(document.body).backgroundColor; };
  const seen = new Set();
  document.querySelectorAll('body *').forEach(el => {
    if (el.closest('svg,.sb,.isz')) return;
    if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) return;
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || +cs.opacity === 0) return;
    const [lf, af] = lum(cs.color), [lb] = lum(bgOf(el));
    let L = lf; if (af < 1) L = lf * af + lb * (1 - af);
    const cr = (Math.max(L, lb) + .05) / (Math.min(L, lb) + .05);
    const big = parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.66 && +cs.fontWeight >= 700);
    if (cr < (big ? 3 : 4.5) && !el.closest('.miss')) { const k = el.textContent.trim().slice(0, 24); if (!seen.has(k)) { seen.add(k); out.push(`contrast ${cr.toFixed(2)}: "${k}"`); } }
  });
  return out.map(s => name + ' ' + s);
}, name);

const report = [];
for (const scheme of ['dark', 'light']) {
  const ctx = await ctxFor(scheme); const p = await ctx.newPage();
  for (const s of SAMPLES) {
    await p.goto(BASE + s + '.html'); await ready(p);
    report.push(...await lint(p, `${s}-${scheme}`));
    await p.screenshot({ path: path.join(OUT, `${s}-${scheme}.png`) });
  }
  await ctx.close();
}
// story card: 360x640 @1 (= 1080x1920 scaled 1/3) and 1080x1920 @3
for (const [f, th] of [['story', 'dark'], ['story-cream', 'light']]) {
  for (const dpr of [1, 3]) {
    const ctx = await b.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: dpr, colorScheme: th });
    const p = await ctx.newPage(); await p.goto(BASE + f + '.html'); await ready(p);
    await p.screenshot({ path: path.join(OUT, `story-${th}${dpr === 3 ? '-1080x1920' : ''}.png`) });
    await ctx.close();
  }
}
// icons
{
  const ctx = await b.newContext({ viewport: { width: 512, height: 512 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  for (const f of ['icon', 'icon-light', 'icon-small', 'icon-small-light']) {
    await p.goto(BASE + f + '.svg'); await p.waitForTimeout(900);
    await p.screenshot({ path: path.join(OUT, f + '.png') });
    fs.copyFileSync(path.join(OUT, f + '.png'), path.join(ROOT, 'app/loop-samples/synthesis', f + '.png'));
  }
  for (const th of ['dark', 'light']) {
    const c2 = await b.newContext({ viewport: { width: 520, height: 440 }, deviceScaleFactor: 1, colorScheme: th });
    const q = await c2.newPage(); await q.goto(BASE + 'icon-sizes.html'); await ready(q); await q.waitForTimeout(800);
    await q.screenshot({ path: path.join(OUT, `icon-sizes-${th}.png`) }); await c2.close();
  }
  await ctx.close();
}
// motion: pause the real CSS animations at 6 moments
const FR = [[0.20, 'Тап +2,5'], [0.33, 'Диски їдуть з рукава'], [0.60, 'Замок клацнув · 77,5'], [1.46, '✓ натиснуто'], [1.66, 'M → S у рядок'], [2.40, 'Підхід 2 живий']];
for (const scheme of ['dark', 'light']) {
  const ctx = await ctxFor(scheme); const p = await ctx.newPage();
  await p.goto(BASE + 'motion.html'); await ready(p);
  const files = [];
  for (let i = 0; i < FR.length; i++) {
    await p.evaluate(ms => document.getAnimations().forEach(a => { a.pause(); a.currentTime = ms; }), FR[i][0] * 1000);
    await p.waitForTimeout(80);
    const f = path.join(OUT, `motion-${i + 1}-${scheme}.png`); files.push(f);
    await p.screenshot({ path: f });
  }
  await ctx.close();
  // strip: 6 frames side by side at 50%, labelled
  const imgs = files.map(f => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64'));
  const bg = scheme === 'dark' ? '#0F0F10' : '#F2F1EE', fg = scheme === 'dark' ? '#F2F1EE' : '#141416', mute = scheme === 'dark' ? '#A8A7A3' : '#55555A';
  const html = `<!doctype html><html><head><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Golos+Text:wght@400;600&subset=cyrillic&display=swap" rel="stylesheet"><style>body{margin:0;background:${bg};color:${fg};font:400 13px 'Golos Text';padding:24px}h1{font:600 17px 'Golos Text';margin:0 0 4px}p{margin:0 0 16px;color:${mute}}.r{display:flex;gap:16px}.f{width:197px}.f img{width:197px;height:426px;border-radius:14px;display:block;box-shadow:0 0 0 1px ${scheme === 'dark' ? 'rgba(255,255,255,.1)' : 'rgba(0,0,0,.1)'}}.f b{display:block;margin-top:8px;font-weight:600}.f span{color:${mute}}</style></head><body><h1>Штанга · рух: завантаження диска і M → S</h1><p>Справжня CSS-анімація motion.html, цикл 3,2 с, кадри зняті паузою анімацій. Reduced motion: кросфейд.</p><div class="r">${imgs.map((src, i) => `<div class="f"><img src="${src}"><b>${i + 1}. ${FR[i][1]}</b><span>${Math.round(FR[i][0] * 1000)} мс</span></div>`).join('')}</div></body></html>`;
  const sp = path.join(OUT, `.strip-${scheme}.html`); fs.writeFileSync(sp, html);
  const c3 = await b.newContext({ viewport: { width: 6 * 197 + 5 * 16 + 48, height: 560 }, deviceScaleFactor: 1 });
  const q = await c3.newPage(); await q.goto('file://' + sp); await q.waitForTimeout(800);
  await q.screenshot({ path: path.join(OUT, `motion-strip-${scheme}.png`), fullPage: true }); await c3.close(); fs.unlinkSync(sp);
}
await b.close();
console.log(report.length ? report.join('\n') : 'lint clean');
