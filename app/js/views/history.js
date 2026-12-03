// Activity feed cards (Strava-like) and workout detail.
import { h } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { load } from '../core/state.js';
import { go } from '../core/router.js';
import { fmtDate, fmtKg, fmtInt, plural, relDay, fmtVolume, volParts } from '../core/format.js';
import { DAY_TYPES } from '../data/splits.js';
import { MUSCLE, ENERGY } from '../data/labels.js';
import { dayPhoto, focusOf } from '../data/photos.js';
import { exById, dayTitle } from '../domain/plan.js';
import { recordStats, newPRs } from '../domain/progress.js';
import { secondaryOf } from '../domain/recovery.js';
import { bodyMap } from '../ui/bodymap.js';
import { countUp } from '../ui/charts.js';
import { navHeader, tabHeader, wireHeader, sheet, sheetHead, button, toast, confirmSheet, term } from '../ui/components.js';
import { load as loadState, save } from '../core/state.js';
import { refresh } from '../core/router.js';
import { track } from '../core/events.js';
import { validateDraft, updateRecord, deleteRecord, NOTE_MAX, EX_NOTE_MAX } from '../domain/history.js';

// Tab-root header: shared component (ui/components.js tabHeader).
export const largeTitle = (title, opts) => tabHeader({ title, ...opts });
// Floating glass back bar for hero screens.
export const goBack = fallback => { if ((history.state?.i || 0) > 0) history.back(); else go(fallback, { dir: 'pop', replace: true }); };
export const heroBar = (title, back, trailing) => navHeader({ title, onBack: () => goBack(back), trailing, large: false, cls: 'b-herobar' });
// Hero screens: the glass bar turns solid once the cover has scrolled away.
export const wireHero = (el, at = 200) => {
  const bar = el.querySelector('.b-herobar');
  if (!bar) return;
  const on = () => bar.classList.toggle('solid', el.scrollTop > at);
  el.addEventListener('scroll', on, { passive: true }); on();
};

