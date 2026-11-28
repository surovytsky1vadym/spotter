// Team dashboard logic (moved out of dashboard.html so its CSP can forbid inline scripts).
import { computeAll, formatValue, statusText, summaryToCSV } from './metrics.js';
import { generateDemoEvents } from './demo-events.js';

const STORE_KEY = 'spotter.dashboard.v1';
const $ = (id) => document.getElementById(id);
const store = {
  read() { try { return JSON.parse(localStorage.getItem(STORE_KEY) || '{}') || {}; } catch { return {}; } },
  write(v) { try { localStorage.setItem(STORE_KEY, JSON.stringify(v)); } catch { /* storage blocked */ } },
  clear() { try { localStorage.removeItem(STORE_KEY); } catch { /* storage blocked */ } },
};

let realEvents = null;
let realSource = '';

// ---------- tiny DOM helper (textContent only; event props are user input) ----------
function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') node.className = v;
    else if (k === 'text') node.textContent = v;
    else node.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of children.flat()) if (c !== null && c !== undefined) node.append(c instanceof Node ? c : String(c));
  return node;
}
const svgEl = (tag, attrs = {}) => {
  const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
  return n;
};

const LABELS = {
  full_body: 'Фулбоді', upper_lower: 'Верх / низ', ppl: 'Push / Pull / Legs', bro_split: 'Спліт по м’язах',
  muscle: 'М’язова маса', strength: 'Сила', fat_loss: 'Схуднення', health: 'Здоров’я', endurance: 'Витривалість',
  beginner: 'Початківець', intermediate: 'Середній', advanced: 'Досвідчений',
  gym: 'Зал', home: 'Дім', outdoor: 'Вулиця',
  knee: 'Коліно', lower_back: 'Поперек', shoulder: 'Плече', elbow: 'Лікоть', wrist: 'Зап’ястя', neck: 'Шия', hip: 'Кульшовий суглоб',
  low: 'Низька', mid: 'Середня', high: 'Висока', bad: 'Погано', ok: 'Нормально', good: 'Добре',
  pain: 'Біль', busy: 'Тренажер зайнятий', no_equipment: 'Немає обладнання', dislike: 'Не подобається', energy: 'Енергія', sleep: 'Сон',
};
const label = (v) => LABELS[v] || String(v);

const fmtDate = (iso) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleString('uk-UA', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};
const fmtWeek = (w) => new Date(w + 'T00:00:00Z').toLocaleDateString('uk-UA', { day: '2-digit', month: '2-digit', timeZone: 'UTC' });
const num = (v, d = 2) => (v === null || v === undefined ? '' : v.toFixed(d).replace('.', ','));
const pct = (v) => (v === null || v === undefined ? '' : `${Math.round(v * 100)}%`);

function setStatus(text, isError = false) {
  const s = $('status');
  s.textContent = text;
  s.classList.toggle('error', isError);
}

// ---------- rendering ----------
function metricCard(c) {
  const state = c.notMeasured || c.pass === null ? 'none' : (c.pass ? 'pass' : 'fail');
  const icon = state === 'pass' ? '✓' : state === 'fail' ? '✕' : '–';
  const hasValue = !c.notMeasured && c.value !== null && c.value !== undefined;
  const frac = c.unit === 'ratio' && hasValue ? `${c.numerator} з ${c.denominator}` : null;
  return el('article', { class: 'card', 'aria-label': c.name },
    el('div', { class: 'name', text: c.name }),
    el('p', { class: 'title', text: c.title }),
    el('div', { class: hasValue ? 'value' : 'value empty', text: formatValue(c) }),
    el('span', { class: `pill ${state}` }, el('span', { 'aria-hidden': 'true', text: icon }), statusText(c)),
    el('div', { class: 'meta' },
      el('span', { text: `Ціль: ${c.targetText}` }),
      el('span', { text: `n = ${c.n ?? 0}` }),
      frac ? el('span', { text: frac }) : null),
    c.extra ? el('p', { class: 'extra', text: c.extra }) : null,
    el('details', { class: 'formula' },
      el('summary', {}, el('span', { class: 'q', 'aria-hidden': 'true', text: '?' }), 'Як рахується'),
      el('p', { text: c.formula })),
  );
}

