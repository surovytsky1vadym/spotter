// synthesis («Штанга») r4 generator. Usage: node app/loop-samples/synthesis/gen.mjs
// Flat material at every scale: flat fills, 1 px rim highlight, 1 px contour on rubber,
// flat steel with a 1 px steel-hi top edge. No gradients, no glow, no specular.
import fs from 'node:fs';
import path from 'node:path';
const D = path.dirname(new URL(import.meta.url).pathname);
const write = (f, s) => fs.writeFileSync(path.join(D, f), s);
const FONTS = 'https://fonts.googleapis.com/css2?family=Science+Gothic:wdth,wght@50..200,100..900&family=Golos+Text:wght@400;500;600;700&family=Playfair+Display:ital,wght@1,800;1,900&subset=cyrillic&display=swap';
const r2 = n => Math.round(n * 100) / 100;
const t = n => String(n).replace('.', ',');
const SPEC = { 25: [24, 3.2], 20: [24, 2.6], 15: [24, 2.1], 10: [24, 1.7], 5: [15, 1.4], 2.5: [11, 1.1], 1.25: [8, .8] };
const side = (kg, bar = 20) => { let r = (kg - bar) / 2; const a = []; for (const k of [25, 20, 15, 10, 5, 2.5, 1.25]) while (r >= k - 1e-9) { a.push(k); r -= k; } return a; };

