# Round 3 directions: systems, not skins

Inputs: `styles.md`, `r2c-samples.md`, and `references.md` §«Round 3 learnings» (new research, 30 Nov 2026).
**Diagnosis.** All five plateaued directions were one move: a typeface, a palette or a material over a generic table. On screens without a photo there was nothing left.
**The brief for every direction below:** a *glyph grammar* drawn from the lift itself, one glyph used at four scales (XL hero · M live · S rack/list · XS inline), so that home without a photo, the set log, rest and stats are beautiful **before** any photo is added. Gate: each of those four is ≥ 9.5 photo-free.

## Shared rules (all three directions)
- **Naming.** There is one naming source. Day names follow the r2c P1 fix (Ukrainian: «Ноги», «Тяга», «Жим»; split «Тяга · Жим · Ноги»). Exercise names stay English per DESIGN.md (`nameEn`: "Back Squat").
- **Coherent demo data**, used in every sample:
  - Back Squat today: warm-ups 20 × 8 and 50 × 5, then working sets 77,5 × 5 (×3). Last time 75 × 5. Record 80 × 3 (e1RM ≈ 88). The live set is set 3 of 5 (warm-ups count as sets 1–2, labelled «Розм.»).
  - Rest is 2:00 everywhere, including the settings default. The rest sample shows 0:48 remaining with 1:12 elapsed.
  - Session: «Ноги», 5 вправ, ~50 хв, elapsed 18:42. The last session is «Пт · Жим · 9,4 т · 48 хв». Week Mon/Wed/Fri: Mon done, Wed = today, Fri planned.
  - Progress: 8 weeks of Back Squat top sets: 65, 67,5, 67,5, 70, 72,5, 75, 77,5, 80 (PR).
- **Time format.** `m:ss` only. Use the true minus sign U+2212 («−15»). Decimal comma.
- **Layout.** 390 × 844 @1x; gutter 16; 4/8 grid; minimum target 44; CTA 56; inputs ≥ 16 px.
- **Accent discipline.** One accent use per viewport: the primary action and the live state, which always mean the same thing ("now").
- **Proven elements carried over (re-skinned, not pasted).**
  - The **«S.» icon**: the serif S stays. Only the full stop changes per direction (spec in each section). Apply the r2c P17 fix: dot +16 px right and 8 px up at 512, plus a heavier-serif optical cut for ≤ 40 px.
  - The **settings ruled list**: hairline rows (52 px), section heads, the pill toggle (ON = `--text` track with a `--bg` knob; OFF = 1.5 px `--text-3` ring), no icon tiles.
  - The **photo hero**, for home and finish only, as an optional layer over the photo-free layout (never replacing it).
  - The **3-up ruled stat row**, **underlined live inputs** and the **56 px bottom CTA**.
- **Shared fixes from r2c.** The tab bar's active tab is a filled icon in `--text`; the rest are outline icons in `--text-3`, all labelled. The workout header is identical on the set and rest screens. Pending values are never styled like logged values.

---

## A. `plates`: «Навантажено» (the weight is drawn the way it is loaded)

**Core idea.** Every load in the app is drawn as the bar you actually load: a symmetric side-view plate stack with exact plate maths, using the user's own plate inventory. The glyph does a job (lifters work out plates in their heads every set) *and* it is the ornament. A logged set looks like nothing else on the App Store: it looks like the bar you just racked.
- **Materials.** Rubber, steel and knurling: real gym materials, so the depth is earned rather than decorative.
- **Accent.** The one accent is **competition red**, the colour of the 25 kg plate, the heaviest. It means "now".

### Glyph grammar: the plate stack
- **Units.** `u` = glyph height / 24.
- **Bumper plates (same diameter, different thickness, as in reality):**

  | Plate (kg) | Height | Thickness |
  |---|---|---|
  | 25 | 24u | 3,2u |
  | 20 | 24u | 2,6u |
  | 15 | 24u | 2,1u |
  | 10 | 24u | 1,7u |

- **Change plates (thickness steps down with height):**

  | Plate (kg) | Height | Thickness |
  |---|---|---|
  | 5 | 15u | 1,4u |
  | 2,5 | 11u | 1,1u |
  | 1,25 | 8u | 0,8u |

- **Spacing and corners.** Gap between plates 0,35u. Plate corner radius 0,4u.
- **Bar parts.**
  - Sleeve: a 2u-high bar in `--steel`.
  - Collar: 1,2u × 6u in `--steel-hi`.
  - Shaft between the inner collars: 1,2u high, with a 0,5u knurl hatch.
