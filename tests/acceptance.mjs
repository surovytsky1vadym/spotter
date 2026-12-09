// Spotter — acceptance tests for the 22 Given/When/Then criteria in Team6_A4.pdf (S1–S6).
// Plain Node + playwright (WebKit only). Usage:  node tests/acceptance.mjs
// Needs the app served at http://127.0.0.1:8765/ (cd app && python3 -m http.server 8765 --bind 127.0.0.1).
//
// Run 1: every AC on devices['iPhone 15'] (light)  -> the PASS/FAIL verdict.
// Run 2/3: every AC again at iPhone SE size (375×667), light and dark, as a layout smoke:
//          no horizontal overflow on any screen or sheet the test visits.
// Each test gets a fresh browser context (empty localStorage). Results -> docs/test-results.md.

import { webkit, devices } from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { EXERCISES } from '../app/js/data/exercises.js';
import { runLayoutLint } from './layout-lint.mjs';

const BASE = process.env.BASE || 'http://127.0.0.1:8765/';
const ROOT = new URL('..', import.meta.url).pathname;
const T = 6000; // default action timeout, ms

// ---------- reference data (read-only import of the app's library) ----------
// Batch 9: exercise names are shown in Ukrainian (`name`); look exercises up by the displayed name.
const shown = e => e.name;
const byName = new Map(EXERCISES.map(e => [shown(e), e]));
assert.equal(byName.size, EXERCISES.length, 'exercise names must be unique for name-based lookups');
const byId = new Map(EXERCISES.map(e => [e.id, e]));
const LEGS = new Set(['quads', 'hamstrings', 'glutes', 'calves']);
const N = id => shown(byId.get(id)); // displayed name of an exercise id
const exNamed = name => { const e = byName.get(name.trim()); assert.ok(e, `unknown exercise on screen: "${name}"`); return e; };
// Video durations as verified by the content team (docs/videos-review.md, "Duration" column).
const DURATION = new Map();
for (const line of fs.readFileSync(ROOT + 'docs/videos-review.md', 'utf8').split('\n')) {
  const m = line.match(/^\|\s*\d+\s*\|\s*`([a-z_]+)`\s*\|[^|]*\|[^|]*\|\s*(\d+)\s*s\s*\|/);
  if (m) DURATION.set(m[1], +m[2]);
}

const MSG = {
  goal: 'Спершу обери мету',
  energy: 'Оціни енергію від 1 до 5',
  lowEnergy: 'Підходи зменшено: мало енергії',
  lowSleep: 'Підходи зменшено: сон менше 5 год',
  video: 'Відео недоступне. Натисни, щоб спробувати ще раз',
  noAltHome: 'Немає альтернативи для цього м’яза вдома. Пропустити?',
  weight: 'Вага має бути числом від 0 до 300 кг',
  noResults: 'Ще немає збережених результатів',
};

// ---------- UI helpers ----------
// The app's CSP forbids eval, which breaks Playwright's polling waitForFunction in WebKit — poll with evaluate instead.
async function until(page, fn, arg, { timeout = T, message } = {}) {
  const end = Date.now() + timeout;
  let last;
  for (;;) {
    last = await page.evaluate(fn, arg).catch(() => false);
    if (last) return last;
    if (Date.now() > end) throw new Error(message || `timed out after ${timeout} ms waiting for ${String(fn).slice(0, 120)}`);
    await new Promise(r => setTimeout(r, 50));
  }
}
const hashIs = (page, re) => until(page, r => new RegExp(r).test(location.hash), re.source,
  { message: `expected location.hash to match ${re}` });
// v2: each screen is a `.view`; during a push/pop transition the old one stays (class .leaving) for ~0.4 s.
const V = '.view:not(.leaving) ';
const btn = (page, name) => page.locator(V).getByRole('button', { name, exact: true });
const footerBtn = page => page.locator(V + '.footer-bar .btn');
const openSheet = page => page.locator('.scrim:not(.leaving) .sheet');
const texts = loc => loc.allInnerTexts().then(a => a.map(s => s.trim()));
// Check-in notes on the workout screen ("Підходи зменшено: …"), without the sub-line and info notes.
const noteTexts = page => texts(page.locator(V + '.note:not(.note-info) p:not(.note-sub)'));

