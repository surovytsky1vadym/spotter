# Spotter — acceptance test results

Date: 2026-11-28  
Script: `node tests/acceptance.mjs` (Playwright 1.49.1, WebKit)  
Spec: Team6_A4.pdf, Step 3 — 19 Given/When/Then criteria. Verdict = run on `devices['iPhone 15']`, light. Layout smoke = every test re-run at iPhone SE size (375×667) in light and dark; asserts `document.documentElement.scrollWidth <= innerWidth` on every screen and sheet visited. Each test runs in a fresh browser context.

| AC | Result | SE light layout | SE dark layout | Note |
|---|---|---|---|---|
| S1-HAPPY | **PASS** | — | — | Gain + Beginner + Gym → "Create plan" → 5 exercises, each 4 sets × reps (4×10) |
| S1-EDGE | **PASS** | — | — | Home → "Create plan" → 0 of 5 exercises need a gym machine; all bodyweight or dumbbell |
| S1-NEG | **FAIL** | — | — | after reload mid-quiz, "Створити план" created a plan with goal=null level=null location=null (expected: blocked with "Спершу обери мету") |
| S2-HAPPY | **PASS** | — | — | Plan 5×4; sleep 8 h, energy 4, no pain → "Start workout" → plan unchanged 5×4 |
| S2-EDGE-ENERGY | **PASS** | — | — | Energy 1/5 or 2/5 → every exercise 3 sets instead of 4, note "Підходи зменшено: мало енергії" |
| S2-EDGE-SLEEP | **PASS** | — | — | Sleep picker offers "≤4" as its lowest option (covers 4 h). |
| S2-EDGE-PAIN | **PASS** | — | — | Flag Bench Press as painful → replaced by another chest exercise; still 5 exercises |
| S2-NEG | **PASS** | — | — | Energy empty → "Start workout" → workout does not start; "Оціни енергію від 1 до 5" |
| S3-HAPPY | **PASS** | — | — | Plan of 5 → open any exercise → demo video ≤60 s plays; 3 form cues under it |
| S3-EDGE | **PASS** | — | — | Exercise replaced after check-in → open it → video and cues of the new exercise, not the old one |
| S3-NEG | **PASS** | — | — | No internet → open exercise → 3 cues still shown; "Відео недоступне. Натисни, щоб спробувати ще раз" |
| S4-HAPPY | **PASS** | — | — | Squat → Гоблет-присідання з гантеллю (same muscle: quads). |
| S4-EDGE | **PASS** | — | — | Squat → Гоблет-присідання з гантеллю → Жим ногами. |
| S4-NEG | **PASS** | — | — | App asks for a swap reason first (1 extra tap) before showing the message; "removed" = marked "Пропущено" and excluded from the set count. |
| S5-HAPPY | **PASS** | — | — | Finished all 5, enters sets & weights, "Save" → History shows today's date and all 5 exercises with sets and weights |
| S5-HAPPY-PAIN | **PASS** | — | — | Elbow pain on Bench Press → marks it painful, "Save" → Bench Press saved with "Біль" tag in History |
| S5-EDGE | **PASS** | — | — | Skipped exercise is listed in the session with a "Пропущено" tag and no sets. |
| S5-NEG | **FAIL** | — | — | typed "-10" in set 4 of "Тяга штанги в нахилі" and tapped Save: workout was saved anyway (the -10 set silently dropped), no "Вага має бути числом від 0 до 300 кг" on Save |
| S6-HAPPY | **PASS** | — | — | Workout 1 saved with Bench Press 40 kg → check-in for Workout 2 → Bench Press pre-filled with 40 kg |
| S6-HAPPY-OURS | **PASS** | — | — | Workout 1: Bench Press 40 kg × 4 sets → energy 2/5 for Workout 2 → Bench Press shows 3 sets, still 40 kg |
| S6-EDGE | **PASS** | — | — | Bench Press marked painful in Workout 1 → check-in for Workout 2 → no Bench Press; another chest exercise instead |
| S6-NEG | **PASS** | — | — | On reopen the app offers to resume the unsaved Workout 1 ("Тренування триває"); Workout 2 starts after "Скасувати тренування". |

**20/22 PASS** on iPhone 15.

## Layout smoke (iPhone SE 375×667)

No horizontal overflow on any visited screen or sheet, light or dark.

## Screens visited per test

- **S1-HAPPY**: #/workout
- **S1-EDGE**: #/workout
- **S1-NEG**: #/today
- **S2-HAPPY**: #/workout
- **S2-EDGE-ENERGY**: #/workout [sheet: Скасувати тренування?], #/today
- **S2-EDGE-SLEEP**: #/workout
- **S2-EDGE-PAIN**: #/workout
- **S2-NEG**: #/checkin
- **S3-HAPPY**: #/ex/0, #/ex/0 [sheet: Присідання зі штангою], #/workout
- **S3-EDGE**: #/ex/1 [sheet: Віджимання від підлоги]
- **S3-NEG**: #/ex/0
- **S4-HAPPY**: #/ex/0 [sheet: Чому замінюємо?], #/ex/0, #/workout
- **S4-EDGE**: #/ex/0 [sheet: Чому замінюємо?], #/ex/0
- **S4-NEG**: #/ex/4 [sheet: Чому замінюємо?], #/ex/4 [sheet: Немає альтернативи для цього м’яза вдома. Пропустити?], #/ex/4, #/workout
- **S5-HAPPY**: #/ex/2, #/history/<wid>
- **S5-HAPPY-PAIN**: #/history/<wid>
- **S5-EDGE**: #/history/<wid>
- **S5-NEG**: #/done/<wid>
- **S6-HAPPY**: #/ex/1
- **S6-HAPPY-OURS**: #/workout, #/ex/1
- **S6-EDGE**: #/workout
- **S6-NEG**: #/workout [sheet: Скасувати тренування?], #/today, #/workout

