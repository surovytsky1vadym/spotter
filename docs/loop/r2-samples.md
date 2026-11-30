# Spotter loop r2: sample rating (fresh critic)

Inputs: 28 shots in `shots/loop/samples-r2/` (4 directions × home/set/list × dark/light + icon), the specs in `r2-critique.md` §3, and the current app (`shots/loop/r1-after/` 048 home, 129 set, 096/102 settings, `icons/icon-512.png`) for comparison. All values are at DPR 1 (390 pt wide).
The sample limits are not counted against a direction: the status bars are fake, the icons are hand-drawn, and the poster has no true cut-out. Defects that the sample itself introduced (missing rows, broken crops, contrast) are counted, because a builder would copy them.

Reference point: the current app scores **7.0 aesthetics / 6.3 defects** (r2 critique).

## 1. Per-sample scores

Aesth = aesthetics /10, Def = defects /10 (10 = flawless).

| Direction | Sample | Theme | Aesth | Def | Reason |
|---|---|---|---|---|---|
| editorial | home | dark | 9.0 | 8.0 | The most beautiful single frame in the set: the full-bleed mono photo with the 88px italic "Leg Day" over its edge is a real magazine cover. But the week is weak: 2px bars carry no family information, «П» appears twice (Mon and Fri), and the hero title is English. |
| editorial | home | light | 8.5 | 7.4 | The photo fades into the paper through a muddy grey-beige band right behind the title. The hard crop of the dark theme is lost, and the bottom of the photo reads dirty. |
| editorial | set | dark | 8.6 | 7.4 | The ruled table is elegant. But the numerals are Playfair italic with calligraphic 4/7 and 5 shapes, which are slow to read at arm's length. The ghost rows are 28px text-3 italics that shimmer. Only the live row has a ✓ target, so pending rows have none. |
| editorial | set | light | 8.5 | 7.4 | Same as dark. The text-3 italic numerals on cream fall to about 3:1, and the vermilion live rule (2px) is too thin to find at a glance. |
| editorial | list | dark | 8.8 | 8.0 | It is calm and literate: italic section titles, hairlines, no icon tiles. But the back control is a 12px "‹" with no label (under 44px), there is about 40px of dead space above the title, and the vermilion toggle breaks its own "vermilion = CTA + live only" rule. |
| editorial | list | light | 8.8 | 8.2 | The best light list of the four, with good paper warmth. It has the same back control and toggle issues, and the 10px chevrons are too faint. |
| aurora | home | dark | 8.1 | 7.0 | The 112/300 "5" collides with the status-bar zone and competes with "Leg Day", so there are two heroes. The Legs mesh grades the photo a muddy orange-brown. The three rings are an Apple Fitness clone, and the 7 day dots have no labels. |
| aurora | home | light | 6.6 | 5.2 | White "Leg Day", "5" and meta sit on a beige haze at about 1.5–2:1 contrast, which is a P0 legibility failure. The photo reads washed out, not "atmospheric". |
| aurora | set | dark | 8.8 | 7.6 | The glass strips on the warm mesh are lush, the 34/300 numerals are clean and big, and the rest accessory has the right anatomy. But "4 підходи" shows only working sets 1–3 (set 4 is missing), the warm-up label «Р» is cryptic, and the column heads are text-3 13px left-floating over centred values. |
| aurora | set | light | 7.5 | 6.8 | Grey glass on grey-beige gives a muddy, low-contrast field. The inactive numerals sit about 2.5:1. Only the white live row has clarity. |
| aurora | list | dark | 7.5 | 8.3 | Well built, but it is iOS Settings verbatim. The saturated rainbow tiles carry no meaning (Days is coral, Weekdays violet, Split amber), against the spec's "low-alpha family tint". The mint toggle adds a 4th hue. |
| aurora | list | light | 7.5 | 8.4 | Same template. The soft shadows are nice, but nothing about it says Spotter. |
| instrument | home | dark | 8.8 | 7.6 | It is cohesive, ownable and data-rich, and the pattern week strip is excellent. The defects: the dithered still leaves a 35px black dead strip on its right (a crop bug), there are about 10 mono-caps labels on one screen, the tab labels are mono 10px «ДІМ» (renamed and too small), the top-right «В · 02/03» is cryptic, and the recent rows are English caps. |
| instrument | home | light | 8.3 | 7.2 | The `#C8F03A` CTA on `#EDEEEA` has no edge (about 1.2:1 against the page). The today cell is a pale wash, the Volt «ПТ» label is unreadable, and the dither turns grey mush. |
| instrument | set | dark | 9.2 | 8.3 | The best set card of all, the current app included: a true grid, mono 32 numerals that read at arm's length, and a Volt live row with Volt digits. The defects: pending numerals are at full 32px size (loud), the display title at −0.04em makes the letters touch ("BACK SQUAT"), «ПОПЕРЕД.» is truncated, and the rest bar has no Пропустити. |
| instrument | set | light | 8.6 | 7.7 | The live numerals go olive `#5C7A00`, so "now" loses its punch. The CTA has the same edge problem as on home. |
| instrument | list | dark | 8.8 | 8.2 | The numbered section codes (01 ГРАФІК) are a strong idea, and the rows are clean. But the mono-caps values change user data ("GYM ZONE", and «УСЕ» truncates «Усе доступне»), «‹ НАЗАД» is 10px, and the square toggle is non-standard. |
| instrument | list | light | 8.6 | 8.0 | Same as dark. The Volt toggle on a light background has no edge. |
| poster | home | dark | 9.1 | 7.5 | The most arresting hero: the 180px condensed type on the Legs field. But the duotone photo meets the flat field in a hard vertical seam at x≈180, "G" and "Y" drop contrast where they cross the dark photo, and the meta is jammed 8px under "DAY". The week card is solid. |
| poster | home | light | 8.9 | 7.5 | The hero is identical, which is fine. The white week card is good. The same seam and contrast issues remain. |
| poster | set | dark | 8.3 | 6.6 | The 40px condensed numerals are excellent mid-set. But only working sets 1–2 of 4 are shown, with about 50px of dead gap. Three amber masses (live row, timer band, CTA) leave no hierarchy. «+15 · Пропустити» is one merged label for two actions, and the timer band ignores the 16px gutter. |
| poster | set | light | 8.1 | 6.6 | Same as dark. The amber ✓ on white is about 2:1. |
| poster | list | dark | 7.9 | 7.3 | It is loud for a utility screen. The 96px hyphenated title «НАЛАШ-ТУВАННЯ» and the 64px section heads sit 8px above the first row. «Зал і пауза» was cut to «ЗАЛ». The first two groups have no chevrons and the last has arrows. The coral toggle breaks the one-hue rule on a Legs (amber) day. |
| poster | list | light | 7.9 | 7.3 | Same as dark. |

