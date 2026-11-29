// Critic panel v2: persona journeys with realistic quiz answers (WebKit, iPhone 15 dark).
// Usage: node tests/critic-personas.mjs [personaId]  → shots/critic/<id>-NN-name.png + shots/critic/personas.json
import { webkit, devices } from 'playwright';
import fs from 'node:fs';

const BASE = 'http://127.0.0.1:8765/';
const OUT = new URL('../shots/critic/', import.meta.url).pathname;
fs.mkdirSync(OUT, { recursive: true });
const wait = ms => new Promise(r => setTimeout(r, ms));

const P = [
  { id: 'p1-daria', nick: 'Дарʼя', goal: /^Скинути/, level: /^Тільки починаю/, loc: /^Вдома/, eq: [], days: '3 дні', inj: ['Коліна'], split: 'Full Body ×3', sleep: 7, energy: 3, pain: [] },
  { id: 'p2-valeriia', nick: 'Валерія', goal: /^Набрати/, level: /^Тільки починаю/, loc: /^У залі/, eq: null, days: '3 дні', inj: [], split: 'Full Body ×3', sleep: 8, energy: 4, pain: [] },
  { id: 'p3-vlad', nick: 'Влад', goal: /^Набрати/, level: /^Тренуюся регулярно/, loc: /^У залі/, eq: null, days: '4 дні', inj: [], split: 'Upper / Lower ×2', sleep: 7, energy: 4, pain: [] },
  { id: 'p4-iryna', nick: 'Ірина', goal: /^Тримати/, level: /^Тренуюся регулярно/, loc: /^У залі/, eq: null, days: '3 дні', inj: ['Поперек'], split: 'Full Body ×3', sleep: 6, energy: 3, pain: [1] },
  { id: 'p5-dmytro', nick: 'Дмитро', goal: /^Набрати/, level: /^Тренуюся регулярно/, loc: /^У залі/, eq: null, days: '5 днів', inj: [], split: 'ULPPL', sleep: 4.5, energy: 2, pain: [] },
  { id: 'p6-yulia', nick: 'Юлія', goal: /^Скинути/, level: /^Тренуюся регулярно/, loc: /^Вдома/, eq: [], days: '4 дні', inj: [], split: 'Upper / Lower ×2', sleep: 7, energy: 4, pain: [] },
  { id: 'p7-vladyslav', nick: 'Владислав', goal: /^Набрати/, level: /^Повертаюся/, loc: /^У залі/, eq: null, days: '4 дні', inj: ['Лікті', 'Поперек'], split: 'Upper / Lower ×2', sleep: 7, energy: 3, pain: [0] },
  { id: 'p8-dmytro', nick: 'Дмитро-Олександр К.', goal: /^Скинути/, level: /^Повертаюся/, loc: /^І там/, eq: null, days: '3 дні', inj: [], split: 'PPL', sleep: 6.5, energy: 3, pain: [], where: 'Вдома' },
];
const only = process.argv[2];

async function hash(page, re, t = 6000) { const end = Date.now() + t; while (!re.test(await page.evaluate(() => location.hash))) { if (Date.now() > end) throw new Error('hash ' + re); await wait(60); } }

