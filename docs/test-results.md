# Spotter — acceptance test results

Date: 2026-11-29  
Script: `node tests/acceptance.mjs` (Playwright 1.49.1, WebKit)  
Spec: Team6_A4.pdf, Step 3 — 19 Given/When/Then criteria. Verdict = run on `devices['iPhone 15']`, light. Layout smoke = every test re-run at iPhone SE size (375×667) in light and dark; asserts `document.documentElement.scrollWidth <= innerWidth` on every screen and sheet visited. Each test runs in a fresh browser context.

| AC | Result | SE light layout | SE dark layout | Note |
|---|---|---|---|---|
| S1-HAPPY | **PASS** | OK (1 screens) | OK (1 screens) | Gain + Beginner + Gym → "Create plan" → 5 exercises, each 4 sets × reps (4×10) |
| S1-EDGE | **PASS** | OK (1 screens) | OK (1 screens) | Home → "Create plan" → 0 of 5 exercises need a gym machine; all bodyweight or dumbbell |
| S1-NEG | **FAIL** | OK (1 screens) | OK (1 screens) | after reload mid-quiz, "Створити план" created a plan with goal=null level=null location=null (expected: blocked with "Спершу обери мету") |
| S2-HAPPY | **PASS** | OK (1 screens) | OK (1 screens) | Plan 5×4; sleep 8 h, energy 4, no pain → "Start workout" → plan unchanged 5×4 |
| S2-EDGE-ENERGY | **PASS** | OK (2 screens) | OK (2 screens) | Energy 1/5 or 2/5 → every exercise 3 sets instead of 4, note "Підходи зменшено: мало енергії" |
| S2-EDGE-SLEEP | **PASS** | OK (1 screens) | OK (1 screens) | Sleep picker offers "≤4" as its lowest option (covers 4 h). |
| S2-EDGE-PAIN | **PASS** | OK (1 screens) | OK (1 screens) | Flag Bench Press as painful → replaced by another chest exercise; still 5 exercises |
| S2-NEG | **PASS** | OK (1 screens) | OK (1 screens) | Energy empty → "Start workout" → workout does not start; "Оціни енергію від 1 до 5" |
| S3-HAPPY | **PASS** | OK (3 screens) | OK (3 screens) | Plan of 5 → open any exercise → demo video ≤60 s plays; 3 form cues under it |
| S3-EDGE | **PASS** | OK (1 screens) | OK (1 screens) | Exercise replaced after check-in → open it → video and cues of the new exercise, not the old one |
| S3-NEG | **PASS** | OK (1 screens) | OK (1 screens) | No internet → open exercise → 3 cues still shown; "Відео недоступне. Натисни, щоб спробувати ще раз" |
| S4-HAPPY | **PASS** | OK (3 screens) | OK (3 screens) | Squat → Жим ногами (same muscle: quads). |
| S4-EDGE | **PASS** | OK (2 screens) | OK (2 screens) | Squat → Жим ногами → Розгинання ніг у тренажері. |
| S4-NEG | **PASS** | OK (4 screens) | OK (4 screens) | App asks for a swap reason first (1 extra tap) before showing the message; "removed" = marked "Пропущено" and excluded from the set count. |
| S5-HAPPY | **PASS** | OK (1 screens) | OK (1 screens) | Finished all 5, enters sets & weights, "Save" → History shows today's date and all 5 exercises with sets and weights |
| S5-HAPPY-PAIN | **PASS** | OK (2 screens) | OK (1 screens) | Elbow pain on Bench Press → marks it painful, "Save" → Bench Press saved with "Біль" tag in History |
| S5-EDGE | **PASS** | OK (1 screens) | OK (1 screens) | Skipped exercise is listed in the session with a "Пропущено" tag and no sets. |
| S5-NEG | **PASS** | OK (1 screens) | OK (1 screens) | Weight -10 kg or letters → "Save" → nothing saved; "Вага має бути числом від 0 до 300 кг" |
| S6-HAPPY | **PASS** | OK (1 screens) | OK (1 screens) | Workout 1 saved with Bench Press 40 kg → check-in for Workout 2 → Bench Press pre-filled with 40 kg |
| S6-HAPPY-OURS | **PASS** | OK (1 screens) | OK (1 screens) | Workout 1: Bench Press 40 kg × 4 sets → energy 2/5 for Workout 2 → Bench Press shows 3 sets, still 40 kg |
| S6-EDGE | **PASS** | OK (1 screens) | OK (1 screens) | Bench Press marked painful in Workout 1 → check-in for Workout 2 → no Bench Press; another chest exercise instead |
| S6-NEG | **PASS** | OK (3 screens) | OK (3 screens) | On reopen the app offers to resume the unsaved Workout 1 ("Тренування триває"); Workout 2 starts after "Скасувати тренування". |

