// Export and import of the user's data as a file. Import replaces the state only after the user confirmed it,
// and the replaced text is first copied to a backup key (state.js).
import { load, replace, CURRENT } from './state.js';
import { sanitize } from './session.js';
import { DAY_TYPES } from '../data/splits.js';

export function download(text, name, type = 'application/json') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

export function exportText(s = load()) {
  const { queue, secret, ...data } = s;
  return JSON.stringify({ exportedAt: new Date().toISOString(), data, events: queue }, null, 2);
}

// → { ok: true, state, workouts, dropped } | { ok: false, error: 'json' | 'shape' | 'newer' | 'empty' }
export function parseBackup(text) {
  let j;
  try { j = JSON.parse(text); } catch { return { ok: false, error: 'json' }; }
  const data = j && typeof j === 'object' && j.data && typeof j.data === 'object' ? j.data : j;
  if (!data || typeof data !== 'object' || Array.isArray(data) || !Array.isArray(data.history)) return { ok: false, error: 'shape' };
  if (Number.isInteger(data.v) && data.v > CURRENT) return { ok: false, error: 'newer' };
  const state = sanitize(data, DAY_TYPES);
  if (!state.history.length && !state.profile) return { ok: false, error: 'empty' };
  return { ok: true, state, workouts: state.history.length, dropped: data.history.length - state.history.length };
}

export const IMPORT_ERRORS = {
  json: 'Це не файл Spotter: не вдалося прочитати JSON.',
  shape: 'У файлі немає історії тренувань Spotter.',
  newer: 'Файл зроблено новішою версією Spotter. Онови застосунок і спробуй ще раз.',
  empty: 'У файлі немає ні тренувань, ні профілю.',
};

// Replaces the state with a parsed backup (already confirmed by the user). The secret of this device stays.
export function applyBackup(parsed) {
  const { secret } = load();
  return replace({ ...parsed.state, ...(secret ? { secret } : {}) });
}

export function pickFile() {
  return new Promise(resolve => {
    const i = document.createElement('input');
    i.type = 'file'; i.accept = 'application/json,.json,.txt';
    i.onchange = () => { const f = i.files && i.files[0]; if (!f) return resolve(null); f.text().then(resolve, () => resolve(null)); };
    i.click();
  });
}
