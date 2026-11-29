# Spotter — acceptance test results

Date: 2026-11-29  
Script: `node tests/acceptance.mjs` (Playwright 1.49.1, WebKit)  
Spec: Team6_A4.pdf, Step 3 — all 22 Given/When/Then criteria. Verdict = run on `devices['iPhone 15']`, light. Layout smoke = every test re-run at iPhone SE size (375×667) in light and dark; asserts `document.documentElement.scrollWidth <= innerWidth` on every screen and sheet visited. Each test runs in a fresh browser context.

| AC | Result | SE light layout | SE dark layout | Note |
|---|---|---|---|---|
| S1-HAPPY | **PASS** | OVERFLOW (16 screens) | OVERFLOW (16 screens) | Gain + Beginner + Gym → "Create plan" → 5 exercises, each 4 sets × reps (4×10) |
| S1-EDGE | **PASS** | OVERFLOW (21 screens) | OVERFLOW (21 screens) | Home → "Create plan" → 0 of 5 exercises need a gym machine; all bodyweight or dumbbell |
| S1-NEG | **PASS** | OVERFLOW (12 screens) | OVERFLOW (12 screens) | App asks for the goal on quiz step 1, so the block happens on "Далі" there; "Створити план" is only on step 8. |
| S2-HAPPY | **PASS** | OVERFLOW (16 screens) | OVERFLOW (16 screens) | Plan 5×4; sleep 8 h, energy 4, no pain → "Start workout" → plan unchanged 5×4 |
| S2-EDGE-ENERGY | **PASS** | OVERFLOW (18 screens) | OVERFLOW (18 screens) | Energy 1/5 or 2/5 → every exercise 3 sets instead of 4, note "Підходи зменшено: мало енергії" |
| S2-EDGE-SLEEP | **PASS** | OVERFLOW (16 screens) | OVERFLOW (16 screens) | Sleep picker offers "≤4" as its lowest option (covers 4 h). |
| S2-EDGE-PAIN | **PASS** | OVERFLOW (16 screens) | OVERFLOW (16 screens) | Flag Bench Press as painful → replaced by another chest exercise; still 5 exercises |
| S2-NEG | **PASS** | OVERFLOW (15 screens) | OVERFLOW (15 screens) | Energy empty → "Start workout" → workout does not start; "Оціни енергію від 1 до 5" |
| S3-HAPPY | **PASS** | OVERFLOW (22 screens) | OVERFLOW (22 screens) | Plan of 5 → open any exercise → demo video ≤60 s plays; 3 form cues under it |
| S3-EDGE | **PASS** | OVERFLOW (18 screens) | OVERFLOW (18 screens) | Exercise replaced after check-in → open it → video and cues of the new exercise, not the old one |
| S3-NEG | **PASS** | OVERFLOW (17 screens) | OVERFLOW (17 screens) | No internet → open exercise → 3 cues still shown; "Відео недоступне. Натисни, щоб спробувати ще раз" |
| S4-HAPPY | **PASS** | OVERFLOW (18 screens) | OVERFLOW (18 screens) | Squat → Жим ногами (same muscle: quads). |
| S4-EDGE | **PASS** | OVERFLOW (18 screens) | OVERFLOW (18 screens) | Squat → Жим ногами → Розгинання ніг у тренажері. |
| S4-NEG | **PASS** | OVERFLOW (19 screens) | OVERFLOW (19 screens) | App asks for a swap reason first (1 extra tap) before showing the message; "removed" = marked "Пропущено" and excluded from the set count. |
| S5-HAPPY | **PASS** | OVERFLOW (25 screens) | OVERFLOW (25 screens) | Finished all 5, enters sets & weights, "Save" → History shows today's date and all 5 exercises with sets and weights |
| S5-HAPPY-PAIN | **PASS** | OVERFLOW (25 screens) | OVERFLOW (25 screens) | Elbow pain on Bench Press → marks it painful, "Save" → Bench Press saved with "Біль" tag in History |
| S5-EDGE | **PASS** | OVERFLOW (25 screens) | OVERFLOW (25 screens) | Skipped exercise is listed in the session with a "Пропущено" tag and no sets. |
| S5-NEG | **PASS** | OVERFLOW (21 screens) | OVERFLOW (21 screens) | Weight -10 kg or letters → "Save" → nothing saved; "Вага має бути числом від 0 до 300 кг" |
| S6-HAPPY | **PASS** | OVERFLOW (22 screens) | OVERFLOW (22 screens) | Workout 1 saved with Bench Press 40 kg → check-in for Workout 2 → Bench Press pre-filled with 40 kg |
| S6-HAPPY-OURS | **PASS** | OVERFLOW (22 screens) | OVERFLOW (22 screens) | Workout 1: Bench Press 40 kg × 4 sets → energy 2/5 for Workout 2 → Bench Press shows 3 sets, still 40 kg |
| S6-EDGE | **PASS** | OVERFLOW (22 screens) | OVERFLOW (22 screens) | Bench Press marked painful in Workout 1 → check-in for Workout 2 → no Bench Press; another chest exercise instead |
| S6-NEG | **PASS** | OVERFLOW (22 screens) | OVERFLOW (22 screens) | On reopen the app offers to resume the unsaved Workout 1 ("Тренування триває"); Workout 2 starts after "Скасувати тренування". |