Icons (brand):

| Direction | Score | Reason |
|---|---|---|
| editorial | 8.4 | It is refined and keeps the proven "spot" dot. But it reads as a magazine or fashion house, not training, and the hairline serifs will break at 29px (Spotlight) and 20px (Settings). |
| aurora | 7.2 | Two half-discs do not read as an S or as plates. The mesh corners go muddy brown, and the glass highlight sits on one disc only. |
| instrument | 7.8 | It is distinctive, but the pixel S reads as "5". The tile inside the tile is a double frame that wastes about 40% of the canvas, and the feel is dev-tool or crypto. |
| poster | 7.0 | The cropped «SPOT» reads as "POT" at 60px. The S is sliced by the edge (the iOS squircle mask will cut it further), and the dot floats off the T. |
| current app | 7.6 | It is warm and has the dot motif, but the orange gradient is generic. |

## 2. Per-direction overall

Brand = icon + wordmark + ownability. Mid-set = legibility at arm's length, one-hand reach, and the clarity of the "now" state. Scale = fitness for all ~60 screens (charts, sheets, quiz, library, calendar).

| Direction | Aesthetics | Defects | Brand/icon | Mid-set fit | Scalability | **Overall** |
|---|---|---|---|---|---|---|
| **instrument** | 8.7 | 7.8 | 7.8 | 9.2 | 9.0 | **8.5** |
| **editorial** | 8.7 | 7.7 | 8.4 | 7.0 | 8.0 | **8.2** |
| poster | 8.4 | 7.1 | 7.0 | 8.4 | 6.6 | **7.6** |
| aurora | 7.7 | 7.2 | 7.2 | 8.2 | 7.4 | **7.5** |

Notes:
- **instrument** scales the most easily: a grid, mono numerals and patterns cover charts, calendar, plate math and library at almost no extra effort. Its risks are coldness and caps overload.
- **editorial** has the highest taste ceiling and the best lists, but its serif-italic numerals fail mid-set. Its "no card fills" rule also needs a defined surface for sheets and inputs before it can scale.
- **poster** is a great hero but a poor system. 64–96px display type cannot run through 60 screens, and the per-family field fights the neutral screens.
- **aurora**'s light theme is broken, and its list is a template. The glass rest accessory is its one real contribution.

