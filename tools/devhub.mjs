// Builds the private team dev hub (one HTML page) from the repo docs + git state.
// Output lives OUTSIDE the repo (the repo and Pages are public): ~/spotter-devhub/index.html
// Run at the end of every batch: `node tools/devhub.mjs`, then republish the artifact (URL in NEXT.md).
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(homedir(), 'spotter-devhub', 'index.html');
const read = p => existsSync(join(ROOT, p)) ? readFileSync(join(ROOT, p), 'utf8') : `_${p} not found_`;
const git = c => { try { return execSync(`git ${c}`, { cwd: ROOT, encoding: 'utf8' }).trim(); } catch { return ''; } };

const tabs = [
  { id: 'queue', label: 'Work queue', src: 'NEXT.md' },
  { id: 'spec', label: 'Spec', src: 'docs/spec-1page.md' },
  { id: 'contract', label: 'Contract', src: 'CONTRACT.md' },
  { id: 'tests', label: 'Test results', src: 'docs/test-results.md' },
  { id: 'testers', label: 'Tester guide', src: 'docs/tester-guide.md' },
];
const commands = `## Run locally
\`\`\`sh
cd app && python3 -m http.server 8765 --bind 127.0.0.1   # app at http://127.0.0.1:8765
\`\`\`

## Tests
\`\`\`sh
node tests/acceptance.mjs                               # all 22 A4 ACs × 3 viewports, in parallel (~9 min)
node tests/acceptance.mjs --only S3 --viewport ip15     # quick filtered run (prefix match, comma lists)
node --test tests/progress.test.mjs tests/dashboard-metrics.test.mjs
node tests/library-check.mjs
node tests/v2-shots.mjs ; node tests/v2-b-shots.mjs --quick   # screenshots
\`\`\`
Filtered runs write \`docs/test-results-partial.md\`; only the full run rewrites \`docs/test-results.md\`.

## Rules
- A4 spec messages stay word for word (list in DESIGN.md). Never weaken a test.
- UI copy Ukrainian, ти-voice, gender-neutral; exercise, muscle, split and equipment names in English.
- Push to \`main\` redeploys GitHub Pages. No AI attribution lines in commits.
- Design brief: DESIGN.md · component API: PROGRESS.md · round-2 critique: docs/critique-v2.md (in the repo).

## Layout
\`app/\` PWA (vanilla ES modules, no build) · \`app/dashboard.html\` team metrics · \`backend/\` Apps Script · \`tests/\` Playwright WebKit · \`docs/\` specs and reviews · \`tools/\` this hub.`;

const commits = git('log -15 --pretty=format:%h%x09%ad%x09%s --date=format:%Y-%m-%d\\ %H:%M')
  .split('\n').filter(Boolean).map(l => { const [h, d, ...s] = l.split('\t'); return { h, d, s: s.join('\t') }; });
const head = git('rev-parse --short HEAD');
const dirty = git('status --porcelain') ? ' (+ uncommitted changes)' : '';
const testMd = read('docs/test-results.md');
const verdict = (testMd.match(/\*\*(\d+\/\d+) PASS\*\*/) || [])[1] || '?';
const next = read('NEXT.md');
const queueOpen = (next.match(/^- \[ \] (Batch \d+)/gm) || []).map(s => s.slice(6));
const queueDone = (next.match(/^- \[x\] (Batch \d+)/gm) || []).length;

const data = {
  built: new Date().toISOString().slice(0, 16).replace('T', ' '),
  head: head + dirty, verdict, queueDone, nextBatch: queueOpen[0] || 'none', openCount: queueOpen.length,
  commits, tabs: [{ id: 'start', label: 'Start here', md: commands }, ...tabs.map(t => ({ ...t, md: read(t.src) }))],
};
const json = JSON.stringify(data).replace(/</g, '\\u003c');

