// Spotter v2 visual walkthrough (Playwright WebKit). Usage:
//   node tests/v2-shots.mjs                 → iPhone 15 + iPhone SE, dark + light
//   node tests/v2-shots.mjs ip15 dark       → one device / scheme
// Saves to shots/v2/<dev>-<scheme>-NN-name.png; prints console/page errors and horizontal overflow.
import { webkit, devices } from 'playwright';
import fs from 'node:fs';

const BASE = 'http://127.0.0.1:8765/';
const OUT = new URL('../shots/v2/', import.meta.url).pathname;
fs.mkdirSync(OUT, { recursive: true });
const DEV = { ip15: devices['iPhone 15'], se: { ...devices['iPhone SE'], viewport: { width: 375, height: 667 } } };
const [onlyDev, onlyScheme] = process.argv.slice(2);
const wait = ms => new Promise(r => setTimeout(r, ms));

async function until(page, fn, arg, timeout = 6000) {
  const end = Date.now() + timeout;
  for (;;) {
    if (await page.evaluate(fn, arg).catch(() => false)) return;
    if (Date.now() > end) throw new Error('timeout waiting for ' + String(fn).slice(0, 80));
    await wait(50);
  }
}
const hash = (page, re) => until(page, r => new RegExp(r).test(location.hash), re.source);

