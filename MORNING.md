# Доброго ранку! Spotter is ready to look at

Everything is local on your Mac. **Nothing has been published or pushed**; that waits for your OK.

## Look at it in 1 minute

```bash
cd ~/spotter/app && python3 -m http.server 8765
```
Then open http://localhost:8765 (app) and http://localhost:8765/dashboard.html (team dashboard: tick "Демо-дані" to see it filled with clearly labelled fake data).
Tip: in Chrome or Safari, open dev tools → device toolbar → iPhone to see it at phone size.

Screenshots of every screen (light + dark) are in `docs/gallery/` and the full set is in `shots/`.

## What was built

**The app (`app/`):** an installable phone web app (iPhone: Safari → Share → «На початковий екран»), Ukrainian UI, works offline, free.
- Welcome screen with a consent step and an honest privacy note.
- One-time quiz: goal, experience (incl. returning after a break), gym/home/both, days per week, areas to protect, nickname.
- **Split chooser with no default:** 15 splits (full body ×1/×2/×3, push/pull, upper/lower, FB+UL, PPL, Arnold, UL×2, PP×2, UL×2+legs, ULPPL, one-muscle-per-day, PPL×2, Arnold×2). Splits that match your days are marked "під твій графік". Every choice and change is logged as research data.
- Profile settings: change days per week and split. The plan rebuilds; history and weights are kept.
- Check-in before each workout: sleep, energy 1–5 (required), which exercises hurt, and "where today" if you picked both.
- Workout: 5 exercises, each with a verified YouTube Short (≤60 s) and 3 form cues. Fast set logging: weights carry forward, tapping ✓ repeats the previous set.
- **Quick Swap** in 2 taps, with a reason. "Pain" and "don't want" are remembered and can be restored in the profile.
- Save → done screen with what was remembered, then a 1–5 "how well did it fit" rating (for the HEART metric).
- History, honest notes (e.g. "Щоб берегти коліна, сьогодні 4 вправи замість 5"), invite link with referral code, data export, restore code.
- Design: the colours of real bumper plates (red, blue, yellow, green) mark the day type, and finished sets load plates onto a barbell. Fonts: Onest (Ukrainian-made) + Unbounded. Light and dark mode.

**Exercise library:** 57 exercises with Ukrainian names, 3 cues each, and injury load tags. 57 of 57 have a verified Short ≤60 s, listed in `docs/videos-review.md`.

**Backend (`backend/`):** Google Apps Script plus a 5-minute Ukrainian setup guide (`backend/SETUP.md`). Events and backups go to your own Google Sheet.

**Dashboard (`app/dashboard.html`):** all A3 metrics (North Star, 3 inputs, AARRR, HEART), weekly series, research panel (splits, days, goals, injuries, energy/sleep, swap reasons), per-user table and CSV export. Protected by a team key.

## Quality checks

| Check | Result |
|---|---|
| A4 acceptance criteria (the PDF has **22**, not 19) | **22/22 pass** in WebKit (Safari engine), iPhone 15 — `docs/test-results.md` |
| iPhone SE layout, light + dark | no horizontal overflow on any screen |
| Dashboard metric unit tests | 10/10 |
| Real app events → dashboard metrics | works end to end (`tests/e2e-metrics.mjs`) |
| Security & privacy review | done, fixes applied — `docs/security-review.md` |
| Design / UX / copy / 8-persona review | done, top fixes applied — `docs/critique.md` |

Things the app does differently from the A4 wording (worth one sentence in the defense):
- **S6** prefills "the last weight logged for that exercise", because splits rotate days.
- **S6-NEG:** an unsaved workout is offered for resume. After you cancel it, everything matches the spec.
- **S4:** the app asks for a reason before swapping (2 taps), and swaps stay within the same muscle.

## Your to-do list (in order)

1. **Look at it** (above) and tell me what you'd change.
2. **Team watches the 57 videos once** (`docs/videos-review.md`, ~10 flagged to check first).
3. **Check on a real iPhone set to Ukrainian:** the share-menu wording «На початковий екран», the dark status bar, and Add to Home Screen.
4. **Decide on privacy wording:** a real deletion date (now "після завершення курсу") and the contact person (`docs/tester-guide.md` has a placeholder).
5. **Google Sheet (5 min, needs your Google login):** follow `backend/SETUP.md`. Use a personal @gmail.com, not KSE Workspace. Paste the URL into `app/js/config.js`.
6. **Publishing (needs your OK):**
   - Ideally a separate GitHub account or organisation. Pages sites on one account share an origin, so another site could read testers' data.
   - Set your commit email to the GitHub noreply address first; your KSE email is on the local commits.
   - Then: create the repo, push, enable Pages. I'll do it once you say go.
7. Optional cleanup: delete `~/Library/Caches/pwdl` (a 65 MB leftover download; a safety check stopped me from deleting it).

## Left out on purpose
- **Rest timer:** it's under the MVP line in A4. Persona #6 asked for it, and it's about 40 lines if you want it.
- **Different exercises on repeated days of a split:** it would weaken the S6 "same exercise, last weight" memory.
- **Home without dumbbells:** "Вдома" currently says dumbbells are needed.
- **Trial-to-paid fake door (99 UAH):** not agreed with the team, so it isn't built. The dashboard shows Revenue as "не вимірюється".

## For the draft
- Item 4 (spec & prototype): `docs/spec-1page.md` (Ukrainian, 1 page) + screenshots.
- Item 5 (test with 5+ people): `docs/tester-guide.md` is ready to send.
- Line: "Used Claude (Opus 5.5, Claude Code) for building the prototype app, exercise library, test scripts, backend and dashboard." (Add what the team reviewed and changed.)
