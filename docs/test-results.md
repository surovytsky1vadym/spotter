# Spotter — acceptance test results

Date: 2026-11-28  
Script: `node tests/acceptance.mjs` (Playwright 1.49.1, WebKit)  
Spec: Team6_A4.pdf, Step 3 — 19 Given/When/Then criteria. Verdict = run on `devices['iPhone 15']`, light. Layout smoke = every test re-run at iPhone SE size (375×667) in light and dark; asserts `document.documentElement.scrollWidth <= innerWidth` on every screen and sheet visited. Each test runs in a fresh browser context.

| AC | Result | SE light layout | SE dark layout | Note |
|---|---|---|---|---|
| S1-HAPPY | **FAIL** | OK (1 screens) | OK (1 screens) | locator.click: Timeout 6000ms exceeded. |
| S1-EDGE | **FAIL** | OK (1 screens) | OK (1 screens) | locator.click: Timeout 6000ms exceeded. |
| S1-NEG | **FAIL** | OK (1 screens) | OK (1 screens) | locator.click: Timeout 6000ms exceeded. |
| S2-HAPPY | **FAIL** | OK (1 screens) | OK (1 screens) | locator.click: Timeout 6000ms exceeded. |
| S2-EDGE-ENERGY | **FAIL** | OK (1 screens) | OK (1 screens) | locator.click: Timeout 6000ms exceeded. |
| S2-EDGE-SLEEP | **FAIL** | OK (1 screens) | OK (1 screens) | locator.click: Timeout 6000ms exceeded. |
| S2-EDGE-PAIN | **FAIL** | OK (1 screens) | OK (1 screens) | locator.click: Timeout 6000ms exceeded. |
| S2-NEG | **FAIL** | OK (1 screens) | OK (1 screens) | locator.click: Timeout 6000ms exceeded. |
| S3-HAPPY | **FAIL** | OK (1 screens) | OK (1 screens) | locator.click: Timeout 6000ms exceeded. |
| S3-EDGE | **FAIL** | OK (1 screens) | OK (1 screens) | locator.click: Timeout 6000ms exceeded. |
| S3-NEG | **FAIL** | OK (1 screens) | OK (1 screens) | locator.click: Timeout 6000ms exceeded. |
| S4-HAPPY | **FAIL** | OK (1 screens) | OK (1 screens) | locator.click: Timeout 6000ms exceeded. |
| S4-EDGE | **FAIL** | OK (1 screens) | OK (1 screens) | locator.click: Timeout 6000ms exceeded. |
| S4-NEG | **FAIL** | OK (1 screens) | OK (1 screens) | locator.click: Timeout 6000ms exceeded. |
| S5-HAPPY | **FAIL** | OK (1 screens) | OK (1 screens) | locator.click: Timeout 6000ms exceeded. |
| S5-HAPPY-PAIN | **FAIL** | OK (1 screens) | OK (1 screens) | locator.click: Timeout 6000ms exceeded. |
| S5-EDGE | **FAIL** | OK (1 screens) | OK (1 screens) | locator.click: Timeout 6000ms exceeded. |
| S5-NEG | **FAIL** | OK (1 screens) | OK (1 screens) | locator.click: Timeout 6000ms exceeded. |
| S6-HAPPY | **FAIL** | OK (1 screens) | OK (1 screens) | locator.click: Timeout 6000ms exceeded. |
| S6-HAPPY-OURS | **FAIL** | OK (1 screens) | OK (1 screens) | locator.click: Timeout 6000ms exceeded. |
| S6-EDGE | **FAIL** | OK (1 screens) | OK (1 screens) | locator.click: Timeout 6000ms exceeded. |
| S6-NEG | **FAIL** | OK (1 screens) | OK (1 screens) | locator.click: Timeout 6000ms exceeded. |

**0/22 PASS** on iPhone 15.

## Layout smoke (iPhone SE 375×667)

No horizontal overflow on any visited screen or sheet, light or dark.

## Screens visited per test

- **S1-HAPPY**: #/welcome
- **S1-EDGE**: #/welcome
- **S1-NEG**: #/welcome
- **S2-HAPPY**: #/welcome
- **S2-EDGE-ENERGY**: #/welcome
- **S2-EDGE-SLEEP**: #/welcome
- **S2-EDGE-PAIN**: #/welcome
- **S2-NEG**: #/welcome
- **S3-HAPPY**: #/welcome
- **S3-EDGE**: #/welcome
- **S3-NEG**: #/welcome
- **S4-HAPPY**: #/welcome
- **S4-EDGE**: #/welcome
- **S4-NEG**: #/welcome
- **S5-HAPPY**: #/welcome
- **S5-HAPPY-PAIN**: #/welcome
- **S5-EDGE**: #/welcome
- **S5-NEG**: #/welcome
- **S6-HAPPY**: #/welcome
- **S6-HAPPY-OURS**: #/welcome
- **S6-EDGE**: #/welcome
- **S6-NEG**: #/welcome

## Bugs found

### S1-HAPPY: unexpected failure
- locator.click: Timeout 6000ms exceeded.

### S1-EDGE: unexpected failure
- locator.click: Timeout 6000ms exceeded.

