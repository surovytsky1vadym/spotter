// Saved-workout edits and notes (owned by Builder B). Pure state changes; callers save() + track().
// Record shape: v1 record + `planned`; edits add `note` (workout) and `exercises[i].note`, plus `editedAt`.

export const WEIGHT_MAX = 300;
export const REPS_MAX = 100;
export const NOTE_MAX = 280;      // workout note
export const EX_NOTE_MAX = 120;   // per-exercise note

const num = v => {
  const t = String(v ?? '').trim().replace(',', '.');
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(t)) return NaN;
  return Number(t);
};
export const parseWeight = v => { const n = num(v); return n >= 0 && n <= WEIGHT_MAX ? n : NaN; };
export const parseReps = v => { const n = Number(String(v ?? '').trim()); return Number.isInteger(n) && n >= 0 && n <= REPS_MAX ? n : NaN; };
export const cleanNote = (t, max = NOTE_MAX) => String(t ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

// Validate a draft without touching state. draft: { note, exercises: [{ sets: [{w, r}], note }] } (index-aligned with the record).
// → { ok: true } | { ok: false, at: [exIndex, setIndex], field: 'weight'|'reps' }
export function validateDraft(draft) {
  for (const [i, x] of (draft.exercises || []).entries()) {
    for (const [j, st] of (x.sets || []).entries()) {
      if (Number.isNaN(parseWeight(st.w))) return { ok: false, at: [i, j], field: 'weight' };
      if (Number.isNaN(parseReps(st.r))) return { ok: false, at: [i, j], field: 'reps' };
    }
  }
  return { ok: true };
}

// Apply a validated draft to the saved record. Returns { record, changed: string[] } or null.
// Keeps memory honest: if this is the latest session of an exercise, lastWeights follows the edited last set.
export function updateRecord(state, wid, draft, now = new Date()) {
  const rec = (state.history || []).find(r => r.wid === wid);
  if (!rec || !validateDraft(draft).ok) return null;
  const changed = new Set();
  const note = cleanNote(draft.note);
  if (note !== (rec.note || '')) { if (note) rec.note = note; else delete rec.note; changed.add('note'); }
  (draft.exercises || []).forEach((d, i) => {
    const x = rec.exercises[i];
    if (!x) return;
    const exNote = cleanNote(d.note, EX_NOTE_MAX);
    if (exNote !== (x.note || '')) { if (exNote) x.note = exNote; else delete x.note; changed.add('exercise_note'); }
    if (x.skipped || !Array.isArray(d.sets)) return;
    const sets = d.sets.map((st, j) => ({ w: parseWeight(st.w), r: parseReps(st.r), ...(Number.isFinite(x.sets?.[j]?.rir) ? { rir: x.sets[j].rir } : {}) }));   // rir (the set-1 tap) survives an edit
    if (JSON.stringify(sets) !== JSON.stringify(x.sets || [])) { x.sets = sets; changed.add('sets'); }
  });
  if (!changed.size) return { record: rec, changed: [] };
  rec.editedAt = now.toISOString();
  if (!changed.has('sets')) rec.noteEditedAt = rec.editedAt;   // a note-only edit leaves the sets as commitWorkout wrote them
  if (changed.has('sets')) syncLastWeights(state);
  return { record: rec, changed: [...changed] };
}

export const updateWorkout = updateRecord;

// Remove a saved workout. lastWeights are recomputed from what is left; exercises that no longer
// have any session lose their remembered weight. PRs, volume and charts derive from state.history, so they follow.
export function deleteRecord(state, wid) {
  const i = (state.history || []).findIndex(r => r.wid === wid);
  if (i < 0) return false;
  const wasLatest = state.history.every((r, k) => k === i || new Date(r.date) <= new Date(state.history[i].date));
  const [rec] = state.history.splice(i, 1);
  // Deleting the latest session steps the split rotation back so the cycle and A/B letter stay in step.
  if (wasLatest && rec.fromMiss !== 'move' && Number.isInteger(state.rotation)) state.rotation = Math.max(0, state.rotation - 1);
  syncLastWeights(state);
  const still = new Set();
  for (const r of state.history) for (const x of r.exercises || []) if (!x.skipped && (x.sets || []).length) still.add(x.id);
  for (const x of rec.exercises || []) if (!still.has(x.id)) delete state.lastWeights[x.id];
  return true;
}
export const deleteWorkout = deleteRecord;

// Workout note only (finish screen). Returns true when changed.
export function setWorkoutNote(state, wid, text) {
  const rec = (state.history || []).find(r => r.wid === wid);
  if (!rec) return false;
  const note = cleanNote(text);
  if (note === (rec.note || '')) return false;
  if (note) rec.note = note; else delete rec.note;
  rec.editedAt = new Date().toISOString();
  rec.noteEditedAt = rec.editedAt;
  return true;
}

// The set a session leaves in memory: a top-set scheme remembers the top set (x.top, written by commitWorkout), anything else the last set.
export const rememberedSet = x => (x.top ? x.sets[0] : x.sets[x.sets.length - 1]);

const setsUntouched = r => !r.editedAt || r.editedAt === r.noteEditedAt;   // never edited, or only notes were

// lastWeights = the remembered set of each exercise's most recent session (what the plan prefills next time), same rule as commitWorkout.
export function syncLastWeights(state) {
  const recs = [...(state.history || [])].sort((a, b) => new Date(a.date) - new Date(b.date));
  const out = { ...(state.lastWeights || {}) };
  const seen = new Set();
  for (const r of recs.reverse()) {
    for (const x of r.exercises || []) {
      if (seen.has(x.id) || x.skipped || !(x.sets || []).length) continue;
      seen.add(x.id);
      // Sessions saved before x.top existed and never edited: if the stored memory is from this very session and is one of its sets, commitWorkout wrote it (maybe a top set): keep it.
      const was = (state.lastWeights || {})[x.id];
      const kept = x.top === undefined && setsUntouched(r) && was && was.date === r.date && x.sets.some(t => t.w === was.w && t.r === was.r);
      if (kept) continue;
      const last = rememberedSet(x);
      out[x.id] = { w: last.w, r: last.r, date: r.date };
    }
  }
  state.lastWeights = out;
  return out;
}

// Latest note left on an exercise ("next time" hint for the workout screen). → { text, date, wid } | null
export function lastExerciseNote(state, exId) {
  const recs = [...(state.history || [])].sort((a, b) => new Date(b.date) - new Date(a.date));
  for (const r of recs) {
    const x = (r.exercises || []).find(e => e.id === exId && e.note);
    if (x) return { text: x.note, date: r.date, wid: r.wid };
  }
  return null;
}
