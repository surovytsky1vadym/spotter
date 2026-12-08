// Runs the real app flow, then feeds its queued events into metrics.js.
import { webkit, devices } from 'playwright';
import { computeAll } from '../app/js/metrics.js';
const b = await webkit.launch(); const c = await b.newContext(devices['iPhone 15']); const p = await c.newPage();
const U = 'http://127.0.0.1:8765/';
const tap = t => p.locator('button', { hasText: t }).first().click();
await p.goto(U + '#/quiz/1');
await tap('Набрати'); await tap('Далі'); await tap('Тільки починаю'); await tap('Далі'); await tap('У залі'); await tap('Далі');
await p.getByRole('radio', { name: '3 дні' }).click(); await tap('Далі'); await tap('Нічого не турбує'); await tap('Далі');
await p.fill('#nick', 'Тест'); await tap('Далі'); await tap('Усе тіло, 3 рази'); await tap('Створити план');
for (let k = 0; k < 2; k++) {
  await p.goto(U + '#/checkin'); await p.getByRole('radio', { name: /^4 з 5/ }).click(); await tap('Почати тренування');
  await p.goto(U + '#/ex/0'); await p.fill('#w-0', '40');
  for (let j = 0; j < 4; j++) await p.locator('.set-check').nth(j).click();
  if (k === 0) { await tap('Швидка заміна'); await tap('Тренажер зайнятий'); await p.fill('#w-0', '30'); await p.locator('.set-check').nth(0).click(); }
  await p.goto(U + '#/workout'); await tap('Зберегти тренування'); await p.locator('.sheet .btn-primary').click();
  await p.getByRole('radio', { name: '5 з 5' }).click();
}
const st = await p.evaluate(() => JSON.parse(localStorage.getItem('spotter.main')));
const types = st.queue.reduce((a, e) => (a[e.type] = (a[e.type] || 0) + 1, a), {});
console.log('events:', JSON.stringify(types));
const m = computeAll(st.queue, { invitees: 1 });
const show = o => Object.entries(o).filter(([k]) => k !== "events").map(([k, v]) => k + ": " + JSON.stringify(v, (kk, vv) => (kk === "formula" || kk === "series" ? undefined : vv)).slice(0, 300)).join("\n");
console.log(show(m));
await b.close();