const out = {};
for (const p of P) {
  if (only && !p.id.includes(only)) continue;
  const browser = await webkit.launch();
  const ctx = await browser.newContext({ ...devices['iPhone 15'], colorScheme: 'dark', serviceWorkers: 'block', locale: 'uk-UA', timezoneId: 'Europe/Kyiv' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Service Worker|style-src|stylesheet/.test(m.text())) errors.push('console: ' + m.text()); });
  let n = 0;
  const shot = async (name, full = false, settle = 700) => {
    await wait(settle);
    const file = `${OUT}${p.id}-${String(++n).padStart(2, '0')}-${name}.png`;
    if (full) {
      const hgt = await page.evaluate(() => { const v = [...document.querySelectorAll('#stage > .view')].pop(); return v ? v.scrollHeight : innerHeight; });
      const vp = page.viewportSize();
      await page.setViewportSize({ width: vp.width, height: Math.min(hgt, 4000) }); await wait(300);
      await page.screenshot({ path: file }); await page.setViewportSize(vp);
    } else await page.screenshot({ path: file });
  };
  const text = sel => page.evaluate(s => [...document.querySelectorAll(`.view:not(.leaving) ${s}`)].map(e => e.innerText.replace(/\s+/g, ' ').trim()), sel);
  const rec = { errors };
  try {
    await page.goto(BASE); await wait(800);
    await page.getByRole('button', { name: 'Почати', exact: true }).click();
    if (/install/.test(await page.evaluate(() => location.hash))) await page.getByRole('button', { name: 'Продовжити в браузері' }).click();
    await hash(page, /quiz\/1$/);
    await page.getByRole('radio', { name: p.goal }).click(); await hash(page, /quiz\/2$/);
    await page.getByRole('radio', { name: p.level }).click(); await hash(page, /quiz\/3$/);
    await page.getByRole('radio', { name: p.loc }).click(); await hash(page, /quiz\/4$/);
    if (Array.isArray(p.eq)) {
      for (const b of await page.locator('.view:not(.leaving) .equip[aria-checked="true"]').all()) await b.click();
    }
    await shot('equipment');
    await (wait(450).then(() => page.locator('.view:not(.leaving)').getByRole('button', { name: 'Далі' }).click())); await hash(page, /quiz\/5$/);
    await page.getByRole('radio', { name: p.days, exact: true }).click(); await hash(page, /quiz\/6$/);
    if (p.inj.length) for (const a of p.inj) await page.getByRole('checkbox', { name: a }).click();
    else await page.getByRole('checkbox', { name: 'Нічого не турбує' }).click();
    await (wait(450).then(() => page.locator('.view:not(.leaving)').getByRole('button', { name: 'Далі' }).click())); await hash(page, /quiz\/7$/);
    await page.fill('#nick', p.nick);
    await (wait(450).then(() => page.locator('.view:not(.leaving)').getByRole('button', { name: 'Далі' }).click())); await hash(page, /quiz\/8$/);
    await page.locator('.view:not(.leaving) .split').filter({ has: page.locator('.split-name', { hasText: new RegExp('^' + p.split.replace(/[×/+ ]/g, '.') + '$') }) }).first().click();
    await page.getByRole('button', { name: 'Створити план' }).click();
    await hash(page, /reveal$/, 8000);
    await shot('reveal', false, 1200);
    rec.reveal = await text('.reveal-card, .rv-card, [class*="reveal"] li');
    await page.getByRole('button', { name: 'До першого тренування' }).click(); await hash(page, /home$/);
    await shot('home', true, 1200);
    rec.homePlan = await text('.plan-row, .today-row, .ex-row, .sect li');
    rec.homeAll = (await page.evaluate(() => [...document.querySelectorAll('#stage > .view')].pop().innerText)).slice(0, 1500);
    await page.locator('.hero-cta').click(); await hash(page, /checkin$/);
    await page.locator('#sleep').evaluate((el, v) => { el.value = String(v); el.dispatchEvent(new Event('input', { bubbles: true })); }, p.sleep);
    await page.getByRole('radio', { name: new RegExp('^' + p.energy + ' з 5') }).click();
    if (p.where) await page.getByRole('radio', { name: p.where }).click().catch(() => {});
    for (const i of p.pain) await page.locator('.pain-item').nth(i).click();
    await shot('checkin', true);
    rec.checkin = (await page.evaluate(() => [...document.querySelectorAll('#stage > .view')].pop().innerText)).slice(0, 1200);
    await page.getByRole('button', { name: 'Почати тренування' }).click(); await hash(page, /workout$/);
    await shot('preview', true, 900);
    rec.preview = (await page.evaluate(() => [...document.querySelectorAll('#stage > .view')].pop().innerText)).slice(0, 2000);
    await page.getByRole('button', { name: 'Поїхали' }).click(); await hash(page, /ex\/0$/);
    await shot('live0', false, 900);
    await page.locator('.view:not(.leaving) .ex-change, .view:not(.leaving) button:has-text("Обрати вправу")').first().click().catch(() => {});
    await shot('picker', false, 900);
    rec.picker = (await text('.sheet li, .sheet [role="option"], .sheet button')).slice(0, 20);
    await page.keyboard.press('Escape'); await wait(400);
    await page.getByRole('button', { name: 'Швидка заміна' }).click().catch(() => {});
    await wait(400);
    await page.getByRole('button', { name: 'Болить' }).click().catch(() => {});
    await shot('after-swap', false, 900);
    rec.afterSwap = (await page.evaluate(() => [...document.querySelectorAll('#stage > .view')].pop().innerText + '\n---SHEETS---\n' + [...document.querySelectorAll('.sheet')].map(s => s.innerText).join('\n'))).slice(0, 900);
    // profile with long nickname
    await page.goto(BASE + '#/profile'); await wait(900);
    await shot('profile', false, 600);
  } catch (e) { rec.fail = e.message.split('\n')[0]; await shot('fail', false, 100).catch(() => {}); }
  out[p.id] = rec;
  await browser.close();
  console.log(p.id, rec.fail || 'ok', errors.length ? errors.slice(0, 3) : '');
}
fs.writeFileSync(OUT + 'personas.json', JSON.stringify(out, null, 1));
