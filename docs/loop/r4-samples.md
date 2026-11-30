# r4 samples: `synthesis` («Штанга»)

Critic: cold read, scored against Apple Fitness, Bevel, Flighty, Linear, Strava. 9 means award-level and 7 means competent.
Shots: `shots/loop/samples-r4/` (contact sheets `r4-sheet-{dark,light}.png`, plus home, set, rest, stats, set-dumbbell, story and the motion strip opened at full size).

## 1. Sample × theme

| Sample | Theme | Aesthetics | Defects (10 = clean) | Gen-Z share | One-line reason |
|---|---|---|---|---|---|
| Home, no photo | dark | 8.6 | 8.0 | 7.0 | The «Ноги» title and flat bar make a strong poster top, but the bottom half is a stock list, «+2,5» floats 120 px from its number and the week discs look like radio buttons. |
| Home, no photo | light | 8.5 | 8.0 | 6.5 | The rubber plates read well on cream. Grey week discs go muddy and the CTA's bottom lip is more visible here. |
| Set (barbell) | dark | 8.9 | 8.0 | 6.5 | Best screen of the round. Its hierarchy reads as bar → number → steppers → log. Three reds, the CTA knurl that reads as corner noise, and the footer of bare text links keep it from 9+. |
| Set (barbell) | light | 8.7 | 8.0 | 6.0 | Same as dark. The white list sheet on cream loses its edge (no visible shadow step at y≈410). |
| Set (dumbbell) | dark | 8.6 | 7.5 | 6.0 | The family proof works. Fully red plates plus the gutter bar plus the CTA make four red masses, which breaks the one-red rule. |
| Rest | dark | 8.8 | 8.0 | 7.5 | The watch-bezel dial with a thin 300 «0:48» is the most beautiful object in the set. Upside-down rim text on the bottom half and four stacked control groups below it cost points. |
| Rest | light | 8.6 | 8.0 | 7.0 | The cream ring reads as a wall clock, not equipment. That fixes the tyre problem but loses the gym identity. |
| Stats | dark | 8.3 | 8.0 | 6.5 | The plate wall reads as a generic equaliser of rounded bricks with no pin or sleeve, so it is not plates. The cream segmented pill is the loudest thing on screen, and the rest is an Apple Health clone. |
| Stats | light | 8.2 | 8.0 | 6.0 | Same. The black segmented pill is even heavier. |
| Settings / list | dark + light | 8.5 | 8.5 | 3.0 | Clean and disciplined; the disc row on «Диски» is a nice touch. Nobody shares a settings screen, and that is fine. |
| Glyphs sheet | dark + light | 8.0 | 8.0 | n/a | The barbell and dumbbell are excellent. The pin stack is a black box with a red line, and bodyweight «TTT» reads as a comb or table. |
| Icon + sizes | dark + light | 9.1 | 9.0 | 8.0 | The serif «S.» with the red dot is ownable and survives 29 px. This is the strongest brand asset in the project. |
| PR story 9:16 | dark | 8.3 | 7.5 | 7.5 | The serif «Ноги не пропускаю.» is the best line in the app. The right ~40% beside «80 × 3» is dead space, the grey bricks on #0F0F10 are low contrast, the PR plate is cream instead of red, and «65 … 80» sits on a time axis. |
| PR story 9:16 | light (cream) | 8.4 | 7.5 | 7.0 | Cleaner than dark, but cream on cream is quieter in a feed. There is no colour moment to stop the thumb. |
| Motion strip | dark + light | 8.4 | 7.5 | 7.0 | Plates from the sleeve plus the digit roll is the right idea. Frame 4 «✓ натиснуто» is visually identical to frame 3 (no press state), and in frame 5 the S glyph overlaps the «Розм. 50 × 5» row glyph. It is a still strip, not a 3 s video. |

## 2. Overall

**Aesthetics: 8.7 / 10. Defects: 8.0 / 10. Gen-Z share: 7.0 / 10.**
Gate (≥ 9.5 each): home 8.6 ✗, set 8.9 ✗, rest 8.8 ✗, stats 8.3 ✗. **This round scores below the prior best (9.0).** Flattening fixed the clip-art problem but also removed the drama, so the direction now reads as tasteful and quiet rather than iconic.