// ---------------- glyphs ----------------
const outline = `fill="none" stroke="var(--line-2)" stroke-width="1"`;
// barbell, side view. o: W,H,state(done|live|pending|warm),live:[plate idx] red, change:[idx] steel-hi, inc: idx from which plates are grouped (motion), clip: outer collar
export function barbell(kg, o) {
  const { W, H } = o, u = H / 24, cx = W / 2, cy = H / 2, st = o.state || 'done', pend = st === 'pending';
  const big = H >= 40, list = side(kg);
  const shaftHalf = W * (o.shaft ?? .2), collW = Math.max(1.2 * u, 2), collH = 6 * u, gap = big ? Math.max(.35 * u, 1.2) : 1, ins = big ? 0 : 1;
  const slH = Math.max(2 * u, 2), shH = Math.max(1.2 * u, 1.2);
  const steel = (x, y, w, h, rx = 0) => pend ? `<rect x="${r2(x + .5)}" y="${r2(y + .5)}" width="${r2(Math.max(w - 1, 0))}" height="${r2(Math.max(h - 1, 0))}" rx="${r2(rx)}" ${outline}/>`
    : `<rect x="${r2(x)}" y="${r2(y)}" width="${r2(w)}" height="${r2(h)}" rx="${r2(rx)}" fill="var(--steel)"/>` + (big ? `<rect x="${r2(x + rx)}" y="${r2(y)}" width="${r2(Math.max(w - 2 * rx, 0))}" height="1" fill="var(--steel-hi)"/>` : '');
  let s = `<svg class="g bb${o.cls ? ' ' + o.cls : ''}" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"${st === 'warm' ? ' opacity=".55"' : ''}>`;
  for (const d of [-1, 1]) { const x = d > 0 ? cx + shaftHalf : ins, w = W / 2 - ins - shaftHalf; s += steel(x, cy - slH / 2, w, slH, Math.min(slH / 2, 2)); }
  s += steel(cx - shaftHalf, cy - shH / 2, 2 * shaftHalf, shH);
  for (const d of [-1, 1]) {
    const x0 = cx + d * shaftHalf;
    if (big) s += steel(d > 0 ? x0 : x0 - collW, cy - collH / 2, collW, collH, Math.min(.3 * u, 1));
    let x = x0 + d * (big ? collW + gap : 0), inc = '';
    list.forEach((k, i) => {
      const [h, th] = SPEC[k], pw = Math.max(th * u * (o.pk || 1), 2), ph = h * u, px = d > 0 ? x : x - pw, py = cy - ph / 2;
      const rx = Math.min(.5 * u, pw / 2.2);
      let r;
      if (pend) r = pw < 4 ? `<rect x="${r2(px)}" y="${r2(py)}" width="${r2(pw)}" height="${r2(ph)}" rx="${r2(rx)}" fill="var(--line-2)"/>` : `<rect x="${r2(px + .5)}" y="${r2(py + .5)}" width="${r2(pw - 1)}" height="${r2(ph - 1)}" rx="${r2(rx)}" ${outline}/>`;
      else {
        const live = o.live && o.live.includes(i), chg = o.change && o.change.includes(i);
        const small = k < 10, fill = live ? 'var(--accent)' : chg ? 'var(--steel-hi)' : big ? (small ? 'var(--steel)' : 'var(--rubber)') : 'var(--plate-s)';
        r = `<rect x="${r2(px)}" y="${r2(py)}" width="${r2(pw)}" height="${r2(ph)}" rx="${r2(rx)}" fill="${fill}"${big && !live && !chg && !small ? ` stroke="var(--rub-edge)" stroke-width="1" paint-order="fill"` : ''}/>`;
        if (big) r += `<rect x="${r2(px + rx * .6)}" y="${r2(py + .5)}" width="${r2(Math.max(pw - rx * 1.2, 1))}" height="1" fill="#fff" opacity="${live ? .28 : .14}"/>`;
      }
      if (o.inc != null && i >= o.inc) inc += `<g class="inc p${i} ${d > 0 ? 'R' : 'L'}">${r}</g>`; else s += r;
      x += d * (pw + gap);
    });
    if (inc) s += inc;
    if (o.clip && big && !pend) { const cw = Math.max(1.3 * u, 3), chh = 3.6 * u; s += `<g class="clip ${d > 0 ? 'R' : 'L'}">` + steel(d > 0 ? x : x - cw, cy - chh / 2, cw, chh, 1) + `</g>`; }
  }
  return s + '</svg>';
}
// dumbbell: short handle + one plate pair (+ thin outer plate = the increment)
export function dumbbell(kg, o) {
  const { W, H } = o, cx = W / 2, cy = H / 2, st = o.state || 'done', pend = st === 'pending', big = H >= 40;
  const hw = big ? H * 1.25 : W * .36, pw = big ? H * .17 : Math.max(5, W * .12), ph = H * (big ? .78 : .8), hh = big ? H * .08 : 2.4;
  const ow = big ? 6 : 2, oh = ph * .82;
  let s = `<svg class="g db" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"${st === 'warm' ? ' opacity=".55"' : ''}>`;
  const R = (x, y, w, h, rx, f) => pend ? `<rect x="${r2(x + .5)}" y="${r2(y + .5)}" width="${r2(w - 1)}" height="${r2(h - 1)}" rx="${r2(rx)}" ${outline}/>` : `<rect x="${r2(x)}" y="${r2(y)}" width="${r2(w)}" height="${r2(h)}" rx="${r2(rx)}" fill="${f}"/>`;
  s += R(cx - hw / 2 - ow - pw - 2, cy - hh / 2, hw + 2 * (ow + pw + 2), hh, hh / 2, 'var(--steel)');
  if (big && !pend) s += `<rect x="${r2(cx - hw / 2)}" y="${r2(cy - hh / 2)}" width="${r2(hw)}" height="1" fill="var(--steel-hi)"/>`;
  for (const d of [-1, 1]) {
    const px = d > 0 ? cx + hw / 2 : cx - hw / 2 - pw;
    s += R(px, cy - ph / 2, pw, ph, Math.min(4, pw / 3), big ? 'var(--rubber)' : 'var(--plate-s)');
    if (big && !pend) s += `<rect x="${r2(px)}" y="${r2(cy - ph / 2)}" width="${r2(pw)}" height="${r2(ph)}" rx="4" fill="none" stroke="var(--rub-edge)"/><rect x="${r2(px + 3)}" y="${r2(cy - ph / 2 + .5)}" width="${r2(pw - 6)}" height="1" fill="#fff" opacity=".14"/>`;
    const ox = d > 0 ? px + pw + 1.5 : px - 1.5 - ow;
    s += R(ox, cy - oh / 2, ow, oh, Math.min(2, ow / 2), o.live && big ? 'var(--accent)' : big ? 'var(--rubber)' : 'var(--plate-s)');
  }
  return s + '</svg>';
}
// pin stack: 12 slats x 2 px, 1 px gaps, on a 2 px --line-2 rail, no box; selected slat accent
export function stack(sel, o) {
  const { W, H } = o, n = 12, st = o.state || 'done', pend = st === 'pending', big = H >= 40;
  const bh = big ? 2 : Math.max((H - 4 - 11) / 12, .6), gap = 1, tot = n * bh + (n - 1) * gap, y0 = (H - tot) / 2;
  const bw = big ? 44 : Math.min(18, W * .45), x0 = (W - bw) / 2;
  let s = `<svg class="g st" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"${st === 'warm' ? ' opacity=".55"' : ''}>`;
  s += `<rect x="${r2(x0 - 5)}" y="${r2(y0 - 2)}" width="2" height="${r2(tot + 4)}" rx="1" fill="var(--line-2)"/>`;
  for (let i = 0; i < n; i++) {
    const y = y0 + i * (bh + gap), on = i < sel, liveS = o.live && i === sel - 1;
    const f = pend ? 'var(--line-2)' : liveS ? 'var(--accent)' : on ? (big ? 'var(--text)' : 'var(--plate-s)') : 'var(--line-2)';
    s += `<rect x="${r2(x0)}" y="${r2(y)}" width="${r2(bw)}" height="${r2(bh)}" rx="${r2(Math.min(1, bh / 2))}" fill="${f}"${!pend && !on && !liveS ? ' opacity=".6"' : ''}/>`;
  }
  return s + '</svg>';
}
// bodyweight: 2 px bar + 3 ticks of 12 / 20 / 12 px
export function bodyweight(reps, o) {
  const { W, H } = o, st = o.state || 'done', pend = st === 'pending', big = H >= 40, k = big ? 1 : H / 26;
  const tw = big ? 3 : 2, top = big ? (H - 24) / 2 : 2, span = big ? 64 : W - 8, bx = (W - span) / 2;
  let s = `<svg class="g bw" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"${st === 'warm' ? ' opacity=".55"' : ''}>`;
  s += `<rect x="${r2(bx)}" y="${r2(top)}" width="${r2(span)}" height="2" rx="1" fill="${pend ? 'var(--line-2)' : 'var(--steel)'}"/>`;
  [12, 20, 12].forEach((h, i) => { const x = W / 2 + (i - 1) * span * .28 - tw / 2, f = pend ? 'var(--line-2)' : (o.live && i === 1) ? 'var(--accent)' : big ? 'var(--text)' : 'var(--plate-s)'; s += `<rect x="${r2(x)}" y="${r2(top + 4)}" width="${tw}" height="${r2(h * k)}" rx="${tw / 2}" fill="${f}"/>`; });
  return s + '</svg>';
}
// timed: flat mini dial, ring 8 px
export function timed(sec, o) {
  const { W, H } = o, st = o.state || 'done', pend = st === 'pending', big = H >= 40;
  const ring = big ? 8 : 3, R = Math.min(W, H) / 2 - ring / 2 - .5, cx = W / 2, cy = H / 2, C = 2 * Math.PI * R, f = Math.min(sec / 60, 1);
  let s = `<svg class="g tm" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"${st === 'warm' ? ' opacity=".55"' : ''}>`;
  s += `<circle cx="${cx}" cy="${cy}" r="${r2(R)}" fill="none" stroke="${pend ? 'var(--line-2)' : big ? 'var(--rubber)' : 'var(--line-2)'}" stroke-width="${pend ? 1 : ring}"/>`;
  if (!pend) s += `<circle cx="${cx}" cy="${cy}" r="${r2(R)}" fill="none" stroke="${o.live && big ? 'var(--accent)' : big ? 'var(--text)' : 'var(--plate-s)'}" stroke-width="${ring}" stroke-dasharray="${r2(C * f)} 999" transform="rotate(-90 ${cx} ${cy})"/>`;
  return s + '</svg>';
}
// front-view plate
const front = (d, fill, { hole = .28, ring = true, stroke } = {}) => fill
  ? `<svg width="${d}" height="${d}" viewBox="0 0 ${d} ${d}" aria-hidden="true"><circle cx="${d / 2}" cy="${d / 2}" r="${d / 2}" fill="${fill}"/>${ring ? `<circle cx="${d / 2}" cy="${d / 2}" r="${r2(d / 2 - Math.max(2, d * .1))}" fill="none" stroke="var(--bg)" stroke-opacity=".3"/>` : ''}${hole ? `<circle cx="${d / 2}" cy="${d / 2}" r="${r2(d * hole / 2)}" fill="var(--hole,var(--bg))"/>` : ''}</svg>`
  : `<svg width="${d}" height="${d}" viewBox="0 0 ${d} ${d}" aria-hidden="true"><circle cx="${d / 2}" cy="${d / 2}" r="${d / 2 - .5}" fill="none" stroke="${stroke || 'var(--line-2)'}" stroke-width="1"/></svg>`;