async function run(devKey, scheme) {
  const browser = await webkit.launch();
  const ctx = await browser.newContext({ ...DEV[devKey], colorScheme: scheme, serviceWorkers: 'block', locale: 'uk-UA', timezoneId: 'Europe/Kyiv' });
  // page.screenshot() injects a <style> (Playwright), which the app's CSP refuses: that one is filtered above.
  await ctx.addInitScript(() => { document.addEventListener('securitypolicyviolation', e => console.error('CSPV ' + e.violatedDirective + ' ' + e.sourceFile + ':' + e.lineNumber + ':' + e.columnNumber + ' ' + (e.sample || '').slice(0, 60))); });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if ((m.type() === 'error' || m.type() === 'warning') && !/Service Worker registration blocked|placard|style-src-elem :6:30|Refused to apply a stylesheet/.test(m.text())) errors.push(`${m.type()} @${page.url().split('#')[1] || ''}: ${m.text()}`); });
  let n = 0;
  const shot = async (name, { full = false, settle = 700 } = {}) => {
    await wait(settle);
    const file = `${OUT}${devKey}-${scheme}-${String(++n).padStart(2, '0')}-${name}.png`;
    // Overflow check on the active view scroller.
    const ov = await page.evaluate(() => {
      const v = [...document.querySelectorAll('#stage > .view')].pop();
      const bad = [];
      const W = innerWidth;
      for (const el of (v || document.body).querySelectorAll('*')) {
        const r = el.getBoundingClientRect();
        if (r.width && r.right > W + 1 && !el.closest('.reveal-rail, .cover, .onb-stage, .seg, svg, .fin-glow, .build-glow')) bad.push(`${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]} → ${Math.round(r.right)}`);
      }
      return bad.slice(0, 4);
    });
    if (ov.length) errors.push(`overflow on ${name}: ${ov.join(', ')}`);
    if (full) {
      // Screenshot the whole scroll height of the active view by resizing it.
      const hgt = await page.evaluate(() => { const v = [...document.querySelectorAll('#stage > .view')].pop(); return v ? v.scrollHeight : innerHeight; });
      const vp = page.viewportSize();
      await page.setViewportSize({ width: vp.width, height: Math.min(hgt, 4000) });
      await wait(300);
      await page.screenshot({ path: file, caret: 'initial' });
      await page.setViewportSize(vp);
    } else await page.screenshot({ path: file, caret: 'initial' });
  };

  await page.goto(BASE);
  await shot('welcome', { settle: 1400 });
  await page.getByRole('button', { name: 'Що саме і навіщо' }).click();
  await shot('privacy');
  await page.getByRole('button', { name: 'Зрозуміло' }).click();
  await wait(400);
  await page.getByRole('button', { name: 'Почати', exact: true }).click();
  if (/install/.test(await page.evaluate(() => location.hash))) { await shot('install'); await page.getByRole('button', { name: 'Продовжити в браузері' }).click(); }
  await hash(page, /quiz\/1$/);
  await page.getByRole('button', { name: 'Далі' }).click();
  await shot('quiz1-error');
  await page.getByRole('radio', { name: /^Набрати/ }).click();
  await hash(page, /quiz\/2$/); await shot('quiz2-level');
  await page.getByRole('radio', { name: /^Тренуюся регулярно/ }).click();
  await hash(page, /quiz\/3$/); await shot('quiz3-location');
  await page.getByRole('radio', { name: /^У залі/ }).click();
  await hash(page, /quiz\/4$/); await shot('quiz4-equipment');
  await page.getByRole('button', { name: 'Далі' }).click();
  await hash(page, /quiz\/5$/);
  await page.getByRole('radio', { name: '3 дні', exact: true }).click();
  await shot('quiz5-days', { settle: 200 });
  await hash(page, /quiz\/6$/);
  await page.getByRole('checkbox', { name: 'Коліна' }).click();
  await shot('quiz6-injuries');
  await page.getByRole('checkbox', { name: 'Коліна' }).click();
  await page.getByRole('checkbox', { name: 'Нічого не турбує' }).click();
  await page.getByRole('button', { name: 'Далі' }).click();
  await hash(page, /quiz\/7$/);
  await page.fill('#nick', 'Влад');
  await shot('quiz7-nick');
  await page.getByRole('button', { name: 'Далі' }).click();
  await hash(page, /quiz\/8$/);
  await page.locator('.split').filter({ hasText: 'PPL' }).first().click();
  await shot('quiz8-split');
  await page.getByRole('button', { name: 'Створити план' }).click();
  await hash(page, /building$/);
  await shot('building', { settle: 900 });
  await hash(page, /reveal$/);
  await shot('reveal', { settle: 1200 });
  await page.getByRole('button', { name: 'До першого тренування' }).click();
  await hash(page, /home$/);
  await shot('home-empty', { settle: 1200 });
  await shot('home-empty-full', { full: true });

  // check-in
  await page.locator('.hero-cta').click();
  await hash(page, /checkin$/);
  await shot('checkin', { settle: 900 });
  await page.getByRole('button', { name: 'Почати тренування' }).click();
  await shot('checkin-error', { settle: 600 });
  await page.locator('#sleep').evaluate(el => { el.value = '7.5'; el.dispatchEvent(new Event('input', { bubbles: true })); });
  await page.getByRole('radio', { name: /^4 з 5/ }).click();
  await page.locator('.pain-item').first().click();
  await shot('checkin-filled', { full: true });
  await page.getByRole('button', { name: 'Почати тренування' }).click();
  await hash(page, /workout$/);
  await shot('preview', { settle: 900 });
  await shot('preview-full', { full: true });
  await page.locator('.ex-change').nth(1).click();
  await shot('picker', { settle: 800 });
  await page.keyboard.press('Escape');
  await wait(500);
  await page.getByRole('button', { name: 'Поїхали' }).click();
  await hash(page, /ex\/0$/);
  await shot('live-0', { settle: 900 });
  await page.fill('#w-0', '60');
  await page.locator('.set-check').nth(0).click();
  await page.locator('.set-check').nth(1).click();
  await shot('live-0-logged', { settle: 900 });
  await page.getByRole('button', { name: 'Додати 15 секунд' }).click();
  await page.locator('.view:not(.leaving) .sets-card').scrollIntoViewIfNeeded();
  await shot('live-0-sets', { settle: 400 });
  await page.getByRole('button', { name: 'Швидка заміна' }).click();
  await shot('swap-sheet', { settle: 600 });
  await page.getByRole('button', { name: 'Тренажер зайнятий' }).click();
  await shot('swapped', { settle: 900 });
  await page.locator('.video-poster').click();
  await shot('player', { settle: 1200 });
  await page.getByRole('button', { name: 'Закрити відео' }).click();
  await wait(500);
  // log a few sets everywhere and finish
  const N = await page.locator('.wk-seg').count();
  for (let i = 0; i < N; i++) {
    await page.goto(BASE + `#/ex/${i}`); await wait(400);
    const sets = page.locator('.view:not(.leaving) .set-check');
    const k = await sets.count();
    for (let j = 0; j < k; j++) {
      const w = page.locator(`.view:not(.leaving) #w-${j}`);
      if (await w.count() && !(await w.inputValue())) await w.fill(String(20 + i * 5));
      if ((await sets.nth(j).getAttribute('aria-pressed')) !== 'true') await sets.nth(j).click();
    }
  }
  await page.getByRole('button', { name: 'Пропустити відпочинок' }).click().catch(() => {});
  await shot('live-last', { settle: 600 });
  await page.getByRole('button', { name: 'Завершити тренування' }).click();
  await hash(page, /done\//);
  await shot('finish', { settle: 1500 });
  await page.getByRole('radio', { name: '5 з 5' }).click();
  await shot('finish-full', { full: true });
  await page.getByRole('link', { name: 'Готово' }).click();
  await hash(page, /home$/);
  await shot('home-data', { settle: 1200 });
  await shot('home-data-full', { full: true });
  for (const t of ['progress', 'library', 'profile']) {
    await page.locator(`.tabbar .tab[data-tab="${t}"]`).click();
    await hash(page, new RegExp(t));
    await shot('tab-' + t, { settle: 1000 });
  }
  await page.locator('.tabbar .tab[data-tab="home"]').click();
  await hash(page, /home$/);
  await page.locator('.tab-train').click();
  await hash(page, /checkin$/);
  await shot('checkin-2', { settle: 900 });

  await browser.close();
  return errors;
}

for (const d of Object.keys(DEV)) {
  if (onlyDev && onlyDev !== d) continue;
  for (const sc of ['dark', 'light']) {
    if (onlyScheme && onlyScheme !== sc) continue;
    try {
      const errs = await run(d, sc);
      console.log(`${d} ${sc}: ${errs.length ? errs.length + ' issues' : 'clean'}`);
      [...new Set(errs)].slice(0, 30).forEach(e => console.log('  ' + e));
    } catch (e) { console.log(`${d} ${sc}: FAILED ${e.message.split('\n')[0]}`); }
  }
}
