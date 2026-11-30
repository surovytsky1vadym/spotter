# Overnight redesign loop (Batch 7), owner-approved 2026-11-30

Branch: `exp/redesign-loop` (from `batch-6b-planning-gym`). Never merge, never push main/a4, never move tags.
Stop condition (owner): fresh critic scores the WHOLE app ≥ 9.5/10 AND reports zero defects. No round cap.

## One round = one loop iteration
1. **Shoot** every screen × state into `shots/loop/rN/` (iPhone 15, DPR 1, dark; plus light and SE 375 for each screen once per round):
   every tab top + scrolled middle + scrolled bottom, every settings sub-screen (incl. weekdays, gym, split, equipment),
   calendar, plan editor + picker, quiz steps 1–8, welcome, plan build + reveal, check-in, workout (set card, rest timer,
   Техніка), finish, history detail + edit sheet, exercise detail, every sheet open, empty states (fresh user, no history),
   app icon / logo / splash. Script: `tests/loop-shots.mjs` (create in round 1 from critique-shots/critic-personas; keep it).
   Run `node tests/layout-lint.mjs` first and give its output to the critic.
2. **Critic** (fresh Opus agent each round, no previous scores shown, so no anchoring): role = senior, very well paid product/brand
   designer (Apple/Linear/Airbnb level) who nitpicks every pixel. Judges: overall look, composition, hierarchy, typography,
   spacing/padding consistency (equal insets, 4/8 grid, 16px gutter), alignment, rendering (blur, aliasing, image quality),
   detail polish, removal of unnecessary elements (declutter), legibility/contrast on every screen, consistency between
   screens/states, motion hints, logo/icon concept. Uses DESIGN.md + docs/critique-v2.md rubric + current guidance
   (Apple HIG 2025–26, premium fitness apps; round 1: web research, notes saved to docs/loop/references.md).
   Output `docs/loop/rN-critique.md`: score per screen, overall score, ranked defect list (screen, state, exact problem,
   exact fix), compact and reasoned. Score 9.5+ only allowed with zero defects.
   **Aesthetics score (separate, owner 2026-11-30):** beyond "no errors", is it beautiful? Per screen and overall /10:
   visual appeal and mood (premium, athletic, calm-confident), colour harmony and restraint, typographic beauty and rhythm,
   use of photography/imagery, depth/materials, whitespace and breathing room, delight/memorable moments (micro-interaction
   hints, hero moments), originality vs generic template look, "would this be featured on the App Store / Dribbble top shots".
   Per screen: the single change that would make it most beautiful. Stop condition needs BOTH scores ≥ 9.5 + zero defects.
3. **Builder** (Sonnet, one at a time) fixes the top defects (highest impact first, ~10–20 per round), self-reviews its shots.
   Rules: never weaken tests, A4 spec messages word for word, acceptance 22/22, lint PASS, unit + upgrade PASS,
   don't update baselines (pending only at the very end), no Claude attribution in commits.
4. **Orchestrator**: full `node tests/acceptance.mjs` (revert docs/test-results-partial.md), log the round in PROGRESS.md
   (`Loop rN: score X, top fixes …`), commit locally (NO git push overnight: the global ask rule on git push would stop the loop; push once in the morning).
5. Repeat. At the end: `node tests/visual.mjs --write-pending`, before/after gallery artifact, draft PR, NEXT.md + MORNING.md update.
