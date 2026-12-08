// Batch 4c check (iPhone 15, WebKit, DPR 1, dark): equipment step, split picker, progress tab, plate sheet, warm-up sets.
// CSP stylesheet notice filtered as in b4-check.
import { webkit, devices } from 'playwright';
import assert from 'node:assert/strict';
const BASE = process.env.BASE || 'http://127.0.0.1:8765/';
const SHOTS = process.env.SHOTS || 'shots';
const b = await webkit.launch();
const ctx = await b.newContext({ ...devices['iPhone 15'], deviceScaleFactor: 1, colorScheme: 'dark' });
const page = await ctx.newPage();
const errs = [];
page.on('console', m => { if (m.type() === 'error' && !/Refused to apply a stylesheet/.test(m.text())) errs.push(m.text()); });
page.on('pageerror', e => errs.push(String(e)));
const V = '.view:not(.leaving) ';
const noOverflow = async tag => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.view:not(.leaving) *')].every(e => { const r = e.getBoundingClientRect(); return r.width === 0 || (r.right <= innerWidth + 1 && r.left >= -1) || e.closest('.reveal-rail,[data-scroll-x],.chips'); })), 'horizontal overflow ' + tag);
const hash = () => page.evaluate(() => location.hash);
const hashIs = async re => { for (let i = 0; i < 200; i++) { if (re.test(await hash())) return; await page.waitForTimeout(50); } assert.fail('hash ' + re + ' got ' + await hash()); };

await page.goto(BASE);
await page.locator('.onb-start').click(); await page.waitForTimeout(500);
const bc = page.getByRole('button', { name: 'Продовжити в браузері' }); if (await bc.count()) await bc.click();
const next = () => page.locator(V + '.footer-bar .btn').click();
for (let i = 1; i <= 3; i++) { await hashIs(new RegExp(`quiz/${i}$`)); await page.waitForTimeout(450); await page.locator(V).getByRole('radio').first().click(); await page.waitForTimeout(250); await next(); }
// 4: equipment
await hashIs(/quiz\/4$/); await page.waitForTimeout(500);
await noOverflow('equipment');
const bw = page.locator(V + '.equip-bw');
await bw.click(); await page.waitForTimeout(200);
assert.equal(await page.locator(V + '.equip[aria-checked=true]').count(), 1, 'bodyweight clears the rest');
await page.locator(V + '.equip', { hasText: 'Dumbbells' }).click(); await page.waitForTimeout(200);
assert.equal(await bw.getAttribute('aria-checked'), 'false');
await page.locator(V + '.q-body').evaluate(el => el.scrollIntoView({ block: 'end' }));
await page.evaluate(() => { const v = document.querySelector('.view:not(.leaving)'); v.scrollTop = v.scrollHeight; });
const gap = await page.evaluate(() => { const v = document.querySelector('.view:not(.leaving)'); const h = v.querySelector('.q-hint').getBoundingClientRect(), f = v.querySelector('.footer-bar .btn').getBoundingClientRect(); return f.top - h.bottom; });
assert.ok(gap >= 8, 'hint clear of CTA: ' + gap);
await next();
await hashIs(/quiz\/5$/); await page.waitForTimeout(450);
await page.locator(V).getByRole('radio').nth(2).click(); await page.waitForTimeout(250); await next();
await hashIs(/quiz\/6$/); await page.waitForTimeout(450); await page.locator(V + '.choice-none').click(); await page.waitForTimeout(250); await next();
await hashIs(/quiz\/7$/); await page.waitForTimeout(450);
await next();
await hashIs(/quiz\/8$/); await page.waitForTimeout(1500);
await noOverflow('split');
assert.equal(await page.locator(V + '.fit-badge').count(), 0, 'single group badge');
const cell = await page.evaluate(() => { const c = [...document.querySelectorAll('.view:not(.leaving) .ws-bar')].filter(e => e.textContent); return { w: Math.min(...c.map(e => e.offsetWidth)), clip: c.some(e => e.scrollWidth > e.clientWidth + 1), txt: [...new Set(c.map(e => e.textContent))] }; });
assert.ok(cell.w >= 40 && !cell.clip, JSON.stringify(cell));
assert.ok(!cell.txt.some(t => /^(FB|UP|LOW|PS\+L|PL\+L|C\+B|S\+A|CHST|DLTS)$/.test(t)), 'no cryptic labels ' + cell.txt);
await page.locator(V + '.split').first().click();
console.log('quiz ok', JSON.stringify(cell));