// ---------------- chrome ----------------
const status = `<div class="sb"><span>9:41</span><svg width="68" height="12" viewBox="0 0 68 12" fill="currentColor" aria-hidden="true"><rect x="0" y="8" width="3" height="4" rx=".8"/><rect x="5" y="5.5" width="3" height="6.5" rx=".8"/><rect x="10" y="3" width="3" height="9" rx=".8"/><rect x="15" y="0" width="3" height="12" rx=".8"/><path d="M27 3.2a8 8 0 0 1 10 0l-1.3 1.5a6 6 0 0 0-7.4 0zM29.6 6.2a4.2 4.2 0 0 1 4.8 0L32 9z"/><rect x="43.5" y=".5" width="22" height="11" rx="3.4" fill="none" stroke="currentColor" opacity=".4"/><rect x="45.5" y="2.5" width="18" height="7" rx="2"/><rect x="66.5" y="4" width="1.5" height="4" rx=".7" opacity=".4"/></svg></div>`;
const homeInd = `<i class="hi"></i>`;
const IC = {
  home: (on) => `<svg viewBox="0 0 24 24"><path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z" ${on ? 'fill="currentColor"' : ''}/></svg>`,
  prog: (on) => `<svg viewBox="0 0 24 24">${on ? '<rect x="4" y="12" width="4" height="8" rx="1" fill="currentColor"/><rect x="10" y="7" width="4" height="13" rx="1" fill="currentColor"/><rect x="16" y="4" width="4" height="16" rx="1" fill="currentColor"/>' : '<rect x="4.5" y="12.5" width="3" height="7" rx="1"/><rect x="10.5" y="7.5" width="3" height="12" rx="1"/><rect x="16.5" y="4.5" width="3" height="15" rx="1"/>'}</svg>`,
  ex: (on) => `<svg viewBox="0 0 24 24"><path d="M2.5 12h19"/><rect x="5" y="7" width="3" height="10" rx="1" ${on ? 'fill="currentColor"' : ''}/><rect x="16" y="7" width="3" height="10" rx="1" ${on ? 'fill="currentColor"' : ''}/></svg>`,
  me: (on) => `<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4" ${on ? 'fill="currentColor"' : ''}/><path d="M4.5 20c.8-3.8 3.8-6 7.5-6s6.7 2.2 7.5 6z" ${on ? 'fill="currentColor"' : ''}/></svg>`,
};
const tabbar = on => `<nav class="tabbar">${[['home', 'Дім'], ['prog', 'Прогрес'], ['ex', 'Вправи'], ['me', 'Профіль']].map(([k, l]) => `<a class="${k === on ? 'on' : ''}">${IC[k](k === on)}<span>${l}</span></a>`).join('')}</nav>`;
const xIcon = `<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M3 3l12 12M15 3 3 15" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`;
const chev = `<svg class="chev" width="8" height="13" viewBox="0 0 8 13" aria-hidden="true"><path d="M1.5 1.5 6.5 6.5l-5 5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const backIcon = `<svg width="12" height="20" viewBox="0 0 12 20" aria-hidden="true"><path d="M10 2 2 10l8 8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const check = (c = 'currentColor', s = 20) => `<svg width="${s}" height="${s}" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10.5l4 4 8-9" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const shareIc = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3M7.5 7.5 12 3l4.5 4.5M5 12v7.5A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V12"/></svg>`;
const fitJs = `<script>(()=>{const go=()=>document.querySelectorAll('[data-fit]').forEach(e=>{let w=+e.dataset.wdth||140;const min=+e.dataset.min||100;e.style.fontVariationSettings="'wdth' "+w;while(e.scrollWidth>e.clientWidth+.5&&w>min){w-=5;e.style.fontVariationSettings="'wdth' "+w}});document.fonts.ready.then(go);go()})()</script>`;
const page = (title, body, { cls = '', extraHead = '' } = {}) => `<!doctype html><html lang="uk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark light"><title>${title}</title><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="${FONTS}" rel="stylesheet"><link rel="stylesheet" href="style.css">${extraHead}</head><body class="${cls}">${body}${fitJs}</body></html>`;

// ---------------- css ----------------
const css = fs.readFileSync(path.join(D, 'style.src.css'), 'utf8');
write('style.css', css);

const wm = `<div class="wm">Spotter<i></i></div>`;
// header: segments = progress of each exercise; seg 1 = sets done / sets total (same state on set and rest)
// segments = exercises: done --text-2, current --text, pending --line-2 (identical on every workout screen)
const wheader = (name, cur, tm = '18:42') => `<div class="wh"><a class="x" aria-label="Закрити">${xIcon}</a><div class="c"><span>${name}</span><div class="seg" aria-label="Вправа ${cur + 1} з 5">${[0, 1, 2, 3, 4].map(i => `<i class="${i < cur ? 'd' : i === cur ? 'c' : ''}"></i>`).join('')}</div></div><div class="tm">${tm}</div></div>`;

