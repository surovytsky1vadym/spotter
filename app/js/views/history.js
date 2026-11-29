// Activity feed cards (Strava-like) and workout detail.
import { h } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { load } from '../core/state.js';
import { go } from '../core/router.js';
import { fmtDate, fmtKg, fmtInt, plural, relDay } from '../core/format.js';
import { DAY_TYPES } from '../data/splits.js';
import { MUSCLE, ENERGY } from '../data/labels.js';
import { dayPhoto, focusOf } from '../data/photos.js';
import { exById } from '../domain/plan.js';
import { recordStats, newPRs } from '../domain/progress.js';
import { secondaryOf } from '../domain/recovery.js';
import { bodyMap } from '../ui/bodymap.js';
import { countUp } from '../ui/charts.js';
import { navHeader, wireHeader } from '../ui/components.js';

// Tab-root header, same rhythm as Home: optional kicker + 34/800 title right under the status bar.
// A compact glass bar (title only) fades in once the large title scrolls away.
export function largeTitle(title, { kicker, trailing } = {}) {
  const bar = navHeader({ title, large: false, cls: 'b-tabcompact' });
  const head = h('header', { class: 'b-tabhead' },
    h('div', { class: 'b-tabhead-text' }, kicker && h('p', { class: 'b-tabhead-kicker' }, kicker), h('h1', { class: 'lt-text' }, title)),
    trailing || null);
  const onMount = el => {
    const on = () => bar.classList.toggle('solid', el.scrollTop > head.offsetTop + head.offsetHeight - 40);
    el.addEventListener('scroll', on, { passive: true }); on();
  };
  return { node: h('div', { class: 'b-tabwrap' }, bar, head), onMount };
}
// Floating glass back bar for hero screens.
export const goBack = fallback => { if ((history.state?.i || 0) > 0) history.back(); else go(fallback, { dir: 'pop', replace: true }); };
export const heroBar = (title, back) => navHeader({ title, onBack: () => goBack(back), large: false, cls: 'b-herobar' });
// Hero screens: the glass bar turns solid once the cover has scrolled away.
export const wireHero = (el, at = 200) => {
  const bar = el.querySelector('.b-herobar');
  if (!bar) return;
  const on = () => bar.classList.toggle('solid', el.scrollTop > at);
  el.addEventListener('scroll', on, { passive: true }); on();
};

export const exLabel = x => exById(x.id)?.nameEn || x.nameEn || x.name || x.id;
// One volume format (critique §2.0): under 10 t in kg («6 800 кг»), from 10 t in tonnes («12,8 т»).
export const volParts = kg => (kg >= 10000 ? [fmtKg(Math.round(kg / 100) / 10), 'т'] : [fmtInt(Math.round(kg)), 'кг']);
export const fmtVolume = kg => volParts(kg).join('\u00a0');
export const fmtTime = d => new Intl.DateTimeFormat('uk-UA', { hour: '2-digit', minute: '2-digit' }).format(new Date(d));
export const dayTitle = t => (DAY_TYPES[t]?.title || DAY_TYPES[t]?.name || 'Workout');

export function photo(src, { cls = '', alt = '' } = {}) {
  const img = h('img', { src, alt, class: `b-photo ${cls}`, decoding: 'async', loading: 'lazy', draggable: 'false' });
  img.style.objectPosition = focusOf(src);
  img.addEventListener('error', () => img.classList.add('b-photo-missing'));
  return img;
}

// Heat for one workout: done sets per muscle (+ half for synergists), normalised to the busiest.
export function recordHeat(rec) {
  const raw = {};
  for (const x of rec.exercises) {
    if (x.skipped) continue;
    const n = (x.sets || []).length;
    if (!n) continue;
    raw[x.muscle] = (raw[x.muscle] || 0) + n;
    for (const m of secondaryOf(x.id, x.muscle)) if (m !== x.muscle) raw[m] = (raw[m] || 0) + n * 0.5;
  }
  const max = Math.max(1, ...Object.values(raw));
  return Object.fromEntries(Object.entries(raw).map(([m, v]) => [m, Math.max(0.25, v / max)]));
}

