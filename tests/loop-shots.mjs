// Redesign-loop screenshot sweep (docs/redesign-loop.md step 1).
// Usage: node tests/loop-shots.mjs [outDir]   (default shots/loop/latest; needs the app at BASE, default http://127.0.0.1:8765/)
// Three passes run in parallel (WebKit, DPR 1, uk-UA, service workers blocked):
//   full  : iPhone 15 (393x852), dark: every screen/state, scrollable screens at top / mid / bottom, every reachable sheet
//   light : iPhone 15, light: top state of each screen
//   se    : iPhone SE (375x667), dark: top state of each screen
// Files: NN-screen-state-theme-device.png (NN counts per pass). Also writes outDir/index.json and outDir/icons/.
// index.json: { files: [{file, screen, state, theme, device}], issues: { "<device>-<theme> <screen>": { console: [], failed: [] } }, missing: [...] }
import { webkit, devices } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { buildSeed } from './fixtures/seed.mjs';

const BASE = process.env.BASE || 'http://127.0.0.1:8765/';
const ROOT = new URL('..', import.meta.url).pathname;
const OUT = path.resolve(process.argv[2] || path.join(ROOT, 'shots/loop/latest'));
fs.mkdirSync(OUT, { recursive: true });
fs.cpSync(path.join(ROOT, 'app/icons'), path.join(OUT, 'icons'), { recursive: true });
const wait = ms => new Promise(r => setTimeout(r, ms));
const T0 = Date.now();

const DEVICES = {
  ip15: { ...devices['iPhone 15'], deviceScaleFactor: 1 },
  se: { ...devices['iPhone 15'], viewport: { width: 375, height: 667 }, screen: { width: 375, height: 667 }, deviceScaleFactor: 1 },
};
const PASSES = [
  { dev: 'ip15', theme: 'dark', full: true },
  { dev: 'ip15', theme: 'light', full: false },
  { dev: 'se', theme: 'dark', full: false },
];
const IGNORE = /Service Worker registration blocked|placard|style-src-elem :6:30|Refused to apply a stylesheet|Refused to apply an inline style/;

// ---------- seeds ----------
function seeded(theme) {
  const s = buildSeed(new Date());
  s.v = 4; s.theme = theme;
  s.settings.weekdays = [1, 3, 5];
  return s;
}

