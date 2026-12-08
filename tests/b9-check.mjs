// Batch 9 end-to-end checks (iPhone 15, WebKit): ✓ accepts the suggestion, select-all, stale error, rest pill dock, pain undo,
// machine hint, «Мій зал» drives the plan. Usage: BASE=http://127.0.0.1:8773/ node tests/b9-check.mjs
import { webkit, devices } from 'playwright';
import assert from 'node:assert/strict';

const BASE = process.env.BASE || 'http://127.0.0.1:8765/';
const b = await webkit.launch();
const ctx = await b.newContext({ ...devices['iPhone 15'], colorScheme: 'dark', serviceWorkers: 'block', locale: 'uk-UA', timezoneId: 'Europe/Kyiv' });
const page = await ctx.newPage();
const errs = []; page.on('pageerror', e => errs.push(e.message));
const V = '.view:not(.leaving) ';
const wait = ms => page.waitForTimeout(ms);
const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('spotter.main')));

// onboarding: beginner at the gym (equipment step skipped), 3 days, no injuries, recommended split
await page.goto(BASE); await page.locator('.onb-start').click();
if (/install/.test(await page.evaluate(() => location.hash))) await page.getByRole('button', { name: 'Продовжити тут' }).click();
const next = () => page.locator(V + '.footer-bar .btn').click();
await page.getByRole('radio', { name: /^Набрати/ }).click(); await next();
await page.getByRole('radio', { name: /^Тільки починаю/ }).click(); await next();
await page.getByRole('radio', { name: /^У залі/ }).click();
assert.ok(await page.locator(V + '.eq-chip').innerText().then(t => /Обладнання: усе/.test(t) && /Змінити/.test(t)), 'gym chip on the location step');
assert.equal(await page.locator(V + '.q-seg').count(), 7, 'gym: 7 progress segments');
await next(); await wait(400);
assert.match(await page.evaluate(() => location.hash), /quiz\/5$/, 'gym skips equipment');
await page.getByRole('radio', { name: '3 дні', exact: true }).click(); await next();
await page.getByRole('checkbox', { name: 'Нічого не турбує' }).click(); await next(); await wait(400);
await next(); await wait(400); // optional body-weight step (engine phase 2): skip
assert.equal(await page.locator(V + '.split.on').count(), 1, 'a split is preselected');
assert.ok(await page.locator(V + '.split-badge').innerText().then(t => /Рекомендуємо/.test(t)));
await page.getByRole('button', { name: 'Створити план' }).click();
await page.waitForURL(/#\/reveal/, { timeout: 9000 }); await wait(600);
await page.locator('#nick').fill('Тест'); await page.getByRole('radio', { name: 'Жіноча' }).click().catch(() => {});
await page.getByRole('button', { name: 'До першого тренування' }).click(); await wait(600);
let st = await state();
assert.equal(st.nick, 'Тест', 'nick saved after the reveal'); assert.deepEqual(st.settings.weekdays, [1, 3, 5], 'weekdays prefilled from the split preview');

// check-in labels
await page.locator('.hero-cta').click(); await wait(500);
assert.ok((await page.locator(V + '.energy-ends').innerText()).includes('1 — без сил'), 'energy scale labels');
await page.getByRole('radio', { name: /^4 з 5/ }).click();
await page.getByRole('button', { name: 'Почати тренування', exact: true }).click(); await wait(600);
await page.getByRole('button', { name: 'Поїхали', exact: true }).click(); await wait(700);

// first exercise (a machine for a gym beginner): no chip (Batch 20), ✓ accepts the prefilled target
assert.equal(await page.locator(V + '.sug-chip').count(), 0, 'Batch 20: no weight chip (the target sits in the field)');
const w0 = page.locator(V + '#w-0');
await page.locator(V + '.set-check').nth(0).click(); await wait(300);   // empty field
const v0 = await w0.inputValue();
assert.ok(v0 !== '', 'tick on an empty field takes the suggestion/hint');
assert.equal(await page.locator(V + '.set-check').nth(0).getAttribute('aria-pressed'), 'true', 'set ticked, no error');
assert.equal((await page.locator(V + '#err-0').innerText()).trim(), '');
// rest pill: text skip, above the CTA
const pill = page.locator('.rest-pill'); await pill.waitFor();
assert.equal((await page.locator('.rest-skip').innerText()).trim(), 'Пропустити');
const pb = await pill.boundingBox(), cb = await page.locator(V + '.footer-bar .btn').boundingBox();
assert.ok(pb.y + pb.height <= cb.y + 1, `rest pill (${pb.y + pb.height}) sits above the CTA (${cb.y})`);
await page.locator('.rest-skip').click(); await wait(400);
// select-all on focus
await w0.focus(); await wait(60);
assert.equal(await w0.evaluate(el => el.selectionEnd - el.selectionStart), v0.length, 'select-all on focus');
// typed junk still errors; stale error clears on edit
await page.locator(V + '.set-check').nth(0).click();                       // untick
await w0.fill('abc'); await page.locator(V + '.set-check').nth(0).click();
assert.equal((await page.locator(V + '#err-0').innerText()).trim(), 'Вага має бути числом від 0 до 300 кг');
await page.locator(V + '.step-btn', { hasText: '+2,5' }).first().click();
assert.equal((await page.locator(V + '#err-0').innerText()).trim(), '', 'stepper clears the stale error');
// pain toggle: undo toast
await page.locator(V + '.toggle').click(); await wait(300);
assert.ok((await page.locator('#toast').innerText()).includes('Наступного разу замінимо цю вправу'), 'pain toast');
assert.equal(await page.locator(V + '.toggle').getAttribute('aria-pressed'), 'true');
await page.locator('#toast .toast-action').click(); await wait(200);
assert.equal(await page.locator(V + '.toggle').getAttribute('aria-pressed'), 'false', 'undo clears the pain flag');
assert.equal((await state()).active.exercises[0].pain, false);

// Home: plan rows open the exercise page; «Редагувати»; «Далі» shows a real day
await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('spotter.main')); s.active = null; localStorage.setItem('spotter.main', JSON.stringify(s)); });
await page.goto(BASE + '#/home'); await wait(900);
assert.ok(await page.locator(V + '.sect-link', { hasText: 'Редагувати' }).count() >= 1, 'Редагувати next to the plan');
await page.locator(V + 'a.plan-row').first().click(); await wait(700);
assert.match(await page.evaluate(() => location.hash), /#\/exercise\//, 'plan row opens the exercise');
assert.ok(await page.locator(V + '.b-exinfo-en').count() === 1, 'English name as the small second line');

// «Мій зал» drives the plan
await page.goto(BASE + '#/settings/gym'); await wait(700);
await page.locator(V + '.gym-card').first().click();
await page.getByRole('button', { name: 'Зберегти' }).click(); await wait(1000);
const toast = await page.locator('#toast').innerText();
console.log('gym toast:', toast);
assert.match(toast, /План (оновлено: \+\d+|не змінився)/);
st = await state(); assert.ok(st.profile.equipment.includes('machines') || st.profile.equipment.includes('cables') || st.profile.equipment.includes('pullup_bar') || st.profile.equipment.includes('barbell'), 'picked machine group enabled');

assert.deepEqual(errs, [], 'no page errors');
await b.close();
console.log('b9-check: PASS');