// ================= shared: one bar, one palette =================
// body plates (>= 10 kg) --rubber, small plates --steel, the newest plate --accent. Same component on home, set, PR.
const numH = v => v.includes(',') ? v.replace(/,(\d+)$/, '<small>,$1</small>') : v;
const BAR = (kg, o) => barbell(kg, { W: 441, clip: true, pk: 1.18, ...o });

// ================= 1 home =================
// «Ноги» is the hero. The bar sits between title and number; the week is a 7-slot loaded bar.
function weekBar(days) { // days: [{l, k: done|today|rest|future}]
  const W = 361, H = 40, cy = 20, n = days.length, cx = i => 22 + i * (W - 44) / (n - 1);
  let s = `<svg class="wkbar" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">`;
  s += `<rect x="0" y="${cy - 1.5}" width="${W}" height="3" rx="1.5" fill="var(--steel)"/>`;
  for (const x of [4, W - 8]) s += `<rect x="${x}" y="${cy - 8}" width="4" height="16" rx="1" fill="var(--steel)"/>`;
  days.forEach((d, i) => {
    const x = cx(i);
    if (d.k === 'done') s += `<rect x="${x - 5}" y="${cy - 18}" width="10" height="36" rx="2" fill="var(--text)"/>`;
    else if (d.k === 'today') s += `<rect x="${x - 4}" y="${cy - 17}" width="8" height="34" rx="2" fill="var(--bg)" stroke="var(--accent)" stroke-width="2"/>`;
    else s += `<rect x="${x - .5}" y="${cy - 6}" width="1" height="12" fill="var(--line-2)"/>`;
  });
  return s + '</svg>';
}
const WEEK = [{ l: 'Пн', k: 'done' }, { l: 'Вт', k: 'rest' }, { l: 'Ср', k: 'done' }, { l: 'Чт', k: 'rest' }, { l: 'Пт', k: 'today' }, { l: 'Сб', k: 'future' }, { l: 'Нд', k: 'future' }];
write('home-nophoto.html', page('Штанга · Дім', `${status}
<div class="a" style="top:56px">${wm}<div class="date">Пʼятниця, 4 грудня</div></div><a class="av" aria-label="Профіль"><i>В</i></a>
<div class="kick a" style="top:116px">Тренування 3 з 3 цього тижня</div>
<div class="day a" style="top:136px">Ноги</div>
<div class="meta a" style="top:208px">5 вправ · ~50 хв · Back Squat 3 × 5</div>
<div class="bleed" style="top:240px;height:96px">${BAR(77.5, { H: 96, live: [2] })}</div>
<div class="a wline" style="top:344px"><b class="num">${numH('77,5')}</b><span class="u">кг</span><span class="dl">+2,5 від минулого разу</span></div>
<a class="cta" style="top:404px">Почати тренування</a>
<div class="a row2" style="top:488px"><span class="hd">Тиждень на штанзі</span><span class="hd r">4 тижні без пропусків</span></div>
<div class="a wk" style="top:512px">${weekBar(WEEK)}<div class="wkl">${WEEK.map(d => `<span class="${d.k}">${d.l}</span>`).join('')}</div></div>
<div class="meta a pers" style="top:588px">Ще один диск — і тиждень закрито.</div>
<div class="a" style="top:640px"><div class="hd">Останні сесії</div>
<div class="lr" style="margin-top:8px"><span class="l">${barbell(100, { W: 40, H: 20 })}Ср · Тяга</span><span class="r">10,2 т · 52 хв</span></div>
<div class="lr"><span class="l">${barbell(60, { W: 40, H: 20 })}Пн · Жим</span><span class="r">8,6 т · 47 хв</span></div></div>
${tabbar('home')}`));

