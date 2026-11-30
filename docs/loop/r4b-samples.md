# r4b samples: `synthesis` («Штанга»), refinement b

Critic: cold read, no earlier scores used. Scored against Apple Fitness, Bevel, Strava, Opal, Flighty, Spotify Wrapped and Linear. A 9 means award-level and a 7 means competent.
Shots: `shots/loop/r4b-sheet.png` (contact sheet), with these opened at full size: home-nophoto-dark, set-dark, rest-dark, stats-dark, story-{dark,red,cream} (360 px), motion-strip-dark, motion-5-dark and motion-7-dark. Text contrast was sampled from the PNGs. Dim set rows are #878682 on #18181A (≈5:1), and the CTA is #D63B2D with white text (≈4.6:1). Both pass.

## 1. Sample × theme

| Sample | Theme | Aesthetics | Defects (10 = clean) | Gen-Z share | One-line reason |
|---|---|---|---|---|---|
| Home, no photo | dark | 8.7 | 8.0 | 6.5 | Three heroes stacked on top of each other («Ноги» at 64 px wide, a 140 px bar and «77,5» at 80 px) make a poster with no single focal point. Below the CTA it turns into a stock app: radio-button week discs, a lonely last-workout row and a dead band above the tab bar. |
| Home, no photo | light | 8.6 | 8.0 | 6.0 | The cream reads well. The week discs go muddier, and the flat grey plates look like cardboard rather than rubber. |
| Set (barbell) | dark | 9.1 | 8.5 | 6.5 | This is the best-crafted screen. It reads bar → number → steppers → log, the plate-glyph log rows are lovely, and the colour is disciplined. The form-field «кг / повторів» labels under the underlines and three equal grey footer pills keep it a tool rather than a moment. |
| Set (barbell) | light | 8.8 | 8.0 | 5.5 | The white sheet on cream barely separates (no tonal step at y≈480). The light theme feels like a print proof of the dark one. |
| Rest | dark | 8.9 | 8.0 | 7.5 | The bezel dial is a beautiful object. The ±15 buttons collide with the bezel, the numeral is a different type family from every other hero number, the CTA is the only grey primary in the flow, and ~90 px is dead under it. |
| Stats | dark | 8.8 | 8.0 | 7.5 | The plate-pin chart is now really plates, and the red PR plate is a great detail. The floating tooltip has no anchor, the PR card leads with a radio-button icon, and the lower half is a plain settings list. |
| PR story 9:16 | dark | 9.1 | 9.0 | 8.5 | The «80×3» wide numerals span the full width, the serif «Ноги не пропускаю.» gives it voice, and the plate chart ties into the brand. On dark it is still quiet in a feed. |
| PR story 9:16 | red | 9.3 | 9.0 | 9.0 | This is the thumb-stopper of the round. Black type and plates on vermilion look like a Wrapped card. The black plate wall is a touch heavy against the headline. |
| PR story 9:16 | cream | 9.0 | 9.0 | 8.0 | Editorial and clean, but it is the least likely of the three to stop a scroll. |
| Motion strip | dark | 8.6 | 7.0 | 8.0 | The plates sliding off the sleeve, the digit roll and the plate dropping into the PR chart are the right ideas. In frame 5 the hero bar disappears, and frame 7, the most important frame (the PR), is half empty. |

## 2. Overall

**Aesthetics: 8.9 / 10. Defects: 8.0 / 10. Gen-Z share: 7.3 / 10.**
Gate (≥ 9.5 each): home 8.7 ✗, set 9.1 ✗, rest 8.9 ✗, stats 8.8 ✗. The system (wide display numerals, plate glyphs, one red, serif voice line) is now coherent and correct. What is missing is the single image people remember.

### P0
None.

### P1 (block a win)
1. **The PR moment (motion frame 7) is the least composed screen in the app.** It shows a plain system-bold «Новий рекорд», a chart in the top 52%, and black from y≈450 to the bottom. The most shareable second of the product looks like a loading state.
   *Fix:* make the PR screen the red story card itself, full-bleed. The bg is `--accent`, «80×3» is in the wide display at 120 px spanning 16 → 377, and the PR plate drops onto the pin over 400 ms with an overshoot ease (`cubic-bezier(.3,1.5,.5,1)`) and a heavy haptic. Pin 2 buttons at the bottom safe area: «Похвалитися» (cream fill, black text) and «Далі» (text button). Drop the separate dark chart frame.
2. **In motion frame 5 the hero barbell vanishes.** A 130 px black hole (y 140–235) opens while M→S moves into row 1, so the screen loses its anchor mid-animation.
   *Fix:* use a shared-element morph instead of a fade. Scale a copy of the bar (FLIP) from the hero into the 28 px row glyph while the hero bar stays at 100% and only swaps its plates for set 2. Nothing should ever leave the hero slot empty.
3. **Home has no single focal point.** «Ноги» (wide, 64 px), the 140 px bar and «77,5» (80 px) all shout at the same volume, and nothing below the CTA earns the poster above it.
   *Fix:* «Ноги» stays the hero (it is the voice). Shrink the weight to a 40 px wide-display line under the bar: «77,5 кг · +2,5». Bleed the bar edge to edge at 96 px tall, centred on the gap between title and number. Use the freed ~90 px for the week (see P2.1).