- The stack is mirrored around the centre. Plates are ordered heaviest → lightest outward.
- **77,5 kg** = 20 bar + 2 × (25 + 2,5 + 1,25).
- **States.**
  - Done: plates `--rubber`, with a 1 px top rim highlight.
  - Live: the newest increment pair is in `--accent`; the other plates are `--rubber`.
  - Pending: 1 px `--line-2` outline, no fill.
  - Warm-up: plates at 55% opacity.
  - PR: plates `--rubber` with a 2u `--accent` tick above the centre.
- **Scales.**

  | Scale | Size | Used for | Labels |
  |---|---|---|---|
  | XL | 358 × 112 | Home hero, finish | — |
  | M | 358 × 88 | Live set | — |
  | S | 64 × 28 | Rack row, history, chart columns | — |
  | XS | 28 × 12 | Inline in list rows | Never labelled |

- **Data-viz language. Everything is built from plates; there are no gradients and no area fills.**
  - **Rack.** A horizontal row of S glyphs, one per set, with the "kg × reps" value under each. It replaces the set table.
  - **Plate wall.** A time series of vertical S glyphs: the top set per week, baseline-aligned, 8 columns. The PR column gets an accent tick.
  - **Tonnage stack.** Weekly bars built from 6 px plate segments with 2 px gaps; 1 segment = 1 t, and the last segment is partial-width for the remainder.
  - **Rest dial.** A plate face seen from the front: the outer rim, a rubber ring and the steel hub. Remaining time drains as the accent arc on the rim.
  - Axes are hairline `--line`. Labels are 12 px `--text-2`. There are no gridlines; plate tops form the "grid".

### Tokens
- **Fonts.**
  - Display and numerals: **Science Gothic** variable (wdth 50–200, wght, CTRS; extended Cyrillic, verified), loaded as `Science+Gothic:wdth,wght@50..200,100..900`. If tabular figures are missing, set the numbers on a fixed-width box per digit (`ch` cells) and check this in the sample.
  - UI: **Golos Text** 400/500/600 (Cyrillic).
  - Test string: «ДЖЇЄҐ’ 0123456789 77,5».
- **Type scale (size/line-height, weight, axes).**

  | Role | Face | Size / line-height | Weight | wdth | Tracking | Notes |
  |---|---|---|---|---|---|---|
  | Hero numeral | Science Gothic | 88/0.9 | 700 | 150 | −0.01em | Timer |
  | Live numeral | Science Gothic | 72/0.9 | 700 | 140 | — | — |
  | Day title | Science Gothic | 64/0.95 | 800 | 150 | — | — |
  | Stat numeral | Science Gothic | 34/1 | 700 | 130 | — | — |
  | Kicker | Science Gothic | 12/1 | 600 | 115 | 0.08em | Caps; **max 2 per screen** |
  | Large title | Golos | 34/1.1 | 600 | — | — | — |
  | Title | Golos | 22/1.2 | 600 | — | — | — |
  | Body | Golos | 17/1.35 | 400 | — | — | — |
  | Callout | Golos | 15/1.35 | 500 | — | — | — |
  | Footnote | Golos | 13/1.3 | 400 | — | — | — |
  | Caption | Golos | 12/1.3 | 500 | — | — | — |

- **Dark palette.**

  | Token | Value | Note |
  |---|---|---|
  | `--bg` | `#101011` | — |
  | `--surface` | `#18181A` | — |
  | `--surface-2` | `#212124` | — |
  | `--rubber` | `#2C2C2F` | — |
  | `--rubber-rim` | `rgba(255,255,255,.10)` | — |
  | `--steel` | `#8C8F94` | — |
  | `--steel-hi` | `#C9CBCF` | — |
  | `--line` | `rgba(255,255,255,.08)` | — |
  | `--line-2` | `rgba(255,255,255,.22)` | — |
  | `--text` | `#F2F1EE` | — |
  | `--text-2` | `#A8A7A3` | ≈ 7.6:1 |
  | `--text-3` | `#7E7D79` | ≈ 4.4:1, non-essential only |
  | `--accent` | `#E5483A` | Competition red |
  | `--accent-ink` | `#170807` | On accent ≈ 5.4:1 |
  | `--accent-t` | `#FF6B5C` | Accent as text |

- **Light palette.**

  | Token | Value | Note |
  |---|---|---|
  | `--bg` | `#F2F1EE` | — |
  | `--surface` | `#FFFFFF` | — |
  | `--surface-2` | `#E7E6E2` | — |
  | `--rubber` | `#2C2C2F` | Plates stay dark rubber: real objects, and the anchor of the light theme |
  | `--rubber-rim` | `rgba(255,255,255,.14)` | — |
  | `--steel` | `#7D8085` | — |
  | `--steel-hi` | `#A9ACB1` | — |
  | `--line` | `rgba(20,20,22,.10)` | — |
  | `--line-2` | `rgba(20,20,22,.28)` | — |
  | `--text` | `#141416` | — |
  | `--text-2` | `#55555A` | — |
  | `--text-3` | `#76767C` | — |
  | `--accent` | `#D63B2D` | — |
  | `--accent-ink` | `#FFFFFF` | Bold 17 only, ≈ 4.6:1; otherwise `#170807` |
  | `--accent-t` | `#B32A1D` | — |