function stat(label, value, unit) {
  return h('div', { class: 'b-stat' },
    h('span', { class: 'b-stat-label' }, label),
    h('span', { class: 'b-stat-value' }, h('span', { class: 'num' }, value), unit && h('span', { class: 'b-stat-unit' }, unit)));
}

const tag = (text, kind = '') => h('span', { class: `b-tag ${kind}` }, text);

export function recordTags(st) {
  return [
    st.pain > 0 && tag('Біль', 'b-tag-pain'),
    st.skipped > 0 && tag(st.skipped > 1 ? `Пропущено ${st.skipped}` : 'Пропущено', 'b-tag-skip'),
    st.swapped > 0 && tag('Замінено', 'b-tag-swap'),
  ].filter(Boolean);
}

// Strava-like activity card. Reused by Home "Recent activity".
const hash = str => { let x = 2166136261; for (const c of String(str)) x = Math.imul(x ^ c.charCodeAt(0), 16777619); return x >>> 0; };

// Generative cover, unique per workout: this session's muscle heat on the day-family gradient ("route map").
export function actCover(rec) {
  const fam = DAY_TYPES[rec.dayType]?.color || 'full';
  const hv = hash(rec.wid);
  const el = h('div', { class: `b-act-cover gen c-${fam}`, 'aria-hidden': 'true' },
    h('span', { class: 'b-act-glow' }),
    h('span', { class: 'b-act-fig' }, bodyMap({ heat: recordHeat(rec), view: 'both', size: 220 })),
    h('span', { class: 'b-act-scrim' }));
  el.style.setProperty('--gx', `${20 + (hv % 50)}%`);
  el.style.setProperty('--gy', `${(hv >> 8) % 70}%`);
  el.style.setProperty('--fx', `${-(hv >> 4) % 28}px`);
  return el;
}

export function activityCard(rec, { state = load(), compact = false } = {}) {
  const st = recordStats(rec);
  const prs = newPRs(state, rec);
  const vol = st.volume;
  const tags = recordTags(st);
  const rel = relDay(rec.date), date = fmtDate(rec.date);
  const when = rel === date ? `${date}, ${fmtTime(rec.date)}` : `${rel}, ${date}, ${fmtTime(rec.date)}`;
  const label = `${dayTitle(rec.dayType)}, ${when}. ${st.minutes} хв, ${st.sets} ${plural(st.sets, ['підхід', 'підходи', 'підходів'])}, обсяг ${fmtVolume(vol)}` +
    (prs.length ? `, ${prs.length} ${plural(prs.length, ['рекорд', 'рекорди', 'рекордів'])}` : '') + '.';
  return h('a', { class: `b-act${compact ? ' compact' : ''}`, href: `#/history/${rec.wid}`, 'aria-label': label,
    onclick: e => { e.preventDefault(); go(`#/history/${rec.wid}`); } },
    actCover(rec),
    h('div', { class: 'b-act-cover-text', 'aria-hidden': 'true' },
      prs.length > 0 && h('span', { class: 'b-pr-pill' }, icon('trophy', 14), `${prs.length} PR`),
      h('span', { class: 'b-act-tl' },
        h('span', { class: 'b-act-when' }, when),
        h('span', { class: 'b-act-title' }, h('i', { class: `b-dot c-${DAY_TYPES[rec.dayType]?.color || 'full'}` }), dayTitle(rec.dayType)))),
    h('div', { class: 'b-act-body', 'aria-hidden': 'true' },
      h('div', { class: 'b-act-stats' },
        stat('Час', String(st.minutes), 'хв'),
        stat('Обсяг', ...volParts(vol)),
        stat('Підходи', String(st.sets), st.planned ? `/${st.planned}` : ''))),
    tags.length > 0 && h('div', { class: 'b-act-tags', 'aria-hidden': 'true' }, tags));
}

// ---------- detail ----------