### P2
1. **The week discs still read as radio buttons** (cream disc + black dot). The same icon is reused on the stats PR card. *Fix:* draw the week as one loaded bar, 7 sleeve slots. A done day is a cream plate (10 × 36, r 2) on the slot, today is an `--accent` 2 px outline plate, and a future day is a 1 px `--line-2` tick. Labels stay below. On stats, replace the disc with the red-faced plate glyph at 24 px.
2. **The home plate rendering differs from set and story.** Home shows grey bodies and white small plates with no red, while set and story use dark bodies and a red face for the new plate. *Fix:* use one `<Barbell>` component and one plate palette everywhere: body `--rubber`, small plates `--steel`, the newest plate `--accent`.
3. **The rest ±15 buttons collide with the bezel** (48 px circles at x 16–64 / 329–377 overlap the ring at y 390–435). *Fix:* move them into one row under the dial at y 470: `[−15]  Пропустити паузу  [+15]`. The pills are 44 px tall with the `--surface-2` fill, and the text link sits centred.
4. **The rest numeral uses a regular grotesk**, while «77,5», «80×3», «+15» and «80» all use the wide display. *Fix:* set «0:48» in the display family at weight 300, wdth 125, 104 px, with tabular figures. That keeps it thin, as on the dial, but in the house face.
5. **The rest CTA «Почати підхід» is grey** (the only grey primary in the flow) and floats with ~90 px dead below it. *Fix:* pin it to the bottom safe area (bottom 34 px). It is `--surface-2` while more than 10 s remain. At 10 s it crossfades to `--accent` in 200 ms, with a light haptic at 3/2/1.
6. **On set, the «кг» / «повторів» labels sit under the underlines** like form-field captions, and the two underlines differ (cream 2 px vs grey 1 px) without explaining that one is the focused field. *Fix:* drop the underlines. Put the unit inline as a 15/600 `--text-3` suffix baseline-aligned to the numeral («77,5 кг», «5 повт.»), and show focus as a 2 px `--accent` caret-bar under the active value only while it is being edited.
7. **On set, the footer is three equal grey pills** («Техніка / Замінити / Біль»), which adds visual weight right under the CTA. *Fix:* make them 3 text-icon buttons with no fill, 13/600 `--text-2`, and 44 px hit areas, with a 1 px `--line` divider above.
8. **On stats, the tooltip «26 жов · 70 × 5» floats** with no anchor, and the selected column is not marked. *Fix:* set the selected column to `--text` (cream) and add a 1 px `--line-2` leader from the pill to the column top. Default to selecting the PR column so the tooltip reads «23 лис · 80 × 3».
9. **The lower half of stats is a generic list** (tonnage row plus «Інші рекорди»). *Fix:* turn «Інші рекорди» into a horizontal row of 3 mini cards (120 × 96). Each has a lift glyph, the PR in the 28 px wide display and the date in 12 px. Move tonnage into the segmented control's «Обсяг» tab.
10. **Light theme: the set sheet does not separate from the cream page.** *Fix:* the sheet becomes `#FFFFFF` on `#F2EFE8` with a `0 -1px 0 rgba(0,0,0,.08)` top edge and a 12 px radius.
11. **Story red: the black plate wall is as heavy as the headline.** *Fix:* make the non-PR plates `rgba(0,0,0,.55)` and keep the PR plate cream at full opacity, so «80×3» stays the loudest element.
12. **The dead band above the home tab bar** (~45 px under «Ср · Тяга») looks unfinished. *Fix:* this space goes away with P1.3 and P2.1. If any space is left, put the last-workout row on the 8 px grid directly above the tab bar's hairline.

## 3. Verdict

**Not a winner.** Aesthetics are 8.9, below the 9.7 bar, and no gate screen reaches 9.5 (the best is set at 9.1). There are 3 open P1s.

## 4. What blocks 9.7, and the next step

**What blocks it:** the system is right, but every gate screen is still a very good template: kicker, big word, object, number, button, list. Only the red story card is something a 22-year-old would post, and it lives outside the app's main flow. A 9.7 needs (a) one signature moment inside the gate flow that is unmistakably Spotter, and (b) gate screens whose lower halves are as designed as their tops. Refinement b moved the score about +0.2 from r4. Under the plateau rule, more polishing of the same layouts will not close a 0.8 gap.

**Recommendation: fresh research for a signature moment, layered on this system** (keep the tokens, wide numerals, plate glyphs, serif voice line, one red and the «S.» mark). Do not do another style.
The kind of moment to research is **a physical "loading the bar" ritual that runs through the whole flow**: one bar object that the user loads over the week and over each session. Its payoff is a full-bleed vermilion PR takeover that is the story card. References to study: Spotify Wrapped's full-bleed colour slides, Duolingo's streak flame, Opal's gem and focus moments, the Apple Watch Activity ring close, the Bevel strain dial, Strava's segment-PR trophy, and Teenage Engineering-style hardware UI for the knurling and pin details.

Suggested moves, in this order:
1. **The PR takeover = the story card** (fixes P1.1). The screen flashes to `--accent`, the plate drops onto the pin with a haptic, the numerals roll in, «Ноги не пропускаю.» is typed on, and «Похвалитися» opens the share sheet with the 1080 × 1920 card already rendered. This alone should lift share-ability on set and stats.
2. **The home week as a loaded bar** (P1.3 + P2.1). Each done workout is a plate on a 7-slot bar, so the bar gets visibly heavier through the week, and a full week gets a «тиждень закрито» lock clamp in red. This replaces both the radio discs and the dead lower half, and gives home its own screenshot.
3. **One hero bar across the flow** (P1.2). Home bar → set bar → row glyph → rest dial (the bezel becomes a plate seen face-on, with the countdown arc as its rim) → PR plate. Shared-element morphs between them, never an empty hero slot.
4. **Lower halves as considered as the tops:** stats record cards (P2.9), set footer as text buttons (P2.7) and the rest controls row (P2.3/P2.5).
5. **Type unification:** every hero number in the wide display, including the rest timer (P2.4), with units inline (P2.6).
6. **Then re-shoot the 4 gate screens plus the PR takeover** (dark), and re-rate with a fresh critic. Do light only if the dark scores are ≥ 9.5.
