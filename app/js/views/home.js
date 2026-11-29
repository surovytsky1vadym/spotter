// Home: date + avatar, next-workout hero, today's plan, this-week rings, recovery map, recent activity.
import { h } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { cover, button, chip, section, ringsFallback, ytThumb, avatar, emptyState } from '../ui/components.js';
import { go } from '../core/router.js';
import { load, save } from '../core/state.js';
import { track } from '../core/events.js';
import { longDate, fmtKg, plural, pl, fmtDate } from '../core/format.js';
import { stagger } from '../core/motion.js';
import { MUSCLE, MUSCLE_FAMILY } from '../data/labels.js';
import { exById, exName, dayColor, dayTitle, estMinutes } from '../domain/plan.js';
import { currentSplit, nextDayType, cycleIndex, planPreview, shortNote } from '../core/session.js';

const opt = p => import(p).catch(() => null);
const [charts, bodymap, recovery, progress, historyMod] = await Promise.all([
  opt('../ui/charts.js'), opt('../ui/bodymap.js'), opt('../domain/recovery.js'), opt('../domain/progress.js'), opt('./history.js'),
]);

export function startTraining() {
  const s = load();
  if (s.active) {
    const i = s.active.exercises.findIndex(x => !x.skipped && x.log.some(l => !l.done));
    go(s.active.began && i >= 0 ? `#/ex/${i}` : '#/workout', { dir: 'push' });
    return;
  }
  go('#/checkin', { dir: 'up' });
}

const famOf = m => MUSCLE_FAMILY[m] || 'full';

function heroCard(s) {
  const sp = currentSplit();
  const dt = nextDayType();
  const { exercises } = planPreview();
  const fam = dayColor(dt);
  const muscles = [...new Set(exercises.map(x => x.muscle))].slice(0, 3);
  const active = s.active;
  const card = h('article', { class: `hero c-${fam}`, 'aria-labelledby': 'hero-title' },
    cover({ key: `day:${active ? active.dayType : dt}`, family: fam, kenBurns: true, scrim: 'bottom', vt: 'hero-cover' }),
    h('div', { class: 'hero-top' },
      h('span', { class: 'chip chip-glass' }, active ? h('span', { class: 'live-dot', 'aria-hidden': 'true' }) : null,
        active ? 'Тренування триває' : `День ${cycleIndex()} з ${sp.days.length} · ${sp.name}`)),
    h('div', { class: 'hero-body' },
      h('p', { class: 'kicker kicker-light' }, active ? 'Продовжуй' : 'Наступне тренування'),
      h('h1', { class: 'display hero-title', id: 'hero-title' }, dayTitle(active ? active.dayType : dt)),
      h('div', { class: 'hero-meta' },
        h('span', { class: 'hero-stat num' }, icon('list', 16), `${exercises.length} ${plural(exercises.length, ['вправа', 'вправи', 'вправ'])}`),
        h('span', { class: 'hero-stat num' }, icon('clock', 16), `~${estMinutes(exercises, s.settings.restSec)} хв`),
        muscles.map(m => h('span', { class: `chip chip-glass chip-dot chip-${famOf(m)}` }, MUSCLE[m]))),
      active
        ? h('a', { class: 'btn btn-white btn-lg hero-cta resume', href: '#/workout', onclick: e => { e.preventDefault(); startTraining(); } },
          h('span', { class: 'btn-label' }, 'Продовжити'), icon('play', 18))
        : h('button', { class: 'btn btn-primary btn-lg hero-cta', type: 'button', onclick: startTraining }, h('span', { class: 'btn-label' }, 'Почати'))));
  return card;
}

function planList(s) {
  const { exercises } = planPreview();
  const rows = exercises.map((x, i) => {
    const e = exById(x.id); const mem = s.lastWeights[x.id];
    return h('li', { class: 'plan-row' },
      h('span', { class: 'plan-idx num', 'aria-hidden': 'true' }, String(i + 1)),
      ytThumb(e.video, { cls: 'plan-thumb' }),
      h('span', { class: 'min0 grow' }, h('span', { class: 'ex-preview-name' }, exName(e)), h('span', { class: 'plan-muscle' }, MUSCLE[x.muscle])),
      h('span', { class: 'ex-preview-meta num' + (mem && !e.bw ? ' has-mem' : '') }, mem && !e.bw ? `${fmtKg(mem.w)} кг` : `${x.sets}×${x.reps}`));
  });
  return section('Сьогодні в плані', [
    h('ol', { class: 'ex-preview card card-list' }, rows),
    exercises.length < 5 && h('p', { class: 'help pad-x' }, shortNote(exercises.length)),
  ], { action: h('span', { class: 'sect-note num' }, `${exercises[0]?.sets || 4} підходи`) });
}

