// Batch 4a check (the CSP 'Refused to apply a stylesheet' message is a known pre-existing WebKit/inline-style notice, same filter as b3c-check): welcome bars after a loop, quiz needs «Продовжити», tab icons aligned, no overflow/console errors.
import { webkit, devices } from 'playwright';
import assert from 'node:assert/strict';
const BASE = process.env.BASE || 'http://127.0.0.1:8765/';
const b = await webkit.launch();
const ctx = await b.newContext({ ...devices['iPhone 15'], deviceScaleFactor: 1, colorScheme: 'dark' });
const page = await ctx.newPage();
const errs = [];
page.on('console', m => { if (m.type() === 'error' && !/Refused to apply a stylesheet/.test(m.text())) errs.push(m.text()); });
page.on('pageerror', e => errs.push(String(e)));
await page.goto(BASE);
await page.waitForSelector('.onb-bar');
const scale = () => page.evaluate(() => [...document.querySelectorAll('.onb-bar-fill')].map(f => +new DOMMatrix(getComputedStyle(f).transform).a.toFixed(2)));
const n = (await scale()).length;
await page.waitForTimeout(2500);
const mid = await scale(); assert.ok(mid[0] > 0.3 && mid[0] < 0.7 && mid.slice(1).every(v => v === 0), 'mid slide 1 ' + mid);
await page.waitForTimeout(5000 * (n - 1) + 2500 - 2500 + 0); // into the last slide
await page.waitForTimeout(5000 - 0); // wrapped to slide 1 again
const loop = await scale();
console.log('bars after loop', loop);
assert.ok(loop[0] < 1 && loop.slice(1).every(v => v === 0), 'bars 2..n reset after loop: ' + loop);
// quiz
await page.locator('.onb-start').click();
await page.waitForTimeout(600);
if (/install/.test(page.url())) await page.getByRole('button', { name: 'Продовжити в браузері' }).click();
await page.waitForFunction(() => /quiz\/1$/.test(location.hash));
const V = '.view:not(.leaving) ';
const fb = page.locator(V + '.footer-bar .btn');
assert.equal((await fb.innerText()).trim(), 'Продовжити');
assert.ok(await fb.evaluate(e => e.classList.contains('is-off')));
await page.locator(V).getByRole('radio').first().click();
await page.waitForTimeout(900);
assert.match(page.url(), /quiz\/1$/, 'must not auto-advance');
assert.ok(!(await fb.evaluate(e => e.classList.contains('is-off'))));
await page.screenshot({ path: 'shots/b4-quiz.png' });
await fb.click(); await page.waitForFunction(() => /quiz\/2$/.test(location.hash));
// tab bar on a seeded app
const { buildSeed } = await import('./fixtures/seed.mjs');
const ctx2 = await b.newContext({ ...devices['iPhone 15'], deviceScaleFactor: 1, colorScheme: 'dark' });
await ctx2.addInitScript(x => { try { localStorage.setItem('spotter.main', JSON.stringify(x)); } catch {} }, buildSeed(new Date()));
const page2 = await ctx2.newPage(); page2.on('pageerror', e => errs.push(String(e))); page2.on('console', m => m.type() === 'error' && !/Refused to apply a stylesheet/.test(m.text()) && errs.push(m.text()));
await page2.goto(BASE + '#/home'); await page2.waitForTimeout(1200);
const tabs = await page2.evaluate(() => [...document.querySelectorAll('.tab')].map(t => { const r = t.querySelector('.tab-ic svg').getBoundingClientRect(); return { id: t.dataset.tab, cy: r.top + r.height / 2 }; }));
console.log('tabs', JSON.stringify(tabs));
if (tabs.length) {
  const idle = tabs.filter(t => t.id !== 'home');
  assert.ok(Math.max(...idle.map(t => t.cy)) - Math.min(...idle.map(t => t.cy)) <= 0.5, 'idle icon centres differ');
  const bar = await page2.evaluate(() => { const r = document.querySelector('.tabbar-pill').getBoundingClientRect(); return [r.bottom, innerHeight, r.left, r.right, innerWidth]; });
  assert.ok(Math.abs(bar[0] - bar[1]) <= 0.5 && bar[2] <= 0.5 && bar[3] >= bar[4] - 0.5, 'bar full bleed ' + bar);
  await page2.screenshot({ path: 'shots/b4-tabbar.png' });
}
assert.ok(await page2.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'horizontal overflow');
assert.deepEqual(errs, [], 'console errors');
console.log('B4 CHECK PASS'); await b.close();
