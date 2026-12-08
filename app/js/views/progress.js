// Progress tab: Overview (stats, volume, calendar, muscles, PRs, exercises) and Activity (workout feed).
import { h } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { load } from '../core/state.js';
import { go } from '../core/router.js';
import { track } from '../core/events.js';
import { fmtKg, plural, fmtDate, fmtVolume, volParts } from '../core/format.js';
import { MUSCLE, MUSCLE_FAMILY } from '../data/labels.js';
import { exById } from '../domain/plan.js';
import { weekSummary, streak, prs, records, weeklyVolume, activityDays, muscleSets, exerciseIndex, totals, weekStart, weekOverWeek } from '../domain/progress.js';
import { secondaryOf } from '../domain/recovery.js';
import { barChart, heatmap, sparkline, countUp, fmtNum } from '../ui/charts.js';
import { bodyMap, heatLegend } from '../ui/bodymap.js';
import { segmented } from '../ui/components.js';
import { activityCard, largeTitle } from './history.js';
import { button, term, photoFor } from '../ui/components.js';
import { exTile } from './library.js';

const ACCENT = '#FF5A1F';
let lastTab = 'overview';

const sec = (title, kids, { action, cls = '' } = {}) => h('section', { class: `b-sec ${cls}` },
  h('div', { class: 'b-sec-head' }, h('h2', { class: 'b-h2' }, title), action || null), kids);

// What the tab will show and when (Batch 19): three concrete steps instead of one vague promise.
const SOON = [
  ['Після першого тренування', 'час, обсяг (скільки кілограмів ти підняв разом) і перші рекорди: з них стартує твоя історія'],
  ['Після 2–3 тренувань', 'графік по кожній вправі й підказка, що додати наступного разу'],
  ['Через 2–3 тижні', 'тижневий обсяг, серія тренувань і карта м’язів: що навантажено, а що забуто'],
];
function emptyState() {
  const p = photoFor('empty');
  const img = h('img', { src: p.src, alt: '', class: 'b-photo', decoding: 'async' });
  img.style.objectPosition = p.pos;
  return h('div', { class: 'b-emptywrap' },
    h('div', { class: 'b-emptyhero' }, img, h('span', { class: 'b-hero-scrim' }),
      h('div', { class: 'b-emptyhero-text' },
        h('p', { class: 'b-display sm' }, 'Тут буде твій прогрес'),
        h('p', { class: 'b-emptyhero-sub' }, 'Поки тут порожньо, бо ти ще не тренувався. Ось що й коли з’явиться.'),
        button('Почати тренування', { onClick: () => go('#/checkin') }))),
    h('ol', { class: 'b-card b-soon' }, SOON.map(([when, what]) => h('li', {}, h('span', { class: 'b-soon-when' }, when), h('span', { class: 'b-soon-what' }, what)))));
}

function heroStats(s) {
  const w = weekSummary(s);
  const { prev } = weekOverWeek(s);
  const st = streak(s);
  const t = totals(s);
  // A fresh week must not open on a "0 кг" hero: show last week's volume until the first workout of this one.
  const lastWk = w.volume === 0 ? weeklyVolume(s, 2)[0] : null;
  const showLast = !!(lastWk && lastWk.value > 0);
  const heroVol = showLast ? lastWk.value : w.volume;
  const big = h('span', { class: 'num' });
  countUp(big, heroVol, { format: n => volParts(n)[0] });
  const mini = (label, value, of) => {
    const el = h('span', { class: 'num' });
    countUp(el, value, { format: n => String(Math.round(n)) });
    return h('div', { class: 'b-mini' }, h('span', { class: 'b-mini-v' }, el, of != null && h('span', { class: 'b-mini-of' }, `/${of}`)), h('span', { class: 'b-mini-l' }, label));
  };
  return h('div', { class: 'b-herostats' },
    h('div', { class: 'b-herostats-top' },
      h('div', {},
        h('p', { class: 'b-kicker' }, term('Обсяг', 'volume'), showLast ? ' минулого тижня' : ' цього тижня'),
        h('p', { class: 'b-bignum' }, big, h('span', { class: 'b-bignum-u' }, volParts(heroVol)[1])),
        // Honest comparison: same point of last week. A drop mid-week isn't a verdict, so show the reference instead.
        prev > 0 && !showLast && h('div', { class: 'b-delta-wrap' },
          h('p', { class: 'b-delta ' + (w.volume >= prev ? 'up' : 'down'), 'aria-label': `${w.volume >= prev ? 'Більше' : 'Менше'} на ${fmtVolume(Math.abs(w.volume - prev))} ніж минулого тижня на цей час` },
            h('span', { 'aria-hidden': 'true' }, w.volume >= prev ? '↑' : '↓'), ' ', fmtVolume(Math.abs(w.volume - prev))),
          h('p', { class: 'b-delta-sub' }, 'від минулого тижня на цей час'))),
      st.weeks > 0 && h('div', { class: 'b-streak', 'aria-label': `${st.weeks} ${plural(st.weeks, ['тиждень', 'тижні', 'тижнів'])} поспіль` },
        icon('flame', 22), h('span', { class: 'b-streak-n num' }, String(st.weeks)), h('span', { class: 'b-streak-l' }, plural(st.weeks, ['тиждень', 'тижні', 'тижнів'])))),
    h('div', { class: 'b-minis' },
      mini('тренування', w.workouts, w.workoutsTarget),
      mini(plural(w.sets, ['підхід', 'підходи', 'підходів']), w.sets),
      mini(plural(w.minutes, ['хвилина', 'хвилини', 'хвилин']), w.minutes)));
}

