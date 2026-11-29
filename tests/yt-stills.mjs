// Regenerates the YouTube still manifest used by app/js/views/library.js (ytImg):
// which Shorts have a vertical oardefault.jpg and which lack maxresdefault.jpg.
// Usage: node tests/yt-stills.mjs  → prints the two JS lines to paste.
import { EXERCISES } from '../app/js/data/exercises.js';
const ok = async url => (await fetch(url, { method: 'HEAD' })).status === 200;
const oar = [], noMax = [];
for (const e of EXERCISES) {
  if (!e.video) continue;
  if (await ok(`https://i.ytimg.com/vi/${e.video}/oardefault.jpg`)) oar.push(e.video);
  if (!(await ok(`https://i.ytimg.com/vi/${e.video}/maxresdefault.jpg`))) noMax.push(e.video);
}
console.log(`const YT_OAR = new Set(${JSON.stringify(oar)});`);
console.log(`const YT_NO_MAX = new Set(${JSON.stringify(noMax)});`);