async function runPass({ dev, theme, full }) {
  const browser = await webkit.launch();
  const files = []; const issues = {}; const missing = [];
  const tag = `${dev}-${theme}`;
  let n = 0, screen = '-';
  let page = null;
  const bucket = () => (issues[`${tag} ${screen}`] ||= { console: [], failed: [] });

  async function newPage(state) {
    if (page) await page.context().close();
    const ctx = await browser.newContext({ ...DEVICES[dev], colorScheme: theme, serviceWorkers: 'block', locale: 'uk-UA', timezoneId: 'Europe/Kyiv' });
    if (state) await ctx.addInitScript(x => { try { if (!localStorage.getItem('spotter.main')) localStorage.setItem('spotter.main', JSON.stringify(x)); } catch {} }, state);
    page = await ctx.newPage(); page.setDefaultTimeout(5000);
    page.on('pageerror', e => bucket().console.push('pageerror: ' + e.message));
    page.on('console', m => { if ((m.type() === 'error' || m.type() === 'warning') && !IGNORE.test(m.text())) bucket().console.push(`${m.type()}: ${m.text()}`.slice(0, 300)); });
    page.on('requestfailed', r => { if (!/aborted|cancel|скасов/i.test(r.failure()?.errorText || '')) bucket().failed.push(`${r.url().replace(BASE, '/')} ${r.failure()?.errorText || ''}`.slice(0, 200)); });
    page.on('response', r => { if (r.status() >= 400) bucket().failed.push(`${r.status()} ${r.url().replace(BASE, '/')}`.slice(0, 200)); });
    return page;
  }

  const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  async function snap(sc, state, settle = 450) {
    await wait(settle);
    await page.waitForSelector('.view.leaving', { state: 'detached', timeout: 2500 }).catch(() => {});   // r2 #23: never shoot a transition's leftover (the previous screen bleeding in at the edge)
    const file = `${String(++n).padStart(3, '0')}-${slug(sc)}-${slug(state)}-${theme}-${dev}.png`;
    await page.screenshot({ path: path.join(OUT, file), caret: 'initial' });
    files.push({ file, screen: sc, state, theme, device: dev });
  }
  // The real scroll container is the active .view in #stage (each view is its own scroller).
  const maxScroll = () => page.evaluate(() => {
    const v = [...document.querySelectorAll('#stage > .view')].filter(x => !x.classList.contains('leaving')).pop();
    return v ? Math.max(0, v.scrollHeight - v.clientHeight) : 0;
  });
  const scrollView = frac => page.evaluate(f => {
    const v = [...document.querySelectorAll('#stage > .view')].filter(x => !x.classList.contains('leaving')).pop();
    if (v) v.scrollTop = Math.round((v.scrollHeight - v.clientHeight) * f);
  }, frac);
  // Shoot a screen: top (plain state name), plus mid/bottom when scrollable (full pass only).
  async function shoot(sc, state, { settle = 450, scroll = true } = {}) {
    screen = sc;
    await snap(sc, state, settle);
    if (full && scroll) {
      const max = await maxScroll();
      if (max > 24) {
        await scrollView(0.5); await snap(sc, state + '-mid', 350);
        await scrollView(1); await snap(sc, state + '-bottom', 350);
        await scrollView(0); await wait(150);
      }
    }
  }
  // Sheet / modal shots exist only in the full pass.
  async function sheetShot(sc, state, settle = 600) {
    if (!full) return;
    screen = sc;
    await snap(sc, state, settle);
    const sheetMax = await page.evaluate(() => { const s = [...document.querySelectorAll('.sheet-scroll')].pop(); return s ? s.scrollHeight - s.clientHeight : 0; });
    if (sheetMax > 24) {
      await page.evaluate(() => { [...document.querySelectorAll('.sheet-scroll')].pop().scrollTop = 1e6; });
      await snap(sc, state + '-bottom', 300);
    }
  }
  const step = async (name, fn) => { screen = name; try { await fn(); } catch (e) { missing.push(`${tag} ${name}: ${e.message.split('\n')[0].slice(0, 160)}`); } };
  const hashIs = async (re, t = 7000) => { const end = Date.now() + t; while (!re.test(await page.evaluate(() => location.hash))) { if (Date.now() > end) throw new Error('hash ' + re); await wait(60); } };
  const go = async (hash, settle = 900) => { await page.evaluate(h => { location.hash = h; }, hash); await wait(settle); };
  const clickBtn = (name, opts = {}) => page.getByRole('button', { name, exact: true, ...opts }).click({ timeout: 4000 });
  const escape = async () => { await page.keyboard.press('Escape'); await wait(500); };

  // =============== phase 1: fresh install (welcome, quiz, build, reveal, empty app) ===============
  await newPage(null);
  await step('welcome', async () => {
    await page.goto(BASE); await wait(1400);
    await shoot('welcome', 'frame1', { scroll: false, settle: 300 });
    if (full) {
      // The carousel advances on tap.
      for (const k of [2, 3]) { await page.mouse.click(Math.round(page.viewportSize().width / 2), 200); await wait(1100); await snap('welcome', `frame${k}`, 100); }
      await page.getByRole('button', { name: 'Що саме і навіщо' }).click();
      await sheetShot('privacy-sheet', 'open', 700);
      await clickBtn('Зрозуміло'); await wait(500);
    }
  });
  await step('restore', async () => {
    if (!full) return;
    await go('#/restore'); await shoot('restore', 'empty', { settle: 500 });
    await page.fill('#restore-code', 'SP-1'); await page.locator('button[type=submit], .footer-bar .btn').last().click().catch(() => {});
    await shoot('restore', 'error', { settle: 600, scroll: false });
    await go('#/welcome', 600);
  });
  await step('install', async () => {
    await page.goto(BASE + '#/welcome'); await wait(900);
    await clickBtn('Почати');
    await wait(900);
    if (/install/.test(await page.evaluate(() => location.hash))) { await shoot('install', 'top'); await clickBtn('Продовжити в браузері'); }
    await hashIs(/quiz\/1$/);
  });
  const cont = async re => { await wait(350); await page.locator('.view:not(.leaving) .q-next').click(); await hashIs(re); };
  await step('quiz1', async () => {
    await wait(500);
    await shoot('quiz1', 'top', { scroll: false, settle: 100 });
    if (full) { await page.locator('.view:not(.leaving) .q-next').click(); await shoot('quiz1', 'error', { scroll: false, settle: 400 }); }
    await page.getByRole('radio', { name: /^Набрати/ }).click(); await cont(/quiz\/2$/);
  });
  await step('quiz2', async () => { await shoot('quiz2', 'level'); await page.getByRole('radio', { name: /^Тренуюся регулярно/ }).click(); await cont(/quiz\/3$/); });
  await step('quiz3', async () => { await shoot('quiz3', 'location'); await page.getByRole('radio', { name: /^У залі/ }).click(); await cont(/quiz\/4$/); });
  await step('quiz4', async () => { await shoot('quiz4', 'equipment'); await cont(/quiz\/5$/); });
  await step('quiz5', async () => { await shoot('quiz5', 'days', { settle: 600 }); await page.getByRole('radio', { name: '3 дні', exact: true }).click(); await cont(/quiz\/6$/); });
  await step('quiz6', async () => {
    await shoot('quiz6', 'injuries');
    if (full) { await page.getByRole('checkbox', { name: 'Коліна' }).click(); await snap('quiz6', 'injury-selected', 350); await page.getByRole('checkbox', { name: 'Коліна' }).click(); }
    await page.getByRole('checkbox', { name: 'Нічого не турбує' }).click(); await cont(/quiz\/7$/);
  });
  await step('quiz7', async () => { await shoot('quiz7', 'nick'); await page.fill('#nick', 'Влад'); await cont(/quiz\/8$/); });
  await step('quiz8', async () => {
    await shoot('quiz8', 'split');
    await page.locator('.split').filter({ hasText: 'PPL' }).first().click(); await wait(300);
    if (full) await snap('quiz8', 'split-selected', 200);
    await clickBtn('Створити план'); await hashIs(/building$/);
  });
  await step('building', async () => { await shoot('building', 'mid-animation', { scroll: false, settle: 1000 }); await hashIs(/reveal$/, 12000); });
  await step('reveal', async () => { await shoot('reveal', 'top', { settle: 1500 }); await clickBtn('До першого тренування'); await hashIs(/home$/); });
  await step('home-fresh', async () => { await shoot('home', 'fresh-user', { settle: 1300 }); });
  await step('empty-tabs', async () => {
    await go('#/progress', 1000); await shoot('progress-overview', 'empty');
    await go('#/progress/activity', 1000); await shoot('progress-activity', 'empty');
    await go('#/library', 1000); await shoot('library', 'top-fresh');
    await go('#/profile', 1000); await shoot('profile', 'fresh');
  });
  await step('checkin-fresh', async () => { if (!full) return; await go('#/checkin'); await shoot('checkin', 'fresh-user'); });
  await step('settings-fresh-gym', async () => { if (!full) return; await go('#/settings/gym'); await shoot('settings-gym', 'fresh'); });

  // =============== phase 2: seeded user (six weeks of PPL history) ===============
  await newPage(seeded(theme));
  await page.goto(BASE + '#/home'); await wait(1400);
  await step('home', async () => { await shoot('home', 'mid-week', { settle: 600 }); });
  await step('progress', async () => {
    await go('#/progress'); await shoot('progress-overview', 'history');
    await go('#/progress/activity'); await shoot('progress-activity', 'history');
  });
  await step('history-detail', async () => {
    await go('#/history/w014'); await shoot('history-detail', 'top');
    if (full) {
      await page.locator('.b-editbtn').click(); await sheetShot('history-edit-sheet', 'open');
      await page.locator('.b-edit-in').first().fill('999');
      await page.locator('.b-editwrap').getByRole('button', { name: /Зберегти/ }).first().click().catch(() => {});
      await sheetShot('history-edit-sheet', 'validation-error', 500);
      await page.locator('.b-edit-in').first().fill('50').catch(() => {});
      await page.getByRole('button', { name: 'Видалити тренування' }).click({ timeout: 3000 }); await sheetShot('confirm-sheet', 'delete-workout', 700);
      await escape(); await escape();
    }
  });
  await step('library', async () => {
    await go('#/library'); await shoot('library', 'top');
    if (full) {
      await page.getByRole('button', { name: /^Мʼязи/ }).click(); await sheetShot('library-muscle-sheet', 'open', 800); await escape();
      await page.getByRole('button', { name: /^Обладнання/ }).click(); await sheetShot('library-equipment-sheet', 'open', 700);
      await page.locator('.b-optrow').nth(1).click();
      await wait(700); await shoot('library', 'filtered-equipment', { scroll: false });
      await page.getByRole('button', { name: /^Доступні/ }).click(); await wait(400); await shoot('library', 'filter-available', { scroll: false });
      await page.locator('.b-search-input').fill('zzzz'); await wait(500); await shoot('library', 'search-empty', { scroll: false });
      await page.locator('.b-search-input').fill('');
    }
  });
  await step('exercise-images', async () => { await go('#/exercise/bench_press', 1200); await shoot('exercise-detail', 'with-images-video'); });
  await step('exercise-catalog', async () => { await go('#/exercise/machine_incline_press', 1200); await shoot('exercise-detail', 'catalog-no-video'); });
  await step('profile', async () => { await go('#/profile'); await shoot('profile', 'history'); });
  for (const sec of ['days', 'weekdays', 'split', 'equipment', 'gym', 'location', 'gender', 'rest', 'removed', 'subs', 'theme', 'invite', 'install', 'data']) {
    await step('settings-' + sec, async () => { await go('#/settings/' + sec, 800); await shoot('settings-' + sec, 'top'); });
  }
  await step('settings-data-sheets', async () => {
    if (!full) return;
    await go('#/settings/data', 700);
    await page.getByRole('button', { name: /Що саме і навіщо/ }).click(); await sheetShot('privacy-sheet', 'settings-data', 700); await clickBtn('Зрозуміло'); await wait(500);
    await page.getByRole('button', { name: /Почати спочатку|Стерти|Видалити/ }).first().click({ timeout: 3000 }); await sheetShot('confirm-sheet', 'reset-data', 700); await escape();
  });
  await step('settings-gym-pick', async () => {
    if (!full) return;
    await go('#/settings/gym', 700);
    await page.locator('.view:not(.leaving) [role=checkbox], .view:not(.leaving) .b-machine').nth(2).click({ timeout: 2500 }).catch(() => {});
    await shoot('settings-gym', 'selected', { scroll: false });
  });
  await step('calendar', async () => { await go('#/calendar'); await shoot('calendar', 'top'); });
  await step('plan-edit', async () => {
    await go('#/plan/edit/push', 1000); await shoot('plan-edit', 'top');
    if (full) {
      await page.getByRole('button', { name: 'Додати вправу' }).click(); await sheetShot('plan-edit-picker-sheet', 'open', 800); await escape();
      await page.locator('.pe-step-b').first().click().catch(() => {}); await page.locator('.pe-x').first().click().catch(() => {}); await wait(400);
      await shoot('plan-edit', 'edited', { scroll: false });
      await page.getByRole('button', { name: 'Скинути зміни' }).click({ timeout: 2500 }); await sheetShot('confirm-sheet', 'reset-plan', 700); await escape();
    }
  });

  // =============== phase 3: workout journey ===============
  await step('checkin', async () => {
    await go('#/home', 700);
    await page.locator('.hero-cta').click(); await hashIs(/checkin$/); await wait(700);
    await shoot('checkin', 'empty');
    if (full) { await clickBtn('Почати тренування'); await shoot('checkin', 'error', { scroll: false, settle: 500 }); }
    await page.locator('#sleep').evaluate(el => { el.value = '7.5'; el.dispatchEvent(new Event('input', { bubbles: true })); });
    await page.getByRole('radio', { name: /^4 з 5/ }).click();
    if (full) { await page.locator('.pain-item').first().click(); await shoot('checkin', 'filled', { settle: 400 }); await page.locator('.pain-item').first().click(); }
    await clickBtn('Почати тренування'); await hashIs(/workout$/);
  });
  await step('preview', async () => {
    await shoot('preview', 'top', { settle: 1000 });
    if (full) { await page.locator('.ex-change').nth(1).click(); await sheetShot('exercise-picker-sheet', 'open', 800); await escape(); }
    await clickBtn('Поїхали'); await hashIs(/ex\/0$/);
  });
  await step('workout', async () => {
    await shoot('workout-set', 'first-exercise', { settle: 1000 });
    await page.fill('#w-0', '60').catch(() => {});
    await page.locator('.set-check').nth(0).click(); await wait(400);
    await shoot('workout-rest', 'rest-timer', { settle: 700 });
    await page.locator('.set-check').nth(1).click(); await wait(300);
    if (full) {
      await page.locator('.plate-btn').first().click({ timeout: 2500 }).then(async () => { await sheetShot('plates-sheet', 'open', 600); await escape(); }).catch(() => missing.push(`${tag} plates-sheet: no plate button`));
      screen = 'workout-technique';
      await page.evaluate(() => document.getElementById('tech-sec')?.scrollIntoView({ behavior: 'instant', block: 'start' })); await snap('workout-technique', 'section', 500);
      await page.locator('.video-poster').click({ timeout: 2500 }).then(async () => { await sheetShot('video-player-sheet', 'open', 1500); await page.getByRole('button', { name: 'Закрити відео' }).click().catch(() => escape()); await wait(500); }).catch(() => missing.push(`${tag} video-player: no poster`));
      await scrollView(0);
      await clickBtn('Швидка заміна'); await sheetShot('swap-sheet', 'reasons', 700);
      await page.locator('.reason').first().click(); await wait(1200);
      await shoot('workout-set', 'after-swap', { settle: 600 });
      await page.getByRole('button', { name: 'Закрити тренування' }).click(); await sheetShot('pause-sheet', 'open', 700); await escape();
    }
  });
  await step('workout-second', async () => {
    if (!full) return;
    await go('#/ex/1', 900); await shoot('workout-set', 'second-exercise', { settle: 500 });
  });
  await step('finish', async () => {
    const N = await page.locator('.wk-seg').count();
    for (let i = 0; i < N; i++) {
      await go(`#/ex/${i}`, 350);
      const sets = page.locator('.view:not(.leaving) .set-check'); const k = await sets.count();
      for (let j = 0; j < k; j++) {
        const w = page.locator(`.view:not(.leaving) #w-${j}`);
        if (await w.count() && !(await w.inputValue())) await w.fill(String(20 + i * 5));
        if ((await sets.nth(j).getAttribute('aria-pressed')) !== 'true') await sets.nth(j).click();
      }
    }
    await clickBtn('Пропустити відпочинок').catch(() => {});
    await shoot('workout-last', 'all-logged', { settle: 600 });
    await clickBtn('Завершити тренування'); await hashIs(/done\//);
    await shoot('finish', 'top', { settle: 1600 });
    if (full) { await page.getByRole('radio', { name: '5 з 5' }).click(); await snap('finish', 'rated', 400); }
    await page.getByRole('link', { name: 'Готово' }).click(); await hashIs(/home$/);
  });
  await step('home-done', async () => { await shoot('home', 'done-today', { settle: 1400 }); });

  await page.context().close(); await browser.close();
  return { files, issues, missing };
}

const results = await Promise.all(PASSES.map(runPass));
const files = results.flatMap(r => r.files);
const issues = Object.assign({}, ...results.map(r => r.issues));
const missing = results.flatMap(r => r.missing);
for (const k of Object.keys(issues)) if (!issues[k].console.length && !issues[k].failed.length) delete issues[k];
fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify({ generated: new Date().toISOString(), seconds: Math.round((Date.now() - T0) / 1000), count: files.length, icons: fs.readdirSync(path.join(OUT, 'icons')), files, issues, missing }, null, 1));
console.log(`${files.length} shots, ${Math.round((Date.now() - T0) / 1000)}s -> ${OUT}`);
console.log(missing.length ? 'MISSING:\n  ' + missing.join('\n  ') : 'all steps reached');
const ni = Object.keys(issues).length; if (ni) console.log(`${ni} screens with console/request issues (see index.json)`);