### P0
None.

### P1 (blocks winning)
1. **No screen has a signature moment worth posting.** Every gate screen is a well-set template: kicker, big word, object, number, button, list. No single frame makes a 22-year-old reach for the screenshot button. *Fix:* see brief steps 1–3 (bleed the hero bar, real plate wall, colour story card).
2. **The stats plate wall is not plates.** 28 × 8 px rounded bricks with no pin or sleeve make a stock stacked-bar chart, and this is the brand's one data metaphor. *Fix:* draw each column as a loading pin: a 2 px `--line-2` vertical pin from the baseline that protrudes 8 px above the top plate, with plates 30 × 7 px, radius 2, 2 px gaps and fill `--steel` (dark) / `--rubber` (light). The PR plate is `--accent` at 30 × 9 px. Wall height 200 px (y 250–450), with the baseline label «60» moved to the right gutter at 11/500 `--text-3`.
3. **The story card composition is unfinished.** «80 × 3» fills only 60% of the width and the bricks are near-invisible. *Fix:* «80×3» at 240 px (@1x 80) / 800 / wdth 150, letterspacing −2%, spanning 48 → 1032 px. Plate wall bricks go to `#3A3A3F` with a 1 px `rgba(255,255,255,.16)` top edge, and the PR plate is `--accent`. Replace «65 … 80» under the axis with «жовтень → листопад» only and put «65» / «80» as y labels at the column ends.

### P2
1. **Red count on set.** Live increment, gutter bar and CTA make 3 reds; the dumbbell screen has 4. *Fix:* change the gutter bar to 3 px `--text`. On dumbbells only the outer 6 px plate face is `--accent`; the plate body stays `--rubber`.
2. **CTA knurl reads as corner moiré.** *Fix:* remove it, or make it uniform straight 20 px bands at 4% across the whole button. Do not fade it at the corners.
3. **Home CTA has a darker 3 px bottom lip**, which contradicts "flat". *Fix:* `box-shadow: none`, fill `#D63B2D` only.
4. **CTA press state is missing** (motion frame 4 = frame 3). *Fix:* on press, `transform: scale(.97)` and fill `#B8301F` for 90 ms, then a spring back (400/30) with `vibrate(8)`.
5. **Set header progress.** Set shows 5 grey segments with no current one, while rest shows segment 1 lit. *Fix:* current segment = 24 × 3 px `--text`, done = `--text-2`, pending = `--line-2`, identical on every workout screen.
6. **Rest rim lettering is upside down** on the bottom half («ТАУQS ХЭАВ»). *Fix:* letter only the top 180° arc («ПАУЗА · BACK SQUAT · ПІДХІД 1»), and put ticks only on the bottom arc. Alternatively, flip the bottom path so it reads left-to-right.
7. **The selected rest chip «Саме те» is cream-filled**, which makes it the second-brightest mass after «0:48». *Fix:* use `--surface-2` fill + 1.5 px `--text` border + `--text` label; unselected chips use 1 px `--line-2`.
8. **Home «+2,5 від минулого разу» floats at the right edge**, 120 px from «77,5 кг». *Fix:* place it directly after «кг» with a 12 px gap, baseline-aligned, 15/500 `--text-2`, or as a pill under the number (`--surface-2`, 28 px, radius 999).
9. **Week discs look like radio buttons** (white disc with a dark hub). *Fix:* done = 28 px solid `--text` disc with a 6 px `--bg` centre hole (a plate, not a button); planned = 1 px `--line-2`; today = 2 px `--text` ring with the day label in 600.
10. **«Сьогодні · 3/3» reads as "done 3 of 3".** *Fix:* change the copy to «Сьогодні · 3-тє з 3 цього тижня» or «Тренування 3 з 3».
11. **Set footer «Техніка · Замінити · Біль»** is bare text 40 px above the home indicator, with no affordance. *Fix:* use three 44 px ghost buttons (`--surface`, radius 14, 13/500, icon 16 + label), or move them into a «⋯» in the header.
12. **The light set sheet loses its edge on cream.** *Fix:* in light, the sheet gets `0 -1px 0 var(--line), 0 -8px 24px rgba(0,0,0,.05)`.
13. **The serif appears in the story tagline**, against the spec ("serif only in icon and wordmark"). *Fix:* keep it, because it is the best element, and **amend the spec** so the serif also covers share-card taglines (max 1 per card).
14. **Pin-stack and bodyweight glyphs are weak.** *Fix:* the pin stack is 12 slats × 2 px with 1 px gaps on a 2 px `--line-2` rail and no box; the bodyweight glyph is a 2 px bar + 3 ticks of 12 / 20 / 12 px (descending dots, not a comb).
15. **M → S morph frame 5** shows the flying glyph overlapping row 2's glyph. *Fix:* the target row glyph is `opacity:0` until the flight lands (260 ms), and the flight path is clipped to the sheet.

