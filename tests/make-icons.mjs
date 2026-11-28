import { webkit } from 'playwright';
import { readFileSync } from 'node:fs';
const dir = new URL('../app/icons/', import.meta.url).pathname;
const svgSrc = readFileSync(dir + 'icon.svg', 'utf8');
const b = await webkit.launch();
const p = await b.newPage();
const shot = async (size, file, { pad = 0, bg = 'transparent', square = false } = {}) => {
  await p.setViewportSize({ width: size, height: size });
  let svg = svgSrc;
  if (square) svg = svg.replace('rx="112"', 'rx="0"');
  await p.setContent(`<html><body style="margin:0;background:${bg}"><div style="width:${size}px;height:${size}px;display:grid;place-items:center;background:${square ? '#2350D8' : bg}"><div style="width:${size - pad * 2}px;height:${size - pad * 2}px">${svg.replace('<svg ', '<svg width="100%" height="100%" ')}</div></div></body></html>`);
  await p.screenshot({ path: dir + file, omitBackground: !square });
};
await shot(192, 'icon-192.png');
await shot(512, 'icon-512.png');
await shot(180, 'apple-touch-icon.png', { square: true });
await shot(512, 'icon-maskable-512.png', { square: true, pad: 60 });
await b.close();
console.log('icons ok');