function nsChart(series) {
  const box = $('ns-chart');
  box.replaceChildren();
  if (!series.length) { box.append(el('p', { class: 'empty', text: 'Поки немає тижнів з активними користувачами.' })); return; }
  const W = Math.max(300, Math.min(760, box.clientWidth || 640)), H = 240, padL = 28, padR = 60, padB = 28, padT = 20;
  const max = Math.max(2.4, ...series.map((s) => s.value)) * 1.1;
  const y = (v) => padT + (H - padT - padB) * (1 - v / max);
  const slot = (W - padL - padR) / series.length;
  const bw = Math.min(56, slot * 0.6);
  const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'North Star по тижнях; ціль 1,6' });
  for (const t of [0, 1, 2]) {
    svg.append(svgEl('line', { x1: padL, x2: W - padR, y1: y(t), y2: y(t), class: 'axis' }));
    const tx = svgEl('text', { x: padL - 8, y: y(t) + 4, 'text-anchor': 'end' }); tx.textContent = String(t); svg.append(tx);
  }
  series.forEach((s, i) => {
    const x = padL + slot * i + (slot - bw) / 2;
    const top = y(s.value);
    const h = Math.max(1, y(0) - top);
    // bar with rounded top only
    const r = Math.min(4, h, bw / 2);
    const d = `M${x},${y(0)} V${top + r} Q${x},${top} ${x + r},${top} H${x + bw - r} Q${x + bw},${top} ${x + bw},${top + r} V${y(0)} Z`;
    const bar = svgEl('path', { d, class: 'bar' });
    const tip = svgEl('title'); tip.textContent = `Тиждень з ${fmtWeek(s.week)}: ${num(s.value)} (${s.workouts} тренувань, ${s.activeUsers} активних)`;
    bar.append(tip); svg.append(bar);
    const v = svgEl('text', { x: x + bw / 2, y: top - 6, 'text-anchor': 'middle', class: 'val' }); v.textContent = num(s.value); svg.append(v);
    const lx = svgEl('text', { x: x + bw / 2, y: H - 8, 'text-anchor': 'middle' }); lx.textContent = fmtWeek(s.week); svg.append(lx);
  });
  svg.append(svgEl('line', { x1: padL, x2: W - padR + 4, y1: y(1.6), y2: y(1.6), class: 'target' }));
  const tl = svgEl('text', { x: W - padR + 8, y: y(1.6) + 4, 'text-anchor': 'start' }); tl.textContent = 'ціль 1,6'; svg.append(tl);
  box.append(svg);
}

function weeklyTable(weekly) {
  const weeks = new Set([...weekly.northStar, ...weekly.checkinRate, ...weekly.engagement].map((w) => w.week));
  const find = (arr, w) => arr.find((x) => x.week === w);
  const t = $('weekly');
  t.replaceChildren(el('thead', {}, el('tr', {},
    el('th', { scope: 'col', text: 'Тиждень з' }),
    el('th', { scope: 'col', class: 'num', text: 'North Star' }),
    el('th', { scope: 'col', class: 'num', text: 'Активні' }),
    el('th', { scope: 'col', class: 'num', text: 'Check-in rate' }),
    el('th', { scope: 'col', class: 'num', text: 'Чек-іни на активного' }))));
  const body = el('tbody');
  for (const w of [...weeks].sort()) {
    const ns = find(weekly.northStar, w), ci = find(weekly.checkinRate, w), e = find(weekly.engagement, w);
    body.append(el('tr', {},
      el('td', { text: fmtWeek(w) }),
      el('td', { class: 'num', text: ns ? num(ns.value) : '' }),
      el('td', { class: 'num', text: ns ? ns.activeUsers : '0' }),
      el('td', { class: 'num', text: ci ? `${pct(ci.value)} (${ci.num} з ${ci.den})` : '' }),
      el('td', { class: 'num', text: e ? num(e.value) : '' })));
  }
  if (!weeks.size) body.append(el('tr', {}, el('td', { colspan: 5, class: 'muted', text: 'Немає подій.' })));
  t.append(body);
}