export function historyDetailView(wid) {
  const s = load();
  const rec = (s.history || []).find(r => r.wid === wid);
  if (!rec) { go('#/progress/activity', { replace: true }); return null; }
  const st = recordStats(rec);
  const prs = newPRs(s, rec);
  const prIds = new Set(prs.map(p => p.id));
  const date = new Date(rec.date);
  const dl = new Intl.DateTimeFormat('uk-UA', { weekday: 'long', day: 'numeric', month: 'long' }).format(date);
  const dateLine = dl.charAt(0).toUpperCase() + dl.slice(1);

  const volEl = h('span', { class: 'num' });
  const stats = h('div', { class: 'b-grid4' },
    h('div', { class: 'b-tile' }, h('span', { class: 'b-tile-label' }, 'Час'), h('span', { class: 'b-tile-value' }, countUp(h('span', { class: 'num' }), st.minutes, { format: n => String(Math.round(n)) }), h('small', {}, 'хв'))),
    h('div', { class: 'b-tile' }, h('span', { class: 'b-tile-label' }, 'Обсяг'), h('span', { class: 'b-tile-value' },
      countUp(volEl, st.volume, { format: n => volParts(n)[0] }), h('small', {}, volParts(st.volume)[1]))),
    h('div', { class: 'b-tile' }, h('span', { class: 'b-tile-label' }, 'Підходи'), h('span', { class: 'b-tile-value' }, h('span', { class: 'num' }, String(st.sets)), h('small', {}, st.planned ? `з ${st.planned}` : ''))),
    h('div', { class: 'b-tile' + (prs.length ? ' b-tile-hot' : '') }, h('span', { class: 'b-tile-label' }, 'Рекорди'), h('span', { class: 'b-tile-value' }, h('span', { class: 'num' }, String(prs.length)), prs.length ? icon('trophy', 18) : null)));

  const ci = rec.checkin;
  const checkin = ci && h('section', { class: 'b-sec' },
    h('h2', { class: 'b-h2' }, 'Перед тренуванням'),
    h('div', { class: 'b-card b-ci' },
      h('div', { class: 'b-ci-item' }, icon('bed', 20), h('div', {}, h('span', { class: 'b-ci-label' }, 'Сон'),
        h('span', { class: 'b-ci-value' }, ci.sleep != null ? `${fmtKg(ci.sleep)} год` : 'не вказано'))),
      h('div', { class: 'b-ci-item' }, icon('bolt', 20), h('div', {}, h('span', { class: 'b-ci-label' }, 'Енергія'),
        h('span', { class: 'b-ci-value' }, ci.energy != null ? `${ci.energy} з 5, ${(ENERGY[ci.energy - 1] || '').toLowerCase()}` : 'не вказано'))),
      rec.where && h('div', { class: 'b-ci-item' }, icon('location', 20), h('div', {}, h('span', { class: 'b-ci-label' }, 'Де'),
        h('span', { class: 'b-ci-value' }, rec.where === 'home' ? 'Вдома' : 'У залі')))),
    (rec.notes || []).length > 0 && h('div', { class: 'b-notes' }, rec.notes.map(n => h('p', { class: 'b-note' }, icon('moon', 16), n))));

  const exList = h('ol', { class: 'b-exlist' }, rec.exercises.map((x, i) => {
    const best = (x.sets || []).reduce((b, t, j) => (!b || t.w > b.w || (t.w === b.w && t.r > b.r) ? { ...t, j } : b), null);
    const swappedName = x.swappedFrom ? (exById(x.swappedFrom)?.nameEn || x.swappedFrom) : null;
    return h('li', { class: 'b-ex' + (x.skipped ? ' is-skipped' : '') },
      h('a', { class: 'b-ex-head', href: `#/exercise/${x.id}`, onclick: e => { e.preventDefault(); go(`#/exercise/${x.id}`); } },
        h('span', { class: 'b-ex-idx num', 'aria-hidden': 'true' }, String(i + 1)),
        h('span', { class: 'b-ex-main' },
          h('span', { class: 'b-ex-name' }, exLabel(x)),
          h('span', { class: 'b-ex-sub' }, MUSCLE[x.muscle] || x.muscle, swappedName && ` · замість ${swappedName}`)),
        prIds.has(x.id) && h('span', { class: 'b-pr-pill sm' }, icon('trophy', 12), 'PR'),
        icon('chevron', 18)),
      (x.pain || x.skipped || x.swappedFrom) && h('div', { class: 'b-ex-tags' },
        x.pain && tag('Біль', 'b-tag-pain'), x.skipped && tag('Пропущено', 'b-tag-skip'), x.swappedFrom && tag('Замінено', 'b-tag-swap')),
      !x.skipped && (x.sets || []).length > 0 && h('div', { class: 'b-sets' }, x.sets.map((t, j) =>
        h('span', { class: 'b-set' + (best && best.j === j ? ' best' : '') },
          h('span', { class: 'b-set-n' }, String(j + 1)),
          h('span', { class: 'num' }, t.w > 0 ? `${fmtKg(t.w)} кг` : 'Власна вага'),
          h('span', { class: 'b-set-x' }, '×'),
          h('span', { class: 'num' }, String(t.r))))));
  }));

  const node = h('div', { class: 'b-page b-detail' },
    heroBar(dayTitle(rec.dayType), '#/progress/activity'),
    h('header', { class: 'b-hero' },
      photo(dayPhoto(rec.dayType), { cls: 'b-hero-img' }),
      h('span', { class: 'b-hero-scrim' }),
      h('div', { class: 'b-hero-text' },
        h('p', { class: 'b-kicker' }, h('i', { class: `b-dot c-${DAY_TYPES[rec.dayType]?.color || 'full'}` }), `${dateLine}, ${fmtTime(rec.date)}`),
        h('h1', { class: 'b-display' }, dayTitle(rec.dayType)))),
    h('div', { class: 'b-body' },
      stats,
      prs.length > 0 && h('section', { class: 'b-sec' },
        h('h2', { class: 'b-h2' }, 'Нові рекорди'),
        h('ul', { class: 'b-card b-list b-prcards' }, prs.map(p => h('li', { class: 'b-row' },
          h('span', { class: 'b-medal gold' }, icon('trophy', 18)),
          h('span', { class: 'b-row-main' }, h('span', { class: 'b-row-title' }, exById(p.id)?.nameEn || p.name),
            h('span', { class: 'b-row-sub' }, p.kind === 'weight' ? `Робоча вага, було ${fmtKg(p.prev)} кг` : `Розрахунковий 1ПМ, було ${fmtKg(p.prev)} кг`)),
          h('span', { class: 'b-row-val' }, h('b', { class: 'num' }, fmtKg(p.value)), h('small', {}, p.kind === 'weight' ? `кг × ${p.reps}` : 'кг 1ПМ')))))),
      h('section', { class: 'b-sec' },
        h('h2', { class: 'b-h2' }, 'Що працювало'),
        h('div', { class: 'b-card b-worked' },
          bodyMap({ heat: recordHeat(rec), view: 'both', size: 190 }),
          h('div', { class: 'b-worked-list' }, st.muscles.map(m => h('span', { class: 'b-mchip' }, h('i', { class: 'b-dot', 'data-m': m }), MUSCLE[m] || m))))),
      h('section', { class: 'b-sec' },
        h('h2', { class: 'b-h2' }, `${rec.exercises.length} ${plural(rec.exercises.length, ['вправа', 'вправи', 'вправ'])}`),
        exList),
      checkin,
      rec.fit && h('section', { class: 'b-sec' },
        h('h2', { class: 'b-h2' }, 'Як підійшло'),
        h('div', { class: 'b-card b-fitrow' },
          h('div', { class: 'b-fit-dots', 'aria-hidden': 'true' }, [1, 2, 3, 4, 5].map(v => h('i', { class: v <= rec.fit ? 'on' : '' }))),
          h('span', {}, `Оцінка ${rec.fit} з 5`)))));
  return { title: dayTitle(rec.dayType), node, chrome: 'back', back: '#/progress/activity', className: 'b-view b-view-hero', onMount: el => wireHero(el, 220) };
}
