// Batch 4b check (iPhone 15, WebKit, dark): quiz injury map toggles + list fallback, plan-building screen (ticks, captions, no overflow),
// swap sheet for a bodyweight exercise has no «Тренажер зайнятий». CSP stylesheet notice filtered as in b4-check.
import { webkit, devices } from 'playwright';
import assert from 'node:assert/strict';
const BASE = process.env.BASE || 'http://127.0.0.1:8765/';
const b = await webkit.launch();
const ctx = await b.newContext({ ...devices['iPhone 15'], deviceScaleFactor: 1, colorScheme: 'dark' });
const page = await ctx.newPage();
const errs = [];
page.on('console', m => { if (m.type() === 'error' && !/Refused to apply a stylesheet/.test(m.text())) errs.push(m.text()); });
page.on('pageerror', e => errs.push(String(e)));
const V = '.view:not(.leaving) ';
const noOverflow = async tag => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'horizontal overflow ' + tag);
const hash = () => page.evaluate(() => location.hash);
const hashIs = async re => { for (let i = 0; i < 200; i++) { if (re.test(await hash())) return; await page.waitForTimeout(50); } assert.fail('hash ' + re + ' got ' + await hash()); };

await page.goto(BASE);
await page.locator('.onb-start').click(); await page.waitForTimeout(500);
const bc = page.getByRole('button', { name: 'Продовжити в браузері' }); if (await bc.count()) await bc.click();
const next = () => page.locator(V + '.footer-bar .btn').click();
for (let i = 1; i <= 5; i++) {
  await hashIs(new RegExp(`quiz/${i}$`)); await page.waitForTimeout(450);
  if (i <= 3) await page.locator(V).getByRole('radio').first().click();
  if (i === 5) await page.locator(V).getByRole('radio').nth(2).click();
  await page.waitForTimeout(250); await next();
}
// step 6: body map
await hashIs(/quiz\/6$/); await page.waitForTimeout(500);
const on = () => page.evaluate(() => [...new Set([...document.querySelectorAll('.view:not(.leaving) .inj-spot.on')].map(e => e.dataset.a))].sort());
const chk = () => page.evaluate(() => [...document.querySelectorAll('.view:not(.leaving) .area[aria-checked=true]')].map(e => e.textContent).sort());
await page.locator(V + '.inj-spot[data-a="knee"]').first().click({ force: true });
await page.locator(V + '.inj-spot[data-a="lower_back"]').first().click({ force: true });
await page.waitForTimeout(300);
assert.deepEqual(await on(), ['knee', 'lower_back']);
assert.deepEqual(await chk(), ['Коліна', 'Поперек']);
await page.locator(V + '.inj-spot[data-a="knee"]').first().click({ force: true });   // toggle off
await page.waitForTimeout(300);
assert.deepEqual(await on(), ['lower_back']);
await page.locator(V + '.area', { hasText: 'Плечі' }).click();                       // list fallback drives the map too
await page.waitForTimeout(300);
assert.deepEqual(await on(), ['lower_back', 'shoulder']);
await noOverflow('quiz 6');
await page.evaluate(() => document.querySelector('.view:not(.leaving) .bm-inj').scrollIntoView({ block: 'center' }));
await page.screenshot({ path: 'shots/b4-injury-map.png' });
await next();
// step 7 nick, 8 split
await hashIs(/quiz\/7$/); await page.waitForTimeout(450); await next();
await hashIs(/quiz\/8$/); await page.waitForTimeout(450);
await page.locator(V).getByRole('radio').first().click();
await page.getByRole('button', { name: 'Створити план' }).click();
// building moment
await hashIs(/#\/building$/);
await page.waitForTimeout(1900);
const mid = await page.evaluate(() => ({ cap: document.querySelector('.build-caption').textContent, done: document.querySelectorAll('.build-line.done').length, total: document.querySelectorAll('.build-line').length, spin: !!document.querySelector('.build-status .build-spin') }));
console.log('building mid', JSON.stringify(mid));
assert.ok(mid.spin && mid.done >= 1 && mid.done < mid.total, 'items tick in one by one');
assert.ok(/Аналізую|Підбираю|Балансую|Готово/.test(mid.cap));
await noOverflow('building');
await page.screenshot({ path: 'shots/b4-plan-build.png' });
const t0 = Date.now();
await hashIs(/#\/reveal$/);
console.log('reveal after ~', 1900 + Date.now() - t0, 'ms');
await page.getByRole('button', { name: 'До першого тренування' }).click();
// workout: make slot 1 a bodyweight exercise, open its swap sheet
await page.locator(V + '.hero-cta').click(); await hashIs(/#\/checkin$/); await page.waitForTimeout(500);
await page.locator(V + '#sleep').evaluate(el => { el.value = '8'; el.dispatchEvent(new Event('input', { bubbles: true })); });
await page.locator(V).getByRole('radio', { name: /^4 з 5/ }).click();
await page.getByRole('button', { name: 'Почати тренування' }).click();
await hashIs(/#\/workout$/);
await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('spotter.main')); const x = s.active.exercises[0]; x.id = 'push_up'; x.muscle = 'chest'; x.log.forEach(l => { l.w = '0'; }); localStorage.setItem('spotter.main', JSON.stringify(s)); });
await page.reload(); await hashIs(/#\/workout$/); await page.waitForTimeout(600);
await page.goto(BASE + '#/ex/0'); await page.waitForTimeout(700);
await page.getByRole('button', { name: 'Швидка заміна' }).click(); await page.waitForTimeout(500);
const reasons = await page.locator('.scrim:not(.leaving) .reason').allInnerTexts();
console.log('bodyweight reasons', reasons.map(r => r.trim()));
assert.ok(reasons.length >= 2 && !reasons.some(r => /Тренажер зайнятий/.test(r)), 'no gym-only reason for bodyweight');
await noOverflow('swap sheet');
assert.deepEqual(errs, [], 'console errors');
console.log('B4B CHECK PASS'); await b.close();