function distPanel(title, items, note) {
  const total = items.reduce((s, x) => s + x.count, 0);
  const max = Math.max(1, ...items.map((x) => x.count));
  return el('section', { class: 'panel' },
    el('h3', { text: title }),
    note ? el('p', { class: 'extra', text: note, style: 'margin-bottom:8px' }) : null,
    items.length
      ? el('div', { class: 'bars' }, items.slice(0, 10).map((x) => el('div', { class: 'barrow', title: `${label(x.label)}: ${x.count} (${pct(x.count / total)})` },
          el('span', { class: 'lbl', text: label(x.label) }),
          el('span', { class: 'track', 'aria-hidden': 'true' }, el('span', { class: 'fill', style: `width:${(x.count / max) * 100}%;display:block` })),
          el('span', { class: 'cnt', text: x.count }))))
      : el('p', { class: 'muted', text: 'Немає даних.' }));
}

function renderResearch(r) {
  $('research').replaceChildren(
    distPanel('Вибір спліту', r.splitChosen, `Спліт не збігся з кількістю днів: ${r.splitNotFitting}`),
    distPanel('Зміна спліту в налаштуваннях', r.splitChanged),
    distPanel('Днів на тиждень', r.days, `Профілів: ${r.profiles}`),
    distPanel('Цілі', r.goals),
    distPanel('Рівень', r.levels),
    distPanel('Де тренуються', r.locations),
    distPanel('Травми й обмеження', r.injuries),
    distPanel('Енергія на чек-іні', r.energy),
    distPanel('Сон на чек-іні', r.sleep),
    distPanel('Чому скорочено підходи', r.reducedReasons, `Скорочено підходи: ${r.reduced.count} з ${r.reduced.total} чек-інів${r.reduced.value === null ? '' : ` (${pct(r.reduced.value)})`}`),
    distPanel('Біль у вправах (чек-ін)', r.pains),
    distPanel('Причини заміни (Quick Swap)', r.swapReasons, `Без альтернативи: ${r.swapNone}`),
  );
}

function renderUsers(users) {
  const t = $('users');
  t.replaceChildren(el('thead', {}, el('tr', {},
    el('th', { scope: 'col', text: 'UID' }),
    el('th', { scope: 'col', text: 'Нікнейм' }),
    el('th', { scope: 'col', text: 'Вперше' }),
    el('th', { scope: 'col', class: 'num', text: 'Збережено тренувань' }),
    el('th', { scope: 'col', text: 'Остання активність' }))));
  const body = el('tbody');
  for (const u of users) {
    body.append(el('tr', {},
      el('td', { text: u.uid }), el('td', { text: u.nickname || '' }), el('td', { text: fmtDate(u.firstSeen) }),
      el('td', { class: 'num', text: u.workoutsSaved }), el('td', { text: fmtDate(u.lastActive) })));
  }
  if (!users.length) body.append(el('tr', {}, el('td', { colspan: 5, class: 'muted', text: 'Немає користувачів.' })));
  t.append(body);
}

let lastCards = [];
function render() {
  const demo = $('demo').checked;
  $('demo-banner').hidden = !demo;
  const now = Date.now();
  const events = demo ? generateDemoEvents({ now }) : realEvents;
  if (!events) { $('out').hidden = true; return; }
  const inv = parseInt($('invitees').value, 10);
  const all = computeAll(events, { invitees: Number.isFinite(inv) ? inv : (demo ? 14 : null), now });
  lastCards = all.cards;
  const by = Object.fromEntries(all.cards.map((c) => [c.id, c]));
  $('out').hidden = false; // visible first, so the chart can measure its width
  $('ns-card').replaceChildren(metricCard(by.north_star));
  nsChart(all.weekly.northStar);
  $('inputs').replaceChildren(...['checkin_rate', 'memory_logging', 'second_workout'].map((id) => metricCard(by[id])));
  $('aarrr').replaceChildren(...['acquisition', 'activation', 'retention_w4', 'referral', 'revenue'].map((id) => metricCard(by[id])));
  $('heart').replaceChildren(...['happiness', 'engagement', 'adoption', 'task_success'].map((id) => metricCard(by[id])));
  weeklyTable(all.weekly);
  renderResearch(all.research);
  renderUsers(all.users);
  const src = demo ? 'демо-дані' : realSource;
  setStatus(`Подій: ${all.events.length}. Користувачів: ${all.users.length}. Джерело: ${src}. Пораховано ${fmtDate(new Date(now).toISOString())}.`);
}