function musclesCard(s) {
  const sets = muscleSets(s, { days: 7, secondaryOf });
  const max = Math.max(1, ...Object.values(sets));
  const heat = Object.fromEntries(Object.entries(sets).map(([m, v]) => [m, Math.min(1, 0.2 + 0.8 * v / Math.max(max, 10))]));
  const top = Object.entries(sets).sort((a, b) => b[1] - a[1]);
  const fresh = Object.keys(MUSCLE).filter(m => !sets[m]);
  return h('div', { class: 'b-card b-muscles' },
    h('div', { class: 'b-muscles-map' }, bodyMap({ heat, view: 'both', size: 168 })),
    heatLegend('Менше', 'Більше підходів'),
    top.length ? h('ul', { class: 'b-mlist' }, top.slice(0, 6).map(([m, v]) => h('li', {},
      h('span', { class: 'b-mlist-name' }, h('i', { class: `b-dot c-${MUSCLE_FAMILY[m] || 'full'}` }), MUSCLE[m] || m),
      h('span', { class: 'b-mlist-bar', 'aria-hidden': 'true' }, h('i', { class: `b-mlist-fill c-${MUSCLE_FAMILY[m] || 'full'}`, style: { width: `${Math.round(v / max * 100)}%` } })),
      h('span', { class: 'b-mlist-v num' }, `${fmtNum(v)}`)))) : null,
    fresh.length > 0 && top.length > 0 && h('p', { class: 'b-muscles-note' }, `Цього тижня не тренувались: ${fresh.map(m => MUSCLE[m]).join(', ')}.`));
}

function prList(s) {
  const list = records(s).slice(0, 5);   // the same records as «Рекорди» in a workout's detail (first attempts are not records)
  if (!list.length) return null;
  return h('ol', { class: 'b-card b-list' }, list.map((p, i) => {
    const e = exById(p.id);
    return h('li', {}, h('a', { class: 'b-row', href: `#/exercise/${p.id}`, onclick: ev => { ev.preventDefault(); go(`#/exercise/${p.id}`); } },
      h('span', { class: 'b-medal' + (i === 0 ? ' gold' : '') }, icon('trophy', 18)),
      h('span', { class: 'b-row-main' },
        h('span', { class: 'b-row-title' }, e?.name || p.name),
        h('span', { class: 'b-row-sub' }, `${fmtDate(p.weight.date)}${p.e1rm ? `, максимум на 1 повтор ≈ ${fmtKg(Math.round(p.e1rm.value))} кг` : ''}`)),
      h('span', { class: 'b-row-val' }, h('b', { class: 'num' }, fmtKg(p.weight.w)), h('small', {}, `кг × ${p.weight.r}`))));
  }));
}

function exerciseList(s) {
  const all = exerciseIndex(s);
  if (!all.length) return null;
  const list = all.slice(0, 6);
  const more = all.length > list.length && h('button', { type: 'button', class: 'b-row b-row-btn b-more', onclick: () => {
    box.replaceChildren(...all.map(rowOf)); more.remove();
  } }, h('span', { class: 'b-row-main' }, h('span', { class: 'b-row-title accent' }, `Показати всі ${all.length}`)), icon('chevronDown', 16));
  const box = h('ol', { class: 'b-list' });
  const rowOf = x => {
    const e = exById(x.id);
    const d = x.delta;
    return h('li', {}, h('a', { class: 'b-row', href: `#/exercise/${x.id}`, onclick: ev => { ev.preventDefault(); go(`#/exercise/${x.id}`); } },
      e ? exTile(e, 48) : null,
      h('span', { class: 'b-row-main' },
        h('span', { class: 'b-row-title' }, e?.name || x.name),
        h('span', { class: 'b-row-sub' }, `${x.sessions} ${plural(x.sessions, ['раз', 'рази', 'разів'])}`,
          d !== 0 && h('span', { class: 'b-row-delta' + (d > 0 ? ' up' : ' down') }, `${d > 0 ? '+' : '−'}${fmtKg(Math.abs(d))} кг`))),
      sparkline(x.tops, { color: ACCENT, width: 56, height: 24 }),
      h('span', { class: 'b-row-val' }, h('b', { class: 'num' }, x.last > 0 ? fmtKg(x.last) : '—'), h('small', {}, x.last > 0 ? 'кг' : '')),
      icon('chevron', 16)));
  };
  box.append(...list.map(rowOf));
  return h('div', { class: 'b-card b-list' }, box, more || null);
}

