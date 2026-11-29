# Spotter — acceptance test results

> **FILTERED RUN - partial results, not the full report.**

Date: 2026-11-29  
Script: `node tests/acceptance.mjs` (Playwright 1.49.1, WebKit)  
Spec: Team6_A4.pdf, Step 3 — all 22 Given/When/Then criteria. Verdict = run on `devices['iPhone 15']`, light. Layout smoke = every test re-run at iPhone SE size (375×667) in light and dark; asserts `document.documentElement.scrollWidth <= innerWidth` on every screen and sheet visited. Each test runs in a fresh browser context.

| AC | Result | SE light layout | SE dark layout | Note |
|---|---|---|---|---|
| S4-HAPPY | **PASS** | — | — | Squat → Жим ногами (same muscle: quads). |
| S4-EDGE | **PASS** | — | — | Squat → Жим ногами → Розгинання ніг у тренажері. |
| S4-NEG | **PASS** | — | — | App asks for a swap reason first (1 extra tap) before showing the message; "removed" = marked "Пропущено" and excluded from the set count. |
| S5-HAPPY | **PASS** | — | — | Finished all 5, enters sets & weights, "Save" → History shows today's date and all 5 exercises with sets and weights |
| S5-HAPPY-PAIN | **PASS** | — | — | Elbow pain on Bench Press → marks it painful, "Save" → Bench Press saved with "Біль" tag in History |
| S5-EDGE | **PASS** | — | — | Skipped exercise is listed in the session with a "Пропущено" tag and no sets. |
| S5-NEG | **PASS** | — | — | Weight -10 kg or letters → "Save" → nothing saved; "Вага має бути числом від 0 до 300 кг" |

**7/7 PASS** on iPhone 15.

## Layout smoke (iPhone SE 375×667)

No horizontal overflow on any visited screen or sheet, light or dark.

## Screens visited per test

- **S4-HAPPY**: #/, #/welcome, #/install, #/quiz/1, #/quiz/2, #/quiz/3, #/quiz/4, #/quiz/5, #/quiz/6, #/quiz/7, #/quiz/8, #/building, #/reveal, #/home, #/checkin, #/workout, #/ex/0, #/ex/0 [sheet: Чому замінюємо?]
- **S4-EDGE**: #/, #/welcome, #/install, #/quiz/1, #/quiz/2, #/quiz/3, #/quiz/4, #/quiz/5, #/quiz/6, #/quiz/7, #/quiz/8, #/building, #/reveal, #/home, #/checkin, #/workout, #/ex/0, #/ex/0 [sheet: Чому замінюємо?]
- **S4-NEG**: #/, #/welcome, #/install, #/quiz/1, #/quiz/2, #/quiz/3, #/quiz/4, #/quiz/5, #/quiz/6, #/quiz/7, #/quiz/8, #/building, #/reveal, #/home, #/checkin, #/workout, #/ex/4, #/ex/4 [sheet: Чому замінюємо?], #/ex/4 [sheet: Немає альтернативи для цього м’яза вдома. Пропустити?]
- **S5-HAPPY**: #/, #/welcome, #/install, #/quiz/1, #/quiz/2, #/quiz/3, #/quiz/4, #/quiz/5, #/quiz/6, #/quiz/7, #/quiz/8, #/building, #/reveal, #/home, #/checkin, #/workout, #/ex/0, #/ex/1, #/ex/2, #/ex/3, #/ex/4, #/done/<wid>, #/progress, #/progress/activity, #/history/<wid>
- **S5-HAPPY-PAIN**: #/, #/welcome, #/install, #/quiz/1, #/quiz/2, #/quiz/3, #/quiz/4, #/quiz/5, #/quiz/6, #/quiz/7, #/quiz/8, #/building, #/reveal, #/home, #/checkin, #/workout, #/ex/0, #/ex/1, #/ex/2, #/ex/3, #/ex/4, #/done/<wid>, #/progress, #/progress/activity, #/history/<wid>
- **S5-EDGE**: #/, #/welcome, #/install, #/quiz/1, #/quiz/2, #/quiz/3, #/quiz/4, #/quiz/5, #/quiz/6, #/quiz/7, #/quiz/8, #/building, #/reveal, #/home, #/checkin, #/workout, #/ex/0, #/ex/1, #/ex/2, #/ex/3, #/ex/4, #/done/<wid>, #/progress, #/progress/activity, #/history/<wid>
- **S5-NEG**: #/, #/welcome, #/install, #/quiz/1, #/quiz/2, #/quiz/3, #/quiz/4, #/quiz/5, #/quiz/6, #/quiz/7, #/quiz/8, #/building, #/reveal, #/home, #/checkin, #/workout, #/ex/0, #/ex/1, #/ex/2, #/ex/3, #/ex/4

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
