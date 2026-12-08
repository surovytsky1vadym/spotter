// Upgrade regression guard: load the PREVIOUS deployed version (git archive origin/main app) with its service worker,
// then switch the server root to the working tree and reload. Every tab must render real content, never the
// placeholder «Цей розділ ще збирається.». Also checks the tab bar (nothing visible below/through it) on each tab.
// Run: node tests/upgrade.mjs   (starts its own server on a free port; needs no other server)
import { webkit, devices } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { buildSeed } from './fixtures/seed.mjs';
import { tabbarProblems } from './lib/tabbar.mjs';

const ROOT = new URL('..', import.meta.url).pathname;
const PLACEHOLDER = 'Цей розділ ще збирається.';
// Default: the commit just before the last one that changed `const VERSION` in app/sw.js, i.e. the previously released
// shell (origin/main stops being a valid "previous version" once this branch is merged). PREV_REF overrides.
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
let PREV = process.env.PREV_REF;
if (!PREV) {
  try { const c = git('log', '-1', '--format=%H', '-G', 'const VERSION', '--', 'app/sw.js'); PREV = c ? `${c}^` : ''; } catch {}
}
try { if (!PREV) throw 0; git('rev-parse', '--verify', '--quiet', `${PREV}^{commit}`); git('cat-file', '-e', `${PREV}:app/sw.js`); }
catch { console.error(`upgrade: previous-version ref ${PREV ? `"${PREV}"` : '(none found)'} is missing or has no app/sw.js. Set PREV_REF to a commit/tag of the previous release.`); process.exit(2); }
console.log(`previous version ref: ${PREV}`);

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'spotter-prev-'));
execFileSync('sh', ['-c', `git archive ${PREV} app | tar -x -C "${tmp}"`], { cwd: ROOT });
const roots = { prev: path.join(tmp, 'app'), cur: path.join(ROOT, 'app') };
let active = 'prev';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(roots[active], p);
  if (!f.startsWith(roots[active]) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('nf'); }
  res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'max-age=3600' }); // long HTTP cache on purpose: the SW must bypass it
  fs.createReadStream(f).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}/`;
const swVersion = d => fs.readFileSync(path.join(roots[d], 'sw.js'), 'utf8').match(/VERSION = '([^']+)'/)?.[1];

const fails = []; const note = (ok, m) => { if (!ok) fails.push(m); console.log(ok ? 'ok  ' : 'FAIL', m); };
const TABS = ['#/home', '#/library', '#/progress', '#/progress/activity', '#/profile'];
const b = await webkit.launch();
const ctx = await b.newContext({ ...devices['iPhone 15'], colorScheme: 'dark', locale: 'uk-UA', timezoneId: 'Europe/Kyiv' });
const SEED = buildSeed(new Date());
await ctx.addInitScript(x => { try { if (!localStorage.getItem('spotter.v1')) localStorage.setItem('spotter.v1', JSON.stringify(x)); } catch {} }, SEED);
const page = await ctx.newPage();
const errs = []; page.on('pageerror', e => errs.push(String(e)));
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function cacheNames() { return page.evaluate(() => caches.keys()).catch(() => []); }

// 1. previous version, SW installs and caches
await page.goto(BASE + '#/home'); await sleep(1500);
const vPrev = swVersion('prev'), vCur = swVersion('cur');
for (let i = 0; i < 40 && !(await cacheNames()).includes(vPrev); i++) await sleep(250);
note((await cacheNames()).includes(vPrev), `previous version cached (${vPrev})`);
note(vPrev !== vCur, `sw VERSION bumped (${vPrev} -> ${vCur})`);

// 2. switch root to the working tree, reload (stale-while-revalidate serves old files; new SW installs in background)
active = 'cur';
await page.goto(BASE + '#/home'); await page.reload(); await sleep(1500);
for (let i = 0; i < 60 && !(await cacheNames()).includes(vCur); i++) await sleep(250);
note((await cacheNames()).includes(vCur), `new service worker installed its cache (${vCur})`);
await sleep(1000);

async function visitAll(label) {
  for (const t of TABS) {
    await page.evaluate(h => { location.hash = h; }, t); await sleep(1200);
    const r = await page.evaluate(ph => {
      const v = document.querySelector('.view:not(.leaving)');
      const txt = v?.innerText || '';
      return { soon: txt.includes(ph) || !!v?.querySelector('.soon'), len: txt.trim().length, hash: location.hash, h1: v?.querySelector('h1, .lt-text')?.textContent?.trim() || '' };
    }, PLACEHOLDER);
    note(!r.soon && r.len > 80 && r.hash === t, `${label} ${t} renders content (${r.len} chars, title "${r.h1}")${r.soon ? ' PLACEHOLDER' : ''}`);
    if (!t.includes('activity')) for (const p of await tabbarProblems(page)) note(false, `${label} ${t} tab bar: ${p}`);
  }
}
// 2a. first reload after the switch (the mixed-cache moment), 2b. second reload (settled new version)
await page.reload(); await sleep(1800); await visitAll('after upgrade (1st reload)');
await page.reload(); await sleep(1800); await visitAll('after upgrade (2nd reload)');
// data saved by the previous version survives: history/plan/nick intact, gender added as null, v4 fields default
const got = await page.evaluate(async () => { const { load } = await import('./js/core/state.js'); const s = load(); return { v: s.v, hist: s.history.length, wid: s.history.map(w => w.wid).join(), nick: s.nick, uid: s.uid, split: s.settings.split, days: s.settings.days, rotation: s.rotation, goal: s.profile?.goal, gender: s.profile?.gender, hasGender: !!s.profile && 'gender' in s.profile, painful: Object.keys(s.painful), disliked: Object.keys(s.disliked), lw: Object.keys(s.lastWeights).length, wd: s.settings.weekdays, pe: s.planEdits, gym: s.gym, rt: s.settings.reminderTime, dis: s.dismissed, pc: s.settings.painCap, model: s.model, mins: s.settings.minutes, rmode: s.settings.restMode }; });
note(got.hist === SEED.history.length && got.wid === SEED.history.map(w => w.wid).join(), `history survives the upgrade (${got.hist} workouts)`);
note(got.nick === SEED.nick && got.uid === SEED.uid && got.split === SEED.settings.split && got.days === SEED.settings.days && got.rotation === SEED.rotation && got.goal === SEED.profile.goal, 'nick, code, split, days, rotation and goal survive');
note(got.hasGender && got.gender === null, 'profile.gender added as null');
note(got.v === 9 && got.lw === Object.keys(SEED.lastWeights).length && got.painful.join() === Object.keys(SEED.painful).join() && got.disliked.join() === Object.keys(SEED.disliked).join(), 'schema v9 (migrated from v4), last weights, removed exercises intact');
note(got.pc === 3 && JSON.stringify(got.model) === JSON.stringify({ pain: {}, returns: {}, equip: { bar: 20, plate: 1.25, dbStep: 2.5, dbMax: 40, stackStep: 5, bw: null }, seed: {}, meso: { start: null } }), 'v5/v6/v8 fields: painCap 3, empty pain model, default equipment, no remembered weights, no wave start');
note(got.wd === null && JSON.stringify(got.pe) === '{}' && got.gym === null, 'v4 fields: weekdays null, planEdits {}, gym null');
note(got.mins === null && got.rmode === 'auto', 'Batch A fields: minutes null (no budget for old accounts), restMode auto');
note(got.rt === '18:00' && JSON.stringify(got.dis) === '{}', 'Batch 6.3 fields: reminderTime 18:00, dismissed {}');
// the stored copy keeps the history too after the next save
const stored = await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('spotter.main')); const old = JSON.parse(localStorage.getItem('spotter.v1')); return { hist: r.history.length, gender: r.profile?.gender, oldHist: old.history.length, oldV: old.v }; });
note(stored.hist === SEED.history.length, `stored history still ${stored.hist} workouts`);
// Batch DS: the install moved from the shared key spotter.v1 to spotter.main; the old key is only read, never rewritten
note(stored.oldHist === SEED.history.length && stored.oldV <= 9, 'legacy spotter.v1 keeps its full history (the previous build owns it; the new one only reads it)');
// the settings screen for the new field renders
await page.evaluate(() => { location.hash = '#/settings/gender'; }); await sleep(1000);
note(await page.evaluate(() => /Стать/.test(document.querySelector('.view:not(.leaving)')?.innerText || '')), 'settings/gender renders');
await page.evaluate(() => { location.hash = '#/settings/weights'; }); await sleep(1000);
note(await page.evaluate(() => /Гриф/.test(document.querySelector('.view:not(.leaving)')?.innerText || '')), 'settings/weights renders');
// the settled cache must hold the current app.js, not the old one
const same = await page.evaluate(async () => { const a = await (await caches.match('js/app.js')).text(); const f = await (await fetch('js/app.js', { cache: 'reload' })).text(); return a === f; });
note(same, 'cached js/app.js equals the served one');
note(!errs.length, `no page errors ${errs.join('|')}`);
await b.close(); server.close(); fs.rmSync(tmp, { recursive: true, force: true });
console.log(fails.length ? 'UPGRADE FAIL' : 'UPGRADE PASS'); process.exit(fails.length ? 1 : 0);
