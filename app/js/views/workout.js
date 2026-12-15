// Active workout (#/ex/:i): immersive pager, elapsed timer, segmented progress, set table,
// rest timer pill, video player sheet, Quick Swap (S4), pick exercise, pain toggle, skip.
import { h, svg } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { term, button, chip, sheet, sheetHead, confirmSheet, toast, barbell, ytThumb, fieldError, tag, playerPoster } from '../ui/components.js';
import { go, refresh } from '../core/router.js';
import { load, save, status } from '../core/state.js';
import { saveRefusedText } from '../ui/safety.js';
import { track } from '../core/events.js';
import { fmtKg, plural, clock } from '../core/format.js';
import { haptic, animate, EASE, reduced } from '../core/motion.js';
import { reasonsFor, acceptSub } from '../domain/swapmemory.js';
import { MUSCLE, MUSCLE_ACC, MUSCLE_FAMILY, SWAP_REASONS, FAMILY_COLOR, EQUIPMENT, AREAS } from '../data/labels.js';
import { followUpLevel } from '../domain/pain.js';
import { exById, exName, dayColor, dayTitle, needsOf, timedSec } from '../domain/plan.js';
import { lastExerciseNote, EX_NOTE_MAX } from '../domain/history.js';
import { adviseFor, adviseBodyweight, repGoal, targetReps, stepFor, coldRank } from '../domain/suggest.js';
import { probeResult, progWhyText } from '../domain/progression.js';
import { calibrate, implOf, normEquip, whyText, incFor } from '../domain/loads.js';
import { usesPlates, platesPerSide, syncWarmups, PLATES } from '../domain/barbell.js';
import { restFor, prescriptionLine, restLabel, restWhy, setsRepsOf, reserveText } from '../domain/prescribe.js';
import { ctxFor, backoffKg, quickSwap, pickExercise, easierFor, recordPain, regionsFor, painCap, skipSlot, cancelWorkout, addSet, removeSet, restoreSet, removableIndex, MAX_SETS, firstInvalid, untouchedSlots, commitWorkout, parseWeight, WEIGHT_ERR } from '../core/session.js';

const lib = await import('./library.js').catch(() => null);

// Cross-screen UI state (invalid weight to highlight after a blocked Save).
export const ui = { errorAt: null };

// iOS drops a selection made inside the focus event itself: select on the next tick.
const selectAll = ev => { const t = ev.target; setTimeout(() => { try { t.select(); t.setSelectionRange(0, 99); } catch { /* not selectable */ } }, 0); };

export const doneSets = x => x.log.filter(l => l.done).length;
export const totals = w => ({
  done: w.exercises.reduce((a, x) => a + (x.skipped ? 0 : doneSets(x)), 0),
  total: w.exercises.filter(x => !x.skipped).reduce((a, x) => a + x.sets, 0),
});

// «Завжди Y замість X?» after the same swap in two workouts.
export function offerSub(offer) {
  if (!offer) return;
  setTimeout(() => confirmSheet({ title: `Завжди ${exName(offer.to)} замість ${exName(offer.from)}?`, text: 'Наступні плани братимуть цю вправу. Змінити це можна в профілі.', ok: 'Так, завжди', cancel: 'Ні, дякую', ic: 'swap' })
    .then(ok => { if (!ok) return; const s = load(); acceptSub(s, offer.from, offer.to); save(); track('settings_changed', { field: 'sub', from: offer.from, to: offer.to }); toast('Запам’ятали заміну', { tone: 'ok' }); }), 450);
}

export function openPicker(i, source) {
  const s = load(); const w = s.active; const x = w.exercises[i];
  const onPick = e => { const r = pickExercise(i, e.id, source); toast(`${exName(e)} у плані`, { tone: 'ok' }); refresh(); offerSub(r?.offer); };
  if (lib?.exercisePicker) {
    lib.exercisePicker({ muscle: x.muscle, exclude: w.exercises.filter(y => y !== x).map(y => y.id), ctx: ctxFor(w.where), current: x.id, onPick, title: 'Обрати вправу' });
  } else toast('Список вправ ще завантажується');
}

// Validate → confirm untouched → save → finish screen.
export async function saveFlow() {
  const s = load(); const w = s.active;
  if (!w) return;
  const bad = firstInvalid(w);
  if (bad) {
    track('validation_error', { field: 'weight' });
    ui.errorAt = bad;
    go(`#/ex/${bad[0]}`, { dir: 'push' });
    toast(WEIGHT_ERR, { tone: 'error' });
    return;
  }
  const untouched = untouchedSlots(w);
  if (untouched.length === w.exercises.length) { toast('Познач хоча б один виконаний підхід', { tone: 'error' }); return; }
  // Batch 13: a token session (one set, one minute) is not a workout and must not feed the streak or the week goal: under a third of the planned sets → offer to discard.
  const t = totals(w);
  if (t.total > 0 && t.done < Math.ceil(t.total / 3)) {
    const drop = await confirmSheet({ title: 'Це ще не тренування', text: `Виконано ${t.done} з ${t.total} підходів. Таке не зарахуємо як тренування й не додамо до серії. Скинути його чи продовжити?`, ok: 'Скинути тренування', cancel: 'Продовжити', danger: true, ic: 'info' });
    if (drop) { stopRest(); cancelWorkout(); go('#/home', { dir: 'down', replace: true }); }
    return;
  }
  if (untouched.length) {
    const n = untouched.length;
    const ok = await confirmSheet({ title: `${n} ${plural(n, ['вправа', 'вправи', 'вправ'])} без підходів`, text: n === 1 ? 'Вона збережеться як пропущена.' : 'Вони збережуться як пропущені.', ok: 'Зберегти', cancel: 'Повернутися', ic: 'info' });
    if (!ok) return;
  }
  stopRest();
  const rec = commitWorkout();
  if (!rec) { toast(saveRefusedText(status()), { tone: 'error', ms: 6000 }); return; }
  go(`#/done/${rec.wid}`, { dir: 'up', replace: true });
}

export async function cancelFlow() {
  const ok = await confirmSheet({ title: 'Скасувати тренування?', text: 'Внесені ваги не збережуться, і наступного разу їх не буде в плані.', ok: 'Скасувати тренування', cancel: 'Продовжити', danger: true, ic: 'close' });
  if (!ok) return;
  stopRest();
  cancelWorkout();
  go('#/home', { dir: 'down', replace: true });
}