## 3. Ranking and verdict

1. instrument: 8.5 overall (8.7 aesthetics)
2. editorial: 8.2 overall (8.7 aesthetics), **the most beautiful direction** (editorial home dark is the single best frame, with poster home a close second)
3. poster: 7.6
4. aurora: 7.5

**No direction reaches 9.7.** The best aesthetics are 8.7. There is no winner, so the app keeps its current design and the top 2 are refined and re-sampled.

**Top 2: `instrument` and `editorial`.** Each brief below also ports specific elements from the others. A raw hybrid of Playfair italic and JetBrains Mono on one screen is not recommended: the two voices fight.

### Brief A: `instrument` → 9.7 ("instrument, warmed")
1. **Caps budget.** Allow at most one mono-caps kicker (JetBrains Mono 11/500, +0.06em) per block. Everything else is sentence-case Inter Tight. Tab labels are Inter Tight 11/500 sentence case, with the existing names (`Головна / Прогрес / Вправи / Профіль`). Mono is never below 11px and is used only for numbers and codes. List values keep the user's casing in Inter Tight 15 `text-2` (`Gym Zone`, `Усе доступне` in full). Numbers in values stay mono 15.
2. **Display.** Inter Tight 800 tracking goes from −0.04em to −0.02em. The hero size goes from 64 to 56 (line-height 0.92). The exercise title becomes 28/800 at −0.01em, sentence case («Присід зі штангою»), with no hyphen collisions.
3. **Hero image.** Fix the crop (`object-fit: cover`, 100% of a 4:3 frame, so no dead strip). Dither at 1 device pixel (DPR-aware) with Volt at 85% on `#0B0C0C`. The image may run 16:9 full panel width above the title instead of beside it.
4. **Light theme.** The CTA is fill `#C8F03A` with a 1px `rgba(11,12,12,.18)` border, ink text and height 56. Signal text becomes `#4A6400` (≥4.5:1). The today cell is a solid `#C8F03A` fill with an ink letter. The live row background is `rgba(200,240,58,.22)` and the live digits are ink `#0B0C0C` on it, not olive.
5. **Set card.** Live row numerals are mono 36/700 Volt. Pending rows are 28/500 `text-3`, and done rows are 28/500 `text-2` with a filled ✓. The column header «ПОПЕРЕД.» becomes «БУЛО». The ✓ cell is 44×44 with a 24px square. The rest bar gets anatomy from aurora: a ring (or the 4% step bar) + time mono 20 + `+15` cell 44 + «Пропустити» cell 44, each a separate target.
6. **Warmth.** Done ✓ and success go to mint `#5BE3A0` (no other hue). Surfaces move from `#131515` to `#141513` (a slightly warm graphite). Keep the 6% grid only on the hero panel.
7. **Navigation.** «‹ Назад» is Inter Tight 15/500 with a 44px hit area. The top-right «В · 02/03» becomes a 32px avatar circle (1px line border, initial in Inter Tight 13/600).
8. **Toggle.** Use a 51×31 track, radius 6, with a 27px ink knob. On, the track is Volt fill. Off, it is a 1px line track (light theme: 1px `rgba(11,12,12,.24)`).
9. **Icon.** Drop the inner tile. Draw a full-bleed pixel S on graphite with a stroke of 1 module = 1/9 canvas. Extend the top terminal left by one module so it cannot read as "5". Keep a 6% grid behind it. Test at 29 and 20px.

