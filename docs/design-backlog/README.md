# Design backlog: best features and insights from the overnight redesign loop

Decision (owner, 2026-12-01): we keep the **current design** (branch `exp/redesign-loop`: photos, ember accent,
display type). It reads most like a real sports app with a pleasant interface. After all features ship, only this
design gets polished; the ideas below are the backlog for that polish. Port them **re-skinned into our tokens**,
never pasted in their original style.

Sources: 9 directions, 14 rated iterations (`docs/loop/`, ledger `docs/loop/styles.md`; live samples in
`app/loop-samples/`). Scores are aesthetics /10 from a strict LLM critic (relative, not absolute).

## Top features to port (ranked by value / effort)

### 1. Red PR takeover = the story card (9.4) ★ best feature of the night
Only on a real weight PR: a full-bleed red screen, the record plate drops onto its pin, «80×3» rolls in, a one-line
caption types on («Ноги не пропускаю.»), then «Похвалитися» (share) and «Далі». Reduced motion → a fade.
Already built and tested on `exp/style-synthesis` (commit e45de9e, finish.js + style-synthesis.css; S5/S6 pass);
the cheapest big win: port the behaviour onto our finish screen with our ember red.

![PR takeover in the app](img/rollout-synthesis-fin-pr-dark.jpg) ![PR screen sample](img/samples-r4c-pr-dark.jpg) ![Ritual strip](img/samples-r4c-ritual-strip-dark.jpg)

Motion reference: [pr-ritual.mp4](img/pr-ritual.mp4) (load the bar → ✓ → red wipe → plate drop → story).

### 2. Shareable 9:16 story cards (9.3)
Three colourways (dark, cream, full red) with the user's handle, record plate in red, one number, one line of copy.
Gen Z test: "would a 22-year-old post this?". The red one scored 9.0 share-ability; the rest of the app ~7.

![Story red](img/samples-r4c-story-red.jpg) ![Story cream](img/samples-r4b-story-cream.jpg) ![Story dark](img/samples-r4b-story-dark.jpg)

### 3. Plate maths on the set screen
«На кожну сторону 25 + 2,5 + 1,25»: the loaded bar drawn from the user's own plates (`platesPerSide()` in
app/js/domain/barbell.js). Decoration that is also a feature lifters need; no current tracker draws the weight.

![Set with bar + plate maths](img/samples-r4c-set-dark.jpg) ![Plates set](img/samples-r3b-set-dark.jpg)

### 4. Rest timer as a dial (instrument rest 9.2)
One big remaining-time number (not elapsed), a ring that empties, three clear groups: −15 / +15 / «Пропустити».
Critic warnings: no grey bezel, no "car tyre" ring in light mode, controls never touching the dial edge.

![Instrument rest](img/samples-r2b-instrument-rest-dark.jpg) ![Score thin timer](img/samples-r3-score-rest-dark.jpg)

### 5. Set table with 44px ✓ cells (instrument set 9.2)
Live row big (34–36px numbers), upcoming rows smaller in text-2, done rows with a calm tick, 44×44 tap targets,
unit captions under steppers, a sticky «Підхід N готово» button until all sets are logged.

![Instrument set](img/samples-r2b-instrument-set-dark.jpg) ![Atlas set list](img/samples-r3-atlas-set-dark.jpg)

### 6. Glyph family for non-barbell lifts
Dumbbell, machine pin-stack, bodyweight bar with rep ticks, mini dial for timed holds; M and S sizes.
Gives every exercise type a recognisable icon instead of a generic list row.

![Glyph family](img/samples-r3b-glyphs-dark.jpg)

### 7. Settings lists and toggles (editorial list 9.3)
Ruled list, serif section heads, a lede line under each, pill toggle in text colour (not accent), underline inputs.

![Editorial list](img/samples-r2c-list-light.jpg)

### 8. Home: one hero, week as 7 slots
One clear hero per screen (critic's most repeated complaint: 3 competing heroes). The week as a 7-slot strip with
two-letter day labels (avoid «П» for both Monday and Friday), today highlighted, done slots filled.

![Home synthesis](img/samples-r4c-home-nophoto-dark.jpg) ![Editorial hybrid home](img/samples-r2c-home-dark.jpg)

### 9. Stats as "plates on pins" + 12-week ridgeline
Weekly top sets drawn as real plates on pins (the PR plate red); or score's thin ridgeline for volume over 12 weeks.

![Stats wall](img/samples-r4b-stats-dark.jpg) ![Score ridgeline](img/samples-r3-score-stats-dark.jpg)

### 10. App icon «S.» with the plate dot (9.0–9.2)
Best mark of the night: a plate-dot «S.» that still reads at 20–29px (instrument's S read as "5" — avoid).

![Icon](img/samples-r3b-icon.jpg)

Poster's giant condensed type is worth keeping **only** for finish / record moments:
![Poster home](img/samples-r2-poster-home-dark.jpg)

## Insights (what the night taught us)

**Design**
- Our design's strength is real photography with a warm grade + display type + the set-table idea; no new direction
  beat that "athletic identity". New styles judged on no-photo screens lost exactly this strength.
- Every style plateaued near 9.0 as a "very good template": beauty on everyday screens (set, rest, lists, stats)
  needs a system idea, not a hero image. Award-level moments are rare and short (the PR takeover is ~6 s of the app).
- One accent per screen. Ember/red used for "now" only; done = neutral/cream tick, not green or mint.
- Kill glow, gloss, knurl textures and gradients on controls; flat materials read more premium.
- One font for all hero numbers, tabular digits everywhere numbers stack; watch Cyrillic glyph traps
  (Science Gothic caps «З» reads as «3»; Playfair italic «Т» reads as «Ґ»).
- Copy matters: «поїж білка» reads as "eat a squirrel"; Ukrainian day/exercise names everywhere (no "Leg Day");
  labels must say what the number is («52:14 хвилин» was wrong).
- Tap targets ≥44px, especially log ✓ circles (22–28px failed every time).
- Light mode needs its own design pass: white text on beige haze (1.5:1), CTA white-on-orange fails AA,
  rest ring looks like a tyre.
- Audience (Gen Z / millennials 18–35): bold confident type, personality in copy, playful but premium motion,
  shareable 9:16 moments, dark-first; avoid clinical/corporate/"old gym".

**Process**
- Fixing defects alone moved our design 5.7 → 7.0 aesthetics: polish has a high return on this base.
- Layout-lint now catches literal null/NaN, ellipsis truncation, sticky headers without material, overlapping
  controls, tap targets, toast shape, decimal separators, nav over text (8 rules added overnight).
- A strict critic is useful as a "try harder" engine but its absolute scores are noise (8.7 vs 9.0); the owner's eye
  and real Gen Z testers decide.
- Cheap loop: contact sheets for critics (≈2× cheaper), gate screens dark only, reuse one builder per style
  (warm cache), scripts for sweeps. An Opus builder iteration ≈ 5–10% of a session.

## Polish plan for our design (after the feature batches)
1. Port the PR takeover + story cards (1, 2).
2. Set screen: plate maths line, 44px ✓, live/upcoming hierarchy, sticky «Підхід N готово» (3, 5).
3. Rest timer dial (4).
4. Home: one hero, 7-slot week (8).
5. Glyphs for non-barbell lifts (6), settings list polish (7), stats wall (9), icon refresh (10).
6. Light-mode pass; then a critic round on the whole app with the Gen Z share test.
