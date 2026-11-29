// Swap reasons that make sense for an exercise, and substitution memory ("always Y instead of X").
// State: s.subs { fromId: toId } (active rules) and s.swapCounts { 'from>to': { n, wid } } (pending counts).
export const SUB_AFTER = 2;

// Reasons that only apply to gym equipment: hidden for bodyweight and home exercises.
export function reasonsFor(reasons, ex, where) {
  const bw = !!ex && (ex.equip === 'bodyweight' || ex.bw === true);
  return reasons.filter(r => !((r.gymOnly || r.needsEquipment) && (where === 'home' || bw)));
}

// Count a swap from the slot's original exercise to the final one, once per workout.
// Returns true when the user should now be offered a permanent substitution.
export function recordSwap(s, from, to, wid) {
  if (!from || !to || from === to) return false;
  s.subs ||= {}; s.swapCounts ||= {};
  if (s.subs[from] === to) return false;
  const k = `${from}>${to}`;
  const c = s.swapCounts[k] || { n: 0, wid: null };
  if (c.wid !== wid) { c.n += 1; c.wid = wid; }
  s.swapCounts[k] = c;
  return c.n >= SUB_AFTER;
}
export function acceptSub(s, from, to) {
  s.subs ||= {}; s.subs[from] = to;
  if (s.swapCounts) delete s.swapCounts[`${from}>${to}`];
}
export function clearSub(s, from) { if (s.subs) delete s.subs[from]; }
