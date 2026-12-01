// Warning for the «Мій зал» picker: the ticked equipment leaves no weighted press, row, squat or hinge. Pure.
import { candidates, EXERCISES } from './plan.js';
import { missingPatterns, PATTERN_LABEL } from './stress.js';
import { MACHINES } from '../data/machines.js';
import { defaultEquipment } from '../data/labels.js';

const list = a => (a.length > 1 ? a.slice(0, -1).join(', ') + ' і ' + a[a.length - 1] : a[0]);

// profile: { equipment?, injuries?, level? } (what the plan would use); ids: the ticked machine ids.
// A ticked machine switches its equipment group on (same rule as enableGymGroups), so that counts here too.
export function gymWarning(profile, ids) {
  const equipment = new Set(Array.isArray(profile?.equipment) ? profile.equipment : defaultEquipment('gym'));
  for (const m of MACHINES) if (ids.includes(m.id)) equipment.add(m.group);
  const gym = ids.length ? ids : null;
  const miss = missingPatterns({ location: 'gym', level: profile?.level || 'intermediate', injuries: profile?.injuries || [], equipment, gym }, candidates, EXERCISES);
  if (!miss.length) return null;
  return `У цьому наборі немає ${list(miss.map(k => PATTERN_LABEL[k]))} з обтяженням. План замінить їх простішими вправами. Додай тренажери або обладнання, щоб це виправити.`;
}