- **Accent rules.**
  - Red is used for exactly three things, and only one is visible per viewport: the CTA or ✓ key, the live increment plates, and the rest arc.
  - Day families get no colour. They are named in type.
  - Success is not green; it is the plate turning `--rubber` (done).
  - Danger is `--accent-t` with a text label.
- **Surfaces, radii and shadows.**
  - Radii: 22 for cards and sheets, 14 for rows and keys, 999 for pills. Concentric nesting.
  - Dark: steps of `--surface`, plus `inset 0 1px 0 rgba(255,255,255,.05)`.
  - Light: `0 1px 0 rgba(255,255,255,.8) inset, 0 1px 2px rgba(0,0,0,.06), 0 10px 28px rgba(0,0,0,.06)`.
  - **Knurl** is the only texture: a diamond hatch, `repeating-linear-gradient(45deg, rgba(0,0,0,.10) 0 1px, transparent 1px 4px)` crossed with −45deg. It appears on exactly 2 controls: the ✓ key and the home CTA, as a 24 px-wide band at each end of the key, never under the label.
  - Press: `translateY(1px)` + `inset 0 2px 4px rgba(0,0,0,.25)` + `navigator.vibrate(8)`.
  - Glass: the tab bar only.
- **Iconography.** 24 grid, 1.5 px stroke, square joins, round caps. The active icon is filled. Custom icons: plate (front view), bar, rack, dial. Use XS glyphs in place of icons where a load is meant.
- **Motion.**
  - On a weight change, plates slide on or off from the sleeve end (spring 400/30, about 220 ms). The collar "clicks" (2 px overshoot) with `vibrate(8)`. The numeral's wdth pulses 140→155→140 over 180 ms, like a stamp, while the digits roll vertically.
  - ✓: the M glyph shrinks into its S slot in the rack (shared-element morph, 260 ms ease-out).
  - Rest: the arc drains linearly. At 0:00 the rim pulses once.
  - Reduced motion: crossfade only.
- **«S.» icon.** The full stop becomes a front-view plate: an `--accent` disc with a 28% hub hole and a 1 px rim line, sitting on the baseline. The serif S is ink on `#101011` (dark) or `#F2F1EE` (light).
- **Wordmark.** «Spotter.» in Golos 600 with the plate dot.

### Render plan (390 × 844; y in px)
1. **Home, no photo** (`home-nophoto.html`)
   - 54–98: wordmark «Spotter.» left (17/600); avatar 32 right; date «Середа, 2 грудня» 13 `--text-2` under the wordmark.
   - 122: kicker «СЬОГОДНІ · 2 З 3».
   - 140–204: «Ноги», 64/800 wdth 150.
   - 212: «5 вправ · ~50 хв · Back Squat 3 × 5», 15 `--text-2`.
   - 252–364: XL glyph of 77,5 kg, centred, with the new 1,25 pair (75 → 77,5) in `--steel-hi` (not red; red is the CTA here).
   - 372: left «77,5 кг» (Science Gothic 34/700 wdth 130); right «+2,5 від минулого» 15 `--text-2`, baseline-aligned.
   - 420–476: CTA «Почати тренування» (`--accent` fill, knurl bands, 56).
   - 508: section «Тиждень» (Golos 13/600 `--text-2`).
   - 528–608: 7 columns, each 44 wide.
     - Each column has its weekday label at the bottom («Пн»…«Нд», 12).
     - Done (Mon): a vertical S stack whose height = session tonnage (9,1 т).
     - Today (Wed): a 1.5 px `--accent` ring outline with an `--accent-t` label.
     - Planned (Fri): an outline stack.
     - Rest days: a 12 px hairline.
   - 632–700: ruled row «Остання сесія»: XS glyph, «Пт · Жим», right «9,4 т · 48 хв».
   - 760–844: tab bar (Дім active).
   - **No empty band**: the content ends at ≥ 700.