function overview(s) {
  if (!(s.history || []).length) return [emptyState()];
  const vol = weeklyVolume(s, 8);
  const days = activityDays(s, 12);
  const active = days.filter(d => d.value > 0).length;
  const avg = vol.filter(v => !v.current && v.value > 0);
  const mean = avg.length ? avg.reduce((a, v) => a + v.value, 0) / avg.length : 0;
  return [
    heroStats(s),
    sec('Обсяг за тиждень', h('div', { class: 'b-card b-chart' },
      h('p', { class: 'b-chart-sub' }, mean ? `У середньому ${fmtVolume(mean)} на тиждень` : ''),
      barChart(vol, { color: ACCENT, height: 148 }))),
    sec('Календар', h('div', { class: 'b-card b-chart' },
      h('p', { class: 'b-chart-sub' }, `${active} ${plural(active, ['тренування', 'тренування', 'тренувань'])} за 12 тижнів`),
      heatmap(days))),
    sec('М’язи за 7 днів', musclesCard(s)),
    (rl => rl && sec('Особисті рекорди', rl))(prList(s)),
    sec('Вправи', exerciseList(s), { action: h('span', { class: 'b-sec-hint' }, 'Робоча вага') }),
  ];
}

function activity(s) {
  const items = [...(s.history || [])].sort((a, b) => new Date(b.date) - new Date(a.date));
  if (!items.length) return [emptyState()];
  // Group by week for rhythm (Strava feed).
  const groups = [];
  for (const r of items) {
    const ws = weekStart(new Date(r.date)).getTime();
    let g = groups[groups.length - 1];
    if (!g || g.ws !== ws) { g = { ws, list: [] }; groups.push(g); }
    g.list.push(r);
  }
  const thisWs = weekStart().getTime();
  const label = ws => {
    if (ws === thisWs) return 'Цей тиждень';
    if (ws === thisWs - 7 * 864e5 || Math.round((thisWs - ws) / 864e5) === 7) return 'Минулий тиждень';
    const end = new Date(ws); end.setDate(end.getDate() + 6);
    return `${fmtDate(new Date(ws).toISOString(), { day: 'numeric', month: 'short' })} – ${fmtDate(end.toISOString(), { day: 'numeric', month: 'short' })}`;
  };
  return groups.map(g => {
    const vol = g.list.reduce((a, r) => a + r.exercises.reduce((b, x) => b + (x.skipped ? 0 : (x.sets || []).reduce((c, t) => c + t.w * t.r, 0)), 0), 0);
    return h('section', { class: 'b-sec b-week' },
      h('div', { class: 'b-sec-head' }, h('h2', { class: 'b-h2' }, label(g.ws)),
        h('span', { class: 'b-sec-hint num' }, `${g.list.length} ${plural(g.list.length, ['тренування', 'тренування', 'тренувань'])}, ${fmtVolume(vol)}`)),
      h('div', { class: 'b-feed' }, g.list.map(r => activityCard(r, { state: s }))));
  });
}

export function progressView(params = {}) {
  const s = load();
  const tab = params.tab === 'activity' ? 'activity' : params.tab === 'overview' ? 'overview' : lastTab;
  lastTab = tab;
  track('progress_opened', { tab });
  if (tab === 'activity') track('history_opened', {});
  const st = streak(s);
  const t = largeTitle('Прогрес', { kicker: st.weeks ? `${st.weeks} ${plural(st.weeks, ['тиждень', 'тижні', 'тижнів'])} поспіль` : 'Твої тренування' });
  const body = h('div', { class: 'b-tabbody' }, tab === 'activity' ? activity(s) : overview(s));
  const hasHistory = (s.history || []).length > 0;   // nothing to switch between before the first workout (r1 #33)
  const seg = segmented({ options: [{ id: 'overview', label: 'Огляд' }, { id: 'activity', label: 'Активність' }], value: tab, label: 'Розділ прогресу', cls: 'b-tabseg',
    onChange: v => { if (v !== lastTab) setTimeout(() => go(v === 'activity' ? '#/progress/activity' : '#/progress', { replace: true, dir: 'fade' }), 160); } });
  if (!hasHistory) { seg.classList.add('is-disabled'); seg.setAttribute('aria-disabled', 'true'); seg.querySelectorAll('button').forEach(b => { b.disabled = true; }); }   // r2 #13: visible but off until there is something to switch between
  const node = h('div', { class: 'b-page b-progress' }, t.node, seg || null, body);
  return { title: 'Прогрес', node, tab: 'progress', chrome: 'tabs', className: 'b-view tab-root', onMount: t.onMount };
}