**21/22 PASS** on iPhone 15.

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
- **S3-EDGE**: #/ex/1 [sheet: Жим від грудей у тренажері]
- **S3-NEG**: #/ex/0
- **S4-HAPPY**: #/ex/0 [sheet: Чому замінюємо?], #/ex/0, #/workout
- **S4-EDGE**: #/ex/0 [sheet: Чому замінюємо?], #/ex/0
- **S4-NEG**: #/workout, #/ex/4 [sheet: Чому замінюємо?], #/ex/4 [sheet: Немає альтернативи для цього м’яза вдома. Пропустити?], #/ex/4
- **S5-HAPPY**: #/history/<wid>
- **S5-HAPPY-PAIN**: #/ex/4, #/history/<wid>
- **S5-EDGE**: #/history/<wid>
- **S5-NEG**: #/ex/2
- **S6-HAPPY**: #/ex/1
- **S6-HAPPY-OURS**: #/ex/1
- **S6-EDGE**: #/workout
- **S6-NEG**: #/workout [sheet: Скасувати тренування?], #/today, #/workout

## Bugs found

### BUG-1 (S1-NEG): a plan is created without a goal after the app reloads mid-quiz
- **Steps:** fresh install → «Погоджуюсь і починаю» → choose goal, level, location (quiz steps 1–3) → on step 4 reload the page (or iOS kills the backgrounded PWA and reopens it on the same URL) → finish steps 4–6 → pick any split → tap **Створити план**.
- **Expected (S1-NEG):** no plan is created; "Спершу обери мету" is shown under the goal field.
- **Actual:** a profile is saved with `goal: null, level: null, location: null` and the user lands on Today with a plan (gym exercises, 10 reps, "0 з null цього тижня"). The split step also reads "Твоїм null дням на тиждень". Opening the **Профіль** tab then throws `TypeError: undefined is not an object (evaluating 'GOALS.find(g => g.id === s.profile.goal).label')` (`app/js/app.js:880`) and the tab does not render. The same happens when opening `#/quiz/7` directly.
- **Suspect:** `app/js/app.js:197` — quiz answers live only in the in-memory `quiz` object, while the step lives in the URL; `app/js/app.js:288-293` (`splitPicker` → `finish`) writes `s.profile` without checking `quiz.goal/level/location/days`. Fix: in `finish()` (or in `quizStep(n)` for n > 1) redirect to the first unanswered step and show its error, e.g. no goal → `#/quiz/1` with "Спершу обери мету"; optionally persist the quiz draft.

## Spec notes: where the app meets an AC differently from the literal wording

- **Fixed during this test cycle.** Round 1 found that in S5-NEG an invalid weight typed into an un-ticked set was silently dropped on Save (`saveWorkout` skipped un-ticked sets). The round-2 build validates every non-empty weight, and S5-NEG case (b) now passes. BUG-2 is written up again only if this regresses.
- **AC count.** The task brief says 19 criteria; Step 3 of Team6_A4.pdf actually has **22** rows (S1: 3, S2: 5, S3: 3, S4: 3, S5: 4, S6: 4). All 22 are tested.
- **S1-NEG.** "Створити план" is on quiz step 7; the goal is asked on step 1, so the block happens on step 1's "Далі" (message under the goal options). Literal path covered by BUG-1.
- **S2-EDGE-SLEEP.** The sleep picker's lowest option is "≤4", used for "4 h".
- **S3-HAPPY.** A test cannot measure a cross-origin YouTube video's length or see it play. Checked instead: every plan exercise has a video id, its poster loads, it is labelled "до 60 с", tapping it opens the youtube-nocookie embed with `autoplay=1`, and its verified length in `docs/videos-review.md` is ≤ 60 s.
- **S4-HAPPY / S4-EDGE.** "Another legs exercise": the app swaps within the same muscle (quads → quads), which is stricter. Swapping with reason "Болить" also adds Squat to the profile's "painful" list, so it is left out of later plans.
- **S4-NEG.** The app asks for a reason first ("Чому замінюємо?"), so the message appears after 2 taps, not on the "Quick Swap" tap. "Removed" means the exercise is marked "Пропущено" and its sets no longer count; it stays in the list. If the user taps "Залишити вправу", it is kept.
- **S5-EDGE.** History shows all 5 rows: 4 with sets and 1 tagged "Пропущено" with no sets. The list row says "4 вправи · Пропущено 1".
- **S6-HAPPY.** Pre-fill is the weight of the **last logged set** of that exercise in the most recent saved workout (`app.js:598`).
- **S6-NEG (can't be met as designed).** An unsaved Workout 1 is not discarded when the app closes. On reopen, Today offers to resume it ("Тренування триває") and hides "Почати тренування", so Workout 2 can only open after "Скасувати тренування". After that, every THEN condition holds: no pre-filled weights, "Ще немає збережених результатів" shown, and the plan matches the goal/level/location plan.
