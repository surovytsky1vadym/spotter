// Session logic: quick-swap note behaviour and per-day-type A/B variant.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = {};
globalThis.addEventListener = () => {};
globalThis.document = { addEventListener() {}, visibilityState: 'visible' };
globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: k => { delete store[k]; } };
const { load, save, replace, fresh, snapshot } = await import('../app/js/core/state.js');
const session = await import('../app/js/core/session.js');
const { splitById, SPLITS } = await import('../app/js/data/splits.js');

const setup = (splitId, rotation = 0) => {
  const st = fresh();
  st.profile = { goal: 'muscle', level: 'intermediate', location: 'gym', injuries: [], equipment: [] };
  st.settings.split = splitId; st.rotation = rotation;
  replace(st);
};

test('quick swap clears the exercise note (intended: the note belonged to the old exercise)', () => {
  const sp = SPLITS[0];
  setup(sp.id);
  const w = session.startWorkout({ sleep: 8, energy: 4, pains: [], where: 'gym' });
  w.exercises[0].note = 'тримати лікті ближче';
  save();
  const r = session.quickSwap(0, 'dislike');
  assert.equal(r.ok, true);
  assert.equal(load().active.exercises[0].note, '');
});

test('variantFor gives the A/B index per day type; single-occurrence types are 0', () => {
  const sp = SPLITS.find(s => new Set(s.days).size < s.days.length);
  assert.ok(sp, 'a split with a repeated day type exists');
  for (let rot = 0; rot < sp.days.length; rot++) {
    setup(sp.id, rot);
    for (const dt of new Set(sp.days)) {
      const count = sp.days.filter(d => d === dt).length;
      const v = session.variantFor(dt);
      if (count === 1) assert.equal(v, 0);
      else assert.ok(v >= 0 && v < count);
    }
    assert.equal(session.variantFor(session.nextDayType()), session.nextVariant());
  }
});

test('backup snapshot never carries profile.gender (it stays on the device)', () => {
  const s = load();
  s.profile = { goal: 'muscle', level: 'beginner', location: 'gym', days: 3, injuries: [], equipment: [], gender: 'female' };
  save();
  const snap = snapshot();
  assert.ok(snap.profile && !('gender' in snap.profile));
  assert.equal(load().profile.gender, 'female');
});
