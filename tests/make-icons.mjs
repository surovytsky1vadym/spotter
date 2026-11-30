// Brand icons ("The Spot": heavy italic S with a bar cut through its spine and a dot above the top terminal).
// Renders app/icons/*.svg and *.png from one glyph. Usage: node tests/make-icons.mjs
// The S outline is Sofia Sans Extra Condensed 900 italic (OFL), flattened to a path so the icon needs no font.
import { webkit } from 'playwright';
import { writeFileSync } from 'node:fs';
const dir = new URL('../app/icons/', import.meta.url).pathname;
const GLYPH = 'M183.6 -6Q83.4 -6 42.3 46.7Q1.3 99.5 22.1 195.4Q25.1 209.3 36 209.3H151Q164.9 209.3 162.9 195.4Q156.5 159.1 163.6 139.5Q170.7 119.9 192.1 119.9Q213.1 119.9 223.8 134.5Q234.6 149.1 234.6 178.3Q234.6 198.3 226.3 215.8Q218 233.3 198.6 252.4L127.7 321.8Q93.7 355.9 79 391.5Q64.4 427.2 64.4 477.4Q64.4 564 113.9 612.5Q163.4 661 252.3 661Q349 661 391.4 610Q433.8 559.1 416.3 464.9Q413.1 450.5 402.1 450.5H283.9Q269.5 450.5 272.1 464.9Q278.8 498.8 272.1 517Q265.5 535.1 245.8 535.1Q228.5 535.1 219.9 523.3Q211.3 511.5 211.3 489.8Q211.3 468.4 218.7 453.4Q226.1 438.3 243.5 420.8L320.5 346.1Q352.9 314.5 367.6 281.3Q382.4 248 382.4 196.1Q382.4 101.3 329.4 47.7Q276.5 -6 183.6 -6Z';
// Geometry on a 1024 canvas. Glyph: 573px tall (56%), optically 2% right; bar 72px; dot = bar x 1.6.
const S = 0.86, CX = 530, CY = 583, BAR = 72, DOT = Math.round(BAR * 1.6);
const tx = CX - 218 * S, ty = CY + 327.5 * S;
const gl = `<path transform="translate(${tx.toFixed(1)} ${ty.toFixed(1)}) scale(${S} ${-S})" d="${GLYPH}"/>`;
const cut = `<rect x="${(CX - 218 * S - 14).toFixed(1)}" y="${CY - BAR / 2}" width="${(406 * S + 28).toFixed(1)}" height="${BAR}" fill="#000"/>`;
const dot = (fill) => `<circle cx="668" cy="${(CY - 286 - DOT / 2 - 26).toFixed(1)}" r="${DOT / 2}" fill="${fill}"/>`;
const mark = (fill, { withDot = true } = {}) => `<defs><mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1024"><rect width="1024" height="1024" fill="#fff"/>${cut}</mask></defs>` +
  `<g mask="url(#m)" fill="${fill}">${gl}</g>${withDot ? dot(fill) : ''}`;
const grad = '<linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FF8A3D"/><stop offset="1" stop-color="#FF5A1F"/></linearGradient>';
const tile = (bg = '#0A0A0B', glow = '#1A1210') => `<rect width="1024" height="1024" fill="${bg}"/><rect width="1024" height="1024" fill="url(#r)"/>` +
  `<radialGradient id="r" cx="0" cy="0" r="1.1" fx="0" fy="0"><stop offset="0" stop-color="${glow}" stop-opacity=".3"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/></radialGradient>`;
const wrap = (inner, vb = '0 0 1024 1024') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}">${inner}</svg>\n`;
const scaleAround = (k, inner) => `<g transform="translate(512 512) scale(${k}) translate(-512 -512)">${inner}</g>`;

const files = {
  // full-bleed square, no baked radius: the OS rounds it
  'icon.svg': wrap(`${grad}${tile()}${mark('url(#g)')}`),
  // maskable: glyph + dot inside the central 72% safe zone
  'icon-maskable.svg': wrap(`${grad}${tile()}${scaleAround(0.9, mark('url(#g)'))}`),
  // monochrome (iOS 18 tinted / Android themed): one white path on transparent
  'icon-mono.svg': wrap(mark('#FFFFFF')),
  // light alt
  'icon-light.svg': wrap(`${grad}<rect width="1024" height="1024" fill="#F4F3F1"/>${mark('url(#g)')}`),
  // favicon: S + bar only, bigger, no dot
  'favicon.svg': wrap(`${grad}<rect width="1024" height="1024" rx="224" fill="#0A0A0B"/>${scaleAround(1.28, mark('url(#g)', { withDot: false }))}`),
};
for (const [n, s] of Object.entries(files)) writeFileSync(dir + n, s);

const b = await webkit.launch();
const p = await b.newPage();
const shot = async (src, size, out, transparent = false) => {
  await p.setViewportSize({ width: size, height: size });
  await p.setContent(`<html><body style="margin:0;background:transparent"><img src="data:image/svg+xml;base64,${Buffer.from(files[src]).toString('base64')}" width="${size}" height="${size}" style="display:block"></body></html>`);
  await p.screenshot({ path: dir + out, omitBackground: transparent });
};
await shot('icon.svg', 192, 'icon-192.png');
await shot('icon.svg', 512, 'icon-512.png');
await shot('icon.svg', 1024, 'icon-1024.png');
await shot('icon.svg', 180, 'apple-touch-icon.png');
await shot('icon-maskable.svg', 512, 'icon-maskable-512.png');
await shot('icon-mono.svg', 512, 'icon-mono-512.png', true);
await shot('favicon.svg', 32, 'favicon-32.png');
await b.close();
console.log('icons ok');
