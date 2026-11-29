// Finish (#/done/:wid): celebration, count-up stats, PRs, remembered weights, fit rating, share card.
import { h } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { button, barbell, toast, photoFor } from '../ui/components.js';
import { go } from '../core/router.js';
import { load, save } from '../core/state.js';
import { track } from '../core/events.js';
import { fmtKg, fmtDate, plural, fmtInt, volParts } from '../core/format.js';
import { countUp, confetti, stagger, haptic } from '../core/motion.js';
import { FAMILY_COLOR } from '../data/labels.js';
import { splitById } from '../data/splits.js';
import { exName, dayTitle, dayColor } from '../domain/plan.js';

const progress = await import('../domain/progress.js').catch(() => null);

const FIT = ['Зовсім ні', 'Так собі', 'Нормально', 'Добре', 'Ідеально'];

export function finishView(wid) {
  const s = load();
  const rec = s.history.find(r => r.wid === wid);
  if (!rec) { go('#/home', { replace: true }); return null; }
  const done = rec.exercises.filter(x => !x.skipped);
  const volume = Math.round(done.reduce((a, x) => a + x.sets.reduce((b, st) => b + st.w * st.r, 0), 0));
  const sets = done.reduce((a, x) => a + x.sets.length, 0);
  const planned = rec.planned || sets;
  const remembered = done.filter(x => x.sets.length && x.sets[x.sets.length - 1].w > 0);
  // Weight PRs first, then estimated-1RM PRs.
  const prs = (progress?.newPRs ? progress.newPRs(s, rec) : []).sort((a, b) => (a.kind === 'weight' ? 0 : 1) - (b.kind === 'weight' ? 0 : 1));
  const fam = dayColor(rec.dayType);
  const color = FAMILY_COLOR[fam];

  const stat = (label, value, fmt, unit) => {
    const v = h('span', { class: 'fin-v display num' }, fmt(value));
    return { el: h('div', { class: 'fin-stat' }, h('span', { class: 'fin-l' }, label), h('span', { class: 'fin-vrow' }, v, unit && h('span', { class: 'fin-u' }, unit))), v, value, fmt };
  };
  const stats = [
    stat('Час', rec.durationMin, n => fmtInt(n), 'хв'),
    stat('Обсяг', volume, n => volParts(n)[0], volParts(volume)[1]),
    stat('Підходи', sets, n => fmtInt(n), `/ ${planned}`),
    stat('Рекорди', prs.length, n => fmtInt(n), prs.length ? 'PR' : ''),
  ];

  const rate = h('div', { class: 'rate', role: 'radiogroup', 'aria-labelledby': 'rate-label' },
    [1, 2, 3, 4, 5].map(v => h('button', { type: 'button', class: 'rate-btn', role: 'radio', 'aria-checked': String(rec.fit === v), 'aria-label': `${v} з 5`,
      onclick: ev => {
        const first = rec.fit == null; rec.fit = v; save(); haptic(8);
        track('fit_rating', { wid, score: v, first });
        rate.querySelectorAll('.rate-btn').forEach((b, k) => b.setAttribute('aria-checked', String(k + 1 === v)));
        rateLabel.textContent = FIT[v - 1];
      } }, h('span', { class: 'display num' }, String(v)))));
  const rateLabel = h('p', { class: 'rate-now' }, rec.fit ? FIT[rec.fit - 1] : '');

  const canvas = h('canvas', { class: 'fin-confetti', 'aria-hidden': 'true' });
  const node = h('div', { class: `finish c-${fam}` },
    h('div', { class: 'fin-hero' },
      canvas,
      h('div', { class: 'fin-glow', 'aria-hidden': 'true' }),
      h('div', { class: 'fin-bar' }, barbell({ planned: Math.min(planned, 4), done: Math.round((sets / Math.max(planned, 1)) * Math.min(planned, 4)), color, colors: ['#FF5A5F', '#A78BFA', '#FFB020', '#34D399'], width: 300 })),
      h('p', { class: 'kicker accent-text' }, `${dayTitle(rec.dayType)} · ${fmtDate(rec.date)}`),
      h('h1', { class: 'display fin-title' }, 'Workout', h('br'), 'saved'),
      h('p', { class: 'done-line sr' }, `${sets} з ${planned} підходів`)),
    h('div', { class: 'page fin-page' },
      h('div', { class: 'fin-grid' }, stats.map(x => x.el)),
      prs.length > 0 && h('section', { class: 'sect' }, h('div', { class: 'sect-head' }, h('h2', { class: 'sect-title' }, 'Нові рекорди')),
        h('div', { class: 'pr-list' }, prs.map(p => h('div', { class: 'pr-card' },
          h('span', { class: 'pr-ic' }, icon('trophy', 20)),
          h('div', { class: 'min0 grow' }, h('p', { class: 'pr-name' }, exName(p.id) || p.name), h('p', { class: 'pr-sub' }, p.kind === 'weight' ? `Було ${fmtKg(p.prev)} кг` : `Оцінка 1ПМ, було ${fmtKg(p.prev)} кг`)),
          h('span', { class: 'pr-val display num' }, `${fmtKg(p.kind === 'weight' ? p.value : Math.round(p.value))}`, h('small', {}, ' кг')))))),
      remembered.length > 0 && h('section', { class: 'sect' }, h('div', { class: 'sect-head' }, h('h2', { class: 'sect-title' }, 'Запам’ятали на наступний раз')),
        h('ul', { class: 'card card-list mem-list' }, remembered.map(x => h('li', {}, h('span', { class: 'mem-ic' }, icon('rotate', 16)), h('span', { class: 'min0 grow ellip' }, exName(x.id) || x.name),
          h('span', { class: 'num mem-w' }, `${fmtKg(x.sets[x.sets.length - 1].w)} кг`))))),
      h('section', { class: 'card rate-card' },
        h('h2', { class: 'card-title', id: 'rate-label' }, 'Наскільки тренування тобі підійшло?'),
        rate, h('div', { class: 'rate-scale', 'aria-hidden': 'true' }, h('span', {}, FIT[0]), rateLabel, h('span', {}, FIT[4]))),
      h('section', { class: 'card share-card' },
        h('div', { class: 'min0' }, h('h2', { class: 'card-title' }, 'Поділись результатом'), h('p', { class: 'help' }, 'Картка з підсумком — для сторіз або друзів.')),
        button('Поділитися', { variant: 'secondary', icon: 'share', onClick: () => shareCard(rec, { volume, sets, planned, prs: prs.length }) }))));

  const footer = h('a', { class: 'btn btn-primary btn-lg', href: '#/home', onclick: e => { e.preventDefault(); go('#/home', { dir: 'down', replace: true }); } }, h('span', { class: 'btn-label' }, 'Готово'));
  let stop = () => {};
  return {
    title: 'Тренування збережено', chrome: 'none', className: 'full-bleed view-finish', node, footer,
    onMount: el => {
      haptic([30, 60, 30]);
      requestAnimationFrame(() => { stop = confetti(canvas); });
      stats.forEach((x, k) => countUp(x.v, x.value, { fmt: x.fmt, delay: 250 + k * 120, dur: 1100 }));
      stagger(el.querySelectorAll('.fin-page > *'), { step: 80, delay: 200, y: 18, dur: 560 });
    },
    onLeave: () => stop(),
  };
}

