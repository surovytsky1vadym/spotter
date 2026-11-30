# Loop r2: defect fixes (docs/loop/r2-critique.md section 1)

Branch `exp/redesign-loop`. SW cache bumped to `spotter-v18`. Defects only; sections 2-3 (aesthetic redesign) untouched. Fixes live mainly in `app/css/system.css` and `tokens.css` (token/component level).

| # | Status | Note |
|---|---|---|
| 1 | fixed | Removed the `top` override in workout.css, so the toast is a bottom pill; `.toast` also has `height:auto; max-height:64px; width:max-content`. Lint check 16 raises a toast on every screen and measures it. |
| 2 | fixed already (r1) | Verified by lint on `#/exercise/machine_incline_press` (new route): no nav button over title text (check 15). |
| 3 | fixed | `--bar-bg` is now fully solid `var(--bg)`. |
| 4 | partly fixed | Quiz bar and sheet heads are solid and sticky, with a 20/16px scroll-edge fade. **Skipped:** preview-mid (126): needs a new compact bar, which is a design decision. |
| 5 | fixed | Selected tile label `--text-2`, numeral `--accent-text`, in both themes. |
| 6 | fixed | Location card text is forced `#fff` in the `.on` state in both themes. |
| 7 | fixed | Locked medals: dashed ring, no disc fill, `--text-2` labels, no opacity fade. |
| 8 | verified | Warm-ups already use comma (r1); the new lint check 13 (dot decimals in text and inputs) now runs on the live workout and passes. |
| 9 | fixed | 44px hit areas: header close (36 disc inside 44), act chips 44, steppers 44 (set grid columns narrowed), plate glyph gets a 44 hit area, avatar, links, chips, seg buttons, edit button, step buttons, weekdays. Lint check 14 hit-tests the 44x44 box. |
| 10 | fixed | Set numerals `clamp(26px, 7.6vw, 30px)` and extra padding next to the plate glyph. |
| 11 | fixed | `--sel-bg` = surface-3, `--sel-ring` = 1.5px text ring; ember only on the check. Equipment icon tiles stay neutral. |
| 12 | fixed | Neutral avatar, `--text` links, no ember washes (invite, progress hero), neutral goal pill. The Train glow was already off. |
| 13 | fixed | Sharp photo under a 0->80% scrim; the segmented control stays visible and disabled. |
| 14 | fixed (partly) | Thumbnails are a neutral body map (surface-2 tile, 80% glyph). No YouTube stills (they are third-party and grayscaled by design). |
| 15 | fixed | An own poster covers the player until the iframe has loaded (workout sheet and exercise page). |
| 16 | fixed | Done-today hero: 300px, content anchored at the bottom. |
| 17 | fixed | One privacy sheet (icon rows, «Детальніше» expands the long text), sized to content; settings reuses it. |
| 18 | fixed | Fraction-aware plurals («12,2 години», «104 тонни»), flame next to the numeral, 12px one-line labels «тиж. поспіль». |
| 19 | fixed | The idle «Болить» outline pill is visible. |
| 20 | fixed | 56px rounded thumbnails (muscle map) in library rows; the per-row dot is dropped. |
| 21 | fixed | Technique stills graded mono plus a sepia hint (CSS filter). |
| 22 | fixed | Plot inset 12px; the tooltip is clamped inside the chart with 8px padding. |
| 23 | fixed (tooling) | The router already removes the leaving view; loop-shots now waits for `.view.leaving` to detach. |
| 24 | fixed | All 20 photos re-graded with one transform: cool hues -65% saturation, shadows warmed toward #120D0B. |
| 25 | fixed | Welcome gets a 62% bottom scrim, kicker `#F5F5F4` at 78%. |
| 26 | skipped | Language rule is a product/brief decision, and the A4 spec and acceptance assertions rely on the current labels (e.g. S1-EDGE asserts English equipment names). |
| 27 | fixed | Neutral delete glyph (red on press), plain set numbers, 44px target. |
| 28 | fixed | The rest timer is now an accessory above the CTA, so the header keeps «Вправа N з 5», the clock and the segments. |
| 29 | fixed | The page-gap dead band under the nav row is removed (title 4px under the nav). |
| 30 | skipped | Autosave versus CTA is a model change; acceptance drives «Зберегти» on equipment/gym/split. |
| 31 | fixed | Squircle checkboxes for multi-select, bodyweight mark top-right. |
| 32 | fixed | One recipe (`--sel-*`) for chips, tiles, energy, days, splits, equipment, locations. |
| 33 | fixed | Search 44 everywhere; sheet group headers are 13/600 caps text-2. |
| 34 | fixed | Numbered text-2 badges on exercise detail (the workout recipe). |
| 35 | fixed | History set tile shows «/20». The preview keeps «з 20 підходів», see #47. |
| 36 | fixed | The split meta line is hidden when it repeats one name. |
| 37 | fixed | «Усе». |
| 38 | fixed | «Spotter 2.0.0 · Команда 6, KSE». |
| 39 | fixed | Neutral invite tile. |
| 40 | fixed | «Варіанти · Біцепс стегна» (no declension needed). |
| 41 | fixed | Empty notes card 56px. |
| 42 | fixed | Ring tracks `rgba(255,255,255,.08)`. |
| 43 | fixed | Non-current bars text-3 at 45%, current stays ember. |
| 44 | fixed | Sparkline stroke text-2, last point stays ember. |
| 45 | fixed | 78% scrim under the list, 6px family dots. |
| 46 | fixed | Slider fill from the start; the hint is «Сон у нормі». |
| 47 | skipped | **Conflicts with acceptance** (`/з 20 підходів/` on `.workout-count`, S1 and S3); the assertion is kept. |
| 48 | fixed | Nick placeholder 17/500 text-3; gender pills 15px. |
| 49 | fixed | The repeated «Необов'язково» is removed from the footnote. |
| 50 | skipped | The plate sheet already draws side-view bumper plates (r1); a full barbell render is aesthetic work. |
| 51 | fixed | «Скинути» is a header text action; subtitle `text-wrap: balance`. |
| 52 | fixed | Equipment footnote left-aligned. |
| 53 | fixed | Light rest pill: `--surface` plus `--shadow-pop`. |
| 54 | fixed | Install number tiles and the privacy icon tiles are neutral. |
| 55 | fixed | Equipment is meta text after a «·». |
| 56 | skipped | Floating tab bar is a redesign item (section 3). |
| 57 | skipped | App icon is a brand/aesthetic task. |
| 58 | fixed | Consent 13px on the stronger scrim. |
| 59 | skipped | Needs a copy and design decision on the period labels. |
| 60 | skipped | Body-map art recomposition is aesthetic. |
| 61 | fixed | Placeholder «SP-XXXX-XXXXXXXX», text-3. |
| 62 | fixed | Pull chips use the day family colour. |

## Lint additions (adding only)

- Workout journey (check-in, preview, set card, rest) is now linted; the plain `#/workout` route used to redirect, so none of it was ever checked.
- 13 decimal separator, 14 tap targets (hit-test of the 44x44 box, so `::after` extensions count and a neighbour in the way fails), 15 nav buttons over text, 16 toast shape.
- Rule 3 (wrapped one-line labels) now measures the text's own box. A fixed-height pill centring one line was a false positive once the workout was in scope.
- New route `#/exercise/machine_incline_press` (no video).
