// Data-safety surfaces: the recovery screen (stored state unreadable), the persistent banner (newer version, another window,
// storage refused a write) and the file export / import entry points.
import { h } from './dom.js';
import { icon } from './icons.js';
import { button, confirmSheet, toast } from './components.js';
import { status, onStatus, rescueText, backups, backupText, replace, resolveStale } from '../core/state.js';
import { download, exportText, parseBackup, applyBackup, pickFile, IMPORT_ERRORS } from '../core/backup.js';
import { plural } from '../core/format.js';

const stamp = () => new Date().toISOString().slice(0, 10);

export async function importFlow({ afterApply } = {}) {
  const text = await pickFile();
  if (text == null) return false;
  const p = parseBackup(text);
  if (!p.ok) { toast(IMPORT_ERRORS[p.error], { tone: 'error', ms: 5000 }); return false; }
  const ok = await confirmSheet({ title: `Замінити даними з файлу?`,
    text: `У файлі ${p.workouts} ${plural(p.workouts, ['тренування', 'тренування', 'тренувань'])}${p.dropped > 0 ? ` (ще ${p.dropped} пошкоджених пропущено)` : ''}. Поточні дані на цьому пристрої замінимо; їхню копію збережемо.`, ok: 'Замінити', danger: true, ic: 'info' });
  if (!ok) return false;
  applyBackup(p);
  toast('Дані відновлено з файлу', { tone: 'default', ic: 'check' });
  afterApply && afterApply();
  return true;
}

// Why a save was refused, in words: the toast after «Завершити» must not blame storage when the cause is something else.
export function saveRefusedText(st) {
  const tail = 'Тренування лишилося відкритим.';
  if (st.mode === 'stale') return `Дані змінено в іншому вікні Spotter: оновись (кнопка внизу), і тренування збережеться. ${tail}`;
  if (st.mode === 'newer') return `Дані записала новіша версія Spotter, тут вони не зберігаються: онови застосунок. ${tail}`;
  if (st.mode === 'corrupt') return `Збережені дані не вдалося прочитати, тому нічого не записуємо. ${tail}`;
  return `Не вдалося зберегти: сховище переповнене або заблоковане. Збережи дані у файл і спробуй ще раз. ${tail}`;
}

export const exportNow = () => download(exportText(), `spotter-${stamp()}.json`);

// Newer version / another window / write failed.
export function mountSafetyBanner() {
  const bar = h('div', { class: 'safety-bar', role: 'alert', hidden: true });
  document.body.append(bar);
  const render = st => {
    bar.replaceChildren();
    let text = '', acts = [];
    if (st.mode === 'newer') {
      text = 'Ці дані записала новіша версія Spotter. Зміни тут не зберігаються, щоб нічого не зіпсувати.';
      acts = [button('Оновити застосунок', { variant: 'primary', size: 'sm', onClick: updateApp })];
    } else if (st.mode === 'stale') {
      text = 'Дані змінено в іншому вікні Spotter. Оновити, щоб не затерти їх.';
      acts = [button('Оновити', { variant: 'primary', size: 'sm', onClick: () => { resolveStale(); location.reload(); } })];
    } else if (st.saveFailed) {
      text = 'Не вдалося зберегти: сховище переповнене або заблоковане. Збережи дані у файл.';
      acts = [button('Зберегти файл', { variant: 'primary', size: 'sm', onClick: exportNow })];
    }
    bar.hidden = !text;
    if (text) bar.append(icon('info', 18), h('span', { class: 'safety-text' }, text), ...acts);
  };
  const size = () => document.documentElement.style.setProperty('--safety-h', bar.hidden ? '0px' : `${bar.offsetHeight}px`);
  new ResizeObserver(size).observe(bar);
  onStatus(st => { render(st); size(); }); render(status()); size();
}

// Drops the cached shell and the service worker so the next load fetches one consistent, current set of files.
export async function updateApp() {
  // Only this app's own registration: /a4/ and /test/ run their own workers on the same origin.
  try {
    const own = new URL('./', document.baseURI).href;
    const regs = await navigator.serviceWorker?.getRegistrations?.();
    await Promise.all((regs || []).filter(r => r.scope === own).map(r => r.unregister()));
  } catch {}
  try { const keys = await caches?.keys?.(); await Promise.all((keys || []).filter(k => k.startsWith('spotter-v')).map(k => caches.delete(k))); } catch {}
  location.reload();
}

// Full-screen recovery when the stored state could not be read: nothing was overwritten.
export function recoveryScreen(root) {
  const raw = rescueText();
  const saved = backups().filter(b => b.kind === 'unread').pop();   // newest by timestamp
  const download_ = () => download(raw ?? backupText(saved?.key) ?? '', `spotter-unreadable-${stamp()}.txt`, 'text/plain');
  const view = h('main', { class: 'safety-recovery page' },
    h('h1', { class: 'large-title lt-text' }, 'Не вдалося прочитати дані'),
    h('p', { class: 'b-lead' }, 'Твої тренування не стерто: збережену копію ми лишили на цьому пристрої й нічого не перезаписали. Спробуй ще раз, завантаж копію або відновись із файлу експорту.'),
    h('div', { class: 'safety-actions' },
      button('Спробувати ще раз', { variant: 'primary', onClick: () => location.reload() }),
      button('Завантажити копію', { variant: 'secondary', onClick: download_ }),
      button('Відновити з файлу', { variant: 'secondary', onClick: () => importFlow({ afterApply: () => location.reload() }) }),
      button('Почати з нуля', { variant: 'quiet', onClick: async () => {
        const ok = await confirmSheet({ title: 'Почати з нуля?', text: 'Копію нечитабельних даних збережемо на цьому пристрої, але застосунок стартує порожнім.', ok: 'Почати з нуля', danger: true, ic: 'info' });
        if (ok) { replace({}); location.reload(); }
      } })),
    h('p', { class: 'b-help' }, `Технічно: ${status().error}.`));
  root.replaceChildren(view);
}