// ---------- share card (canvas 1080×1350) ----------
async function renderCard(rec, { volume, sets, planned, prs }) {
  const W = 1080, H = 1350;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const color = FAMILY_COLOR[dayColor(rec.dayType)];
  g.fillStyle = '#0A0A0B'; g.fillRect(0, 0, W, H);
  const p = photoFor(`day:${rec.dayType}`);
  if (p) {
    const img = new Image(); img.src = p.src;
    try {
      await img.decode();
      const r = Math.max(W / img.width, (H * .72) / img.height);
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
  g.fillText(fmtDate(rec.date, { day: 'numeric', month: 'long', year: 'numeric' }).toUpperCase(), 72, 760);
  g.fillStyle = '#F5F5F4'; g.font = 'italic 900 190px "Sofia Sans Extra Condensed", sans-serif';
  g.fillText(dayTitle(rec.dayType).toUpperCase(), 64, 930);
  const cells = [['Час', `${rec.durationMin}`, 'хв'], ['Обсяг', volParts(volume)[0], volParts(volume)[1]], ['Підходи', `${sets}/${planned}`, ''], ['Рекорди', `${prs}`, 'PR']];
  cells.forEach(([l, v, u], k) => {
    const x = 72 + (k % 2) * 480, y = 1050 + Math.floor(k / 2) * 150;
    g.fillStyle = '#A1A1AA'; g.font = '700 28px -apple-system, Manrope, sans-serif'; g.fillText(l, x, y);
    g.fillStyle = '#F5F5F4'; g.font = 'italic 900 96px "Sofia Sans Extra Condensed", sans-serif'; g.fillText(v, x, y + 92);
    const vw = g.measureText(v).width;
    g.fillStyle = '#71717A'; g.font = '700 32px -apple-system, Manrope, sans-serif'; g.fillText(u, x + vw + 12, y + 92);
  });
  g.fillStyle = '#71717A'; g.font = '600 26px -apple-system, Manrope, sans-serif';
  g.fillText(splitById(rec.split)?.name || '', 72, H - 56);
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
