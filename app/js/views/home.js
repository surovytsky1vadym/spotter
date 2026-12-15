// Home: date + avatar, next-workout hero, today's plan, this-week rings, recovery map, recent activity.
import { h } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { cover, button, chip, section, ringsFallback, muscleDot, avatar, emptyState, tabHeader } from '../ui/components.js';
import { go } from '../core/router.js';
import { load, save } from '../core/state.js';
import { track } from '../core/events.js';
import { longDate, fmtVolume, fmtKg, plural, pl, fmtDate, rangeLabel } from '../core/format.js';
import { stagger } from '../core/motion.js';
import { MUSCLE, MUSCLE_FAMILY } from '../data/labels.js';
import { exById, exName, dayColor, dayTitle, estMinutes } from '../domain/plan.js';
import { setsRepsOf } from '../domain/prescribe.js';
import { splitLabel } from '../data/splits.js';
import { planDates } from '../domain/calendar.js';
import { planEditHref } from './plan-edit.js';
import { navHeader, wireHeader } from '../ui/components.js';
import { variantLetter, currentSplit, nextDayType, cycleIndex, planPreview, weekPlanSets, shortNote, adaptationLines, trainingLocation, movedDue } from '../core/session.js';
import { missedCard, manualMissedLink, whenLabel } from './missed.js';

const opt = p => import(p).catch(() => null);
const [charts, bodymap, recovery, progress, historyMod] = await Promise.all([
  opt('../ui/charts.js'), opt('../ui/bodymap.js'), opt('../domain/recovery.js'), opt('../domain/progress.js'), opt('./history.js'),
]);

export function startTraining() {
  const s = load();
  if (s.active) {
    go('#/workout', { dir: 'push' }); // overview shows progress, then "Продовжити"
    return;
  }
  go('#/checkin', { dir: 'up' });
}

const famOf = m => MUSCLE_FAMILY[m] || 'full';

// «· сьогодні» / «· завтра» / «· у середу»: when the next session falls, from nextSlot (the one source Home, the plan list, #/next and the calendar share).
function whenKicker(s) {
  const slot = nextSlot(s);
  return slot ? ` · ${slot.label}` : '';
}
function heroCard(s) {
  const sp = currentSplit();
  const dt = nextDayType();
  const { exercises, variant } = planPreview();
  const fam = dayColor(dt);
  const muscles = [...new Set(exercises.map(x => x.muscle))].slice(0, 3);
  const active = s.active;
  const card = h('article', { class: `hero c-${fam}`, 'aria-labelledby': 'hero-title' },
    cover({ key: `day:${active ? active.dayType : dt}`, family: fam, kenBurns: true, scrim: 'bottom', vt: 'hero-cover' }),
    h('div', { class: 'hero-top' },
      h('span', { class: 'chip chip-glass' }, active ? h('span', { class: 'live-dot', 'aria-hidden': 'true' }) : null,
        active ? 'Тренування триває' : movedDue() ? 'Перенесене тренування' : `День ${cycleIndex()} з ${sp.days.length} · ${splitLabel(sp)}`)),
    h('div', { class: 'hero-body' },
      h('p', { class: 'kicker kicker-light' }, active ? 'Продовжуй' : `Наступне тренування${whenKicker(s)}`),
      h('h1', { class: 'display hero-title', id: 'hero-title' }, dayTitle(active ? active.dayType : dt, active ? active.variant : variant)),
      h('div', { class: 'hero-meta' },
        h('span', { class: 'hero-stat num' }, icon('list', 16), `${exercises.length} ${plural(exercises.length, ['вправа', 'вправи', 'вправ'])}`),
        h('span', { class: 'hero-stat num' }, icon('clock', 16), `~${estMinutes(exercises, s.settings)} хв`),
        muscles.map(m => h('span', { class: `chip chip-glass chip-dot chip-${famOf(m)}` }, MUSCLE[m]))),
      active
        ? h('a', { class: 'btn btn-white btn-lg hero-cta resume', href: '#/workout', onclick: e => { e.preventDefault(); startTraining(); } },
          h('span', { class: 'btn-label' }, 'Продовжити'), icon('play', 18))
        : h('button', { class: 'btn btn-primary btn-lg hero-cta', type: 'button', onclick: startTraining }, h('span', { class: 'btn-label' }, 'Почати'))));
  return card;
}