export const exLabel = x => exById(x.id)?.name || x.name || x.id;
// One volume format lives in core/format.js; re-exported so existing imports keep working.
export { fmtVolume, volParts };
export const fmtTime = d => new Intl.DateTimeFormat('uk-UA', { hour: '2-digit', minute: '2-digit' }).format(new Date(d));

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
  const when = rel === date ? date : `${rel}, ${date}`;
  const label = `${dayTitle(rec.dayType, rec.variant)}, ${when}. ${st.minutes} хв, ${st.sets} ${plural(st.sets, ['підхід', 'підходи', 'підходів'])}, обсяг ${fmtVolume(vol)}` +
    (prs.length ? `, ${prs.length} ${plural(prs.length, ['рекорд', 'рекорди', 'рекордів'])}` : '') + '.';
  return h('a', { class: `b-act${compact ? ' compact' : ''}`, href: `#/history/${rec.wid}`, 'aria-label': label,
    onclick: e => { e.preventDefault(); go(`#/history/${rec.wid}`); } },
    actCover(rec),
    h('div', { class: 'b-act-cover-text', 'aria-hidden': 'true' },
      prs.length > 0 && h('span', { class: 'b-pr-pill' }, icon('trophy', 14), `${prs.length} PR`),
      h('span', { class: 'b-act-tl' },
        h('span', { class: 'b-act-when' }, when),
        h('span', { class: 'b-act-title' }, h('i', { class: `b-dot c-${DAY_TYPES[rec.dayType]?.color || 'full'}` }), dayTitle(rec.dayType, rec.variant)))),
    h('div', { class: 'b-act-body', 'aria-hidden': 'true' },
      h('div', { class: 'b-act-stats' },
        stat('Час', String(st.minutes), 'хв'),
        stat('Обсяг', ...volParts(vol)),
        stat('Підходи', String(st.sets), st.planned ? `/${st.planned}` : '')),
      tags.length > 0 && h('div', { class: 'b-act-tags' }, tags)));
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
    h('div', { class: 'b-tile' }, h('span', { class: 'b-tile-label' }, term('Обсяг', 'volume')), h('span', { class: 'b-tile-value' },
      countUp(volEl, st.volume, { format: n => (st.volume >= 10000 ? fmtKg(Math.round(n / 100) / 10) : volParts(n)[0]) }), h('small', {}, volParts(st.volume)[1]))),
    h('div', { class: 'b-tile' }, h('span', { class: 'b-tile-label' }, 'Підходи'), h('span', { class: 'b-tile-value' }, h('span', { class: 'num' }, String(st.sets)), h("small", {}, st.planned ? `/${st.planned}` : ""))),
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
    const swappedName = x.swappedFrom ? (exById(x.swappedFrom)?.name || x.swappedFrom) : null;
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
          h('span', { class: 'num' }, String(t.r))))),
      x.note && h('p', { class: 'b-ex-note' }, icon('note', 14), x.note));
  }));

  const node = h('div', { class: 'b-page b-detail' },
    heroBar(dayTitle(rec.dayType, rec.variant), '#/progress/activity', h('button', { type: 'button', class: 'b-editbtn', onclick: () => editSheet(rec.wid) }, 'Редагувати')),
    h('header', { class: 'b-hero' },
      photo(dayPhoto(rec.dayType), { cls: 'b-hero-img' }),
      h('span', { class: 'b-hero-scrim fade' }),
      h('div', { class: 'b-hero-text' },
        h('p', { class: 'b-kicker' }, h('i', { class: `b-dot c-${DAY_TYPES[rec.dayType]?.color || 'full'}` }), `${dateLine}, ${fmtTime(rec.date)}`),
        h('h1', { class: 'b-display' }, dayTitle(rec.dayType, rec.variant)))),
    h('div', { class: 'b-body' },
      stats,
      prs.length > 0 && h('section', { class: 'b-sec' },
        h('h2', { class: 'b-h2' }, 'Нові рекорди'),
        h('ul', { class: 'b-card b-list b-prcards' }, prs.map(p => h('li', { class: 'b-row' },
          h('span', { class: 'b-medal gold' }, icon('trophy', 18)),
          h('span', { class: 'b-row-main' }, h('span', { class: 'b-row-title' }, exById(p.id)?.name || p.name),
            h('span', { class: 'b-row-sub' }, p.kind === 'weight' ? `Робоча вага, було ${fmtKg(p.prev)} кг` : `Розрахунковий максимум на 1 повтор, було ${fmtKg(p.prev)} кг`)),
          h('span', { class: 'b-row-val' }, h('b', { class: 'num' }, fmtKg(p.value)), h('small', {}, p.kind === 'weight' ? `кг × ${p.reps}` : 'кг, макс. на 1 повтор')))))),
      h('section', { class: 'b-sec' },
        h('h2', { class: 'b-h2' }, 'Що працювало'),
        h('div', { class: 'b-card b-worked' },
          bodyMap({ heat: recordHeat(rec), view: 'both', size: 190 }),
          h('div', { class: 'b-worked-list' }, st.muscles.map(m => h('span', { class: 'b-mchip' }, (() => { const d = h('i', { class: 'b-dot', 'data-m': m }); d.style.setProperty('--fam', `var(--c-${DAY_TYPES[rec.dayType]?.color || 'full'})`); return d; })(), MUSCLE[m] || m))))),
      h('section', { class: 'b-sec' },
        h('h2', { class: 'b-h2' }, `${rec.exercises.length} ${plural(rec.exercises.length, ['вправа', 'вправи', 'вправ'])}`),
        exList),
      h('section', { class: 'b-sec' },
        h('h2', { class: 'b-h2' }, 'Нотатка'),
        rec.note
          ? h('button', { type: 'button', class: 'b-card b-notecard', onclick: () => editSheet(rec.wid, 'note') }, h('p', {}, rec.note), icon('chevron', 16))
          : h('button', { type: 'button', class: 'b-card b-notecard empty', onclick: () => editSheet(rec.wid, 'note') }, icon('plus', 18), h('span', {}, 'Додати нотатку'))),
      checkin,
      rec.fit && h('section', { class: 'b-sec' },
        h('h2', { class: 'b-h2' }, 'Як підійшло'),
        h('div', { class: 'b-card b-fitrow' },
          h('div', { class: 'b-fit-dots', 'aria-hidden': 'true' }, [1, 2, 3, 4, 5].map(v => h('i', { class: v <= rec.fit ? 'on' : '' }))),
          h('span', {}, `Оцінка ${rec.fit} з 5`)))));
  return { title: dayTitle(rec.dayType, rec.variant), node, chrome: 'back', back: '#/progress/activity', className: 'b-view b-view-hero', onMount: el => wireHero(el, 220) };
}

