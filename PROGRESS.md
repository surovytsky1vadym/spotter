# PROGRESS — Spotter overnight build (started 2026-11-29)
Read this first every loop round.

## Status
- [x] Skill repos cloned to vendor/ (read: frontend-design, web-interface-guidelines, taste-skill house rules, writing-guidelines)
- [x] CONTRACT.md written
- [ ] Exercise library + verified Shorts (agent: library)
- [ ] Apps Script backend + setup guide + dashboard (agent: backend)
- [ ] App core (orchestrator builds): quiz, split chooser, settings, check-in, workout, swap, log, history, profile, install guide
- [ ] Playwright tests for 19 ACs (WebKit, iPhone sizes, light/dark)
- [ ] Screenshot critique rounds (design, UX/copy, anti-slop, personas #1–#8)
- [ ] Security review
- [ ] Docs: 1-page spec UA, tester guide UA, MORNING.md

## Design plan (v1)
Concept: "plate colours". Olympic bumper plate colour code grounds the palette in the gym: red/blue/yellow/green encode push/pull/legs/full-body day types. One bold moment: the set tracker — finished sets load plates onto a bar.
Type: Onest (Ukrainian-made, great Cyrillic) for UI; Unbounded for big numbers (weights, reps). Self-hosted woff2.
Light: bg #F4F6F8, surface #FFFFFF, ink #172033, muted #5B6577, primary #2350D8 (plate blue). Dark: bg #0E131B, surface #171E29, ink #E9EDF3.
Day colours: push #D7263D, pull #2350D8, legs #E8B21B, full #1F9D55, (arms/other #7A4FD6).
Rules: sentence case, no all-caps eyebrows, no middle-dot meta strings, no "→" in buttons, one accent per screen, ≥44px targets, 16px inputs, safe areas, reduced motion.

## Log
- 01:50 Library (57 ex, 57 verified Shorts ≤60s) + backend/dashboard (metrics tests 10/10) done by agents. App core built by orchestrator; walkthrough screenshots light/dark pass with no JS errors. WebKit installed manually (playwright downloader hangs on node 26 — curl from cdn.playwright.dev works). Commit 1.
- 02:05 Security review done (docs/security-review.md): H1 backup secret length, H2 secret in sheet, rate limits, lockout, dashboard CSP — fixed by agent. Orchestrator added consent step + privacy sheet, restore sanitize, thumbnail no-referrer, SW v2. Commit 2. Waiting: QA (19 ACs), critique panel.
  Team TODO: deletion date + contact person for privacy notice; host Pages from dedicated account; commit email noreply before push.
- 02:45 Critique panel done (docs/critique.md). Applied: plan fallback within region + real muscle labels + short-day honest note; injuries allow guided machines; beginners rank simpler; fast logging (carry weight, ✓ repeats previous set, bodyweight "Власна вага", plank seconds); S5 validates all non-empty weights; exercise layout (swap under title, cues under video); toasts trimmed/lowered; colour/contrast fixes; done screen shows real completion; copy fixes (gender-neutral, iOS "На початковий екран" — verify on device); "Не хочу" remembered + profile "Прибрані з плану"; sticky start on Today. Commit 3.
  Not done (deliberately): rest timer (A4 LATER), day-variation for repeated day types (would break S6 prefill semantics), drag-to-dismiss sheets, home "no dumbbells" option.
