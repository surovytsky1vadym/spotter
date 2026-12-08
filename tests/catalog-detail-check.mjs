// Every catalogue exercise (video:null) opens its detail page at iPhone 15 dark: no console errors, no 'null'/'undefined'/NaN text, fallback shown.
// BASE=http://127.0.0.1:8771/ node tests/catalog-detail-check.mjs
import { webkit, devices } from 'playwright';
import { buildSeed } from './fixtures/seed.mjs';
import { EXERCISES } from '../app/js/data/exercises.js';
const BASE = process.env.BASE || 'http://127.0.0.1:8765/';
const IDS = EXERCISES.filter(e => e.catalog).map(e => e.id);
const dev = { ...devices['iPhone 15'], deviceScaleFactor: 1 };
const b = await webkit.launch();
const ctx = await b.newContext({ ...dev, colorScheme: 'dark' });
await ctx.addInitScript(s => { try { localStorage.setItem('spotter.main', JSON.stringify(s)); } catch {} }, buildSeed(new Date()));
const p = await ctx.newPage();
const errs = []; let step = 'init';
p.on('pageerror', e => errs.push(e.message + ' @' + step));
p.on('console', m => m.type() === 'error' && !/youtube|ytimg|googlevideo/.test(m.text()) && errs.push(m.text().slice(0, 120) + ' @' + step));
let bad = 0;
console.log(`catalogue exercises: ${IDS.length}`);
for (const id of IDS) {
  step = id;
  await p.goto(`${BASE}#/exercise/${id}`);
  await p.waitForTimeout(450);
  const r = await p.evaluate(() => {
    const root = document.querySelector('.view:last-of-type') || document.body;
    const txt = root.innerText;
    const de = document.scrollingElement;
    return { info: !!document.querySelector('.b-exinfo'), title: (document.querySelector('h1')?.innerText || '').trim(), badText: (txt.match(/\b(null|undefined|NaN)\b/g) || []).length,
      iframe: !!document.querySelector('iframe'), playBtn: !!document.querySelector('.b-tech button, .b-tech .play, [class*=play]'), sw: de.scrollWidth, cw: de.clientWidth,
      tech: (document.querySelector('.b-tech')?.innerText || '').replace(/\s+/g, ' ').slice(0, 120), map: !!document.querySelector('.b-mapcard svg'), cues: document.querySelectorAll('.b-cues li').length };
  });
  const ok = r.info && r.map && r.cues > 0 && r.title && !r.badText && r.sw <= r.cw;
  if (!ok) { bad++; console.log('FAIL', id, JSON.stringify(r)); }
  if (id === IDS[0]) console.log('sample', id, JSON.stringify(r));
}
console.log(bad ? `${bad} bad pages` : 'all catalogue pages ok');
console.log(errs.length ? 'console errors:\n' + [...new Set(errs)].join('\n') : 'console clean');
await b.close();
process.exit(bad || errs.length ? 1 : 0);
