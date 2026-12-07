// Exercise detail: video, technique cues, your history chart, preferences.
import { h } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { load, save } from '../core/state.js';
import { go, refresh } from '../core/router.js';
import { track } from '../core/events.js';
import { fmtKg, fmtDate, plural } from '../core/format.js';
import { MUSCLE, MUSCLE_ACC, MUSCLE_FAMILY, FAMILY_COLOR } from '../data/labels.js';
import { exById, timedSec } from '../domain/plan.js';
import { exerciseSeries, prs } from '../domain/progress.js';
import { lineChart, fmtNum } from '../ui/charts.js';
import { bodyMap, heatLegend, viewFor } from '../ui/bodymap.js';
import { exImages } from '../data/ex-images.js';
import { openSheet, equipLine, availableSet } from './library.js';

import { term, toast, sheetHead, segmented, playerPoster } from '../ui/components.js';
import { heroBar, wireHero } from './history.js';

export function videoPlayer(e) {
  track('video_opened', { ex: e.id });
  const frame = h('iframe', {
    class: 'b-player-frame', title: `Відео: ${e.name}`,
    src: `https://www.youtube-nocookie.com/embed/${e.video}?autoplay=1&playsinline=1&controls=0&rel=0&modestbranding=1&fs=0&iv_load_policy=3`,
    allow: 'autoplay; encrypted-media; picture-in-picture', allowfullscreen: true, referrerpolicy: 'strict-origin-when-cross-origin',
  });
  let close;
  const content = h('div', { class: 'b-player' },
    sheetHead(e.name, { sub: 'Техніка за 60 секунд', close: () => close() }),
    h('div', { class: 'b-player-box' }, frame, playerPoster(frame)));
  close = openSheet(content, { label: e.name, tall: true });
}

function videoHero(e) {
  const box = h('div', { class: 'b-video' });
  const fail = () => {
    track('video_failed', { ex: e.id });
    box.replaceChildren(h('button', { type: 'button', class: 'b-video-fail', onclick: poster }, icon('retry', 28),
      h('span', {}, 'Відео недоступне. Натисни, щоб спробувати ще раз')));
  };
  function poster() {
    if (!e.video) {
      box.replaceChildren(h('div', { class: 'b-video-none' }, icon('dumbbell', 32), h('p', {}, 'Відео для цієї вправи поки немає. Орієнтуйся на підказки нижче.')));
      return;
    }
    const heat = { [e.muscle]: 0.8, ...Object.fromEntries((e.secondary || []).filter(m => m !== e.muscle).map(m => [m, 0.35])) };
    box.replaceChildren(h('button', { type: 'button', class: `b-video-poster c-${MUSCLE_FAMILY[e.muscle] || 'full'}`, 'aria-label': `Дивитися відео: ${e.name}`, onclick: () => videoPlayer(e) },
      h('span', { class: 'b-video-fig', 'aria-hidden': 'true' }, bodyMap({ heat, view: viewFor(e.muscle), size: 300, label: '' })),
      h('span', { class: 'b-video-scrim', 'aria-hidden': 'true' }),
      h('span', { class: 'b-video-play', 'aria-hidden': 'true' }, icon('play', 26)),
      h('span', { class: 'b-video-tag', 'aria-hidden': 'true' }, 'Техніка, 60 с')));
  }
  poster();
  return box;
}

const METRICS = [
  { id: 'w', label: 'Вага', key: 'y', unit: 'кг', name: 'Робоча вага' },
  { id: 'e', label: '1ПМ', key: 'e1rm', unit: 'кг', name: 'Розрахунковий максимум на 1 повтор (1ПМ)' },
  { id: 'v', label: 'Обсяг', key: 'volume', unit: 'кг', name: 'Обсяг: усього піднято за тренування (кг × повторів)' },
];
let metric = 'w';