// ================= 2 set =================
const row = ({ g, n, v, st, r = '', cls = '' }) => `<div class="sr ${st}${cls ? ' ' + cls : ''}">${g}<span class="n">${n}</span><span class="v">${v}</span><span class="rt">${r}</span></div>`;
const fIc = {
  tech: `<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M6.5 5.3v5.4L10.8 8z" fill="currentColor"/></svg>`,
  swap: `<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 5.5h10l-2.5-2.5M13.5 10.5h-10L6 13" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  pain: `<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M8 4.6v4.2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="8" cy="11.1" r="1" fill="currentColor"/></svg>`,
};
const footer = `<div class="tx"><a>${fIc.tech}Техніка</a><a>${fIc.swap}Замінити</a><a>${fIc.pain}Біль</a></div>`;
// numerals: unit inline as a 15/600 suffix, no underlines; focus = 2 px accent caret only while editing
const zone1 = ({ kick, glyph, cap, in1, in2, st1, st2, mv = false }) => `
<div class="kick a${mv ? ' mv-k' : ''}" style="top:112px">${kick}</div>
<div class="bleed${mv ? ' mv-bar' : ''}" style="top:132px;height:104px">${glyph}</div>
<div class="cap a${mv ? ' mv-cap' : ''}" style="top:244px">${cap}</div>
<div class="nums a" style="top:270px">
 <div class="nc"><b class="num${mv ? ' roll' : ''}" data-fit data-wdth="130" data-min="80"><span class="v">${mv ? in1[0] : numH(in1[0])}</span><i class="un">${in1[1]}</i></b><div class="keys"><a>${st1[0]}</a><a${mv ? ' class="tap"' : ''}>${st1[1]}</a></div></div>
 <div class="nc"><b class="num" data-fit data-wdth="130" data-min="80"><span class="v">${numH(in2[0])}</span><i class="un">${in2[1]}</i></b><div class="keys"><a>${st2[0]}</a><a>${st2[1]}</a></div></div>
</div>`;
const setPage = ({ file, title, head, rows, last, ...z }) => write(file, page(title, `${status}${head}${zone1(z)}
<section class="sheet">
 <div class="rows">${rows.map(row).join('')}</div>
 <div class="last">${last}</div>
 <a class="cta big">${check('#fff', 22)}Зарахувати підхід</a>
 ${footer}
</section>${homeInd}`));
const S = (fn, v, o = {}) => fn(v, { W: 40, H: 20, ...o });
const done = check('var(--text-2)', 18);
setPage({ file: 'set.html', title: 'Штанга · Підхід', head: wheader('Back Squat', 0), kick: 'Підхід 1/3 · робочий',
  glyph: BAR(77.5, { H: 104, live: [2] }), cap: '25 + 2,5 + 1,25 на кожну сторону',
  in1: [t(77.5), 'кг'], in2: ['5', 'повт.'], st1: ['−2,5', '+2,5'], st2: ['−1', '+1'],
  rows: [
    { g: S(barbell, 20, { state: 'warm' }), n: 'Розм.', v: '20 × 8', st: 'warm', r: done },
    { g: S(barbell, 50, { state: 'warm' }), n: 'Розм.', v: '50 × 5', st: 'warm', r: done },
    { g: S(barbell, 77.5), n: '1', v: '77,5 × 5', st: 'live', r: 'зараз' },
    { g: S(barbell, 77.5, { state: 'pending' }), n: '2', v: '77,5 × 5', st: 'pend' },
    { g: S(barbell, 77.5, { state: 'pending' }), n: '3', v: '77,5 × 5', st: 'pend' }],
  last: 'Минулого разу 75 × 5 · рекорд 80 × 3' });
setPage({ file: 'set-dumbbell.html', title: 'Штанга · Гантелі', head: wheader('Жим гантелей', 3, '38:20'), kick: 'Підхід 1/3 · робочий',
  glyph: dumbbell(22.5, { W: 441, H: 96, live: true }), cap: '22,5 кг у кожній руці · +2,5 від минулого',
  in1: [t(22.5), 'кг'], in2: ['10', 'повт.'], st1: ['−2,5', '+2,5'], st2: ['−1', '+1'],
  rows: [
    { g: S(dumbbell, 12.5, { state: 'warm' }), n: 'Розм.', v: '12,5 × 10', st: 'warm', r: done },
    { g: S(dumbbell, 17.5, { state: 'warm' }), n: 'Розм.', v: '17,5 × 6', st: 'warm', r: done },
    { g: S(dumbbell, 22.5), n: '1', v: '22,5 × 10', st: 'live', r: 'зараз' },
    { g: S(dumbbell, 22.5, { state: 'pending' }), n: '2', v: '22,5 × 10', st: 'pend' },
    { g: S(dumbbell, 22.5, { state: 'pending' }), n: '3', v: '22,5 × 10', st: 'pend' }],
  last: 'Минулого разу 20 × 10 · рекорд 22,5 × 8' });

// ================= 3 rest =================
// the bezel is a plate seen face-on; countdown arc is its rim. Numeral in the house display (300, wdth 125).
{
  const SZ = 340, R = SZ / 2, RUB = 22, rc = R - RUB / 2, arcR = R - 2.5, frac = 48 / 120;
  let ticks = ''; for (let i = 0; i <= 30; i++) { const a = Math.PI / 2 + i / 30 * Math.PI + .0001, ro = R - 5, ri = R - RUB + 5, mj = i % 5 === 0; const r0 = mj ? ri : ri + 3, r1 = mj ? ro : ro - 3; ticks += `<line x1="${r2(R + Math.sin(a) * r0)}" y1="${r2(R - Math.cos(a) * r0)}" x2="${r2(R + Math.sin(a) * r1)}" y2="${r2(R - Math.cos(a) * r1)}" stroke="var(--rim-ink)" stroke-width="1"/>`; }
  const ea = frac * 2 * Math.PI;
  write('rest.html', page('Штанга · Пауза', `${status}${wheader('Back Squat', 0)}
<svg class="dial" viewBox="0 0 ${SZ} ${SZ}" width="${SZ}" height="${SZ}" aria-hidden="true">
<circle cx="${R}" cy="${R}" r="${R - RUB}" fill="var(--hub)"/>
<circle cx="${R}" cy="${R}" r="${rc}" fill="none" stroke="var(--ring)" stroke-width="${RUB}"/>
<circle cx="${R}" cy="${R}" r="${R - .5}" fill="none" stroke="var(--ring-edge)"/><circle cx="${R}" cy="${R}" r="${R - RUB + .5}" fill="none" stroke="var(--ring-edge)"/>
<circle cx="${R}" cy="${R}" r="${R - RUB - 1.5}" fill="none" stroke="var(--hub-rim)" stroke-width="2"/>
<path id="tp" d="M${R - rc} ${R}A${rc} ${rc} 0 0 1 ${R + rc} ${R}" fill="none"/>
<text font-family="Golos Text" font-weight="600" font-size="10" fill="var(--rim-ink)" letter-spacing="2.4" dominant-baseline="central" text-anchor="middle"><textPath href="#tp" startOffset="50%">ПАУЗА · BACK SQUAT · ПІДХІД 1</textPath></text>
${ticks}
<circle cx="${R}" cy="${R}" r="${arcR}" fill="none" stroke="var(--accent)" stroke-width="4" stroke-linecap="round" stroke-dasharray="${r2(2 * Math.PI * arcR * frac)} 3000" transform="rotate(-90 ${R} ${R})"/>
<circle cx="${r2(R + Math.sin(ea) * arcR)}" cy="${r2(R - Math.cos(ea) * arcR)}" r="5" fill="var(--accent)" stroke="var(--bg)" stroke-width="2"/>
</svg>
<div class="clock num" data-fit data-wdth="125" data-min="100">0:48</div>
<div class="meta a c" style="top:462px">Минуло 1:12 · пауза 2:00</div>
<div class="a rctl" style="top:492px"><a class="pl">−15 с</a><a class="skip">Пропустити паузу</a><a class="pl">+15 с</a></div>
<div class="hd a" style="top:560px">Як пішов підхід?</div>
<div class="feel a" style="top:584px"><a>Легко</a><a class="on">Саме те</a><a>На межі</a></div>
<div class="a next" style="top:648px">${barbell(77.5, { W: 40, H: 20, state: 'pending' })}<div><b>Далі: підхід 2 · 77,5 × 5</b><small>Було 75 × 5. Сьогодні більше</small></div></div>
<a class="cta alt rest-go" style="top:762px">Почати підхід<i class="tc">до кінця 0:48</i></a>${homeInd}`));
}

// ================= 4 stats =================
const W8 = [65, 67.5, 67.5, 70, 72.5, 75, 77.5, 80], LB = ['5 жов', '12', '19', '26', '2 лис', '9', '16', '23'];
function plateWall({ X0, P, CW, BASE, PH = 12, PG = 2, PRH = 14, pin = 8, step = 1.25, sel = -1 }) {
  let s = `<line x1="${X0 - 2}" x2="${X0 + 7 * P + CW + 2}" y1="${BASE + .5}" y2="${BASE + .5}" stroke="var(--line-2)"/>`;
  const tops = [];
  W8.forEach((kg, i) => {
    const n = Math.round((kg - 60) / 2 / step), x = X0 + i * P, pr = i === 7;
    let y = BASE, g = '', prPlate = '';
    for (let k = 0; k < n; k++) {
      const acc = pr && k === n - 1, h = acc ? PRH : PH; y -= PG + h;
      const pl = `<rect x="${x}" y="${y}" width="${CW}" height="${h}" rx="2" fill="${acc ? 'var(--pr)' : i === sel ? 'var(--text)' : 'var(--wplate)'}"/><rect x="${x + 2}" y="${y}" width="${CW - 4}" height="1" fill="#fff" opacity="${acc ? .3 : .14}"/>`;
      if (acc) prPlate = pl; else g += pl;
    }
    tops.push(y);
    s += `<rect x="${x + CW / 2 - 1}" y="${y - pin}" width="2" height="${BASE - y + pin}" fill="var(--line-2)"/>` + g + (prPlate ? `<g class="prdrop">${prPlate}</g>` : '');
  });
  return { svg: s, tops };
}
const prGlyph = `<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="0" width="12" height="24" rx="2" fill="var(--rubber)" stroke="var(--rub-edge)"/><rect x="15" y="0" width="3" height="24" rx="1" fill="var(--accent)"/></svg>`;
{
  const X0 = 16, P = 44, CW = 30, BASE = 446, SEL = 7;
  const w = plateWall({ X0, P, CW, BASE, sel: SEL });
  const cx = i => X0 + i * P + CW / 2;
  const tipW = 132, tipL = Math.min(cx(SEL) - tipW / 2, 377 - tipW), tipT = w.tops[SEL] - 8 - 20 - 28;
  const rec = (g, name, v, d) => `<div class="rc">${g}<small>${name}</small><b class="num">${v}</b><span>${d}</span></div>`;
  write('stats.html', page('Штанга · Прогрес', `${status}
<div class="h-large a" style="top:60px">Прогрес</div>
<div class="sc" style="top:110px"><a class="on"><span>Сила</span></a><a><span>Обсяг</span></a><a><span>Історія</span></a></div>
<div class="a pick" style="top:162px">Back Squat<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 5l5 5 5-5" fill="none" stroke="var(--text-2)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
<div class="a row2" style="top:206px"><span class="stat">+15<small>кг</small></span><span class="meta">за 8 тижнів · 65 → 80</span></div>
<svg class="abs" width="393" height="852" viewBox="0 0 393 852" aria-hidden="true">${w.svg}<line x1="${cx(SEL) + .5}" x2="${cx(SEL) + .5}" y1="${tipT + 28}" y2="${w.tops[SEL] - 8}" stroke="var(--line-2)"/></svg>
<span class="axis" style="left:359px;top:${BASE - 14}px">60</span>
<span class="scrub" style="left:${tipL}px;top:${tipT}px">23 лис · 80 × 3</span>
${LB.map((l, i) => `<span class="wl${i === SEL ? ' on' : ''}" style="left:${i ? cx(i) - 22 : 16}px;top:${BASE + 8}px${i ? '' : ';text-align:left'}">${l}</span>`).join('')}
<div class="prc" style="top:490px">${prGlyph}<div class="tx2"><small>Новий рекорд · 23 лис</small><b>80 кг × 3</b></div><a class="sh">${shareIc}Похвалитися</a></div>
<div class="a row2" style="top:580px"><span class="hd">Рекорди</span><span class="hd r">усі 12 →</span></div>
<div class="a recs3" style="top:604px">${rec(barbell(60, { W: 40, H: 20 }), 'Жим лежачи', '60×5', '21 лис')}${rec(barbell(110, { W: 40, H: 20 }), 'Станова', '110×3', '14 лис')}${rec(barbell(40, { W: 40, H: 20 }), 'Жим стоячи', '40×5', '7 лис')}</div>
${tabbar('prog')}`));
}

// ================= 5 settings =================
{
  const inv = [25, 20, 15, 10, 5, 2.5, 1.25], dia = { 25: 20, 20: 20, 15: 20, 10: 20, 5: 15, 2.5: 12, 1.25: 9 };
  const invHtml = inv.map(k => `<span class="${k === 15 ? 'miss' : ''}">${k === 15 ? front(dia[k], null, { stroke: 'var(--text-3)' }) : front(dia[k], 'var(--text-2)', { hole: .3, ring: false })}${t(k)}</span>`).join('');
  const rw = (l, v, { c = true, end = false } = {}) => `<div class="lrow${end ? ' end' : ''}"><span>${l}</span><span class="v">${v}${c ? chev : ''}</span></div>`;
  write('list.html', page('Штанга · Налаштування', `${status}
<a class="back">${backIcon}<span>Профіль</span></a>
<div class="h-large a" style="top:102px">Налаштування</div>
<div class="a" style="top:140px">
<div class="sec">Графік</div>
${rw('Днів на тиждень', '3')}${rw('Дні', 'Пн · Ср · Пт')}${rw('Спліт', 'Жим · Тяга · Ноги', { end: true })}
<div class="sec">Зал</div>
${rw('Місце', 'Зал')}${rw('Обладнання', 'Усе доступне')}<div class="lrow end tall"><span>Диски</span><span class="v"><span class="inv">${invHtml}</span>${chev}</span></div>
<div class="sec">Пауза</div>
${rw('Тривалість', '2:00')}<div class="lrow end"><span>Вібрація на 0:00</span><a class="tgw" role="switch" aria-checked="true" aria-label="Вібрація на 0:00"><i class="tg on"></i></a></div>
<div class="sec">Вигляд</div>
${rw('Тема', 'Як у системі', { end: true })}
<p class="foot">Немає диска на 15? Порахуємо з тих, що є.</p>
</div>${homeInd}`));
}

// ================= 6 glyph sheet =================
{
  const fam = (top, name, note, M, ss) => `<div class="fam" style="top:${top}px"><div class="fh"><b>${name}</b><span>${note}</span></div><div class="frow"><div class="m">${M}</div><div class="ss">${ss.map(([g, c]) => `<div class="s"><div class="sg">${g}</div><span>${c}</span></div>`).join('')}</div></div></div>`;
  const s3 = (fn, v, w) => [[S(fn, v), 'готово'], [S(fn, w ?? v, { state: 'warm' }), 'розминка'], [S(fn, v, { state: 'pending' }), 'далі']];
  write('glyphs.html', page('Штанга · Гліфи', `${status}
<a class="back">${backIcon}<span>Вправи</span></a>
<div class="h-large a" style="top:102px">Гліфи</div>
<div class="meta a" style="top:144px">Один плоский матеріал. Штанга — герой</div>
${fam(184, 'Штанга', 'диски на кожну сторону', barbell(77.5, { W: 150, H: 52, live: [2], clip: true }), s3(barbell, 77.5, 50))}
${fam(306, 'Гантелі', 'ручка й пара дисків', dumbbell(22.5, { W: 150, H: 52, live: true }), s3(dumbbell, 22.5, 12.5))}
${fam(428, 'Блок', 'штифт у вибраному блоці', stack(9, { W: 150, H: 52, live: true }), s3(stack, 9, 5))}
${fam(550, 'Вага тіла', 'перекладина, повтори рисками', bodyweight(8, { W: 150, H: 52, live: true }), s3(bodyweight, 8))}
${fam(672, 'Час', 'міні-диск паузи', timed(45, { W: 52, H: 52, live: true }), s3(timed, 45, 30))}
${homeInd}`));
}

// ================= 7 PR story card (share export, 9:16 360x640 = 1080x1920 @3x) =================
const storyCard = (cw, tagline = 'Ноги не пропускаю.') => {
  const w = plateWall({ X0: 22, P: 40, CW: 26, BASE: 92, PH: 8, PG: 3, PRH: 10, pin: 6, step: 1.25 });
  const cx = i => 22 + i * 40 + 13;
  return `<div class="storyb ${cw}"><div class="story">
<div class="st-top"><span class="pill"><i></i>Новий рекорд</span><span class="st-d">23 листопада</span></div>
<div class="st-bar">${barbell(80, { W: 408, H: 116, live: [1], clip: true, pk: 1.18 })}</div>
<div class="st-num num" data-fit data-wdth="150" data-min="110">80×3</div>
<div class="st-sub"><b>Back Squat</b> · новий рекорд · кг × повтори</div>
<div class="st-delta">+15 кг за 8 тижнів</div>
<div class="st-strip"><svg width="328" height="96" viewBox="0 0 328 96" aria-hidden="true">${w.svg}</svg>
<span class="st-y" style="left:${cx(0) - 16}px;top:${22 + w.tops[0] - 6 - 18}px">65</span><span class="st-y on" style="left:${cx(7) - 16}px;top:${22 + w.tops[7] - 6 - 18}px">80</span>
<div class="st-ax">жовтень → листопад</div></div>
<div class="st-line">${tagline}</div>
<div class="st-handle">@vadym</div>
<div class="st-foot"><span>24 тренування · 0 пропусків</span><span class="st-mark">S<i></i></span></div>
</div></div>`;
};
write('story.html', page('Штанга · Рекорд', storyCard('dark'), { cls: 'storypage' }));
write('story-red.html', page('Штанга · Рекорд', storyCard('red'), { cls: 'storypage' }));
write('story-cream.html', page('Штанга · Рекорд', storyCard('cream'), { cls: 'storypage' }));

// ================= 7b PR takeover: the in-app screen IS the story card (full-bleed vermilion) =================
const prScreen = () => {
  const w = plateWall({ X0: 24, P: 44, CW: 30, BASE: 120, PH: 10, PG: 3, PRH: 13, pin: 8, step: 1.25 });
  const cx = i => 24 + i * 44 + 15;
  return `<div class="pr">
<div class="sb dk"><span>9:41</span><svg width="68" height="12" viewBox="0 0 68 12" fill="currentColor" aria-hidden="true"><rect x="0" y="8" width="3" height="4" rx=".8"/><rect x="5" y="5.5" width="3" height="6.5" rx=".8"/><rect x="10" y="3" width="3" height="9" rx=".8"/><rect x="15" y="0" width="3" height="12" rx=".8"/><rect x="43.5" y=".5" width="22" height="11" rx="3.4" fill="none" stroke="currentColor" opacity=".5"/><rect x="45.5" y="2.5" width="18" height="7" rx="2"/></svg></div>
<div class="a pr-top" style="top:62px"><span class="pill"><i></i>Новий рекорд</span><span class="st-d">Back Squat · 23 лис</span></div>
<div class="bleed pr-bar" style="top:112px;height:120px">${BAR(80, { H: 120, live: [1] })}</div>
<div class="a pr-num-w" style="top:246px"><div class="pr-num num" data-fit data-wdth="150" data-min="90"><span class="pn">80×3</span></div></div>
<div class="a pr-sub" style="top:360px"><b>кг × повтори</b> · на 2,5 кг більше, ніж будь-коли</div>
<div class="a pr-delta" style="top:392px">+15 кг за 8 тижнів</div>
<div class="a pr-wall" style="top:432px"><svg width="361" height="124" viewBox="0 0 361 124" aria-hidden="true">${w.svg}</svg>
<span class="st-y" style="left:${cx(0) - 16}px;top:${w.tops[0] - 8 - 18}px">65</span><span class="st-y on pr80" style="left:${cx(7) - 16}px;top:${w.tops[7] - 8 - 18}px">80</span>
<div class="st-ax">жовтень → листопад</div></div>
<div class="a pr-line" style="top:598px"><span class="ty">Ноги не пропускаю.</span></div>
<div class="a pr-me" style="top:644px"><span>@vadym · 24 тренування · 0 пропусків</span><span class="st-mark">S<i></i></span></div>
<a class="pr-share" style="top:706px">${shareIc}Похвалитися</a>
<a class="pr-next" style="top:770px">Далі</a>
</div>`;
};
write('pr.html', page('Штанга · Рекорд', prScreen() + homeInd, { cls: 'prpage' }));

// ================= 8 motion: the loading ritual → set → M→S → red PR takeover (6 s) =================
// beats: empty bar → 25 pair slides on (220 ms, tick) → 5 pair (the PR plate) → collars clamp 2 px overshoot →
// ✓ press (scale .97, #B8301F, 90 ms) → FLIP copy flies into row 3 while the hero bar stays → red wipe from the CTA →
// PR plate drops on the pin (400 ms, cubic-bezier(.3,1.5,.5,1)) → «80×3» rolls in → tagline types on → buttons rise
{
  const rows = [
    { g: S(barbell, 20, { state: 'warm' }), n: 'Розм.', v: '20 × 8', st: 'warm', r: done },
    { g: S(barbell, 50, { state: 'warm' }), n: 'Розм.', v: '50 × 5', st: 'warm', r: done },
    { g: S(barbell, 77.5), n: '1', v: '77,5 × 5', st: 'warm', r: done },
    { g: S(barbell, 77.5), n: '2', v: '77,5 × 5', st: 'warm', r: done }];
  write('motion.html', page('Штанга · Ритуал', `${status}${wheader('Back Squat', 0, '24:06')}${zone1({ mv: true,
    kick: '<span class="k1">Підхід 3/3 · завантаж штангу</span><span class="k2">Підхід 3/3 · рекорд на кону</span>',
    glyph: BAR(80, { H: 104, live: [1], inc: 0 }), cap: '<span class="c1">Порожній гриф · 20 кг</span><span class="c2">25 + 5 на кожну сторону</span>',
    in1: ['<span class="r0">20</span><span class="r1">70</span><span class="r2">80</span>', 'кг'], in2: ['3', 'повт.'], st1: ['−2,5', '+2,5'], st2: ['−1', '+1'] })}
<section class="sheet">
 <div class="rows">${rows.map(row).join('')}<i class="gut"></i>
  <div class="sr live mv-r3"><span class="tg1">${S(barbell, 80)}</span><span class="n">3</span><span class="v">80 × 3</span><span class="rt"><em class="now">рекорд?</em><em class="ok">${done}</em></span></div></div>
 <div class="last">Рекорд 77,5 × 3 · сьогодні +2,5</div>
 <a class="cta big mv-ok">${check('#fff', 22)}Зарахувати підхід</a>
 ${footer}
</section>
<div class="ghost" aria-hidden="true"><div class="gi">${BAR(80, { H: 104, live: [1] })}</div></div>
<div class="wipe" aria-hidden="true"></div>
<div class="sceneB">${prScreen()}</div>
${homeInd}`, { cls: 'motion' }));
}

// ================= icons =================
{
  const ic = ({ bg, fg, small = false, dot = '#D63B2D', rim = '#9E2A1F', holeC }) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512"><style>@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@1,900&amp;display=swap');</style><rect width="512" height="512" fill="${bg}"/><text x="${small ? 222 : 228}" y="${small ? 420 : 414}" text-anchor="middle" font-family="Playfair Display,Georgia,serif" font-style="italic" font-weight="900" font-size="${small ? 470 : 448}" fill="${fg}" stroke="${fg}" stroke-width="${small ? 22 : 15}" stroke-linejoin="round">S</text><circle cx="${small ? 404 : 410}" cy="${small ? 368 : 365}" r="${small ? 54 : 44}" fill="${dot}" stroke="${rim}" stroke-width="${small ? 6 : 4}"/>${small ? '' : `<circle cx="410" cy="365" r="11" fill="${holeC || bg}"/>`}</svg>`;
  write('icon.svg', ic({ bg: '#0F0F10', fg: '#F2F1EE' }));
  write('icon-light.svg', ic({ bg: '#F2F1EE', fg: '#141416' }));
  write('icon-small.svg', ic({ bg: '#0F0F10', fg: '#F2F1EE', small: true }));
  write('icon-small-light.svg', ic({ bg: '#F2F1EE', fg: '#141416', small: true }));
  write('icon-sizes.html', page('Штанга · Іконка', `<div class="isz">${['icon.svg', 'icon-light.svg'].map(f => `<div class="irow">${[180, 120, 60].map(s => `<img src="${f}" width="${s}" height="${s}" style="border-radius:${s * .225}px">`).join('')}${[40, 29].map(s => `<img src="${f.includes('light') ? 'icon-small-light.svg' : 'icon-small.svg'}" width="${s}" height="${s}" style="border-radius:${s * .225}px">`).join('')}</div>`).join('')}<div class="ilab">180 · 120 · 60 — повна іконка · 40 · 29 — без отвору</div></div>`, { cls: 'iconpage' }));
}
console.log('synthesis ok');
