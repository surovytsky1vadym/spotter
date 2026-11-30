# Spotter loop r2: critique (fresh critic, shots `shots/loop/r1-after/`)

Scope: all 156 dark iPhone 15 shots (top / mid / bottom), then a second pass over the 48 light and 48 SE shots, plus `icons/`. Pixel values are at DPR 1 (393 pt wide). File paths are relative to `app/`.

## 0. Verdict

| | Overall | Rule check |
|---|---|---|
| **Defect score** | **6.3 / 10** | 1 P0, 27 P1, 34 P2. A score of 9.5 or more is impossible while any of these remain. |
| **Aesthetics score** | **7.0 / 10** | A confident dark athletic mood, with excellent hero moments (day hero card, welcome, build loader). The utility screens (settings, library, profile, equipment) are generic and over-orange, so it is not App-Store-feature worthy yet. |

Per screen group:

| Group (shots) | Defects | Aesthetics | The single change that makes it most beautiful |
|---|---|---|---|
| Onboarding: welcome, privacy, restore, install (001–009) | 7.6 | 8.0 | A stronger bottom scrim (0→80% `#0A0A0B` over the lower 55%) so kicker, body and consent sit on one calm dark field, not on busy photo highlights. |
| Quiz 1–8 (010–026) | 6.9 | 7.1 | Replace the "everything orange" selected state with a neutral selected state (surface-3 + 1.5px `--text` ring + small ember check). Equipment then reads as a calm grid, not a warning screen. |
| Build + reveal (027–030) | 8.0 | 7.8 | The reveal carousel: put a real 0→85% scrim under the exercise list and drop the 20px mini muscle icons. The photo then breathes, and the list reads as typography. |
| Home (031–033, 048–050, 154–156) | 6.8 | 7.6 | Kill the accent clutter: neutral avatar, white "Календар" link, no glow behind Train. The PUSH DAY hero then becomes the only hot thing on screen. |
| Check-in + preview (042–044, 118–128) | 6.9 | 7.0 | Preview thumbnails: replace the amber leg cut-outs with real square stills (graded mono + family tint). |
| Active workout + sheets (129–149) | 4.4 | 6.8 | Calm the set card: one ember state (the live row) and neutral done rows with a mint check. Today the active, done and next rows each have an ember outline. |
| Finish (150–153) | 7.8 | 7.3 | Replace the yellow "gold bars" barbell with the rendered bumper-plate barbell in family colour on a soft floor shadow, plus a stats row with count-up under 12,6 т. |
| Progress + history (034–035, 051–064) | 6.7 | 7.0 | Make the weekly volume chart the hero: 8 bars at text-3/40%, the current week in ember with its value label, and week labels under it. |
| Library + exercise detail (036–038, 065–079) | 6.4 | 6.1 | Thumbnails. A text-only list of 121 rows with a red dot on each is the least premium surface in the app. |
| Profile, settings, calendar, plan edit (039–041, 080–117) | 6.7 | 6.3 | Remove the 64px dead band above every settings large title and make every list row one recipe (44px icon tile neutral, 17/600 title, value text-2, chevron). |
| Brand / app icon (icons/) | 8.0 | 6.8 | Enlarge the glyph to about 62% of the canvas width and optically centre it. Make the bar cut thinner (about 5% of the height) so the S still reads as one letter at 29pt and 32px. |

## 1. Ranked defect table

Here "ember" means `--accent #FF5A1F` and its gradient. The prefix L- means a light shot and SE- means a 375-wide SE shot.