function historyBlock(s, e) {
  const series = exerciseSeries(s, e.id);
  if (!series.length) {
    return h('div', { class: 'b-card b-ehist-empty' }, icon('note', 22),
      h('div', {}, h('p', { class: 'b-row-title' }, 'Ще немає збережених результатів'),
        h('p', { class: 'b-row-sub' }, 'Після першого тренування з цією вправою тут з’явиться графік ваги.')));
  }
  const bw = series.every(p => p.y === 0);
  const color = '#FF5A1F';   // the line is always the accent, not a family colour (coral read as an error)
  const chartBox = h('div', { class: 'b-ehist-chart' });
  const headV = h('b', { class: 'num' });
  const headL = h('span', {});
  const draw = () => {
    const m = METRICS.find(x => x.id === metric) || METRICS[0];
    const key = bw ? 'reps' : m.key;
    const pts = series.map(p => ({ x: p.x, y: key === 'reps' ? Math.max(...p.sets.map(t => t.r)) : p[key] }));
    const last = pts[pts.length - 1].y, first = pts[0].y;
    headV.textContent = bw ? String(last) : fmtKg(Math.round(last * 10) / 10);
    headL.textContent = bw ? (timedSec(e) ? ' с' : ' повт.') : ' кг';
    chartBox.replaceChildren(lineChart(pts, { color, height: 176, unit: bw ? (timedSec(e) ? 'с' : 'повт.') : 'кг', label: bw ? 'Повторення' : m.name, format: fmtNum }));
    delta.textContent = pts.length > 1 && last !== first ? `${last > first ? '+' : '−'}${fmtNum(Math.abs(last - first))} ${bw ? '' : 'кг '}з ${fmtDate(series[0].x.toISOString())}` : `${series.length} ${plural(series.length, ['тренування', 'тренування', 'тренувань'])}`;
    delta.className = 'b-delta' + (last > first ? ' up' : last < first ? ' down' : '');
  };
  const delta = h('p', { class: 'b-delta' });
  const seg = !bw && segmented({ options: METRICS.map(m => ({ id: m.id, label: m.label })), value: metric, label: 'Показник', size: 'sm', cls: 'b-metricseg', onChange: v => { metric = v; draw(); } });
  draw();
  const pr = prs(s).find(p => p.id === e.id);
  const last = series[series.length - 1];
  return h('div', { class: 'b-card b-ehist' },
    h('div', { class: 'b-ehist-head' }, h('div', {}, h('p', { class: 'b-bignum md' }, headV, h('span', { class: 'b-bignum-u' }, headL)), delta), seg || null),
    chartBox,
    h('div', { class: 'b-ehist-facts' },
      pr && !bw && h('div', { class: 'b-fact' }, h('span', { class: 'b-fact-l' }, 'Рекорд'), h('span', { class: 'b-fact-v num' }, `${fmtKg(pr.weight.w)} кг × ${pr.weight.r}`)),
      pr?.e1rm && !bw && h('div', { class: 'b-fact' }, h('span', { class: 'b-fact-l' }, term('Максимум на 1 повтор (1ПМ)', 'e1rm'), ' ≈'), h('span', { class: 'b-fact-v num' }, `${fmtKg(Math.round(pr.e1rm.value))} кг`)),
      h('div', { class: 'b-fact' }, h('span', { class: 'b-fact-l' }, 'Тренувань'), h('span', { class: 'b-fact-v num' }, String(series.length)))),
    h('div', { class: 'b-lastsets' },
      h('p', { class: 'b-lastsets-h' }, `Останній раз, ${fmtDate(last.x.toISOString())}`),
      h('div', { class: 'b-sets' }, last.sets.map((t, j) => h('span', { class: 'b-set' },
        h('span', { class: 'b-set-n' }, String(j + 1)), h('span', { class: 'num' }, t.w > 0 ? `${fmtKg(t.w)} кг` : 'Власна вага'), h('span', { class: 'b-set-x' }, '×'), h('span', { class: 'num' }, String(t.r)))))));
}

// Start / end frames of the movement (free-exercise-db, public domain).
function lookCard(e) {
  const src = exImages(e.id);
  if (!src) return null;
  const name = e.name;
  const frame = (u, cap, i) => h('figure', { class: 'b-look-fig' },
    h('img', { src: u, alt: `${name}: ${i ? 'кінцеве' : 'початкове'} положення`, width: 480, height: 320, loading: 'lazy', decoding: 'async', onerror: ev => ev.target.closest('.b-look')?.remove() }),
    h('figcaption', {}, cap));
  return h('div', { class: 'b-card b-look' }, frame(src[0], 'Старт', 0), frame(src[1], 'Фініш', 1));
}

// No video and no frames (the catalogue exercises): the muscle map stands in, so the page is not just text.
function mapCard(e, heat) {
  if (e.video || exImages(e.id)) return null;
  return h('div', { class: 'b-card b-mapcard' },
    h('div', { class: 'b-mapcard-fig', 'aria-hidden': 'true' }, bodyMap({ heat, view: viewFor(e.muscle), size: 200, label: '' })),
    h('p', { class: 'b-mapcard-t' }, 'Відео для цієї вправи поки немає', h('span', {}, 'Підсвічено м’язи, які працюють. Орієнтуйся на підказки нижче.')));
}

function toggleRow({ ico, title, sub, on, onToggle, danger }) {
  const sw = h('span', { class: 'b-switch' + (on ? ' on' : ''), 'aria-hidden': 'true' }, h('i'));
  return h('button', { type: 'button', role: 'switch', 'aria-checked': String(!!on), class: 'b-row b-row-btn' + (danger ? ' danger' : ''), onclick: onToggle },
    h('span', { class: 'b-row-ico' }, icon(ico, 20)),
    h('span', { class: 'b-row-main' }, h('span', { class: 'b-row-title' }, title), sub && h('span', { class: 'b-row-sub' }, sub)),
    sw);
}