2. **Set logging** (`set.html`)
   - 54–98: ✕ (44); centre «Back Squat · 1 / 5» with 5 progress segments below it (the first is 3/5 filled); right «18:42» (Science Gothic 15 wdth 120).
   - 112: kicker «ПІДХІД 3 З 5 · РОБОЧИЙ».
   - 132–220: M glyph of 77,5, with the live increment pair (1,25, the step from 75) in `--accent`.
   - 236–300, two underlined live inputs:
     - Left: «77,5» 72/700 wdth 140, with «кг» 15 `--text-2`.
     - Right: «5» 72, with «повт» 15.
   - 312–356: steppers, each attached under its own numeral, labelled implicitly by position and explicitly with a 12 px caption («кг», «повт»). Left group «−2,5 | +2,5», right group «−1 | +1». Each key is 44 × 44, `--surface-2`, r14.
   - 384: the «Рама» rack row label.
   - 404–480: 5 S slots, 64 wide, gap 10:
     - Two warm-ups (opacity 55%), captions «20 × 8» and «50 × 5» in `--text`.
     - Live slot: accent outline, «77,5 × 5» in `--accent-t`.
     - Two pending slots: outline, «77,5 × 5» 15 `--text-3`.
     - All captions are 15 px. Only colour and fill separate the states.
   - 500: «Минулого разу 75 × 5 · рекорд 80 × 3», 13 `--text-2` (one line, no duplicate column).
   - 676–740: ✓ key «Зарахувати підхід» (64, full width, accent, knurl).
   - 756–800: three text buttons, «Техніка · Замінити · Біль», 15 `--text-2`.
3. **Rest timer** (`rest.html`)
   - 54–98: the same header as set.
   - 130–430: a 300 px dial.
     - Outer rim: 2 px `--line-2`.
     - Rubber ring: 40 px `--rubber`, with a 1 px rim highlight.
     - Rim lettering on a circular path: «ПАУЗА · 2:00 · SPOTTER ·» (11 px caps Science Gothic wdth 115, 30% `--text`), like the moulded text on a bumper plate.
     - Accent arc: 4 px on the rim, 0:48/2:00 remaining, round caps.
     - Steel hub: 72 px, `--steel` with a 1 px `--steel-hi` inner ring.
     - Centre: «0:48» 88/700 wdth 150.
   - 452: «Минуло 1:12 · пауза 2:00», 15 `--text-2`, centred.
   - 492–548: a 3-way segmented bar «−15 | Пропустити | +15», 56 high, `--surface-2`, r14, with hairline dividers.
   - 580: «Далі».
   - 600–660: S outline glyph, «Підхід 4 · 77,5 × 5», «Було 75 × 5» 13 `--text-2`.
   - 712–768: CTA «Почати підхід» (56, `--surface-2` fill with a `--text` label; the accent is spent on the arc).
4. **Stats / progress** (`stats.html`)
   - 54–110: large title «Прогрес».
   - 122–166: segmented «Сила · Обсяг · Історія» (Сила on).
   - 190: «Back Squat» 22/600, with a chevron for the exercise picker.
   - 220: «80 кг», 34/700 wdth 130; «+15 кг за 8 тижнів», 15 `--text-2`.
   - 270–430, the **plate wall**:
     - 8 vertical S glyphs (rotated 90°: plates stacked bottom-up, height ∝ load), baseline at 430, spaced 40.
     - The PR week (80) has an accent tick. The other weeks are `--rubber` in dark and `--rubber` on white in light.
     - Labels under each column: «жов» to «лис» week dates, 12 `--text-2`.
     - The value sits above the PR column only: «80».
   - 470: «Тоннаж за тиждень».
   - 496–600: 8 tonnage stacks of 6 px plate segments (values 6,8 · 7,4 · 7,9 · 8,3 · 8,1 · 8,9 · 9,4 · 9,8 т). The last value is labelled.
   - 624–744: ruled «Рекорди» list (3 rows, 56), each with an XS glyph:
     - «Back Squat», 80 × 3 · 26 лис
     - «Bench Press», 60 × 5 · 21 лис
     - «Deadlift», 110 × 3 · 14 лис
   - Tab bar.
5. **Settings list** (`list.html`)
   - 54–98: back «‹ Профіль» (44 high, 17).
   - 106: large title «Налаштування».
   - Section heads are a Science Gothic 12/600 wdth 115 caps kicker in `--text-2`, with 32 above and 8 below. This replaces r2c's serif italic, re-skinned.
   - «ГРАФІК»: «Днів на тиждень» 3; «Дні» Пн · Ср · Пт; «Спліт» Тяга · Жим · Ноги.
   - «ЗАЛ»: «Місце» Зал; «Обладнання» Усе доступне; **«Диски»**, a row of 7 XS front-view plates (25 20 15 10 5 2,5 1,25) where available plates are filled and missing ones are outline. This is the plate inventory that drives the plate maths; it is the direction appearing in a utility screen.
   - «ПАУЗА»: «Тривалість» 2:00; «Вібрація», toggle ON.
   - «ВИГЛЯД»: «Тема» Системна.
   - Rows are 52 px with hairlines, values in `--text-2` right-aligned, and chevrons 1.5 px `--text-3`.
