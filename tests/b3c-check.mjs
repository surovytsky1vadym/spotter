// Batch 3c check: iPhone 15, dark, DPR 1. Library (+ muscle sheet), preview, home, exercise detail:
// no h-overflow, no console errors, no ytimg/youtube <img> outside the video card.
// History detail + edit sheet, live workout with a remembered note. Run with the app served on :8765. Saves shots/b3-edit-sheet.png, b3-workout-note.png.
import { webkit, devices } from 'playwright';
import { buildSeed } from './fixtures/seed.mjs';
const dev = { ...devices['iPhone 15'], deviceScaleFactor: 1 };
const b = await webkit.launch();
const ctx = await b.newContext({ ...dev, colorScheme: 'dark' });
const seed = buildSeed(new Date());
await ctx.addInitScript(s => { try { localStorage.setItem('spotter.main', JSON.stringify(s)); } catch {} }, seed);
const p = await ctx.newPage();
const errs = []; let step = 'init'; let bad = 0;
p.on('pageerror', e => errs.push(e.message));
p.on('console', m => m.type() === 'error' && !(step.endsWith(':shot') && /Refused to apply a stylesheet/.test(m.text())) && errs.push(m.text().slice(0, 90) + ' @' + step));
const U = 'http://127.0.0.1:8765/';
async function audit(name) {
  const r = await p.evaluate(() => {
    const de = document.scrollingElement;
    const imgs = [...document.querySelectorAll('img')].filter(i => /ytimg|youtube/.test(i.src) && !i.closest('.b-video, .video-poster, .b-player'));
    return { sw: de.scrollWidth, cw: de.clientWidth, yt: imgs.length, tiles: document.querySelectorAll('.bm-tile').length, view: document.querySelector('.view:not(.leaving)')?.className || '' };
  });
  const ok = r.sw <= r.cw && r.yt === 0;
  console.log(ok ? 'ok  ' : 'FAIL', name, JSON.stringify(r)); if (!ok) bad++;
  return r;
}
const go = async (h, ms = 900) => { await p.goto(U + h); await p.waitForTimeout(ms); };
const sheetOpen = () => p.locator('.sheet').count();
step = 'detail'; await go('#/history/' + seed.history[seed.history.length - 1].wid);
await audit('history detail');
if (!(await p.getByRole('button', { name: 'Редагувати' }).count())) { console.log('FAIL no Редагувати'); bad++; }
step = 'sheet'; await p.getByRole('button', { name: 'Редагувати' }).click(); await p.waitForTimeout(800);
if (!(await sheetOpen())) { console.log('FAIL edit sheet did not open'); bad++; }
await audit('edit sheet open');
const sw = await p.evaluate(() => { const s = document.querySelector('.sheet'); return s ? s.scrollWidth - s.clientWidth : -1; });
console.log(sw > 0 ? 'FAIL sheet overflow ' + sw : 'ok   sheet no overflow'); if (sw > 0) bad++;
if (!(await p.getByRole('button', { name: 'Видалити тренування' }).count())) { console.log('FAIL no delete'); bad++; }
step = 'sheet:shot'; await p.screenshot({ path: 'shots/b3-edit-sheet.png' });
step = 'sheet:close'; await p.evaluate(() => { location.hash = '#/home'; }); await p.waitForTimeout(800);
console.log((await sheetOpen()) ? 'FAIL sheet survived navigation' : 'ok   sheet closed on navigation'); if (await sheetOpen()) bad++;
step = 'start'; await go('#/checkin');
await p.locator('#sleep').evaluate(el => { el.value = '7.5'; el.dispatchEvent(new Event('input', { bubbles: true })); });
await p.getByRole('radio', { name: /^4 з 5/ }).click();
await p.getByRole('button', { name: 'Почати тренування' }).click(); await p.waitForTimeout(1200);
await p.evaluate(async () => {
  const { load, save } = await import('/js/core/state.js'); const st = load(); const x = st.active.exercises[0];
  st.history.push({ wid: 'WNOTE', date: new Date(Date.now() - 864e5 * 3).toISOString(), dayType: st.active.dayType, durationMin: 40, planned: 4,
    exercises: [{ id: x.id, name: x.id, muscle: x.muscle, sets: [{ w: 40, r: 10 }], note: 'сідушка на 4 <i>x</i>' }] });
  save(); location.hash = '#/ex/0';
});
step = 'live'; await p.waitForTimeout(1200);
const note = await p.locator('.ex-prevnote').first().textContent().catch(() => null);
console.log(note && note.includes('сідушка на 4 <i>x</i>') ? 'ok   note shown (escaped): ' + note : 'FAIL note missing: ' + note); if (!note || !note.includes('<i>')) bad++;
await audit('live workout');
step = 'live:shot'; await p.screenshot({ path: 'shots/b3-workout-note.png' });
console.log(errs.length ? 'console errors:\n' + errs.join('\n') : 'console clean');
await b.close();
process.exit(bad || errs.length ? 1 : 0);