// Progress tab: charts and heatmap capped, tiles are inline (no broken images)
const { buildSeed } = await import('./fixtures/seed.mjs');
const seed = buildSeed(new Date());
seed.settings.split = 'fb3'; seed.rotation = 0;
const ctx2 = await b.newContext({ ...devices['iPhone 15'], deviceScaleFactor: 1, colorScheme: 'dark' });
await ctx2.addInitScript(x => { try { localStorage.setItem('spotter.main', JSON.stringify(x)); } catch {} }, seed);
const p2 = await ctx2.newPage();
p2.on('console', m => { if (m.type() === 'error' && !/Refused to apply a stylesheet/.test(m.text())) errs.push(m.text()); });
p2.on('pageerror', e => errs.push(String(e)));
await p2.goto(BASE + '#/progress'); await p2.waitForTimeout(2500);
const pr = await p2.evaluate(() => {
  const r = s => document.querySelector('.view:not(.leaving) ' + s).getBoundingClientRect();
  const lis = [...document.querySelectorAll('.view:not(.leaving) .b-list .bm-tile, .view:not(.leaving) .b-list img')];
  return { bar: r('.ch-bar .ch-svg').height, heat: r('.ch-heat .ch-svg').height, map: r('.b-muscles-map').height, bad: lis.filter(e => e.tagName === 'IMG').length, tiles: lis.length, ow: document.documentElement.scrollWidth - innerWidth };
});
console.log('progress', JSON.stringify(pr));
assert.ok(pr.bar <= 150 && pr.heat <= 150 && pr.map <= 176 && pr.bad === 0 && pr.tiles > 0 && pr.ow <= 0, JSON.stringify(pr));
await p2.evaluate(() => { const v = document.querySelector('.view:not(.leaving)'); v.scrollTop = 150; });
await p2.waitForTimeout(400);
await p2.screenshot({ path: `${SHOTS}/b4-progress.png` }).catch(() => {});

// Live workout: warm-up rows + plate sheet
await p2.goto(BASE + '#/checkin'); await p2.waitForTimeout(900);
await p2.locator('#sleep').evaluate(el => { el.value = '7.5'; el.dispatchEvent(new Event('input', { bubbles: true })); });
await p2.getByRole('radio', { name: /^4 з 5/ }).click();
await p2.getByRole('button', { name: 'Почати тренування' }).click(); await p2.waitForTimeout(1200);
await p2.evaluate(() => { location.hash = '#/ex/0'; }); await p2.waitForTimeout(1200);
const warm = await p2.evaluate(() => ({ rows: document.querySelectorAll('.view:not(.leaving) .warm-row').length, work: document.querySelectorAll('.view:not(.leaving) .set-row').length, plate: document.querySelectorAll('.view:not(.leaving) .plate-btn').length, cap: document.querySelector('.view:not(.leaving) .tag-warm')?.textContent, title: document.querySelector('.view:not(.leaving) .ex-title')?.textContent }));
console.log('live', JSON.stringify(warm));
assert.ok(warm.rows === 2 && warm.work === 4 && warm.plate >= 6 && warm.cap === 'Розминка', JSON.stringify(warm));
const ww = await p2.evaluate(() => [...document.querySelectorAll('.view:not(.leaving) .warm-row input')].map(i => i.value));
assert.ok(Number(ww[0]) >= 20 && Number(ww[2]) > Number(ww[0]), 'warm-up weights ramp ' + ww);
await p2.locator('.view:not(.leaving) .set-wrap:not(.warm-wrap) .plate-btn').first().click(); await p2.waitForTimeout(700);
assert.equal(await p2.locator('.sheet .plate-row').count() > 0 || (await p2.locator('.sheet .plate-empty').count()) > 0, true, 'plate sheet content');
console.log('sheet', (await p2.locator('.sheet').innerText()).replace(/\n+/g, ' | '));
assert.ok(await p2.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'overflow live');
await p2.screenshot({ path: `${SHOTS}/b4-plates.png` }).catch(() => {});
await b.close();
assert.deepEqual(errs, [], 'console errors');
console.log('b4c-check PASS');
