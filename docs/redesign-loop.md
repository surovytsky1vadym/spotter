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
## Design exploration (owner 2026-11-30): sample → rate → scale
Runs in round 2 (after the r1 defect fixes), and again whenever the aesthetics score rises < 0.3 over a round.
a. **Suggest**: the critic proposes 3–4 distinct visual directions (e.g. type scale/pairing, colour & accent use, surfaces/
   materials, imagery treatment, iconography, motion), each a short spec with tokens, grounded in docs/loop/references.md.
b. **Sample small**: a Sonnet builder renders each direction on the same 3 small samples only: Home hero + week card,
   workout set card, one list/settings screen (plus a logo variant per direction). Standalone pages in docs/loop/samples/<dir>/
   reusing app CSS tokens overridden per direction; shot at iPhone 15 dark DPR 1 (+ light once). The app itself is not changed.
c. **Rate**: a fresh critic scores every sample (aesthetics + defects, /10), side by side, picks the most beautiful, may
   suggest a hybrid; result in docs/loop/rN-samples.md. **A direction wins only at ≥ 9.7/10 aesthetics (owner rule).**
   Below that: refine the top 2 (or a hybrid) with the critic's notes, re-sample, re-rate; repeat until one reaches 9.7.
   Until then the app keeps its current design (defect fixes only).
d. **Scale**: the winner (≥ 9.7) becomes the design tokens/components (DESIGN.md updated), a builder rolls it out app-wide,
   then the normal loop (shoot → critic → fix) continues on the whole app.

## Gorgeous, not just correct (owner 2026-12-01)
- The goal is **correct AND gorgeous** (both, never one at the expense of the other).
- **Audience: young — Gen Z and millennials (≈18–35).** Judge against what they actually use and love (e.g. Strava, Bevel,
  Opal, Arc, BeReal, Spotify Wrapped, Nike Training Club, Duolingo moments): bold confident type, personality and humour
  in copy, playful but premium motion, shareable moments (story-ready 9:16 cards), dark-first, no corporate/clinical or
  "old gym" feel. Critic scores "would a 22-year-old screenshot this and post it?" per screen.
- The design must be **gorgeous**: screens people screenshot and share, App-Store-feature and Dribbble-top-shot level,
  not merely tidy and defect-free. Builders: treat every sample as a pitch to a top design director; push craft
  (light, depth, type, composition, micro-detail), never settle for "clean".
- **Critic is stricter every round**: score against the best apps in the world, not against earlier rounds; a 9 means
  "would win an award", a 7 means "competent". Every critique MUST end with concrete suggested directions/moves
  (what to try next and why), not only verdicts.
- **When nothing improves (plateau)**: before inventing yet another style, run a **synthesis step**: a fresh critic +
  art director review ALL samples and proven elements so far and answer (a) what to redo from scratch (layout grid,
  information architecture of a screen, navigation, hero concept, typography system, motion) and (b) the best
  combination of everything that worked (e.g. plates glyphs + editorial lists + score timer); build that combo as its
  own style. Only then, if it also plateaus, research a brand-new direction.

## Plateau rule + style branches (owner 2026-11-30)
- **Plateau** = score (either one) rises < 0.2 over 2 consecutive rounds, or the sample step gets 3 iterations without a
  9.7 winner. Then STOP polishing that path: do fresh research (new WebSearch/WebFetch on current award-winning apps,
  design systems, typography/colour trends, Dribbble/Mobbin-style references, any useful skills), append to
  docs/loop/references.md under «Round N learnings» (what failed and why), and try a genuinely different direction.
- **Each drastic redesign lives on its own branch** `exp/style-<slug>` (e.g. exp/style-editorial, exp/style-glass), branched
  from `exp/redesign-loop` (= current design + defect fixes, the shared base; defect fixes that apply to all styles go
  there first and are merged into each style branch). Never mix two styles on one branch; never delete a style branch.
- Keep `docs/loop/styles.md` on exp/redesign-loop: per style branch → slug, idea, latest aesthetics/defect scores,
  round count, status (active / plateaued / winner), key screenshots path. In the morning the owner picks a style;
  the gallery artifact shows every style side by side (same screens).
- **Carry over winners**: the critic flags any element of a previous/other style that scored highest for its screen or
  component (e.g. a set card, hero treatment, segmented control, icon). Record it in docs/loop/styles.md «Proven elements»
  (source branch, commit, score) and port it into a new style when it fits that style's language (re-skinned to its tokens,
  not pasted). The critic confirms the ported element still scores at least as high in its new context.

5. Repeat. At the end: `node tests/visual.mjs --write-pending`, before/after gallery artifact, draft PR, NEXT.md + MORNING.md update.

## Budget + models (owner 2026-12-01 morning, corrected)
- Budget: **one session limit**. Opus for hard work until ~50% of it, then a **checkpoint**: measure what is done
  (rounds, scores before/after, what each Opus agent built and how well), write it to docs/loop/checkpoint.md, then
  switch builders/critics to cheaper models (Sonnet; Haiku for mechanical sweeps) for the remaining ~50%.
- Usage % is not visible to the orchestrator: checkpoint when the owner says /usage ≈ 50%, or, failing that, after the
  plates r3b build + its rating (estimated ≈ 50%). At the session limit: commit, status to NEXT.md, stop.

## Token efficiency (owner 2026-12-01: keep Opus, get the most out of the limit)
- Opus only where taste matters: design builders, critics, synthesis. Everything mechanical goes to scripts/Sonnet/Haiku:
  shot sweeps, lint, tests, commits, ledgers, galleries (plain scripts, no agent).
- Critics see **contact sheets first**: tools/contact-sheet script makes one image per direction (all samples at 50%),
  full-res shots only for screens they flag. ≈3–4× fewer image tokens.
- Iterations shoot **gate screens dark only** (home, set, rest, stats); light + list + extras only for a likely winner.
- **Reuse the same Opus builder** across iterations of one style via SendMessage (warm 1h cache, no re-reading the repo);
  critics stay fresh (no anchoring) but get a tight file list.
- Builders self-check with scripts (contrast/overflow/targets) and look only at shots the script flags.
- No polishing of the old base design while a new style is being explored (it will be replaced); base gets P0s only.
- After 50%% (owner approved 2026-12-01): Opus only for the winning-style builder + critics; everything else scripts. Goal: "a million-dollar app".
