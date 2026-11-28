# Spotter — shared contract (all agents read this first)

App: vanilla JS ES modules PWA in ~/spotter/app (no build step, no frameworks, no external runtime deps).
UI language: Ukrainian. Brand name "Spotter" (never translated). Spec source: ~/Downloads/Team6_A4.pdf (S1–S6, 19 ACs).

## Exercise library — app/js/exercises.js
`export const EXERCISES = [ {...}, ... ]` — ~52 items. Each:
```js
{
  id: 'bench_press',              // snake_case, unique
  name: 'Жим штанги лежачи',      // Ukrainian, natural gym vocabulary used in Ukraine
  muscle: 'chest',                // one of MUSCLES below (the swap pool key)
  equip: 'barbell',               // barbell | dumbbell | machine | cable | bodyweight
  home: false,                    // true ONLY if bodyweight or dumbbell (no bench-press rack, no machine, no cable, no pull-up bar assumed)
  level: 1,                       // 1 beginner-friendly, 2 intermediate, 3 advanced
  loads: ['shoulder','elbow','wrist'], // stressed areas, from AREAS below (used to exclude for injuries/pain)
  cues: ['…','…','…'],            // exactly 3 short form cues, Ukrainian, imperative, ≤ 60 chars each
  video: 'abcDEF12345' | null,    // YouTube Shorts id, ≤60 s, VERIFIED via oEmbed; null if none found
  bw: false                       // true = bodyweight (weight input defaults to 0 = "власна вага")
}
```
MUSCLES: chest, back (horizontal rows), lats (vertical pulls), shoulders (presses), side_delts, rear_delts, biceps, triceps, quads, hamstrings, glutes, calves, core
AREAS: knee, lower_back, shoulder, elbow, wrist, neck, hip
Coverage rules:
- Gym: ≥3 exercises per muscle (≥4 for chest, back, quads).
- Home (home:true): ≥2 per muscle EXCEPT calves which must have EXACTLY 1 home option (needed for spec S4 negative case "No alternative at home").
- Must include ids: bench_press (chest, barbell), squat (quads, barbell back squat), goblet_squat, lunges_db, bulgarian_split_squat, push_up, incline_db_press, chest_press_machine.

## localStorage — key 'spotter.v1' (single JSON object, see app/js/state.js)

## Events (app/js/events.js → POST to Apps Script)
Each event: `{ id, uid, ts (ISO), type, props, v: 1, tz }`. uid like "SP-4821". Sent as text/plain JSON array `{events:[...], backup?:{uid, secret, state}}`.
Types and props:
- app_open {standalone:bool, ref?:string}
- quiz_completed {goal, level, location, days, injuries:[]}
- split_chosen {split, splitDays, userDays, fits:bool, first:bool}
- settings_changed {field, from, to}
- checkin_submitted {sleep, energy, pains:[exId], reduced:bool, reasons:[], where}
- checkin_blocked {reason:'energy_missing'}
- workout_started {wid, split, dayType, exercises:[ids], sets, prefilled:int}
- video_opened {ex} / video_failed {ex}
- swap {wid, slot, from, to, reason, attempt:int}
- swap_none {wid, slot, from} / swap_skipped {wid, slot, ex}
- workout_saved {wid, done:int, skipped:int, painTags:int, prefilled:int, durationMin, split, dayType}
- validation_error {field}
- fit_rating {wid, score:1-5}
- invite_shared {method}
- history_opened {}
Workout "with check-in and saved memory" = workout_saved whose wid had checkin_submitted.

## Backend (backend/Code.gs, Google Apps Script)
doPost(e): body text/plain JSON {events:[...], backup?:{uid, secret, state}} → append events to sheet "events" (columns: received_at, id, uid, ts, type, props_json, tz), dedupe by id; upsert backup row in sheet "backups" (uid, secret, updated_at, state_json). Return {ok:true}.
doGet(e): ?action=events&key=TEAM_KEY → JSON array of all events; ?action=restore&uid=..&secret=.. → {state}. TEAM_KEY stored in Script Properties, never in code.
App config: app/js/config.js `export const CONFIG = { endpoint: '' }` — empty means queue locally only.

## Dashboard (app/dashboard.html, standalone, team-only, needs endpoint + team key typed in; or import JSON export)
