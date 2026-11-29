# Spotter: where things stand (refreshed 2026-11-29, after Batch 5)

## Live versions
| Link | What it is | Updates |
|---|---|---|
| https://surovytsky1vadym.github.io/spotter/ | full app (v2 redesign) | every merge to `main` |
| https://surovytsky1vadym.github.io/spotter/test/ | tester version (tag `tester-2026-11-29`) | frozen |
| https://surovytsky1vadym.github.io/spotter/a4/ | A4 MVP + course docs (branch `a4`) | frozen, fixes only with your OK |
| https://surovytsky1vadym.github.io/spotter/team/ | password-locked dev hub | every push |

Each version has its own service-worker cache, so they never mix files.

## Run it locally
```bash
cd ~/spotter/app && python3 -m http.server 8765 --bind 127.0.0.1
```
Open http://localhost:8765 (dev tools → device toolbar → iPhone 15).

## What landed (Batches 1–5)
- **Workout:** the set table comes first with steppers. It suggests weights (overload, first-session start, Легко/Якраз/Важко), warm-up ramp, plate calculator and swap memory.
- **Home / Progress:** done-today hero, a weekly summary with stats aligned on the slash, and honest Progress charts. The body map uses a green→red readiness scale with a legend.
- **Library:** muscle-map tiles plus start/end exercise images (public-domain free-exercise-db), body-map and equipment filters, and an audit of video/exercise mismatches.
- **Onboarding:** quiz with «Продовжити», equipment grid, split picker with readable names (e.g. «Верх / Низ + PPL»), injury body map, plan-building moment.
- **Batch 5 (iPhone fixes):** the service worker precaches with `cache:'reload'` and a failed view import reloads once, so the placeholder no longer appears. Also fixed: an opaque tab bar down to the screen bottom, Library chip gutter, muscle-tile colours, one-line hero chips, a soft compact header, and the iPhone SE welcome overflow. Dark muted text was raised to 4.5:1 contrast, and the Settings equipment-grid overflow is fixed.

## Tests
| Command | What |
|---|---|
| `node tests/acceptance.mjs` | 22 A4 ACs × 3 viewports in parallel (~9 min) + layout lint; `--only S3 --viewport ip15` for quick checks |
| `node --test tests/*.test.mjs` | 66 unit tests |
| `node tests/upgrade.mjs` | previous deployed version + its SW → new version; every tab must render |
| `node tests/layout-lint.mjs` | clipping, gutter, wraps, tab bar, header parity, slash alignment, contrast ≥ 4.5:1 |
| `node tests/visual.mjs` | screenshot comparison (iPhone 15 dark, DPR 1) against **owner-approved** baselines |

**Waiting for your approval:** 12 screenshot candidates in `tests/baselines-pending/`. If they look right, copy them to `tests/baselines/`. Builders never write baselines.

## Your to-do list
1. Look at the 12 pending baselines and approve them (or tell me what's off).
2. On your real iPhone: tab bar under the home indicator, and the Progress icon baseline on the 13 Pro.
3. One human look at the 10 flagged videos (`docs/videos-review.md`).
4. Privacy wording: a real deletion date and a contact person (`docs/tester-guide.md`).
5. Google Sheet backend (5 min): `backend/SETUP.md`, then paste the URL into `app/js/core/config.js`.

## Next up
Batch 6: per-muscle warm-ups, general warm-up/cool-down, a calendar with .ics reminders, manual plan editing, and the "my gym" equipment catalogue. Batch 7: design polish loop, splash screen and a new logo. See `NEXT.md`.
