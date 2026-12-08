// Spotter v2 bootstrap: route table, chrome (tab bar), theme, analytics lifecycle.
import { load, save, status } from './core/state.js';
import { mountSafetyBanner, recoveryScreen } from './ui/safety.js';
import { track, beacon } from './core/events.js';
import { addRoute, configure, start, go, currentView } from './core/router.js';
import { applyTheme } from './core/theme.js';
import { isStandalone, isIOS } from './core/format.js';
import { currentSplit } from './core/session.js';
import { tabbar, wireHeader, hideToast } from './ui/components.js';
import { h } from './ui/dom.js';

import { welcomeView, installView, restoreView } from './views/onboarding.js';
import { quizView, buildingView, revealView } from './views/quiz.js';
import { homeView, startTraining } from './views/home.js';
import { checkinView } from './views/checkin.js';
import { previewView } from './views/preview.js';
import { exerciseView } from './views/workout.js';
import { finishView } from './views/finish.js';

const s = load(); // boot-time only; views always call load() (reset() swaps the object)

// Builder B's modules load on demand; until they exist a calm placeholder renders instead.
const B = path => import(path).then(m => {
  try { sessionStorage.removeItem('spotter-import-reload'); } catch {}
  return m;
}, err => {
  console.warn('view import failed', path, err?.message);
  // A stale mix of cached files can break an import: reload once to pick up a consistent set.
  // If the reload was already tried (or does not happen), fall through to the placeholder.
  try {
    if (!sessionStorage.getItem('spotter-import-reload')) {
      sessionStorage.setItem('spotter-import-reload', '1');
      location.reload();
      return new Promise(res => setTimeout(() => res(null), 3000));
    }
  } catch {}
  return null;
});
const soon = (title, tab) => ({
  title, tab, chrome: 'tabs',
  node: h('div', { class: 'page soon' }, h('div', { class: 'large-title' }, h('h1', { class: 'lt-text' }, title)), h('p', { class: 'muted' }, 'Цей розділ ще збирається.')),
});
const fromB = (path, fn, args, fallback) => B(path).then(m => (m && m[fn] ? m[fn](...args) : fallback()));

