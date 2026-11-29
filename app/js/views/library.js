// Exercise library tab + exercise picker sheet (used by A in preview/workout).
import { h } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { load } from '../core/state.js';
import { go } from '../core/router.js';
import { track } from '../core/events.js';
import { plural } from '../core/format.js';
import { MUSCLE, MUSCLES, MUSCLE_FAMILY } from '../data/labels.js';
import { EXERCISES, candidates, needsOf, exById } from '../domain/plan.js';
import { largeTitle } from './history.js';

import { sheet, sheetHead, button } from '../ui/components.js';

export const EQUIP_FILTERS = [
  { id: 'barbell', label: 'Barbell' }, { id: 'dumbbells', label: 'Dumbbells' }, { id: 'machines', label: 'Machines' },
  { id: 'cables', label: 'Cables' }, { id: 'pullup_bar', label: 'Pull-up bar' }, { id: 'bench', label: 'Bench' }, { id: 'none', label: 'Bodyweight' },
];
const EQUIP_LABEL = { barbell: 'Barbell', dumbbells: 'Dumbbells', machines: 'Machine', cables: 'Cable', pullup_bar: 'Pull-up bar', bench: 'Bench' };
export const equipLine = e => { const n = needsOf(e); return n.length ? n.map(x => EQUIP_LABEL[x] || x).join(' + ') : 'Bodyweight'; };
export const thumbUrl = id => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

// Plan context for "available to me" (same rules as the plan, so the answer is honest).
export function myCtx(s = load(), where) {
  const loc = where || s.settings?.location || s.profile?.location || 'gym';
  return {
    location: loc === 'both' ? (s.lastWhere || 'gym') : loc,
    level: s.profile?.level || 'advanced',
    injuries: s.profile?.injuries || [],
    equipment: s.profile?.equipment,
    prefs: s.prefs || {},
    exclude: new Set([...Object.keys(s.painful || {}), ...Object.keys(s.disliked || {})]),
  };
}
export function availableSet(s = load()) {
  const ctx = myCtx(s);
  const out = new Set();
  for (const m of MUSCLES) for (const e of candidates(m, ctx)) out.add(e.id);
  if ((s.settings?.location || s.profile?.location) === 'both') {
    for (const m of MUSCLES) for (const e of candidates(m, { ...ctx, location: ctx.location === 'home' ? 'gym' : 'home' })) out.add(e.id);
  }
  return out;
}

// Best available YouTube still for a Short: vertical oardefault (1080×1920) → maxres 16:9 → hq 4:3.
// The class says how the 9:16 frame sits inside, so CSS can crop the pillarbox bars away.
const YT = { oar: 'oardefault', max: 'maxresdefault', hq: 'hqdefault' };
// Manifest from tests/yt-stills.mjs (probing at runtime would log 404s in the console).
const YT_OAR = new Set(["Qu7-ceCvq7w","R9kv8-l7STM","a9vQ_hwIksU","phVtqawIgbk","wAU8VdcRAMQ","2ByilQ4NaAs","WkFX6_GxAs8","ha3CnSZheb4","8pR3JoZ0iBU","bNmvKpJSWKM","ZPG8OsHKXLw","lnec6DdscJU","4LBVP2Oe7fg","6v4nrRVySj0","YHAQ3x19kOU","E7ngsffMPR0","lMYs7FY8os4","JlT2xB92lY8","wRe2-fwSE_Y","H5UxZFl0lgk","LsT-bR_zxLo","FeERX9UwspY","54x2WF1_Suc","CrbTqNOlFgE","S4dDLfp3e8w","uH3eBjuvhvI","-PqzEk57xiw","RetiLFQobXU","b_r_LW4HEcM","NTk0Igxqcsk","dW3zj79xfrc","EotSw18oR9w","uM86QE59Tgc","7-80HiXX1K8","Cow3ESXmrTU","eFEVKmp3M4g","q9vTsNHhTlQ","hu3jRvTc_po","0jB1ZWv9Gy8","5T2-sL81fMU","-GEVlyzVbcg","2aSf_yYjT4E","KJ6p9yG_4aA","tu4o4quPv2k","baEXLy09Ncc","C8gR_i25oI0","nVIeqNLGLa0","twDnCxAx9LM","ByZJuk85YuE","BtM0a9x1F5o","Fl8rJJ7mZJM"]);
const YT_NO_MAX = new Set(["jjSaYXeKiNk","PymKj8hi-Ks","zZm6sxq5s8E","UFh1v8Gbnyg","TtCGepVWDQc"]);
export function ytImg(id, { chain = ['max', 'hq'], lazy = true, onFail } = {}) {
  chain = chain.filter(k => (k === 'oar' ? YT_OAR.has(id) : k === 'max' ? !YT_NO_MAX.has(id) : true));
  if (!chain.length) chain = ['hq'];
  let i = 0;
  const img = h('img', { alt: '', decoding: 'async', referrerpolicy: 'no-referrer', draggable: 'false', loading: lazy ? 'lazy' : null, class: 'yt' });
  const next = () => {
    if (i >= chain.length) { onFail?.(); return; }
    img.src = `https://i.ytimg.com/vi/${id}/${YT[chain[i++]]}.jpg`;
  };
  img.addEventListener('load', () => {
    const w = img.naturalWidth, hh = img.naturalHeight;
    if (w <= 120) { next(); return; } // YouTube's 404 placeholder
    img.classList.add(w < hh ? 'yt-v' : w / hh > 1.6 ? 'yt-w' : 'yt-h', 'in');
  });
  img.addEventListener('error', next);
  next();
  return img;
}

