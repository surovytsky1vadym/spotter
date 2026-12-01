// Exercise library tab + exercise picker sheet (used by A in preview/workout).
import { h } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { load } from '../core/state.js';
import { go } from '../core/router.js';
import { track } from '../core/events.js';
import { plural } from '../core/format.js';
import { MUSCLE, MUSCLES, MUSCLE_FAMILY, AREAS } from '../data/labels.js';
import { EXERCISES, candidates, needsOf, exById, hiddenReason } from '../domain/plan.js';
import { largeTitle } from './history.js';
import { musclePickerMap } from '../ui/bodymap.js';

import { sheet, sheetHead, button, muscleDot, muscleTile } from '../ui/components.js';

export const EQUIP_FILTERS = [
  { id: 'barbell', label: 'Штанга' }, { id: 'dumbbells', label: 'Гантелі' }, { id: 'machines', label: 'Тренажери' },
  { id: 'cables', label: 'Блоки' }, { id: 'pullup_bar', label: 'Турнік' }, { id: 'bench', label: 'Лава' }, { id: 'none', label: 'Власна вага' },
];
const EQUIP_LABEL = { barbell: 'Штанга', dumbbells: 'Гантелі', machines: 'Тренажери', cables: 'Блоки', pullup_bar: 'Турнік', bench: 'Лава' };
export const equipLine = e => { const n = needsOf(e); return n.length ? n.map(x => EQUIP_LABEL[x] || x).join(' + ') : 'Власна вага'; };
export const thumbUrl = id => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

// Plan context for "available to me" (same rules as the plan, so the answer is honest).
export function myCtx(s = load(), where) {
  const loc = where || s.settings?.location || s.profile?.location || 'gym';
  return {
    location: loc === 'both' ? (s.lastWhere || 'gym') : loc,
    level: s.profile?.level || 'advanced',
    injuries: s.profile?.injuries || [],
    equipment: s.profile?.equipment,
    gym: s.gym ?? null,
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
export const matches = (e, q) => !q || [e.nameEn, e.name, MUSCLE[e.muscle], e.muscle, e.id.replace(/_/g, ' ')].some(x => norm(x).includes(q));

// Rendered tile for an exercise (muscle map crop), used everywhere except the video card.
export const exTile = (e, size = 48) => muscleDot(e);   // dot, not a torso thumbnail (r1 #26); size kept for call sites
// r2 #20: library rows lead with a 56px rounded thumbnail (the muscle map); the group header already carries the muscle, so no per-row dot
export const exThumb = e => muscleTile(e, 56, { cls: 'lib-thumb' });
export const exMeta = e => `${MUSCLE[e.muscle]} · ${equipLine(e)}`;

function row(e, { avail, pref }) {
  return h('a', { class: 'b-lrow' + (avail ? '' : ' dim'), href: `#/exercise/${e.id}`, onclick: ev => { ev.preventDefault(); go(`#/exercise/${e.id}`); } },
    exThumb(e),
    h('span', { class: 'b-lrow-main' },
      h('span', { class: 'b-lrow-name' }, e.name),
      h('span', { class: 'b-lrow-sub' }, !avail && h('span', { class: 'b-lock', title: 'Недоступна з твоїм обладнанням' }, icon('lock', 14)), exMeta(e))),
    pref && h('span', { class: 'b-lrow-badge' }, 'Головна'),
    icon('chevron', 16));
}

const libState = { q: '', muscle: null, equip: null, mine: true };   // «Доступні» on by default: unavailable rows are the exception
const libOpen = new Map();   // muscle -> explicit open/closed, kept for the session
const EQUIP_LABEL_F = id => EQUIP_FILTERS.find(f => f.id === id)?.label;

function filterChip(label, on, onclick, { caret = false, clearable = false } = {}) {
  return h('button', { type: 'button', class: 'chip' + (on ? ' on' : ''), 'aria-pressed': String(!!on), onclick },
    label, caret && icon(on && clearable ? 'close' : 'chevronDown', 14, { stroke: 2.2 }));
}

function muscleSheet(onPick) {
  let close;
  const pick = m => { close(); onPick(m); };
  const head = sheetHead('Мʼязи', { sub: 'Торкнися мʼяза на фігурі або обери зі списку', close: () => close() });
  if (libState.muscle) head.insertBefore(h('button', { type: 'button', class: 'sheet-reset', onclick: () => pick(null) }, 'Скинути'), head.lastElementChild);   // r2 #51: header text action, not a full-width button
  const content = h('div', { class: 'sheet-body b-msheet' },
    head,
    musclePickerMap({ selected: libState.muscle, size: 230, onPick: pick }),
    h('div', { class: 'b-mgrid' },
      h('button', { type: 'button', class: 'chip' + (!libState.muscle ? ' on' : ''), onclick: () => pick(null) }, 'Усі'),
      MUSCLES.map(m => h('button', { type: 'button', class: 'chip' + (libState.muscle === m ? ' on' : ''), onclick: () => pick(m) },
        h('i', { class: `b-dot c-${MUSCLE_FAMILY[m] || 'full'}` }), MUSCLE[m]))));
  close = openSheet(content, { label: 'Мʼязи', tall: true });
}

function equipSheet(onPick) {
  let close;
  const pick = id => { close(); onPick(id); };
  const opt = (id, label) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(libState.equip === id), class: 'b-row b-row-btn b-optrow', onclick: () => pick(id) },
    h('span', { class: 'b-row-main' }, h('span', { class: 'b-row-title' }, label)),
    h('span', { class: 'choice-mark', 'aria-hidden': 'true' }, icon('check', 14, { stroke: 2.8 })));
  const content = h('div', { class: 'sheet-body' },
    sheetHead('Обладнання', { close: () => close() }),
    h('div', { class: 'b-card b-list', role: 'radiogroup', 'aria-label': 'Обладнання' }, opt(null, 'Будь-яке'), EQUIP_FILTERS.map(f => opt(f.id, f.label))));
  close = openSheet(content, { label: 'Обладнання' });
}

