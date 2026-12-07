// Spotter v2 photography. Self-hosted, licensed Unsplash/Pexels photos.
// Credits: docs/photo-credits.md. Paths are relative to app/index.html.
const P = (name) => `img/photos/${name}.jpg`;

export const PHOTOS = {
  onboarding: [P('onb-1'), P('onb-2'), P('onb-3')],
  day: {
    push: P('day-push'),
    pull: P('day-pull'),
    legs: P('day-legs'),
    full: P('day-full'),
    upper: P('day-upper'),
    lower: P('day-lower'),
    arms: P('day-arms'),
    core: P('day-core'),
    chest_back: P('day-chest_back'),
    shoulders: P('day-shoulders'),
  },
  goal: { gain: P('goal-gain'), cut: P('goal-cut'), maintain: P('goal-maintain'), strength: P('day-upper') },
  location: { gym: P('loc-gym'), home: P('loc-home'), both: P('loc-both') },
  empty: P('empty-gym'),
};

// Workout/day type id -> PHOTOS.day key.
export const DAY_PHOTO = {
  full: 'full', upper: 'upper', lower: 'lower', push: 'push', pull: 'pull', legs: 'legs',
  push_full: 'push', pull_full: 'pull', chest_back: 'chest_back', arms_delts: 'shoulders',
  chest: 'push', back: 'pull', delts: 'shoulders', arms: 'arms', core: 'core', shoulders: 'shoulders',
};

// object-position overrides so the subject survives 9:16 and 3:2 center crops.
// Anything not listed uses '50% 50%'.
export const FOCUS = {
  [P('onb-1')]: '25% 50%',
  [P('onb-2')]: '55% 30%',
  [P('onb-3')]: '50% 62%',
  [P('day-push')]: '75% 40%',
  [P('day-pull')]: '50% 40%',
  [P('day-legs')]: '50% 35%',
  [P('day-upper')]: '50% 35%',
  [P('day-lower')]: '58% 40%',
  [P('day-arms')]: '45% 40%',
  [P('day-core')]: '50% 22%',
  [P('day-chest_back')]: '38% 50%',
  [P('day-shoulders')]: '50% 30%',
  [P('goal-gain')]: '55% 40%',
  [P('goal-cut')]: '58% 62%',
  [P('goal-maintain')]: '60% 28%',
  [P('loc-home')]: '50% 55%',
};

export const dayPhoto = (dayId) => PHOTOS.day[DAY_PHOTO[dayId]] || PHOTOS.day.full;
export const focusOf = (src) => FOCUS[src] || '50% 50%';