// ---------- data loading ----------
function extractEvents(data) {
  if (Array.isArray(data)) return data;
  if (data && typeof data === 'object') {
    if (Array.isArray(data.events)) return data.events;
    for (const v of Object.values(data)) {
      if (Array.isArray(v) && v.length && v.every((x) => x && typeof x === 'object' && 'uid' in x && 'type' in x)) return v;
    }
  }
  return null;
}

function saveSettings() {
  if (!$('remember').checked) return;
  store.write({ endpoint: $('endpoint').value.trim(), key: $('teamkey').value, invitees: $('invitees').value });
}

async function loadFromEndpoint() {
  const endpoint = $('endpoint').value.trim();
  const key = $('teamkey').value;
  let url;
  try { url = new URL(endpoint); } catch { setStatus('Перевірте адресу: це має бути посилання на веб-застосунок Apps Script.', true); return; }
  if (url.protocol !== 'https:') { setStatus('Адреса має починатися з https://', true); return; }
  if (!key) { setStatus('Введіть ключ команди.', true); return; }
  url.searchParams.set('action', 'events');
  url.searchParams.set('key', key);
  $('load').disabled = true;
  setStatus('Завантажую події…');
  try {
    const res = await fetch(url.toString(), { method: 'GET', credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer' });
    const data = await res.json();
    if (data && data.ok === false) {
      const msg = { unauthorized: 'Ключ не підходить.', team_key_not_set: 'У скрипті не задано TEAM_KEY. Див. SETUP.md.' }[data.error] || `Сервер відповів помилкою: ${data.error}`;
      setStatus(msg, true);
      return;
    }
    const events = extractEvents(data);
    if (!events) { setStatus('Відповідь не схожа на список подій.', true); return; }
    realEvents = events;
    realSource = 'Google Sheet';
    saveSettings();
    $('demo').checked = false;
    render();
  } catch (err) {
    setStatus('Не вдалося завантажити. Перевірте адресу, доступ «Anyone» у розгортанні та інтернет.', true);
  } finally {
    $('load').disabled = false;
  }
}

$('load').addEventListener('click', loadFromEndpoint);
$('src-form').addEventListener('submit', (e) => { e.preventDefault(); loadFromEndpoint(); });

$('import').addEventListener('change', async (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  if (file.size > 20 * 1024 * 1024) { setStatus('Файл завеликий (більше 20 МБ).', true); return; }
  try {
    const events = extractEvents(JSON.parse(await file.text()));
    if (!events) { setStatus('У файлі не знайдено подій.', true); return; }
    realEvents = events;
    realSource = `файл ${file.name}`;
    $('demo').checked = false;
    render();
  } catch {
    setStatus('Не вдалося прочитати JSON.', true);
  } finally {
    e.target.value = '';
  }
});

$('forget').addEventListener('click', () => {
  store.clear();
  $('teamkey').value = '';
  $('endpoint').value = '';
  setStatus('Адресу й ключ видалено з цього браузера.');
});

$('remember').addEventListener('change', () => { if (!$('remember').checked) store.clear(); else saveSettings(); });
$('invitees').addEventListener('change', () => { saveSettings(); render(); });
$('demo').addEventListener('change', () => {
  if (!$('demo').checked && !realEvents) { $('out').hidden = true; $('demo-banner').hidden = true; setStatus('Демо вимкнено. Реальних даних ще немає.'); return; }
  render();
});

$('csv').addEventListener('click', () => {
  if (!lastCards.length) return;
  const demo = $('demo').checked;
  const csv = (demo ? '# SYNTHETIC DEMO DATA, NOT REAL\n' : '') + summaryToCSV(lastCards);
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
  const a = el('a', { href: URL.createObjectURL(blob), download: `spotter-metrics-${new Date().toISOString().slice(0, 10)}${demo ? '-demo' : ''}.csv` });
  document.body.append(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 0);
});

// restore remembered settings
const saved = store.read();
if (saved.endpoint) $('endpoint').value = saved.endpoint;
if (saved.key) $('teamkey').value = saved.key;
if (saved.invitees) $('invitees').value = saved.invitees;
if (saved.endpoint || saved.key) $('remember').checked = true; // remembering is opt-in (shared github.io origin)