function weekCard(s) {
  const ws = progress?.weekSummary ? progress.weekSummary(s) : { workouts: 0, workoutsTarget: s.settings.days, sets: 0, setsTarget: s.settings.days * 18, checkins: 0, checkinsTarget: s.settings.days };
  const st = progress?.streak ? progress.streak(s) : null;
  const ringsData = [
    { value: ws.workouts, max: ws.workoutsTarget, color: '#FF5A1F', label: 'Тренування' },
    { value: ws.sets, max: ws.setsTarget, color: '#FFB020', label: 'Підходи' },
    { value: ws.checkins, max: ws.checkinsTarget, color: '#34D399', label: 'Самопочуття' },
  ];
  const ring = charts?.rings ? charts.rings({ rings: ringsData, size: 128 }) : ringsFallback({ rings: ringsData, size: 128 });
  const streakN = st ? (typeof st === 'number' ? st : st.weeks ?? st.current ?? st.days ?? 0) : 0;
  const legend = ringsData.map(r => h('li', { class: 'wk-row' },
    h('span', { class: 'wk-dot' }), h('span', { class: 'wk-label' }, r.label),
    h('span', { class: 'wk-val num' }, h('b', {}, String(r.value)), `/${r.max}`)));
  legend.forEach((li, i) => li.querySelector('.wk-dot').style.background = ringsData[i].color);
  return section('Цей тиждень', h('div', { class: 'card week-card' },
    h('div', { class: 'wk-rings' }, ring),
    h('div', { class: 'wk-side' },
      h('ul', { class: 'wk-legend' }, legend),
      h('p', { class: 'wk-streak' }, icon('flame', 16), streakN ? `Серія: ${pl(streakN, ['тиждень', 'тижні', 'тижнів'])}` : 'Почни серію цього тижня'))));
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
      h('p', { class: 'kicker' }, anyLoad ? 'Готові до роботи' : 'Усе свіже'),
      h('p', { class: 'rec-ready' }, anyLoad ? ready.map(m => MUSCLE[m]).join(', ') || 'Дай м’язам день' : 'Жодних слідів навантаження. Саме час почати.'),
      bodymap.heatLegend ? bodymap.heatLegend() : null)),
  { action: h('a', { class: 'sect-link', href: '#/progress', onclick: e => { e.preventDefault(); go('#/progress', { dir: 'fade' }); } }, 'Прогрес') });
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
      text: 'План складено за твоєю метою, досвідом і обладнанням. Після першого тренування тут з’являться ваги й рекорди.' }));
  }
  const cards = recs.map(r => historyMod?.activityCard ? historyMod.activityCard(r, { state: s }) : fallbackCard(r));
  return section('Активність', h('div', { class: 'feed' }, cards),
    { action: h('a', { class: 'sect-link', href: '#/progress/activity', onclick: e => { e.preventDefault(); go('#/progress/activity', { dir: 'fade' }); } }, 'Усі') });
}
const fallbackCard = r => h('a', { class: 'card hist-row', href: `#/history/${r.wid}` }, h('p', { class: 'card-title' }, dayTitle(r.dayType)), h('p', { class: 'hist-sub muted' }, fmtDate(r.date)));

export function homeView() {
  const s = load();
  const node = h('div', { class: 'home' },
    h('header', { class: 'home-head' },
      h('div', { class: 'min0' }, h('p', { class: 'home-date' }, longDate()), h('p', { class: 'home-title' }, 'Огляд')),
      avatar(s.nick, { onClick: () => go('#/profile', { dir: 'fade' }) })),
    h('div', { class: 'page home-page' },
      heroCard(s),
      restBanner(s),
      planList(s),
      weekCard(s),
      recoveryCard(s),
      activity(s)));
  return {
    title: 'Головна', tab: 'home', chrome: 'tabs', className: 'view-home', node,
    onMount: el => stagger(el.querySelectorAll('.home-page > *'), { step: 60, y: 16, dur: 520 }),
  };
}

export { button, chip };
