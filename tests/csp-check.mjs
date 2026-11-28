import { webkit, devices } from 'playwright';
const b = await webkit.launch(); const c = await b.newContext(devices['iPhone 15']); const p = await c.newPage();
const errs = []; p.on('console', m => m.type() === 'error' && errs.push(p.url() + ' ' + m.text())); p.on('pageerror', e => errs.push('pageerror ' + e.message));
await p.goto('http://127.0.0.1:8765/'); await p.waitForTimeout(800);
await p.locator('.link-btn').click(); await p.waitForTimeout(500);
await p.goto('http://127.0.0.1:8765/dashboard.html'); await p.waitForTimeout(800);
console.log(errs.join('\n') || 'clean'); await b.close();