// «3 × 8–10 · ще 2 в запасі» (a top-set scheme says so: one heavy set, then lighter ones).
function setsTitle(x, timed) {
  const rx = x.rx, unit = timed ? ' с' : '';
  if (rx.scheme === 'top' && x.sets >= 2) return `1 головний + ${x.sets - 1} ${plural(x.sets - 1, ['легший', 'легші', 'легших'])} по ${rx.range[0]} · ${reserveText(rx)}`;
  return prescriptionLine({ ...x, rx }) + unit;
}

// ---------- rest timer (floating pill, survives page changes) ----------
// Works from an end timestamp, so backgrounding the app cannot stall it. At zero: beep (Web Audio, unlocked on a tap), vibration,
// a system notification when the app is hidden, and a visible «Час! Наступний підхід» state that stays until tapped or the next set is logged.
const rest = { endAt: 0, total: 0, el: null, raf: 0, done: false, active: false, key: null, timeout: 0 };
const R = 15, C = 2 * Math.PI * R;
let audio = null;
// Call from a user tap (the set check): iOS only lets a context start from a gesture.
export function unlockAudio() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    audio = audio || new AC();
    if (audio.state === 'suspended') audio.resume().catch(() => {});
  } catch { /* no sound: the visual end state still shows */ }
}
function beep() {
  try {
    if (!audio) return;
    if (audio.state === 'suspended') audio.resume().catch(() => {});
    const t0 = audio.currentTime;
    [0, 0.28, 0.56].forEach((d, k) => {
      const o = audio.createOscillator(), g = audio.createGain();
      o.type = 'sine'; o.frequency.value = k === 2 ? 1040 : 784;
      g.gain.setValueAtTime(0.0001, t0 + d); g.gain.exponentialRampToValueAtTime(0.35, t0 + d + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.22);
      o.connect(g); g.connect(audio.destination); o.start(t0 + d); o.stop(t0 + d + 0.25);
    });
  } catch { /* ignore */ }
}
const NOTIF_ASKED = 'spotter-notif-asked';
// Asked once, politely, from a tap on the toast button; never on load. Only when the browser can still ask.
export function offerNotifications() {
  try {
    if (typeof Notification === 'undefined' || Notification.permission !== 'default' || localStorage.getItem(NOTIF_ASKED)) return;
    localStorage.setItem(NOTIF_ASKED, '1');
    document.documentElement.classList.add('rest-ask');
    toast('Сповістити, коли пауза закінчиться?', { ms: 6000, action: { label: 'Так', onClick: () => { try { Notification.requestPermission(); } catch { /* ignore */ } } } });
  } catch { /* storage blocked: skip the offer */ }
}
export function startRest(sec, key = null) {
  clearTimeout(rest.timeout);
  rest.total = sec; rest.endAt = Date.now() + sec * 1000; rest.done = false; rest.active = true; rest.key = key;
  rest.el?.classList.remove('finished', 'ending');
  track('rest_timer', { action: 'start', sec });
  rest.timeout = setTimeout(finishRest, sec * 1000 + 30);   // backup for a throttled frame loop
  mountRest();
}
export function stopRest() {
  document.documentElement.classList.remove('rest-ask');
  cancelAnimationFrame(rest.raf); clearTimeout(rest.timeout); rest.endAt = 0; rest.active = false; rest.done = false;
  if (rest.el) { const el = rest.el; rest.el = null; animate(el, [{ opacity: 1, transform: 'translate(-50%,0) scale(1)' }, { opacity: 0, transform: 'translate(-50%,12px) scale(.9)' }], { duration: 220 }).finished.then(() => el.remove(), () => el.remove()); }
}
function finishRest() {
  if (!rest.active || rest.done || Date.now() < rest.endAt - 50) return;
  rest.done = true;
  haptic([180, 90, 180]);
  try { navigator.vibrate?.([200, 100, 200]); } catch { /* ignore */ }
  beep();
  track('rest_timer', { action: 'done', sec: rest.total });
  if (document.hidden) {
    try { if (typeof Notification !== 'undefined' && Notification.permission === 'granted') new Notification('Час! Наступний підхід', { body: 'Пауза закінчилась', tag: 'spotter-rest', silent: false }); } catch { /* ignore */ }
  }
  paintRest();
}
function paintRest() {
  if (!rest.el) return;
  const left = Math.max(0, (rest.endAt - Date.now()) / 1000);
  rest.time.textContent = clock(Math.ceil(left));
  rest.arc.setAttribute('stroke-dashoffset', String(C * (1 - left / Math.max(1, rest.total))));
  rest.el.classList.toggle('ending', !rest.done && left <= 5);
  rest.el.classList.toggle('finished', rest.done);
  rest.el.setAttribute('aria-label', rest.done ? 'Час! Наступний підхід' : 'Пауза між підходами');
  if (rest.done) rest.time.textContent = '0:00';
}
function mountRest() {
  if (!rest.el) {
    const arc = svg('circle', { cx: 18, cy: 18, r: R, class: 'rest-arc', 'stroke-dasharray': `${C} ${C}`, transform: 'rotate(-90 18 18)' });
    const ring = svg('svg', { viewBox: '0 0 36 36', class: 'rest-ring', 'aria-hidden': 'true' }, svg('circle', { cx: 18, cy: 18, r: R, class: 'rest-track' }), arc);
    const time = h('span', { class: 'rest-time num display' }, '');
    rest.el = h('div', { class: 'rest-pill', role: 'timer', 'aria-label': 'Пауза між підходами' },
      h('span', { class: 'rest-ring-wrap' }, ring, icon('timer', 14)),
      h('span', { class: 'rest-text' }, h('span', { class: 'rest-label' }, 'Пауза'), time),
      h('span', { class: 'rest-done-text', 'aria-live': 'polite' }, 'Час! Наступний підхід'),
      h('button', { type: 'button', class: 'rest-btn rest-plus', 'aria-label': 'Додати 15 секунд', onclick: () => {
        rest.endAt += 15000; rest.total += 15; track('rest_timer', { action: 'extend', sec: 15 }); haptic(6);
        clearTimeout(rest.timeout); rest.timeout = setTimeout(finishRest, Math.max(0, rest.endAt - Date.now()) + 30);
      } }, '+15'),
      h('button', { type: 'button', class: 'rest-btn rest-skip', 'aria-label': 'Пропустити відпочинок', onclick: () => { track('rest_timer', { action: 'skip', sec: Math.round((rest.endAt - Date.now()) / 1000) }); stopRest(); } }, 'Пропустити'),
      h('button', { type: 'button', class: 'rest-btn rest-ok', 'aria-label': 'Закрити нагадування', onclick: () => stopRest() }, 'Ок'));
    rest.arc = arc; rest.time = time;
    document.getElementById('app').append(rest.el);
    animate(rest.el, [{ opacity: 0, transform: 'translate(-50%,14px) scale(.86)' }, { opacity: 1, transform: 'translate(-50%,0) scale(1)' }], { duration: 520, easing: EASE.spring, fill: 'none' });
  }
  const loop = () => {
    if (!rest.el) return;
    if (Date.now() >= rest.endAt) finishRest();
    paintRest();
    if (!rest.done) rest.raf = requestAnimationFrame(loop);
  };
  cancelAnimationFrame(rest.raf);
  loop();
}
// Back from the background: the frame loop may have been paused; catch up at once.
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (!document.hidden && rest.active) { if (Date.now() >= rest.endAt) finishRest(); if (rest.el) mountRest(); } });

