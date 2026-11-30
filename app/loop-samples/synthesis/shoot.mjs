// Shots for synthesis r4: iPhone 15 (393x852), DPR 1, WebKit, dark + light. Usage: node app/loop-samples/synthesis/shoot.mjs [lint]
import { webkit, devices } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../..');
const OUT = path.join(ROOT, 'shots/loop/samples-r4c');
fs.mkdirSync(OUT, { recursive: true });
const BASE = 'http://127.0.0.1:8765/loop-samples/synthesis/';
const SAMPLES = { dark: ['home-nophoto', 'set', 'rest', 'stats', 'pr'], light: ['home-nophoto', 'set'] };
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
  for (const s of SAMPLES[scheme]) {
    await p.goto(BASE + s + '.html'); await ready(p);
    report.push(...await lint(p, `${s}-${scheme}`));
    await p.screenshot({ path: path.join(OUT, `${s}-${scheme}.png`) });
  }
  await ctx.close();
}
// story card: 360x640 @1 (= 1080x1920 scaled 1/3) and 1080x1920 @3
for (const [f, th] of [['story-red', 'red']]) {
  for (const dpr of [1, 3]) {
    const ctx = await b.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: dpr, colorScheme: 'dark' });
    const p = await ctx.newPage(); await p.goto(BASE + f + '.html'); await ready(p);
    await p.screenshot({ path: path.join(OUT, `story-${th}${dpr === 3 ? '-1080x1920' : ''}.png`) });
    await ctx.close();
  }
}
// motion: real CSS animation paused frame by frame at 30 fps -> MP4 + GIF, plus a key-frame strip
{
  const T = 6000, FPS = 30, dir = path.join(OUT, '.frames'); fs.mkdirSync(dir, { recursive: true });
  const ctx = await ctxFor('dark'); const p = await ctx.newPage();
  await p.goto(BASE + 'motion.html'); await ready(p);
  const at = async ms => { await p.evaluate(ms => document.getAnimations().forEach(a => { a.pause(); a.currentTime = ms; }), ms); await p.waitForTimeout(30); };
  const N = Math.round(T / 1000 * FPS);
  for (let i = 0; i < N; i++) { await at(i * 1000 / FPS); await p.screenshot({ path: path.join(dir, `f${String(i).padStart(4, '0')}.png`) }); }
  const KEY = [[150, 'Порожній гриф · 20'], [400, '25 їде з рукава'], [780, 'Червоний 5 — диск рекорду'], [1080, 'Замки клацнули · 80'], [1860, '✓ натиснуто'], [2110, 'Копія сідає в рядок 3, гриф на місці'], [2420, 'Червона хвиля з ✓'], [3300, 'Диск падає на штир'], [4500, 'Рекорд = сторіз']];
  const files = [];
  for (let i = 0; i < KEY.length; i++) { await at(KEY[i][0]); const f = path.join(OUT, `ritual-${i + 1}-dark.png`); files.push(f); await p.screenshot({ path: f }); }
  await ctx.close();
  const { execFileSync } = await import('node:child_process');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(dir, 'f%04d.png'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-vf', 'pad=394:852:0:0', '-movflags', '+faststart', path.join(OUT, 'motion-dark.mp4')]);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(dir, 'f%04d.png'), '-vf', 'scale=393:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128[p];[b][p]paletteuse=dither=none', '-loop', '0', path.join(OUT, 'motion-dark.gif')]);
  fs.rmSync(dir, { recursive: true });
  const imgs = files.map(f => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64'));
  const html = `<!doctype html><html><head><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Golos+Text:wght@400;600&subset=cyrillic&display=swap" rel="stylesheet"><style>body{margin:0;background:#0F0F10;color:#F2F1EE;font:400 13px 'Golos Text';padding:24px}h1{font:600 17px 'Golos Text';margin:0 0 4px}p{margin:0 0 16px;color:#A8A7A3}.r{display:flex;gap:16px}.f{width:197px}.f img{width:197px;height:426px;border-radius:14px;display:block;box-shadow:0 0 0 1px rgba(255,255,255,.1)}.f b{display:block;margin-top:8px;font-weight:600}.f span{color:#A8A7A3}</style></head><body><h1>Штанга · ритуал 6 с: завантаж штангу → ✓ → рекорд = сторіз</h1><p>Кадри зі справжньої CSS-анімації motion.html; відео: motion-dark.mp4 / .gif. Reduced motion: кросфейд.</p><div class="r">${imgs.map((src, i) => `<div class="f"><img src="${src}"><b>${i + 1}. ${KEY[i][1]}</b><span>${KEY[i][0]} мс</span></div>`).join('')}</div></body></html>`;
  const sp = path.join(OUT, '.strip.html'); fs.writeFileSync(sp, html);
  const c3 = await b.newContext({ viewport: { width: 9 * 197 + 8 * 16 + 48, height: 560 }, deviceScaleFactor: 1 });
  const q = await c3.newPage(); await q.goto('file://' + sp); await q.waitForTimeout(800);
  await q.screenshot({ path: path.join(OUT, 'ritual-strip-dark.png'), fullPage: true }); await c3.close(); fs.unlinkSync(sp);
}
await b.close();
console.log(report.length ? report.join('\n') : 'lint clean');
