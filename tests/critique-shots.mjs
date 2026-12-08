// Critique-panel screenshots: iPhone SE, persona states, edge cases. Usage: node tests/critique-shots.mjs
import { webkit, devices } from 'playwright';
const out = new URL('../shots/critique/', import.meta.url).pathname;
const URL_ = 'http://127.0.0.1:8765/';
const b = await webkit.launch();
const errors = [];
async function page(dev, scheme = 'light') {
  const ctx = await b.newContext({ ...devices[dev], colorScheme: scheme, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  p.on('pageerror', e => errors.push(dev + ' pageerror: ' + e.message));
  return p;
}
const state = (profile, split, extra = {}) => ({ v: 1, uid: 'SP-TEST', secret: 'ABCDEFGH', createdAt: new Date().toISOString(), nick: extra.nick ?? 'Іра',
  ref: null, profile, settings: { days: profile.days, split }, rotation: extra.rotation || 0, painful: {}, lastWeights: extra.lastWeights || {}, history: [], active: null, queue: [], lastWhere: 'gym', theme: 'system' });
async function seed(p, st, hash) {
  await p.goto(URL_);
  await p.evaluate(s => localStorage.setItem('spotter.main', JSON.stringify(s)), st);
  await p.goto(URL_ + '?r=' + Date.now() + hash); await p.waitForTimeout(500);
}
const shot = async (p, name, full = false) => { await p.waitForTimeout(350); await p.screenshot({ path: out + name + '.png', fullPage: full }); };

// 1. iPhone SE: fresh flow key screens
{
  const p = await page('iPhone SE');
  await p.goto(URL_); await shot(p, 'se-welcome');
  await p.goto(URL_ + '#/quiz/5'); await shot(p, 'se-quiz5');
  await seed(p, state({ goal: 'gain', level: 'beginner', location: 'both', days: 3, injuries: [] }, 'ppl', { nick: 'Олександра-Вікторія' }), '#/today');
  await shot(p, 'se-today-longnick');
  await p.goto(URL_ + '#/checkin'); await shot(p, 'se-checkin-both');
  await p.getByRole('radio', { name: /^3 з 5/ }).click();
  await p.locator('.footer-bar .btn').click(); await p.waitForTimeout(300);
  await p.goto(URL_ + '#/ex/0'); await shot(p, 'se-exercise');
  await p.evaluate(() => window.scrollTo(0, 500)); await shot(p, 'se-exercise-scrolled');
}
// 2. Persona #7 Vladyslav (elbow + lower back, returning, gym, upper/lower x2)
{
  const p = await page('iPhone 15');
  await seed(p, state({ goal: 'gain', level: 'returning', location: 'gym', days: 4, injuries: ['elbow', 'lower_back'] }, 'ul2', { nick: 'Влад' }), '#/today');
  await shot(p, 'p7-today', true);
  await p.goto(URL_ + '#/checkin'); await p.getByRole('radio', { name: /^4 з 5/ }).click(); await p.locator('.footer-bar .btn').click(); await p.waitForTimeout(300);
  await shot(p, 'p7-workout', true);
  await p.goto(URL_ + '#/ex/2'); await shot(p, 'p7-ex3');
  await p.locator('button', { hasText: 'Швидка заміна' }).click(); await p.locator('.reason').first().click(); await shot(p, 'p7-swap-none');
}
// 3. Persona #1 Daria (home, knee)
{
  const p = await page('iPhone 15', 'dark');
  await seed(p, state({ goal: 'maintain', level: 'intermediate', location: 'home', days: 3, injuries: ['knee'] }, 'ul2', { nick: 'Дарія', rotation: 1 }), '#/today');
  await shot(p, 'p1-today-lower', true);
  await p.goto(URL_ + '#/checkin'); await p.getByRole('radio', { name: /^4 з 5/ }).click(); await p.locator('.footer-bar .btn').click(); await p.waitForTimeout(300);
  await p.goto(URL_ + '#/ex/4'); await shot(p, 'p1-plank');
}
// 4. Returning user with memory (Dmytro #8): workout 2 prefill
{
  const p = await page('iPhone 15');
  await seed(p, state({ goal: 'cut', level: 'returning', location: 'gym', days: 3, injuries: [] }, 'fb3', { nick: 'Дмитро', rotation: 1,
    lastWeights: { squat: { w: 60, r: 12, date: new Date().toISOString() }, bench_press: { w: 50, r: 12, date: new Date().toISOString() } } }), '#/today');
  await shot(p, 'p8-today-memory');
  await p.goto(URL_ + '#/checkin'); await p.getByRole('radio', { name: /^2 з 5/ }).click(); await p.getByRole('radio', { name: '4 години або менше' }).click();
  await p.locator('.footer-bar .btn').click(); await p.waitForTimeout(300); await shot(p, 'p8-workout-two-notes');
  await p.goto(URL_ + '#/ex/0'); await shot(p, 'p8-ex-prefill');
}
console.log(errors.length ? errors.join('\n') : 'no errors');
await b.close();
