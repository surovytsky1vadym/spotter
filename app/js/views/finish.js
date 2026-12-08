// Finish (#/done/:wid): celebration, count-up stats, PRs, remembered weights, fit rating, share card.
import { h } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { button, barbell, toast, photoFor } from '../ui/components.js';
import { go } from '../core/router.js';
import { load, save } from '../core/state.js';
import { track } from '../core/events.js';
import { fmtKg, fmtDate, plural, fmtInt, volParts, ofSets } from '../core/format.js';
import { countUp, confetti, stagger, haptic } from '../core/motion.js';
import { FAMILY_COLOR } from '../data/labels.js';
import { splitById, splitLabel } from '../data/splits.js';
import { exName, dayTitle, dayColor, dayLabel, exById } from '../domain/plan.js';
import { prescribe } from '../domain/prescribe.js';
import { nextTime } from '../domain/suggest.js';
import { routineCard } from './routine.js';
import { coolDown } from '../domain/warmup.js';
import { setWorkoutNote, NOTE_MAX } from '../domain/history.js';

const progress = await import('../domain/progress.js').catch(() => null);

// Three tints of one family colour (no rainbow).
function tints(hex) {
  const n = parseInt(hex.slice(1), 16); const c = [n >> 16 & 255, n >> 8 & 255, n & 255];
  const mix = (t, k) => '#' + c.map(v => Math.round(v + (t - v) * k).toString(16).padStart(2, '0')).join('');
  return [hex, mix(255, .35), mix(0, .3)];
}

const FIT = ['Зовсім ні', 'Так собі', 'Нормально', 'Добре', 'Ідеально'];

