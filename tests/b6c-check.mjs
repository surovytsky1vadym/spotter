// Batch 6 part 3 UI checks at iPhone 15 dark, DPR 1: Home gym card, plan editor (last exercise, unavailable add), calendar edit of a not-begun workout, calendar today.
// BASE=http://127.0.0.1:8771/ node tests/b6c-check.mjs [--shots]   (screenshots into shots/)
import { webkit, devices } from 'playwright';
import { buildSeed } from './fixtures/seed.mjs';
const BASE = process.env.BASE || 'http://127.0.0.1:8765/';
const SHOTS = process.argv.includes('--shots');
const dev = { ...devices['iPhone 15'], deviceScaleFactor: 1 };
const b = await webkit.launch();
let bad = 0;
const ok = (c, m) => { console.log(c ? 'ok  ' : 'FAIL', m); if (!c) bad++; };
const errs = [];
async function open(seedFn) {
  const ctx = await b.newContext({ ...dev, colorScheme: 'dark' });
  const seed = buildSeed(new Date()); seedFn?.(seed);
  await ctx.addInitScript(s => { try { if (!localStorage.getItem('spotter.main')) localStorage.setItem('spotter.main', JSON.stringify(s)); } catch {} }, seed);
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => m.type() === 'error' && !/youtube|ytimg|googlevideo|Refused to apply/.test(m.text()) && errs.push(m.text().slice(0, 100)));
  return p;
}
const go = async (p, h, ms = 700) => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(ms); };
const shot = async (p, n, sel) => { if (!SHOTS) return; if (sel) { await p.locator(sel).first().evaluate(e => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(250); } await p.screenshot({ path: `shots/b6c-${n}.png` }); };
const dayType = p => p.evaluate(async () => (await import('./js/core/session.js')).nextDayType());
const stored = p => p.evaluate(() => JSON.parse(localStorage.getItem('spotter.main')));

// 1. Home gym card: shown for gym users with gym === null, opens the picker, dismiss persists.
{
  const p = await open();
  await p.goto(BASE + '#/home'); await p.waitForTimeout(1500);
  ok(await p.locator('.gym-card-home').count() === 1, 'Home shows «Налаштуй свій зал» for gym users without a gym');
  await shot(p, 'home-card', '.gym-card-home');
  const geo = await p.evaluate(() => { const c = document.querySelector('.gym-card-home').getBoundingClientRect(), x = document.querySelector('.gch-x').getBoundingClientRect(); return { l: c.left, r: c.right, xr: x.right, w: document.documentElement.clientWidth }; });
  ok(geo.l >= 0 && geo.r <= geo.w, `card inside the viewport (${Math.round(geo.l)}..${Math.round(geo.r)} of ${geo.w})`);
  await p.locator('.gch-main').click(); await p.waitForTimeout(700);
  ok(p.url().endsWith('#/settings/gym'), 'card opens #/settings/gym');
  await go(p, '#/home', 900);
  await p.locator('.gch-x').click(); await p.waitForTimeout(300);
  ok(await p.locator('.gym-card-home').count() === 0, 'dismiss hides the card');
  ok((await stored(p)).dismissed?.gymCard === true, 'dismissal persisted');
  await p.reload(); await p.waitForTimeout(1500);
  ok(await p.locator('.gym-card-home').count() === 0, 'stays hidden after reload');
  await p.context().close();
  const q = await open(s => { s.profile.location = 'home'; s.settings.location = 'home'; });
  await q.goto(BASE + '#/home'); await q.waitForTimeout(1500);
  ok(await q.locator('.gym-card-home').count() === 0, 'no card for home-only users');
  await q.context().close();
  const r = await open(s => { s.gym = ['leg_press']; });
  await r.goto(BASE + '#/home'); await r.waitForTimeout(1500);
  ok(await r.locator('.gym-card-home').count() === 0, 'no card once a gym is set');
  await r.context().close();
}

// 2. Plan editor: the last exercise cannot be removed; an added exercise that is not allowed is shown as unavailable.
{
  const p = await open();
  await p.goto(BASE + '#/home'); await p.waitForTimeout(1200);
  const dt = await dayType(p);
  await go(p, `#/plan/edit/${dt}`, 900);
  let n = await p.locator('.pe-card:not(.pe-blocked)').count();
  for (let i = 0; i < 12 && n > 1; i++) { await p.locator('.pe-card .pe-x:not([disabled])').first().click(); await p.waitForTimeout(150); n = await p.locator('.pe-card:not(.pe-blocked)').count(); }
  ok(n === 1, 'editor stops at one exercise');
  ok(await p.locator('.pe-card .pe-x[disabled]').count() === 1 && await p.locator('.pe-hint').count() === 1, 'last remove is disabled with a hint');
  await shot(p, 'editor-last');
  ok((await p.evaluate(async () => { const { load } = await import('./js/core/state.js'); const { buildDayEdited } = await import('./js/domain/plan.js'); const { ctxFor } = await import('./js/core/session.js'); const s = load(); return buildDayEdited(s.active?.dayType || Object.keys(s.planEdits)[0], ctxFor('gym'), s.profile.goal, 0, s.planEdits).length; })) === 1, 'plan really has one exercise');
  // unavailable add: a barbell exercise for a user without a barbell
  const q = await open(s => { s.profile.equipment = ['dumbbells', 'bench']; });
  await q.goto(BASE + '#/home'); await q.waitForTimeout(1200);
  const dt2 = await dayType(q);
  await q.evaluate(async d => {
    const { load, save } = await import('./js/core/state.js'); const { EXERCISES } = await import('./js/domain/plan.js'); const { DAY_TYPES } = await import('./js/data/splits.js');
    const s = load(); const muscles = new Set(DAY_TYPES[d].slots);
    const bb = EXERCISES.find(e => e.equip === 'barbell' && muscles.has(e.muscle));
    s.planEdits[d] = { add: [bb.id], remove: [], sets: {} }; save();
  }, dt2);
  await go(q, `#/plan/edit/${dt2}`, 900);
  const blocked = await q.locator('.pe-blocked').innerText().catch(() => '');
  ok(/Недоступно тут/.test(blocked) && blocked.length > 30, `unavailable add shown with a reason: ${blocked.replace(/\s+/g, ' ').slice(0, 90)}`);
  ok(await q.locator('text=Скинути зміни').count() === 1, '«Скинути зміни» available for it (hasEdits consistent)');
  await shot(q, 'editor-blocked', '.pe-blocked');
  await q.locator('.pe-blocked .pe-x').click(); await q.waitForTimeout(300);
  ok(await q.locator('.pe-blocked').count() === 0 && (await stored(q)).planEdits[dt2] === undefined, 'removing it clears the edit');
  await p.context().close(); await q.context().close();
}

// 3. Calendar → editor on a day whose workout is active but not begun rebuilds the workout.
{
  const p = await open();
  await p.goto(BASE + '#/home'); await p.waitForTimeout(1200);
  const dt = await dayType(p);
  const before = await p.evaluate(async () => { const { startWorkout } = await import('./js/core/session.js'); return startWorkout({ sleep: 8, energy: 4, pains: [], where: 'gym' }).exercises.length; });
  await go(p, '#/calendar', 900);
  await p.locator('.cal-edit').first().click(); await p.waitForTimeout(800);
  ok(p.url().includes(`#/plan/edit/${dt}`) && !p.url().endsWith('/w'), 'opened from the calendar');
  await p.locator('.pe-card .pe-x:not([disabled])').first().click(); await p.waitForTimeout(300);
  const after = (await stored(p)).active.exercises.length;
  ok(after === before - 1, `active workout rebuilt from the calendar editor (${before} -> ${after})`);
  await p.context().close();
}

// 4. Calendar: today without a chosen weekday shows the rotation workout; all records of a date are listed; settings gym screen.
{
  const p = await open(s => { const d = new Date().getDay(); s.settings.weekdays = [((d + 2) % 7) || 7]; });
  await p.goto(BASE + '#/home'); await p.waitForTimeout(1200);
  const dt = await dayType(p);
  await go(p, '#/calendar', 900);
  const today = await p.locator('.cal-row.today').first().innerText();
  const { DAY } = { DAY: dt };
  ok(!/Відпочинок/.test(today) && /Сьогодні/.test(today), `today row shows a workout: ${today.replace(/\s+/g, ' ')}`);
  await shot(p, 'calendar');
  const t0 = (await stored(p)).settings.reminderTime;
  ok(t0 === '18:00', 'reminder time default 18:00');
  await p.locator('.cal-time').fill('07:15'); await p.locator('.cal-time').dispatchEvent('change'); await p.waitForTimeout(200);
  ok((await stored(p)).settings.reminderTime === '07:15', 'reminder time persisted');
  await p.reload(); await p.waitForTimeout(1200);
  ok(await p.locator('.cal-time').inputValue() === '07:15', 'reminder time survives reload');
  await go(p, '#/settings/gym', 900); await shot(p, 'settings-gym');
  await p.getByText('Обрати все').click(); await p.waitForTimeout(150);
  await p.locator('.footer button, button:has-text("Зберегти")').last().click(); await p.waitForTimeout(500);
  ok((await stored(p)).gym === null, '«Обрати все» saves as no restriction (same as null)');
  await p.context().close();
}
console.log(errs.length ? 'console errors:\n' + [...new Set(errs)].join('\n') : 'console clean');
await b.close();
process.exit(bad || errs.length ? 1 : 0);
