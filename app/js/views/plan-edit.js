// Plan editor (#/plan/edit/<dayType>[/w]): manual edits for one day type, saved to state.planEdits.
// Remove (×), sets/reps steppers, «Додати вправу» (picker limited to what the user's equipment allows), «Скинути зміни».
import { h } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { load, save } from '../core/state.js';
import { go } from '../core/router.js';
import { DAY_TYPES } from '../data/splits.js';
import { MUSCLE } from '../data/labels.js';
import { navHeader, wireHeader, button, toast, confirmSheet } from '../ui/components.js';
import { buildDay, buildDayEdited, sanitizeEdits, hasEdits, blockedAdds, defaultsFor, exById, exName, timedSec, EDIT_SETS, EDIT_REPS } from '../domain/plan.js';
import { ctxFor, variantFor, rebuildActive, defaultWhere } from '../core/session.js';
import { exercisePicker, exTile } from './library.js';

export const planEditHref = (dayType, fromWorkout = false) => `#/plan/edit/${dayType}${fromWorkout ? '/w' : ''}`;

const stepper = (label, value, [lo, hi], onChange) => h('div', { class: 'pe-step' },
  h('span', { class: 'pe-step-l' }, label),
  h('div', { class: 'pe-step-c' },
    h('button', { type: 'button', class: 'pe-step-b', 'aria-label': `${label}: менше`, disabled: value <= lo, onclick: () => onChange(value - 1) }, icon('minus', 18)),
    h('span', { class: 'pe-step-v num' }, String(value)),
    h('button', { type: 'button', class: 'pe-step-b', 'aria-label': `${label}: більше`, disabled: value >= hi, onclick: () => onChange(value + 1) }, icon('plus', 18))));

