// Motion primitives. Everything degrades to a short fade under prefers-reduced-motion.
const mq = matchMedia('(prefers-reduced-motion: reduce)');
export const reduced = () => mq.matches;

export const EASE = {
  out: 'cubic-bezier(.22,1,.36,1)',          // expo-ish out
  inOut: 'cubic-bezier(.65,0,.35,1)',
  ios: 'cubic-bezier(.32,.72,0,1)',          // UIKit sheet / push curve
  spring: 'linear(0, 0.009, 0.035 2.1%, 0.141, 0.281 6.7%, 0.723 12.9%, 0.938 16.7%, 1.017, 1.077, 1.121, 1.149 24.3%, 1.159, 1.163, 1.161, 1.154 29.9%, 1.129 32.8%, 1.051 39.6%, 1.017 43.1%, 0.991, 0.977 51%, 0.974 53.8%, 0.975 57.1%, 0.997 69.8%, 1.003 76.9%, 1.004 83.8%, 1)',
};

export function animate(el, frames, opts = {}) {
  if (!el || !el.animate) return { finished: Promise.resolve(), cancel() {} };
  if (reduced() && !opts.force) {
    const last = Array.isArray(frames) ? frames[frames.length - 1] : null;
    const fade = last && 'opacity' in last ? [{ opacity: 0 }, { opacity: last.opacity }] : [{ opacity: .6 }, { opacity: 1 }];
    return el.animate(fade, { duration: 160, fill: opts.fill || 'none' });
  }
  return el.animate(frames, { duration: 320, easing: EASE.out, fill: 'both', ...opts });
}

// Count a number up inside el. fmt(n) → string.
export function countUp(el, to, { dur = 900, fmt = n => String(Math.round(n)), delay = 0 } = {}) {
  if (reduced() || !to) { el.textContent = fmt(to); return; }
  const t0 = performance.now() + delay;
  el.textContent = fmt(0);
  const tick = now => {
    const p = Math.min(1, Math.max(0, (now - t0) / dur));
    const e = 1 - Math.pow(1 - p, 3);
    el.textContent = fmt(to * e);
    if (p < 1) requestAnimationFrame(tick); else el.textContent = fmt(to);
  };
  requestAnimationFrame(tick);
}

export function haptic(pattern = 10) {
  try { if (navigator.vibrate) navigator.vibrate(pattern); } catch {}
}

// Stagger children in (used on list mounts).
export function stagger(nodes, { y = 12, step = 40, delay = 0, dur = 420 } = {}) {
  [...nodes].forEach((n, i) => animate(n, [{ opacity: 0, transform: `translateY(${y}px)` }, { opacity: 1, transform: 'none' }],
    { duration: dur, delay: delay + i * step, easing: EASE.out, fill: 'backwards' }));
}

// Confetti + bumper-plate burst on a full-screen canvas. Returns a stop() fn.
export function confetti(canvas, { colors = ['#FF5A1F', '#FF8A3D', '#FFB020', '#34D399', '#A78BFA', '#F5F5F4'], count = 140 } = {}) {
  if (reduced() || !canvas.getContext) return () => {};
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const W = canvas.clientWidth, H = canvas.clientHeight;
  canvas.width = W * dpr; canvas.height = H * dpr; ctx.scale(dpr, dpr);
  const parts = Array.from({ length: count }, (_, i) => {
    const a = -Math.PI / 2 + (Math.random() - .5) * 1.6;
    const v = 7 + Math.random() * 9;
    return { x: W / 2 + (Math.random() - .5) * 60, y: H * .42, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      w: 5 + Math.random() * 6, h: 8 + Math.random() * 10, r: Math.random() * 6, vr: (Math.random() - .5) * .4,
      c: colors[i % colors.length], plate: i % 9 === 0 };
  });
  let raf, t = 0;
  const frame = () => {
    t++;
    ctx.clearRect(0, 0, W, H);
    for (const p of parts) {
      p.vy += .28; p.vx *= .992; p.vy *= .992; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
      ctx.globalAlpha = Math.max(0, 1 - t / 160);
      ctx.fillStyle = p.c;
      if (p.plate) { ctx.beginPath(); ctx.ellipse(0, 0, 4, 11, 0, 0, Math.PI * 2); ctx.fill(); }
      else ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 2)) + 2);
      ctx.restore();
    }
    if (t < 170) raf = requestAnimationFrame(frame); else ctx.clearRect(0, 0, W, H);
  };
  raf = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(raf);
}
