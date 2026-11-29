// Renders the body map (front + back, 2 sizes, dark + light) to shots/bodymap-*.png.
// Usage: node tests/bodymap-build.mjs && node tests/bodymap-harness.mjs
import { webkit } from 'playwright';
import { VIEWBOX, BODY } from '../app/js/ui/bodymap-paths.js';

const out = new URL('../shots/', import.meta.url).pathname;
const HEAT = { chest: 1, triceps: 0.6, quads: 0.3 };
const ACCENT = '#FF5A1F';
const THEMES = {
  dark: { bg: '#0A0A0B', sil: '#1E1E22', base: 'rgba(255,255,255,.10)', other: 'rgba(255,255,255,.045)', text: '#A1A1AA' },
  light: { bg: '#F4F3F1', sil: '#E2E0DC', base: 'rgba(10,10,11,.10)', other: 'rgba(10,10,11,.04)', text: '#52525B' },
};

function svg(view, h, t) {
  const v = BODY[view];
  const p = (d, fill, op = 1) => `<path d="${d}" fill="${fill}" fill-opacity="${op}"/>`;
  let s = `<svg viewBox="${VIEWBOX}" height="${h}" width="${h * 200 / 420}" xmlns="http://www.w3.org/2000/svg">`;
  s += `<path d="${v.outline}" fill="${t.sil}"/>`;
  s += `<g stroke="${t.bg}" stroke-width="1.2" stroke-linejoin="round">`;
  for (const d of v.other) s += p(d, t.other);
  for (const [k, ds] of Object.entries(v.muscles)) {
    const heat = HEAT[k] || 0;
    for (const d of ds) s += heat ? p(d, ACCENT, 0.25 + 0.75 * heat) : p(d, t.base);
  }
  return s + '</g></svg>';
}
function page(t, sizes) {
  const cells = sizes.map(h => ['front', 'back'].map(v => `<figure>${svg(v, h, t)}<figcaption>${v} · ${h}px</figcaption></figure>`).join('')).join('');
  return `<!doctype html><html><body style="margin:0;background:${t.bg};font:12px -apple-system,sans-serif;color:${t.text}">
  <div style="display:flex;gap:28px;align-items:flex-end;padding:24px">${cells}</div>
  <style>figure{margin:0;text-align:center}figcaption{margin-top:8px}</style></body></html>`;
}

const b = await webkit.launch();
for (const [name, t] of Object.entries(THEMES)) {
  const ctx = await b.newContext({ deviceScaleFactor: 2, viewport: { width: 760, height: 420 } });
  const pg = await ctx.newPage();
  await pg.setContent(page(t, [320, 140]));
  await pg.screenshot({ path: `${out}bodymap-${name}.png`, fullPage: true });
  // close-up for detail review
  await pg.setContent(page(t, [820]).replace('display:flex', 'display:flex;width:900px'));
  await pg.setViewportSize({ width: 900, height: 900 });
  await pg.screenshot({ path: `${out}bodymap-${name}-zoom.png`, fullPage: true });
  await ctx.close();
}
await b.close();
console.log('ok');