// The next session = the first planned date from today on, exactly the calendar's first planned row (today counts: the calendar
// offers today's session even on a day off, and Home offers the same one) → { date, days, label } | null.
export function nextSlot(s, now = new Date()) {
  const d = planDates(s, now, 4).find(x => x.planned && !x.past);
  if (!d) return null;
  const days = Math.round((new Date(d.date.getFullYear(), d.date.getMonth(), d.date.getDate()) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
  return { date: d.date, days, label: whenLabel(d.date, now) };
}
const nextWhen = s => nextSlot(s)?.label || 'наступного разу';

const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
const todayRec = s => [...s.history].reverse().find(r => sameDay(r.date, new Date()));

function doneCard(s, rec) {
  const fam = dayColor(rec.dayType);
  const vol = progress?.volume ? progress.volume(rec) : 0;
  const prs = progress?.newPRs ? progress.newPRs(s, rec).length : 0;
  const meta = [`${rec.durationMin} хв`, fmtVolume(vol), prs > 0 && `${prs} ${plural(prs, ['рекорд', 'рекорди', 'рекордів'])}`].filter(Boolean).join(' · ');
  const nx = nextDayType(), when = nextWhen(s);
  return h('div', { class: 'done-wrap' },
    h('article', { class: `hero hero-done c-${fam}`, 'aria-labelledby': 'hero-title' },
      cover({ key: `day:${rec.dayType}`, family: fam, scrim: 'bottom' }),
      h('div', { class: 'hero-body' },
        h('p', { class: 'kicker kicker-light' }, 'Зроблено'),
        h('h1', { class: 'display hero-title', id: 'hero-title' }, dayTitle(rec.dayType, rec.variant)),
        h('p', { class: 'hero-done-meta num' }, meta),
        h('a', { class: 'btn btn-glass btn-lg done-cta', href: `#/history/${rec.wid}`, onclick: e => { e.preventDefault(); go(`#/history/${rec.wid}`, { dir: 'push' }); } },
          h('span', { class: 'btn-label' }, 'Переглянути')))),
    nx && h('button', { type: 'button', class: 'next-row card', onclick: () => go('#/next', { dir: 'push' }) }, h('span', { class: 'next-ic' }, icon('calendar', 18)),
      h('span', { class: 'min0 grow' }, `Далі: ${dayTitle(nx, variantLetter())}${when ? ', ' + when : ''}`), icon('chevron', 18)));
}

function weekRecap(s) {
  if (!progress?.weekSummary) return null;
  const ws = progress.weekSummary(s);
  const now = new Date();
  if (!ws.workouts || !(now.getDay() === 0 || ws.workouts >= ws.workoutsTarget)) return null;
  const start = progress.weekStart(now);
  const recs = s.history.filter(r => new Date(r.date) >= start);
  const prs = recs.reduce((a, r) => a + (progress.newPRs ? progress.newPRs(s, r).length : 0), 0);
  const vol = {};
  recs.forEach(r => r.exercises.forEach(x => { if (!x.skipped) vol[x.muscle] = (vol[x.muscle] || 0) + x.sets.reduce((b, st) => b + (Number(st.w) || 0) * (Number(st.r) || 0), 0); }));
  const top = Object.entries(vol).sort((a, b) => b[1] - a[1])[0]?.[0];
  const text = `Тиждень: ${ws.workouts}/${ws.workoutsTarget}, ${ws.sets} ${plural(ws.sets, ['підхід', 'підходи', 'підходів'])}${prs > 0 ? `, ${prs} ${plural(prs, ['рекорд', 'рекорди', 'рекордів'])}` : ''}${top ? `, ${MUSCLE[top]} найсильніше` : ''}`;
  return h('div', { class: 'card week-recap' }, h('span', { class: 'next-ic' }, icon('trophy', 18)), h('p', { class: 'min0 grow' }, text));
}

// The day's real total: «19 підходів» (the sum of every exercise's sets, the same number the workout screen counts).
function setsNote(exercises) {
  const n = exercises.reduce((a, x) => a + x.sets, 0);
  return n ? `${n} ${plural(n, ['підхід', 'підходи', 'підходів'])}` : '';
}

// Plan rows open the exercise page (technique video, cues, history); back returns here.
function planRows(exercises, s) {
  return exercises.map((x, i) => {
    const e = exById(x.id); const mem = s.lastWeights[x.id];
    const href = `#/exercise/${x.id}`;
    return h('li', { class: 'plan-li' }, h('a', { class: 'plan-row', href, onclick: ev => { ev.preventDefault(); go(href, { dir: 'push' }); } },
      h('span', { class: 'plan-idx num', 'aria-hidden': 'true' }, String(i + 1)),
      muscleDot(e),
      h('span', { class: 'min0 grow' }, h('span', { class: 'ex-preview-name' }, exName(e)), h('span', { class: 'plan-muscle' }, MUSCLE[x.muscle])),
      h('span', { class: 'ex-preview-meta num' + (mem && !e.bw ? ' has-mem' : '') }, mem && !e.bw ? `${fmtKg(mem.w)} кг` : setsRepsOf(x)),
      icon('chevron', 16)));
  });
}

function planList(s, done = false) {
  const { exercises, baseCount, dayType } = planPreview();
  const rows = planRows(exercises, s);
  return section(done || nextSlot(s)?.days !== 0 ? 'Далі в плані' : 'Сьогодні в плані', [
    h('ol', { class: 'ex-preview card card-list' }, rows),
    baseCount < 5 && h('p', { class: 'help pad-x' }, shortNote(baseCount)),   // the generated plan, not the user's own removals
    adaptationLines().map(n => h('p', { class: 'help pad-x adapt-line' }, n)),
  ], { action: h('span', { class: 'sect-actions' }, h('span', { class: 'sect-note num' }, setsNote(exercises)),
    dayType && h('a', { class: 'sect-link', href: planEditHref(dayType), onclick: e => { e.preventDefault(); go(planEditHref(dayType), { dir: 'push' }); } }, 'Редагувати')) });
}

// «Далі»: a read-only look at the next planned workout (rotation's next day) with its date; «Почати» opens today's check-in.
export function nextDayView() {
  const s = load();
  const { exercises, dayType, variant } = planPreview();
  if (!dayType) { go('#/home', { replace: true }); return null; }
  const slot = nextSlot(s);
  const when = slot ? slot.label : 'наступного разу';
  const node = h('div', { class: 'b-page next-page' },
    navHeader({ title: dayTitle(dayType, variant), sub: `${when[0].toUpperCase()}${when.slice(1)} · ${exercises.length} ${plural(exercises.length, ['вправа', 'вправи', 'вправ'])} · ~${estMinutes(exercises, s.settings)} хв`, back: '#/home' }),
    h('div', { class: 'next-body' },
      h('ol', { class: 'ex-preview card card-list' }, planRows(exercises, s)),
      adaptationLines().map(n => h('p', { class: 'help pad-x adapt-line' }, n)),
      h('a', { class: 'sect-link next-edit', href: planEditHref(dayType), onclick: e => { e.preventDefault(); go(planEditHref(dayType), { dir: 'push' }); } }, 'Редагувати план')));
  return { title: dayTitle(dayType, variant), node, chrome: 'back', back: '#/home', className: 'b-view', onMount: el => wireHeader(el),
    footer: button(s.active ? 'Продовжити' : 'Почати', { size: 'lg', onClick: startTraining }) };
}

function weekCard(s) {
  const ws = progress?.weekSummary ? progress.weekSummary(s) : { workouts: 0, workoutsTarget: s.settings.days, sets: 0, setsTarget: s.settings.days * 18, checkins: 0, checkinsTarget: s.settings.days };
  const st = progress?.streak ? progress.streak(s) : null;
  const planSets = weekPlanSets();   // the target is the plan's own sets for one pass of the split
  const ringsData = [
    { value: ws.workouts, max: ws.workoutsTarget, color: '#FF5A1F', label: 'Тренування' },
    { value: ws.sets, max: planSets || ws.setsTarget, color: '#FFB020', label: 'Підходи' },
    { value: ws.checkins, max: ws.checkinsTarget, color: '#34D399', label: 'Чек-іни' },
  ];
  const ring = charts?.rings ? charts.rings({ rings: ringsData, size: 128 }) : ringsFallback({ rings: ringsData, size: 128 });
  const streakN = st ? (typeof st === 'number' ? st : st.weeks ?? st.current ?? st.days ?? 0) : 0;
  const legend = ringsData.map(r => h('li', { class: 'wk-row' },
    h('span', { class: 'wk-dot' }), h('span', { class: 'wk-label' }, r.label),
    h('span', { class: 'wk-val num' }, h('b', {}, String(r.value)), h('span', { class: 'wk-of' }, `/${r.max}`))));
  legend.forEach((li, i) => li.querySelector('.wk-dot').style.background = ringsData[i].color);
  return section('Цей тиждень', h('div', { class: 'card week-card' },
    h('div', { class: 'wk-rings' }, ring),
    h('div', { class: 'wk-side' },
      h('ul', { class: 'wk-legend' }, legend)),
    h('p', { class: 'help wk-note' }, 'Ціль по підходах: усі підходи твого плану на тиждень.'),
    streakN > 0 && h('p', { class: 'wk-streak' }, icon('flame', 16), `Серія: ${pl(streakN, ['тиждень', 'тижні', 'тижнів'])}`)),
  { action: h('a', { class: 'sect-link', href: '#/calendar', onclick: e => { e.preventDefault(); go('#/calendar'); } }, 'Календар') });
}

function recoveryCard(s) {
  if (!bodymap?.bodyMap || !recovery?.fatigue) return null;
  const heat = recovery.fatigue(s);
  const ready = recovery.readyMuscles(s).filter(m => !['side_delts', 'rear_delts'].includes(m)).slice(0, 4);
  const map = bodymap.bodyMap({ heat, view: 'both', size: 150, toggle: false, mini: false, label: 'Відновлення м’язів' });
  const anyLoad = Object.values(heat).some(v => v > 0.05);
  return section('Відновлення', h('div', { class: 'card recovery-card' },
    h('div', { class: 'rec-map' }, map),
    h('div', { class: 'rec-side' },
      h('p', { class: 'kicker' }, anyLoad ? 'Можна тренувати' : 'Усе свіже'),
      h('p', { class: 'rec-ready' }, anyLoad ? ready.map(m => MUSCLE[m]).join(', ') || 'Дай м’язам день' : 'Усі м’язи відпочили.'))),
  { action: h('a', { class: 'sect-link', href: '#/progress', onclick: e => { e.preventDefault(); go('#/progress', { dir: 'fade' }); } }, 'Усе') });
}

// Gym users who never opened «Мій зал»: one dismissible card (the choice is remembered).
function gymCard(s) {
  if (s.gym !== null || s.dismissed?.gymCard || !s.profile || trainingLocation() === 'home') return null;
  const card = h('div', { class: 'card gym-card-home' },
    h('span', { class: 'next-ic' }, icon('machine', 18)),
    h('a', { class: 'min0 grow gch-main', href: '#/settings/gym', onclick: e => { e.preventDefault(); go('#/settings/gym', { dir: 'push' }); } },
      h('span', { class: 'gch-title' }, 'Уточни тренажери в залі (необов’язково)'),
      h('span', { class: 'gch-text' }, 'Познач тренажери, які там є, і план підбиратиме лише їх.')),
    h('button', { type: 'button', class: 'gch-x', 'aria-label': 'Сховати підказку', onclick: () => { (s.dismissed ||= {}).gymCard = true; save(); card.remove(); } }, icon('close', 16)));
  return card;
}

function restBanner(s) {
  const sug = recovery?.restDaySuggestion ? recovery.restDaySuggestion(s) : null;
  if (!sug || s.active) return null;
  const key = new Date().toDateString() + sug.reason;
  if (s._restShown !== key) { s._restShown = key; save(); track('rest_day_suggested', { reason: sug.reason }); }
  return h('div', { class: 'rest-banner' }, h('span', { class: 'rest-ic' }, icon('moon', 20)),
    h('div', { class: 'min0' }, h('p', { class: 'rest-title' }, 'Може, день відпочинку?'), h('p', { class: 'rest-text' }, sug.text)));
}

function activity(s) {
  const recs = [...s.history].reverse().slice(0, 3);
  if (!recs.length) {
    return section('Активність', emptyState({ cls: 'memory', title: 'Ще немає збережених результатів',
      text: 'Після першого тренування тут з’являться ваги й рекорди.' }));
  }
  const cards = recs.map(r => historyMod?.activityCard ? historyMod.activityCard(r, { state: s }) : fallbackCard(r));
  return section('Активність', h('div', { class: 'feed' }, cards),
    { action: h('a', { class: 'sect-link', href: '#/progress/activity', onclick: e => { e.preventDefault(); go('#/progress/activity', { dir: 'fade' }); } }, 'Усі') });
}
const fallbackCard = r => h('a', { class: 'card hist-row', href: `#/history/${r.wid}` }, h('p', { class: 'card-title' }, dayTitle(r.dayType)), h('p', { class: 'hist-sub muted' }, fmtDate(r.date)));

// Keep the hero meta on one line: drop trailing muscle chips until the row fits.
function fitMeta(el) {
  const run = () => {
    const m = el.querySelector('.hero-meta'); if (!m) return;
    const kids = [...m.children]; kids.forEach(k => { k.hidden = false; });
    if (!m.clientWidth) return;
    for (let i = kids.length - 1; i >= 2 && m.scrollWidth > m.clientWidth + 0.5; i--) kids[i].hidden = true;
  };
  run(); document.fonts?.ready?.then(run);
  const m = el.querySelector('.hero-meta');
  if (m && typeof ResizeObserver !== 'undefined') {
    let w = m.clientWidth;
    new ResizeObserver(() => { const nw = m.clientWidth; if (nw && nw !== w) { w = nw; run(); } }).observe(m);
  }
}

// Header title = the state of the day (the date stays as the kicker)
export function homeTitle(s, now = new Date()) {
  if (s.active) return 'Продовжимо?';
  if (s.history.some(r => sameDay(r.date, now))) return 'Тренування зроблено';
  return nextSlot(s, now)?.days === 0 ? 'Тренування дня' : 'День відпочинку';
}

export function homeView() {
  const s = load();
  const doneRec = s.active ? null : todayRec(s);
  const hd = tabHeader({ title: homeTitle(s), kicker: longDate(), trailing: avatar(s.nick, { onClick: () => go('#/profile', { dir: 'fade' }) }) });
  const ask = doneRec || s.active ? null : missedCard();
  const node = h('div', { class: 'home' },
    hd.node,
    h('div', { class: 'page home-page' + (ask ? ' has-missed' : '') },
      ask,
      doneRec ? doneCard(s, doneRec) : heroCard(s),
      doneRec ? weekRecap(s) : null,
      doneRec ? null : restBanner(s),
      doneRec ? null : gymCard(s),
      weekCard(s),
      doneRec || s.active || ask ? null : manualMissedLink(),
      recoveryCard(s),
      planList(s, !!doneRec),
      activity(s)));
  return {
    title: 'Головна', tab: 'home', chrome: 'tabs', className: 'view-home tab-root', node,
    onMount: el => { hd.onMount(el); fitMeta(el); stagger(el.querySelectorAll('.home-page > *'), { step: 60, y: 16, dur: 520 }); },
  };
}

export { button, chip };
