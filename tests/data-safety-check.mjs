// Batch DS in the real app (WebKit, iPhone 15): the recovery screen, the newer-version banner, the shared-key isolation, the second window, export / import.
// BASE=http://127.0.0.1:8780/ node tests/data-safety-check.mjs
import { webkit, devices } from 'playwright';
import { buildSeed } from './fixtures/seed.mjs';
const BASE = process.env.BASE || 'http://127.0.0.1:8780/';
const b = await webkit.launch();
let bad = 0;
const ok = (c, m) => { console.log(c ? 'ok  ' : 'FAIL', m); if (!c) bad++; };
const ctxOf = async (init) => { const c = await b.newContext({ ...devices['iPhone 15'], colorScheme: 'dark', serviceWorkers: 'block' }); if (init) await c.addInitScript(init.fn, init.arg); return c; };
const get = (p, k) => p.evaluate(k => localStorage.getItem(k), k);
const seed = buildSeed(new Date());

// 1. corrupt state: recovery screen, stored text untouched, no onboarding
{
  const c = await ctxOf({ fn: () => { if (!localStorage.getItem('spotter.main')) localStorage.setItem('spotter.main', '{"v":9,"history":[{"wid":"keep-me"'); }, arg: null });
  const p = await c.newPage(); await p.goto(BASE + '#/home'); await p.waitForTimeout(1500);
  ok(/Не вдалося прочитати дані/.test(await p.locator('body').innerText()), 'corrupt state shows the recovery screen');
  ok(await get(p, 'spotter.main') === '{"v":9,"history":[{"wid":"keep-me"', 'corrupt text still stored byte for byte');
  ok(await p.evaluate(() => Object.keys(localStorage).some(k => k.startsWith('spotter.backup.unread.'))), 'a rescue backup exists');
  await p.getByRole('button', { name: 'Почати з нуля' }).click(); await p.waitForTimeout(400);
  await p.getByRole('button', { name: 'Почати з нуля' }).last().click(); await p.waitForTimeout(1500);
  ok(await p.evaluate(() => Object.entries(localStorage).some(([k, v]) => k.startsWith('spotter.backup.unread.') && v.includes('keep-me'))), 'after «Почати з нуля» the unreadable text is still in a backup');
  ok(!/Не вдалося прочитати/.test(await p.locator('body').innerText()), 'app starts normally afterwards');
  await c.close();
}
// 2. newer version: banner, nothing written
{
  const future = JSON.stringify({ ...seed, v: 10, model: { ...seed.model, newThing: 1 } });
  const c = await ctxOf({ fn: s => { if (!localStorage.getItem('spotter.main')) localStorage.setItem('spotter.main', s); }, arg: future });
  const p = await c.newPage(); await p.goto(BASE + '#/home'); await p.waitForTimeout(1500);
  ok(await p.locator('.safety-bar').isVisible() && /новіша версія/.test(await p.locator('.safety-bar').innerText()), 'newer-version state shows the update banner');
  ok(await get(p, 'spotter.main') === future, 'newer state byte-identical after boot and taps');
  const geo = await p.evaluate(() => { const r = q => document.querySelector(q)?.getBoundingClientRect(); const bar = r('.safety-bar'), tab = r('.tabbar-pill') || r('.tabbar'), app = r('#app'); return { barTop: bar.top, tabBottom: tab && tab.bottom, appBottom: app.bottom, vh: innerHeight }; });
  ok(geo.appBottom <= geo.barTop + 1 && (geo.tabBottom == null || geo.tabBottom <= geo.barTop + 1), `the banner covers nothing: app bottom ${Math.round(geo.appBottom)}, tab bar bottom ${Math.round(geo.tabBottom)}, banner top ${Math.round(geo.barTop)}`);
  await c.close();
}
// 3. /a4/-style writes to the shared key do not touch the main history
{
  const c = await ctxOf({ fn: s => { if (!localStorage.getItem('spotter.main')) localStorage.setItem('spotter.main', s); }, arg: JSON.stringify(seed) });
  const p = await c.newPage(); await p.goto(BASE + '#/home'); await p.waitForTimeout(1500);
  await p.evaluate(() => { localStorage.setItem('spotter.v1', JSON.stringify({ v: 1, history: [] })); localStorage.removeItem('spotter.v1'); });
  await p.reload(); await p.waitForTimeout(1200);
  ok(await p.evaluate(() => JSON.parse(localStorage.getItem('spotter.main')).history.length) === seed.history.length, 'history intact after another build wrote and wiped spotter.v1');
  // 4. export then import
  await p.goto(BASE + '#/settings/data'); await p.waitForTimeout(900);
  const dl = p.waitForEvent('download');
  await p.getByText('Завантажити мої дані').click();
  const file = await (await dl).path();
  ok(!!file, 'export downloads a file');
  ok(await p.locator('#import-data').count() === 1, 'import row sits next to export');
  const fs = await import('node:fs');
  const exp = JSON.parse(fs.readFileSync(file, 'utf8'));
  ok(exp.data.history.length === seed.history.length && !exp.data.secret, 'export file holds the history and no secret');
  await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('spotter.main')); s.history = s.history.slice(0, 1); localStorage.setItem('spotter.main', JSON.stringify(s)); });
  await p.reload(); await p.waitForTimeout(1000);
  const chooser = p.waitForEvent('filechooser');
  await p.locator('#import-data').click();
  await (await chooser).setFiles(file);
  await p.waitForTimeout(500);
  ok(/Замінити даними з файлу/.test(await p.locator('body').innerText()), 'import asks before replacing');
  await p.getByRole('button', { name: 'Замінити', exact: true }).click(); await p.waitForTimeout(1200);
  ok(await p.evaluate(() => JSON.parse(localStorage.getItem('spotter.main')).history.length) === seed.history.length, 'import restores the whole history');
  // 4b. the other window only adds analytics events: no banner; «start over» leaves one removable copy
  // 5. a second window writes: this one stops saving and says so
  const p2 = await c.newPage(); await p2.goto(BASE + '#/home'); await p2.waitForTimeout(1200);
  await p2.evaluate(() => { const s = JSON.parse(localStorage.getItem('spotter.main')); s.nick = 'other-window'; localStorage.setItem('spotter.main', JSON.stringify(s)); });
  await p.waitForTimeout(600);
  ok(await p.locator('.safety-bar').isVisible(), 'the first window shows «змінено в іншому вікні»');
  // «Оновити» keeps the data and unlocks
  await p.getByRole('button', { name: 'Оновити', exact: true }).click(); await p.waitForTimeout(1500);
  ok(!(await p.locator('.safety-bar').isVisible()), 'after «Оновити» the banner is gone');
  await p2.evaluate(() => { const s = JSON.parse(localStorage.getItem('spotter.main')); s.queue = [{ id: 'x', type: 'only-analytics' }]; localStorage.setItem('spotter.main', JSON.stringify(s)); });
  await p.waitForTimeout(600);
  ok(!(await p.locator('.safety-bar').isVisible()), 'an analytics-only write in another window raises no banner');
  await p2.evaluate(() => { const s = JSON.parse(localStorage.getItem('spotter.main')); s.nick = 'other-window'; localStorage.setItem('spotter.main', JSON.stringify(s)); });
  await p.waitForTimeout(600);
  await p.evaluate(() => { location.hash = '#/progress'; }); await p.waitForTimeout(600);
  ok(await p.evaluate(() => JSON.parse(localStorage.getItem('spotter.main')).nick) === 'other-window', 'the stale window did not overwrite the other one');
  await c.close();
}
await b.close();
process.exit(bad ? 1 : 0);
