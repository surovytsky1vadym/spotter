// Future planning: which weekdays you train, what the rotation gives on each date, and the .ics export. Pure functions.
import { splitById } from '../data/splits.js';

export const BYDAY = { 1: 'MO', 2: 'TU', 3: 'WE', 4: 'TH', 5: 'FR', 6: 'SA', 7: 'SU' };
// Default spread when the user has not picked weekdays (ISO numbers), same as the week strip.
export const DEFAULT_WEEKDAYS = { 1: [1], 2: [1, 4], 3: [1, 3, 5], 4: [1, 2, 4, 5], 5: [1, 2, 3, 5, 6], 6: [1, 2, 3, 4, 5, 6], 7: [1, 2, 3, 4, 5, 6, 7] };
export const SUMMARY = 'Тренування Spotter';

export const isoWeekday = d => ((d.getDay() + 6) % 7) + 1;
const pad = n => String(n).padStart(2, '0');
export const dateKey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const startOfDay = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

// The weekdays used for planning: the chosen ones, else a default spread for settings.days.
export function effectiveWeekdays(settings) {
  const wd = settings?.weekdays;
  if (Array.isArray(wd) && wd.length) return [...wd].sort((a, b) => a - b);
  const n = Math.min(Math.max(Number(settings?.days) || 3, 1), 7);
  return DEFAULT_WEEKDAYS[n];
}

// Plan for `weeks` weeks starting with the week that holds `now` (Monday first).
// Future planned dates (and today, if not done yet) take the rotation's next day types in order; this never changes
// how today's workout is chosen: today's type is days[rotation % n], exactly as session.nextDayType().
// Returns [{ date, key, weekday, today, past, planned, dayType, done: record|null }] for every day.
export function planDates(state, now = new Date(), weeks = 4) {
  const sp = splitById(state?.settings?.split);
  const wd = new Set(effectiveWeekdays(state?.settings));
  const today = startOfDay(now);
  const start = addDays(today, -((today.getDay() + 6) % 7));
  const doneBy = new Map();   // date key -> every record of that day, in saved order
  for (const r of state?.history || []) { const k = dateKey(new Date(r.date)); (doneBy.get(k) || doneBy.set(k, []).get(k)).push(r); }
  let k = 0;
  const rot = Number.isInteger(state?.rotation) && state.rotation >= 0 ? state.rotation : 0;
  const out = [];
  for (let i = 0; i < weeks * 7; i++) {
    const date = addDays(start, i), key = dateKey(date), records = doneBy.get(key) || [], done = records[records.length - 1] || null;
    const isToday = key === dateKey(today), past = date < today;
    let dayType = null, planned = false;
    if (done) dayType = done.dayType;
    // Today always shows what Home offers (the rotation's next day), even when today is not a chosen weekday.
    else if (!past && (isToday || wd.has(isoWeekday(date))) && sp) { planned = true; dayType = sp.days[(rot + k++) % sp.days.length]; }
    out.push({ date, key, weekday: isoWeekday(date), today: isToday, past, planned, dayType, done, records });
  }
  return out;
}

// ---------- .ics (RFC 5545) ----------
export const escapeText = s => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

// Lines longer than 75 octets are folded: CRLF + one space. Splits on code-point borders (UTF-8 safe).
export function fold(line) {
  const enc = new TextEncoder();
  if (enc.encode(line).length <= 75) return line;
  const parts = []; let cur = '', len = 0, limit = 75;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    if (len + n > limit) { parts.push(cur); cur = ''; len = 0; limit = 74; }
    cur += ch; len += n;
  }
  parts.push(cur);
  return parts.join('\r\n ');
}

const stamp = d => `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
const local = (d, h, m) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(h)}${pad(m)}00`;

// buildIcs({ weekdays: [1,3,5], time: '18:00', from: Date, durationMin: 60, uid: 'SP-XXXX', now: Date }) → string.
// One weekly-recurring event per weekday (floating local time), each with a 30-minute display alarm.
export function buildIcs({ weekdays, time = '18:00', from = new Date(), durationMin = 60, uid = 'spotter', now = new Date(), summary = SUMMARY } = {}) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(time || '');
  const hh = m ? Math.min(+m[1], 23) : 18, mm = m ? Math.min(+m[2], 59) : 0;
  const days = [...new Set((weekdays || []).filter(d => BYDAY[d]))].sort((a, b) => a - b);
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Spotter//Training//UK', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Spotter'];
  for (const wd of days) {
    const first = startOfDay(from);
    while (isoWeekday(first) !== wd) first.setDate(first.getDate() + 1);
    const end = new Date(first); end.setHours(hh, mm + durationMin, 0, 0);
    lines.push('BEGIN:VEVENT',
      `UID:${escapeText(uid)}-${BYDAY[wd]}@spotter.app`,
      `DTSTAMP:${stamp(now)}`,
      `DTSTART:${local(first, hh, mm)}`,
      `DTEND:${local(end, end.getHours(), end.getMinutes())}`,
      `RRULE:FREQ=WEEKLY;BYDAY=${BYDAY[wd]}`,
      `SUMMARY:${escapeText(summary)}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escapeText(summary)}`, 'TRIGGER:-PT30M', 'END:VALARM',
      'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}

export function downloadIcs(text, name = 'spotter.ics') {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