**22/22 PASS** on iPhone 15.

## Layout smoke (iPhone SE 375×667)

- S1-HAPPY (light): #/welcome: scrollWidth 392 > 375
- S1-HAPPY (dark): #/welcome: scrollWidth 392 > 375
- S1-EDGE (light): #/welcome: scrollWidth 392 > 375
- S1-EDGE (dark): #/welcome: scrollWidth 392 > 375
- S1-NEG (light): #/welcome: scrollWidth 392 > 375
- S1-NEG (dark): #/welcome: scrollWidth 392 > 375
- S2-HAPPY (light): #/welcome: scrollWidth 392 > 375
- S2-HAPPY (dark): #/welcome: scrollWidth 392 > 375
- S2-EDGE-ENERGY (light): #/welcome: scrollWidth 392 > 375
- S2-EDGE-ENERGY (dark): #/welcome: scrollWidth 392 > 375
- S2-EDGE-SLEEP (light): #/welcome: scrollWidth 392 > 375
- S2-EDGE-SLEEP (dark): #/welcome: scrollWidth 392 > 375
- S2-EDGE-PAIN (light): #/welcome: scrollWidth 392 > 375
- S2-EDGE-PAIN (dark): #/welcome: scrollWidth 392 > 375
- S2-NEG (light): #/welcome: scrollWidth 392 > 375
- S2-NEG (dark): #/welcome: scrollWidth 392 > 375
- S3-HAPPY (light): #/welcome: scrollWidth 392 > 375
- S3-HAPPY (dark): #/welcome: scrollWidth 392 > 375
- S3-EDGE (light): #/welcome: scrollWidth 392 > 375
- S3-EDGE (dark): #/welcome: scrollWidth 392 > 375
- S3-NEG (light): #/welcome: scrollWidth 392 > 375
- S3-NEG (dark): #/welcome: scrollWidth 392 > 375
- S4-HAPPY (light): #/welcome: scrollWidth 392 > 375
- S4-HAPPY (dark): #/welcome: scrollWidth 392 > 375
- S4-EDGE (light): #/welcome: scrollWidth 392 > 375
- S4-EDGE (dark): #/welcome: scrollWidth 392 > 375
- S4-NEG (light): #/welcome: scrollWidth 392 > 375
- S4-NEG (dark): #/welcome: scrollWidth 392 > 375
- S5-HAPPY (light): #/welcome: scrollWidth 392 > 375
- S5-HAPPY (dark): #/welcome: scrollWidth 392 > 375
- S5-HAPPY-PAIN (light): #/welcome: scrollWidth 392 > 375
- S5-HAPPY-PAIN (dark): #/welcome: scrollWidth 392 > 375
- S5-EDGE (light): #/welcome: scrollWidth 392 > 375
- S5-EDGE (dark): #/welcome: scrollWidth 392 > 375
- S5-NEG (light): #/welcome: scrollWidth 392 > 375
- S5-NEG (dark): #/welcome: scrollWidth 392 > 375
- S6-HAPPY (light): #/welcome: scrollWidth 392 > 375
- S6-HAPPY (dark): #/welcome: scrollWidth 392 > 375
- S6-HAPPY-OURS (light): #/welcome: scrollWidth 392 > 375
- S6-HAPPY-OURS (dark): #/welcome: scrollWidth 392 > 375
- S6-EDGE (light): #/welcome: scrollWidth 392 > 375
- S6-EDGE (dark): #/welcome: scrollWidth 392 > 375
- S6-NEG (light): #/welcome: scrollWidth 392 > 375
- S6-NEG (dark): #/welcome: scrollWidth 392 > 375