- **Photo hero (home and finish).** The photo is a grey duotone (ink `#101011` → `#C9CBCF`) in the top 360 px with a 96 px fade into `--bg`. The XL glyph sits **on flat `--bg`** below the fade and acts as the caption. On finish: «Готово» 64/800 wdth 150, then the 3-up ruled stats (Тривалість 52 хв · Обсяг 9,8 т · Рекорди 1), then the PR XL glyph with an accent tick.

---

## B. `score`: «Партитура» (the session written as music)

**Core idea.** Each exercise is a stave and each set is a note.
- **Stem height** = load relative to e1RM. **Crossing ticks** = reps, with every 5th tick longer, like a tally.
- A session is a page, the week is a score, and 12 weeks is a ridgeline of the user's own training.
- The surface is monochrome bone on slate. Large numerals are **thin** (Geist 200–250), a voice no previous direction used.
- The only colour is **stage amber** on the note being played now. The glyph is drawn lines, not filled shapes: generative, calm and precise.

### Glyph grammar: the set note
- **Stem.** 2 px wide. Height h = 20 + 60 × (kg / e1RM) px at M scale.
- **Rep ticks.** 10 px wide, 1.5 px thick, spaced 5 px from the bottom up. Every 5th tick is 16 px.
- **Warm-up.** Shorter stem with hollow ticks (outline).
- **States.**
  - Done: `--text`.
  - Live: `--accent`. Ticks draw in one by one as reps change.
  - Pending: dashed `--line-2` stem with no ticks.
  - PR: a 6 × 2 px `--accent` cap above the stem.
- **Stave.** A 1 px `--line` baseline. The exercise name sits left in Geist 13/500 `--text-2`.
- **Scales.**

  | Scale | Size | Used for |
  |---|---|---|
  | XL | Page of 5 staves, 358 × 220 | Home |
  | M | Single stave, 358 × 120 | Set and rest |
  | S | Stave 120 × 32 | History rows |
  | XS | Note cluster 24 × 14 | Inline |

- **Data-viz language.**
  - **Ridgeline.** 12 weekly lines stacked 14 px apart. Each line peaks at each session, with amplitude = volume. Lines are 1 px `--text`, filled with `--bg` underneath to occlude (Unknown Pleasures). PR peaks get a 4 px amber dot.
  - **e1RM line.** 1.5 px `--text-2`, with a set note drawn at each session's top set.
  - Rest is a **fermata**: an arc over the gap between the last note and the next ghost note. The gap's length is the remaining time.
  - No fills, no gradients.

### Tokens
- **Fonts.**
  - **Geist** variable (wght 100–900) for UI and display, **Geist Mono** 500 for at most 3 data labels per screen. Cyrillic was redesigned in v1.7. Load from jsDelivr `@fontsource-variable/geist@5` and `@fontsource-variable/geist-mono@5`.
  - Test string: «ДЖЇЄҐ’ 0123456789 77,5».
  - Use `tnum` everywhere.
- **Type scale (size/line-height, weight, tracking).**

  | Role | Size / line-height | Weight | Tracking |
  |---|---|---|---|
  | Timer | 120/0.9 | 200 | −0.04em |
  | Day title | 96/0.9 | 250 | −0.045em |
  | Live numeral | 80/0.9 | 250 (live), animates to 400 on edit | — |
  | Stat | 40/1 | 300 | — |
  | Large title | 34/1.1 | 500 | −0.02em |
  | Title | 22 | 500 | — |
  | Body | 17/1.4 | 400 | — |
  | Callout | 15 | 400 | — |
  | Label | 13/500 Geist Mono | — | 0.02em |
  | Caption | 12 | 500 | — |

- **Dark palette.**

  | Token | Value | Note |
  |---|---|---|
  | `--bg` | `#121416` (slate) | — |
  | `--surface` | `#1A1D20` | — |
  | `--surface-2` | `#24282C` | — |
  | `--line` | `rgba(236,233,226,.10)` | — |
  | `--line-2` | `rgba(236,233,226,.24)` | — |
  | `--text` | `#ECE9E2` (bone) | — |
  | `--text-2` | `#A4A6A7` | ≈ 7.2:1 |
  | `--text-3` | `#7C8083` | ≈ 4.3:1 |
  | `--accent` | `#F2B13A` (stage amber) | — |
  | `--accent-ink` | `#16130C` | ≈ 10:1 |
  | `--accent-t` | `#F2B13A` | — |