// ---------- edit sheet: weights, reps, sets, notes ----------
export function editSheet(wid, focus) {
  const s = loadState();
  const rec = (s.history || []).find(r => r.wid === wid);
  if (!rec) return;
  const draft = {
    note: rec.note || '',
    exercises: rec.exercises.map(x => ({ note: x.note || '', sets: (x.sets || []).map(t => ({ w: String(t.w).replace('.', ','), r: String(t.r) })) })),
  };
  const err = h('p', { class: 'field-error', role: 'alert' });
  const body = h('div', { class: 'b-edit' });
  let close;
  const setRow = (i, j) => {
    const st = draft.exercises[i].sets[j];
    const w = h('input', { class: 'input b-edit-in num', inputmode: 'decimal', 'aria-label': `Вага, підхід ${j + 1}`, value: st.w, oninput: e => { st.w = e.target.value; } });
    const r = h('input', { class: 'input b-edit-in num', inputmode: 'numeric', 'aria-label': `Повторення, підхід ${j + 1}`, value: st.r, oninput: e => { st.r = e.target.value; } });
    return h('div', { class: 'b-edit-set', 'data-at': `${i}-${j}` },
      h('span', { class: 'b-set-n' }, String(j + 1)), w, h('span', { class: 'b-edit-u' }, 'кг'), h('span', { class: 'b-set-x' }, '×'), r,
      h('button', { type: 'button', class: 'b-edit-del', 'aria-label': `Видалити підхід ${j + 1}`, onclick: () => { draft.exercises[i].sets.splice(j, 1); render(); } }, icon('minus', 16)));
  };
  const render = () => {
    body.replaceChildren(
      ...rec.exercises.map((x, i) => h('section', { class: 'b-edit-ex' },
        h('p', { class: 'b-edit-name' }, exLabel(x), x.skipped && h('span', { class: 'b-tag b-tag-skip' }, 'Пропущено')),
        !x.skipped && h('div', { class: 'b-edit-sets' }, draft.exercises[i].sets.map((_, j) => setRow(i, j)),
          h('button', { type: 'button', class: 'b-edit-add', onclick: () => {
            const l = draft.exercises[i].sets; const prev = l[l.length - 1] || { w: '', r: '10' };
            l.push({ ...prev }); render();
          } }, icon('plus', 16), 'Додати підхід')),
        h('textarea', { class: 'input b-edit-note', rows: 1, maxlength: EX_NOTE_MAX, placeholder: 'Нотатка до вправи: побачиш її наступного разу', 'aria-label': `Нотатка: ${exLabel(x)}`,
          oninput: e => { draft.exercises[i].note = e.target.value; } }, draft.exercises[i].note))),
      h('section', { class: 'b-edit-ex' },
        h('p', { class: 'b-edit-name' }, 'Нотатка до тренування'),
        h('textarea', { class: 'input b-edit-note', rows: 3, maxlength: NOTE_MAX, id: 'b-edit-wnote', placeholder: 'Як пройшло, що змінити наступного разу', 'aria-label': 'Нотатка до тренування',
          oninput: e => { draft.note = e.target.value; } }, draft.note)));
  };
  render();
  const commit = () => {
    const v = validateDraft(draft);
    if (!v.ok) {
      err.textContent = v.field === 'weight' ? 'Вага має бути числом від 0 до 300 кг' : 'Повторення: ціле число від 0 до 100';
      track('validation_error', { field: v.field });
      const rowEl = body.querySelector(`[data-at="${v.at[0]}-${v.at[1]}"]`);
      body.querySelectorAll('.b-edit-in.invalid').forEach(i => { i.classList.remove('invalid'); i.removeAttribute('aria-invalid'); });
      const bad = rowEl?.querySelectorAll('input')[v.field === 'weight' ? 0 : 1];   // only the offending field is marked (r1 #13)
      bad?.classList.add('invalid'); bad?.setAttribute('aria-invalid', 'true');
      rowEl?.after(err);                                                          // message sits under its row, not 340px away (r1 #14)
      bad?.focus();
      err.scrollIntoView({ block: 'nearest' });
      return;
    }
    const out = updateRecord(s, wid, draft);
    if (out && out.changed.length) {
      save();
      track('workout_edited', { wid, fields: out.changed });
      toast('Зміни збережено', { tone: 'success' });
    }
    close();
    refresh();
  };
  const del = async () => {
    const ok = await confirmSheet({ title: 'Видалити це тренування?', text: 'Рекорди, обсяг і запам’ятані ваги перерахуються. Це не можна скасувати.', ok: 'Видалити', cancel: 'Залишити', danger: true });
    if (!ok) return;
    deleteRecord(s, wid); save();
    track('workout_deleted', { wid });
    close();
    toast('Тренування видалено', { tone: 'success' });
    go('#/progress/activity', { replace: true });
  };
  close = sheet(h('div', { class: 'sheet-body b-editwrap' },
    sheetHead('Редагувати тренування', { sub: 'Ваги, повторення й нотатки', close: () => close() }),
    body, err,
    button('Зберегти', { size: 'lg', onClick: commit, cls: 'b-full' }),
    button('Видалити тренування', { variant: 'quiet', size: 'lg', cls: 'btn-danger-text b-full', onClick: del })), { label: 'Редагувати тренування', detent: 'large', cls: 'b-sheetx' });
  if (focus === 'note') requestAnimationFrame(() => document.getElementById('b-edit-wnote')?.focus());
}