export function finishView(wid) {
  const s = load();
  const rec = s.history.find(r => r.wid === wid);
  if (!rec) { go('#/home', { replace: true }); return null; }
  const done = rec.exercises.filter(x => !x.skipped);
  const volOf = r => Math.round(progress?.volume ? progress.volume(r) : r.exercises.filter(x => !x.skipped).reduce((a, x) => a + x.sets.reduce((b, st) => b + (Number(st.w) || 0) * (Number(st.r) || 0), 0), 0));   // the one volume function (domain/progress.js), same number on Home, Progress and here
  const volume = volOf(rec);
  const sets = done.reduce((a, x) => a + x.sets.length, 0);
  const planned = rec.planned || sets;
  const remembered = done.filter(x => x.sets.length && x.sets[x.sets.length - 1].w > 0);
  // Weight PRs first, then estimated-1RM PRs.
  const prs = (progress?.newPRs ? progress.newPRs(s, rec) : []).sort((a, b) => (a.kind === 'weight' ? 0 : 1) - (b.kind === 'weight' ? 0 : 1));
  // What changes for this lift next time (double progression: the weight goes up when every set reaches the top of the range).
  const nextUp = x => {
    const e = exById(x.id); if (!e) return null;
    const rx = prescribe(e, { goal: s.profile?.goal || 'gain', level: s.profile?.level || 'beginner', anchor: done[0] === x });
    return nextTime(s, e, rx, id => !!exById(id)?.bw);
  };
  const fam = dayColor(rec.dayType);
  const color = FAMILY_COLOR[fam];

  // Previous session of the same day type (for the delta and the "first of its kind" line).
  const prevSame = [...s.history].filter(r => r.dayType === rec.dayType && r.wid !== rec.wid && new Date(r.date) < new Date(rec.date)).pop();
  const prevVol = prevSame ? volOf(prevSame) : 0;
  const delta = prevVol > 0 ? Math.round((volume / prevVol - 1) * 100) : null;
  const dayName = dayLabel(rec.dayType);
  const cd = coolDown(rec.dayType, s.profile?.injuries || []);
  const vv = h('span', { class: 'fin-hero-num display num' }, volParts(volume)[0]);
  const meta = [`${rec.durationMin} хв`, `${sets}/${planned} ${plural(planned, ['підхід', 'підходи', 'підходів'])}`, prs.length > 0 && `${prs.length} ${plural(prs.length, ['рекорд', 'рекорди', 'рекордів'])}`].filter(Boolean).join(' · ');

  const rate = h('div', { class: 'rate', role: 'radiogroup', 'aria-labelledby': 'rate-label' },
    [1, 2, 3, 4, 5].map(v => h('button', { type: 'button', class: 'rate-btn', role: 'radio', 'aria-checked': String(rec.fit === v), 'aria-label': `${v} з 5`,
      onclick: ev => {
        const first = rec.fit == null; rec.fit = v; save(); haptic(8);
        track('fit_rating', { wid, score: v, first });
        rate.querySelectorAll('.rate-btn').forEach((b, k) => b.setAttribute('aria-checked', String(k + 1 === v)));
        rateLabel.textContent = FIT[v - 1];
      } }, h('span', { class: 'display num' }, String(v)))));
  const rateLabel = h('p', { class: 'rate-now' }, rec.fit ? FIT[rec.fit - 1] : '');

  let noteTimer = 0, pendingNote = null;
  const flushNote = () => {
    clearTimeout(noteTimer);
    if (pendingNote == null) return;
    const t = pendingNote; pendingNote = null;
    if (setWorkoutNote(s, wid, t)) { save(); track('workout_edited', { wid, fields: ['note'] }); }
  };
  const data = { volume, sets, planned, prs: prs.length };
  // One praise line, always: the first workout, a record, a step up, or a plain well done for a small one.
  const praise = s.history.length <= 1 ? 'Перше тренування — найважче. Є!'
    : prs.length ? `${prs.length === 1 ? 'Новий рекорд' : 'Нові рекорди'}. Так тримати!`
    : delta != null && delta > 0 ? 'Більше, ніж минулого разу. Так тримати!'
    : 'Ще одне тренування в запасі. Так тримати!';
  const thumbImg = h('img', { class: 'share-thumb-img', alt: 'Картка з підсумком тренування', width: 90, height: 160 });
  const thumb = h('button', { type: 'button', class: 'share-strip', 'aria-label': 'Поділитися карткою', onclick: () => shareCard(rec, data) },
    h('span', { class: 'share-thumb' }, thumbImg),
    h('span', { class: 'share-strip-text' }, h('span', { class: 'share-strip-t' }, 'Картка для сторіз'), h('span', { class: 'share-strip-s' }, 'Торкнись, щоб поділитися')));
  const canvas = h('canvas', { class: 'fin-confetti', 'aria-hidden': 'true' });
  const node = h('div', { class: `finish c-${fam}` },
    h('div', { class: 'fin-hero' },
      canvas,
      h('div', { class: 'fin-glow', 'aria-hidden': 'true' }),
      h('div', { class: 'fin-bar' }, barbell({ planned: Math.min(planned, 4), done: Math.round((sets / Math.max(planned, 1)) * Math.min(planned, 4)), color, colors: tints(color), width: 300, home: rec.where === 'home' })),
      h('p', { class: 'kicker accent-text' }, `${dayTitle(rec.dayType, rec.variant)} · ${fmtDate(rec.date)}`),
      h('h1', { class: 'display fin-title' }, 'Збережено'),
      h('div', { class: 'fin-hero-vol' }, vv),
      h('p', { class: 'fin-hero-label' }, `${volParts(volume)[1]} піднято за тренування (обсяг)`),
      delta != null && delta > 0 && h('p', { class: 'fin-delta' }, `+${delta}% до минулого ${dayName}`),
      h('p', { class: 'fin-meta num' }, meta),
      h('p', { class: 'fin-praise' }, praise),
      thumb,
      h('p', { class: 'done-line sr' }, `${sets} з ${ofSets(planned)}`)),
    h('div', { class: 'page fin-page' },
      (rec.adapt || []).length > 0 && h('div', { class: 'note note-info note-adapt' }, h('span', { class: 'note-ic' }, icon('sparkle', 18)),
        h('div', { class: 'min0' }, h('p', { class: 'note-sub adapt-h' }, 'Що було змінено під тебе'), rec.adapt.map(n => h('p', { class: 'note-text adapt-line' }, n)))),
      prs.length > 0 && h('section', { class: 'sect' }, h('div', { class: 'sect-head' }, h('h2', { class: 'sect-title' }, 'Нові рекорди')),
        h('div', { class: 'pr-list' }, prs.map(p => h('div', { class: 'pr-card' },
          h('span', { class: 'pr-ic' }, icon('trophy', 20)),
          h('div', { class: 'min0 grow' }, h('p', { class: 'pr-name' }, exName(p.id) || p.name), h('p', { class: 'pr-sub' }, p.kind === 'weight' ? `Було ${fmtKg(p.prev)} кг` : `Розрахунковий максимум на 1 повтор, було ${fmtKg(p.prev)} кг`)),
          h('span', { class: 'pr-val display num' }, `${fmtKg(p.kind === 'weight' ? p.value : Math.round(p.value))}`, h('small', {}, ' кг')))))),
      remembered.some(x => x.sets.length >= 3) && h('section', { class: 'sect' }, h('div', { class: 'sect-head' }, h('h2', { class: 'sect-title' }, 'Запам’ятали ваги для наступного разу')),
        h('ul', { class: 'card card-list mem-list' }, remembered.map(x => {
          const nt = nextUp(x);
          return h('li', {}, h('span', { class: 'mem-ic' }, icon('rotate', 16)), h('span', { class: 'min0 grow' }, h('span', { class: 'ellip mem-n' }, exName(x.id) || x.name), nt && h('span', { class: 'mem-next' }, nt.text)),
            h('span', { class: 'num mem-w' }, `${fmtKg(x.sets[x.sets.length - 1].w)} кг`));
        }))),
      routineCard({ title: 'Заминка', minutes: cd.minutes, moves: cd.moves, spared: cd.spared, state: rec.coolDown, hint: 'спокійна розтяжка', ok: 'Зроблено', doneText: 'Зроблено. Гарна робота', skippedText: 'Пропущено',
        onState: v => { rec.coolDown = v; save(); } }),
      h('section', { class: 'card rate-card' },
        h('h2', { class: 'card-title', id: 'wnote-label' }, 'Нотатка до тренування'),
        h('textarea', { class: 'input fin-note', rows: 2, maxlength: NOTE_MAX, 'aria-labelledby': 'wnote-label', placeholder: 'Як пройшло, що змінити наступного разу',
          oninput: ev => { pendingNote = ev.target.value; clearTimeout(noteTimer); noteTimer = setTimeout(flushNote, 400); },
          onblur: () => flushNote(), onchange: () => flushNote() }, rec.note || '')),
      h('section', { class: 'card rate-card' },
        h('h2', { class: 'card-title', id: 'rate-label' }, 'Як тобі тренування?'),
        rate, rateLabel)));

  const footer = h('div', { class: 'footer-row fin-actions' },
    button('Поділитися', { variant: 'secondary', size: 'lg', icon: 'share', onClick: () => shareCard(rec, data) }),
    h('a', { class: 'btn btn-primary btn-lg', href: '#/home', onclick: e => { e.preventDefault(); flushNote(); go('#/home', { dir: 'down', replace: true }); } }, h('span', { class: 'btn-label' }, 'Готово')));
  let stop = () => {};
  return {
    title: 'Тренування збережено', chrome: 'none', className: 'full-bleed view-finish', node, footer,
    onMount: el => {
      haptic([30, 60, 30]);
      requestAnimationFrame(() => { stop = confetti(canvas); });
      countUp(vv, volume, { fmt: n => (volume >= 10000 ? fmtKg(Math.round(n / 100) / 10) : volParts(Math.round(n))[0]), delay: 250, dur: 1100 });   // same unit all the way: tonnes count in tonnes, never kg first
      renderCard(rec, data).then(b => { if (b) thumbImg.src = URL.createObjectURL(b); }).catch(() => { thumb.hidden = true; });
      stagger(el.querySelectorAll('.fin-page > *'), { step: 80, delay: 200, y: 18, dur: 560 });
    },
    onLeave: () => { stop(); flushNote(); },
  };
}

