import { webkit } from 'playwright';
const b = await webkit.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
await p.goto('http://127.0.0.1:8765/dashboard.html'); await p.waitForTimeout(600);
await p.getByText(/Демо-дані/).first().click(); await p.waitForTimeout(800);
await p.screenshot({ path: 'shots/dashboard-demo.png', fullPage: true });
await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(300);
await p.screenshot({ path: 'shots/dashboard-phone.png' });
console.log(errs.join('\n') || 'clean'); await b.close();
