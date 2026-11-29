// Shared tab-bar check: nothing may be visible below or through the bar. Returns a list of problem strings.
// Page must be on a tab screen (the bar is visible). Scrolls the active view to the bottom first.
export async function tabbarProblems(page) {
  return page.evaluate(async () => {
    const out = [];
    const v = document.querySelector('.view:not(.leaving)');
    const pill = document.querySelector('.tabbar-pill');
    if (!pill) return ['no tab bar'];
    if (v) { v.scrollTo(0, v.scrollHeight); await new Promise(r => setTimeout(r, 250)); }
    const pr = pill.getBoundingClientRect();
    const inBar = el => !!el && !!el.closest('.tabbar');
    // points inside the bar and in the strip from the bar to the screen bottom
    const bottom = innerHeight - 0.5;
    const ys = []; for (let y = pr.top + 2; y <= bottom; y += 6) ys.push(y); ys.push(bottom);
    const xs = [2, innerWidth * .15, innerWidth * .3, innerWidth * .5, innerWidth * .7, innerWidth * .85, innerWidth - 2];
    let bad = 0, first = null;
    for (const y of ys) for (const x of xs) {
      const top = document.elementsFromPoint(x, y)[0];
      if (!inBar(top)) { bad++; first ||= `${Math.round(x)},${Math.round(y)} -> ${top?.tagName}.${top?.className}`; }
    }
    if (bad) out.push(`${bad} points in/below the bar hit non-bar elements (first ${first})`);
    if (pr.bottom < innerHeight - 1) out.push(`bar ends ${innerHeight - pr.bottom}px above the screen bottom`);
    const cs = getComputedStyle(pill);
    const m = cs.backgroundColor.match(/[\d.]+/g)?.map(Number) || [0, 0, 0, 0];
    const alpha = m.length > 3 ? m[3] : 1;
    const bf = cs.backdropFilter || cs.webkitBackdropFilter;
    const strip = getComputedStyle(pill, '::after').backgroundColor.match(/[\d.]+/g)?.map(Number) || [0, 0, 0, 0];
    const stripOpaque = (strip.length > 3 ? strip[3] : 1) >= 0.99 && getComputedStyle(pill, '::after').content !== 'none';
    if (!(alpha >= 0.9 || (bf && bf !== 'none' && stripOpaque))) out.push(`bar background translucent (alpha ${alpha}, backdrop-filter ${bf}, opaque strip ${stripOpaque})`);
    // scrolled to the bottom, the last content must end above the bar
    if (v && v.classList.contains('with-tabs')) {
      let lowest = 0;
      for (const e of v.querySelectorAll('*')) { if (e.closest('svg') && e.tagName.toLowerCase() !== 'svg') continue; /* svg internals can exceed the clipped viewport */ const r = e.getBoundingClientRect(); if (r.width && r.height && r.bottom > lowest && !e.closest('.footer-bar')) lowest = r.bottom; }
      if (lowest > pr.top + 0.5) out.push(`content reaches ${Math.round(lowest)} but the bar starts at ${Math.round(pr.top)} (scrolled to bottom)`);
    }
    return out;
  });
}
