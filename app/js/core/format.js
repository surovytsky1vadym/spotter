// Formatting helpers (uk-UA). Numbers use tabular figures via CSS `.num`.
export const fmtDate = (iso, opts = { day: 'numeric', month: 'long' }) =>
  new Intl.DateTimeFormat('uk-UA', opts).format(new Date(iso));

export const fmtKg = n => new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 1 }).format(n);
export const fmtInt = n => new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 0 }).format(n);

// Workout volume, one format app-wide: under 10 t in kg with a no-break space («6 000 кг»), from 10 t in tonnes («12,8 т»).
export const volParts = kg => (kg >= 10000 ? [fmtKg(Math.round(kg / 100) / 10), 'т'] : [fmtInt(Math.round(kg)).replace(/[\s\u00a0\u202f]/g, '\u00a0'), 'кг']);
export const fmtVolume = kg => volParts(kg).join('\u00a0');

// Ukrainian plural: plural(5, ['вправа','вправи','вправ'])
export function plural(n, [one, few, many]) {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}
// «з 1 підходу», «з 4 підходів»: genitive after «з» (never «1 підходів»).
export const ofSets = n => `${n} ${n % 10 === 1 && n % 100 !== 11 ? 'підходу' : 'підходів'}`;
export const pl = (n, forms) => `${n} ${plural(n, forms)}`;

// "Неділя, 29 листопада"
export function longDate(d = new Date()) {
  const s = new Intl.DateTimeFormat('uk-UA', { weekday: 'long', day: 'numeric', month: 'long' }).format(d);
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// 754 s → "12:34"; 3754 → "1:02:34"
export function clock(sec) {
  sec = Math.max(0, Math.floor(sec));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  const p = n => String(n).padStart(2, '0');
  return h ? `${h}:${p(m)}:${p(s)}` : `${m}:${p(s)}`;
}

// "сьогодні", "вчора", "3 дні тому", else date.
export function relDay(iso) {
  const d = new Date(iso); const t = new Date();
  const day = x => Math.floor(new Date(x.getFullYear(), x.getMonth(), x.getDate()) / 86400000);
  const diff = day(t) - day(d);
  if (diff === 0) return 'Сьогодні';
  if (diff === 1) return 'Вчора';
  if (diff < 7) return `${diff} ${plural(diff, ['день', 'дні', 'днів'])} тому`;
  return fmtDate(iso);
}

export const isStandalone = () =>
  matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

export const isIOS = () =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

// «4», «3–4»: one number when all values agree, else min–max. Empty → ''.
export const rangeLabel = nums => { const v = nums.filter(Number.isFinite); if (!v.length) return ''; const a = Math.min(...v), b = Math.max(...v); return a === b ? String(a) : `${a}–${b}`; };
