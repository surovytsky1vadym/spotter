# r4c samples: plates + loading ritual + red PR takeover (fresh critic)

Viewed: r4c-sheet.png, then full resolution: home-nophoto-dark, set-dark, set-light, rest-dark, stats-dark, pr-dark, ritual-strip-dark and ritual-7-dark.
Benchmark: best-in-class (Strava, Bevel, Opal, Spotify Wrapped, NTC). 9 = would win an award, 7 = competent.

## 1. Scores per sample × theme

| Sample | Theme | Aesthetics | Defects (10 = none) | Gen-Z share | One-line reason |
|---|---|---|---|---|---|
| Home | dark | 8.9 | 8.6 | 7.5 | Strong poster top half and the week-as-bar is original. «Ноги», the bar and «77,5» still compete, and the lower half is a plain list. |
| Home | light | 8.7 | 8.6 | 6.5 | Cream works, but the grey plates go flat on cream and the bar loses its weight. |
| Set | dark | 8.9 | 8.8 | 7.0 | The best-crafted utility screen (plate maths, rolled numerals, glyph rows). The steppers and list are still template-grade. |
| Set | light | 8.7 | 8.7 | 6.0 | The sheet separates now. The 4 grey stepper pills look like a form on cream. |
| Rest | dark | 8.2 | 7.6 | 5.5 | A mid-grey watch bezel with low-contrast curved text, a grey CTA that repeats the timer, and a dead band. It is the weakest screen and fails the gate by the widest margin. |
| Stats | dark | 8.8 | 8.2 | 7.5 | The plate-stack chart with the cream/red PR column is ownable. The record cards are cramped («110×3» hits the edge), the share is said twice and the title uses another typeface. |
| PR takeover | dark (red) | 9.4 | 8.8 | 9.3 | The full-bleed vermilion with the 120 px «80×3» is the single postable moment. The middle (caption plus chart) is busy, with four type voices. |
| Story card 9:16 | red | 9.3 | 9.0 | 9.4 | A real Wrapped-grade card. The plate wall still carries too much ink against the headline. |
| Ritual (motion, 9 frames) | dark | 9.0 | 8.0 | 9.0 | Load bar → roll numerals → ✓ → red takeover is a true signature. Frame 7's flat hard-edged red disc looks like a rendering bug, not a reveal. |

**Overall: aesthetics 9.0, defects 8.5, Gen-Z share-ability 7.6.**
Gate screens: home 8.9, set 8.9, rest 8.2, stats 8.8. **None is ≥ 9.5.**

## 2. Defects with exact fixes

There are no P0s.

