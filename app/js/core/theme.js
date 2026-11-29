import { load } from './state.js';
// Applies state.theme ('system'|'light'|'dark') to <html data-theme> and the status-bar colour.
export function applyTheme() {
  const t = load().theme || 'system';
  const root = document.documentElement;
  if (t === 'system') root.removeAttribute('data-theme'); else root.setAttribute('data-theme', t);
  const dark = t === 'dark' || (t === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  root.classList.toggle('is-dark', dark);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0A0A0B' : '#F4F3F1');
}