- **Light palette.**

  | Token | Value | Note |
  |---|---|---|
  | `--bg` | `#F5F4F0` | — |
  | `--surface` | `#FFFFFF` | — |
  | `--surface-2` | `#EBEAE5` | — |
  | `--line` | `rgba(21,23,26,.10)` | — |
  | `--line-2` | `rgba(21,23,26,.28)` | — |
  | `--text` | `#15171A` | — |
  | `--text-2` | `#565A5E` | — |
  | `--text-3` | `#777B7F` | — |
  | `--accent` | `#E39A12` | Fill, with ink `#16130C` |
  | `--accent-t` | `#9A6300` | Amber as text/strokes on paper, ≈ 4.9:1. Live notes use `--accent-t` |

- **Accent rules.** Amber = now: the live note, the CTA or ✓, the fermata, and the PR dot. The CTA and the live note share a viewport only on the set screen, where they mean the same act.
- **Surfaces, radii and shadows.**
  - Content sits directly on the page; there are almost no cards.
  - Sheets: r28 `--surface-2`.
  - Keys: r14.
  - Radii: 28 sheets, 14 keys/rows, 999 pills.
  - Dark: no shadows. Light sheets: `0 1px 2px rgba(0,0,0,.05), 0 12px 32px rgba(0,0,0,.07)`.
  - Glass: the tab bar only.
  - No texture.
- **Iconography.** 24 grid, 1.25 px stroke, round caps and joins; active icons are filled. Custom icons: note, stave, fermata.
- **Motion.**
  - Ticks draw on (stroke-dashoffset, 90 ms each).
  - The stem grows with a spring (300/26).
  - Live digits roll, then settle with a 1-frame overshoot, and their weight eases 250→400. Geist has no GRAD axis, so use fixed-width tnum cells to keep the layout stable.
  - Exercises change with a horizontal page turn (320 ms ease-out).
  - The fermata gap shrinks linearly.
  - Reduced motion: fade.
- **«S.» icon.** The serif S in bone on slate. The full stop becomes a short amber note: a stem plus 2 ticks, 1:3, sitting on the baseline.

### Render plan
1. **Home, no photo.**
   - 54–98: wordmark and date.
   - 120: Geist Mono label «СЕРЕДА · 2 З 3».
   - 136–222: «Ноги», 96/250.
   - 232: «5 вправ · ~50 хв».
   - 268–488: an XL page of 5 staves (Back Squat, Romanian Deadlift, Leg Press, Lunge, Calf Raise) with today's planned sets as pending notes. Back Squat shows last week's sets as faint done notes beneath (at 40% opacity), so the page reads as "the score you'll play".
   - 508–564: CTA «Почати» (amber).
   - 596–676: the week as 7 S staves of note clusters, with today ringed in amber.
   - 700: «Остання сесія» row.
   - Tab bar.
2. **Set logging.**
   - The same header (✕, segments, 18:42).
   - 112–232: M stave «Back Squat». Five notes, each with «20 × 8 / 50 × 5 / 77,5 × 5 …» in 13 Geist Mono below; the live note is amber with 5 ticks.
   - 260–340: «77,5» 80/250 with «кг», and «5» with «повт», both underlined. Steppers under each with a caption.
   - 470: «Минулого разу 75 × 5 · рекорд 80 × 3».
   - 676–740: ✓ «Зарахувати підхід» (amber).
   - Then the secondary text buttons.
3. **Rest timer.**
   - The same header.
   - The same M stave, with note 3 now done (bone). An amber fermata arcs from note 3 to the ghost note 4; the stave segment beneath it drains right-to-left.
   - 300–420: «0:48» 120/200, centred.
   - 440: «Минуло 1:12 · пауза 2:00».
   - 490: 3-way bar «−15 | Пропустити | +15».
   - 590: «Далі: підхід 4 · 77,5 × 5 · було 75 × 5».
   - 712: CTA «Почати підхід».
4. **Stats.**
   - «Прогрес» and the segmented control.
   - 180–440: a **12-week ridgeline** (the hero) with month labels on the left in 12 `--text-2`, and amber PR dots.
   - 470: «Back Squat · 80 кг» 40/300.
   - 510–620: an e1RM line with notes.
   - 640–750: «Рекорди» list with S staves.
5. **Settings.**
   - The r2c ruled list. Section heads are Geist 13/600 `--text-2` caps 0.06em.
   - The «Пауза 2:00» row shows an XS fermata.
   - Pill toggle.
- **Photo hero.** A slate duotone (`#121416` → `#ECE9E2`) with a fade. Stave hairlines overprint the bottom 64 px of the photo and continue onto flat `--bg`, where the notes sit.

---

## C. `atlas`: «Атлас» (the body, engraved)

