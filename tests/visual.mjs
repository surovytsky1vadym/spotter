// Visual regression: one screenshot per screen (iPhone 15, dark, DPR 1, animations frozen, fixed clock, seeded demo data).
//   node tests/visual.mjs                  compare with tests/baselines/*.png (owner-approved); no baseline -> "pending approval", not a failure
//   node tests/visual.mjs --write-pending  also write candidates to tests/baselines-pending/ (for owner review)
// This script never writes into tests/baselines/. A differing screen writes actual/diff PNGs to test-results/visual/.
// Needs the app at http://127.0.0.1:8765/ (BASE env overrides).
import { webkit, devices } from 'playwright';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { buildSeed } from './fixtures/seed.mjs';
const require = createRequire(import.meta.url);
const { PNG } = require('pngjs'); const pixelmatch = require('pixelmatch');

const BASE = process.env.BASE || 'http://127.0.0.1:8765/';
const ROOT = new URL('..', import.meta.url).pathname;
const DIR = { base: process.env.VISUAL_BASELINES ? process.env.VISUAL_BASELINES.replace(/\/?$/, '/') : ROOT + 'tests/baselines/', pend: ROOT + 'tests/baselines-pending/', out: ROOT + 'test-results/visual/' };
const MAX_RATIO = 0.01;
const NOW = new Date('2026-11-29T12:00:00+02:00');
const SCREENS = [
  ['home', '#/home', 1], ['library', '#/library', 1], ['progress', '#/progress', 1], ['progress-activity', '#/progress/activity', 1], ['profile', '#/profile', 1],
  ['checkin', '#/checkin', 1], ['history-detail', '#/history/w014', 1], ['exercise-detail', '#/exercise/bench_press', 1],
  ['settings-split', '#/settings/split', 1], ['settings-equipment', '#/settings/equipment', 1],
  ['welcome', '#/welcome', 0], ['quiz-1', '#/quiz/1', 0],
];
const FREEZE = '*, *::before, *::after { animation: none !important; transition: none !important; caret-color: transparent !important; scroll-behavior: auto !important; } ::-webkit-scrollbar { display: none; }';
// the app's CSP forbids injected <style>; constructable stylesheets are allowed
const freeze = page => page.evaluate(css => { const sh = new CSSStyleSheet(); sh.replaceSync(css); document.adoptedStyleSheets = [...document.adoptedStyleSheets.slice(0, 0), sh]; }, FREEZE);
const writePending = process.argv.includes('--write-pending');
if (!process.env.VISUAL_BASELINES) fs.mkdirSync(DIR.base, { recursive: true });
if (writePending) fs.mkdirSync(DIR.pend, { recursive: true });

const b = await webkit.launch();
let fails = 0, pending = 0, ok = 0;
for (const seeded of [1, 0]) {
  const ctx = await b.newContext({ ...devices['iPhone 15'], deviceScaleFactor: 1, colorScheme: 'dark', reducedMotion: 'reduce', locale: 'uk-UA', timezoneId: 'Europe/Kyiv', serviceWorkers: 'block' });
  if (seeded) await ctx.addInitScript(x => { try { if (!localStorage.getItem('spotter.main')) localStorage.setItem('spotter.main', JSON.stringify(x)); } catch {} }, buildSeed(NOW));
  const page = await ctx.newPage();
  await page.clock.install({ time: NOW });
  for (const [name, route] of SCREENS.filter(s => s[2] === seeded)) {
    await page.goto(BASE + route);
    await freeze(page);
    await page.clock.runFor(2500); // router transition, count-ups, carousel timers: all on the fake clock
    await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; }))); });
    await freeze(page);
    const buf = await page.screenshot({ animations: 'disabled', caret: 'hide' });
    if (writePending) fs.writeFileSync(DIR.pend + name + '.png', buf);
    const bp = DIR.base + name + '.png';
    if (!fs.existsSync(bp)) { pending++; console.log(`pending approval  ${name}`); continue; }
    const a = PNG.sync.read(fs.readFileSync(bp)), c = PNG.sync.read(buf);
    if (a.width !== c.width || a.height !== c.height) { fails++; console.log(`FAIL  ${name}: size ${c.width}x${c.height} vs baseline ${a.width}x${a.height}`); continue; }
    const diff = new PNG({ width: a.width, height: a.height });
    const n = pixelmatch(a.data, c.data, diff.data, a.width, a.height, { threshold: 0.1 });
    const ratio = n / (a.width * a.height);
    if (ratio > MAX_RATIO) { fails++; fs.mkdirSync(DIR.out, { recursive: true }); fs.writeFileSync(DIR.out + name + '.actual.png', buf); fs.writeFileSync(DIR.out + name + '.diff.png', PNG.sync.write(diff)); console.log(`FAIL  ${name}: ${(ratio * 100).toFixed(2)}% pixels differ (max ${MAX_RATIO * 100}%), see test-results/visual/`); }
    else { ok++; console.log(`ok    ${name} (${(ratio * 100).toFixed(3)}%)`); }
  }
  await ctx.close();
}
await b.close();
console.log(`visual: ${ok} match, ${pending} pending approval, ${fails} fail${writePending ? ' (candidates written to tests/baselines-pending/)' : ''}`);
process.exit(fails ? 1 : 0);