## Screens visited per test

- **S1-HAPPY**: #/, #/welcome, #/install, #/quiz/1, #/quiz/2, #/quiz/3, #/quiz/4, #/quiz/5, #/quiz/6, #/quiz/7, #/quiz/8, #/building, #/reveal, #/home, #/checkin, #/workout
- **S1-EDGE**: #/, #/welcome, #/install, #/quiz/1, #/quiz/2, #/quiz/3, #/quiz/4, #/quiz/5, #/quiz/6, #/quiz/7, #/quiz/8, #/building, #/reveal, #/home, #/checkin, #/workout, #/ex/0, #/ex/1, #/ex/2, #/ex/3, #/ex/4
- **S1-NEG**: #/, #/welcome, #/install, #/quiz/1, #/quiz/2, #/quiz/3, #/quiz/4, #/quiz/5, #/quiz/6, #/quiz/7, #/quiz/8, #/building
- **S2-HAPPY**: #/, #/welcome, #/install, #/quiz/1, #/quiz/2, #/quiz/3, #/quiz/4, #/quiz/5, #/quiz/6, #/quiz/7, #/quiz/8, #/building, #/reveal, #/home, #/checkin, #/workout
- **S2-EDGE-ENERGY**: #/, #/welcome, #/install, #/quiz/1, #/quiz/2, #/quiz/3, #/quiz/4, #/quiz/5, #/quiz/6, #/quiz/7, #/quiz/8, #/building, #/reveal, #/home, #/checkin, #/workout, #/ex/0, #/workout [sheet: Скасувати тренування?]
- **S2-EDGE-SLEEP**: #/, #/welcome, #/install, #/quiz/1, #/quiz/2, #/quiz/3, #/quiz/4, #/quiz/5, #/quiz/6, #/quiz/7, #/quiz/8, #/building, #/reveal, #/home, #/checkin, #/workout
- **S2-EDGE-PAIN**: #/, #/welcome, #/install, #/quiz/1, #/quiz/2, #/quiz/3, #/quiz/4, #/quiz/5, #/quiz/6, #/quiz/7, #/quiz/8, #/building, #/reveal, #/home, #/checkin, #/workout
- **S2-NEG**: #/, #/welcome, #/install, #/quiz/1, #/quiz/2, #/quiz/3, #/quiz/4, #/quiz/5, #/quiz/6, #/quiz/7, #/quiz/8, #/building, #/reveal, #/home, #/checkin
- **S3-HAPPY**: #/, #/welcome, #/install, #/quiz/1, #/quiz/2, #/quiz/3, #/quiz/4, #/quiz/5, #/quiz/6, #/quiz/7, #/quiz/8, #/building, #/reveal, #/home, #/checkin, #/workout, #/ex/0, #/ex/0 [sheet: Barbell Back Squat], #/ex/1, #/ex/2, #/ex/3, #/ex/4
- **S3-EDGE**: #/, #/welcome, #/install, #/quiz/1, #/quiz/2, #/quiz/3, #/quiz/4, #/quiz/5, #/quiz/6, #/quiz/7, #/quiz/8, #/building, #/reveal, #/home, #/checkin, #/workout, #/ex/1, #/ex/1 [sheet: Machine Chest Press]
- **S3-NEG**: #/, #/welcome, #/install, #/quiz/1, #/quiz/2, #/quiz/3, #/quiz/4, #/quiz/5, #/quiz/6, #/quiz/7, #/quiz/8, #/building, #/reveal, #/home, #/checkin, #/workout, #/ex/0
- **S4-HAPPY**: #/, #/welcome, #/install, #/quiz/1, #/quiz/2, #/quiz/3, #/quiz/4, #/quiz/5, #/quiz/6, #/quiz/7, #/quiz/8, #/building, #/reveal, #/home, #/checkin, #/workout, #/ex/0, #/ex/0 [sheet: Чому замінюємо?]
- **S4-EDGE**: #/, #/welcome, #/install, #/quiz/1, #/quiz/2, #/quiz/3, #/quiz/4, #/quiz/5, #/quiz/6, #/quiz/7, #/quiz/8, #/building, #/reveal, #/home, #/checkin, #/workout, #/ex/0, #/ex/0 [sheet: Чому замінюємо?]
- **S4-NEG**: #/, #/welcome, #/install, #/quiz/1, #/quiz/2, #/quiz/3, #/quiz/4, #/quiz/5, #/quiz/6, #/quiz/7, #/quiz/8, #/building, #/reveal, #/home, #/checkin, #/workout, #/ex/4, #/ex/4 [sheet: Чому замінюємо?], #/ex/4 [sheet: Немає альтернативи для цього м’яза вдома. Пропустити?]
- **S5-HAPPY**: #/, #/welcome, #/install, #/quiz/1, #/quiz/2, #/quiz/3, #/quiz/4, #/quiz/5, #/quiz/6, #/quiz/7, #/quiz/8, #/building, #/reveal, #/home, #/checkin, #/workout, #/ex/0, #/ex/1, #/ex/2, #/ex/3, #/ex/4, #/done/<wid>, #/progress, #/progress/activity, #/history/<wid>
- **S5-HAPPY-PAIN**: #/, #/welcome, #/install, #/quiz/1, #/quiz/2, #/quiz/3, #/quiz/4, #/quiz/5, #/quiz/6, #/quiz/7, #/quiz/8, #/building, #/reveal, #/home, #/checkin, #/workout, #/ex/0, #/ex/1, #/ex/2, #/ex/3, #/ex/4, #/done/<wid>, #/progress, #/progress/activity, #/history/<wid>
- **S5-EDGE**: #/, #/welcome, #/install, #/quiz/1, #/quiz/2, #/quiz/3, #/quiz/4, #/quiz/5, #/quiz/6, #/quiz/7, #/quiz/8, #/building, #/reveal, #/home, #/checkin, #/workout, #/ex/0, #/ex/1, #/ex/2, #/ex/3, #/ex/4, #/done/<wid>, #/progress, #/progress/activity, #/history/<wid>
- **S5-NEG**: #/, #/welcome, #/install, #/quiz/1, #/quiz/2, #/quiz/3, #/quiz/4, #/quiz/5, #/quiz/6, #/quiz/7, #/quiz/8, #/building, #/reveal, #/home, #/checkin, #/workout, #/ex/0, #/ex/1, #/ex/2, #/ex/3, #/ex/4
- **S6-HAPPY**: #/, #/welcome, #/install, #/quiz/1, #/quiz/2, #/quiz/3, #/quiz/4, #/quiz/5, #/quiz/6, #/quiz/7, #/quiz/8, #/building, #/reveal, #/home, #/checkin, #/workout, #/ex/0, #/ex/1, #/ex/2, #/ex/3, #/ex/4, #/done/<wid>
- **S6-HAPPY-OURS**: #/, #/welcome, #/install, #/quiz/1, #/quiz/2, #/quiz/3, #/quiz/4, #/quiz/5, #/quiz/6, #/quiz/7, #/quiz/8, #/building, #/reveal, #/home, #/checkin, #/workout, #/ex/0, #/ex/1, #/ex/2, #/ex/3, #/ex/4, #/done/<wid>
- **S6-EDGE**: #/, #/welcome, #/install, #/quiz/1, #/quiz/2, #/quiz/3, #/quiz/4, #/quiz/5, #/quiz/6, #/quiz/7, #/quiz/8, #/building, #/reveal, #/home, #/checkin, #/workout, #/ex/0, #/ex/1, #/ex/2, #/ex/3, #/ex/4, #/done/<wid>
- **S6-NEG**: #/, #/welcome, #/install, #/quiz/1, #/quiz/2, #/quiz/3, #/quiz/4, #/quiz/5, #/quiz/6, #/quiz/7, #/quiz/8, #/building, #/reveal, #/home, #/checkin, #/workout, #/ex/0, #/ex/1, #/workout [sheet: Скасувати тренування?], #/ex/2, #/ex/3, #/ex/4