export function planEditView(dayType, fromWorkout = false) {
  const s = load();
  const dt = DAY_TYPES[dayType];
  if (!dt || !s.profile) { go('#/calendar', { replace: true }); return null; }
  // Today's workout is rebuilt after an edit whenever it is the same day type and not begun, whichever screen opened the editor.
  const live = s.active && s.active.dayType === dayType && (fromWorkout || !s.active.began) ? s.active : null;
  const back = fromWorkout && live ? '#/workout' : '#/calendar';
  const ctx = ctxFor(live ? live.where : defaultWhere());
  const variant = live ? Math.max(0, 'ABC'.indexOf(live.variant || 'A')) : variantFor(dayType);
  const goal = s.profile.goal;

  const edits = () => (s.planEdits[dayType] = sanitizeEdits(s.planEdits[dayType]));
  const base = () => buildDay(dayType, ctx, goal, variant);
  const commit = () => {
    if (!hasEdits(s.planEdits[dayType])) delete s.planEdits[dayType];
    save();
    if (live) rebuildActive();
    paint();
  };
  // Stored only when it differs from the generated plan, so untouched values keep following the goal.
  const setField = (x, key, v) => {
    const e = edits();
    const cur = { ...(e.sets[x.id] || {}), [key]: v };
    const def = base().find(y => y.id === x.id) || defaultsFor(exById(x.id), goal);   // added exercises compare to the goal defaults
    if (def[key] === v) delete cur[key];
    if (Object.keys(cur).length) e.sets[x.id] = cur; else delete e.sets[x.id];
    commit();
  };
  const remove = x => {
    const e = edits();
    if (!e.add.includes(x.id) && buildDayEdited(dayType, ctx, goal, variant, s.planEdits).length <= 1) return;   // a day keeps at least one exercise
    if (e.add.includes(x.id)) e.add = e.add.filter(id => id !== x.id); else if (!e.remove.includes(x.id)) e.remove.push(x.id);
    delete e.sets[x.id];
    commit();
  };
  const addEx = ex => {
    const e = edits();
    if (e.remove.includes(ex.id)) e.remove = e.remove.filter(id => id !== ex.id); else if (!e.add.includes(ex.id) && !base().some(y => y.id === ex.id)) e.add.push(ex.id);
    commit();
    toast(`Додано: ${exName(ex)}`, { tone: 'success' });
  };

  const list = h('div', { class: 'pe-list' });
  const foot = h('div', { class: 'pe-foot' });
  function paint() {
    const plan = buildDayEdited(dayType, ctx, goal, variant, s.planEdits);
    const blocked = blockedAdds(plan, s.planEdits[dayType], ctx);
    const last = plan.length <= 1;
    const blockedCards = blocked.map(b => {
      const e = exById(b.id);
      return h('section', { class: 'card pe-card pe-blocked', 'aria-label': `${exName(e)}: недоступно тут` },
        h('div', { class: 'pe-head' },
          exTile(e, 48),
          h('div', { class: 'pe-main min0' }, h('span', { class: 'pe-name' }, exName(e)), h('span', { class: 'pe-sub' }, MUSCLE[b.muscle])),
          h('button', { type: 'button', class: 'pe-x', 'aria-label': `Прибрати: ${exName(e)}`, onclick: () => remove({ id: b.id }) }, icon('close', 18))),
        h('p', { class: 'pe-why' }, h('b', {}, 'Недоступно тут'), `: ${b.reason}. У тренування не потрапить.`));
    });
    list.replaceChildren(...[...(plan.length || blocked.length ? plan.map(x => {
      const e = exById(x.id); const timed = timedSec(e);
      return h('section', { class: 'card pe-card', 'aria-label': exName(e) },
        h('div', { class: 'pe-head' },
          exTile(e, 48),
          h('div', { class: 'pe-main min0' }, h('span', { class: 'pe-name' }, exName(e)), h('span', { class: 'pe-sub' }, MUSCLE[x.muscle])),
          h('button', { type: 'button', class: 'pe-x', 'aria-label': `Прибрати: ${exName(e)}`, disabled: last, onclick: () => remove(x) }, icon('close', 18))),
        last && h('p', { class: 'pe-hint' }, 'Остання вправа дня: прибрати не можна. Спершу додай іншу.'),
        h('div', { class: 'pe-steps' },
          stepper('Підходи', x.sets, EDIT_SETS, v => setField(x, 'sets', v)),
          timed ? h('div', { class: 'pe-step' }, h('span', { class: 'pe-step-l' }, 'Тримати'), h('span', { class: 'pe-step-v num' }, `${timed} с`))
            : stepper('Повтори', x.reps, EDIT_REPS, v => setField(x, 'reps', v))));
    }) : [h('div', { class: 'card pe-empty' }, h('p', { class: 'b-help' }, 'У цьому дні немає вправ. Додай свою або скинь зміни.'))]), ...blockedCards]);
    foot.replaceChildren(...[
      button('Додати вправу', { icon: 'plus', variant: 'secondary', cls: 'b-full', onClick: add }),
      hasEdits(s.planEdits[dayType]) && button('Скинути зміни', { variant: 'quiet', cls: 'b-full', onClick: reset })].filter(Boolean));
  }
  function add() {
    const have = new Set(buildDayEdited(dayType, ctx, goal, variant, s.planEdits).map(x => x.id));
    exercisePicker({ ctx, exclude: have, title: 'Додати вправу', onPick: addEx });
  }
  async function reset() {
    const ok = await confirmSheet({ title: 'Скинути зміни?', text: `План дня «${dt.name}» стане таким, як складено автоматично.`, ok: 'Скинути', danger: true });
    if (!ok) return;
    delete s.planEdits[dayType]; save();
    if (live) rebuildActive();
    paint();
    toast('Зміни скинуто');
  }
  paint();

  const node = h('div', { class: `b-page b-planedit c-${dt.color}` },
    navHeader({ title: 'Редагувати план', sub: `${dt.name}. Зміни діють на всі наступні тренування цього дня.`, back }),
    list,
    foot);
  return { title: 'Редагувати план', node, chrome: 'back', back, className: 'b-view', onMount: el => wireHeader(el) };
}