const html = `<title>Spotter Dev Hub</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;600;700&family=Sofia+Sans+Extra+Condensed:ital,wght@1,800&family=JetBrains+Mono:wght@400;600&display=swap">
<style>
/* Layout: one column; status strip of four facts, tab row, rendered doc, commit log. Ember accent = the app's. */
:root{--bg:#F6F4F1;--surface:#FFFFFF;--line:#E4DFD8;--fg:#17140F;--fg-2:#6B6359;--accent:#C93C08;--accent-soft:rgba(201,60,8,.10);--ok:#1E7A46;
--f-display:'Sofia Sans Extra Condensed','Arial Narrow',sans-serif;--f-ui:Manrope,system-ui,sans-serif;--f-mono:'JetBrains Mono',ui-monospace,Menlo,monospace}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--bg:#0C0B0A;--surface:#161412;--line:#2A2622;--fg:#F2EEE8;--fg-2:#A39A8F;--accent:#FF6A2B;--accent-soft:rgba(255,106,43,.14);--ok:#4CC27E;color-scheme:dark}}
:root[data-theme="dark"]{--bg:#0C0B0A;--surface:#161412;--line:#2A2622;--fg:#F2EEE8;--fg-2:#A39A8F;--accent:#FF6A2B;--accent-soft:rgba(255,106,43,.14);--ok:#4CC27E;color-scheme:dark}
body{background:var(--bg);color:var(--fg);font:15px/1.6 var(--f-ui)}
.wrap{max-width:880px;margin:0 auto;padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px));padding-block:32px 64px;display:grid;gap:24px}
header h1{font:italic 800 52px/0.95 var(--f-display);text-transform:uppercase;letter-spacing:.01em;margin:0;text-wrap:balance}
header h1 span{color:var(--accent)}
header p{margin:6px 0 0;color:var(--fg-2)}
.facts{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:1px;background:var(--line);border:1px solid var(--line);border-radius:14px;overflow:hidden}
.fact{background:var(--surface);padding:12px 14px;min-width:0}
.fact b{display:block;font:600 12px/1.3 var(--f-ui);color:var(--fg-2);letter-spacing:.04em;text-transform:uppercase}
.fact span{font:600 17px/1.4 var(--f-mono);font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.fact .ok{color:var(--ok)}
@media (max-width:560px){.facts{grid-template-columns:repeat(2,minmax(0,1fr))}header h1{font-size:40px}}
nav{display:flex;flex-wrap:wrap;gap:6px}
nav button{font:600 14px var(--f-ui);color:var(--fg-2);background:transparent;border:1px solid var(--line);border-radius:999px;padding:6px 14px;cursor:pointer}
nav button[aria-selected="true"]{color:var(--accent);background:var(--accent-soft);border-color:transparent}
nav button:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.doc{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:8px 22px 20px;min-width:0}
.doc h1,.doc h2,.doc h3{line-height:1.25;text-wrap:balance}.doc h1{font-size:24px}.doc h2{font-size:19px;margin-top:28px}.doc h3{font-size:16px}
.doc a{color:var(--accent)}
.doc code{font:13px var(--f-mono);background:var(--accent-soft);padding:1px 5px;border-radius:5px;overflow-wrap:anywhere}
.doc pre{background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:12px 14px;overflow-x:auto}
.doc pre code{background:none;padding:0;overflow-wrap:normal}
.doc .t{overflow-x:auto}.doc table{border-collapse:collapse;font-size:13.5px;min-width:100%}
.doc th,.doc td{border-bottom:1px solid var(--line);padding:6px 8px;text-align:left;vertical-align:top}
.doc li{margin:3px 0}.doc input[type=checkbox]{accent-color:var(--accent)}
.log h2{font:italic 800 26px var(--f-display);text-transform:uppercase;margin:0 0 8px}
.log ol{list-style:none;margin:0;padding:0;border-top:1px solid var(--line)}
.log li{display:grid;grid-template-columns:72px 128px 1fr;gap:10px;padding:7px 0;border-bottom:1px solid var(--line);font-size:14px}
.log li code{font:13px var(--f-mono);color:var(--accent)}.log li time{font:13px var(--f-mono);color:var(--fg-2)}
.log li span{min-width:0;overflow-wrap:anywhere}
@media (max-width:560px){.log li{grid-template-columns:64px 1fr}.log li time{display:none}}
</style>
<div class="wrap">
  <header><h1>Spotter <span>dev hub</span></h1><p>Team 6 · for developers only. Rebuilt from the repo after every batch.</p></header>
  <section class="facts" id="facts"></section>
  <nav id="tabs" role="tablist"></nav>
  <article class="doc" id="doc" role="tabpanel"></article>
  <section class="log"><h2>Recent commits</h2><ol id="log"></ol></section>
</div>
<script src="https://cdnjs.cloudflare.com/ajax/libs/marked/12.0.2/marked.min.js"></script>
<script>
const D = ${json};
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
document.getElementById('facts').innerHTML = [
  ['Acceptance', '<span class="ok">' + esc(D.verdict) + '</span>'], ['Next', esc(D.nextBatch)],
  ['Batches', D.queueDone + ' done · ' + D.openCount + ' open'], ['Build', esc(D.head) + '<br>' + esc(D.built) + ' UTC'],
].map(([k, v]) => '<div class="fact"><b>' + k + '</b><span>' + v + '</span></div>').join('');
document.getElementById('log').innerHTML = D.commits.map(c =>
  '<li><code>' + esc(c.h) + '</code><time>' + esc(c.d) + '</time><span>' + esc(c.s) + '</span></li>').join('');
const tabsEl = document.getElementById('tabs'), doc = document.getElementById('doc');
const render = md => {
  const html = window.marked ? marked.parse(md, { gfm: true }) : '<pre>' + esc(md) + '</pre>';
  doc.innerHTML = html.replace(/<table>/g, '<div class="t"><table>').replace(/<\\/table>/g, '</table></div>');
};
function show(id) {
  const t = D.tabs.find(t => t.id === id) || D.tabs[0];
  [...tabsEl.children].forEach(b => b.setAttribute('aria-selected', b.dataset.id === t.id));
  render(t.md);
  try { localStorage.setItem('hub.tab', t.id); } catch {}
}
tabsEl.innerHTML = D.tabs.map(t => '<button role="tab" id="tab-' + t.id + '" data-id="' + t.id + '">' + esc(t.label) + '</button>').join('');
tabsEl.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { show(b.dataset.id); history.replaceState(null, '', '#' + b.dataset.id); } });
let first = location.hash.slice(1);
if (!D.tabs.some(t => t.id === first)) { try { first = localStorage.getItem('hub.tab') || ''; } catch { first = ''; } }
show(first);
</script>
`;
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, html);
console.log('dev hub written:', OUT);