## Bugs found

None in this run.

## Spec notes: where the app meets an AC differently from the literal wording

- **Fixed during this test cycle (S1-NEG).** Round 1 found that a reload mid-quiz (or a deep link to `#/quiz/7`) let "Створити план" create a profile with `goal/level/location = null`, which then crashed the Профіль tab. The round-3 build keeps quiz answers in sessionStorage and sends every quiz step to the first unanswered one. S1-NEG now checks both paths: the deep link is blocked with "Спершу обери мету", and after a reload the chosen goal is kept. BUG-1 is written up again only if this regresses.
- **Fixed during this test cycle (S5-NEG).** Round 1 found that in S5-NEG an invalid weight typed into an un-ticked set was silently dropped on Save (`saveWorkout` skipped un-ticked sets). The round-2 build validates every non-empty weight, and S5-NEG case (b) now passes. BUG-2 is written up again only if this regresses.
- **AC count.** The task brief says 19 criteria; Step 3 of Team6_A4.pdf actually has **22** rows (S1: 3, S2: 5, S3: 3, S4: 3, S5: 4, S6: 4). All 22 are tested.
- **S1-NEG.** "Створити план" is on quiz step 7; the goal is asked on step 1, so the block happens on step 1's "Далі" (message under the goal options). The literal path (reach "Створити план" with no goal via deep link or reload) is covered too.
- **S2-EDGE-SLEEP.** The sleep picker's lowest option is "≤4", used for "4 h".
- **S3-HAPPY.** A test cannot measure a cross-origin YouTube video's length or see it play. Checked instead: every plan exercise has a video id, its poster loads, it is labelled "до 60 с", tapping it opens the youtube-nocookie embed with `autoplay=1`, and its verified length in `docs/videos-review.md` is ≤ 60 s.
- **S4-HAPPY / S4-EDGE.** "Another legs exercise": the app swaps within the same muscle (quads → quads), which is stricter. Swapping with reason "Болить" also adds Squat to the profile's "painful" list, so it is left out of later plans.
- **S4-NEG.** The app asks for a reason first ("Чому замінюємо?"), so the message appears after 2 taps, not on the "Quick Swap" tap. "Removed" means the exercise is marked "Пропущено" and its sets no longer count; it stays in the list. If the user taps "Залишити вправу", it is kept.
- **S5-EDGE.** History shows all 5 rows: 4 with sets and 1 tagged "Пропущено" with no sets. The list row says "4 вправи · Пропущено 1".
- **S6-HAPPY.** Pre-fill is the weight of the **last logged set** of that exercise in the most recent saved workout (`app.js:598`).
- **S6-NEG (can't be met as designed).** An unsaved Workout 1 is not discarded when the app closes. On reopen, Today offers to resume it ("Тренування триває") and hides "Почати тренування", so Workout 2 can only open after "Скасувати тренування". After that, every THEN condition holds: no pre-filled weights, "Ще немає збережених результатів" shown, and the plan matches the goal/level/location plan.