export function exerciseInfoView(id) {
  const s = load();
  const e = exById(id);
  if (!e) { go('#/library', { replace: true }); return null; }
  track('exercise_viewed', { ex: id });
  const muscleName = MUSCLE[e.muscle] || e.muscle;
  const preferred = (s.prefs || {})[e.muscle] === e.id;
  const removed = !!(s.disliked || {})[e.id];
  const painful = !!(s.painful || {})[e.id];
  const avail = availableSet(s).has(e.id);
  const heat = { [e.muscle]: 1, ...Object.fromEntries((e.secondary || []).map(m => [m, 0.45])) };
  const backHeavy = ['back', 'lats', 'rear_delts', 'hamstrings', 'glutes'].includes(e.muscle);

  const setPref = () => {
    s.prefs ||= {};
    const from = s.prefs[e.muscle] || null;
    if (preferred) delete s.prefs[e.muscle]; else { s.prefs[e.muscle] = e.id; if (s.disliked) delete s.disliked[e.id]; }
    save();
    track('settings_changed', { field: 'prefs', from, to: preferred ? null : e.id });
    toast(preferred ? 'Пріоритет знято' : `Головна вправа на ${MUSCLE_ACC[e.muscle] || muscleName.toLowerCase()}`);
    refresh();
  };
  const setRemoved = () => {
    s.disliked ||= {};
    if (removed) delete s.disliked[e.id];
    else { s.disliked[e.id] = new Date().toISOString(); if ((s.prefs || {})[e.muscle] === e.id) delete s.prefs[e.muscle]; }
    save();
    track('settings_changed', { field: removed ? 'disliked_restore' : 'disliked', from: removed ? e.id : null, to: removed ? null : e.id });
    toast(removed ? 'Вправа знову в плані' : 'Прибрано з плану');
    refresh();
  };

  const timed = timedSec(e);
  const node = h('div', { class: 'b-page b-exinfo' + (e.video ? '' : ' novideo') },   // no video: no empty box, the title block leads (r1 #37)
    heroBar(e.name, '#/library'),
    e.video && videoHero(e),
    h('header', { class: 'b-exinfo-head' },
      h('h1', { class: 'b-exinfo-title' }, e.name),
      e.nameEn && h('p', { class: 'b-exinfo-en', lang: 'en' }, e.nameEn),
      h('div', { class: 'b-exinfo-chips' },
        h('span', { class: 'b-mchip primary' }, h('i', { class: `b-dot c-${MUSCLE_FAMILY[e.muscle] || 'full'}` }), muscleName),
        (e.secondary || []).map(m => h('span', { class: 'b-mchip' }, MUSCLE[m] || m)),
        h('span', { class: 'b-eqmeta' }, `· ${equipLine(e)}`),   // r2 #55: equipment is meta text, not a chip
        timed && h('span', { class: 'b-mchip eq' }, `${timed} с утримання`))),
    painful && h('p', { class: 'b-banner warn' }, icon('pain', 18), 'Тут була позначка «Біль», тому вправи немає в плані. Повернути можна в профілі.'),
    !avail && !painful && !removed && h('p', { class: 'b-banner' }, icon('info', 18), 'З твоїм обладнанням чи місцем ця вправа зараз не потрапить у план.'),
    h('section', { class: 'b-sec' }, h('h2', { class: 'b-h2' }, 'Техніка'),
      lookCard(e),
      mapCard(e, heat),
      h('div', { class: 'b-card b-tech' },
        h('ol', { class: 'b-cues cues' }, (e.cues || []).map(c => h('li', {}, h('span', {}, c)))))),
    h('section', { class: 'b-sec' }, h('h2', { class: 'b-h2' }, 'Твій прогрес'), historyBlock(s, e)),
    h('section', { class: 'b-sec' }, h('h2', { class: 'b-h2' }, 'У плані'),
      h('div', { class: 'b-card b-list' },
        toggleRow({ ico: 'sparkle', title: `Головна вправа на ${MUSCLE_ACC[e.muscle] || muscleName.toLowerCase()}`, sub: 'Ставити в план першою', on: preferred, onToggle: setPref }),
        toggleRow({ ico: 'thumbDown', title: 'Прибрати з плану', sub: removed ? 'Прибрано. Повернути можна тут або в профілі' : 'Не з’являтиметься в плані', on: removed, onToggle: setRemoved, danger: true }))));
  return { title: e.name, node, chrome: 'back', back: '#/library', className: 'b-view b-view-hero', onMount: el => wireHero(el, 300) };
}