## 3. Verdict

**Not a winner.** 8.7 aesthetics with 3 P1s, and all four gate screens fall short of 9.5 (set is the best at 8.9). The direction is correct, coherent and well-built, and the flat material system, type pairing and icon are keepers. But it has traded the r3 drama for politeness and currently scores **below** the 9.0 reference.

## 4. Refinement brief (same builder), in order

1. **Hero bar bleeds (home and set).** The bar runs from x = −24 to 414, so the sleeves cut off at both screen edges. Plates scale ×1.25 (rubber 25 kg = 22 × 140 px on home, 16 × 104 on set). On home, the bar sits at y 236–396 and «77,5» becomes the 72 px display numeral (Science Gothic 700 wdth 140) directly under the bar at y 412, with «кг» 17/600 `--text-2`, replacing the 34 px line. This is the poster moment.
2. **Real plate wall on stats** (P1-2 values). Make it the screen's hero: 200 px tall, columns 30 px, gap 14, current-week column labels in `--text` 600. Add scrubbing: on touch, a column lifts 4 px and shows «12 лис · 75 × 5» in a 28 px `--surface-2` pill.
3. **Story card v2, three colourways.** (a) Dark as fixed in P1-3. (b) **Red**: full-bleed `#D63B2D`, all type `#141416`, plates `#141416` with the PR plate `#F2F1EE`. This is the one a 22-year-old posts. (c) Cream. Add the user's handle «@vadym» 13/600 bottom-left above the stats line and keep «S.» bottom-right. Swap the tagline by context («Ноги не пропускаю.» / «Жим не жаліє.» / «Спина рівна.»).
4. **One red per viewport, strictly** (P2-1). On set, red = live plate + CTA only.
5. **Kill the knurl and the CTA lip** (P2-2, P2-3), and add the press state (P2-4).
6. **Calm the rest bottom stack.** Move −15 / +15 into two 48 px round `--surface-2` buttons at the dial's 8 and 4 o'clock (y ≈ 400). «Пропустити» becomes a 15/500 text button under «Минуло 1:12 · пауза 2:00». Chips per P2-7. That leaves 3 groups instead of 4.
7. **Week row as plates** (P2-9) plus one personality line on home under the week: «Ще одне — і тиждень закрито» 15/500 `--text-2`.
8. **Fix the segmented control weight on stats.** Selected = `--surface-2` + `--text` 600, track = `--surface`, no cream or black fill.
9. **Motion deliverable as a 3 s MP4 / GIF**, not a still strip. Required beats are the plate slide (220 ms), collar overshoot 2 px, digit roll, ✓ press (P2-4), M → S landing (P2-15), and **a PR beat**: on a record, the red PR plate drops onto the stats wall from 24 px above with a 2 px bounce, then the story card slides up.
10. **Clean up the rest** of the P2 list (header segments, rim text, copy, footer, light sheet edge, glyphs).

**Can it realistically reach 9.7?** Probably not through refinement alone. Steps 1–9 should take it to **≈ 9.2–9.3** (set and rest to ~9.4, home ~9.3, stats ~9.2). The material and type system have a ceiling of "beautifully correct". Reaching 9.7 needs one owned, iconic moment (a Spotify-Wrapped / Strava-map equivalent), and that is a concept, not a polish. Recommendation: run **one** refinement iteration with this brief. If the gate is still < 9.5, trigger loop rule 7 (fresh research on motion-led and share-led moments: Strava Year in Sport, Bevel, Ladder, NRC achievements, Duolingo streaks) and graft the resulting moment onto this system, which is worth keeping as the base.