### P1 (block a win)
1. **The rest screen is off-system and muddy.** The 330 px bezel is a mid-grey (≈#3A3A3E) watch skeuomorph. The curved «ПАУЗА · BACK SQUAT · ПІДХІД 2» is ≈2:1 contrast and runs into the start of the red arc. The CTA «Почати підхід» is grey and repeats «до кінця 0:48». There is a ≈70 px dead band above the CTA.
   *Fix:* draw the dial as a plate seen face-on. The body is `--rubber` (#161616) with a 1 px `--line-2` inner rim and a 4 px `--accent` remaining arc from 12 o'clock, and there are 12 ticks only. Delete the curved text, or keep a single 11/600 `--text-3` label at 6 o'clock. Drop «до кінця 0:48». Pin the CTA to the bottom safe area: `--surface-2` while more than 10 s remain, crossfading to `--accent` at 10 s. Move the «Як пішов підхід?» block and the «Далі» row down so they sit 24 px above the CTA, with no dead band.
2. **Stats record cards overflow.** «110×3» runs to ≈4 px from the card's right edge, while the inner left padding is 12 px. On SE 375 it will clip.
   *Fix:* use 12 px inner padding on all sides. Set the numeral at 24 px wide display with `font-size: min(24px, 7cqi)` (container query), or make the row a horizontal scroller of 132 px cards with a 16 px peek.
3. **Home still has three equal shouts** («Ноги» 64 px, the 100 px bar, «77,5» 44 px), so the eye ping-pongs and nothing leads.
   *Fix:* «Ноги» stays the hero. Make «77,5 кг · +2,5» one 28 px line (numeral wide 28, the rest 15/600 `--text-2`) placed directly under the bar. The bar bleeds at 88 px. Spend the saved ≈40 px as air above «Тиждень на штанзі».

### P2
1. **Ritual frame 7 red wave:** a flat circle offset from the CTA covers the rows and clips «Біль».
   *Fix:* morph the CTA itself (FLIP). Its rect scales to full screen with radius 14 → 0 over 320 ms, `cubic-bezier(.7,0,.2,1)`. There is no free-floating disc.
2. **Ritual frame 6:** while the copy lands, row 3's glyph thins to an empty bar, then vanishes in frame 7.
   *Fix:* keep the row-3 glyph at full opacity, and fade the copy *into* it, never replace it.
3. **The stats title «Прогрес» is grotesk bold**, while Home uses the wide display.
   *Fix:* set every tab title in the wide display at 32 px, tracking 0.
4. **Stats says the PR twice** (tooltip «23 лис · 80 × 3» plus the «Новий рекорд · 23 лис 80 кг × 3» card).
   *Fix:* delete the tooltip's default state (show it only on scrub), and keep the card with «Похвалитися».
5. **The stats axis label «60» is orphaned** at the right baseline (the data minimum is 65).
   *Fix:* delete it, and label only the first and last columns (65 / 80), as the PR card does.
6. **PR takeover middle:** «кг × повтори ·» reads like a chart legend.
   *Fix:* change the copy to «на 2,5 кг більше, ніж будь-коли». Set the non-PR plates to `rgba(0,0,0,.35)`, cap the chart at 88 px tall, and drop the «жовтень → листопад» caption (the dates are on the card header).
7. **The story card plate wall is as heavy as «80×3».**
   *Fix:* use the same `rgba(0,0,0,.35)` for the non-PR plates, and keep the cream PR plate at 100%.
8. **The PR status bar is missing its Wi-Fi glyph** (signal and battery only), unlike every other screen.
   *Fix:* render the same status-bar component with `color: #111`.
9. **The rest «Як пішов підхід?» selected chip is outline only** («Саме те»), so it is weak at a glance.
   *Fix:* make the selected state a cream fill with black 15/600 text. The unselected chips get a 1 px `--line-2` border.
10. **The header workout clock reads 18:42 on both set and rest**, so elapsed time does not advance between states.
    *Fix:* drive it from the same elapsed source (rest ≈ 20:10).
11. **The set and rest steppers are 4 identical grey pills**, which is a generic form feel.
    *Fix:* use 2 segmented pairs (`[−2,5 | +2,5]`, `[−1 | +1]`), each one `--surface-2` capsule with a 1 px divider, 44 px tall.
12. **Home light: the grey plates go flat on cream.**
    *Fix:* in light mode, plates use `--rubber` #1A1A1A bodies with a `--steel` #8E8E93 rim, and the newest plate is `--accent`.
13. **The home avatar «В»** is a generic grey circle.
    *Fix:* use a 32 px circle with the user's plate count as a 1 px ring progress in `--accent`, or drop it into the Профіль tab.

## 3. Verdict

**Not a winner.** Aesthetics are 9.0, short of 9.7. There are 3 open P1s, and no gate screen reaches 9.5 (best: home and set at 8.9; rest is at 8.2).
**What blocks 9.7:** the red PR takeover and the ritual are genuinely award-calibre, but they are about 6 seconds of the app. The four gate screens are still a well-made template (kicker, big word, object, number, pills, list) with lower halves that are listy and an off-system rest screen. Lifting the gates to 9.5 or more needs rest rebuilt in the plate language, home given one clear lead, and the bottom halves of set and stats designed as carefully as their tops.

## 4. Rollout decision

**Roll it out app-wide now as the best available direction, flagged "below the 9.7 bar, owner exception".** It should not stay a sample. The system (tokens, wide numerals, plate glyphs as a data language, one red, the serif voice line and the «S.» mark) is coherent, ownable and clearly ahead of a generic fitness template. The PR ritual is the product's signature. The remaining gaps are fixable in place and none of them needs a new style. Fix P1.1 and P1.2 *during* the rollout, not after it.

Remaining gaps at rollout: the rest screen is off-system, home hierarchy, listy lower halves, generic stepper pills, the light theme is under-tuned, and the frame-7 wave.

### Top 10 rollout fixes (ranked)
1. Rebuild the rest dial as a face-on plate, with the CTA pinned and turning `--accent` at 10 s and the dead band removed (P1.1).
2. Make stats record cards overflow-proof (12 px padding plus container-sized numerals, or a scroller), verified on SE 375 (P1.2).
3. Give home one lead: «Ноги» hero, a 28 px weight line under the bar, and air above the week (P1.3).
4. Turn every tab title and hero number into the wide display: «Прогрес», «Вправи», «Профіль» at 32 px (P2.3).
5. Make the ritual reveal a CTA → full-screen FLIP morph, and keep the row-3 glyph steady (P2.1, P2.2).
6. Lighten the PR and story middles: no legend caption, non-PR plates at 35% ink, the chart at 88 px (P2.6, P2.7).
7. Replace stepper pills with segmented pairs everywhere (set, rest, plan editor) (P2.11).
8. Light theme pass: rubber plate bodies, a white sheet on cream, and the steel rim token (P2.12).
9. Stats de-duplication: tooltip on scrub only, end-point axis labels, one share entry (P2.4, P2.5).
10. Consistency sweep: one status-bar component (Wi-Fi on red), a live elapsed clock, a filled selected chip, and the avatar (P2.8–P2.10, P2.13).