// ---------- share card (canvas 1080×1350) ----------
async function renderCard(rec, { volume, sets, planned, prs }) {
  const W = 1080, H = 1920, dy = H - 1350;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const color = FAMILY_COLOR[dayColor(rec.dayType)];
  g.fillStyle = '#0A0A0B'; g.fillRect(0, 0, W, H);
  const p = photoFor(`day:${rec.dayType}:${rec.where === 'home' ? 'home' : rec.where === 'gym' ? 'gym' : ''}`);
  if (p) {
    const img = new Image(); img.src = p.src;
    try {
      await img.decode();
      const r = Math.max(W / img.width, (H * .62) / img.height);
      const iw = img.width * r, ih = img.height * r;
      g.drawImage(img, (W - iw) / 2, 0, iw, ih);
    } catch {}
  }
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, 'rgba(10,10,11,.15)'); grad.addColorStop(.45, 'rgba(10,10,11,.35)'); grad.addColorStop(.72, 'rgba(10,10,11,.96)'); grad.addColorStop(1, '#0A0A0B');
  g.fillStyle = grad; g.fillRect(0, 0, W, H);
  await document.fonts?.load?.('italic 900 120px "Sofia Sans Extra Condensed"').catch(() => {});
  g.fillStyle = '#FF5A1F'; g.font = 'italic 900 64px "Sofia Sans Extra Condensed", sans-serif'; g.textBaseline = 'alphabetic';
  g.fillText('SPOTTER', 72, 120);
  g.fillStyle = color; g.font = '700 34px -apple-system, Manrope, sans-serif';
  g.fillText(fmtDate(rec.date, { day: 'numeric', month: 'long', year: 'numeric' }).toUpperCase(), 72, 760 + dy);
  g.fillStyle = '#F5F5F4'; g.font = 'italic 900 190px "Sofia Sans Extra Condensed", sans-serif';
  g.fillText(dayTitle(rec.dayType, rec.variant).toUpperCase(), 64, 930 + dy);
  const cells = [['Час', `${rec.durationMin}`, 'хв'], ['Обсяг', volParts(volume)[0], volParts(volume)[1]], ['Підходи', `${sets}/${planned}`, ''], ['Рекорди', `${prs}`, 'PR']];
  cells.forEach(([l, v, u], k) => {
    const x = 72 + (k % 2) * 480, y = 1050 + dy + Math.floor(k / 2) * 150;
    g.fillStyle = '#A1A1AA'; g.font = '700 28px -apple-system, Manrope, sans-serif'; g.fillText(l, x, y);
    g.fillStyle = '#F5F5F4'; g.font = 'italic 900 96px "Sofia Sans Extra Condensed", sans-serif'; g.fillText(v, x, y + 92);
    const vw = g.measureText(v).width;
    g.fillStyle = '#71717A'; g.font = '700 32px -apple-system, Manrope, sans-serif'; g.fillText(u, x + vw + 12, y + 92);
  });
  g.fillStyle = '#71717A'; g.font = '600 26px -apple-system, Manrope, sans-serif';
  g.fillText(splitLabel(splitById(rec.split)), 72, H - 56);
  return new Promise(res => c.toBlob(b => res(b), 'image/png'));
}

async function shareCard(rec, data) {
  let blob;
  try { blob = await renderCard(rec, data); } catch { toast('Не вдалося створити картку', { tone: 'error' }); return; }
  if (!blob) return;
  const file = new File([blob], `spotter-${rec.wid}.png`, { type: 'image/png' });
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: 'Spotter', text: `${dayTitle(rec.dayType)} — готово` });
      track('share_card', { method: 'share' });
      return;
    }
  } catch (err) { if (err && err.name === 'AbortError') return; }
  const url = URL.createObjectURL(blob);
  const a = h('a', { href: url, download: file.name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  track('share_card', { method: 'download' });
  toast('Картку збережено', { tone: 'ok' });
}

export { plural };
