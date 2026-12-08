// Batch 3b check: iPhone 15, dark, DPR 1. Library (+ muscle sheet), preview, home, exercise detail:
// no h-overflow, no console errors, no ytimg/youtube <img> outside the video card.
// Run with the app served on :8765. Saves shots/b3-library.png, b3-library-filter.png, b3-preview.png.
import { webkit, devices } from 'playwright';
import { buildSeed } from './fixtures/seed.mjs';
const dev = { ...devices['iPhone 15'], deviceScaleFactor: 1 };
const b = await webkit.launch();
const ctx = await b.newContext({ ...dev, colorScheme: 'dark' });
const seed = buildSeed(new Date());
await ctx.addInitScript(s => { try { localStorage.setItem('spotter.main', JSON.stringify(s)); } catch {} }, seed);
const p = await ctx.newPage();
const errs = []; let step = 'init'; let bad = 0;
p.on('pageerror', e => errs.push(e.message));
p.on('console', m => m.type() === 'error' && !(step.endsWith(':shot') && /Refused to apply a stylesheet/.test(m.text())) && errs.push(m.text().slice(0, 90) + ' @' + step));
const U = 'http://127.0.0.1:8765/';
async function audit(name) {
  const r = await p.evaluate(() => {
    const de = document.scrollingElement;
    const imgs = [...document.querySelectorAll('img')].filter(i => /ytimg|youtube/.test(i.src) && !i.closest('.b-video, .video-poster, .b-player'));
    return { sw: de.scrollWidth, cw: de.clientWidth, yt: imgs.length, tiles: document.querySelectorAll('.bm-tile').length, view: document.querySelector('.view:not(.leaving)')?.className || '' };
  });
  const ok = r.sw <= r.cw && r.yt === 0;
  console.log(ok ? 'ok  ' : 'FAIL', name, JSON.stringify(r)); if (!ok) bad++;
  return r;
}
const go = async (h, ms = 900) => { await p.goto(U + h); await p.waitForTimeout(ms); };
step = 'library'; await go('#/library');
let r = await audit('library'); if (!r.tiles) { console.log('FAIL no tiles'); bad++; }
const ph = await p.locator('.b-search-input').getAttribute('placeholder'); console.log('placeholder:', ph);
step = 'library:shot'; await p.screenshot({ path: 'shots/b3-library.png' });
step = 'sheet'; await p.getByRole('button', { name: /Мʼязи/ }).click(); await p.waitForTimeout(700);
await audit('library+muscle sheet');
step = 'sheet:shot'; await p.screenshot({ path: 'shots/b3-library-filter.png' });
step = 'sheet:close'; await p.evaluate(() => { location.hash = '#/home'; }); await p.waitForTimeout(800);
const open = await p.locator('.sheet').count(); console.log(open ? 'FAIL sheet survived navigation' : 'ok   sheet closed on navigation'); if (open) bad++;
step = 'home'; await go('#/home'); await audit('home');
step = 'preview'; await go('#/checkin');
await p.locator('#sleep').evaluate(el => { el.value = '7.5'; el.dispatchEvent(new Event('input', { bubbles: true })); });
await p.getByRole('radio', { name: /^4 з 5/ }).click();
await audit('checkin (pain list)');
await p.getByRole('button', { name: 'Почати тренування' }).click(); await p.waitForTimeout(1200);
if (!/workout$/.test(p.url())) { console.log('FAIL not on preview', p.url()); bad++; }
await audit('preview');
step = 'preview:shot'; await p.screenshot({ path: 'shots/b3-preview.png' });
step = 'detail'; await go('#/exercise/bench_press'); await audit('exercise detail');
console.log(errs.length ? 'console errors:\n' + errs.join('\n') : 'console clean');
await b.close();
process.exit(bad || errs.length ? 1 : 0);