### BUG-1 (S1-NEG): a plan is created without a goal after the app reloads mid-quiz
- **Steps:** fresh install → Почати → choose goal, level, location (quiz steps 1–3) → on step 4 reload the page (or iOS kills the backgrounded PWA and reopens it on the same URL) → finish steps 4–6 → pick any split → tap **Створити план**.
- **Expected (S1-NEG):** no plan is created; "Спершу обери мету" is shown under the goal field.
- **Actual:** a profile is saved with `goal: null, level: null, location: null` and the user lands on Today with a plan (gym exercises, 10 reps, "0 з null цього тижня"). The split step also reads "Твоїм null дням на тиждень". Opening the **Профіль** tab then throws `TypeError: undefined is not an object (evaluating 'GOALS.find(g => g.id === s.profile.goal).label')` and the tab does not render. The same happens when opening `#/quiz/7` directly.
- **Suspect:** `app/js/app.js:170` — quiz answers live only in the in-memory `quiz` object, while the step lives in the URL; `app/js/app.js:261-266` (`splitPicker` → `finish`) writes `s.profile` without checking `quiz.goal/level/location/days`. Fix: in `finish()` (or in `quizStep(n)` for n > 1) redirect to the first unanswered step and show its error, e.g. no goal → `#/quiz/1` with "Спершу обери мету"; optionally persist the quiz draft.

### S2-HAPPY: unexpected failure
- locator.click: Timeout 6000ms exceeded.

### S2-EDGE-ENERGY: unexpected failure
- locator.click: Timeout 6000ms exceeded.

### S2-EDGE-SLEEP: unexpected failure
- locator.click: Timeout 6000ms exceeded.

### S2-EDGE-PAIN: unexpected failure
- locator.click: Timeout 6000ms exceeded.

### S2-NEG: unexpected failure
- locator.click: Timeout 6000ms exceeded.

### S3-HAPPY: unexpected failure
- locator.click: Timeout 6000ms exceeded.

### S3-EDGE: unexpected failure
- locator.click: Timeout 6000ms exceeded.

### S3-NEG: unexpected failure
- locator.click: Timeout 6000ms exceeded.

### S4-HAPPY: unexpected failure
- locator.click: Timeout 6000ms exceeded.

### S4-EDGE: unexpected failure
- locator.click: Timeout 6000ms exceeded.

### S4-NEG: unexpected failure
- locator.click: Timeout 6000ms exceeded.

### S5-HAPPY: unexpected failure
- locator.click: Timeout 6000ms exceeded.

### S5-HAPPY-PAIN: unexpected failure
- locator.click: Timeout 6000ms exceeded.

### S5-EDGE: unexpected failure
- locator.click: Timeout 6000ms exceeded.

### BUG-2 (S5-NEG): an invalid weight is silently dropped on Save instead of blocking it
- **Steps:** gym plan → check-in → log all sets of all 5 exercises with 30 kg → open exercise 3 → set 4: un-tick ✓, type `-10` (or letters), tap ✓ (inline error shows, set stays un-ticked) → back → tap **Зберегти тренування**.
- **Expected (S5-NEG):** nothing is saved; "Вага має бути числом від 0 до 300 кг" is shown.
- **Actual:** the workout is saved and the Done screen opens; set 4 with "-10" is simply left out of History, no message on Save. (Validation on Save works only for sets that are already ticked ✓ — editing a ticked set's weight to -10/letters is correctly blocked.)
- **Suspect:** `app/js/app.js:523-524` in `saveWorkout()` — `if (!l.done) continue;` skips every un-ticked set, so a non-empty invalid weight in an un-ticked set never reaches `parseWeight`. Fix: validate any set whose weight field is non-empty (`String(l.w).trim() !== ''`), ticked or not, and on error route to it with the inline message (as the ticked case already does at lines 525-530).

### S6-HAPPY: unexpected failure
- locator.click: Timeout 6000ms exceeded.

### S6-HAPPY-OURS: unexpected failure
- locator.click: Timeout 6000ms exceeded.

### S6-EDGE: unexpected failure
- locator.click: Timeout 6000ms exceeded.

### S6-NEG: unexpected failure
- locator.click: Timeout 6000ms exceeded.

## Spec notes: where the app meets an AC differently from the literal wording

- **AC count.** The task brief says 19 criteria; Step 3 of Team6_A4.pdf actually has **22** rows (S1: 3, S2: 5, S3: 3, S4: 3, S5: 4, S6: 4). All 22 are tested.
- **S1-NEG.** "Створити план" is on quiz step 7; the goal is asked on step 1, so the block happens on step 1's "Далі" (message under the goal options). Literal path covered by BUG-1.
- **S2-EDGE-SLEEP.** The sleep picker's lowest option is "≤4", used for "4 h".
- **S3-HAPPY.** A test cannot measure a cross-origin YouTube video's length or see it play. Checked instead: every plan exercise has a video id, its poster loads, it is labelled "до 60 с", tapping it opens the youtube-nocookie embed with `autoplay=1`, and its verified length in `docs/videos-review.md` is ≤ 60 s.
- **S4-HAPPY / S4-EDGE.** "Another legs exercise": the app swaps within the same muscle (quads → quads), which is stricter. Swapping with reason "Болить" also adds Squat to the profile's "painful" list, so it is left out of later plans.
- **S4-NEG.** The app asks for a reason first ("Чому замінюємо?"), so the message appears after 2 taps, not on the "Quick Swap" tap. "Removed" means the exercise is marked "Пропущено" and its sets no longer count; it stays in the list. If the user taps "Залишити вправу", it is kept.
- **S5-EDGE.** History shows all 5 rows: 4 with sets and 1 tagged "Пропущено" with no sets. The list row says "4 вправи · Пропущено 1".
- **S6-HAPPY.** Pre-fill is the weight of the **last logged set** of that exercise in the most recent saved workout (`app.js:557`).
- **S6-NEG (can't be met as designed).** An unsaved Workout 1 is not discarded when the app closes. On reopen, Today offers to resume it ("Тренування триває") and hides "Почати тренування", so Workout 2 can only open after "Скасувати тренування". After that, every THEN condition holds: no pre-filled weights, "Ще немає збережених результатів" shown, and the plan matches the goal/level/location plan.