**Core idea.**
- **The figure.** An anatomical figure drawn like a banknote or atlas engraving. Each muscle is filled with parallel hatching whose **density encodes this week's load** and whose **angle follows the fibre direction**. Recovering muscles have open, sparse lines; fresh muscles have tight lines.
- **Colour.** The only colour is the **muscle-family ink**: six OKLCH-matched hues at equal lightness, used only as hatch ink.
- **Where the figure appears.** It is the hero of the photo-free home, it shrinks to a header emblem on the set log, and it breathes during rest.
- **Charts.** Charts are hatched too, never gradient-filled.

### Glyph grammar
- **Hatching.** An SVG `<pattern>` per muscle, clipped to the existing `bodymap-paths.js` shapes.
  - Line 0.75 px at M. Spacing 6 px (untrained) → 2.5 px (≥ target volume).
  - The angle comes from the per-muscle fibre table (e.g. quads 80°, pecs 15°).
  - The outline is a 1 px `--text-2` contour.
  - Untrained muscles: no hatch, outline only.
- **States.**
  - Today's target muscles: family ink.
  - Others: hatched in `--text-3`.
  - Live muscle (set log): family ink plus a slow line-spacing "breathe" (±0.3 px).
- **Scales.**

  | Scale | Size | Used for |
  |---|---|---|
  | XL | Front + back figure, 2 × 150 × 320 | Home |
  | M | Region crop, 200 × 200 | Rest |
  | S | Figure emblem, 44 × 88 | Set header |
  | XS | Muscle swatch, 16 × 16 hatched square | Lists, chips |

- **Data viz.**
  - **Hatched bars.** Volume per muscle: 13 rows, bar length = sets, hatch density = intensity.
  - **Specimen calendar.** A month grid where each day is a 12 × 24 mini-figure, hatched where trained.
  - **Line charts.** 1.5 px ink, with the area under the line hatched at 4 px spacing in 20% ink.