// ---------- plate calculator (F12) ----------
const PLATE_CLS = { 25: 'p25', 20: 'p20', 15: 'p15', 10: 'p10', 5: 'p5', 2.5: 'p2', 1.25: 'p1' };
const fmtPlate = n => String(Math.round(n * 100) / 100).replace('.', ',');
export function openPlates(total, name) {
  const eqc = normEquip(load().model?.equip), BAR_KG = eqc.bar;
  const r = platesPerSide(total, { bar: BAR_KG, plates: PLATES.filter(p => p >= eqc.plate) });
  let close;
  const body = !r.ok
    ? h('p', { class: 'plate-empty' }, total > 0 ? `Це легше за порожню штангу (${BAR_KG} кг). Диски не потрібні.` : 'Введи вагу, і ми порахуємо диски.')
    : h('div', { class: 'plate-side' },
      r.perSide.length
        ? r.perSide.map(p => h('div', { class: 'plate-row' }, h('i', { class: `plate-dot ${PLATE_CLS[p.kg] || ''}`, 'aria-hidden': 'true' }), h('span', { class: 'plate-kg num' }, `${fmtPlate(p.kg)} кг`), h('span', { class: 'plate-x num' }, `× ${p.count}`)))
        : h('p', { class: 'plate-empty' }, 'Лише штанга, без дисків.'),
      r.remainder > 0 ? h('p', { class: 'plate-note' }, `Найближча вага з наявних дисків: ${fmtKg(total - r.remainder)} кг.`) : null);
  close = sheet(h('div', { class: 'sheet-body' },
    sheetHead('Диски на штанзі', { sub: r.ok ? `${fmtKg(total)} кг = штанга ${BAR_KG} кг + по ${fmtPlate(r.sideKg)} кг з кожного боку` : name, close: () => close() }),
    body), { label: 'Диски на штанзі' });
}

// ---------- video ----------
function videoBlock(e) {
  const box = h('div', { class: 'video' });
  if (!e.video) {
    box.append(h('div', { class: 'video-none' }, icon('dumbbell', 24), h('p', {}, 'Відео для цієї вправи поки немає. Орієнтуйся на підказки нижче.')));
    return box;
  }
  const fail = () => {
    track('video_failed', { ex: e.id });
    box.replaceChildren(h('button', { type: 'button', class: 'video-fail', onclick: poster }, icon('retry', 22),
      h('span', {}, 'Відео недоступне. Натисни, щоб спробувати ще раз')));
  };
  function poster() {
    if (!navigator.onLine) return fail();
    const img = h('img', { src: `https://i.ytimg.com/vi/${e.video}/hqdefault.jpg`, alt: '', width: 480, height: 360, decoding: 'async', referrerpolicy: 'no-referrer', onerror: fail });
    box.replaceChildren(h('button', { type: 'button', class: 'video-poster', 'aria-label': `Відео: ${exName(e)}`, onclick: () => player(e) },
      h('span', { class: 'vp-media' }, img, h('span', { class: 'video-play' }, icon('play', 20))),
      h('span', { class: 'vp-text' }, h('span', { class: 'vp-title' }, 'Техніка'), h('span', { class: 'video-len' }, 'до 60 с')),
      icon('chevron', 18)));
  }
  poster();
  return box;
}

function player(e) {
  if (!navigator.onLine) { toast('Відео недоступне без інтернету', { tone: 'error' }); return; }
  track('video_opened', { ex: e.id });
  const frame = h('iframe', { class: 'player-frame', src: `https://www.youtube-nocookie.com/embed/${e.video}?autoplay=1&playsinline=1&controls=0&rel=0&modestbranding=1&fs=0&iv_load_policy=3`,
    title: exName(e), allow: 'autoplay; encrypted-media; picture-in-picture', allowfullscreen: true, referrerpolicy: 'strict-origin-when-cross-origin' });
  let close;
  close = sheet(h('div', { class: 'sheet-body player' },
    h('div', { class: 'sheet-head' }, h('div', { class: 'min0' }, h('p', { class: 'kicker' }, 'Техніка'), h('h2', { class: 'sheet-title' }, exName(e))),
      h('button', { class: 'icon-btn icon-btn-soft', type: 'button', 'aria-label': 'Закрити відео', onclick: () => close() }, icon('close', 18))),
    h('div', { class: 'player-box' }, frame, playerPoster(frame)),
    h('ol', { class: 'cues cues-compact' }, e.cues.map(c => h('li', {}, c)))), { label: `Відео: ${exName(e)}`, detent: 'large', cls: 'sheet-player' });
}

// ---------- page ----------
// Kept English on purpose: acceptance S1-EDGE asserts /dumbbells|bodyweight/ on this line (A4 spec), so it cannot be translated yet.
const EQ_LABEL = { barbell: 'Штанга', dumbbells: 'Гантелі', bench: 'Лава', pullup_bar: 'Турнік', machines: 'Тренажери', cables: 'Блоки' };
const equipText = e => { const n = needsOf(e); return n.length ? n.map(x => EQ_LABEL[x] || x).join(' + ') : 'Власна вага'; };
const REASON_TEXT = { easier: 'легша версія', pain: 'болить', busy: 'тренажер зайнятий', no_equipment: 'немає обладнання', dislike: 'за твоїм вибором', manual: 'за твоїм вибором' };

// Batch 13: the long rest / progression explanation sits behind a «Чому так» toggle (collapsed on every exercise).
function whyBlock(text) {
  const p = h('p', { class: 'sets-rx', id: 'sets-why', hidden: true }, text);
  const b = h('button', { type: 'button', class: 'why-toggle', 'aria-expanded': 'false', 'aria-controls': 'sets-why', onclick: () => {
    const open = b.getAttribute('aria-expanded') !== 'true';
    b.setAttribute('aria-expanded', String(open)); p.hidden = !open; haptic(6);
  } }, 'Чому так', icon('chevron', 14));
  return h('div', { class: 'why-wrap' }, b, p);
}