function groupSection(m, l, active, mk) {
  const isOpen = () => libOpen.has(m) ? libOpen.get(m) : active;
  const body = h('div', { class: 'b-card b-list', id: `lg-${m}` }, l.map(mk));
  const head = h('button', { type: 'button', class: 'b-lgroup-h', 'aria-expanded': String(isOpen()), 'aria-controls': `lg-${m}` },
    h('i', { class: `b-dot c-${MUSCLE_FAMILY[m] || 'full'}` }), MUSCLE[m], h('span', { class: 'b-lgroup-n' }, String(l.length)), icon('chevronDown', 16, { stroke: 2.2 }));
  const sync = () => { const o = isOpen(); head.setAttribute('aria-expanded', String(o)); body.hidden = !o; section.classList.toggle('open', o); };
  const section = h('section', { class: 'b-lgroup' }, h('h2', { class: 'b-lgroup-hw' }, head), body);
  head.addEventListener('click', () => { libOpen.set(m, !isOpen()); sync(); });
  sync();
  return section;
}

export function libraryView() {
  const s = load();
  track('library_opened', {});
  const avail = availableSet(s);
  const listBox = h('div', { class: 'b-llist' });
  const filters = h('div', { class: 'b-chips b-filterrow', role: 'group', 'aria-label': 'Фільтри' });
  const renderChips = () => filters.replaceChildren(
    filterChip('Доступні', libState.mine, () => { libState.mine = !libState.mine; update(); }),
    filterChip(libState.muscle ? MUSCLE[libState.muscle] : 'Мʼязи', !!libState.muscle,
      () => muscleSheet(m => { libState.muscle = m; update(); }), { caret: true }),
    filterChip(libState.equip ? EQUIP_LABEL_F(libState.equip) : 'Обладнання', !!libState.equip,
      () => equipSheet(id => { libState.equip = id; update(); }), { caret: true }));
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
    if (!list.length) {
      const qs = libState.q.trim();
      listBox.replaceChildren(h('div', { class: 'b-empty' },
        h('p', { class: 'b-empty-title' }, qs ? `Нічого не знайшли за «${qs}»` : 'Нічого не знайшли'),
        h('p', { class: 'b-empty-text' }, 'Спробуй іншу назву або зніми фільтри.'),
        button('Скинути фільтри', { variant: 'secondary', size: 'sm', onClick: () => { Object.assign(libState, { q: '', muscle: null, equip: null, mine: false }); input.value = ''; update(); } })));
      return;
    }
    const prefs = new Set(Object.values(s.prefs || {}));
    const mk = e => row(e, { avail: avail.has(e.id), pref: prefs.has(e.id) });
    // Collapsible sections per muscle: collapsed by default, expanded while a search/filter is active; a single chosen muscle stays a flat list.
    const active = !!(libState.q.trim() || libState.equip);
    const groups = MUSCLES.map(m => [m, list.filter(e => e.muscle === m)]).filter(([, l]) => l.length);
    listBox.replaceChildren(...(libState.muscle
      ? [h('div', { class: 'b-card b-list' }, list.map(mk))]
      : groups.map(([m, l]) => groupSection(m, l, active, mk))));
  };
  const input = h('input', { class: 'b-search-input', type: 'search', inputmode: 'search', enterkeyhint: 'search', placeholder: `Пошук серед ${EXERCISES.length} вправ`, 'aria-label': 'Пошук вправ',
    autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', value: libState.q, oninput: e => { libState.q = e.target.value; update(); } });
  const clear = h('button', { type: 'button', class: 'b-search-clear', 'aria-label': 'Очистити пошук', onclick: () => { input.value = ''; libState.q = ''; update(); input.focus(); } }, icon('close', 16));
  update();
  const t = largeTitle('Вправи', { kicker: `${EXERCISES.filter(e => avail.has(e.id)).length} з ${EXERCISES.length} доступні тобі` });
  const node = h('div', { class: 'b-page b-library' },
    t.node,
    h('div', { class: 'b-lsticky' }, h('div', { class: 'b-search' }, icon('search', 18), input, clear), filters),
    listBox);
  const sizeSticky = () => { const st = node.querySelector('.b-lsticky'); if (st) node.style.setProperty('--lsticky-h', `${st.offsetHeight}px`); };
  return { title: 'Вправи', node, tab: 'library', chrome: 'tabs', className: 'b-view tab-root', onMount: v => { t.onMount?.(v); sizeSticky(); requestAnimationFrame(sizeSticky); } };
}

export const openSheet = (content, { label = '', tall = false, onClose } = {}) =>
  sheet(content, { label, detent: tall ? 'large' : 'auto', onClose, cls: 'b-sheetx' });

// «Жимів немає…»: one line naming the causes for the exercises that match the query but are not in the plan.
export function whyEmpty(q, ctx, muscle) {
  const hits = EXERCISES.filter(e => (!muscle || e.muscle === muscle) && matches(e, q));
  if (!hits.length) return null;
  const why = new Set(hits.map(e => hiddenReason(e, ctx)));
  const parts = [];
  if (why.has('injury')) { const a = (ctx.injuries || []).map(id => AREAS.find(x => x.id === id)?.label).filter(Boolean); parts.push(a.length ? `травми («${a.join('», «')}»)` : 'травми'); }
  if (why.has('equipment')) parts.push(hits.some(e => needsOf(e).some(n => n === 'machines' || n === 'cables')) ? 'вимкнені тренажери' : 'вимкнене обладнання');
  if (why.has('gym')) parts.push('їх немає в «Мій зал»');
  if (why.has('home')) parts.push('ти тренуєшся вдома');
  if (why.has('removed')) parts.push('ти їх прибрав(ла) з плану');
  if (why.has('gentle')) parts.push('щадні варіанти з’являються, коли болить плече, лікоть чи зап’ястя');
  if (why.has('level')) parts.push('вони для іншого рівня');
  return { n: hits.length, text: parts.join(', ') };
}

// ---------- exercise picker ----------
// exercisePicker({ muscle, exclude: Set|[ids], ctx (plan ctx), current, onPick(ex) }) → close()
export function exercisePicker({ muscle, exclude = [], ctx, current, onPick, title } = {}) {
  const s = load();
  const base = ctx || myCtx(s);
  const ex = new Set([...(exclude || [])]);
  let all = !muscle;   // no muscle given: the picker spans every muscle
  let q = '';
  const list = h('div', { class: 'b-pick-list b-sheet-scroll' });
  const allToggle = h('button', { type: 'button', class: 'chip', 'aria-pressed': 'false', onclick: () => { all = !all; allToggle.classList.toggle('on', all); allToggle.setAttribute('aria-pressed', String(all)); render(); } },
    'Усі м’язи');
  let close;
  const addMode = /Додати/.test(title || '');   // add context: neutral +; swap context: a quiet «Обрати»
  const row = (e, avail) => h('button', { type: 'button', class: 'b-pick' + (e.id === current ? ' current' : ''), disabled: !avail || e.id === current,
    onclick: () => { close(); onPick?.(e); } },
    exTile(e),
    h('span', { class: 'b-pick-main' },
      h('span', { class: 'b-pick-name' }, e.name),
      h('span', { class: 'b-pick-sub' }, exMeta(e))),
    e.id === current ? h('span', { class: 'b-pick-cur' }, 'Зараз') : avail ? (addMode ? icon('plus', 20) : h('span', { class: 'b-pick-go' }, 'Обрати')) : h('span', { class: 'b-pick-cur' }, 'Недоступна'));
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
      // With a query: name the cause (injury, switched-off equipment, «Мій зал») instead of a bare «Нічого не знайшли».
      const why = nq ? whyEmpty(nq, { ...base, exclude: new Set([...(base.exclude || []), ...ex]) }, all ? null : muscle) : null;
      list.replaceChildren(h('div', { class: 'b-empty sm' }, h('p', { class: 'b-empty-title' }, why ? 'У плані таких немає' : all || nq ? 'Нічого не знайшли' : 'Немає альтернативи'),
        h('p', { class: 'b-empty-text' }, why ? `За запитом є ${why.n} ${plural(why.n, ['вправа', 'вправи', 'вправ'])}, але їх прибрано з плану: ${why.text}.` : all || nq ? 'Спробуй іншу назву.' : 'Для цього м’яза тут більше немає доступних вправ. Спробуй «Усі м’язи».'),
        why && h('button', { type: 'button', class: 'link-btn b-empty-link', onclick: () => { close(); go('#/profile', { dir: 'fade' }); } }, 'Змінити в Профілі →')));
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
    sheetHead(title || 'Обрати вправу', { sub: muscle ? `Варіанти · ${MUSCLE[muscle] || muscle}` : null, close: () => close() }),
    h('div', { class: 'b-pick-tools' }, h('div', { class: 'b-search sm' }, icon('search', 16), input), muscle ? allToggle : null),
    list);
  close = openSheet(content, { label: title || 'Обрати вправу', tall: true });
  return close;
}
