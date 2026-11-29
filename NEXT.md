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
- One acceptance run per batch. At ~80% of the usage limit: commit, update this file, stop.
- Sessions: 1) items 1, 2, 4  2) items 5, 6, 7, 12, 9/19  3) items 3, 8, 11, 10 + acceptance + MORNING.md refresh.
