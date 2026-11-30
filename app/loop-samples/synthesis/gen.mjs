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
      const [h, th] = SPEC[k], pw = Math.max(th * u, 2), ph = h * u, px = d > 0 ? x : x - pw, py = cy - ph / 2;
      const rx = Math.min(.5 * u, pw / 2.2);
      let r;
      if (pend) r = pw < 4 ? `<rect x="${r2(px)}" y="${r2(py)}" width="${r2(pw)}" height="${r2(ph)}" rx="${r2(rx)}" fill="var(--line-2)"/>` : `<rect x="${r2(px + .5)}" y="${r2(py + .5)}" width="${r2(pw - 1)}" height="${r2(ph - 1)}" rx="${r2(rx)}" ${outline}/>`;
      else {
        const live = o.live && o.live.includes(i), chg = o.change && o.change.includes(i);
        const fill = live ? 'var(--accent)' : chg ? 'var(--steel-hi)' : big ? 'var(--rubber)' : 'var(--plate-s)';
        r = `<rect x="${r2(px)}" y="${r2(py)}" width="${r2(pw)}" height="${r2(ph)}" rx="${r2(rx)}" fill="${fill}"${big && !live && !chg ? ` stroke="var(--rub-edge)" stroke-width="1" paint-order="fill"` : ''}/>`;
        if (big) r += `<rect x="${r2(px + rx * .6)}" y="${r2(py + .5)}" width="${r2(Math.max(pw - rx * 1.2, 1))}" height="1" fill="#fff" opacity="${live ? .28 : .14}"/>`;
      }
      if (o.inc != null && i >= o.inc) inc += r; else s += r;
      x += d * (pw + gap);
    });
    if (inc) s += `<g class="inc ${d > 0 ? 'R' : 'L'}">${inc}</g>`;
    if (o.clip && big && !pend) { const cw = Math.max(1.3 * u, 3), chh = 3.6 * u; s += `<g class="clip ${d > 0 ? 'R' : 'L'}">` + steel(d > 0 ? x : x - cw, cy - chh / 2, cw, chh, 1) + `</g>`; }
  }
  return s + '</svg>';
}
// dumbbell: short handle + one plate pair (+ thin outer plate = the increment)
export function dumbbell(kg, o) {
  const { W, H } = o, cx = W / 2, cy = H / 2, st = o.state || 'done', pend = st === 'pending', big = H >= 40;
  const hw = big ? H * 1.25 : W * .36, pw = big ? H * .17 : Math.max(5, W * .12), ph = H * (big ? .78 : .8), hh = big ? H * .08 : 2.4;
  const ow = big ? H * .06 : 2, oh = ph * .82;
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
// pin stack: 12 slats, 1 px gaps, selected slat accent, group centred
export function stack(sel, o) {
  const { W, H } = o, n = 12, st = o.state || 'done', pend = st === 'pending', big = H >= 40;
  const gap = 1, bh = (H - (n - 1) * gap) / n, bw = big ? H * 1.1 : Math.min(18, W * .4), pin = big ? 18 : 6, x0 = (W - bw - pin) / 2;
  let s = `<svg class="g st" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"${st === 'warm' ? ' opacity=".55"' : ''}>`;
  for (let i = 0; i < n; i++) {
    const y = i * (bh + gap), on = i < sel, liveS = o.live && i === sel - 1;
    const f = pend ? (on ? outline : `fill="var(--line)"`) : liveS ? `fill="var(--accent)"` : on ? `fill="${big ? 'var(--rubber)' : 'var(--plate-s)'}"` : `fill="var(--line)"`;
    s += `<rect x="${r2(x0)}" y="${r2(y)}" width="${r2(bw)}" height="${r2(bh)}" rx="${big ? 1.5 : .5}" ${f}/>`;
  }
  const py = (sel - 1) * (bh + gap) + bh / 2;
  s += `<rect x="${r2(x0 + bw + 1)}" y="${r2(py - (big ? 1.5 : 1))}" width="${pin - 1}" height="${big ? 3 : 2}" rx="1" fill="${pend ? 'var(--line-2)' : 'var(--steel)'}"/>`;
  return s + '</svg>';
}
// bodyweight: 2 px bar + 3 x ticks
export function bodyweight(reps, o) {
  const { W, H } = o, st = o.state || 'done', pend = st === 'pending', big = H >= 40;
  const tick = big ? 28 : Math.round(H * .6), tw = big ? 4 : 2, top = big ? 6 : 3;
  let s = `<svg class="g bw" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"${st === 'warm' ? ' opacity=".55"' : ''}>`;
  const span = big ? W * .6 : W - 6, bx = (W - span) / 2;
  s += `<rect x="${r2(bx)}" y="${top}" width="${r2(span)}" height="2" rx="1" fill="${pend ? 'var(--line-2)' : 'var(--steel)'}"/>`;
  const xs = [-1, 0, 1].map(k => W / 2 + k * span * .26 - tw / 2);
  xs.forEach((x, i) => { const f = pend ? 'var(--line-2)' : (o.live && i === 2) ? 'var(--accent)' : big ? 'var(--text)' : 'var(--plate-s)'; s += `<rect x="${r2(x)}" y="${top + 2}" width="${tw}" height="${tick}" rx="${tw / 2}" fill="${f}"/>`; });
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
const wheader = (name, segs, tm = '18:42') => `<div class="wh"><a class="x" aria-label="Закрити">${xIcon}</a><div class="c"><span>${name}</span><div class="seg" aria-label="Вправа 1 з 5">${segs.map(f => `<i><b style="width:${Math.round(f * 100)}%"></b></i>`).join('')}</div></div><div class="tm">${tm}</div></div>`;

// ================= 1 home =================
const wk = (k, l) => k === 'done' ? `<div class="col done"><div class="m">${front(28, 'var(--plate-s)')}</div><span>${l}</span></div>`
  : k === 'today' ? `<div class="col today"><div class="m"><i class="ring"></i></div><span>${l}</span></div>`
  : k === 'plan' ? `<div class="col"><div class="m">${front(28, null)}</div><span>${l}</span></div>`
  : `<div class="col"><div class="m"><i class="hl"></i></div><span>${l}</span></div>`;
write('home-nophoto.html', page('Штанга · Дім', `${status}
<div class="a" style="top:56px">${wm}<div class="date">Пʼятниця, 4 грудня</div></div><a class="av" aria-label="Профіль"><i>В</i></a>
<div class="kick a" style="top:116px">Сьогодні · 3/3</div>
<div class="day a" style="top:136px">Ноги</div>
<div class="meta a" style="top:208px">5 вправ · ~50 хв · ноги не пропускаємо</div>
<div class="a glyph" style="top:244px;height:112px">${barbell(77.5, { W: 361, H: 112, change: [1, 2], clip: true })}</div>
<div class="a row2" style="top:368px"><span class="stat">${t(77.5)}<small>кг</small></span><span class="meta">+2,5 від минулого разу</span></div>
<a class="cta" style="top:420px">Почати тренування</a>
<div class="a row2" style="top:504px"><span class="hd">Тиждень</span><span class="hd r">4 тижні без пропусків</span></div>
<div class="week" style="top:530px">${wk('done', 'Пн')}${wk('rest', 'Вт')}${wk('done', 'Ср')}${wk('rest', 'Чт')}${wk('today', 'Пт')}${wk('rest', 'Сб')}${wk('rest', 'Нд')}</div>
<div class="a" style="top:610px"><div class="hd">Останні сесії</div>
<div class="lr" style="margin-top:8px"><span class="l">${barbell(100, { W: 40, H: 20 })}Ср · Тяга</span><span class="r">10,2 т · 52 хв</span></div>
<div class="lr end"><span class="l">${barbell(60, { W: 40, H: 20 })}Пн · Жим</span><span class="r">8,6 т · 47 хв</span></div></div>
${tabbar('home')}`));

// ================= 2 set =================
// zone 1 "the bar": kicker, M glyph + caption, fixed 2-col numerals + attached steppers
// zone 2 "the sheet": ruled set list, last-time caption, ✓, text row
const row = ({ g, n, v, st, r = '' }) => `<div class="sr ${st}">${g}<span class="n">${n}</span><span class="v">${v}</span><span class="rt">${r}</span></div>`;
const numH = v => v.includes(',') ? v.replace(/,(\d+)$/, '<small>,$1</small>') : v;
const setPage = ({ file, title, head, kick, glyph, cap, in1, in2, st1, st2, rows, last }) => write(file, page(title, `${status}${head}
<div class="kick a" style="top:112px">${kick}</div>
<div class="a glyph" style="top:136px;height:96px">${glyph}</div>
<div class="cap a" style="top:240px">${cap}</div>
<div class="nums a" style="top:264px">
 <div class="nc"><b class="num live" data-fit data-wdth="${in1[0].replace(/\D/g, '').length >= 3 ? 115 : 140}" data-min="90">${numH(in1[0])}</b><u>${in1[1]}</u><div class="keys"><a>${st1[0]}</a><a>${st1[1]}</a></div></div>
 <div class="nc"><b class="num" data-fit data-wdth="${in2[0].replace(/\D/g, '').length >= 3 ? 115 : 140}" data-min="90">${numH(in2[0])}</b><u>${in2[1]}</u><div class="keys"><a>${st2[0]}</a><a>${st2[1]}</a></div></div>
</div>
<section class="sheet">
 <div class="rows">${rows.map(row).join('')}</div>
 <div class="last">${last}</div>
 <a class="cta big ok">${check('#fff', 22)}Зарахувати підхід</a>
 <div class="tx"><a>Техніка</a><a>Замінити</a><a>Біль</a></div>
</section>${homeInd}`));
const S = (fn, v, o = {}) => fn(v, { W: 40, H: 20, ...o });
const done = check('var(--text-2)', 18);
setPage({ file: 'set.html', title: 'Штанга · Підхід', head: wheader('Back Squat', [0, 0, 0, 0, 0]), kick: 'Підхід 1/3 · робочий',
  glyph: barbell(77.5, { W: 361, H: 96, live: [2], clip: true }), cap: '25 + 2,5 + 1,25 на кожну сторону',
  in1: [t(77.5), 'кг'], in2: ['5', 'повторів'], st1: ['−2,5', '+2,5'], st2: ['−1', '+1'],
  rows: [
    { g: S(barbell, 20, { state: 'warm' }), n: 'Розм.', v: '20 × 8', st: 'warm', r: done },
    { g: S(barbell, 50, { state: 'warm' }), n: 'Розм.', v: '50 × 5', st: 'warm', r: done },
    { g: S(barbell, 77.5), n: '1', v: '77,5 × 5', st: 'live', r: 'зараз' },
    { g: S(barbell, 77.5, { state: 'pending' }), n: '2', v: '77,5 × 5', st: 'pend' },
    { g: S(barbell, 77.5, { state: 'pending' }), n: '3', v: '77,5 × 5', st: 'pend' }],
  last: 'Минулого разу 75 × 5 · рекорд 80 × 3' });
setPage({ file: 'set-dumbbell.html', title: 'Штанга · Гантелі', head: wheader('Жим гантелей', [1, 1, 1, 0, 0], '38:20'), kick: 'Підхід 1/3 · робочий',
  glyph: dumbbell(22.5, { W: 361, H: 96, live: true }), cap: '22,5 кг у кожній руці · +2,5 від минулого',
  in1: [t(22.5), 'кг'], in2: ['10', 'повторів'], st1: ['−2,5', '+2,5'], st2: ['−1', '+1'],
  rows: [
    { g: S(dumbbell, 12.5, { state: 'warm' }), n: 'Розм.', v: '12,5 × 10', st: 'warm', r: done },
    { g: S(dumbbell, 17.5, { state: 'warm' }), n: 'Розм.', v: '17,5 × 6', st: 'warm', r: done },
    { g: S(dumbbell, 22.5), n: '1', v: '22,5 × 10', st: 'live', r: 'зараз' },
    { g: S(dumbbell, 22.5, { state: 'pending' }), n: '2', v: '22,5 × 10', st: 'pend' },
    { g: S(dumbbell, 22.5, { state: 'pending' }), n: '3', v: '22,5 × 10', st: 'pend' }],
  last: 'Минулого разу 20 × 10 · рекорд 22,5 × 8' });

// ================= 3 rest =================
{
  const SZ = 320, R = SZ / 2, RUB = 28, rc = R - RUB / 2, arcR = R - 2.5, frac = 48 / 120;
  const rim = 'ПАУЗА · BACK SQUAT · ПІДХІД 1 · ';
  let ticks = ''; for (let i = 0; i < 60; i++) { const a = i / 60 * 2 * Math.PI, ro = R - RUB - 6, ri = ro - (i % 5 ? 4 : 9); ticks += `<line x1="${r2(R + Math.sin(a) * ri)}" y1="${r2(R - Math.cos(a) * ri)}" x2="${r2(R + Math.sin(a) * ro)}" y2="${r2(R - Math.cos(a) * ro)}" stroke="var(--text)" stroke-opacity="${i % 5 ? .14 : .32}" stroke-width="1"/>`; }
  const ea = frac * 2 * Math.PI;
  write('rest.html', page('Штанга · Пауза', `${status}${wheader('Back Squat', [1 / 3, 0, 0, 0, 0])}
<svg class="dial" viewBox="0 0 ${SZ} ${SZ}" width="${SZ}" height="${SZ}" aria-hidden="true">
<circle cx="${R}" cy="${R}" r="${R - RUB}" fill="var(--hub)"/>
<circle cx="${R}" cy="${R}" r="${rc}" fill="none" stroke="var(--ring)" stroke-width="${RUB}"/>
<circle cx="${R}" cy="${R}" r="${R - .5}" fill="none" stroke="var(--ring-edge)"/><circle cx="${R}" cy="${R}" r="${R - RUB + .5}" fill="none" stroke="var(--ring-edge)"/>
<circle cx="${R}" cy="${R}" r="${R - RUB - 1.5}" fill="none" stroke="var(--hub-rim)" stroke-width="2"/>
<path id="tp" d="M${R} ${R}m-${rc} 0a${rc} ${rc} 0 1 1 ${2 * rc} 0a${rc} ${rc} 0 1 1 -${2 * rc} 0" fill="none"/>
<text font-family="Golos Text" font-weight="600" font-size="10" fill="var(--rim-ink)" letter-spacing="2" dominant-baseline="central"><textPath href="#tp" textLength="${r2(2 * Math.PI * rc - 4)}" lengthAdjust="spacing">${rim}${rim}</textPath></text>
${ticks}
<circle cx="${R}" cy="${R}" r="${arcR}" fill="none" stroke="var(--accent)" stroke-width="4" stroke-linecap="round" stroke-dasharray="${r2(2 * Math.PI * arcR * frac)} 3000" transform="rotate(-90 ${R} ${R})"/>
<circle cx="${r2(R + Math.sin(ea) * arcR)}" cy="${r2(R - Math.cos(ea) * arcR)}" r="5" fill="var(--accent)" stroke="var(--bg)" stroke-width="2"/>
</svg>
<div class="clock" data-fit data-wdth="80" data-min="60">0:48</div>
<div class="meta a c" style="top:448px">Минуло 1:12 · пауза 2:00</div>
<div class="seg3" style="top:480px"><a>−15 с</a><a>Пропустити</a><a>+15 с</a></div>
<div class="hd a" style="top:556px">Як пішов підхід?</div>
<div class="feel a" style="top:580px"><a>Легко</a><a class="on">Саме те</a><a>На межі</a></div>
<div class="a next" style="top:640px">${barbell(77.5, { W: 40, H: 20, state: 'pending' })}<div><b>Далі: підхід 2 · 77,5 × 5</b><small>Було 75 × 5. Сьогодні більше</small></div></div>
<a class="cta alt" style="top:712px">Почати підхід</a>${homeInd}`));
}

// ================= 4 stats =================
{
  const W8 = [65, 67.5, 67.5, 70, 72.5, 75, 77.5, 80], LB = ['5 жов', '12', '19', '26', '2 лис', '9', '16', '23'];
  const X0 = 52, P = 41, CW = 28, BASE = 388, PH = 10, PG = 2; // BASE = baseline y
  let wall = `<line x1="16" x2="377" y1="${BASE + .5}" y2="${BASE + .5}" stroke="var(--line-2)"/>`;
  W8.forEach((kg, i) => {
    const n = Math.round((kg - 60) / 2.5), x = X0 + i * P, pr = i === 7, topY = BASE - n * (PH + PG);
    for (let k = 0; k < n; k++) {
      const y = BASE - (k + 1) * (PH + PG), acc = pr && k === n - 1;
      wall += `<rect x="${x}" y="${y}" width="${CW}" height="${PH}" rx="2" fill="${acc ? 'var(--accent)' : 'var(--wall)'}"/><rect x="${x + 2}" y="${y}" width="${CW - 4}" height="1" fill="#fff" opacity="${acc ? .28 : .12}"/>`;
    }
  });
  const prTop = BASE - 8 * (PH + PG);
  write('stats.html', page('Штанга · Прогрес', `${status}
<div class="h-large a" style="top:60px">Прогрес</div>
<div class="sc" style="top:110px"><a class="on"><span>Сила</span></a><a><span>Обсяг</span></a><a><span>Історія</span></a></div>
<div class="a pick" style="top:166px">Back Squat<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 5l5 5 5-5" fill="none" stroke="var(--text-2)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
<div class="a row2" style="top:212px"><span class="stat">+15<small>кг</small></span><span class="meta">за 8 тижнів · 65 → 80</span></div>
<svg class="abs" width="393" height="852" viewBox="0 0 393 852" aria-hidden="true">${wall}</svg>
<span class="axis" style="left:16px;top:${BASE - 18}px">60</span>
<span class="num prv" style="left:${X0 + 7 * P + CW / 2 - 22}px;top:${prTop - 26}px">80</span>
${LB.map((l, i) => `<span class="wl${i === 7 ? ' on' : ''}" style="left:${X0 + i * P + CW / 2 - 22}px;top:${BASE + 8}px">${l}</span>`).join('')}
<div class="prc" style="top:432px">${front(28, 'var(--plate-s)', { hole: .28 })}<div class="tx2"><small>Новий рекорд · 23 лис</small><b>80 кг × 3</b></div><a class="sh">${shareIc}Похвалитися</a></div>
<div class="a ton" style="top:516px"><span>Тоннаж за тиждень</span><span><b>9,8 т</b> · +44% за 8 тижнів</span></div>
<div class="a" style="top:584px"><div class="hd">Інші рекорди</div>
<div class="lr" style="margin-top:6px"><span class="l">${barbell(60, { W: 40, H: 20 })}Жим лежачи</span><span class="r">60 × 5 · 21 лис</span></div>
<div class="lr"><span class="l">${barbell(110, { W: 40, H: 20 })}Станова тяга</span><span class="r">110 × 3 · 14 лис</span></div>
<div class="lr end"><span class="l">${barbell(40, { W: 40, H: 20 })}Жим стоячи</span><span class="r">40 × 5 · 7 лис</span></div></div>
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

// ================= 7 PR story card (9:16, 360x640 css = 1080x1920 @3x) =================
{
  const W8 = [65, 67.5, 67.5, 70, 72.5, 75, 77.5, 80];
  let strip = ''; const P = 36, CW = 24, X0 = (328 - (7 * P + CW)) / 2, BASE = 88;
  W8.forEach((kg, i) => { const n = Math.round((kg - 60) / 2.5), x = X0 + i * P; for (let k = 0; k < n; k++) { const y = BASE - (k + 1) * 11, acc = i === 7 && k === n - 1; strip += `<rect x="${x}" y="${y}" width="${CW}" height="9" rx="2" fill="${acc ? 'var(--text)' : 'var(--wall)'}"/>`; } });
  strip = `<svg width="328" height="${BASE + 2}" viewBox="0 0 328 ${BASE + 2}" aria-hidden="true">${strip}<line x1="0" x2="328" y1="${BASE + .5}" y2="${BASE + .5}" stroke="var(--line-2)"/></svg>`;
  const body = cls => page('Штанга · Рекорд', `<div class="story ${cls}">
<div class="st-top"><span class="pill"><i></i>Новий рекорд</span><span class="st-d">23 листопада</span></div>
<div class="st-bar">${barbell(80, { W: 328, H: 120, live: [1], clip: true })}</div>
<div class="st-num">80<span>×</span>3</div>
<div class="st-sub"><b>Back Squat</b> · кг × повтори</div>
<div class="st-delta"><b>+15 кг</b> за 8 тижнів</div>
<div class="st-strip">${strip}<div class="st-ax"><span>65</span><span>жовтень → листопад</span><span>80</span></div></div>
<div class="st-line">Ноги не пропускаю.</div>
<div class="st-foot"><span>24 тренування · 0 пропусків</span><span class="st-mark">S<i></i></span></div>
</div>`, { cls: 'storyb' });
  write('story.html', body(''));
  write('story-cream.html', body('').replace('<body class="storyb">', '<body class="storyb cream">'));
}

// ================= 8 motion (real CSS animation, 3.2 s loop) =================
{
  const rows = [
    { g: S(barbell, 20, { state: 'warm' }), n: 'Розм.', v: '20 × 8', st: 'warm', r: done },
    { g: S(barbell, 50, { state: 'warm' }), n: 'Розм.', v: '50 × 5', st: 'warm', r: done }];
  write('motion.html', page('Штанга · Рух', `${status}${wheader('Back Squat', [0, 0, 0, 0, 0])}
<div class="kick a mv-k" style="top:112px"><span class="k1">Підхід 1/3 · робочий</span><span class="k2">Підхід 2/3 · робочий</span></div>
<div class="a glyph mv-bar" style="top:136px;height:96px">${barbell(77.5, { W: 361, H: 96, live: [2], inc: 2, clip: true })}</div>
<div class="cap a mv-cap" style="top:240px"><span class="c1">25 + 2,5 на кожну сторону</span><span class="c2">25 + 2,5 + 1,25 на кожну сторону</span></div>
<div class="nums a" style="top:264px">
 <div class="nc"><b class="num roll live" data-fit data-wdth="115" data-min="90"><span class="r1">75</span><span class="r2">77<small>,5</small></span></b><u>кг</u><div class="keys"><a>−2,5</a><a class="tap">+2,5</a></div></div>
 <div class="nc"><b class="num">5</b><u>повторів</u><div class="keys"><a>−1</a><a>+1</a></div></div>
</div>
<section class="sheet">
 <div class="rows">${rows.map(row).join('')}<i class="gut"></i>
  <div class="sr live mv-r1">${S(barbell, 77.5)}<span class="n">1</span><span class="v">77,5 × 5</span><span class="rt"><em class="now">зараз</em><em class="ok">${done}</em></span></div>
  <div class="sr pend mv-r2"><span class="gx">${S(barbell, 77.5, { state: 'pending' })}<span class="gd">${S(barbell, 77.5)}</span></span><span class="n">2</span><span class="v">77,5 × 5</span><span class="rt"><em class="now">зараз</em></span></div>
  ${row({ g: S(barbell, 77.5, { state: 'pending' }), n: '3', v: '77,5 × 5', st: 'pend' })}</div>
 <div class="last">Минулого разу 75 × 5 · рекорд 80 × 3</div>
 <a class="cta big ok mv-ok">${check('#fff', 22)}Зарахувати підхід</a>
 <div class="tx"><a>Техніка</a><a>Замінити</a><a>Біль</a></div>
</section>
<div class="ghost" aria-hidden="true">${barbell(77.5, { W: 361, H: 96 })}</div>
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