### Brief B: `editorial` → 9.7 ("editorial, athletic")
1. **Numerals.** Playfair is used only for the hero title, the exercise title and the screen titles. All data numerals become Onest 600 tabular lining: the live row 36 `text`, pending 28/500 `text-3`, done 28/500 `text-2` + mint ✓. Every row gets a ✓ target of 44×44 (a 28px ring, 1.5px `text-3` stroke when pending). The live-row rule goes from 2 to 3px vermilion, plus a row fill of `surface #171512` (light `#FBF8F3`).
2. **Week.** Replace the 2px bars with the proven split strip: 7 cells of 40×40, radius 6, a 0.5px line border. Done is a `text` fill with an ink ✓. Planned is a 1.5px stroke in the muted family ink (coral `#D9705F`, violet `#9C8AD6`, amber `#D9A441`). Today is a 1.5px vermilion ring. Weekday labels are two letters (`Пн Вт Ср Чт Пт Сб Нд`, Onest 12/600) to fix the «П/П» clash.
3. **Light hero.** Remove the gradient fade into paper. Use a hard 4:5 crop, warm-mono grade (levels 8–240, +6% grain), and let the title overlap the bottom edge at −40px in ink `#16130F`, so the part over the photo sits on a photo area kept below 30% luminance (grade the photo's bottom 25% darker, not paper-faded).
4. **Accent discipline.** The toggle "on" is a `text` track (`#EDE7DD` dark / `#16130F` light) with a background-coloured knob, not vermilion. Vermilion is left with exactly two jobs: the CTA and live.
5. **List header.** Back is a 44×44 hit area, a 22px chevron + «Назад» Onest 17/500. The nav-to-title gap goes to 8px. The title goes from 40 to 34 Playfair 800 italic. Section titles stay Playfair 22 italic with 24px above and 8px below. Chevrons are 13px `text-3` (`#77716A` dark, which already passes; light `#8E867B` → `#7A7268`).
6. **Surfaces for scale.** Define sheets as `surface-2 #201D19` (light `#FBF8F3` + the paper shadow) with radius 20 at the top and a 36×4 grabber. Inputs get a 1.5px `text-3` underline, and `text` on focus. Charts use the muted family inks on hairline grids. Without these rules, the "no fills" idea collapses on sheets and quizzes.
7. **Athletic energy.** Port the poster's crop discipline to the home hero only. "Leg Day" goes from 88 to 96px and is allowed to bleed 8px off the right edge. The kicker «Пт · День 3 з 3 · PPL» is sentence case (it is no longer caps-tracked).
8. **Icon.** Use Playfair Display 900 italic S at 62% of the canvas height and thicken the hairlines (or add a 1.5% stroke on the outline) so they survive 20px. The dot is 16% of the canvas, baseline-aligned. Also ship a light (ink on bone) and a mono variant.
9. **Copy.** The day names follow the app's locale decision. If they stay English ("Leg Day"), the Cyrillic must still be used in every other display string, which is already true. Check Playfair's Cyrillic italic «д/т/и» shapes at 34+.

Re-sample both with the same three screens plus the rest timer state and one chart (progress overview), because those are the screens where each direction is weakest.

## 4. Proven elements (carry over into whichever direction wins)

| Element | Source | Score there | Why |
|---|---|---|---|
| Spreadsheet set card: true grid, mono numerals, Volt live row with a 4px left bar | instrument set dark | 9.2 | Fastest read mid-set of every sample and the current app. Re-skin the numerals to the winner's tabular face. |
| Full-bleed photo hero with the display title overlapping the photo edge | editorial home dark | 9.0 | The most beautiful hero. One decision per screen. |
| Giant condensed type on a family field, for **moments only** (finish, PR, week complete) | poster home | 9.1 | Too loud for the system, perfect for celebration screens. |
| Rest-timer accessory anatomy: ring + time + `+15` + «Пропустити» as separate targets | aurora set + current 132 | 8.8 | Correct controls in a compact form. Poster's merged band is the counter-example. |
| Families as **patterns** (hatch / dots / solid / checker) on the week strip | instrument home | 8.8 | Colour-blind-safe and calm. Combine with muted family ink in the winner. |
| Numbered section codes in lists (`01 Графік`) | instrument list | 8.8 | Gives the utility screens identity without icon tiles. |
| Ruled settings list with no icon tiles and a lede paragraph under the title | editorial list | 8.8 | The calmest list. It answers the r2 critique's "generic iOS list" complaint. |
| Segmented 4-up stepper (−2,5 · +2,5 · −1 · +1) as one 44px bar | instrument / editorial set | 8.6+ | Better than the current app's 4 floating pills. |
| The "spot" dot as a brand constant | current icon, editorial, poster | n/a | Already ownable. Keep it in the winner's wordmark and icon. |
| Day hero composition, split week strip, rest-length 2×2 tiles (096), build loader, calendar list, destructive confirm sheets | current app (r2 critique §4) | 7.6–8.0 | Still valid. Re-skin; do not redesign their anatomy. |
| Do **not** carry: aurora's rings and rainbow icon tiles, the poster's 64px section heads, Playfair italic data numerals, the light-theme gradient fades into the background (editorial, aurora) | — | — | Each scored lowest in its row. |
