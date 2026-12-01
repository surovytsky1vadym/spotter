// Small form pieces for engine phase 2: optional body weight and the «Пам'ятаєш робочі ваги?» rows. Used by the quiz and by Settings.
import { h } from './dom.js';
import { EXERCISES } from '../data/exercises.js';

const comma = n => (n == null ? '' : String(n).replace('.', ','));
const toNum = v => { const t = String(v ?? '').trim().replace(',', '.'); return t === '' ? null : Number(t); };

// Body weight: kg, 30–250, empty = not given. onChange(kg|null) fires on every change: a valid number, or null for empty / invalid text (the field then shows the error).
export function bodyWeightField({ value, onChange, id = 'bw-input' }) {
  const err = h('p', { class: 'field-error', role: 'alert' });
  const input = h('input', { class: 'input num', id, name: 'bodyweight', inputmode: 'decimal', autocomplete: 'off', enterkeyhint: 'done', placeholder: 'наприклад, 70', value: comma(value), 'aria-label': 'Вага тіла, кг',
    oninput: () => {
      const n = toNum(input.value);
      if (n == null) { err.textContent = ''; input.classList.remove('invalid'); onChange(null); return; }
      const ok = Number.isFinite(n) && n >= 30 && n <= 250;
      err.textContent = ok ? '' : 'Вага від 30 до 250 кг'; input.classList.toggle('invalid', !ok);
      onChange(ok ? n : null);   // never keep an older valid value while the field shows something else
    } });
  return h('div', { class: 'wt-field' }, h('label', { class: 'label', for: id }, 'Вага тіла, кг'), input, err);
}

// The lifts people remember best.
export const SEED_LIFTS = ['squat', 'bench_press', 'romanian_deadlift', 'overhead_press'];
const NAME = Object.fromEntries(EXERCISES.map(e => [e.id, e.name]));

// seeds: { exId: { w, r } } (mutated through onChange). A row counts only when both numbers are valid.
export function seedRows({ seeds, onChange }) {
  const cur = { ...seeds };
  const row = id => {
    const w = h('input', { class: 'input num wt-seed-in', name: `seed-w-${id}`, inputmode: 'decimal', autocomplete: 'off', enterkeyhint: 'done', placeholder: 'кг', value: comma(cur[id]?.w), 'aria-label': `${NAME[id]}: вага, кг` });
    const r = h('input', { class: 'input num wt-seed-in', name: `seed-r-${id}`, inputmode: 'numeric', autocomplete: 'off', enterkeyhint: 'done', placeholder: 'разів', value: cur[id]?.r ?? '', 'aria-label': `${NAME[id]}: повторень` });
    const upd = () => {
      const kg = toNum(w.value), reps = toNum(r.value);
      if (Number.isFinite(kg) && kg > 0 && kg <= 500 && Number.isInteger(reps) && reps >= 1 && reps <= 30) cur[id] = { w: kg, r: reps }; else delete cur[id];
      onChange({ ...cur });
    };
    w.oninput = upd; r.oninput = upd;
    return h('div', { class: 'wt-seed' }, h('span', { class: 'wt-seed-name' }, NAME[id]), h('span', { class: 'wt-seed-pair' }, w, h('span', { class: 'wt-x', 'aria-hidden': 'true' }, '×'), r));
  };
  return h('div', { class: 'wt-seeds' }, SEED_LIFTS.map(row));
}