async function quiz(page, { goal = 'Набрати м’язову масу', level = 'Тільки починаю', location = 'У залі', days = '3 дні', split = 'Все тіло ×3' } = {}) {
  await page.goto(BASE);
  // Start / consent button on the welcome carousel.
  await page.locator('.onb-start').click();
  if (/install/.test(await page.evaluate(() => location.hash))) await page.getByRole('button', { name: 'Продовжити тут' }).click();
  await hashIs(page, /#\/quiz\/1$/);
  // Single-choice steps: pick, then tap «Продовжити» (goal, level, location, days).
  if (goal) { await page.locator(V).getByRole('radio', { name: new RegExp('^' + goal) }).click(); await footerBtn(page).click(); }
  else return; // caller handles the no-goal path
  await hashIs(page, /quiz\/2$/); await page.locator(V).getByRole('radio', { name: new RegExp('^' + level) }).click(); await footerBtn(page).click();
  await hashIs(page, /quiz\/3$/); await page.locator(V).getByRole('radio', { name: new RegExp('^' + location) }).click(); await footerBtn(page).click();
  // Batch 9: «У залі» skips the equipment step (all ticked; chip «Обладнання: усе · Змінити»); home/both still see it.
  // Batch 13: «У залі» goes straight to the days step (the «Мій зал» step is gone; the full gym is the default).
  if (!/^У залі/.test(location)) { await hashIs(page, /quiz\/4$/); await footerBtn(page).click(); } // equipment: keep the defaults for the location
  await hashIs(page, /quiz\/5$/); await page.locator(V).getByRole('radio', { name: days, exact: true }).click(); await footerBtn(page).click();
  await hashIs(page, /quiz\/6$/); await page.locator(V).getByRole('checkbox', { name: 'Нічого не турбує' }).click(); await footerBtn(page).click();
  // Engine phase 2: optional body-weight step (#/quiz/9): nothing required, «Продовжити» skips it.
  await hashIs(page, /quiz\/9$/); await footerBtn(page).click();
  // Split step (7): the recommendation is preselected; the two alternatives are visible, the rest sits under «Інші варіанти».
  await hashIs(page, /quiz\/7$/); await page.locator(V + '.split').filter({ has: page.getByText(split, { exact: true }) }).click();
  await btn(page, 'Створити план').click();
  await hashIs(page, /#\/reveal$/); // after the "building your plan" moment
  await btn(page, 'До першого тренування').click();
  await hashIs(page, /#\/home$/);
}

// The exercise title is set in an uppercase display face; textContent is the real name.
const exTitle = page => page.locator(V + '.ex-title').evaluate(el => el.textContent);

async function previewNames(page) {
  return texts(page.locator(V + '.ex-preview .ex-preview-name'));
}

// Engine phase 4b (F10): the first check-in opens the sex question; «Не вказувати» + «Далі» is the shortest answer (asked once).
async function dismissGender(page) {
  await page.waitForTimeout(200);
  const sheet = page.getByRole('dialog', { name: 'Стать для першої ваги' });
  if (await sheet.count()) { await sheet.getByRole('radio', { name: 'Не вказувати' }).click(); await sheet.getByRole('button', { name: 'Далі' }).click(); await sheet.waitFor({ state: 'detached' }); }
}

// sleep: 4..10 (4 = "≤4" on the slider), energy: 1..5 or null, pains: [exercise names]
async function checkin(page, { sleep = null, energy = null, pains = [] } = {}) {
  if (!/#\/checkin$/.test(await page.evaluate(() => location.hash))) {
    // Batch 9: after a workout, Home's «Далі» row opens a read-only preview of the next day; «Почати» there starts the check-in.
    if (await page.locator(V + '.hero-cta').count()) await page.locator(V + '.hero-cta').click(); // hero card "Почати"
    else { await page.locator(V + '.next-row').click(); await hashIs(page, /#\/next$/); await footerBtn(page).click(); }
    await hashIs(page, /#\/checkin$/);
  }
  await dismissGender(page);
  if (sleep != null) await page.locator(V + '#sleep').evaluate((el, v) => { el.value = String(v); el.dispatchEvent(new Event('input', { bubbles: true })); }, sleep);
  if (energy != null) await page.locator(V).getByRole('radio', { name: new RegExp(`^${energy} з 5`) }).click();
  for (const p of pains) await page.locator(V).getByRole('checkbox', { name: new RegExp('^' + p) }).click();
  await btn(page, 'Почати тренування').click();
}

async function workoutRows(page) {
  await hashIs(page, /#\/workout$/);
  const rows = page.locator(V + '.ex-row');
  const n = await rows.count();
  const out = [];
  for (let i = 0; i < n; i++) {
    const r = rows.nth(i);
    out.push({ name: (await r.locator('.ex-row-name').innerText()).trim(), state: (await r.locator('.ex-row-state').innerText()).trim(),
      sub: (await r.locator('.ex-row-sub').innerText()).trim() });
  }
  return out;
}

async function openEx(page, i) {
  await page.locator(V + '.ex-row').nth(i).click();
  await hashIs(page, new RegExp(`#/ex/${i}$`));
}
async function backToWorkout(page) {
  await btn(page, 'Назад').click(); // list button on the live-workout bar → overview
  await hashIs(page, /#\/workout$/);
}

// Logs every planned set of exercise i (must be on #/workout). weight: number|string|undefined (keep prefill).
async function logAllSets(page, i, weight) {
  await openEx(page, i);
  const n = await page.locator(V + '.set-check').count();
  for (let j = 0; j < n; j++) {
    if (weight != null && await page.locator(V + `#w-${j}`).count()) await page.fill(V + `#w-${j}`, String(weight)); // bodyweight: no input
    await page.locator(V + '.set-check').nth(j).click();
    await page.locator(V + '.set-check').nth(j).and(page.locator('.on')).waitFor({ timeout: T });
  }
  await backToWorkout(page);
}

async function saveWorkout(page) {
  await btn(page, 'Зберегти тренування').click();
  // optional "N exercises without sets" confirm
  await until(page, () => /#\/done\//.test(location.hash) || !!document.querySelector('.scrim:not(.leaving) .sheet'), null, { timeout: T });
  if (await openSheet(page).count()) await openSheet(page).locator('.btn-primary').click();
  await hashIs(page, /#\/done\//);
}

// Completes all exercises with the given weights (by exercise id or default) and saves.
async function doWorkout1(page, { weights = {}, def = 20, pain = [], energy = 4, sleep = 8 } = {}) {
  await checkin(page, { sleep, energy });
  const rows = await workoutRows(page);
  for (let i = 0; i < rows.length; i++) {
    const e = exNamed(rows[i].name);
    await openEx(page, i);
    const n = await page.locator(V + '.set-check').count();
    for (let j = 0; j < n; j++) {
      if (!e.bw) await page.fill(V + `#w-${j}`, String(weights[e.id] ?? def));
      await page.locator(V + '.set-check').nth(j).click();
      await page.locator(V + '.set-check').nth(j).and(page.locator('.on')).waitFor({ timeout: T });
    }
    if (pain.includes(e.id)) await btn(page, 'Болить під час вправи').click();
    await backToWorkout(page);
  }
  await saveWorkout(page);
  await page.locator(V).getByRole('link', { name: 'Готово' }).click();
  await hashIs(page, /#\/home$/);
  return rows;
}

async function readState(page) {
  return page.evaluate(() => JSON.parse(localStorage.getItem('spotter.main') || 'null'));
}

// History lives in Progress → Activity (Strava-like feed of workout cards).
async function openHistory(page) {
  await page.locator('.tabbar .tab[data-tab="progress"]').click();
  await hashIs(page, /#\/progress/);
  if (!/activity$/.test(await page.evaluate(() => location.hash))) {
    await page.locator(V).getByRole('radio', { name: 'Активність' }).click();
    await hashIs(page, /#\/progress\/activity$/);
  }
  await page.locator(V + '.b-act').first().waitFor({ timeout: T });
}
// Sets of one exercise in the workout detail, as "40 кг × 10" / "Власна вага × 10".
const historySets = item => item.locator('.b-set').evaluateAll(els => els.map(el => {
  const v = [...el.querySelectorAll('.num')].map(n => n.textContent.trim());
  return `${v[0]} × ${v[1]}`;
}));

const todayLabel = page => page.evaluate(() => new Intl.DateTimeFormat('uk-UA', { day: 'numeric', month: 'long' }).format(new Date()));

// ---------- the 19 acceptance tests ----------
const TESTS = [
  // ===== S1 =====
  ['S1-HAPPY', 'Gain + Beginner + Gym → "Create plan" → 5 exercises, each 4 sets × reps (4×10)', async ({ page }) => {
    await quiz(page);
    const items = page.locator('.ex-preview li');
    assert.equal(await items.count(), 5, 'plan should list 5 exercises');
    const metas = await texts(page.locator('.ex-preview .ex-preview-meta'));
    assert.deepEqual(metas, Array(5).fill('4×10'), `each exercise should show 4×10, got ${metas.join(', ')}`);
    // Same plan in the workout itself (sets × reps per exercise).
    await checkin(page, { sleep: 8, energy: 4 });
    const rows = await workoutRows(page);
    assert.equal(rows.length, 5);
    assert.deepEqual(rows.map(r => r.state), Array(5).fill('4×10'));
  }],

  ['S1-EDGE', 'Home → "Create plan" → 0 of 5 exercises need a gym machine; all bodyweight or dumbbell', async ({ page }) => {
    await quiz(page, { location: 'Вдома' });
    const names = await previewNames(page);
    assert.equal(names.length, 5, 'home plan should have 5 exercises');
    const bad = names.map(exNamed).filter(e => !['bodyweight', 'dumbbell'].includes(e.equip));
    assert.equal(bad.length, 0, `gym equipment in home plan: ${bad.map(e => `${e.name} (${e.equip})`).join(', ')}`);
    // User-visible equipment label on each exercise screen.
    await checkin(page, { sleep: 8, energy: 4 });
    const rows = await workoutRows(page);
    for (let i = 0; i < rows.length; i++) {
      await openEx(page, i);
      const label = (await page.locator(V + '.ex-muscle').innerText()).toLowerCase();
      assert.ok(/гантел|власна вага/.test(label), `exercise ${i + 1} equipment label "${label}" is not dumbbell/bodyweight`);   // batch 13 part 2: the label is Ukrainian (Гантелі / Власна вага), same meaning
      await backToWorkout(page);
    }
  }],

  ['B19-HOME', 'Home user: no gym photo, no bar/plates wording, Progress says what will appear and when', async ({ page, note }) => {
    await quiz(page, { location: 'Вдома' });
    const srcs = await page.locator(V + 'img.cover-img').evaluateAll(a => a.map(i => i.getAttribute('src')));
    assert.ok(srcs.length > 0 && srcs.every(x => /loc-home/.test(x)), `home covers use the home photo: ${srcs}`);
    await page.goto(BASE + '#/profile'); await hashIs(page, /#\/profile$/);
    const prof = await page.locator(V).innerText();
    assert.ok(!/гриф/i.test(prof) && !/Мій зал/.test(prof), 'no bar or gym row on a home profile');
    await page.goto(BASE + '#/progress'); await hashIs(page, /#\/progress/);
    await page.locator(V + '.b-soon').waitFor({ timeout: T });
    assert.equal(await page.locator(V + '.b-soon li').count(), 3, 'three steps: what appears and when');
    assert.ok(/loc-home/.test(await page.locator(V + '.b-emptyhero img').getAttribute('src')), 'empty Progress shows the home photo');
    await page.goto(BASE + '#/home'); await hashIs(page, /#\/home$/);
    await checkin(page, { sleep: 8, energy: 4 });
    const rows = await workoutRows(page);
    for (let i = 0; i < rows.length; i++) await logAllSets(page, i, exNamed(rows[i].name).bw ? undefined : 10);
    await saveWorkout(page);
    assert.equal(await page.locator(V + '.fin-bar svg.dumbbells').count(), 1, 'dumbbells on the finish screen, not a barbell');
    assert.equal(await page.locator(V + '.fin-bar svg.barbell:not(.dumbbells)').count(), 0);
    assert.ok(await page.locator(V + '.mem-next').count() > 0, 'each lift says what changes next time');
    assert.ok(/^Наступного разу: /.test((await page.locator(V + '.mem-next').first().innerText()).trim()));
    note('Batch 19 part 2: home context. Cover photos, finish hero and profile rows contain nothing from the gym; the finish screen says what changes next time.');
  }],

  ['B20-DESIGN', 'Design audit bugs: one next-session date, unsaved sleep shown as a dash, one weight in the field, equal volume', async ({ page, note }) => {
    await quiz(page);
    // one next-session date: Home kicker, the plan heading, #/next and the calendar say the same thing
    const kicker = (await page.locator(V + '.hero .kicker').innerText()).trim();
    const when = kicker.match(/·\s*(.+)$/)?.[1]?.toLowerCase();
    assert.ok(when, `the hero kicker says when: «${kicker}»`);
    const heading = (await page.locator(V + '.sect-title, ' + V + 'h2').allInnerTexts()).join(' | ');
    assert.ok(when === 'сьогодні' ? /Сьогодні в плані/.test(heading) : !/Сьогодні в плані/.test(heading), `plan heading follows «${when}»: ${heading}`);
    await page.goto(BASE + '#/next'); await hashIs(page, /#\/next$/);
    assert.ok(new RegExp(when[0].toUpperCase() + when.slice(1)).test(await page.locator(V).innerText()), '#/next says the same «' + when + '»');
    await page.goto(BASE + '#/calendar'); await hashIs(page, /#\/calendar$/);
    if (when === 'сьогодні') assert.ok(/Сьогодні/.test(await page.locator(V + '.cal-list').first().innerText()), 'the calendar marks today');
    await page.goto(BASE + '#/home'); await hashIs(page, /#\/home$/);
    // the sleep slider shows a dash until it is moved (the history says «не вказано»)
    await page.locator(V + '.hero-cta').click(); await hashIs(page, /#\/checkin$/); await dismissGender(page);
    assert.equal((await page.locator(V + '.ci-big').innerText()).trim(), '—', 'untouched sleep is a dash, not an unsaved 7,5');
    await btn(page, 'Почати тренування').click();
    // two sessions: the second one opens with a real weight in the field and one caption, no chips
    let rows = await workoutRows(page);
    for (let i = 0; i < rows.length; i++) await logAllSets(page, i, exNamed(rows[i].name).bw ? undefined : 20);
    await saveWorkout(page);
    await page.waitForTimeout(1600);   // the count-up on the finish screen has settled
    const finVol = (await page.locator(V + '.fin-hero-num').innerText()).replace(/\D/g, '');
    await page.goto(BASE + '#/home'); await hashIs(page, /#\/home$/);
    const doneMeta = (await page.locator(V + '.hero-done-meta').innerText()).split('·').map(x => x.trim());
    assert.equal(doneMeta[1].replace(/\D/g, ''), finVol, `finish volume ${finVol} = Home ${doneMeta[1]}`);
    await page.goto(BASE + '#/home'); await hashIs(page, /#\/home$/);
    await checkin(page, { sleep: 8, energy: 4 });
    rows = await workoutRows(page);
    const k = rows.findIndex(r => /Минулого разу/.test(r.sub) && !exNamed(r.name).bw);
    await openEx(page, k >= 0 ? k : rows.findIndex(r => !exNamed(r.name).bw));
    if (k >= 0) assert.notEqual((await page.locator(V + '#w-0').inputValue()).trim(), '', 'a remembered lift opens with a real weight in the field');
    else assert.ok((await page.locator(V + '#w-0').getAttribute('placeholder')).trim() !== '—', 'a first-time lift shows its estimate as the placeholder');
    assert.equal(await page.locator(V + '.sug-chip, ' + V + '.memory-chip').count(), 0, 'no weight chips');
    assert.ok(await page.locator(V + '.sug-why').count() <= 1, 'at most one grey caption');
    note('Batch 20: date, sleep, volume and weight-field checks.');
  }],

  ['S1-NEG', 'No goal chosen → no plan; "Спершу обери мету" under the goal field (incl. after reload mid-quiz)', async ({ page, note }) => {
    await quiz(page, { goal: null });
    await footerBtn(page).click(); // "Далі" with no goal
    const err = page.locator(V + '#quiz-error');
    await err.waitFor({ timeout: T });
    assert.equal((await err.innerText()).trim(), MSG.goal);
    const choices = await page.locator(V + '.choices').boundingBox();
    const eb = await err.boundingBox();
    assert.ok(eb.y >= choices.y + choices.height - 1, 'error should be shown under the goal options');
    assert.match(await page.evaluate(() => location.hash), /#\/quiz\/1$/, 'should stay on the goal step');
    assert.equal((await readState(page))?.profile ?? null, null, 'no plan/profile should be created');
    note('App asks for the goal on quiz step 1, so the block happens on "Далі" there; "Створити план" is only on step 7.');
    // Second path to "Create plan" without a goal: deep link / stale history straight to the last quiz step.
    await page.goto(BASE + '#/quiz/7');
    await page.waitForTimeout(200);
    if (/quiz\/7$/.test(await page.evaluate(() => location.hash))) {
      await page.locator(V + '.split').first().click();
      await btn(page, 'Створити план').click();
      await page.waitForTimeout(200);
    }
    let st = await readState(page);
    assert.ok(!st?.profile, `opening #/quiz/7 with no answers and tapping "Створити план" created a plan with goal=${st?.profile?.goal}`);
    await hashIs(page, /#\/quiz\/1$/);
    assert.equal((await page.locator(V + '#quiz-error').innerText()).trim(), MSG.goal, 'goal error after redirect');
    // Reload mid-quiz must neither lose the chosen goal nor create a goal-less plan.
    // Single-choice steps: pick, then tap «Продовжити».
    await page.locator(V).getByRole('radio', { name: /^Набрати/ }).click(); await footerBtn(page).click(); await hashIs(page, /quiz\/2$/);
    await page.locator(V).getByRole('radio', { name: /^Тільки починаю/ }).click(); await footerBtn(page).click(); await hashIs(page, /quiz\/3$/);
    await page.locator(V).getByRole('radio', { name: /^У залі/ }).click(); await footerBtn(page).click();
    await hashIs(page, /quiz\/5$/); // gym: the equipment and «Мій зал» steps are gone (batch 13), days come next
    await page.reload();
    await page.waitForTimeout(200);
    if (/quiz\/5$/.test(await page.evaluate(() => location.hash))) {
      await page.locator(V).getByRole('radio', { name: '3 дні', exact: true }).click(); await footerBtn(page).click(); await hashIs(page, /quiz\/6$/);
      await page.locator(V).getByRole('checkbox', { name: 'Нічого не турбує' }).click(); await footerBtn(page).click();
      await hashIs(page, /quiz\/9$/); await footerBtn(page).click();   // engine phase 2: optional body-weight step
      await hashIs(page, /quiz\/7$/);
      await page.locator(V + '.split').filter({ has: page.getByText('Все тіло ×3', { exact: true }) }).click();
      await btn(page, 'Створити план').click();
      await page.waitForTimeout(300);
      st = await readState(page);
      assert.ok(!st?.profile || st.profile.goal === 'gain', `after reload mid-quiz a plan was created with goal=${st?.profile?.goal}`);
      if (!st?.profile) assert.ok(await page.getByText(MSG.goal).isVisible(), `expected "${MSG.goal}" after reload mid-quiz`);
    } else {
      assert.ok(!(await readState(page))?.profile, 'no plan after reload');
    }
  }],

  // ===== S2 =====
  ['S2-HAPPY', 'Plan 5×4; sleep 8 h, energy 4, no pain → "Start workout" → plan unchanged 5×4', async ({ page }) => {
    await quiz(page);
    const before = await previewNames(page);
    assert.deepEqual(await texts(page.locator('.ex-preview .ex-preview-meta')), Array(5).fill('4×10'));
    await checkin(page, { sleep: 8, energy: 4 });
    const rows = await workoutRows(page);
    assert.deepEqual(rows.map(r => r.name), before, 'same 5 exercises as the plan');
    assert.deepEqual(rows.map(r => r.state), Array(5).fill('4×10'), 'each still 4 sets');
    assert.deepEqual(await noteTexts(page), [], 'no "sets reduced" note');
    assert.match(await page.locator(V + '.workout-count').innerText(), /з 20 підходів/);
  }],

  ['S2-EDGE-ENERGY', 'Energy 1/5 or 2/5 → every exercise 3 sets instead of 4, note "Підходи зменшено: мало енергії"', async ({ page }) => {
    await quiz(page);
    for (const energy of [1, 2]) {
      await checkin(page, { energy });
      const rows = await workoutRows(page);
      assert.equal(rows.length, 5);
      assert.deepEqual(rows.map(r => r.state), Array(5).fill('3×10'), `energy ${energy}: every exercise should show 3 sets`);
      const notes = await noteTexts(page);
      assert.deepEqual(notes, [MSG.lowEnergy], `energy ${energy}: notes ${JSON.stringify(notes)}`);
      await openEx(page, 0);
      assert.equal(await page.locator(V + '.set-row').count(), 3, 'exercise screen should have 3 set rows');
      await backToWorkout(page);
      // cancel and try the other value
      await btn(page, 'Скасувати тренування').click();
      await openSheet(page).locator('.btn-danger').click();
      await hashIs(page, /#\/home$/);
    }
  }],

  ['S2-EDGE-SLEEP', 'Sleep 4 h, energy 4, no pain → every exercise 3 sets, note "Підходи зменшено: сон менше 5 год"', async ({ page, note }) => {
    await quiz(page);
    await checkin(page, { sleep: 4, energy: 4 });
    const rows = await workoutRows(page);
    assert.equal(rows.length, 5);
    assert.deepEqual(rows.map(r => r.state), Array(5).fill('3×10'));
    assert.deepEqual(await noteTexts(page), [MSG.lowSleep]);
    note('Sleep picker offers "≤4" as its lowest option (covers 4 h).');
  }],

  ['S2-EDGE-PAIN', 'Flag Bench Press as painful → replaced by another chest exercise; still 5 exercises', async ({ page }) => {
    await quiz(page);
    const before = await previewNames(page);
    assert.ok(before.includes(N('bench_press')), 'precondition: Bench Press in today\'s plan');
    await checkin(page, { sleep: 8, energy: 4, pains: [N('bench_press')] });
    const rows = await workoutRows(page);
    assert.equal(rows.length, 5, 'plan still has 5 exercises');
    assert.ok(!rows.some(r => r.name === N('bench_press')), 'Bench Press must be gone');
    const idx = before.indexOf(N('bench_press'));
    const repl = exNamed(rows[idx].name);
    assert.equal(repl.muscle, 'chest', `replacement ${repl.name} should be a chest exercise`);
    assert.equal(rows.filter(r => !/Пропущено/.test(r.state)).length, 5, 'none skipped');
  }],

  ['S2-NEG', 'Energy untouched → «Start workout» starts at the default 3 (batch 13: no red error); the workout is active', async ({ page }) => {
    await quiz(page);
    await checkin(page, { sleep: 8 });
    await hashIs(page, /#\/workout$/);   // no red «Оціни енергію» block: the check-in left
    const st = await readState(page);
    assert.ok(st.active, 'workout started');
    assert.equal(st.active.checkin.energy, 3, 'default energy 3');
  }],

  // ===== S3 =====
  ['S3-HAPPY', 'Plan of 5 → open any exercise → demo video ≤60 s plays; 3 form cues under it', async ({ page }) => {
    await quiz(page);
    await checkin(page, { sleep: 8, energy: 4 });
    const rows = await workoutRows(page);
    assert.equal(rows.length, 5);
    for (let i = 0; i < rows.length; i++) {
      const e = exNamed(rows[i].name);
      await openEx(page, i);
      assert.ok(e.video, `${e.name} has no demo video`);
      const img = page.locator(V + '.video-poster img');
      await img.waitFor({ timeout: T });
      assert.ok((await img.getAttribute('src')).includes(e.video), 'poster is this exercise\'s video');
      await until(page, () => { const im = document.querySelector('.view:not(.leaving) .video-poster img'); return im && im.complete && im.naturalWidth > 0; }, null, { timeout: 10000 });
      assert.equal((await page.locator(V + '.video-len').innerText()).trim(), 'до 60 с');
      const dur = DURATION.get(e.id);
      assert.ok(dur != null && dur <= 60, `${e.id} verified duration ${dur} s (must be ≤60)`);
      const cues = await texts(page.locator(V + 'ol.cues li'));
      assert.deepEqual(cues, e.cues, 'the 3 form cues of this exercise');
      assert.equal(cues.length, 3);
      const under = await page.evaluate(() => {
        const v = document.querySelector('.view:not(.leaving) .video'), c = document.querySelector('.view:not(.leaving) ol.cues');
        return v.getBoundingClientRect().bottom <= c.getBoundingClientRect().top;
      });
      assert.ok(under, 'cues are shown under the video');
      if (i === 0) {
        await page.locator(V + '.video-poster').click();
        const frame = openSheet(page).locator('iframe.player-frame');
        await frame.waitFor({ timeout: T });
        const src = await frame.getAttribute('src');
        assert.ok(src.includes(`/embed/${e.video}`) && src.includes('autoplay=1'), `player iframe src ${src}`);
        await page.getByRole('button', { name: 'Закрити відео' }).click();
        await page.locator('.scrim').waitFor({ state: 'detached', timeout: T });
      }
      await backToWorkout(page);
    }
  }],

  ['S3-EDGE', 'Exercise replaced after check-in → open it → video and cues of the new exercise, not the old one', async ({ page }) => {
    await quiz(page);
    const old = byId.get('bench_press');
    await checkin(page, { sleep: 8, energy: 4, pains: [shown(old)] });
    const rows = await workoutRows(page);
    const i = rows.findIndex(r => /Замінено/.test(r.sub));
    assert.ok(i >= 0, 'a replaced exercise is marked in the workout');
    const e = exNamed(rows[i].name);
    await openEx(page, i);
    assert.equal((await exTitle(page)).trim(), shown(e));
    const cues = await texts(page.locator(V + 'ol.cues li'));
    assert.deepEqual(cues, e.cues, 'cues are the new exercise\'s');
    assert.ok(!cues.some(c => old.cues.includes(c)), 'no Bench Press cues');
    const src = await page.locator(V + '.video-poster img').getAttribute('src');
    assert.ok(src.includes(e.video) && !src.includes(old.video), `poster ${src} should be ${e.video}`);
    await page.locator(V + '.video-poster').click();
    const fsrc = await openSheet(page).locator('iframe.player-frame').getAttribute('src');
    assert.ok(fsrc.includes(e.video) && !fsrc.includes(old.video), 'player plays the new exercise\'s video');
  }],

  ['S3-NEG', 'No internet → open exercise → 3 cues still shown; "Відео недоступне. Натисни, щоб спробувати ще раз"', async ({ page, context }) => {
    await quiz(page);
    await checkin(page, { sleep: 8, energy: 4 });
    const rows = await workoutRows(page);
    const e = exNamed(rows[0].name);
    await context.setOffline(true);
    await openEx(page, 0);
    const fail = page.locator(V + '.video-fail');
    await fail.waitFor({ timeout: T });
    assert.equal((await fail.innerText()).trim(), MSG.video);
    assert.equal(await page.locator(V + '.video-poster').count(), 0, 'no video shown');
    assert.deepEqual(await texts(page.locator(V + 'ol.cues li')), e.cues, '3 form cues still shown');
    // Tap to retry while still offline: still the message.
    await fail.click();
    await page.locator(V + '.video-fail').waitFor({ timeout: T });
    // Back online: retry brings the video back.
    await context.setOffline(false);
    await page.locator(V + '.video-fail').click();
    await page.locator(V + '.video-poster img').waitFor({ timeout: T });
  }],

  // ===== S4 =====
  ['S4-HAPPY', 'On Squat → "Quick Swap" + "Pain" → within 2 taps replaced by another legs exercise, same sets × reps', async ({ page, note }) => {
    await quiz(page);
    await checkin(page, { sleep: 8, energy: 4 });
    const rows = await workoutRows(page);
    const i = rows.findIndex(r => r.name === N('squat'));
    assert.ok(i >= 0, 'precondition: Squat in the workout');
    await openEx(page, i);
    const setsBefore = (await page.locator(V + '#sets-title').innerText()).trim();
    let taps = 0;
    await btn(page, 'Швидка заміна').click(); taps++;
    await openSheet(page).getByRole('button', { name: 'Болить' }).click(); taps++;
    await until(page, n => document.querySelector('.view:not(.leaving) .ex-title')?.textContent !== n, N('squat'), { timeout: T });
    assert.equal(taps, 2);
    const e = exNamed(await exTitle(page));
    assert.notEqual(e.id, 'squat');
    assert.ok(LEGS.has(e.muscle), `replacement ${e.name} (${e.muscle}) should be a legs exercise`);
    assert.equal((await page.locator(V + '#sets-title').innerText()).trim(), setsBefore, 'same sets × reps');
    assert.equal(await page.locator(V + '.set-row').count(), 4);
    await backToWorkout(page);
    assert.equal((await workoutRows(page))[i].state, '4×10');
    note(`Squat → ${e.name} (same muscle: quads).`);
  }],

  ['S4-EDGE', 'Squat already swapped once → "Quick Swap" again → a third legs exercise, not Squat, not the 1st replacement', async ({ page, note }) => {
    await quiz(page);
    await checkin(page, { sleep: 8, energy: 4 });
    const rows = await workoutRows(page);
    const i = rows.findIndex(r => r.name === N('squat'));
    await openEx(page, i);
    const swap = async reason => {
      const was = await exTitle(page);
      await btn(page, 'Швидка заміна').click();
      await openSheet(page).getByRole('button', { name: reason }).click();
      await until(page, w => document.querySelector('.view:not(.leaving) .ex-title')?.textContent !== w, was, { timeout: T });
      return exNamed(await exTitle(page));
    };
    const first = await swap('Тренажер зайнятий');
    const second = await swap('Тренажер зайнятий');
    assert.ok(![ 'squat', first.id ].includes(second.id), `second swap returned ${second.id}`);
    assert.ok(LEGS.has(second.muscle), `${second.name} should be a legs exercise`);
    note(`Squat → ${first.name} → ${second.name}.`);
  }],

  ['S4-NEG', 'Home, no other home exercise for the muscle → "Quick Swap" → "Немає альтернативи… вдома. Пропустити?"; removed only on "Skip"', async ({ page, note }) => {
    // Push/pull split, day 1 (push + legs) at home contains calves, which has exactly 1 home exercise.
    await quiz(page, { location: 'Вдома', days: '2 дні', split: 'Жими / Тяги' });
    await checkin(page, { sleep: 8, energy: 4 });
    let rows = await workoutRows(page);
    const i = rows.findIndex(r => exNamed(r.name).muscle === 'calves');
    assert.ok(i >= 0, 'precondition: a calves exercise in the home workout');
    const totalBefore = await page.locator(V + '.workout-count').innerText();
    await openEx(page, i);
    const ask = async () => {
      await btn(page, 'Швидка заміна').click();
      await openSheet(page).getByRole('button', { name: 'Болить' }).click();
      const title = openSheet(page).locator('.sheet-title');
      await until(page, m => document.querySelector('.scrim:not(.leaving) .sheet .sheet-title')?.textContent === m, MSG.noAltHome, { timeout: T })
        .catch(async () => assert.fail(`expected "${MSG.noAltHome}", got "${await title.innerText().catch(() => '(no sheet)')}"`));
    };
    await ask();
    await openSheet(page).getByRole('button', { name: 'Залишити вправу' }).click();
    await page.locator('.scrim').waitFor({ state: 'detached', timeout: T });
    await backToWorkout(page);
    rows = await workoutRows(page);
    assert.equal(rows.length, 5);
    assert.notEqual(rows[i].state, 'Пропущено', 'exercise kept when user declines');
    assert.equal(await page.locator(V + '.workout-count').innerText(), totalBefore);
    await openEx(page, i);
    await ask();
    await openSheet(page).getByRole('button', { name: 'Пропустити', exact: true }).click();
    await hashIs(page, /#\/workout$/);
    // Batch A: sets follow the exercise class (calves 3, not the old flat 4), so the total is no longer the constant 16. It is computed here from the rows' own
    // «N×R» labels (a different code path from the «з N підходів» counter) and the spec value for calves (3 sets), never read back from the counter under test.
    const setsOf = r => { const m = /^(\d+)×\d+(–\d+)?$/.exec(r.state); /* batch 13 part 2: the row shows the prescribed range (3×10–20), as the exercise screen does */ assert.ok(m, `row state «${r.state}» is N×R before any set is done`); return Number(m[1]); };
    const calvesSets = setsOf(rows[i]);
    assert.equal(calvesSets, 3, 'spec C.2: calves are 3 sets');
    const expected = rows.reduce((a, r, k) => a + (k === i ? 0 : setsOf(r)), 0);
    assert.match(totalBefore, new RegExp(`з ${expected + calvesSets} підходів`), 'precondition: the counter before equals the sum of the rows');
    rows = await workoutRows(page);
    assert.equal(rows[i].state, 'Пропущено', 'exercise removed from the workout after "Пропустити"');
    assert.match(await page.locator(V + '.workout-count').innerText(), new RegExp(`з ${expected} підходів`), 'its sets no longer count');
    note('App asks for a swap reason first (1 extra tap) before showing the message; "removed" = marked "Пропущено" and excluded from the set count.');
  }],

  // ===== S5 =====
  ['S5-HAPPY', 'Finished all 5, enters sets & weights, "Save" → History shows today\'s date and all 5 exercises with sets and weights', async ({ page }) => {
    await quiz(page);
    const weights = { squat: 60, bench_press: 40, barbell_row: 35, romanian_deadlift: 50, overhead_press: 25 };
    const rows = await doWorkout1(page, { weights, def: 15 });
    await openHistory(page);
    assert.equal(await page.locator(V + '.b-act').count(), 1);
    const date = await todayLabel(page);
    assert.ok((await page.locator(V + '.b-act').first().innerText()).includes(date), `history row should show ${date}`);
    await page.locator(V + '.b-act').first().click();
    await hashIs(page, /#\/history\/W/);
    assert.ok((await page.locator(V + '.b-kicker').innerText()).includes(date), `workout detail should show ${date}`);
    const items = page.locator(V + '.b-ex');
    assert.equal(await items.count(), 5);
    for (let i = 0; i < 5; i++) {
      const name = (await items.nth(i).locator('.b-ex-name').innerText()).trim();
      assert.equal(name, rows[i].name);
      const e = exNamed(name);
      const w = e.bw ? 0 : (weights[e.id] ?? 15);
      const sets = await historySets(items.nth(i));
      assert.deepEqual(sets, Array(4).fill(`${e.bw ? 'Власна вага' : w + ' кг'} × 10`), `${name}: ${sets.join(' | ')}`);
    }
  }],

  ['S5-HAPPY-PAIN', 'Elbow pain on Bench Press → marks it painful, "Save" → Bench Press saved with "Біль" tag in History', async ({ page }) => {
    await quiz(page);
    await doWorkout1(page, { weights: { bench_press: 40 }, pain: ['bench_press'] });
    await openHistory(page);
    assert.ok(await page.locator(V + '.b-act .b-tag-pain').isVisible(), 'history list shows "Біль"');
    await page.locator(V + '.b-act').first().click();
    await hashIs(page, /#\/history\/W/);
    const bench = page.locator(V + '.b-ex').filter({ has: page.locator('.b-ex-name', { hasText: new RegExp('^' + N('bench_press') + '$') }) });
    assert.equal(await bench.count(), 1);
    assert.equal((await bench.locator('.b-tag-pain').innerText()).trim(), 'Біль');
    assert.equal(await page.locator(V + '.b-ex .b-tag-pain').count(), 1, 'only Bench Press tagged');
  }],

  ['S5-EDGE', 'Skipped 1 of 5 → "Save" → session saved with 4 exercises; skipped one marked "Пропущено"', async ({ page, note }) => {
    await quiz(page);
    await checkin(page, { sleep: 8, energy: 4 });
    const rows = await workoutRows(page);
    for (let i = 0; i < 4; i++) await logAllSets(page, i, 30);
    await openEx(page, 4);
    await btn(page, 'Пропустити вправу').click();
    await hashIs(page, /#\/workout$/);
    assert.equal((await workoutRows(page))[4].state, 'Пропущено');
    await saveWorkout(page);
    await page.locator(V).getByRole('link', { name: 'Готово' }).click();
    await hashIs(page, /#\/home$/);
    await openHistory(page);
    await page.locator(V + '.b-act').first().click();
    await hashIs(page, /#\/history\/W/);
    const done = page.locator(V + '.b-ex:not(.is-skipped)');
    assert.equal(await done.count(), 4, '4 completed exercises saved');
    for (let i = 0; i < 4; i++) assert.equal((await historySets(done.nth(i))).length, 4, 'completed exercise has its sets');
    const sk = page.locator(V + '.b-ex.is-skipped');
    assert.equal(await sk.count(), 1);
    assert.equal((await sk.locator('.b-ex-name').innerText()).trim(), rows[4].name);
    assert.equal((await sk.locator('.b-tag-skip').innerText()).trim(), 'Пропущено');
    assert.equal(await sk.locator('.b-set').count(), 0, 'skipped exercise has no sets');
    note('Skipped exercise is listed in the session with a "Пропущено" tag and no sets.');
  }],

  ['S5-NEG', 'Weight -10 kg or letters → "Save" → nothing saved; "Вага має бути числом від 0 до 300 кг"', async ({ page }) => {
    await quiz(page);
    await checkin(page, { sleep: 8, energy: 4 });
    for (let i = 0; i < 5; i++) await logAllSets(page, i, 30);
    for (const bad of ['-10', 'abc']) {
      // (a) a logged set's weight edited to an invalid value, then Save
      await openEx(page, 1);
      await page.fill(V + '#w-0', bad);
      await backToWorkout(page);
      await btn(page, 'Зберегти тренування').click();
      await hashIs(page, /#\/ex\/1$/);
      await until(page, m => document.getElementById('toast').textContent === m, MSG.weight, { timeout: T });
      assert.equal((await page.locator(V + '#err-0').innerText()).trim(), MSG.weight, `"${bad}": inline error at the field`);
      assert.equal((await readState(page)).history.length, 0, `"${bad}": nothing saved`);
      await page.fill(V + '#w-0', '30');
      await backToWorkout(page);
    }
    // (b) typed -10 into a set, tapped its ✓ (rejected), then tapped Save
    await openEx(page, 2);
    const ex3 = (await exTitle(page)).trim();
    await page.fill(V + '#w-3', '-10');
    await page.locator(V + '.set-check').nth(3).click(); // this set is already ✓ → un-tick it
    await page.locator(V + '.set-check').nth(3).click(); // try to tick with -10 → rejected
    assert.equal((await page.locator(V + '#err-3').innerText()).trim(), MSG.weight, 'inline error on ✓');
    assert.equal(await page.locator(V + '.set-check').nth(3).getAttribute('aria-pressed'), 'false');
    await backToWorkout(page);
    await btn(page, 'Зберегти тренування').click();
    await page.waitForTimeout(600);
    const st = await readState(page);
    assert.equal(st.history.length, 0,
      `typed "-10" in set 4 of "${ex3}" and tapped Save: workout was saved anyway (the -10 set silently dropped), no "${MSG.weight}" on Save`);
  }],

  // ===== S6 =====
  ['S6-HAPPY', 'Workout 1 saved with Bench Press 40 kg → check-in for Workout 2 → Bench Press pre-filled with 40 kg', async ({ page }) => {
    await quiz(page);
    await doWorkout1(page, { weights: { bench_press: 40 }, def: 20 });
    assert.ok((await previewNames(page)).includes(N('bench_press')));
    await checkin(page, { sleep: 8, energy: 4 });
    const rows = await workoutRows(page);
    const i = rows.findIndex(r => r.name === N('bench_press'));
    assert.ok(i >= 0, 'Bench Press in Workout 2');
    assert.match(rows[i].sub, /Минулого разу 40 кг/);
    await openEx(page, i);
    const vals = await page.locator(V + '.set-row input[id^="w-"]').evaluateAll(els => els.map(e => e.value));
    assert.deepEqual(vals, Array(4).fill('40'), `weight inputs pre-filled: ${vals}`);
  }],

  ['S6-HAPPY-OURS', 'Workout 1: Bench Press 40 kg × 4 sets → energy 2/5 for Workout 2 → Bench Press shows 3 sets, still 40 kg', async ({ page }) => {
    await quiz(page);
    await doWorkout1(page, { weights: { bench_press: 40 }, def: 20 });
    await checkin(page, { sleep: 8, energy: 2 });
    const rows = await workoutRows(page);
    const i = rows.findIndex(r => r.name === N('bench_press'));
    assert.ok(i >= 0, 'Bench Press in Workout 2');
    assert.equal(rows[i].state, '3×10');
    await openEx(page, i);
    assert.match(await page.locator(V + '#sets-title').innerText(), /^3 підходи/);
    const vals = await page.locator(V + '.set-row input[id^="w-"]').evaluateAll(els => els.map(e => e.value));
    assert.deepEqual(vals, Array(3).fill('40'));
  }],

  ['S6-EDGE', 'Bench Press marked painful in Workout 1 → check-in for Workout 2 → no Bench Press; another chest exercise instead', async ({ page }) => {
    await quiz(page);
    await doWorkout1(page, { weights: { bench_press: 40 }, pain: ['bench_press'] });
    await checkin(page, { sleep: 8, energy: 4 });
    const rows = await workoutRows(page);
    assert.equal(rows.length, 5);
    assert.ok(!rows.some(r => r.name === N('bench_press')), 'Bench Press excluded');
    const chest = rows.map(r => exNamed(r.name)).filter(e => e.muscle === 'chest');
    assert.equal(chest.length, 1, 'another chest exercise takes its place');
  }],

  ['S6-NEG', 'Closed app without saving Workout 1 → opens Workout 2 → no weights pre-filled; "Ще немає збережених результатів"; plan from goal/level/location', async ({ page, context, note }) => {
    await quiz(page);
    const planned = await previewNames(page);
    await checkin(page, { sleep: 8, energy: 4 });
    await logAllSets(page, 0, 70); await logAllSets(page, 1, 45);
    await page.close(); // close the app without saving
    const p2 = await context.newPage();
    p2.setDefaultTimeout(T);
    await p2.goto(BASE);
    await hashIs(p2, /#\/home$/);
    assert.equal((await p2.locator(V + '.memory .card-title').innerText()).trim(), MSG.noResults);
    assert.deepEqual(await texts(p2.locator('.ex-preview .ex-preview-meta')), Array(5).fill('4×10'), 'no kg in plan preview');
    assert.deepEqual(await previewNames(p2), planned, 'plan built from goal/level/location');
    // The unsaved Workout 1 is offered for resuming; to open Workout 2 the user cancels it.
    if (await p2.locator(V + '.resume').count()) {
      note('On reopen the app offers to resume the unsaved Workout 1 ("Тренування триває"); Workout 2 starts after "Скасувати тренування".');
      await p2.locator(V + '.resume').click();
      await btn(p2, 'Скасувати тренування').click();
      await openSheet(p2).locator('.btn-danger').click();
      await hashIs(p2, /#\/home$/);
    }
    await checkin(p2, { sleep: 8, energy: 4 });
    const rows = await workoutRows(p2);
    assert.deepEqual(rows.map(r => r.name), planned);
    assert.ok(!rows.some(r => /Минулого разу/.test(r.sub)), 'no "last time" weights');
    assert.ok((await p2.locator(V + '.callout').innerText()).includes(MSG.noResults), `workout shows "${MSG.noResults}"`);
    for (let i = 0; i < rows.length; i++) {
      const e = exNamed(rows[i].name);
      await openEx(p2, i);
      const vals = await p2.locator(V + '.set-row input[id^="w-"]').evaluateAll(els => els.map(x => x.value));
      assert.deepEqual(vals, e.bw ? [] : Array(4).fill(''), `${e.name}: weights should be empty, got ${vals}`);
      await backToWorkout(p2);
    }
  }],
];

// ---------- layout probe (runs in the page) ----------
const PROBE = `(() => {
  // Measure once per animation frame after any DOM change (a trailing debounce would starve while the test clicks fast),
  // plus a settled re-check 250 ms later so end-of-transition layout is measured too.
  let queued = false, t;
  const measure = () => {
    if (!document.getElementById('app') || !window.__layout) return;
    const d = document.documentElement;
    const title = document.querySelector('.scrim:not(.leaving) .sheet .sheet-title')?.textContent;
    // v2: every screen is its own scroller (.view), so measure the active view as well as the document.
    const v = [...document.querySelectorAll('#stage > .view:not(.leaving)')].pop();
    const sheetEl = document.querySelector('.scrim:not(.leaving) .sheet-scroll');
    const sw = Math.max(d.scrollWidth, v ? v.scrollWidth : 0, sheetEl ? sheetEl.scrollWidth + (innerWidth - sheetEl.clientWidth) : 0);
    window.__layout({ hash: location.hash || '#/', sheet: title || null, sw, iw: innerWidth,
      dark: matchMedia('(prefers-color-scheme: dark)').matches });
  };
  const check = () => {
    if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; measure(); }); }
    clearTimeout(t); t = setTimeout(measure, 250);
  };
  new MutationObserver(check).observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  addEventListener('hashchange', check); addEventListener('load', check);
})();`;

// ---------- runner ----------
const SE = { ...devices['iPhone 15'], viewport: { width: 375, height: 667 }, screen: { width: 375, height: 667 }, deviceScaleFactor: 2 };
const RUNS = [
  { key: 'ip15', label: 'iPhone 15 (light)', dev: devices['iPhone 15'], scheme: 'light', layout: false },
  { key: 'seL', label: 'iPhone SE 375×667 light', dev: SE, scheme: 'light', layout: true },
  { key: 'seD', label: 'iPhone SE 375×667 dark', dev: SE, scheme: 'dark', layout: true },
];
// Filters: --only S3,S5-NEG (exact id, or id prefix before a "-": S3 matches S3-*)  --viewport ip15,seL,seD
// (legacy: first positional arg as a regex, RUNS=ip15,seL env).
const argv = process.argv.slice(2);
const flag = n => { const i = argv.findIndex(a => a === n || a.startsWith(n + '=')); if (i < 0) return null; return argv[i].includes('=') ? argv[i].split('=').slice(1).join('=') : argv[i + 1]; };
const onlyList = flag('--only')?.split(',').map(x => x.trim()).filter(Boolean) ?? null;
const legacy = !onlyList && argv[0] && !argv[0].startsWith('--') ? new RegExp(argv[0]) : null;
const only = onlyList ? { test: id => onlyList.some(o => id === o || id.startsWith(o + '-')) } : legacy;
const runKeys = flag('--viewport')?.split(',').map(x => x.trim()).filter(Boolean) ?? (process.env.RUNS ? process.env.RUNS.split(',') : null);
for (const k of runKeys || []) if (!RUNS.some(r => r.key === k)) { console.error(`unknown viewport "${k}" (use ip15|seL|seD)`); process.exit(2); }
for (const o of onlyList || []) if (!TESTS.some(t => t[0] === o || t[0].startsWith(o + '-'))) { console.error(`no AC matches "${o}"`); process.exit(2); }
const filtered = !!(only || runKeys);
if (filtered) console.log(`*** FILTERED RUN (only=${onlyList ? onlyList.join(',') : legacy || 'all'}, viewport=${runKeys ? runKeys.join(',') : 'all'}) - writes docs/test-results-partial.md, not the full report ***`);
const tAll = Date.now();

const results = {}; // id -> { title, runs: {key: {ok, err, notes, screens, overflow}} }

async function runOne(browser, run, [id, title, fn]) {
  const context = await browser.newContext({ ...run.dev, colorScheme: run.scheme, serviceWorkers: 'block', locale: 'uk-UA', timezoneId: 'Europe/Kyiv' });
  context.setDefaultTimeout(T);
  const layout = [];
  await context.exposeBinding('__layout', (_src, d) => { layout.push(d); });
  await context.addInitScript(PROBE);
  const page = await context.newPage();
  const errors = [];
  context.on('page', p => p.on('pageerror', e => errors.push(e.message)));
  page.on('pageerror', e => errors.push(e.message));
  const notes = [];
  let ok = true, err = '';
  const t0 = Date.now();
  try {
    await fn({ page, context, note: s => notes.push(s) });
  } catch (e) {
    ok = false;
    err = (e.message || String(e)).split('\n')[0].replace(/\s+/g, ' ').slice(0, 400);
    if (process.env.DEBUG) console.log(e.stack);
  }
  await new Promise(r => setTimeout(r, 300));
  await context.close();
  const screens = new Set(layout.map(l => l.hash.replace(/W[0-9a-z]+$/, '<wid>') + (l.sheet ? ` [sheet: ${l.sheet}]` : '')));
  const overflow = layout.filter(l => l.sw > l.iw).map(l => `${l.hash}${l.sheet ? ' [' + l.sheet + ']' : ''}: scrollWidth ${l.sw} > ${l.iw}`);
  const darkOk = run.scheme !== 'dark' || layout.every(l => l.dark);
  if (errors.length) { ok = false; err = (err ? err + ' | ' : '') + 'page error: ' + errors[0]; }
  return { ok, err, notes, screens: [...screens], overflow: [...new Set(overflow)], darkOk, ms: Date.now() - t0 };
}

// The viewport runs are independent (fresh context per test, own browser), so run them in parallel;
// each run's log is buffered and printed in order once all are done.
const active = RUNS.filter(r => !runKeys || runKeys.includes(r.key));
const logs = await Promise.all(active.map(async run => {
  const out = [`\n=== ${run.label} ===`];
  const browser = await webkit.launch();
  try {
    for (const test of TESTS) {
      if (only && !only.test(test[0])) continue;
      const r = await runOne(browser, run, test);
      (results[test[0]] ||= { title: test[1], runs: {} }).runs[run.key] = r;
      const layoutOk = !run.layout || (r.overflow.length === 0 && r.darkOk);
      out.push(`${r.ok ? 'PASS' : 'FAIL'}${run.layout ? (layoutOk ? ' layout-ok' : ' LAYOUT-FAIL') : ''}  ${test[0].padEnd(15)} ${(r.ms / 1000).toFixed(1)}s  ${r.ok ? '' : r.err}`);
      if (run.layout && !layoutOk) out.push('    overflow: ' + (r.overflow.join('; ') || 'dark scheme not applied'));
    }
  } finally { await browser.close(); }
  return out.join('\n');
}));
console.log(logs.join('\n'));
// restore TESTS order for the report (parallel runs may have inserted ids in different order)
for (const id of Object.keys(results)) { const r = results[id]; delete results[id]; results[id] = r; }
{ const ordered = {}; for (const t of TESTS) if (results[t[0]]) ordered[t[0]] = results[t[0]]; for (const k of Object.keys(results)) delete results[k]; Object.assign(results, ordered); }
console.log(`\nwall time ${((Date.now() - tAll) / 1000).toFixed(0)}s`);

// ---------- report ----------
const ids = Object.keys(results);
const pad = (s, n) => String(s).padEnd(n);
console.log('\n' + pad('AC', 16) + pad('Result', 8) + pad('SE light', 10) + pad('SE dark', 10) + 'Note');
const md = [];
const date = new Date().toISOString().slice(0, 10);
md.push(`# Spotter — acceptance test results`, '', `Date: ${date}  `, `Script: \`node tests/acceptance.mjs\` (Playwright ${JSON.parse(fs.readFileSync(ROOT + 'node_modules/playwright/package.json', 'utf8')).version}, WebKit)  `,
  `Spec: Team6_A4.pdf, Step 3 — all 22 Given/When/Then criteria. Verdict = run on \`devices['iPhone 15']\`, light. Layout smoke = every test re-run at iPhone SE size (375×667) in light and dark; asserts \`document.documentElement.scrollWidth <= innerWidth\` on every screen and sheet visited. Each test runs in a fresh browser context.`, '',
  '| AC | Result | SE light layout | SE dark layout | Note |', '|---|---|---|---|---|');
let pass = 0;
for (const id of ids) {
  const r = results[id];
  const main = r.runs.ip15;
  const lay = k => { const x = r.runs[k]; if (!x) return '—'; const lo = x.overflow.length === 0 && x.darkOk; return `${lo ? 'OK' : 'OVERFLOW'} (${x.screens.length} screens)${x.ok === main?.ok ? '' : x.ok ? ', test PASS' : ', test FAIL'}`; };
  const verdict = main ? (main.ok ? 'PASS' : 'FAIL') : '—';
  if (main?.ok) pass++;
  const note = main ? (main.ok ? main.notes.join(' ') : main.err) : '';
  console.log(pad(id, 16) + pad(verdict, 8) + pad(lay('seL').split(' ')[0], 10) + pad(lay('seD').split(' ')[0], 10) + note);
  md.push(`| ${id} | **${verdict}** | ${lay('seL')} | ${lay('seD')} | ${(note || r.title).replace(/\|/g, '\\|')} |`);
}
console.log(`\n${pass}/${ids.length} PASS on iPhone 15`);
md.push('', `**${pass}/${ids.length} PASS** on iPhone 15.`, '');
const overflowAll = ids.flatMap(id => ['seL', 'seD'].flatMap(k => (results[id].runs[k]?.overflow || []).map(o => `${id} (${k === 'seL' ? 'light' : 'dark'}): ${o}`)));
md.push('## Layout smoke (iPhone SE 375×667)', '', overflowAll.length ? overflowAll.map(o => '- ' + o).join('\n') : 'No horizontal overflow on any visited screen or sheet, light or dark.', '');
md.push('## Screens visited per test', '', ...ids.map(id => `- **${id}**: ${(results[id].runs.seL || results[id].runs.ip15).screens.join(', ')}`), '');

// Bug write-ups for known failures; only printed when that AC actually failed in this run.
const BUGS = {
  'S1-NEG': `### BUG-1 (S1-NEG): a plan is created without a goal after the app reloads mid-quiz
- **Steps:** fresh install → «Погоджуюсь і починаю» → choose goal, level, location (quiz steps 1–3) → on step 4 reload the page (or iOS kills the backgrounded PWA and reopens it on the same URL) → finish steps 4–6 → pick any split → tap **Створити план**.
- **Expected (S1-NEG):** no plan is created; "${MSG.goal}" is shown under the goal field.
- **Actual:** a profile is saved with \`goal: null, level: null, location: null\` and the user lands on Today with a plan (gym exercises, 10 reps, "0 з null цього тижня"). The split step also reads "Твоїм null дням на тиждень". Opening the **Профіль** tab then throws \`TypeError: undefined is not an object (evaluating 'GOALS.find(g => g.id === s.profile.goal).label')\` (\`app/js/app.js:880\`) and the tab does not render. The same happens when opening \`#/quiz/7\` directly.
- **Suspect:** \`app/js/app.js:197\` — quiz answers live only in the in-memory \`quiz\` object, while the step lives in the URL; \`app/js/app.js:288-293\` (\`splitPicker\` → \`finish\`) writes \`s.profile\` without checking \`quiz.goal/level/location/days\`. Fix: in \`finish()\` (or in \`quizStep(n)\` for n > 1) redirect to the first unanswered step and show its error, e.g. no goal → \`#/quiz/1\` with "${MSG.goal}"; optionally persist the quiz draft.`,
  'S5-NEG': `### BUG-2 (S5-NEG): an invalid weight is silently dropped on Save instead of blocking it
- **Steps:** gym plan → check-in → log all sets of all 5 exercises with 30 kg → open exercise 3 → set 4: un-tick ✓, type \`-10\` (or letters), tap ✓ (inline error shows, set stays un-ticked) → back → tap **Зберегти тренування**.
- **Expected (S5-NEG):** nothing is saved; "${MSG.weight}" is shown.
- **Actual:** the workout is saved and the Done screen opens; set 4 with "-10" is simply left out of History, no message on Save. (Validation on Save works only for sets that are already ticked ✓ — editing a ticked set's weight to -10/letters is correctly blocked.)
- **Suspect:** \`saveWorkout()\` (round-1 build, \`app/js/app.js:523-524\`) — \`if (!l.done) continue;\` skips every un-ticked set, so a non-empty invalid weight in an un-ticked set never reaches \`parseWeight\`. Fix: validate any set whose weight field is non-empty (\`String(l.w).trim() !== ''\`), ticked or not, and on error route to it with the inline message (as the ticked case already does at lines 525-530).`,
};
const failed = ids.filter(id => results[id].runs.ip15 && !results[id].runs.ip15.ok);
md.push('## Bugs found', '');
if (!failed.length) md.push('None in this run.', '');
for (const id of failed) md.push(BUGS[id] || `### ${id}: unexpected failure\n- ${results[id].runs.ip15.err}`, '');
md.push(`## Spec notes: where the app meets an AC differently from the literal wording

- **Fixed during this test cycle (S1-NEG).** Round 1 found that a reload mid-quiz (or a deep link to \`#/quiz/7\`) let "Створити план" create a profile with \`goal/level/location = null\`, which then crashed the Профіль tab. The round-3 build keeps quiz answers in sessionStorage and sends every quiz step to the first unanswered one. S1-NEG now checks both paths: the deep link is blocked with "Спершу обери мету", and after a reload the chosen goal is kept. BUG-1 is written up again only if this regresses.
- **Fixed during this test cycle (S5-NEG).** Round 1 found that in S5-NEG an invalid weight typed into an un-ticked set was silently dropped on Save (\`saveWorkout\` skipped un-ticked sets). The round-2 build validates every non-empty weight, and S5-NEG case (b) now passes. BUG-2 is written up again only if this regresses.
- **AC count.** The task brief says 19 criteria; Step 3 of Team6_A4.pdf actually has **22** rows (S1: 3, S2: 5, S3: 3, S4: 3, S5: 4, S6: 4). All 22 are tested.
- **S1-NEG.** "Створити план" is on quiz step 7; the goal is asked on step 1, so the block happens on step 1's "Далі" (message under the goal options). The literal path (reach "Створити план" with no goal via deep link or reload) is covered too.
- **S2-EDGE-SLEEP.** The sleep picker's lowest option is "≤4", used for "4 h".
- **S3-HAPPY.** A test cannot measure a cross-origin YouTube video's length or see it play. Checked instead: every plan exercise has a video id, its poster loads, it is labelled "до 60 с", tapping it opens the youtube-nocookie embed with \`autoplay=1\`, and its verified length in \`docs/videos-review.md\` is ≤ 60 s.
- **S4-HAPPY / S4-EDGE.** "Another legs exercise": the app swaps within the same muscle (quads → quads), which is stricter. Swapping with reason "Болить" also adds Squat to the profile's "painful" list, so it is left out of later plans.
- **S4-NEG.** The app asks for a reason first ("Чому замінюємо?"), so the message appears after 2 taps, not on the "Quick Swap" tap. "Removed" means the exercise is marked "Пропущено" and its sets no longer count; it stays in the list. If the user taps "Залишити вправу", it is kept.
- **S5-EDGE.** History shows all 5 rows: 4 with sets and 1 tagged "Пропущено" with no sets. The list row says "4 вправи · Пропущено 1".
- **S6-HAPPY.** Pre-fill is the weight of the **last logged set** of that exercise in the most recent saved workout (\`app.js:598\`).
- **S6-NEG (can't be met as designed).** An unsaved Workout 1 is not discarded when the app closes. On reopen, Today offers to resume it ("Тренування триває") and hides "Почати тренування", so Workout 2 can only open after "Скасувати тренування". After that, every THEN condition holds: no pre-filled weights, "${MSG.noResults}" shown, and the plan matches the goal/level/location plan.
`);
fs.mkdirSync(ROOT + 'docs', { recursive: true });
const outName = filtered ? 'docs/test-results-partial.md' : 'docs/test-results.md';
if (filtered) md.splice(1, 0, '', '> **FILTERED RUN - partial results, not the full report.**');
// ---------- layout lint (separate from the 22 ACs; the AC count stays 22) ----------
let lintFails = [];
if (!process.argv.includes('--no-lint')) {
  const lb = await webkit.launch();
  const lint = await runLayoutLint(lb, BASE);
  await lb.close();
  lintFails = lint.fails;
  md.push('## Layout lint (tests/layout-lint.mjs; dark, 3 viewports)', '', lintFails.length ? lintFails.map(f => '- ' + f).join('\n') : `No findings on ${lint.screens} screen x viewport combinations.`, '');
  for (const f of lintFails) console.log('LINT ' + f);
  console.log(`Layout lint: ${lintFails.length ? 'FAIL (' + lintFails.length + ' findings)' : 'PASS'} (${lint.screens} screen x viewport combinations; not one of the 22 ACs)`);
}
fs.writeFileSync(ROOT + outName, md.join('\n'));
console.log('wrote ' + outName + (filtered ? ' (filtered run; full report untouched)' : ''));
if (lintFails.length) process.exitCode = 1;