const UNDO_GUARD_MS = 500;

export function exerciseView(i) {
  const s = load(); const w = s.active;
  if (!w || !w.exercises[i]) { go('#/workout', { replace: true }); return null; }
  if (!w.began) { w.began = new Date().toISOString(); save(); }
  const x = w.exercises[i];
  const e = exById(x.id);
  const errorAt = ui.errorAt && ui.errorAt[0] === i ? ui.errorAt : null; ui.errorAt = null;
  const fam = MUSCLE_FAMILY[x.muscle] || dayColor(w.dayType);
  const color = FAMILY_COLOR[fam];
  const timed = timedSec(e) != null;
  const n = w.exercises.length;
  const last = i === n - 1;

  // top: segmented progress per exercise
  const segs = w.exercises.map((y, k) => {
    const seg = h('button', { type: 'button', class: 'wk-seg' + (k === i ? ' now' : '') + (y.skipped ? ' skipped' : ''), 'aria-label': `Вправа ${k + 1}: ${exName(y.id)}`,
      onclick: () => k !== i && go(`#/ex/${k}`, { dir: k > i ? 'push' : 'pop', replace: true }) }, h('span', { class: 'wk-seg-fill' }));
    seg.firstChild.style.transform = `scaleX(${y.skipped ? 0 : doneSets(y) / y.sets})`;
    return seg;
  });
  const paintSegs = () => segs[i].firstChild.style.transform = `scaleX(${x.skipped ? 0 : doneSets(x) / x.sets})`;
  const elapsed = h('span', { class: 'wk-elapsed display num' }, clock((Date.now() - new Date(w.began)) / 1000));

  const top = h('header', { class: 'wk-top' },
    h('div', { class: 'wk-bar' },
      h('button', { class: 'icon-btn icon-btn-soft wk-x', type: 'button', 'aria-label': 'Закрити тренування', onclick: closeMenu }, icon('close', 18)),
      h('div', { class: 'wk-clock' }, h('span', { class: 'wk-of' }, `Вправа ${i + 1} з ${n}`), elapsed),
      h('button', { class: 'icon-btn icon-btn-soft', type: 'button', 'aria-label': 'Назад', title: 'Сьогодні', onclick: () => go('#/workout', { dir: 'pop', replace: true }) }, icon('list', 18))),
    h('div', { class: 'wk-segs' }, segs));

  // sets
  let bar = barbell({ planned: x.sets, done: doneSets(x), color, home: w.where === 'home' });
  const barWrap = h('div', { class: 'ex-bar' }, bar);
  const refreshBar = () => { const nb = barbell({ planned: x.sets, done: doneSets(x), color, home: w.where === 'home' }); barWrap.replaceChildren(nb); bar = nb; };
  const inputs = [];
  const kgOk = v => { const t = String(v).trim().replace(',', '.'); return t !== '' && Number.isFinite(Number(t)) ? Number(t) : null; };
  // F1/F2: today's suggested weight (history → progression, none → conservative start).
  // The planned reps are the whole range (8–10): «hit» is the top, the safety rail uses the bottom.
  const planned = x.rx && !x.rx.legacy && !timed && x.rx.range[0] !== x.rx.range[1] ? `${x.rx.range[0]}–${x.rx.range[1]}` : x.reps;
  const sug = e.bw || timed ? null : adviseFor(s, e, planned, w.checkin?.energy, x.rx, coldRank(s.history, w.exercises, w.exercises.indexOf(x)));
  const goalReps = !sug && !e.bw && !timed ? repGoal(s, e, planned, x.rx) : null;
  const bwAdv = e.bw && !timed ? adviseBodyweight({ ex: e, history: s.history, rx: x.rx, isBw: id => !!exById(id)?.bw }) : null;
  const whyOf = why => whyText(why) || progWhyText(why.key, why.vars);
  // One grey caption under set 1 (the field already holds today's target): the step from the last weight, then the reason.
  const sugCaption = (() => {
    if (!sug) return '';
    const from = sug.from ?? sug.pre ?? x.prefill, d = from != null ? Math.round((sug.kg - from) * 10) / 10 : 0;
    const step = d ? `${d > 0 ? '+' : '−'}${fmtKg(Math.abs(d))} до минулого разу (${fmtKg(from)})` : '';
    const why = sug.why ? whyOf(sug.why) : '';
    return [step, why].filter(Boolean).join('. ');
  })();
  const eq = normEquip(s.model?.equip), impl = implOf(e), wStep = impl ? incFor(impl, eq) : 2.5, kgLabel = String(wStep).replace('.', ',');
  syncWarmups(w.exercises, y => (y === x && sug ? sug.kg : null), eq);
  const warmIns = [];
  // The ramp can appear, grow or shrink while set 1 is typed (first run has no prefill): rebuild the rows then.
  const paintWarm = () => {
    syncWarmups(w.exercises, y => (y === x && sug ? sug.kg : null), eq);
    if ((x.warm || []).length !== warmIns.length) return fillWarm();
    (x.warm || []).forEach((l, m) => { const v = String(l.w).replace('.', ','); if (warmIns[m] && warmIns[m].value !== v) warmIns[m].value = v; });
  };
  const errFns = [];
  // Batch 13: the start-weight chip and its why-line go away once the user answers (Легко/Якраз/Важко), types a weight or ticks set 1.
  const hintEls = [];
  const dropHints = () => { hintEls.splice(0).forEach(el => el?.remove()); };
  const setW = (j, val, byUser = false) => {
    const l = x.log[j], prev = l.w; l.w = val; if (j === 0 && byUser) dropHints(); inputs[j] && (inputs[j].value = val); errFns[j]?.(false);
    // Carry the new weight to later sets that still hold the old value.
    // Top-set scheme: the back-off sets follow the top set at -10 %.
    x.log.forEach((k, m) => { if (m > j && !k.done && (k.w === '' || k.w === prev || (j === 0 && x.rx?.scheme === 'top' && k.w === backoffKg(prev, x.rx, e, s.model?.equip)))) { k.w = j === 0 && m > 0 ? backoffKg(val, x.rx, e, s.model?.equip) : val; if (inputs[m]) inputs[m].value = k.w; } });
    if (j === 0) paintWarm();
    save();
  };
  const repIns = [];
  const stepper = (label, aria, fn) => h('button', { type: 'button', class: 'step-btn num', 'aria-label': aria, onclick: () => { fn(); haptic(6); } }, label);
  // F12: tap the plate button on a barbell weight -> plates per side.
  const plateBtn = getKg => usesPlates(e) ? h('button', { type: 'button', class: 'plate-btn', 'aria-label': 'Диски на штанзі', onclick: ev => { ev.preventDefault(); ev.stopPropagation(); openPlates(getKg(), exName(e)); } }, icon('barbell', 16, { stroke: 1.8 })) : null;
  // F13: warm-up rows (opener of each muscle group), visibly apart and outside the working-set count.
  const warmRows = () => (x.warm || []).map((l, m) => {
    const wIn = h('input', { class: 'set-input num', name: `warm-w-${m}`, inputmode: 'decimal', autocomplete: 'off', enterkeyhint: 'done', value: String(l.w).replace('.', ','), 'aria-label': `Вага, розминка ${m + 1}, кг`,
      onfocus: selectAll, oninput: ev => { l.w = ev.target.value; l.auto = false; save(); } });
    warmIns[m] = wIn;
    const rIn = h('input', { class: 'set-input num', name: `warm-r-${m}`, inputmode: 'numeric', autocomplete: 'off', enterkeyhint: 'done', value: l.r, 'aria-label': `Повторення, розминка ${m + 1}`,
      onfocus: selectAll, oninput: ev => { l.r = ev.target.value; save(); } });
    const check = h('button', { type: 'button', class: 'warm-check' + (l.done ? ' on' : ''), 'aria-pressed': String(l.done), 'aria-label': `Розминка ${m + 1} виконана`,
      onclick: () => { l.done = !l.done; check.classList.toggle('on', l.done); check.setAttribute('aria-pressed', String(l.done)); row.classList.toggle('done', l.done); save(); haptic(l.done ? 10 : 6); document.activeElement?.blur?.(); } }, icon('check', 22, { stroke: 2.6 }));
    const row = h('div', { class: 'warm-row' + (l.done ? ' done' : '') },
      h('span', { class: 'set-num warm-num' }, term('Р', 'warm')),
      h('label', { class: 'set-field' }, wIn, plateBtn(() => kgOk(l.w) ?? 0)),
      h('label', { class: 'set-field' }, rIn),
      check);
    return h('div', { class: 'set-wrap warm-wrap' }, row);
  });
  const warmHost = h('div', { class: 'warm-host' });
  function fillWarm() {
    warmIns.length = 0;
    const rs = warmRows();
    warmHost.replaceChildren(...(rs.length ? [h('div', { class: 'warm-block' }, h('p', { class: 'warm-cap' }, h('span', { class: 'tag-warm' }, 'Розминка'), 'за бажанням · не входить у підсумок'), rs), h('p', { class: 'warm-cap work' }, 'Робочі підходи')] : []));
  }
  fillWarm();
  const rows = x.log.map((l, j) => {
    const invalid = errorAt && errorAt[1] === j;
    const err = h('p', { class: 'field-error set-error', id: `err-${j}`, role: 'alert' }, invalid ? WEIGHT_ERR : '');
    const setErr = on => { wIn?.classList.toggle('invalid', on); wIn?.setAttribute('aria-invalid', String(on)); err.textContent = on ? WEIGHT_ERR : ''; };
    errFns[j] = setErr;
    const wIn = e.bw ? null : h('input', { class: 'set-input num' + (invalid ? ' invalid' : ''), id: `w-${j}`, name: `weight-${j}`, inputmode: 'decimal', autocomplete: 'off',
      enterkeyhint: 'done', value: l.w, placeholder: j > 0 && x.log[j - 1].w ? x.log[j - 1].w : sug ? String(sug.kg).replace('.', ',') : '—', 'aria-label': `Вага, підхід ${j + 1}, кг`, 'aria-invalid': invalid ? 'true' : null, 'aria-describedby': `err-${j}`,
      onfocus: selectAll, oninput: ev => { setW(j, ev.target.value, true); setErr(false); } });
    inputs[j] = wIn;
    const rIn = h('input', { class: 'set-input num', id: `r-${j}`, name: `reps-${j}`, inputmode: 'numeric', autocomplete: 'off', enterkeyhint: 'done', value: l.r,
      'aria-label': timed ? `Секунди, підхід ${j + 1}` : `Повторення, підхід ${j + 1}`, onfocus: selectAll, oninput: ev => { l.r = ev.target.value; save(); } });
    repIns[j] = rIn;
    const check = h('button', { type: 'button', class: 'set-check' + (l.done ? ' on' : ''), 'aria-pressed': String(l.done), 'aria-label': `Підхід ${j + 1} виконано`,
      onclick: () => {
        // A double tap must not un-log the set it just logged; undo is a deliberate tap after the pill has settled.
        if (l.done && Date.now() - (check.doneAt || 0) < UNDO_GUARD_MS) return;
        if (!l.done && !e.bw) {
          // An empty field takes the previous set, else today's suggestion; the error is only for typed junk.
          if (String(l.w).trim() === '') {
            const prevW = j > 0 ? String(x.log[j - 1].w).trim() : '';
            const base = prevW !== '' && !Number.isNaN(parseWeight(prevW)) ? prevW : sug ? String(sug.kg).replace('.', ',') : '';
            const fill = j === 1 && x.rx?.scheme === 'top' && base ? backoffKg(base, x.rx, e, s.model?.equip) : base;
            if (fill !== '') setW(j, fill);
          }
          if (Number.isNaN(parseWeight(l.w))) { setErr(true); wIn.focus(); track('validation_error', { field: 'weight' }); haptic([20, 40, 20]); return; }
        }
        if (e.bw) l.w = '0';
        setErr(false);
        l.done = !l.done; check.classList.toggle('on', l.done); check.setAttribute('aria-pressed', String(l.done));
        if (l.done) check.doneAt = Date.now();
        if (j === 0 && l.done) dropHints();
        row.classList.toggle('done', l.done); save(); refreshBar(); paintSegs(); paintCount(); paintCurrent();
        if (document.activeElement && document.activeElement.tagName === 'INPUT') document.activeElement.blur();
        if (l.done) {
          haptic(14);
          if (!reduced()) animate(check, [{ transform: 'scale(.7)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 420, easing: EASE.out, fill: 'none' });
          const wholeDone = totals(w).done === totals(w).total;
          unlockAudio();
          if (wholeDone) stopRest();
          if (!wholeDone) { startRest(restFor(x.rx, { reps: parseInt(l.r, 10), index: j }, s.settings), i); offerNotifications(); }
          nextRowIntoView(j);
          if (doneSets(x) === x.sets) toast(last ? 'Остання вправа готова' : `${exName(e)} — готово`, { tone: 'ok', ms: 1600 });
        }
      } }, icon('check', 22, { stroke: 2.6 }));
    const mem = j === 0 && x.prefill != null && !e.bw;
    const row = h('div', { class: 'set-row' + (l.done ? ' done' : '') },
      h('span', { class: 'set-num num' }, String(j + 1)),
      e.bw ? h('span', { class: 'set-bw' }, 'Власна вага') : h('label', { class: 'set-field' }, wIn, h('span', { class: 'set-unit' }, 'кг'), plateBtn(() => (kgOk(l.w) ?? kgOk(wIn.placeholder) ?? 0))),
      h('label', { class: 'set-field' }, rIn, h('span', { class: 'set-unit' }, timed ? 'с' : 'повт')),
      check);
    const rdelta = timed ? 5 : 1;
    const bumpW = d => { const cur = kgOk(l.w) ?? kgOk(x.prefill) ?? (j > 0 ? kgOk(x.log[j - 1].w) : null) ?? sug?.kg ?? 0; const nv = Math.max(0, Math.round((cur + d) * 10) / 10); setW(j, String(nv).replace('.', ',')); };
    const bumpR = d => { const cur = kgOk(l.r) ?? 0; l.r = String(Math.max(0, cur + d)); rIn.value = l.r; save(); };
    const steps = h('div', { class: 'set-steps' }, h('span', {}),
      e.bw ? h('span', {}) : h('div', { class: 'step-pair' }, stepper(`−${kgLabel}`, `Мінус ${kgLabel} кг`, () => bumpW(-wStep)), stepper(`+${kgLabel}`, `Плюс ${kgLabel} кг`, () => bumpW(wStep))),
      h('div', { class: 'step-pair' }, stepper(`−${rdelta}`, `Мінус ${rdelta}`, () => bumpR(-rdelta)), stepper(`+${rdelta}`, `Плюс ${rdelta}`, () => bumpR(rdelta))), h('span', {}));
    const bwText = bwAdv && bwAdv.kind !== 'hold' ? `${whyOf(bwAdv.why)}${bwAdv.to ? ` ${exName(exById(bwAdv.to))}.` : ''}` : '';
    const goalText = goalReps ? `Ціль: щонайменше ${goalReps} ${plural(goalReps, ['повтор', 'повтори', 'повторів'])} у кожному підході` : '';
    const hintLine = j === 0 && !x.fb && !x.log[0].done && (sugCaption || bwText || goalText) ? h('p', { class: `sug-why${goalText && !sugCaption && !bwText ? ' goal-reps' : ''}` }, sugCaption || bwText || goalText) : null;
    if (j === 0) hintEls.push(hintLine);
    return h('div', { class: 'set-wrap' }, row, hintLine, steps, err);
  });
  const wraps = rows;
  // After a ✓ the next set row (or, after set 1, the «Легко / Якраз / Важко» question when it is close) scrolls into view above the rest pill.
  const nextRowIntoView = j => {
    const next = wraps[x.log.findIndex((l, m) => m > j && !l.done)] || wraps[x.log.findIndex(l => !l.done)];
    if (!next) return;
    requestAnimationFrame(() => {
      try {
        let sc = next.parentElement;
        while (sc && !(sc.scrollHeight > sc.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement;
        const nr = next.getBoundingClientRect(), H = window.innerHeight;
        const pill = rest.el?.getBoundingClientRect(), limit = (pill && pill.height ? pill.top : H - 150) - 12;
        // next row 150px under the header; if the Легко / Якраз / Важко question is up, move far enough that it clears the pill, but keep the next row on screen
        const d1 = nr.top - 150, d2 = !fb.hidden ? fb.getBoundingClientRect().bottom - limit : -Infinity;
        const dy = Math.min(Math.max(d1, d2), nr.top - 100);
        if (Math.abs(dy) < 2) return;
        // Instant, never animated: the next ✓ must not move under the finger for 300 ms (a tap on a scrolling row is eaten).
        if (sc) sc.scrollBy({ top: dy, behavior: 'auto' }); else window.scrollBy({ top: dy, behavior: 'auto' });
      } catch { /* old engine: no scroll */ }
    });
  };
  const paintCurrent = () => {
    const cur = x.log.findIndex(l => !l.done);
    wraps.forEach((wr, j) => wr.classList.toggle('current', j === cur));
    paintFb(); paintPf();
  };
  // F2: after set 1 with no history: «Легко / Якраз / Важко» adjusts the remaining sets.
  const fb = h('div', { class: 'fb', role: 'group', 'aria-label': 'Як був перший підхід?', hidden: true });
  const paintFb = () => {
    const show = !e.bw && !timed && !x.fb && x.log[0].done && x.log.some(l => !l.done) && kgOk(x.log[0].w) != null;
    fb.hidden = !show;
  };
  [['easy', 'Легко'], ['ok', 'Якраз'], ['hard', 'Важко']].forEach(([id, label]) => fb.append(h('button', { type: 'button', class: 'fb-btn', onclick: () => {
    x.fb = id; dropHints();
    const w0 = kgOk(x.log[0].w) > 0 ? kgOk(x.log[0].w) : null, reps0 = parseInt(x.log[0].r, 10);
    // First time on the lift: calibrate. First session after a break: the probe decides (coach audit D.3). Otherwise the tap only records the RIR for progression.
    let nw = null, probeMsg = '', dropped = false;
    if (x.prefill == null) nw = impl && w0 != null ? calibrate({ w: w0, reps: reps0, tap: id, top: targetReps(x.reps) || 10, impl, eq }) : null;
    else if (x.probe && impl && w0 != null) {
      const pr = probeResult({ tap: id, reps: reps0, range: x.rx?.range, w: w0, pre: x.probe.pre, gap: x.probe.gap, impl, eq });
      nw = pr.kg;
      if (pr.dropSet) { const k = x.log.length - 1; if (k > 0 && !x.log[k].done) { x.log.pop(); x.sets = x.log.length; dropped = true; } }
      if (pr.kind !== 'keep') probeMsg = progWhyText(pr.kind === 'up' ? 'resume.probe.up' : 'resume.probe.down', { w: pr.kg });
    }
    if (nw != null) x.log.forEach((l, m) => { if (m > 0 && !l.done) setW(m, x.rx?.scheme === 'top' ? backoffKg(String(nw), x.rx, e, s.model?.equip) : String(nw).replace('.', ',')); });
    save(); paintFb(); haptic(8); track('set_feedback', { ex: x.id, fb: id });
    if (probeMsg) toast(probeMsg, { ms: 4500 });
    if (dropped) refresh();   // the dropped set's row goes
  } }, label)));
  fb.prepend(h('span', { class: 'fb-q' }, 'Як був перший підхід?'));
  // Pain follow-up (engine phase 1): after a set on an exercise that loads a flagged region, one tap says how it felt.
  const pregions = regionsFor(x.id);
  const pf = h('div', { class: 'fb', role: 'group', 'aria-label': 'Як відчувається зона після підходу?', hidden: true });
  const paintPf = () => { pf.hidden = !(pregions.length && !x.skipped && doneSets(x) > (x.pf?.at ?? 0)); };
  pf.append(h('span', { class: 'fb-q' }, `Як ${pregions.map(r => AREAS.find(a => a.id === r)?.label.toLowerCase()).join(' і ')} після підходу?`));
  [['ok', 'Нормально'], ['mild', 'Трохи'], ['bad', 'Болить']].forEach(([id, label]) => pf.append(h('button', { type: 'button', class: 'fb-btn', onclick: () => {
    const zones = pregions.map(r => recordPain(r, followUpLevel(id, painCap()), 'set')?.zone);
    x.pf = { id, at: doneSets(x) };
    if (id === 'bad') { x.pain = true; painBtn.setAttribute('aria-pressed', 'true'); }
    save(); paintPf(); haptic(8);
    if (id === 'bad') toast(zones.includes('red') ? 'Сильний біль: на сьогодні досить для цієї зони. Не тренуй через біль.' : 'Позначили біль. Наступного разу лишимо щадніші вправи.', { ms: 4500 });
    track('pain_followup', { ex: x.id, answer: id });
  } }, label)));
  const count = h('span', { class: 'sets-count num' }, '');
  const paintCount = () => { count.textContent = `${doneSets(x)}/${x.sets}`; };
  paintCount(); paintCurrent();

  // ± set (Batch 24): the log is the truth, x.sets follows it; a removed set can always be brought back from the toast
  const onAdd = () => { if (addSet(x)) { save(); track('set_added', { ex: x.id, sets: x.sets }); haptic(8); refresh(); } };
  const onRemove = () => {
    const j = removableIndex(x), was = x.log[j]?.done;
    const undo = removeSet(x, j);
    if (!undo) return;
    save(); track('set_removed', { ex: x.id, sets: x.sets, done: !!was }); haptic(8); refresh();
    toast(was ? `Підхід ${j + 1} прибрано` : 'Підхід прибрано', { ms: 5000, action: { label: 'Повернути', onClick: () => { restoreSet(x, undo); save(); track('set_restored', { ex: x.id }); refresh(); } } });
  };
  const adjust = h('div', { class: 'set-adjust' },
    h('button', { type: 'button', class: 'set-adj', 'aria-label': 'Прибрати підхід', disabled: x.log.length <= 1, onclick: onRemove }, icon('minus', 16, { stroke: 2.4 }), 'Підхід'),
    h('button', { type: 'button', class: 'set-adj', 'aria-label': 'Додати підхід', disabled: x.log.length >= MAX_SETS, onclick: onAdd }, icon('plus', 16, { stroke: 2.4 }), 'Підхід'));

  const doQuickSwap = () => {
    let close;
    const choose = reason => {
      close();
      const r = quickSwap(i, reason);
      if (!r.ok) {
        const msg = w.where === 'home' ? 'Немає альтернативи для цього м’яза вдома. Пропустити?' : 'Немає альтернативи для цього м’яза. Пропустити?';
        confirmSheet({ title: msg, ok: 'Пропустити', cancel: 'Залишити вправу', ic: 'info' }).then(ok => {
          if (!ok) return;
          skipSlot(i, { viaSwap: true });
          go('#/workout', { dir: 'pop', replace: true });
        });
        return;
      }
      haptic(10);
      toast(`${exName(r.to)} замість ${exName(x.history[x.history.length - 1])}`, { tone: 'ok', ms: 2000 });
      refresh();
      offerSub(r.offer);
    };
    const easy = easierFor(i);   // next, gentler entry of the exercise's fallback chain (null: none left)
    const takeEasier = () => {
      close();
      const r = pickExercise(i, easy.id, 'easier');
      haptic(10);
      toast(`${exName(r.to)} замість ${exName(x.history[x.history.length - 1])}`, { tone: 'ok', ms: 2000 });
      refresh();
    };
    close = sheet(h('div', { class: 'sheet-body' },
      sheetHead('Чому замінюємо?', { sub: `Буде інша вправа на ${MUSCLE_ACC[x.muscle] || MUSCLE[x.muscle].toLowerCase()} з тими ж ${setsRepsOf(x)}.` }),
      h('div', { class: 'reason-list' },
        easy && h('button', { type: 'button', class: 'reason', onclick: takeEasier },
          h('span', { class: 'reason-ic' }, icon('rotate', 20)), h('span', { class: 'grow' }, `Легша версія: ${exName(easy)}`), icon('chevron', 16)),
        reasonsFor(SWAP_REASONS, e, w.where).map(r => h('button', { type: 'button', class: 'reason', onclick: () => choose(r.id) },
        h('span', { class: 'reason-ic' }, icon(r.icon, 20)), h('span', { class: 'grow' }, r.label), icon('chevron', 16)))),
      h('button', { type: 'button', class: 'btn btn-quiet btn-lg', onclick: () => { close(); openPicker(i, 'workout'); } }, icon('list', 18), h('span', {}, 'Обрати вправу самостійно'))),
    { label: 'Швидка заміна' });
  };

  const painBtn = h('button', { type: 'button', class: 'toggle', 'aria-pressed': String(x.pain),
    onclick: () => {
      x.pain = !x.pain; painBtn.setAttribute('aria-pressed', String(x.pain)); save(); haptic(8);
      if (x.pain) toast('Позначили «Біль». Наступного разу замінимо цю вправу.', { ms: 5000, action: { label: 'Скасувати', onClick: () => { x.pain = false; painBtn.setAttribute('aria-pressed', 'false'); save(); haptic(6); } } });
    } },
  h('span', { class: 'grow toggle-text' }, icon('pain', 18), 'Болить під час вправи'), h('span', { class: 'toggle-track', 'aria-hidden': 'true' }));

  const skip = () => {
    if (x.skipped) { x.skipped = false; save(); refresh(); return; }
    skipSlot(i);
    go(i + 1 < n ? `#/ex/${i + 1}` : '#/workout', { dir: i + 1 < n ? 'push' : 'pop', replace: true });
  };

  async function closeMenu() {
    let close;
    close = sheet(h('div', { class: 'sheet-body' },
      sheetHead('Пауза', { sub: 'Тренування збережеться, поки ти не завершиш або не скасуєш його.' }),
      h('div', { class: 'sheet-actions' },
        button('Продовжити', { size: 'lg', onClick: () => close() }),
        button('Завершити й зберегти', { variant: 'secondary', size: 'lg', onClick: () => { close(); saveFlow(); } }),
        button('Скасувати тренування', { variant: 'quiet', size: 'lg', cls: 'btn-danger-text', onClick: () => { close(); cancelFlow(); } }))), { label: 'Пауза' });
  }

  const prevNote = lastExerciseNote(s, x.id);
  const prevNoteEl = prevNote && h('p', { class: 'ex-prevnote' }, icon('note', 14), prevNote.text);
  let noteTimer = 0, noteDirty = false;
  const flushNote = () => { clearTimeout(noteTimer); if (noteDirty) { noteDirty = false; save(); } };
  const noteIn = h('input', { class: 'input ex-note-in', type: 'text', maxlength: EX_NOTE_MAX, value: x.note || '', placeholder: 'Нотатка до вправи', 'aria-label': 'Нотатка до вправи',
    enterkeyhint: 'done', oninput: ev => { x.note = ev.target.value.slice(0, EX_NOTE_MAX); noteDirty = true; clearTimeout(noteTimer); noteTimer = setTimeout(flushNote, 400); },
    onblur: () => flushNote(), onchange: () => flushNote() });
  const swappedLine = x.swappedFrom && h('p', { class: 'ex-swapped' }, `Замість ${exName(x.swappedFrom)}${x.swapReason ? ': ' + REASON_TEXT[x.swapReason] : ''}`);
  const node = h('div', { class: `live c-${fam}` },
    top,
    h('div', { class: 'live-page' },
      h('div', { class: 'ex-head' },
        h('div', { class: 'ex-line' },
          h('h1', { class: 'ex-title display' }, exName(e)),
          h('p', { class: 'ex-muscle' }, h('span', { class: `chip chip-dot chip-${fam}` }, MUSCLE[x.muscle]), h('span', { class: 'ex-equip' }, equipText(e)))),
        swappedLine, x.returning && h('p', { class: 'ex-swapped' }, 'Повертаємо вправу: початок на 30% легше за минулий раз'), prevNoteEl),
      x.skipped
        ? h('div', { class: 'callout' }, h('span', { class: 'note-ic' }, icon('skip', 18)), h('p', {}, 'Вправу пропущено. Вона збережеться в історії з позначкою «Пропущено».'))
        : h('section', { class: 'sets-card', 'aria-labelledby': 'sets-title' },
          h('div', { class: 'sets-head' },
            h('h2', { class: 'sets-title' + (x.rx && !x.rx.legacy ? ' rx' : ''), id: 'sets-title' }, x.rx && !x.rx.legacy ? setsTitle(x, timed) : `${x.sets} ${plural(x.sets, ['підхід', 'підходи', 'підходів'])} по ${x.reps}${timed ? ' с' : ''}`),
            count),
          x.rx && !x.rx.legacy && whyBlock(`Відпочинок ${restLabel(restFor(x.rx, { reps: x.reps, index: 1 }, s.settings))}. ${restWhy(x.rx)} Таймер — мінімум: можна почати пізніше.`),
          h('div', { class: 'set-cols' }, h('span', {}, 'Підхід'), h('span', {}, e.bw ? '' : 'Кг'), h('span', {}, timed ? 'Сек' : term('Повт', 'reps')), h('span', {}, '')),
          h('div', { class: 'sets' }, warmHost, rows),
          adjust,
          painBtn,
          fb, pf),
      !x.skipped && noteIn,
      h('div', { class: 'ex-chips' },
        !x.skipped && h('button', { type: 'button', class: 'act-chip', 'aria-label': 'Швидка заміна', onclick: doQuickSwap }, icon('swap', 14), 'Замінити'),
        h('button', { type: 'button', class: 'act-chip', 'aria-label': x.skipped ? 'Повернути вправу' : 'Пропустити вправу', onclick: skip }, x.skipped ? 'Повернути' : 'Пропустити')),
      h('section', { class: 'cues-wrap', id: 'tech-sec', 'aria-labelledby': 'cues-title' },
        h('h2', { class: 'kicker', id: 'cues-title' }, 'Техніка'),
        videoBlock(e),
        h('ol', { class: 'cues' }, e.cues.map(c => h('li', {}, c))))));

  const footer = h('div', { class: 'footer-row' },
    i > 0 && h('button', { class: 'btn btn-secondary btn-lg btn-square', type: 'button', 'aria-label': 'Попередня вправа', onclick: () => go(`#/ex/${i - 1}`, { dir: 'pop', replace: true }) }, icon('back', 22)),
    last
      ? button('Завершити тренування', { size: 'lg', onClick: saveFlow })
      : button('Наступна вправа', { size: 'lg', iconRight: 'chevron', onClick: () => go(`#/ex/${i + 1}`, { dir: 'push', replace: true }) }));

  let tick;
  return {
    title: `Вправа ${i + 1} з ${n}`, chrome: 'none', className: 'view-live', node, footer,
    onMount: el => {
      tick = setInterval(() => { elapsed.textContent = clock((Date.now() - new Date(w.began)) / 1000); }, 1000);
      if (rest.active && rest.key === i) mountRest(); else if (rest.active) stopRest();
      if (errorAt) { const inp = el.querySelector(`#w-${errorAt[1]}`); inp?.scrollIntoView({ block: 'center' }); }
      swipe(el, i, n);
    },
    onLeave: () => { clearInterval(tick); flushNote(); },
  };
}

// Horizontal swipe between exercises (ignored on inputs and buttons).
function swipe(el, i, n) {
  let x0 = null, y0 = 0, t0 = 0;
  el.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' || e.target.closest('input, button, a, iframe')) { x0 = null; return; }
    x0 = e.clientX; y0 = e.clientY; t0 = performance.now();
  }, { passive: true });
  el.addEventListener('pointerup', e => {
    if (x0 == null) return;
    const dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
    if (Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx) * .6 || performance.now() - t0 > 700) return;
    if (dx < 0 && i + 1 < n) go(`#/ex/${i + 1}`, { dir: 'push', replace: true });
    if (dx > 0 && i > 0) go(`#/ex/${i - 1}`, { dir: 'pop', replace: true });
  }, { passive: true });
}

export { chip, ytThumb, fieldError, tag, dayTitle };
