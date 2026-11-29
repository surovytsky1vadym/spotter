# Spotter

A workout plan that remembers you and adapts every session. Team 6 prototype, KSE product management course.

- `app/`: installable web app (Ukrainian UI, offline, no build step). Serve with `cd app && python3 -m http.server 8765`.
- `app/dashboard.html`: team metrics dashboard (needs endpoint + team key, or demo data).
- `backend/`: Google Apps Script for events and backups. See `backend/SETUP.md`.
- `tests/`: Playwright (WebKit) acceptance tests for the 22 A4 criteria: `node tests/acceptance.mjs`.
- `docs/`: one-page spec, tester guide, test results, video review list, design and security reviews.