const TAB = 0;
addRoute(/^#\/?$/, () => { go(load().profile ? '#/home' : '#/welcome', { replace: true, dir: 'none' }); return null; }, { depth: 0 });
addRoute(/^#\/welcome$/, () => (load().profile ? (go('#/home', { replace: true }), null) : welcomeView()), { depth: 0, name: 'welcome' });
addRoute(/^#\/install$/, installView, { depth: 1, name: 'install' });
addRoute(/^#\/restore$/, restoreView, { depth: 1, name: 'restore' });
for (let n = 1; n <= 9; n++) addRoute(new RegExp(`^#\\/quiz\\/${n}$`), () => quizView(n), { depth: 1 + n, name: 'quiz' });
addRoute(/^#\/building$/, buildingView, { depth: 10, name: 'building' });
addRoute(/^#\/reveal$/, revealView, { depth: 11, auth: true, name: 'reveal' });

addRoute(/^#\/next$/, () => fromB('./views/home.js', 'nextDayView', [], () => soon('Далі')), { depth: 1, auth: true, name: 'next' });
addRoute(/^#\/home$/, homeView, { depth: TAB, auth: true, name: 'home' });
addRoute(/^#\/today$/, () => { go('#/home', { replace: true, dir: 'none' }); return null; }, { depth: TAB });
addRoute(/^#\/progress$/, () => fromB('./views/progress.js', 'progressView', [{ tab: 'overview' }], () => soon('Прогрес', 'progress')), { depth: TAB, auth: true, name: 'progress' });
addRoute(/^#\/progress\/activity$/, () => fromB('./views/progress.js', 'progressView', [{ tab: 'activity' }], () => soon('Прогрес', 'progress')), { depth: TAB, auth: true, name: 'progress' });
addRoute(/^#\/history$/, () => { go('#/progress/activity', { replace: true, dir: 'fade' }); return null; }, { depth: TAB, auth: true });
addRoute(/^#\/history\/([\w-]+)$/, m => fromB('./views/history.js', 'historyDetailView', [m[1]], () => soon('Тренування')), { depth: 2, auth: true, name: 'history' });
addRoute(/^#\/library$/, () => fromB('./views/library.js', 'libraryView', [{}], () => soon('Вправи', 'library')), { depth: TAB, auth: true, name: 'library' });
addRoute(/^#\/exercise\/([\w-]+)$/, m => fromB('./views/exercise-info.js', 'exerciseInfoView', [m[1]], () => soon('Вправа')), { depth: 2, auth: true, name: 'exercise' });
addRoute(/^#\/profile$/, () => fromB('./views/profile.js', 'profileView', [], () => soon('Профіль', 'profile')), { depth: TAB, auth: true, name: 'profile' });
addRoute(/^#\/settings\/([\w-]+)$/, m => fromB('./views/settings.js', 'settingsView', [m[1]], () => soon('Налаштування')), { depth: 1, auth: true, name: 'settings' });
addRoute(/^#\/calendar$/, () => fromB('./views/calendar.js', 'calendarView', [], () => soon('Календар')), { depth: 1, auth: true, name: 'calendar' });
addRoute(/^#\/plan\/edit\/(\w+)(\/w)?$/, m => fromB('./views/plan-edit.js', 'planEditView', [m[1], !!m[2]], () => soon('Редагувати план')), { depth: 2, auth: true, name: 'plan-edit' });
addRoute(/^#\/splits$/, () => { go('#/settings/split', { replace: true }); return null; }, { depth: 1, auth: true });

addRoute(/^#\/checkin$/, checkinView, { depth: 1, auth: true, name: 'checkin' });
addRoute(/^#\/workout$/, previewView, { depth: 2, auth: true, name: 'workout' });
addRoute(/^#\/ex\/(\d+)$/, m => exerciseView(+m[1]), { depth: 3, auth: true, name: 'exercise-live' });
addRoute(/^#\/done\/([\w-]+)$/, m => finishView(m[1]), { depth: 4, auth: true, name: 'finish' });

// ---------- chrome ----------
const bar = tabbar({
  onTab: id => { if (currentView()?.tab !== id) go(`#/${id}`, { dir: 'fade' }); else document.querySelector('.view:not(.leaving)')?.scrollTo({ top: 0, behavior: 'smooth' }); },
  onTrain: () => startTraining(),
});
document.getElementById('app').append(bar);

configure({
  guard: (route, hash) => {
    if (route.auth && !load().profile) return '#/welcome';
    if (route.auth && !currentSplit() && !/^#\/settings\/split$/.test(hash)) return '#/settings/split';
    return null;
  },
  chrome: (view, kind, el) => {
    hideToast();
    const tabs = view.chrome === 'tabs';
    bar.classList.toggle('hidden', !tabs);
    bar.inert = !tabs;
    bar.setActive(view.tab || null);
    if (el && tabs) el.classList.add('with-tabs');
  },
  after: (view, hash, el) => {
    if (el) wireHeader(el);
  },
});

// ---------- boot ----------
applyTheme();
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
const ref = new URLSearchParams(location.search).get('ref');
if (ref && /^SP-[0-9A-Z]{4,8}$/.test(ref) && !s.profile && !s.ref) { s.ref = ref; save(); }
mountSafetyBanner();
if (status().mode === 'corrupt') {
  // The stored state could not be read: show the recovery screen and touch nothing (no app_open, no router, no save).
  recoveryScreen(document.getElementById('app'));
} else {
  track('app_open', { standalone: isStandalone(), ref: s.ref || undefined, ios: isIOS() });
  addEventListener('pagehide', beacon);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') beacon(); });
  start();
  // Ask the browser not to evict the history (Safari's 7-day rule, low-storage cleanup) once the user has a profile.
  if (s.profile) try { navigator.storage?.persist?.(); } catch {}
}
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
