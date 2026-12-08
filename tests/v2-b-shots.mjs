// Builder B screenshots: Progress / Activity / detail / Library / exercise / picker / Profile / settings.
// Seeds a realistic 6-week PPL history. WebKit only. Usage: node tests/v2-b-shots.mjs [filter] [--quick]
import { webkit, devices } from 'playwright';
import { mkdirSync } from 'node:fs';
import { buildSeed } from './fixtures/seed.mjs';

const BASE = process.env.BASE || 'http://127.0.0.1:8765/';
const OUT = new URL('../shots/v2b/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const filter = process.argv.slice(2).find(a => !a.startsWith('--')) || '';
const quick = process.argv.includes('--quick');
const seed = buildSeed(new Date());
const wid = seed.history[seed.history.length - 1].wid;
const widPain = seed.history[seed.history.length - 1].wid;
const widSkip = seed.history[6].wid;

// [name, hash, action?, {full}]
const SHOTS = [
  ['01-progress', '#/progress', null, { full: true }],
  ['02-activity', '#/progress/activity', null, { full: true }],
  ['03-detail', `#/history/${widPain}`, null, { full: true }],
  ['04-detail-skip', `#/history/${widSkip}`, null, {}],
  ['05-library', '#/library', null, { full: true }],
  ['06-library-mine-chest', '#/library', async p => { await p.click('.b-filterrow .b-chip >> nth=0'); await p.click('.b-filterrow .b-chip >> nth=1'); await p.waitForTimeout(600); await p.click('.b-mgrid .b-chip:has-text("Chest")'); }, {}],
  ['06b-library-muscle-sheet', '#/library', async p => { await p.click('.b-filterrow .b-chip >> nth=1'); }, {}],
  ['07-library-search', '#/library', async p => { await p.fill('.b-search-input', 'press'); }, {}],
  ['08-exercise', '#/exercise/bench_press', null, { full: true }],
  ['09-exercise-scrolled', '#/exercise/bench_press', async p => { await p.evaluate(() => document.querySelector('.view:not(.leaving)').scrollTo(0, 520)); }, {}],
  ['10-exercise-new', '#/exercise/cable_fly', null, {}],
  ['11-picker', '#/progress', async p => {
    await p.evaluate(async () => { const m = await import('./js/views/library.js'); m.exercisePicker({ muscle: 'chest', current: 'bench_press', onPick: () => {} }); });
  }, {}],
  ['12-picker-all', '#/progress', async p => {
    await p.evaluate(async () => { const m = await import('./js/views/library.js'); m.exercisePicker({ muscle: 'calves', ctx: { location: 'home', level: 'beginner', injuries: [], exclude: new Set() }, onPick: () => {} }); });
    await p.waitForTimeout(600); await p.click('.sheet .b-chip');
  }, {}],
  ['13-profile', '#/profile', null, { full: true }],
  ['13b-profile-longnick', '#/profile', null, { nick: 'Дмитро-Олександр К.' }],
  ['14-set-days', '#/settings/days', null, {}],
  ['15-set-split', '#/settings/split', null, { full: true }],
  ['16-set-equipment', '#/settings/equipment', null, {}],
  ['17-set-location', '#/settings/location', null, {}],
  ['18-set-rest', '#/settings/rest', null, {}],
  ['19-set-removed', '#/settings/removed', null, {}],
  ['20-set-theme', '#/settings/theme', null, {}],
  ['21-set-invite', '#/settings/invite', null, {}],
  ['22-set-install', '#/settings/install', null, {}],
  ['23-set-data', '#/settings/data', null, {}],
  ['24-progress-empty', '#/progress', null, { empty: true }],
];

const b = await webkit.launch();
const errors = [];
const DEV = quick ? [['iPhone 15', 'i15']] : [['iPhone 15', 'i15'], ['iPhone SE', 'se']];
const SCHEMES = quick ? ['dark'] : ['dark', 'light'];
for (const [dev, tagDev] of DEV) {
  for (const scheme of SCHEMES) {
    for (const [name, hash, act, opt] of SHOTS) {
      if (filter && !name.includes(filter)) continue;
      if (opt.full && tagDev === 'se' && scheme === 'light') { /* still useful */ }
      const ctx = await b.newContext({ ...devices[dev], colorScheme: scheme, reducedMotion: process.argv.includes('--motion') ? 'no-preference' : 'reduce' });
      const st = opt.empty ? { ...seed, history: [], lastWeights: {} } : opt.nick ? { ...seed, nick: opt.nick } : seed;
      await ctx.addInitScript(([s]) => { try { localStorage.setItem('spotter.main', s); } catch {} }, [JSON.stringify(st)]);
      const p = await ctx.newPage();
      let shooting = false;
      p.on('console', m => { if (!shooting && m.type() === 'error' && !/workout\.css|onboarding\.css|home\.css/.test(m.text() + (m.location()?.url || ''))) errors.push(`${name} ${dev} ${scheme}: ${m.text()}`); });
      p.on('pageerror', e => errors.push(`${name} ${dev} ${scheme}: PAGEERROR ${e.message}`));
      await p.goto(BASE + hash);
      await p.waitForSelector('.view .b-page, .view .page', { timeout: 8000 }).catch(() => errors.push(`${name}: no page`));
      await p.waitForTimeout(500);
      if (act) { try { await act(p); } catch (e) { errors.push(`${name}: action ${e.message.split('\n')[0]}`); } await p.waitForTimeout(700); }
      await p.waitForLoadState('networkidle').catch(() => {});
      await p.waitForTimeout(400);
      const file = `${OUT}${tagDev}-${scheme}-${name}`;
      shooting = true; // Playwright's screenshot injects a <style>, which our CSP (correctly) refuses
      await p.screenshot({ path: `${file}.png`, caret: 'initial' });
      if (opt.full && !quick || (opt.full && quick)) {
        await p.evaluate(() => {
          const set = (el, o) => el && Object.assign(el.style, o);
          set(document.getElementById('app'), { position: 'static' });
          set(document.getElementById('stage'), { position: 'static', overflow: 'visible', height: 'auto' });
          document.querySelectorAll('.view').forEach(v => set(v, { position: 'relative', overflow: 'visible', inset: 'auto', contain: 'none', minHeight: '100vh' }));
          set(document.querySelector('.tabbar'), { display: 'none' });
        });
        await p.waitForTimeout(250);
        await p.screenshot({ path: `${file}-full.png`, fullPage: true, caret: 'initial' });
      }
      await ctx.close();
    }
  }
}
await b.close();
console.log(errors.length ? 'ERRORS:\n' + [...new Set(errors)].join('\n') : 'no console errors');
console.log('shots in', OUT);
