// Exercise detail check: iPhone 15, dark, DPR 1. No h-overflow, no console errors, images loaded.
// Run with the app served on :8765 (cd app && python3 -m http.server 8765 --bind 127.0.0.1).
import { webkit, devices } from 'playwright';
import { buildSeed } from './fixtures/seed.mjs';
const IDS = ['bench_press', 'pull_up', 'hanging_knee_raise']; // last one has no image
const dev = { ...devices['iPhone 15'], deviceScaleFactor: 1 };
const b = await webkit.launch();
const ctx = await b.newContext({ ...dev, colorScheme: 'dark' });
const seed = buildSeed(new Date());
await ctx.addInitScript(s => { try { localStorage.setItem('spotter.main', JSON.stringify(s)); } catch {} }, seed);
const p = await ctx.newPage();
const errs = []; let step = 'init';
p.on('pageerror', e => errs.push(e.message));
p.on('console', m => m.type() === 'error' && !/youtube|ytimg|googlevideo/.test(m.text()) && !(step.endsWith(':shot') && /Refused to apply a stylesheet/.test(m.text())) /* Playwright's screenshot style injection vs CSP */ && errs.push(m.text().slice(0, 90) + ' @' + step));
let bad = 0;
for (const id of IDS) {
  step = id + ':goto';
  await p.goto(`http://127.0.0.1:8765/#/library/${id}`);
  await p.waitForTimeout(900);
  if (!(await p.locator('.b-exinfo').count())) { await p.goto(`http://127.0.0.1:8765/#/exercise/${id}`); await p.waitForTimeout(900); }
  step = id + ':eval';
  const r = await p.evaluate(async () => {
    const imgs = [...document.querySelectorAll('.b-look-fig img')];
    await Promise.all(imgs.map(i => i.complete ? 0 : new Promise(res => { i.onload = i.onerror = res; i.loading = 'eager'; })));
    const de = document.scrollingElement;
    return { sw: de.scrollWidth, cw: de.clientWidth, exinfo: !!document.querySelector('.b-exinfo'), imgs: imgs.map(i => i.naturalWidth), legend: !!document.querySelector('.b-tech-map .bm-legend') };
  });
  const hasImg = id !== 'hanging_knee_raise';
  const ok = r.exinfo && r.sw <= r.cw && r.legend && (hasImg ? r.imgs.length === 2 && r.imgs.every(n => n > 0) : r.imgs.length === 0);
  console.log(ok ? 'ok  ' : 'FAIL', id, JSON.stringify(r)); if (!ok) bad++;
  step = id + ':shot';
  if (id === 'bench_press') { await p.locator('.b-look').scrollIntoViewIfNeeded(); await p.waitForTimeout(300); await p.screenshot({ path: 'shots/b3-exercise-detail.png' }); }
}
console.log(errs.length ? 'console errors:\n' + errs.join('\n') : 'console clean');
await b.close();
process.exit(bad || errs.length ? 1 : 0);