| # | Sev | Screen · state · file | Exact problem | Exact fix |
|---|---|---|---|---|
| 1 | **P0** | Workout · last-all-logged (147–149, L-046, SE-046) · `css/workout.css:210` + `css/system.css:131` | The toast «Остання вправа готова» renders as a 196×443px vertical stadium covering the set table. Cause: system.css sets `bottom: calc(safe-b + 96px)` and workout.css adds `top: calc(safe-t + 120px)`, so the pill stretches between the two. | In workout.css:210 add `bottom: auto` (or delete the override and keep the bottom position above the CTA). Add `height: auto; max-height: 64px` to `.toast` as a guard. |
| 2 | P1 | Exercise detail · catalog-no-video (077, L-024, SE-024) · `js/views/exercise-info.js`, `css/library.css` | The back chevron (ember, about 20×20 at x16 y14) is drawn over the cap height of the "M" in MACHINE INCLINE PRESS. The title has no top inset. | Reserve the nav row (`safe-t + 44px`) before the title, or give no-video exercises the same 360px family-gradient body-map hero as the with-video variant. |
| 3 | P1 | Every compact header in the scrolled state (009, 015, 019, 026, 032, 033, 037, 046, 047, 049, 050, 075, 078, 081, 086, 087, 092) · `css/system.css:152` (`.tab-compact::before`) | Content glyphs read through the bar crisp, at about 10–15% luminance (for example "Incline D…ss 4×10" behind «Сьогодні», "PULL DAY" behind it in 050). No blur is visible, so the bar is effectively translucent. This breaks the r1 rule that content never reads through. | Give `::before` a solid `background: var(--bg)` (100%), plus `backdrop-filter` only where it is honoured. Keep the 0.5px `--line-2` hairline. |
| 4 | P1 | Large-title collapse mid-state: install-mid (008), quiz4-mid (015), quiz6-mid (019), quiz8-mid/bottom (024–025), preview-mid (126), video sheet scrolled (138), picker sheet bottom (115), muscle sheet bottom (069) | The large title or sheet header is cut in half at y=0 with no bar behind it. In 126 the stats "5 / 0 / ~50" are sliced. In 069 and 138 the close button is clipped to a sliver. | On quiz screens, sheets and preview: a sticky 44px bar (back/close + compact title) with a 24px scroll-edge fade mask. Sheet header (grabber, title, ×) stays sticky. |
| 5 | P1 | Settings days / rest · selected (L-026, L-033) · `css/system.css` `.on` | In light mode the selected tile's label («дні», «Більшість вправ») is `#FFFFFF` on `#FFE6DA`, about 1.2:1, so it is invisible. | `.on` label colour `var(--text-2)` in light, with the numeral in `#E54A10`. |
| 6 | P1 | Settings location · light (L-031) · `css/profile.css:59–62` | The selected card «У залі» has lost its title. Only the subtitle is shown. Dark shows it. | Force `.b-loc-card` title `color:#fff` in both themes (it sits on a photo) and check that the `.on` rule does not recolour it. |
| 7 | P1 | Profile · fresh (039, L-017, SE-017) · `css/profile.css` achievements | Locked medals are `#262628` discs on a `#1C1C1F` card (about 1.1:1). The labels are text-3. In light they are white on white, so the row reads as broken. | Locked = 1.5px dashed `--line-2` ring, glyph in text-3, labels in text-2. Unlocked = the current ember plates. |
| 8 | P1 | Workout set card (129, 132, 144, L-044, SE-044) · `js/views/workout.js` | Mixed decimal separators: warm-up «47.5», «42.5» next to working «67,5». | Format every weight with `Intl.NumberFormat('uk-UA',{maximumFractionDigits:2})`. |
| 9 | P1 | Workout set card (129–146) · `css/workout.css` | Targets under 44px: −2,5 / +2,5 / −1 / +1 chips are 36×32. «Замінити» / «Пропустити» are 36 tall. Header × and list buttons are 36. The plate glyph inside the kg field is about 16×16. | Chips 44×44 (pill). Action pills 44. Header buttons 44 (keep a 36 visual inside a 44 hit area). Make the plate glyph a 44px trailing hit area or move it to the «КГ» column header. |
| 10 | P1 | Workout set card · SE (SE-044) | «67,5» touches the plate glyph (0px gap) in an 86px field. | On ≤375 widths, drop the in-field glyph (see #9) or set the display numerals to 26px. |
| 11 | P1 | Quiz4 / settings equipment (014–016, 088–090, L-006, L-029) · `css/system.css:26` (`--sel-*`) | A "wall of orange": 6 selected cards × (2px ember ring + 14% ember fill + solid ember check + ember icon tile) means 24 ember marks in one viewport. The fill mixes to a muddy `#3A2219`. | Selected = `--surface-3` fill + 1.5px `--text` ring at 70% + an ember 22px check only. Icon tiles neutral (`--surface-2`, glyph text-2). |
| 12 | P1 | Home (031, 048), Profile (039, 080), Progress (051) · `css/components.css:209,215`, `css/profile.css:6,84` | Accent overuse and coloured glows, against the r1 rule "no coloured glows". Home has 5 ember items in the first viewport (avatar gradient, CTA, Train with a 45% glow, «Календар», chip dot). The profile card has an ember radial wash and an ember goal pill. The progress hero has an ember radial at its top-right. | Avatar `--surface-3` + text initial. Links `--text`. Remove `.tab-train-glow`, the profile radial and the progress radial. Goal pill neutral. |
| 13 | P1 | Progress · empty (034/035, L-014/015, SE-014/015) · `css/progress.css` | The empty card uses a heavily blurred photo that reads as a smeared JPEG (brown blobs). The Overview/Activity segmented control is hidden, so the two states are pixel-identical and 130px of black is left below. | Use a sharp photo under a 0→80% scrim, or a ghost of the real chart (8 empty bars at 6% white). Keep the segmented control visible but disabled. |
| 14 | P1 | Preview (125–127, L-043, SE-043) · `js/views/preview.js` | The exercise thumbnails are 44px amber leg cut-outs that read as yellow trousers or bananas. | A square still (YouTube `oardefault` middle frame, mono-graded + 20% family tint), or a neutral body-map at 40% with family heat. |
| 15 | P1 | Video player sheet (137–138) | The third-party thumbnail shows burned-in "✅ The PERFECT" headline, creator avatar and "Shorts" logo, so foreign branding sits in a premium surface. | Use a clean mid-frame (`oardefault`/`hq2`), or the app's own poster (family gradient + body map + play) until playback starts. |
| 16 | P1 | Home · done-today (154, L-048, SE-048) · `css/home.css` | The glass «Переглянути» button floats mid-card (y≈300) with about 180px of empty photo under it, the "floating button" flaw. The 390px card is too tall for a completed state. | Anchor the button 20px from the card bottom. Reduce the card height to 300. Put the «Зроблено» kicker, title and meta directly above the button. |
| 17 | P1 | Privacy sheet: onboarding (004) vs settings (105) | Two different contents for the same «Які дані ми збираємо»: three icon rows vs a 17-line wall of text. In 105 the CTA has a 2px ember outer ring (a focus ring painted on open). The onboarding sheet is full-height with the bottom 40% empty. | One component (icon rows + «Детальніше» expanding the long text). `:focus-visible` only. Size the sheet to its content. |
| 18 | P1 | Profile stats (039, 080, L-025, SE-025) · `js/views/profile.js` | The 4th column's label wraps to 2 lines with a flame icon, so the label baselines differ by 16px. Plurals are wrong: «104 тонн» → «104 тонни», «12,2 годин» → «12,2 години». | Use `Intl.PluralRules('uk')`. Put the flame next to the numeral. Label «тижні поспіль» → «тиж. поспіль» or put it on one line at 12px. Use 4 equal columns. |
| 19 | P1 | Check-in pain list idle (043, 044, 120) | The exercise rows have no affordance (a dot and a name, no control). The «Болить» pill only appears after a tap. | Trailing 32/44 outline pill «Болить» in text-2 when idle, filling red when on. |
| 20 | P1 | Library (036–038, 065–072) · `js/views/library.js` | Text-only rows (no thumbnail), with a muscle dot repeated on every row even though the list is grouped by muscle. The brief asks for a 2-column card grid with thumbnails. | A 56px rounded-14 thumbnail leading each row (or a 2-column grid). Drop the per-row dot (the section header keeps it). |
| 21 | P1 | Exercise detail · technique photos (075, L-023) | The "Старт / Фініш" stock photos have a saturated red wall and orange floor, which clash with the palette and look low-budget. | Grade them mono + 15% ember duotone at the same crop, or drop them when a video exists. |
| 22 | P1 | Exercise detail · progress chart (076) · `js/ui/charts.js` | The tooltip «50 кг · 21 жов» overlaps the first point and the plot's left edge. The first point is clipped at x=16. | Inset the plot 12px left and right and clamp the tooltip inside the plot with 8px padding, with the arrow toward the point. |
| 23 | P1 | Quiz8 · SE (SE-010) | 22px of the previous screen (quiz7 title and CTA) bleeds in at the left edge: transition residue. | `overflow:hidden` on the view stage and remove the leaving view on `transitionend`. If this is shooter timing, wait for `.leaving` to clear before the shot. |
| 24 | P1 | Location cards (013, 094, L-031) and Leg Day hero (048, SE-018) · `img/photos/` | The gym photos have a strong cyan/blue cast, against the brief's "no blue anywhere". | Re-grade: hue 180–240° saturation −60%, warm the shadows to `#120D0B`, the same LUT for all photos. |
| 25 | P1 | Welcome frame 2 (002) | The ember kicker «САМОПОЧУТТЯ» sits on an orange-lit area, about 2:1. | Strengthen the bottom scrim (see the onboarding change above), or set the kicker in `#F5F5F4` at 72%. |
| 26 | P1 | Global language rule (129, 036, 045) | DESIGN.md says muscle and equipment names are English, but the app shows «Квадрицепси», «Штанга» and Ukrainian machine names, mixed with «Barbell» on the same workout header. | Pick one rule (recommended: English muscles and equipment as the brief says) and apply it in `data/labels.js`, or amend the brief. Never mix two languages on one line. |
| 27 | P1 | History edit sheet (060–063) | A red «−» square on every set row gives 8 to 12 red marks per viewport. Set-number badges are 18px with 11px text. | Minus in a neutral text-3 glyph (red only on press or swipe). Set-number column in 15/600 text-2, no badge. |
| 28 | P1 | Workout · rest (132–146) | During rest the header loses «Вправа N з 5» and the elapsed time, so context is gone for 90 s. | Keep the compact title under the pill (13/600 text-2), or move the rest pill to an accessory directly above the CTA (HIG pattern). |
| 29 | P2 | All settings sub-screens (083–104, 111, 116) | A 64px dead band between the back chevron (y≈20) and the large-title cap height (y≈100). Tab screens start their title at y≈44. | Nav row 44 + title immediately (8px). One header component for all pushed screens. |
| 30 | P2 | Settings save model (083–096) | Days, weekdays, theme and rest autosave (no CTA), while split, equipment, gym and invite have «Зберегти». | One model: autosave plus a toast «Збережено» everywhere, or an explicit CTA everywhere. |
| 31 | P2 | Gym list (045–047, 091–093, 107), quiz4 bodyweight card | Multi-select uses radio circles. Bodyweight uses a radio inside a multi-select grid, aligned to the vertical centre while the others are top-right. | A 22px squircle checkbox (r6) for multi-select, top-right everywhere. |
| 32 | P2 | Selected-state recipe drift (094, 122, 083) | Location = check badge without a ring. Energy 1–5 = solid ember fill with a black numeral. Day tiles = ring + tint + ember numeral. | One recipe from `system.css` (see #11), applied to all. |
| 33 | P2 | Search / group header drift (036 vs 114, 128; 045 vs 114) | Search field 44 (library) vs 40 (picker sheets). Group header 20/700 (gym) vs 13/600 text-2 (picker). | Search 44 everywhere. Group headers: 13/600 caps text-2 in sheets, 20/700 on pages. Document it. |
| 34 | P2 | Cue list (075, 077 vs 131, 136) | Ember check circles on exercise detail, grey number badges in workout. | Numbered text-2 badges in both. Ember is not decoration. |
| 35 | P2 | Stat notation (057 vs 050) | «18 з 20» vs «18 /20». | «18/20» with a text-3 "/20" everywhere. |
| 36 | P2 | Split cards (023–026, 085–087) | The meta line «Full Body · Full Body · Full Body» repeats the strip. The codes PU/PL/LG/CB/SA are cryptic. | Drop the meta line. The tile shows the 2-letter code plus a 9px name under the weekday only on the selected card, or a legend row with full names in family colour. |
| 37 | P2 | Profile «Мій зал» row (040, 081) | The value wraps «Усе / доступне», right-aligned on 2 lines. | Value «Усе», one line. |
| 38 | P2 | Profile footer (041, 082) | «Spotter 2.0.0. Команда 6, KSE» has stray punctuation. | «Spotter 2.0.0 · Команда 6, KSE». |
| 39 | P2 | Profile «Запросити друзів» row (041, 082) | A solid ember icon tile while every other row is neutral. | Neutral tile. |
| 40 | P2 | Exercise picker sheet (128) | «Варіанти для Біцепс стегна» is wrong grammar. | «Варіанти для Hamstrings» (English rule) or «для біцепса стегна». |
| 41 | P2 | History detail notes (059) | The notes card is 210px tall with only «+ Додати нотатку». | A 56px row. |
| 42 | P2 | Home week rings · empty (032) | The tracks are tinted 25% of the family colours, which mixes to olive and brown mud. | Tracks `rgba(255,255,255,.08)`. Colour only in the filled arc. |
| 43 | P2 | Progress volume chart (051, L-019) | Bars are `#2A2A2E` on `#18181B` (≈1.3:1) with no week labels in view. The highlighted max is not distinguished. | Bars text-3 at 40%, the current week in ember, x labels 12/text-3. |
| 44 | P2 | Progress exercise list sparklines (053) | Six ember sparklines are accent used as decoration. | Stroke text-2, last point ember 4px. |
| 45 | P2 | Reveal carousel (028–030, L-012, SE-012) | The exercise list sits over mid-photo with a weak scrim. The 20px mini muscle icons are illegible, and in light they render as white-pink discs on a dark photo. | A 0→85% scrim under the list. Remove the icons or use a 6px family dot. |
| 46 | P2 | Check-in sleep (042, 118) | The hint «Посунь повзунок» persists with a valid default of 7,5. The track has no fill until touched, so the value is not visualised. | Show the ember fill from the start. Hint = the state text («Сон у нормі»). |
| 47 | P2 | Preview stats (125) | «0 з 20 підходів» before starting is meaningless. | «20 підходів». |
| 48 | P2 | Quiz7 nick (022, L-009) | The placeholder is 22/700 centred and reads as an entered value. The gender pills use 13px labels. | Placeholder 17/500 text-3. Pill labels 15/600. |
| 49 | P2 | Settings gender (095) | The footnote repeats «Необов'язково» from the subtitle. The page is 60% empty. | Remove the repeat. Consider a list-row picker instead. |
| 50 | P2 | Plates sheet (135) | The plate is a grey 8×20 bar icon. The brief asks for rendered bumper plates. | A small barbell render: bar plus colour-coded plates per side (reuse the build-loader plates). |
| 51 | P2 | Muscle filter sheet (068) | The full-width «Скинути» button sits between the body map and the chips. The subtitle has an orphan «списку». | «Скинути» as a header trailing text button. Subtitle `text-wrap: balance`. |
| 52 | P2 | Equipment footnote (088 vs 016) | Centred on settings, left-aligned in the quiz. | Left-aligned at the gutter. |
| 53 | P2 | Rest pill · light (L-045) | A solid `#0A0A0B` pill on a light page is heavy. | `--surface` + `--shadow-pop` in light. |
| 54 | P2 | Install (007, 101) | Six ember marks: 3 number discs and 3 trailing icons. | Number discs in `--surface-3` with text. Icons text-2. |
| 55 | P2 | Exercise detail chips (074) | The equipment chip «Штанга + Лава» has the same style as the muscle chips. | Equipment as plain text-2 meta after a "·", not a chip. |
| 56 | P2 | Tab bar (031–156 tabs) | Edge-to-edge opaque bar with a 64px raised Train circle that breaks it and overlaps list rows above it. The brief specifies a floating inset glass pill, and HIG 26 favours an accessory. | Floating pill inset 12 / 20 above the safe area, with Train as a bottom accessory or a pill-shaped segment. |
| 57 | P2 | App icon (icons/*) | The glyph spans about 36% width × 70% height and sits optically left of centre. The cut plus the dot make it read as "¿" or "ʖ" at 32px (favicon-32). | Glyph about 62% width, optically centred. Cut at about 5% of the height, angled to match the italic. Dot in the S's axis. Re-render favicon-32 with hinting. |
| 58 | P2 | Welcome consent (001–003) | 12px text over the photo, 3 centred lines, borderline AA. | 13px on the stronger scrim, max 2 lines (move the detail into the sheet). |
| 59 | P2 | Progress hero (051) | Mixes last week's volume (12,8 т) with this week's zeros in one card. | Label the two periods, or make the card one period. |
| 60 | P2 | Activity cards (050, 054–056) | The body-map art is cropped at the card's top edge and floats as headless torsos. | Fit the front and back figures fully inside a 72px column at 50% opacity, with family heat. |
| 61 | P2 | Restore (005) | The placeholder «SP-4821-ABCD2345» at text-2 reads as a filled value. | text-3 placeholder «SP-XXXX-XXXXXXXX». |
| 62 | P2 | History detail compact (058) | The Pull Day muscle chips use ember/coral dots instead of Pull violet. | The family colour (`#A78BFA`) for Pull chip dots. |

Counts: **P0 1 · P1 27 · P2 34 (62 total).**

## 2. Aesthetics: reasoning

- **Mood.** "Night Session" is right. The black canvas, italic condensed display and photo heroes feel athletic. The hero card (031/048), the welcome carousel and the build loader are real moments.
- **Colour harmony and restraint.** This is the main failure. Ember is the CTA, the selection fill, the links, the icon tiles, the sparklines, the cues, the avatar, the badges and the glows. When everything is hot, nothing is. The 14% ember-on-surface mix gives a muddy rust (`#3A2219`) that cheapens the selection states. The family palette (coral/violet/amber/mint) is good in data viz and the split strips.
- **Typography.** The display italic is beautiful at hero size (PUSH DAY, ЗБЕРЕЖЕНО, 12,6 т). Elsewhere the scale is crowded: 13/15/17/20/22/34 plus display at 28/32/44/56. Caps-tracked kickers appear on almost every screen and lose their power. The set table numerals are excellent.
- **Imagery.** The hero photos are strong but inconsistently graded (cyan gym, mono "done", warm push). The rendered body maps are low-contrast grey on grey. The stock technique photos and the Shorts thumbnail break the premium feel. Library and picker have no imagery at all.
- **Depth and materials.** Surfaces are flat dark steps, which is fine, but there is no glass where the brief and HIG want it (tab bar, sheets). Sheets look like plain cards.
- **Breathing room.** The hero screens breathe. Settings sub-screens waste the top 64px and then crowd. Several empty states are a black void (gender, weekdays, subs, search-empty).
- **Delight.** The build loader, rest pill, plate math and share card are good ideas. The finish screen has no visible celebration or stats grid in the shot.
- **Originality.** Hero, split strip and set card are distinctive. Library, settings and profile are a generic iOS-list template.
- **Feature-worthy?** Home, welcome and workout could appear in App Store screenshots. The app as a whole could not yet.

## 3. Design directions (each aims at ≥9.7)

These follow the sample procedure: Home hero + week card, workout set card, one list/settings screen, plus a logo variant. All fonts have Cyrillic and are free (Google Fonts or OFL).

### A. `editorial`: "Training magazine"
**Idea:** Spotter as a printed sports journal: warm ink-black paper, a serif-italic voice for heroes, one vermilion mark per page, mono-graded photography with grain.
- **Fonts:** display *Playfair Display* 800 italic (heroes, big numbers); UI *Onest* 400/500/600; numerals *Onest* tabular. Kicker = Onest 12/600, tracking +0.08em, used once per screen.
- **Scale:** 12 / 13 / 15 / 17 / 22 / 28; display 40 / 56 / 88 (one per screen); line-height 1.05 on display, 1.4 on body.
- **Palette (dark):** bg `#0E0D0B`, surface `#171512`, surface-2 `#201D19`, line `rgba(237,231,221,.10)`, text `#EDE7DD`, text-2 `#A69F94`, text-3 `#77716A`, accent vermilion `#F2542D`, success `#5BC79A`, danger `#FF4D3D`. **(light):** bg `#F3EEE6`, surface `#FBF8F3`, surface-2 `#EAE4DA`, line `rgba(22,19,15,.10)`, text `#16130F`, text-2 `#5C554C`, text-3 `#8E867B`, accent `#D9431C` (text-safe).
- **Accent rules:** vermilion only for the primary CTA and the live state. Selection = an ink underline or a 1.5px text ring. Family colours only in charts, as muted inks: coral `#D9705F`, violet `#9C8AD6`, amber `#D9A441`, mint `#5BC79A`.
- **Surfaces:** no fills on cards on the page. Hairline rules (0.5px line) and generous whitespace. Radii 6 (inputs), 12 (cards), 999 (CTA). No shadows in dark. In light, one paper shadow `0 1px 0 rgba(22,19,15,.06), 0 12px 32px -16px rgba(22,19,15,.18)`.
- **Imagery:** every photo graded mono with warm shadows and 6% grain, cropped tight like a magazine (faces and hands), captioned in 12/500.
- **Icons:** Phosphor Light 1.25px stroke. The selected tab gets the duotone fill.
- **Motion:** page turns: title letters rise 8px with a 30ms stagger, images reveal with a mask wipe from below (500ms ease-out-quint).
- **Logo:** wordmark "Spotter" in Playfair italic with the dot of an ember full stop ("Spotter."). Icon: a serif italic *S* in bone on ink, with a vermilion full-stop dot at the bottom right.
- **Samples:**
  - *Home hero + week:* a full-width mono photo, 4:5, edge to edge with no card radius. The kicker «Понеділок · День 1 з 3» sits above it, and the 88px italic serif «Push Day» overlaps the photo's bottom edge onto the paper. Meta is one line in Onest 15 text-2, with the vermilion pill «Почати» right-aligned. The week is a typographic table, not rings: Mon–Sun as 7 columns of 13px weekday initials over thin 2px bars (done = text, planned = text-3, today = vermilion). Under it, "2 з 3 тренувань · 34 підходи" in 17/500.
  - *Set card:* no card fill. A ruled table: columns Set · Минулого · кг · Повт · ✓ in 12/600 caps text-3. Rows are 56px with hairlines. Numbers are Playfair 28 italic tabular. The live row has a 2px vermilion left rule and its inputs underlined. Done rows turn text-2 with a mint ✓. Steppers are 44px text buttons under the live row.
  - *Settings list:* grouped by thin rules, titled in Playfair 22 italic. Rows are 52px: label Onest 17, value text-2, chevron text-3. No icon tiles. The section intro is set as a 15px lede paragraph.

### B. `aurora`: "Liquid-glass atmospheres"
**Idea:** each day family gets its own warm mesh-gradient atmosphere (like Tide Guide's sky-matched palette, the 2026 ADA Visuals winner). Controls are Liquid Glass. Colour comes from the session, not from decoration.
- **Fonts:** UI *Geologica* 400/500/600 (variable, Cyrillic, soft geometric); numerals *Geologica* 300 at large sizes (light, elegant, Apple-like); display *Geologica* 700 with roman tightness (−0.03em), no italic.
- **Scale:** 13 / 15 / 17 / 20 / 28 / 34; numerals 48 / 72 / 112 (weight 300).
- **Palette (dark):** bg `#07070A`, glass-fill `rgba(255,255,255,.08)` + blur 30 saturate 1.8, glass-stroke `rgba(255,255,255,.14)` at 0.5px, text `#FFFFFF`, text-2 `rgba(255,255,255,.66)`, text-3 `rgba(255,255,255,.42)`. Family meshes: Push `#FF6A3D→#B3264A→#2A0F1A`, Pull `#9E7BFF→#5B2E91→#140D24`, Legs `#FFB340→#C2560F→#1E1006`, Full `#3DDC97→#127A5A→#06160F`. **(light):** bg `#F6F4F1`, glass `rgba(255,255,255,.62)`, stroke `rgba(10,10,12,.08)`, text `#0B0B0D`, text-2 `#55555C`. The meshes are the same hues at 35% over the paper.
- **Accent rules:** no global accent. The primary CTA is a white pill with black text (dark) or a black pill with white text (light). The live state takes the session's family colour. Ember survives as the Push family only.
- **Surfaces:** glass only on the control layer (tab pill, sheets, rest accessory, sticky header). Content cards are an `rgba(255,255,255,.05)` fill with a 0.5px stroke. Radii 32 (hero), 22 (cards), 16 (rows), 999. Shadow (light) `0 20px 40px -20px rgba(20,10,5,.25)`.
- **Imagery:** photos used only as the hero, blended `luminosity` into the family mesh. Everything else is rendered: soft 3D-ish body map with a family glow, gradient rings.
- **Icons:** SF-Symbols-like rounded 1.75px stroke (Lucide rounded), with a filled selected state.
- **Motion:** the mesh drifts slowly (20s loop). Hero → workout uses a shared-element morph. Rings fill with a spring. Glass refracts on scroll (a backdrop scale of 1.02).
- **Logo:** a soft-geometric "S" built from two stacked plates in profile (two rounded half-discs offset) on the Push mesh, with a glass highlight on the top edge.
- **Samples:**
  - *Home hero + week:* the whole top 60% of the screen is the session mesh with the hero photo blended in. "Push" sits at 56/700 with "День 1 з 3" in a glass capsule above. A 112/300 numeral "5" shows the exercise count. The white «Почати» pill is 56 tall. The week card is a glass panel: three gradient rings (Workouts in family, Sets in amber, Check-ins in mint) with light 300 numerals, plus 7 tiny day dots below.
  - *Set card:* sits on the family mesh, dimmed 70%. The set rows are glass strips (radius 16). The live strip is brighter (12% fill, 1px family stroke). Numerals are Geologica 300 at 34. The ✓ is a 44px glass circle that fills with the family colour on tap. The rest timer is a glass accessory capsule above the CTA, with a family ring countdown.
  - *Settings list:* a plain `#07070A` page with grouped inset lists at a 5% fill and 0.5px dividers. The header collapses into a glass bar. Row icons are 28px rounded squares tinted with low-alpha family colours.

### C. `instrument`: "Precision training instrument"
**Idea:** Teenage-Engineering-meets-Whoop. Graphite, a hairline grid and monospaced data, with one signal colour, "Volt". The app feels like a calibrated tool. No stock photography, only rendered data and anatomy.
- **Fonts:** UI *Inter Tight* 400/500/600; data *JetBrains Mono* 500/700 (tabular by nature, Cyrillic); display *Inter Tight* 800 uppercase at −0.04em.
- **Scale:** 11 (mono labels, caps) / 13 / 15 / 17 / 24; mono numerals 20 / 32 / 64 / 96.
- **Palette (dark):** bg `#0B0C0C`, surface `#131515`, surface-2 `#1B1E1E`, grid line `rgba(220,255,230,.06)`, text `#E8ECEA`, text-2 `#9AA3A0`, text-3 `#6B7471`, signal Volt `#D4FF3A` (ink on it `#0B0C0C`), warn `#FFB020`, danger `#FF5340`. **(light):** bg `#EDEEEA`, surface `#F8F8F5`, surface-2 `#E2E4DE`, line `rgba(11,12,12,.10)`, text `#0B0C0C`, text-2 `#4E5552`, signal `#5C7A00` for text and `#C8F03A` for fills.
- **Accent rules:** Volt marks only "now" (the live set, the CTA, the today cell, the timer). Families become patterns, not colours: hatch (Push), dots (Pull), solid (Legs), checker (Full), all in text-2.
- **Surfaces:** square-ish radii 4 / 8 / 12, and a 1px line border instead of fills. A visible 4pt grid on the hero panels at 6%. No shadows and no blur.
- **Imagery:** rendered only: wireframe body map with Volt heat, a plate diagram, chart sparklines. Exercise thumbnails become 1-bit dithered stills (an ordered-dither filter over the YouTube frame).
- **Icons:** 1.5px square-cap line icons (Tabler), at an 18px grid.
- **Motion:** mechanical: values tick through digits (odometer), progress fills in 4% steps, 120ms linear, plus a haptic tick on every step.
- **Logo:** a monospaced "S" made from a square bar with two plates (◧▬◨) inside an 8px-radius tile. Volt on graphite.
- **Samples:**
  - *Home hero + week:* a panel with a 1px border. The top row in mono 11 caps reads "SESSION 02/03 · PPL · MON 30.11". "PUSH" sits at 64/800, next to a dithered athlete still (4:3, 1-bit Volt-on-graphite). Data row: "05 EX · 50 MIN · 20 SETS" in mono 15. The Volt CTA bar is 56 tall, full width, square 8. The week is a 7×1 cell grid: done = filled text, today = Volt outline, planned = hatch pattern. Underneath, "SETS 34/54 ▮▮▮▮▮▯▯" as a mono bar meter.
  - *Set card:* a true spreadsheet grid with 1px lines. Columns `SET | PREV | KG | REPS | ✓` in mono 11 caps. Values in mono 32. The live row has a Volt left bar of 4px and Volt digits. Done rows go text-2 with a filled square ✓. Steppers are a segmented 4-up control of 44px cells (−2,5 · +2,5 · −1 · +1).
  - *Settings list:* mono section codes (01 GRAFIK, 02 TRENUVANNIA… in Cyrillic: «01 ГРАФІК») with 52px rows separated by 1px lines. Values are right-aligned in mono 15. Toggles are square tracks with a Volt "on" fill.

### D. `poster`: "Kinetic sports poster"
**Idea:** Nike/Adidas campaign energy. Massive upright condensed type cropped off-canvas, full-bleed colour fields per day family, cut-out athletes on colour (no gym backgrounds), with a bold but strict 2-colour rule per screen.
- **Fonts:** display *Sofia Sans Extra Condensed* 900, upright, 120–200px, uppercase, cropped by the screen edge (a proven asset, re-used); UI *Golos Text* 400/500/600 (designed for Cyrillic); numerals *Sofia Sans Condensed* 800 tabular.
- **Scale:** 13 / 15 / 17 / 22; display 64 / 120 / 180.
- **Palette (dark):** bg `#0A0A0A`, surface `#151515`, text `#FAFAF7`, text-2 `#A3A3A0`. Family fields (full-bleed): Push `#FF4B2B`, Pull `#7C5CFF`, Legs `#FFB020`, Full `#1ED98B`, Arms `#22CCB8`, Core `#FF5FA2`. Ink-on-field `#0A0A0A`. **(light):** bg `#F5F4F0`, surface `#FFFFFF`, text `#0A0A0A`. The fields are the same (they are the brand).
- **Accent rules:** a screen is either neutral (black/white) or owned by one family colour. Never two hues except in charts. The CTA is black on the field, or the field colour on neutral screens.
- **Surfaces:** flat. Radii 0 on posters (hero), 24 on cards, 999 on CTAs. A drop shadow only on cut-outs (`0 30px 40px -20px rgba(0,0,0,.5)`).
- **Imagery:** athletes as background-removed cut-outs (PNG with alpha) overlapping the giant type: the type goes behind the head and in front of the legs, a classic campaign layering.
- **Icons:** bold 2px geometric (Phosphor Bold), with an arrow motif →.
- **Motion:** the type slides in horizontally (marquee) at 400ms, the cut-out scales 1.04→1 with parallax, colour-field wipes on tab changes. The finish screen has a giant number count-up with a field flash.
- **Logo:** a giant condensed "SPOTTER" wordmark cropped to "SPOT" on the icon, black on Push-coral, with a white dot over the T for "spot".
- **Samples:**
  - *Home hero + week:* the top 65% is a coral field. "PUSH" at 180px is cropped at the right edge, with an athlete cut-out overlapping it (behind the U and S). Small Golos 15 reads "День 1 з 3 · 5 вправ · ~50 хв". A black «Почати →» pill sits 56 tall. The week card sits below on black: seven 40px squares filled with each day's family colour (outline = planned) and a single line "2/3 · 34 підходи".
  - *Set card:* a neutral black screen with the family colour only on the live row: the full row is filled coral with black 40px condensed numerals. The other rows are white numerals on `#151515`. The ✓ is a black circle on the live row. The rest timer is a full-width coral band that sweeps right to left as time passes.
  - *Settings list:* white on black, section titles in 64px condensed upright ("ГРАФІК") cropped left, and rows in Golos 17. No icons and no accent except toggles in coral.

## 4. Proven elements (keep and port into any direction)

| Element | Shot | Why it works |
|---|---|---|
| Day hero card composition (photo, kicker, display title, meta, in-card CTA) | 031, 048 | It is the clearest hero in the app, with one decision per screen. |
| Split week strip (7 tiles, weekday labels, family colours) | 023, 040, 083 | It explains a split in about 1 second. Re-skin it per direction. |
| Rest timer pill (ring, time, +15, skip) | 132 | Compact and readable, and it uses the right controls. Move it to an accessory, but keep the anatomy. |
| Set table grid (Set · kg · Повт · ✓ with big tabular display numerals) | 129 | Hevy/Strong-grade clarity. Only the states need calming. |
| Activity card stats row (Час / Обсяг / Підходи, numerals with small units) | 050, 054 | Strava-quality rhythm. |
| Rest-length 2×2 tiles with display times | 096 | The best settings screen: purposeful, typographic. |
| "Building your plan" loader + checklist | 027 | A real moment. Re-render the plates per direction. |
| Calendar list with family bars and today highlight | 108 | Calm and scannable. |
| Quiz days 1–6 display-numeral tiles | 017 | Strong and tactile. |
| Destructive confirm sheets (title, consequence, red CTA, text cancel) | 064, 106, 117 | Correct and consistent. |
