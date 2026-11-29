# Resume here (fresh session handoff)

State (2026-11-29 ~10:00): v2 premium redesign in progress. Last good commits on main; v1 kept as tag `v1-baseline`.
- Brief: DESIGN.md. Contract: CONTRACT.md. Running log: PROGRESS.md (Builder A/B logs + component API).
- Round-2 critique: docs/critique-v2.md — TOP 25 fixes, owners A/B. Score 6.1/10.
- Both builders stopped mid-queue by usage limits. B finished item 23 (profile header), was starting 17. A was finishing its acceptance run before starting item 1.
- Tests: `node tests/acceptance.mjs` (22 ACs, WebKit), `node --test tests/progress.test.mjs tests/dashboard-metrics.test.mjs`, `node tests/library-check.mjs`. Screens: `node tests/v2-shots.mjs`, `node tests/v2-b-shots.mjs --quick`. Server: `cd app && python3 -m http.server 8765 --bind 127.0.0.1`.
- Never push/publish without the owner's OK. WebKit was installed manually (npx playwright install hangs).

Next steps (in order): critique-v2 items 1, 12, 4, 2, 5, 6, 7, 9/19 (A) and 22, 3, 8, 18, 11, 17 (B); then acceptance 22/22; then MORNING.md refresh.

## Token rules (owner-approved 2026-11-29)
- Settings: effortLevel medium; helper agents default to Sonnet (CLAUDE_CODE_SUBAGENT_MODEL=sonnet); use Haiku for test runs/research; Opus only for the orchestrator.
- One builder at a time (max two), short briefs pointing to exact critique-v2 items.
- Screenshots: only changed screens, iPhone 15 dark, deviceScaleFactor 1; light mode once at the end. Prefer automated overflow/console checks.
- Commits: NO `Co-Authored-By: Claude` (or any Claude/AI attribution) lines in commit messages or PR bodies (owner rule 2026-11-29).
- Dev hub (team-only, no Claude account needed): https://surovytsky1vadym.github.io/spotter/team/ , password-locked (AES, secret DEVHUB_PASSWORD), rebuilt by the Pages workflow on every push. Claude-only copy: `node tools/devhub.mjs` + republish ~/spotter-devhub/index.html to https://claude.ai/artifact/AAYC9k9dxLkWgSScqVryWM.
- One acceptance run per batch. At ~80% of the usage limit: commit, update this file, stop.
- Sessions: 1) items 1, 2, 4  2) items 5, 6, 7, 12, 9/19  3) items 3, 8, 11, 10 + acceptance + MORNING.md refresh.

## Work queue (tick items as they land; one session = one batch)
- [x] Batch 1: critique-v2 #1 live workout around the set table, #2 weight suggestions + progression, #4 unified components (2026-11-29, acceptance 22/22, 66/66 runs)
  Changed: set card on top with ember current-set ring + ±steppers, Техніка section below (video + cues), suggest.js (overload, first-session start, Легко/Якраз/Важко; floors) + tests; tabHeader/weekStrip/chip/fmtVolume unified; owner fixes: one tab-header spacing on all tabs, header 8px lower, tab bar flush to bottom in iOS standalone (100lvh, verify on device).
  Left over: SE #/welcome overflow 392>375 (Batch 5); tab bar fix unverified on a real iPhone; machine/cable get no first-session weight suggestion.
- [x] Batch 2: FIRST test speed-up (owner request; same assertions, never weaken): (a) run the 3 viewports in parallel (3 browser contexts/processes; port 8765 is shared, so state stays per-context), target ~8–10 min instead of ~22; (b) a filter flag, e.g. `node tests/acceptance.mjs --only S3 --viewport i15`, for quick checks while building; the full 3-viewport run stays once at the end of each batch. Then #5 done-today Home + weekly summary, #6 show adaptations, #7 finish redesign, #12 sheets close on navigation, #9/#19 colour + light-mode contrast, + muscle readiness gradient: body map/heat uses a green→red scale (green = recovered/ready, red = fatigued/sore), replacing the red-only ramp (owner request 2026-11-29; overrides G2 "green only for PR" for this map only; include a small legend) (2026-11-29, acceptance 22/22, 9 min wall)
  Changed: acceptance runs 3 viewports in parallel (~22→9 min) + `--only S3 --viewport ip15` filter; Home done-today hero + weekly summary; adaptation lines on preview/finish/reveal; finish one hero number, day-tint plates, «ЗБЕРЕЖЕНО», 9:16 share thumb, fit-label fix; router closes sheets on navigation; ember done sets/energy, light --accent-ink #0A0A0B, .98 sheet fallback; body map green→red + legend; private dev hub (tools/devhub.mjs).
  Left over: SE #/welcome 392>375 (Batch 5); rings/fit-badge/finish still use some green; Progress heat legend wording «Менше/Більше підходів» on green→red reads oddly; «Далі: …, завтра» is static; light-mode finish wash not eyeballed.
- [ ] Batch 3: #3 muscle-map tiles instead of YouTube stills, #8 Library list + body-map filter, #11 edit saved workout + notes, #10 A/B days, + video/exercise mismatch audit: every exercise's video must show the same equipment and movement (e.g. DB Bench Press currently shows a barbell); fix ids, log in docs/videos-review.md (owner request, priority); + Library/exercise detail shows HOW it looks: an image of the equipment/movement per exercise (licence-safe source, e.g. public-domain free-exercise-db images or own illustrations; not YouTube stills), KEEPING the muscle-map graphic next to it with the new green→red gradient (owner request; reconciles #3); + pull-up bar counts as gym equipment too (gym plans can use pull-ups/hanging raises)
- [ ] Batch 4: #13 swap memory, #14 copy pass, #15 injury body map, #16 plan-building moment, #20 equipment grid, #21 split picker, #22 progress honesty, #24 plate calculator + warm-ups, #25 plan safety
- [ ] Batch 6 (owner requests 2026-11-29): warm-up set(s) at the start of each new muscle group with light weights (extends #24); general warm-up 3–5 min before the workout, by day type and injuries (+ optional cool-down); future planning: workouts on weekdays, calendar view, .ics reminders (F14/F15); manual plan editing ahead of time (add/remove exercise, change sets×reps); bigger gym library + "my gym" equipment picker: pick the machines your gym actually has from a large catalogue (beyond the current ~80 exercises), plans and swaps only use what's picked (owner request)
- [ ] Batch 7: design polish loop (several hours): repeat {screens shot → critic panel scores vs DESIGN.md + critique rubric → top fixes → builder → re-shoot} until the score stops rising; log scores per round in PROGRESS.md; acceptance 22/22 at the end
- [ ] Batch 5: acceptance 22/22 + SE layout, MORNING.md refresh, push (Pages deploys automatically)
Done already: #17 activity covers, #18 achievements, #23 profile header.
Live: https://surovytsky1vadym.github.io/spotter/ · Repo: https://github.com/surovytsky1vadym/spotter