### Tokens
- **Fonts.**
  - **Roboto Flex** variable (12 axes, Cyrillic verified), used for everything. Display at opsz 144, wght 300, wdth 100. Live numerals use the **GRAD** axis −50→+150, so the live state is bolder with no width jump (this fixes r2b's "numbers jump"). UI at opsz 17, wght 400/600.
  - **IBM Plex Mono** 500 (Cyrillic) for at most 2 anatomical labels per screen.
- **Type scale.**

  | Role | Size / line-height | Weight | Other |
  |---|---|---|---|
  | Timer | 112/0.9 | 250 | — |
  | Day title | 72/0.95 | 300 | wdth 112 |
  | Live numeral | 72 | 400 | GRAD 150 |
  | Stat | 36/1 | 350 | — |
  | Large title | 34 | 600 | — |
  | Title | 22 | 600 | — |
  | Body | 17/1.4 | — | — |
  | Callout | 15 | — | — |
  | Footnote | 13 | — | — |
  | Caption | 12 | — | — |

- **Dark palette ("night paper").**

  | Token | Value |
  |---|---|
  | `--bg` | `#111211` |
  | `--surface` | `#191A19` |
  | `--surface-2` | `#232423` |
  | `--line` | `rgba(238,237,232,.09)` |
  | `--line-2` | `rgba(238,237,232,.24)` |
  | `--text` | `#EEEDE8` |
  | `--text-2` | `#A6A69F` |
  | `--text-3` | `#7D7D77` |

  Family inks at OKLCH L .74 C .12; the builder verifies the hex values from these OKLCH values:

  | Family | OKLCH hue | Approx. hex |
  |---|---|---|
  | Push | 32° | `#EE8A70` |
  | Pull | 300° | `#B39CEE` |
  | Legs | 82° | `#E3B45C` |
  | Core | 350° | `#E890B4` |
  | Arms/Shoulders | 180° | `#5DC4B2` |
  | Full | 145° | `#86C98E` |

  - CTA: `--text` fill with `--bg` label. The action is ink; the colour belongs to the body.
- **Light palette ("banknote paper").**

  | Token | Value |
  |---|---|
  | `--bg` | `#F4F2EA` |
  | `--surface` | `#FBFAF5` |
  | `--surface-2` | `#EAE7DC` |
  | `--line` | `rgba(27,28,26,.10)` |
  | `--line-2` | `rgba(27,28,26,.28)` |
  | `--text` | `#1B1C1A` |
  | `--text-2` | `#575850` |
  | `--text-3` | `#7A7B72` |

  Family inks at L .56 C .13: Push `#B9533A`, Pull `#7454C2`, Legs `#9A6A12`, Core `#B04877`, Arms `#1E7F70`, Full `#3F8447`.
- **Accent rules.**
  - Today's family ink is the live state; the target muscles use the same ink.
  - Other families' inks appear only in the progress charts and the calendar, never in chrome.
  - There is no orange or red brand accent.
- **Surfaces.** Paper-flat. Cards r20 `--surface` with no border. Light: `0 1px 2px rgba(0,0,0,.05)`. Dark: surface steps only. Sheets r28. Glass: the tab bar only. Texture is the hatching only.
- **Iconography.** 1.25 px engraved-feel strokes, with an optional single 0.75 px inner hatch on the filled active state.
- **Motion.**
  - Hatching draws in like an engraving pass (lines sweep along the fibre angle, 600 ms, once per day).
  - The live muscle breathes.
  - On ✓, the line spacing tightens one step (a visible "the muscle got the work").
  - During rest, the spacing slowly relaxes in sync with the countdown.
  - Reduced motion: static.
- **«S.» icon.** The serif S is engraved: a 1 px parallel hatch inside the letter's thick strokes. The full stop is a solid Legs-amber dot. Use a solid S below 40 px, because the hatch would drop out.

### Render plan
1. **Home, no photo.** Header, then «СЕРЕДА · 2 З 3» and «Ноги» 72/300.
   - 250–570: an XL front + back figure. Quads, glutes, hamstrings and calves are in Legs ink at their trained density. Others are `--text-3` hatched by recovery. Two Plex Mono callout leaders: «Quads · 6/10 підх.» and «Back · відновлено».
   - 590: CTA «Почати» (ink).
   - 660: «Остання сесія».
   - Tab bar.
2. **Set logging.**
   - Header with the S emblem (quads in ink) at right.
   - «Back Squat» 22/600.
   - Live «77,5» / «5» at 72 GRAD 150, underlined, with steppers captioned.
   - The set list is ruled rows. The done tick is a 16 px XS hatched square in Legs ink. The pending tick is an outline square. All values are 17 px.
   - ✓ key (ink fill, 64).
3. **Rest.**
   - The same header.
   - 120–400: an M crop of the quads, where the hatching relaxes as time passes.
   - «0:48» 112/250 overlaid on the lower third, on a `--bg` 80% band.
   - Then «Минуло 1:12 · пауза 2:00», the 3-way bar, «Далі» and the CTA.
4. **Stats.**
   - «Прогрес».
   - Hatched volume bars for 13 muscles (the hero).
   - A specimen calendar for November.
   - A Back Squat e1RM line with hatched area.
5. **Settings.** The r2c ruled list. Section heads are Roboto Flex 13/600 caps. Equipment and «Обмеження» rows have XS hatched muscle swatches where relevant.
- **Photo hero.** A mono photo with a 96 px fade. The S emblem sits at the top-right of the photo; the XL figure is not shown when a photo is used.

---

## Pick: `plates`

**`plates` is the direction that can reach 9.7.** Reasons:
1. **It answers the critic's question literally.** A logged set looks like the loaded bar, which no tracker draws (references §R3: category gap).
2. **The ornament does a job.** Plate maths from the user's own inventory is a real feature, so the glyph can never feel decorative. This is Flighty's "the real-world analogy is the system" and Tide Guide's "the chart is the hero".
3. **One glyph at four scales covers every photo-free screen.** XL on home and finish, M on the live set, S in the rack, plate wall and history, XS in lists and settings. That is Oura's three-level framework applied to an object everyone in a gym recognises.
4. **The material depth is earned, not draped.** It comes from rubber, steel and knurl, plus one physical ✓ key with press travel and haptics, as (Not Boring) does. Glass stays on the tab bar per HIG.
5. **Discipline is built into the metaphor.** Red = the 25 kg plate = now, one use per viewport. There is no rainbow and no blue. That satisfies DESIGN.md's long-standing wish for a "plate-loading barbell" visual without the childish clip-art risk, because the geometry is exact, not illustrated.

**Risks and the gate.**
- **Kitsch or skeuomorphism.** Use only two material cues (a 1 px rim highlight and knurl on two controls); no photoreal plates.
- **Science Gothic tabular figures.** Verify them in the first sample.
- **Plate-wall legibility at S scale.** The critic must check it at 1x.

`score` is the runner-up: the safest elegance and the easiest to render crisply, but music notation is a metaphor users have to learn and it doesn't say "strength" by itself. `atlas` has the highest ceiling as an illustration, but its quality depends on the anatomy artwork, and six inks risk the r2 "rainbow" note.

**Recommended sampling.** Render `plates` (all 5 samples × dark and light, plus the icon) and `score` (home, set, rest and stats, dark only, as a control). Gate both on the four photo-free screens scoring ≥ 9.5, and only then add the photo hero.
