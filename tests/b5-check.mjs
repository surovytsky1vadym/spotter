// Batch 5 layout check: overflow, console errors, one-line chips, header x/y parity, stat alignment, tab bar cover. Run: node tests/b5-check.mjs [--shots]
import { webkit, devices } from 'playwright';
import assert from 'node:assert/strict';
import { buildSeed } from './fixtures/seed.mjs';
const BASE = process.env.BASE || 'http://127.0.0.1:8765/';
const SHOTS = process.argv.includes('--shots');
const SE = { ...devices['iPhone 15'], viewport: { width: 375, height: 667 }, screen: { width: 375, height: 667 } };
const b = await webkit.launch();
const fails = []; const note = (ok, m) => { if (!ok) fails.push(m); console.log(ok ? 'ok  ' : 'FAIL', m); };
for (const [vn, dev] of [['ip15', devices['iPhone 15']], ['se', SE]]) {
  for (const seeded of [true, false]) {
    const ctx = await b.newContext({ ...dev, deviceScaleFactor: 1, colorScheme: 'dark' });
    if (seeded) await ctx.addInitScript(x => { try { if (!localStorage.getItem('spotter.v1')) localStorage.setItem('spotter.v1', JSON.stringify(x)); } catch {} }, buildSeed(new Date()));
    const page = await ctx.newPage(); const errs = [];
    page.on('console', m => m.type() === 'error' && !/Refused to apply a stylesheet/.test(m.text()) && errs.push(m.text()));
    page.on('pageerror', e => errs.push(String(e)));
    const routes = seeded ? ['#/home', '#/progress', '#/library', '#/profile'] : ['#/welcome'];
    const hdr = {};
    for (const r of routes) {
      await page.goto(BASE + r); await page.waitForTimeout(1300);
      const tag = `${vn} ${r}`;
      const m = await page.evaluate(() => {
        const v = document.querySelector('.view:not(.leaving)');
        const q = s => v?.querySelector(s);
        const th = q('.tab-head .lt-text')?.getBoundingClientRect(), tk = q('.tab-kicker')?.getBoundingClientRect();
        const oneLine = [...(v?.querySelectorAll('.hero-meta > *, .chip, .lib-chip, .filter-row > *') || [])].filter(e => e.getBoundingClientRect().width).map(e => ({ t: e.textContent.trim().slice(0, 20), h: e.getBoundingClientRect().height, lh: parseFloat(getComputedStyle(e).lineHeight) || 20 })).filter(o => o.h > o.lh * 1.6);
        const meta = q('.hero-meta'); const mr = meta ? [...meta.children].filter(c => c.getBoundingClientRect().width).map(c => { const r = c.getBoundingClientRect(); return r.top + r.height / 2; }) : [];
        const wk = [...(v?.querySelectorAll('.wk-val') || [])].map(e => { const bb = e.querySelector('b').getBoundingClientRect(), of = e.querySelector('.wk-of')?.getBoundingClientRect(); return of ? { bEnd: +bb.right.toFixed(1), ofL: +of.left.toFixed(1), t: e.textContent } : null; }).filter(Boolean);
        return { sw: document.documentElement.scrollWidth, iw: innerWidth, th: th && [th.left, th.top], tk: tk && [tk.left, tk.top], oneLine, metaWrap: mr.length && Math.max(...mr) - Math.min(...mr) > 4, wk, ph: [...(v?.querySelectorAll('.filter-row, .lib-filters, .b-filters') || [])].length };
      });
      note(m.sw <= m.iw, `${tag} overflow ${m.sw}/${m.iw}`);
      note(!m.oneLine.length, `${tag} wrapped chips ${JSON.stringify(m.oneLine)}`);
      if (m.metaWrap) note(false, `${tag} hero meta wraps`);
      if (m.th) hdr[r] = { th: m.th, tk: m.tk };
      if (m.wk.length) { note(new Set(m.wk.map(x => x.bEnd)).size === 1 && new Set(m.wk.map(x => x.ofL)).size === 1, `${tag} stat slash aligned ${JSON.stringify(m.wk)}`); }
      if (seeded) {
        const bar = await page.evaluate(() => { const p = document.querySelector('.tabbar-pill').getBoundingClientRect(); const bg = getComputedStyle(document.querySelector('.tabbar-pill')).backgroundColor; return { b: p.bottom, ih: innerHeight, bg }; });
        note(Math.abs(bar.b - bar.ih) < 1, `${tag} bar reaches bottom ${bar.b}/${bar.ih} bg ${bar.bg}`);
      }
      if (SHOTS && vn === 'ip15' && seeded) await page.screenshot({ path: `shots/b5/${r.slice(2)}.png` });
      if (SHOTS && vn === 'ip15' && !seeded) await page.screenshot({ path: `shots/b5/welcome.png` });
    }
    if (seeded) {
      const ref = hdr['#/home']; for (const r of ['#/progress', '#/library', '#/profile']) { const h = hdr[r]; if (h) note(Math.abs(h.th[0] - ref.th[0]) < 1 && Math.abs(h.th[1] - ref.th[1]) < 1 && Math.abs(h.tk[0] - ref.tk[0]) < 1, `${vn} header ${r} th ${h.th} vs home ${ref.th}`); }
      // library filter row trailing gutter
      await page.goto(BASE + '#/library'); await page.waitForTimeout(1000);
      const lf = await page.evaluate(() => { const v = document.querySelector('.view:not(.leaving)'); const row = [...v.querySelectorAll('*')].find(e => e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflowX !== 'visible' && e.querySelector('button, .chip')); if (!row) return null; row.scrollLeft = row.scrollWidth; const last = row.lastElementChild.getBoundingClientRect(); return { right: last.right, iw: innerWidth }; });
      if (lf) note(lf.iw - lf.right >= 15.5, `${vn} library filter trailing gutter ${lf.iw - lf.right}`);
    }
    note(!errs.length, `${vn}${seeded ? ' seeded' : ''} console errors ${errs.join('|')}`);
    await ctx.close();
  }
}
await b.close(); console.log(fails.length ? 'B5 CHECK FAIL' : 'B5 CHECK PASS'); process.exit(fails.length ? 1 : 0);