// Vertical Shorts thumbnail, centre-cropped.
export function thumb(e, { size = 'md', play = false } = {}) {
  const box = h('span', { class: `b-thumb b-thumb-${size}`, 'aria-hidden': 'true' });
  const fallback = () => box.replaceChildren(h('span', { class: 'b-thumb-none' }, icon('dumbbell', size === 'sm' ? 20 : 28)));
  if (!e?.video) { fallback(); return box; }
  box.append(ytImg(e.video, { chain: size === 'sm' ? ['hq'] : ['max', 'hq'], onFail: fallback }));
  if (play) box.append(h('span', { class: 'b-thumb-play' }, icon('play', 14)));
  return box;
}

const norm = t => String(t || '').toLowerCase().replace(/[’'ʼ`]/g, '').replace(/\s+/g, ' ').trim();
export const matches = (e, q) => !q || [e.nameEn, e.name, MUSCLE[e.muscle], e.id.replace(/_/g, ' ')].some(x => norm(x).includes(q));

function card(e, { avail, pref }) {
  return h('a', { class: 'b-lcard', href: `#/exercise/${e.id}`, onclick: ev => { ev.preventDefault(); go(`#/exercise/${e.id}`); } },
    h('span', { class: 'b-lcard-media' }, thumb(e, { play: true }),
      pref && h('span', { class: 'b-lcard-badge' }, icon('sparkle', 12), 'Улюблена'),
      !avail && h('span', { class: 'b-lcard-badge muted' }, 'Немає обладнання')),
    h('span', { class: 'b-lcard-name' }, e.nameEn || e.name),
    h('span', { class: 'b-lcard-meta' }, h('i', { class: `b-dot c-${MUSCLE_FAMILY[e.muscle] || 'full'}` }), MUSCLE[e.muscle], h('span', { class: 'b-lcard-eq' }, equipLine(e))));
}

function chip(label, on, onclick, extra = {}) {
  return h('button', { type: 'button', class: 'b-chip' + (on ? ' on' : ''), 'aria-pressed': String(!!on), onclick, ...extra }, label);
}

const libState = { q: '', muscle: null, equip: null, mine: false };

export function libraryView() {
  const s = load();
  track('library_opened', {});
  const avail = availableSet(s);
  const grid = h('div', { class: 'b-lgrid' });
  const count = h('p', { class: 'b-count', 'aria-live': 'polite' });
  const muscleRow = h('div', { class: 'b-chips', role: 'group', 'aria-label': 'М’яз' });
  const equipRow = h('div', { class: 'b-chips', role: 'group', 'aria-label': 'Обладнання' });

  const renderChips = () => {
    muscleRow.replaceChildren(
      ...[chip(h('span', { class: 'b-chip-ico' }, icon('check', 14), 'Доступні мені'), libState.mine, () => { libState.mine = !libState.mine; update(); }, { class: 'b-chip b-chip-mine' + (libState.mine ? ' on' : '') }),
      chip('Усі', !libState.muscle, () => { libState.muscle = null; update(); }),
      ...MUSCLES.map(m => chip(MUSCLE[m], libState.muscle === m, () => { libState.muscle = libState.muscle === m ? null : m; update(); }))]);
    equipRow.replaceChildren(...EQUIP_FILTERS.map(f => chip(f.label, libState.equip === f.id, () => { libState.equip = libState.equip === f.id ? null : f.id; update(); })));
  };
  const filtered = () => {
    const q = norm(libState.q);
    return EXERCISES.filter(e => matches(e, q))
      .filter(e => !libState.muscle || e.muscle === libState.muscle)
      .filter(e => !libState.equip || (libState.equip === 'none' ? needsOf(e).length === 0 : needsOf(e).includes(libState.equip)))
      .filter(e => !libState.mine || avail.has(e.id));
  };
  const update = () => {
    renderChips();
    const list = filtered();
    count.textContent = `${list.length} ${plural(list.length, ['вправа', 'вправи', 'вправ'])}`;
    if (!list.length) {
      grid.replaceChildren(h('div', { class: 'b-empty' }, icon('search', 28), h('p', { class: 'b-empty-title' }, 'Нічого не знайшли'),
        h('p', { class: 'b-empty-text' }, 'Спробуй іншу назву або зніми фільтри.'),
        button('Скинути фільтри', { variant: 'quiet', onClick: () => { Object.assign(libState, { q: '', muscle: null, equip: null, mine: false }); input.value = ''; update(); } })));
      return;
    }
    const prefs = new Set(Object.values(s.prefs || {}));
    grid.replaceChildren(...list.map(e => card(e, { avail: avail.has(e.id), pref: prefs.has(e.id) })));
  };
  const input = h('input', { class: 'b-search-input', type: 'search', inputmode: 'search', enterkeyhint: 'search', placeholder: 'Пошук вправ', 'aria-label': 'Пошук вправ',
    autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', value: libState.q, oninput: e => { libState.q = e.target.value; update(); } });
  const clear = h('button', { type: 'button', class: 'b-search-clear', 'aria-label': 'Очистити пошук', onclick: () => { input.value = ''; libState.q = ''; update(); input.focus(); } }, icon('close', 16));
  update();
  const t = largeTitle('Вправи', { kicker: `${EXERCISES.length} вправ з відео` });
  const node = h('div', { class: 'b-page b-library' },
    t.node,
    h('div', { class: 'b-search' }, icon('search', 18), input, clear),
    h('div', { class: 'b-filters' }, muscleRow, equipRow),
    count, grid);
  return { title: 'Вправи', node, tab: 'library', chrome: 'tabs', className: 'b-view', onMount: t.onMount };
}

export const openSheet = (content, { label = '', tall = false, onClose } = {}) =>
  sheet(content, { label, detent: tall ? 'large' : 'auto', onClose, cls: 'b-sheetx' });

// ---------- exercise picker ----------
// exercisePicker({ muscle, exclude: Set|[ids], ctx (plan ctx), current, onPick(ex) }) → close()
export function exercisePicker({ muscle, exclude = [], ctx, current, onPick, title } = {}) {
  const s = load();
  const base = ctx || myCtx(s);
  const ex = new Set([...(exclude || [])]);
  let all = false;
  let q = '';
  const list = h('div', { class: 'b-pick-list b-sheet-scroll' });
  const allToggle = h('button', { type: 'button', class: 'b-chip', 'aria-pressed': 'false', onclick: () => { all = !all; allToggle.classList.toggle('on', all); allToggle.setAttribute('aria-pressed', String(all)); render(); } },
    'Усі м’язи');
  let close;
  const row = (e, avail) => h('button', { type: 'button', class: 'b-pick' + (e.id === current ? ' current' : ''), disabled: !avail || e.id === current,
    onclick: () => { close(); onPick?.(e); } },
    thumb(e, { size: 'sm' }),
    h('span', { class: 'b-pick-main' },
      h('span', { class: 'b-pick-name' }, e.nameEn || e.name),
      h('span', { class: 'b-pick-sub' }, h('i', { class: `b-dot c-${MUSCLE_FAMILY[e.muscle] || 'full'}` }), `${MUSCLE[e.muscle]}, ${equipLine(e)}`)),
    e.id === current ? h('span', { class: 'b-pick-cur' }, 'Зараз') : avail ? icon('plus', 20) : h('span', { class: 'b-pick-cur' }, 'Недоступна'));
  const render = () => {
    const nq = norm(q);
    const muscles = all ? [muscle, ...MUSCLES.filter(m => m !== muscle)].filter(Boolean) : [muscle];
    const groups = muscles.map(m => {
      const ok = candidates(m, { ...base, exclude: new Set([...(base.exclude || []), ...ex]) }).filter(e => matches(e, nq));
      return [m, ok];
    }).filter(([, l]) => l.length);
    if (current && exById(current) && !groups.some(([, l]) => l.some(e => e.id === current)) && (!nq || matches(exById(current), nq))) {
      const g = groups.find(([m]) => m === exById(current).muscle);
      if (g) g[1].unshift(exById(current));
    }
    if (!groups.length) {
      list.replaceChildren(h('div', { class: 'b-empty sm' }, h('p', { class: 'b-empty-title' }, all || nq ? 'Нічого не знайшли' : 'Немає альтернативи'),
        h('p', { class: 'b-empty-text' }, all || nq ? 'Спробуй іншу назву.' : 'Для цього м’яза тут більше немає доступних вправ. Спробуй «Усі м’язи».')));
      return;
    }
    list.replaceChildren(...groups.map(([m, l]) => h('section', { class: 'b-pick-group' },
      (all || groups.length > 1) && h('h3', { class: 'b-pick-h' }, MUSCLE[m]),
      l.map(e => row(e, true)))));
  };
  const input = h('input', { class: 'b-search-input', type: 'search', placeholder: 'Пошук', 'aria-label': 'Пошук вправ', autocomplete: 'off', spellcheck: 'false',
    oninput: e => { q = e.target.value; render(); } });
  render();
  const content = h('div', { class: 'b-pick-wrap' },
    sheetHead(title || 'Обрати вправу', { sub: muscle ? `Варіанти для ${MUSCLE[muscle] || muscle}` : null, close: () => close() }),
    h('div', { class: 'b-pick-tools' }, h('div', { class: 'b-search sm' }, icon('search', 16), input), allToggle),
    list);
  close = openSheet(content, { label: title || 'Обрати вправу', tall: true });
  return close;
}
