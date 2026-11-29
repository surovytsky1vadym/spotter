# Spotter v2 critique panel (round 2)

Date: 29 Nov 2026. Inputs: fresh shots from `tests/v2-shots.mjs` (Builder A, 36 screens × iPhone 15 / SE × dark / light → `shots/v2/`), `tests/v2-b-shots.mjs --quick` (Builder B, 24 screens × 4 → `shots/v2b/`), a new persona script `tests/critic-personas.mjs` (8 interviewees with realistic quiz answers, check-in values and pain flags → `shots/critic/`), source in `app/js` and `app/css`, DESIGN.md, the v1 critique, A1 interviews, A2 value map, A3 metrics, A4 story map.

Both scripts ran clean: no console errors or CSP violations. The only automated flag is "overflow on tab-library: button.b-chip → 421…". It's a false positive (the chips sit in a horizontal scroller), so ignore it, or exclude `.b-chips` from the overflow check.

Headless WebKit doesn't render `backdrop-filter`, so glass looks flatter here than on a device. I don't mark blur down. Where content shows through a sheet and hurts legibility, I do.

Severity: **P0** breaks the promise or the spec, **P1** is a visible polish or UX defect, **P2** is nice to have. Effort: **S** < 2 h, **M** half a day, **L** 1–2 days.

---

## 1. Verdict

v2 is a real jump from v1. Nobody will say "Google Calendar" now: the dark canvas, the ember accent, Sofia Sans italic display type and the photo covers give it an athletic identity. Onboarding, Home and the Activity cards are the best screens. They look like a premium fitness app on a first glance, but not on a second.

It is **not** App Store-featured yet. Three things hold it back:

1. **The core loop is weaker than the wrapper.** The active-workout screen, where users spend 45 minutes, is a scrolling document. On an iPhone 15 the set table starts below the fold (`ip15-dark-22-live-0`), and on an SE it's a full screen away (`se-dark-22-live-0`). Strava's and Apple Fitness's in-session screens put one big live thing in the middle. Ours puts a video teaser, three cue lines and two pill buttons there.
2. **Third-party YouTube thumbnails are the main imagery in half the app.** They bring clickbait text ("you've just done THE PERFECT BENCH PRESS", "> 60s How-to", "ABLE FAC PULLS"), royal-blue gym walls and hot-pink banners. That breaks "no blue anywhere" and the one-accent rule on Library, Picker, Preview, Reveal and Home. The curated hero photos are excellent, and these thumbnails undo them.
3. **Two builders, two design systems.** Headers, chips, check marks, avatars, stat labels, buttons and section rhythm differ between A's and B's screens (full list in §2.0). Each screen is fine on its own, but moving between tabs shows the seams.

**Single biggest gap:** the active workout is not designed as an *instrument*. Make the set table and the current set the hero: a sticky "now" set with big steppers and ✓ above the fold. Move video and cues behind a chip. Until that's done, "match the complexity of Strava" is false where it matters most.

### Scores (honest, 10 = App Store "App of the Day" level)

| Screen | Score | One-line reason |
|---|---|---|
| Welcome / carousel | **7.5** | Strong photo, great display type, clear CTA. Consent paragraph is long and grey-on-photo. |
| Quiz (goal, level, location) | **7** | Photo-backed choices work. Radio ring is a 1.5px hairline, hard to see on photos. |
| Quiz equipment | **6** | Six 210px cards for six toggles, the grid runs under the CTA, and the "Machines" glyph is illegible. |
| Quiz days | **7** | Big numerals and a live week strip: good. |
| Quiz injuries | **6** | Brief asked for a body silhouette. It's chips. |
| Quiz nickname | **6** | Double focus ring (border plus outline) looks like a bug. Most of the screen is empty. |
| Split picker | **5.5** | Week-strip pills clip their labels ("LOW", "Push"). The "Під твої 3 дні" badge repeats on every card. |
| Building your plan | **4.5** | Flat rounded rectangles on a stick, not "realistic bumper plates". Three colours read as a toy. |
| Plan reveal | **6** | Nice carousel, but day 1/2/3 cards are identical for FB×3, the meta line is hidden under the CTA, and the thumbnails are clickbait circles. |
| Home (empty) | **6.5** | Hero card is great. Below it is a generic stack, and "Сьогодні в плані" repeats the hero. |
| Home (with data) | **6.5** | After you train it doesn't say "done today". It offers Pull Day minutes after Push Day. |
| Check-in | **6.5** | Big sleep number is lovely. Energy "4" turns **lime green**, a colour that isn't in the palette. |
| Preview | **6** | "0 з 20 підходів" before you start is noise. The rows are good. "Скасувати тренування" in red is alarming before you've even begun. |
| Active workout (exercise page) | **4.5** | Set table below the fold, and the timer header is wasted (0:00). |
| Active workout (set table) | **6.5** | Big numerals, plate drop and rest island are good. Columns are misaligned and done rows lose their input boxes. |
| Rest timer island | **7.5** | Best micro-component in the app. In light mode the time digits are grey on black. |
| Swap sheet | **6** | Clear reasons, but "Тренажер зайнятий" is offered for a bodyweight glute bridge at home. Background text shows through. |
| Player sheet | **6** | YouTube chrome dominates, and the cue list behind it shows through. |
| Finish | **5** | Rainbow plates, a 2×2 "stat tile" template, "Рекорди 0" on a first workout, and a duplicate "Ідеально" label. The light-mode pink wash reads like an error. |
| Progress overview | **6.5** | Rich (bars, heatmap, body map, PRs), but "−51% до минулого тижня" mid-week is wrong-feeling, and the exercise thumbnails are empty grey squares. |
| Activity feed | **7** | Closest to Strava. The same Push photo repeats on every Push card. |
| History detail | **6.5** | Clear and complete. Can't edit, add a note or share. |
| Library | **4.5** | Two exercises per screen, clickbait thumbnails, two rows of chips with no hierarchy. Vlad's 20-minute search is still 20 minutes of scrolling. |
| Exercise detail | **6.5** | Good chart and cue card with a mini-map. The hero is a clickbait still. |
| Picker sheet | **6** | Functional. The "+" icon implies *add*, not *replace*, and it shows no last weight. |
| Profile | **6** | iOS-style rainbow icon tiles fight the one-accent rule. The SE header card breaks ("Ва…" truncation, 3-line date). |
| Settings sub-screens | **6** | Clean, but re-implemented: square checks vs A's round ones. |

Weighted average ≈ **6.1/10**. Target for "featured" is 8+ on Home, Workout and Finish.

---

## 2. Visual design

### 2.0 A vs B consistency audit (built in parallel, and it shows)

| Element | Builder A | Builder B | Fix (owner) |
|---|---|---|---|
| Tab-root header | Home: custom `.home-head` with the title at y≈22pt and a date kicker above | Progress/Library/Profile: `navHeader` with an empty 52pt bar, so the title sits at y≈95–110pt (≈90pt of dead black above "Прогрес", `i15-dark-01-progress`) | One large-title component for all four tabs: `padding-top: calc(var(--safe-t) + 8px)`, kicker line optional, 34/800 title, 20px gutter. Kill the empty compact bar until scroll. **A** (component) + **B** (adopt) |
| Buttons | `.btn`, `.btn-primary` (components.css) | `.b-btn`, `.b-btn-accent` (progress.css), duplicated with different shadow `0 10px 30px -10px rgba(255,90,31,.7)` | Delete `.b-btn*`, use `button()` from components.js. **B** |
| Chips | `.chip` 26px tall, 13px, dot `::before` | `.b-chip` 36px tall, 15px. Selected = **inverted white pill** (`background: var(--text)`) | One chip: 32px tall, 15/600, `--r-pill`. Selected = `--accent-soft` bg + `--accent-text` text, the same as quiz choices. **B** |
| Selected check | Quiz equipment: round 28px ember check | Settings equipment: **rounded-square** 24px check (`i15-dark-16-set-equipment`) | Reuse A's `.choice-mark` (B should import `equipmentStep` grid or a shared `equipGrid()`). **B** |
| Avatar | Gradient ember circle, upright SF initial (Home, quiz) | Dark circle, **italic Sofia Sans** initial with an orange halo (Profile). In Sofia italic «Д» reads as «A» (`p1-daria-09-profile`) | Use `avatar()` from components.js everywhere. The initial is always in the UI font. **B** |
| Stat labels | Finish: UPPERCASE kicker «ЧАС / ОБСЯГ / ПІДХОДИ / РЕКОРДИ» | History detail: sentence case «Тривалість / Обсяг / Підходи / Рекорди». Activity card: «Час» | Pick one: sentence case 13/600 `--text-2`, word «Час». **A+B** |
| Volume unit | Finish «6 000 кг» | Activity card and Home feed «6 т» for the same workout | Below 10 t show kg with a thin space: «6 000 кг». From 10 t, «12,8 т». One `fmtVolume()` in core/format.js. **A** owns format, **B** uses it |
| Week strip | Quiz split card: tiny 22×42 pills with italic short labels (clipped) | Profile: 48×48 squares, «Пн / Push» stacked | One `weekStrip()` component, 7 equal columns, 40px tall, label 12/700 upright. **A** |
| Section title | `.sect-title` 20/750 | B section titles 20/750, but section gap 40px vs A's 32px | `--section: 32px` everywhere. **B** |
| Off-scale type | — | 11px used 11× (progress, library, profile: heatmap labels, units) | Minimum 12px (`--fs-12`). **B** |
| Radii | `--r-row 14` | `12px`, `10px`, `16px`, `3px` ad hoc in library/profile/progress | Map to tokens: 12→14, 10→14 (rows) or 8 (tags), 16→20. **B** |
| Equipment names | "Machines", "Cables" (quiz, library chips) | Picker/exercise meta: "Machine", "Cable", "Bodyweight", "Barbell + Bench" | One label set. Use the plural EQUIPMENT labels everywhere and «Власна вага» → English "Bodyweight" only if it's added to the brief's proper-name list. It isn't, so use «Власна вага». **A** (labels.js `EQUIP`) |
| Muscle colours | Home chips: Shoulders coral (push family), Side delts teal (arms family) on the same Push card | Body map / list: same split | Delts are one family. Map `side_delts`, `rear_delts`, `shoulders` to `--c-arms` teal, or all to push. Never two colours for "shoulders" on one card. **A** (labels `MUSCLE_FAMILY`) |

### 2.1 Global

- **G1 (P1) YouTube stills are art-directing the app.** Fix: keep Shorts stills only on the *exercise detail video card* and the *player*. Everywhere else (Library grid, Picker, Preview rows, Home plan list, Reveal) use a **neutral rendered tile**: the muscle mini-map (`bodyMap({mini:true})`) on `--surface-2` with the muscle family colour at 0.9. Or crop the still to the centre 60% and apply `filter: grayscale(1) contrast(1.1)` with a `mix-blend-mode: luminosity` family tint. Either kills the blue walls and pink banners. **A+B, M**
- **G2 (P1) Colour discipline regressed.** The ember accent plus six family colours is right. On top of that you've added lime (energy 4), success green for done sets, rainbow finish plates, rainbow profile tiles and violet sleep sliders. Rules:
  - Done set = `--accent-soft` row + ember ✓, not green. Green is only for "PR ↑" deltas.
  - Energy scale = ember at 5 opacity steps, not a traffic light.
  - Finish plates = the **day family colour** only, at 3 tints.
  - Profile icon tiles = `--surface-2` squares with `--text-2` glyphs. One ember tile max (Invite).
- **G3 (P1) Dead space above large titles on B tabs** (see 2.0). It's the most visible inconsistency.
- **G4 (P2) Sheets show the content behind them.** With no blur, `--glass-strong` .94 still lets text bleed (`ip15-dark-27-player`, cues under the YouTube frame, «бо боліла» behind «Чому замінюємо?»). Set `--glass-strong: rgba(18,18,20,.98)` dark / `rgba(250,249,247,.98)` light as the no-blur fallback, and keep .94 only inside the `@supports (backdrop-filter)` block. **A, S**
- **G5 (P1) Contrast in light mode.** White on `--accent` (#FF5A1F) is 3.0:1. It fails AA for 17px/650 labels («Почати», «Готово», «До першого тренування» in light). Fix: in light, use `--accent-ink: #0A0A0B` (6.9:1), like dark. Or darken the gradient end stops to `#E54A10 → #C93C08` so white reaches 4.5:1. **A, S**
- **G6 (P2) Motion gaps visible in sequences:** the plan-reveal card has no stagger (every shot shows all five rows at full opacity at 1200ms), the finish stats show final numbers at 1500ms (count-up ends too early or doesn't run), and Home rings appear filled at 1200ms. That's fine, but nothing on Home moves after load. Add: ring fill on every tab return (900ms), hero Ken Burns (already on B hero, missing on A home), and a shared-element morph hero → check-in (the check-in header is the same photo, so `view-transition-name: day-cover` is free).

### 2.2 Onboarding

- **Welcome (7.5).** The consent text is 3 lines of 15px `--text-2` over the photo, and the scrim makes the bottom half grey-brown. Fix: cut it to one line, «Дані анонімні: код SP-XXXX, без пошти й телефону. Детальніше», with the link inline and 13px. Move «У мене є код відновлення» to a 13px text link under the CTA, without the icon. Increase the bottom scrim to `linear-gradient(180deg, transparent 40%, rgba(10,10,11,.92) 78%)`. **A, S**
- **Quiz progress row.** Eight segments plus a "1/8" counter plus a back chevron is too much. Drop the "N/8" text: the segments already say it. **A, S**
- **Goal/location cards.** The empty radio is a 1.5px `rgba(255,255,255,.35)` ring that disappears on bright photos. Use a 24px ring with a 2px stroke at .7 plus `box-shadow: 0 0 0 1px rgba(0,0,0,.3)`. The photos for "Скинути вагу" (crouched runner on a road) and "Тримати форму" (cropped legs) are weaker than "Набрати". Swap "Тримати форму" for a full-figure shot. **A + photo, S**
- **Equipment (6).** 2×3 cards at 210px tall each, and the last row slides under the footer button ("Тренажери" is half-hidden behind «Далі»). Fix: 3-column grid, 112px tall cards: 32px icon, English label 15/650, Ukrainian hint 12. Or a 2-column 88px list. Add `padding-bottom: calc(56px + 32px + var(--safe-b))` to the scroller so nothing sits under the CTA. Redraw the "machines" glyph (currently an unreadable L-shape): use a stack-of-plates-with-cable pictogram. Add a "Нічого, тільки власна вага" toggle on top for home users. Today they have to un-tick Dumbbells, which isn't discoverable. **A, M**
- **Injuries (6).** The brief promised a body silhouette. Use B's `bodyMap({view:'both', size:180})` with tappable zones, and keep the chips as an accessible fallback list below. This is a high-wow, low-cost reuse. **A, M**
- **Nickname.** Double focus ring: `.input:focus` sets `border-color: var(--accent)` and the global `:focus-visible` adds an outline. Remove one: `.input-hero:focus-visible { outline: none; }`. The avatar initial is "S" when empty. Use a neutral person glyph instead. **A, S**
- **Split picker (5.5).**
  - Week-strip labels clip: «LOW» overflows its 22px pill and «Push» touches the edges (`ip15-dark-11-quiz8-split`). Make the pills 40px wide minimum, or show the family colour only and put the short name as a 10px caption under it. Replace the cryptic abbreviations: CHST, DLTS, PS+L, PL+L, C+B, S+A. Use colour plus a two-letter code (CH, BK, SH, AR, P+L…) or no text at all.
  - The «Під твої 3 дні» badge is on *every* card in the first group. The group title already says it, so drop the per-card badge.
  - The check mark floats after the title; put it top-right (absolute, 16px inset).
  - **A, S**
- **Building (4.5).** Plates are flat rects with a 2px highlight. Draw bumper plates: a 3-ring radial, `rim: 2px rgba(255,255,255,.25)`, inner hub `#1a1a1d`, a slight 3D skew (perspective 600px, rotateY(-18deg)), and plates sliding on with a spring and a 60ms stagger. One family colour, three tints. Add a progress line under the headline, «Підбираємо 15 вправ під Barbell, Dumbbells…», with the items ticking in. **A, M**
- **Reveal (6).**
  - The card meta «5 вправ · 4×10» sits *under* the CTA (y≈1760/1970). Add `padding-bottom: 120px` to the rail, or shorten the cards to `min(62vh, 520px)`.
  - For FB×3 all three cards are identical (`p2-valeriia-02-reveal`). Either collapse identical days into one card with «×3», or introduce A/B variation (see F-list).
  - Thumbnails: see G1.
  - **A, S**

### 2.3 Home (A)

- Hero card: excellent. Two fixes:
  - The meta row wraps into 2 lines of chips (3 muscle chips plus 2 stats). Show max 2 muscle chips plus «+1».
  - The CTA «Почати» is redundant with the centre Train button. Keep the hero CTA, but make the tab-bar Train button open the same check-in with a morph, not a different route.
  - **A, S**
- **Training-done state is missing (P1).** After saving Push at 09:23, Home immediately shows «Наступне тренування PULL DAY · Почати» with the rings at 1/3 (`ip15-dark-32-home-data-full`). Apple Fitness and Gentler Streak would celebrate here. Fix: if a workout was saved today, the hero becomes a **"Done today" card**: the day cover in grayscale with an ember ✓ badge, «PUSH DAY ✓», «45 хв · 6 000 кг · 2 рекорди», CTA «Переглянути». Below it, a smaller «Далі: Pull Day, завтра» row. **A, M**
- «Цей тиждень» rings: good. The streak text «Почни серію цього тижня» wraps to 2 lines in ember. Make it 13px `--text-2` on one line: «Серія: 0 тижнів». Use ember only when > 0. **A, S**
- Recovery card: the empty-state body map is two near-black figures on near-black (`#1f1f23` on `#18181B`). Raise the base fill to `--surface-3` and the stroke to `--line-2`. Copy: see §4. **B (bodymap), S**
- «Сьогодні в плані» repeats the five exercises that the hero already summarises, then the preview repeats them again. Collapse it to a single row, «5 вправ · 4×10 · Barbell Bench Press, Overhead Press +3 ›», or remove it from Home. **A, S**
- Activity empty state: the photo contains the poster text «FOCUS ON YOUR GOALS», which competes with our headline (also on Progress empty, where it collides with «ПЕРША СТОРІНКА»). Replace the photo or crop it to the left 60%. **photo, S**

### 2.4 Check-in (A)

- Energy segment uses lime `#A3E635`-ish for "4" (`ip15-dark-18`). Lime isn't in the palette. Use ember with opacity by level: 1 → `--surface-3`, 5 → full `--accent-grad`. Show the selected label under the segment in 15/600 `--text`, not 17 grey. **A, S**
- Sleep: untouched state shows «7,5» in 30% grey with the thumb in the middle, and you must drag before «Почати тренування» works. A user who slept 7.5 h has to wiggle the thumb. Make a tap on the thumb or the number commit the value, and say «Торкнись, якщо 7,5 год». **A, S**
- Pain list: good. On SE only the sleep card is visible above the fold. Compress the card paddings from 24 to 20 and the number from 96 to 72px on `max-height: 700px`. **A, S**

### 2.5 Preview (A)

- Hero stats «5 вправ / 0 з 20 підходів / ~50 хвилин»: the 0 is meaningless before starting, and the column gaps are uneven (48/72px). Show «5 вправ · 20 підходів · ~50 хв» as one meta line, and keep the big numbers for the in-progress state. **A, S**
- The no-memory card «Ще немає збережених результатів.» is fine (spec message). The injury adaptation isn't shown when there are still 5 exercises (`shortNote` only when < 5), so Daria/Iryna/Vladyslav never see that knees or back were protected. See F3. **A, S**
- «Скасувати тренування» as a red text button between the list and «Поїхали» invites mis-taps and alarms. Move it into the "⋯" menu or the top-left chevron's confirm sheet. **A, S**
- The «4 × 10» right of the «Вправи» header is repeated on every row. Remove one. **A, S**

### 2.6 Active workout (A), the core screen

- **W1 (P0 for "wow", P1 for spec): reorder.** Current order: muscle chip → 2-line display title (88px) → swap reason → 2 buttons → 180px video card → «ТЕХНІКА» 3 cues → set card (starts at y≈1620/1970 on ip15; off-screen on SE). New order:
  1. Compact title row: exercise name 24/800 display, one line with ellipsis, plus muscle chip.
  2. The set card, immediately.
  3. A row of three 36px chips: «▶ Техніка» (opens the player sheet with cues under the video), «⇄ Замінити», «Пропустити».

  The swap reason becomes a 13px line under the title. This puts set 1 at y≈140pt. **A, M**
- **W2: a "current set" focus.** Highlight the first not-done row with a 1.5px ember ring and the stepper controls (`−2,5` / `+2,5` kg, `−1` / `+1` reps) at 44px. Typing into a 60px box between sets is slower than tapping. **A, M**
- Column headers «ПІДХІД КГ ПОВТ» don't align with the values: «КГ» sits 25px left of the weight digits, and «ПОВТ» is centred over the reps box while the values are left-aligned. Use one CSS grid for header and rows: `grid-template-columns: 40px 1fr 1fr 64px; column-gap: 12px`, with values centred in each cell. **A, S**
- Done rows drop the input box background and become a tinted strip (green). The weight number stays tappable for edits, but nothing says so. Keep the box shape at `--surface-3` .5 opacity in done rows. **A, S**
- The header timer shows «0:00» until the first ✓ and is the largest text on screen while useless. Start the elapsed timer on «Поїхали», or show «Вправа 1 з 5» large and the timer small. **A, S**
- Plates on the set-card barbell: all coral, which is fine (day family). But four identical plates plus a green ✓ plus an ember CTA is three accent colours at once (see G2).
- Toast «Остання вправа готова» covers the header timer and progress (`ip15-dark-28-live-last`). Toasts in the workout should dock *below* the progress segments (`top: calc(var(--safe-t) + 120px)`) or reuse the rest-timer island. **A, S**
- Rest island light mode: the digits are `--text-3` grey on the black island. Use `#F5F5F4` for the digits and the ember ring as is. **A, S**

### 2.7 Finish (A)

- Replace the rainbow 4-colour plates with the day family colour (Push = coral tints). The rainbow says "kids' app". **A, S**
- The 2×2 stat-tile grid is the generic template v1 was already criticised for (V7). Make **one hero number**: the volume «6 000 кг» at 96px display, with "+12% до минулого Push" under it. Put a 3-column inline meta line «1 хв · 20/20 підходів · 0 рекордів» under that. When there are 0 PRs, don't show a «Рекорди 0» tile. Show «Перший Push записано. Наступного разу тут будуть рекорди». **A, M**
- Fit rating bug: the centre label shows the *selected* text while the end labels are fixed. Selecting 5 gives «Ідеально … Ідеально» (`ip15-dark-30-finish-full`). Show only the selected label under the pills, or keep the end labels and drop the centre one. **A, S**
- Light mode: the radial `rgba(255,90,31,…)` wash over `#F4F3F1` reads pink, like an error banner. Use `radial-gradient(60% 50% at 50% 30%, rgba(255,138,61,.18), transparent)` and keep the background `--bg`. **A, S**
- "WORKOUT SAVED" in English inside a Ukrainian UI: it's a style choice, and I'd keep it only if it matches the other display headlines. They're Ukrainian on welcome («ПЛАН, ЯКИЙ ПАМ'ЯТАЄ ТЕБЕ») and building («СКЛАДАЄМО ТВІЙ ПЛАН»), so use «ЗБЕРЕЖЕНО» or «ГОТОВО». **A, S**
- The share card section is a thin row at the bottom. Show the rendered card as a 9:16 thumbnail (tap → Web Share). People share what they see. **A, M**

### 2.8 Progress (B)

- Header: see G3.
- «−51% до минулого тижня» on a Sunday after 2 of 3 sessions is demotivating and statistically unfair. Compare to the *same point last week* («За цей самий час минулого тижня: 14,1 т»). Or show the delta only when the week is closed, and until then «2 з 3 тренувань». **B, S**
- The stat row «2/3 тренування · 38 підходів · 101 хвилин · 14 усього»: «14 усього» has no noun. Use «14 тренувань усього», or drop it (Profile already shows totals). **B, S**
- Bar chart: good. The current bar label «12,8 т» collides with the avg dashed line label. Raise the label by 8px or hide the avg label when within 16px. **B, S**
- Heatmap: 12 weeks × 7 at ~22px cells is fine. The month labels («вер жов лис») are 11px: make them 12px. **B, S**
- «Вправи» list: the thumbnails render as **empty grey squares** in every full-page shot (`i15-dark-01-progress-full`). Either the lazy images never load when off-screen, or there's no fallback. Use the mini muscle map as the thumbnail (see G1). Name truncation «Barbell Bent-Ov…» at 15px: allow 2 lines. **B, S**

### 2.9 Activity / History (B)

- The best "Strava" moment in the app. Issues:
  - Every Push card uses the same photo, so a week of Push / Pull / Push looks like copy-paste. Rotate across the 2–3 photos per day type by `hash(wid)`, or render a **per-workout generative cover**: the muscle heat map of *that* workout over the family gradient. That's our "route map", and it's unique per session.
  - The «5 PR» amber pill is the only yellow in the app. Use ember.
  - **B, M**
- Detail: no edit, no notes, no share (see F-list). The stats 2×2 again: make it a row like the activity card. **B, S**

### 2.10 Library (B), weakest screen

- Two cards per viewport, with 320px-tall portrait YouTube stills. For "find an exercise fast" (Vlad), use a **dense list**: 64px rows with a 48px rounded thumbnail (mini-map, G1), the name 17/650, «Chest · Barbell + Bench» 13, and a chevron. Add a sticky alphabetical or muscle section index, Apple Music style. Offer the grid as a toggle at most. **B, M**
- Filters: muscle chips and equipment chips are in two unlabelled rows, and the selected «Усі» is an inverted white pill (see 2.0). Use one row: «Доступні мені» toggle, then **Muscle ▾** and **Equipment ▾** dropdown chips that open a sheet with the body map (tap a muscle). **B, M**
- Count «80 вправ» at 15px `--text-3` floats between the chips and the grid. Put it in the search placeholder: «Пошук серед 80 вправ». **B, S**

### 2.11 Exercise detail (B)

- Hero: the clickbait still under a 40% scrim. Pick the vertical `oardefault` frame from the middle of the Short (most are clean), or render the muscle map hero on the family gradient with the play button. Keep the Ukrainian name line (allowed here). **B, S**
- The «Техніка» card with its mini-map is good. The «Твій прогрес» chart: add the PR marker and the est. 1RM dashed line. The «Вага / 1ПМ / Обсяг» segmented control is good. **B, S**
- «У плані» toggles: the "off" knob is white on `--surface-3`, which is fine. **«Перша для Chest»** reads like a calque (see §4).

### 2.12 Profile & settings (B)

- Header card on SE: nickname «Ва…» truncated, «З нами з 15 жовтня» wraps to 3 lines, and the goal wraps to 3 (`se-light-13-profile`). Move the streak badge into the stats row (a 4th column or replace «годин у залі»), so the name block gets full width. **B, S**
- Rainbow icon tiles: see G2. iOS Settings does this, but Spotter's identity is "one hot accent". **B, S**
- Equipment settings: reuse the quiz component (square vs round checks). **B, S**
- Long nickname (24 chars, «Дмитро-Олександр К.»): check `p8-dmytro-09-profile`. The name should ellipsis at 2 lines, not 1.

### 2.13 Empty states

- Progress empty: «ПЕРША СТОРІНКА» over a photo with the poster text «FOCUS ON YOUR GOALS» right behind the headline. Swap the photo and fix the copy (§4).
- Home "no history": good structure, same photo issue.
- Library "nothing found": text only. Add the muscle map with «Спробуй інший м'яз» and tappable muscles.

---

## 3. Functionality vs Strava-level depth

Ranked by value to the 8 interviewees and to the North Star (workouts with check-in + saved memory per active user per week) and A3 activation (2nd personalised workout) / W4 retention / referral.

| # | Feature | Who asked (A1) | Metric it moves | Status in v2 | Effort |
|---|---|---|---|---|---|
| F1 | **Progressive-overload suggestion.** "Last time 40 kg × 10/10/10/10 → today try 42,5 kg" (+2,5 kg compound / +1 kg isolation when all reps were hit; hold when reps were missed; −10% after energy ≤ 2) | #3 "struggles with planned weights", #7 "pick correct working weights after a break", #8 "perfect intensity to progress safely" | NS (memory value), activation (2nd workout feels smarter) | Missing: prefill = last weight exactly | **M** |
| F2 | **First-session starting weights.** For returning/beginner users: suggest a conservative start (e.g. Bench 20 kg bar, DB 6–8 kg) plus an "RPE-lite" question after set 1: «Легко / Якраз / Важко» that adjusts the next sets | #8, #7, #1 "unsure how to dose intensity" | Activation, safety | Missing: empty weight boxes | **M** |
| F3 | **Visible injury/check-in adaptation.** One line per change: «Коліна: Squat → Glute Bridge», «Поперек: Deadlift → Leg Press» on the preview and finish | #1, #4, #7 (injuries broke their plans) | Trust → W4 retention | Logic exists, message hidden unless < 5 exercises | **S** |
| F4 | **Day A/B variation** (same day type, different exercise for the 2nd occurrence; keeps memory per exercise) | #3 "repetitive", #7 "workouts get boring" | W4 retention | Missing: FB×3 and U/L×2 repeat identical days | **M** |
| F5 | **Done-today state + weekly summary card** (Sunday or after the last planned session: «Тиждень: 3/3, 38 підходів, 2 рекорди, Back найсильніше») | #6 "when to rest", everyone | NS, retention | Rings exist; no closure moment | **M** |
| F6 | **Edit a saved workout** (fix a weight typo, add a forgotten set, delete) from history detail | #3 "forgets to record weights" | Data quality of memory (NS) | Missing | **M** |
| F7 | **Workout note + per-exercise note** («сідушка на 4», «лівий лікоть ок») shown next time on that exercise | #3, #7, #4 | Memory (USP) | Missing | **S** |
| F8 | **Substitution memory**: when the user picks X instead of Y twice, ask «Завжди ставити X замість Y?» → `prefs[muscle]` | #3, #4, #5 | Fewer swaps, activation | Manual "Перша для…" toggle exists only in the exercise detail | **S** |
| F9 | **Rest-day suggestion surfaced on Home** (logic exists in `restDaySuggestion`) with a "rest day" card and a 5-min mobility option | #6 explicitly, #5 | Retention (prevents churn after a bad week) | Present only after the trigger; not seen in any persona run on day 1 (expected) | **S** |
| F10 | **Achievements / milestones** (1st workout, 5 workouts, first PR, 4-week streak, 10 t lifted) as plate-shaped badges in Profile and the finish | Motivation (#7 "beginners don't believe in long-term results") | W4 retention | Missing | **M** |
| F11 | **Share card made visible and worth sharing** (generative heat-map cover, PRs, 9:16) + invite deep link with the referral code | A3 Referral | Referral rate | Exists but buried | **S/M** |
| F12 | **Plate calculator** (tap the weight → which plates per side for a 20 kg bar) reusing the plate visual | #2 (machines/equipment confusion), #8 | In-workout delight | Missing (the plate visual is decorative) | **S** |
| F13 | **Warm-up sets** (auto 2 ramp sets: 50% × 8, 70% × 5 for the first compound; not counted in volume) | #8 safety | Safety, trust | Missing | **S** |
| F14 | **Calendar planning** (choose actual training weekdays; Home says «Наступне: Ср») | #6, #5 | Habit → retention | The week strip is decorative; the rotation ignores weekdays | **M** |
| F15 | **Reminders** (PWA limits: iOS 16.4+ web push only when installed; otherwise "add to calendar" .ics for the chosen weekdays) | — | Retention | Missing | **M** (.ics **S**) |
| F16 | **Body measurements & bodyweight log** (weekly, smoothed trend that ignores ±3 kg noise) | #2 explicitly ("scales fluctuate ±3 kg"), #3, #7, #8 | Retention | Missing | **M** |
| F17 | **Supersets / circuits** for home users (Yulia: high-intensity bodyweight) | #6 | Session completion | Missing | **L** |
| F18 | **RPE** (full 1–10) | AI persona only; A1 reflections say real users don't know RPE | Low | Missing; do the 3-option "RPE-lite" in F2 instead | — |
| F19 | **Social feed / follow friends** | Nobody | Low for the course | Skip; the referral link is enough | **L** |
| F20 | **Onboarding personalisation echo** («3 дні · вдома · бережемо коліна → ось що прибрали з плану») on the reveal | #1, #4 | Trust | Reveal shows the plan but not the "why" | **S** |

Top five by impact per effort: **F3, F1, F8, F7, F5**.

---

## 4. Ukrainian copy edit

Rules applied: ти-voice, gender-neutral (no past-tense -в/-ла about the user), no calques, no AI tells (em-dash pairs, "і план підлаштується під тебе" pitch-speak, triads), proper names in English, spec messages verbatim.

### 4.1 Gendered (P1, must fix)

| Where | Now | Fix |
|---|---|---|
| checkin.js:38 sleep note | «Добре відновився» | «Сон у нормі» |
| exercise-info.js:158 | «Ти позначав біль у цій вправі, тому її немає в плані…» | «Тут була позначка «Біль», тому вправи немає в плані. Повернути можна в профілі.» |
| settings.js:175 | «Прибрана тобою» | «Прибрано вручну» |
| settings.js:192 | «…які ти прибрав з плану…» | «Вправи з позначкою «Біль» або прибрані вручну з'являться тут. Повернути можна будь-коли.» |
| profile.js:45 default nick | «Атлет» (masc.) | «Без імені», or show the SP code |

### 4.2 Proper names that must be English (DESIGN.md rule)

| Where | Now | Fix |
|---|---|---|
| labels.js `EQUIP` (picker, detail meta) | "Machine", "Cable", "Bodyweight" | Match EQUIPMENT: "Machines", "Cables". For bodyweight use «Власна вага» (not a listed proper name) |
| home.js muscle chips | ok | — |
| Equipment hints (quiz/settings) | «Штанга й стійка», «Гантелі», «Лава», «Турнік»… | Allowed as secondary hints, but «Блоки, кросовер» mixes a calque («кросовер»). Use «Блочні тренажери» |
| progress.js «М'язи за 7 днів» list | English ✓ | — |
| splits.js abouts | «Push, Pull, Legs: груди й плечі…» ✓ | — |

### 4.3 Calques, unnatural phrasing, AI tells

| Where | Now | Fix | Why |
|---|---|---|---|
| onboarding slide 1 body | «Ваги з минулого разу вже стоять у плані. Продовжуй з того місця, де зупинилися минулого разу.» | «Ваги з минулого тренування вже в плані. Продовжуй з того самого місця.» | «минулого разу» twice; «зупинилися» is plural/вы-form, which breaks ти |
| onboarding slide 3 | «Інша вправа на той самий м'яз за два дотики.» | «Заміна на той самий м'яз за два дотики.» | shorter |
| checkin subtitle | «Три питання — і план підлаштується під тебе.» | «Три питання, щоб підлаштувати план.» | dash-pitch is an AI tell |
| checkin | «Скільки енергії?» | «Скільки сил сьогодні?» | «енергія» as a mass noun is a calque of "how much energy" |
| checkin pain | «Щось болить у цих вправах?» / «Познач, і ми замінимо вправу іншою на той самий м'яз.» | «Щось болить?» / «Познач вправу, і ми замінимо її на іншу для того самого м'яза.» | «замінимо вправу іншою» is clunky |
| quiz days sub | «Чесно, без запасу.» | «Реально, а не в ідеальний тиждень.» | «без запасу» is ambiguous |
| quiz split sub | «Спліт — це які м'язи в який день. Дні йдуть по колу, тож працює будь-який; зверху ті, що збігаються з твоїм графіком.» | «Спліт — це розклад м'язів по днях. Зверху ті, що пасують до твоїх N днів.» | semicolon lecture; "Дні йдуть по колу" is jargon |
| quiz nick sub | «Команда бачить його лише поруч з анонімним кодом.» | «Його бачить лише команда, разом з анонімним кодом.» | — |
| preview swap note | «Barbell Bench Press болить — замість неї Machine Chest Press» | «Barbell Bench Press → Machine Chest Press, бо болить» | gender agreement «неї» with an English name is awkward |
| workout swap line | «Замість Barbell Bench Press, бо боліла» | «Замість Barbell Bench Press: болить» | «боліла» (feminine, past) agrees with the hidden «вправа» and reads oddly |
| workout swap reasons | «на твоє прохання», «твій вибір» | «за твоїм вибором» (one) | duplicates |
| workout video card | «Подивись техніку · до 60 с» | «Техніка · 60 с» | B uses «Техніка, 60 с» and «Техніка за 60 секунд». Pick one: «Техніка · 60 с» |
| finish | «Наскільки тренування тобі підійшло?» | «Як тобі тренування?» | shorter, natural |
| finish share | «Поділись результатом / Картка з підсумком — для сторіз або друзів.» | «Поділитися / Картка для сторіз» | — |
| home rings label | «Самопочуття» (for check-ins) | «Чек-іни» or «Опитування» | the ring counts check-ins, not wellbeing |
| home recovery empty | «Жодних слідів навантаження. Саме час почати.» | «Усі м'язи відпочили.» | AI-ish pep |
| home recovery kicker | «ГОТОВІ ДО РОБОТИ» | «МОЖНА ТРЕНУВАТИ» | «готові до роботи» is a calque of "ready to work" |
| home streak | «Почни серію цього тижня» | «Серія: 0 тижнів» | — |
| home activity empty | «План складено за твоєю метою, досвідом і обладнанням. Після першого тренування тут з'являться ваги й рекорди.» | «Після першого тренування тут з'являться ваги й рекорди.» | the first sentence repeats the preview card (also says «рівнем» there vs «досвідом» here: inconsistent) |
| progress empty | «ПЕРША СТОРІНКА» | «ТУТ БУДЕ ТВІЙ ПРОГРЕС» or «ЩЕ ПОПЕРЕДУ» | a "first page" metaphor nobody asked for |
| progress | «Обсяг за тиждень» + «Вага × повторення за кожен тиждень» | keep the title; drop the formula subtitle or move it to the (i) | — |
| progress | «Цього тижня без роботи: Quads…» | «Цього тижня не тренувались: Quads, Hamstrings…» | «без роботи» = "unemployed" |
| progress | «14 усього» | «14 тренувань усього» | — |
| exercise-info | «Перша для Chest» / «План ставитиме її першою, коли вона доступна» | «Головна для Chest» / «Ставити в план першою» | — |
| exercise-info | «Більше не з'являтиметься в тренуваннях» | «Не з'являтиметься в плані» | — |
| exercise-info toast | «Більше не в пріоритеті» | «Пріоритет знято» | — |
| library | «Доступні мені» | «Мені доступні» or «Під моє обладнання» | word order |
| library picker empty | «Спробуй «Усі м'язи».» | keep | ✓ |
| bodymap legend | «Свіжі / Навантажені» | «Відпочили / Навантажені» | «свіжі м'язи» sounds like produce |
| settings rest descriptions (settings.js:162) | «Легкі вправи й ізоляція / Золота середина для більшості / Важкі базові вправи / Силові підходи з великою вагою» | «60 с: ізоляція / 90 с: більшість вправ / 120 с: базові вправи / 180 с: важкі підходи» | «Золота середина» is a cliché |
| settings invite | «Твоє посилання допоможе нам порахувати рекомендації.» | «Так ми бачимо, скільки людей прийшло від тебе.» | "порахувати рекомендації" is a calque of "count referrals" |
| settings share text | «Я тренуюся зі Spotter: план, який пам'ятає ваги й підлаштовується під самопочуття. Спробуй:» | «Тренуюся зі Spotter: він пам'ятає мої ваги. Спробуй:» | marketing triad |
| profile | «тонн піднято» | «т піднято» or «тонн загалом» | fine; keep if space |
| recovery.js | «…або зробити легку прогулянку.» | «…або просто прогулятися.» | «зробити прогулянку» is a calque |
| finish | «Запам'ятали на наступний раз» | «Наступного разу почнемо з цих ваг» | says what it means |
| onboarding privacy | «Обробляємо їх тільки для курсового дослідження KSE.» | ✓ | — |
| quiz equipment hint | «Тільки власна вага. Додай хоча б гантелі, щоб план був повнішим.» | «Лише власна вага. З гантелями план буде різноманітнішим.» | — |

### 4.4 Inconsistent naming

- «Рівень» vs «досвід» (preview card says «рівнем», Home says «досвідом», the quiz asks «досвід»). Use **досвід** everywhere.
- «Огляд тренування» (button aria) vs «Вправи» (preview title) vs «Сьогодні» (preview kicker). Pick «Сьогодні».
- «Відпочинок» means both the rest timer and rest days (heatmap «Відпочинок»). For the timer use «Пауза між підходами» in settings.
- «Тренування» is also the label for the Train button and the rings. OK.

### 4.5 Spec strings verified verbatim

«Спершу обери мету» ✓ (quiz.js:27/91), «Оціни енергію від 1 до 5» ✓, «Підходи зменшено: мало енергії» ✓, «Підходи зменшено: сон менше 5 год» ✓, «Відео недоступне. Натисни, щоб спробувати ще раз» ✓ (A and B), «Немає альтернативи для цього м'яза вдома. Пропустити?» ✓, «Вага має бути числом від 0 до 300 кг» ✓, «Ще немає збережених результатів» ✓ (with a trailing period on the preview card «…результатів.»: check that AC string matching allows it), tags «Біль» ✓, «Пропущено» ✓.

---

## 5. Persona walkthroughs

Script: `node tests/critic-personas.mjs [id]`. Each persona does onboarding → quiz with their answers → reveal → Home → check-in (their sleep, energy, pain) → preview → first exercise → picker → quick swap → Profile. Shots: `shots/critic/<id>-NN-*.png`, text dumps in `shots/critic/personas.json`.

Quiz answers used (realistic, from A1):

| # | Persona | Goal | Level | Where | Equipment | Days | Injuries | Split | Check-in |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Daria | Скинути вагу | Тільки починаю | Вдома | none | 3 | Коліна | Full Body ×3 | 7 h, energy 3 |
| 2 | Valeriia | Набрати | Тільки починаю | У залі | all | 3 | — | Full Body ×3 | 8 h, 4 |
| 3 | Vlad | Набрати | Регулярно | У залі | all | 4 | — | Upper / Lower ×2 | 7 h, 4 |
| 4 | Iryna | Тримати форму | Регулярно | У залі | all | 3 | Поперек | Full Body ×3 | 6 h, 3, pain on ex 2 |
| 5 | Dmytro | Набрати | Регулярно | У залі | all | 5 | — | ULPPL | **4,5 h, energy 2** |
| 6 | Yulia | Скинути вагу | Регулярно | Вдома | none | 4 | — | Upper / Lower ×2 | 7 h, 4 |
| 7 | Vladyslav | Набрати | Повертаюся | У залі | all | 4 | Лікті + Поперек | Upper / Lower ×2 | 7 h, 3, pain on ex 1 |
| 8 | Dmytro (24-char nick «Дмитро-Олександр К.») | Скинути вагу | Повертаюся | І там, і там → today Вдома | all | 3 | — | PPL | 6,5 h, 3 |

All 8 runs completed with zero console errors.

### #1 Daria: knee issue, home, wants things explained
> "I changed the plan because… they were written inaccessibly, I didn't understand how to do them and needed it explained."

- **Delights:** a bodyweight Full Body with no knee-loading moves (Glute Bridge, Push-up, Superman, Single-Leg Glute Bridge, Pike Push-up), and every row has cues plus a 60 s video. Strong on "explained".
- **Fails:**
  - Nothing tells her *why* there are no squats or lunges. The knee adaptation is silent because the plan still has 5 exercises (`shortNote` only fires when < 5). She'd assume the app ignored her answer (F3).
  - Two glute-bridge variants out of five exercises, and it's called "Full Body".
  - The cover photo is a man deadlifting a barbell in a gym: wrong for home + knees.
  - Quick Swap offers «Тренажер зайнятий» at home (B3).
  - The picker for Glutes offers only the exercise she already has.
- **Verdict:** "It listened, I think?" Fix F3, and pick day covers by location (add 3 home-workout covers to `photos.js`).

### #2 Valeriia: gym machines confuse her, ChatGPT forgets after 2 weeks
> "There were enough gym machines there, you just look at them and have no clue what to do with them."

- **Delights:** the machine exercises (Seated Leg Curl, Machine Shoulder Press, Seated Cable Row) each have a video and three short cues. The "remembers weights" promise is front and centre on welcome.
- **Fails:**
  - As a self-declared beginner her **first exercise is Barbell Back Squat**, the most technical lift in the library. Then Barbell Bench Press. Beginners should open with Leg Press / Goblet Squat and Machine Chest Press.
  - All 3 Full Body days are identical (reveal shows three copies).
  - No starting-weight hint: four empty «кг» boxes (F2).
  - She tracks body measurements (pain: scales ±3 kg) and there's nowhere to log them (F16).
- **Verdict:** the memory promise lands only after workout #1. The first one feels like a blank spreadsheet.

### #3 Vlad: 20 minutes searching, forgets working weights, wants variety
> "Last time I spent about 20 min looking for exercise… some exercises were repetitive, while others weren't suitable for me."

- **Delights:** the in-workout picker lists 8 Chest alternatives filtered by equipment, two taps from the set. That's the 20-minute problem solved *in session*. Weight memory and prefill are good.
- **Fails:**
  - **Upper day 1 = Upper day 2** (U/L×2 repeats the same five exercises), so "repetitive" is literally built in (F4).
  - The Library tab shows two exercises per screen, which is browsing, not finding (§2.10).
  - Picking an alternative twice doesn't make it stick (F8).
  - The picker uses a "+" icon, which reads as "add".
- **Verdict:** in-workout better than v1, out-of-workout still a 20-minute scroll.

### #4 Iryna: back injury, adapts on the spot (~10 min)
> "When planning workouts that involve back muscles, I need to adjust my plan on the spot because I feel that the planned exercises…"

- **Delights:** lower back → Leg Press instead of Back Squat, machines kept. Pain on Bench at check-in gives Incline Dumbbell Press with a «Замінено» tag. Adapting took ~10 seconds, not 10 minutes. This is the product's best moment.
- **Fails:**
  - The swap note «Barbell Bench Press болить — замість неї Incline Dumbbell Press» is clunky (§4).
  - The hero photo is a bent-over barbell lift, the exact movement she avoids.
  - Seated Cable Row and Leg Press still load the lumbar spine with no cue warning. Add a back-specific cue line («Поперек притиснутий до спинки» exists for Leg Press: good; add one for Cable Row).
- **Verdict:** a clear win. Make it *visible* (F3) and it becomes the demo moment.

### #5 Dmytro: account for sleep and how I feel
> "I want a really customizable app which can account for the way I feel before a workout (account for the amounts of sleep I had etc.) and give me exact suggestions on what to focus on before each session."

- **Delights:** 4,5 h sleep + energy 2 → 3 sets instead of 4, ~40 min. The rule works and both spec messages appear verbatim.
- **Fails:**
  - The preview card stacks **three** messages for one change: «Підходи зменшено: мало енергії» / «Підходи зменшено: сон менше 5 год» / «Сьогодні по 3 підходи замість 4, вага та сама». Merge them: keep both spec lines, drop the third, and put "вага та сама" as a 13px sub.
  - With the worst possible check-in he still gets Barbell Bench + Barbell Row + Barbell OHP at the same intensity. "Exact suggestions on what to focus on" should mean «Сьогодні легший день: Machine замість Barbell, RPE 7».
  - The rest-day suggestion needs two bad check-ins, which is right per spec, but nothing hints at it ("Якщо завтра теж мало сну — запропонуємо відпочинок").
- **Verdict:** the logic is there, the *conversation* isn't.

### #6 Yulia: home, bodyweight, misses her old app's videos and rest timer
> "Real videos you could follow through, listen to instructions and have a rest timer as well. Nice filter system which I always used (body weight no equipment)."

- **Delights:** a genuinely good no-equipment Upper day (Push-up, Inverted Row (Table), Pike Push-up, Chair Dip, Towel Biceps Curl). The rest timer island is exactly what she asked for. Library «Доступні мені» filter = her "bodyweight no equipment" filter.
- **Fails:**
  - The quiz pre-selects Dumbbells for home, and she had to un-tick it (no "only bodyweight" option).
  - The picker for Chest at home has only 2 options (Push-up, Decline Push-up). Add Incline Push-up, Wide Push-up, Diamond Push-up, Archer Push-up.
  - Rows show «Власна вага» in every weight cell, wasted space. Hide the kg column for bodyweight exercises.
  - No circuits/supersets for her high-intensity style (F17).
  - "When to rest / what to train next" is answered by the Recovery card. Good, keep it.
- **Verdict:** closest persona to delighted.

### #7 Vladyslav: elbow and back injuries, info overload, returning after a break
> "The hardest part in choosing workouts and exercises is the huge amount of information and not being able to figure out what you actually need."

- **Delights:** Upper day is all machines/cables (barbells filtered by elbow + back). Pain on Pec Deck → Cable Fly. The preview is calm: 5 rows, one note.
- **Fails:**
  - **Machine Preacher Curl and Straight-Arm Pulldown are elbow-dominant** and stay in the plan for someone who ticked «Лікті». "Тренажери залишаться" is too blunt a rule for elbows and wrists. Exclude preacher curls, skull crushers and dips for the elbow flag.
  - As «Повертаюся після перерви» he gets 4×10 with empty weights and no "start at ~60% of what you used to lift" guidance (F2).
  - The finish screen's 2×2 stats + PR list + remembered list + fit + share is the "too much information" he complained about.
- **Verdict:** trust is fragile. One elbow-hostile exercise and he's back to TikTok.

### #8 Dmytro: returning after 4 years, safe progression, long nickname
> "The hardest part of planning is finding the perfect intensity to progress safely without injury."

- **Delights:** "І там, і там" gives a «Де тренуєшся сьогодні?» question in check-in, and the home Push day switches to dumbbells/bodyweight. Smart.
- **Fails:**
  - **Progression is the one thing he asked for and it doesn't exist.** The prefill copies last time's weight forever (F1). No warm-up sets (F13).
  - Long nickname: «Дмитро-Олексан…» ellipsis at 1 line on iPhone 15 (OK). The avatar shows «Д» in Sofia italic, which reads as «A» (B15).
  - The Quick Swap sheet stayed open on top of Profile after navigation (B1, `p8-dmytro-09-profile`).
- **Verdict:** feels like a nice logbook, not a coach.

### Persona scorecard (would they come back for workout #2? = A3 activation)

| Persona | v1 | v2 | Biggest blocker now |
|---|---|---|---|
| Daria | maybe | maybe+ | silent injury adaptation |
| Valeriia | maybe | maybe | barbell-first plan for a beginner, empty weights |
| Vlad | maybe | yes | repeated days |
| Iryna | yes | **yes** | — (make the adaptation visible) |
| Dmytro #5 | maybe | maybe+ | check-in changes only set count |
| Yulia | maybe | **yes** | thin home alternatives |
| Vladyslav | no | maybe | elbow-loading machines |
| Dmytro #8 | maybe | maybe | no progression |

---

## 6. Bugs

| # | Sev | Bug | Repro / evidence | Owner |
|---|---|---|---|---|
| B1 | P1 | **Sheets survive route changes.** The swap sheet stays open over Profile after navigating (`p1-daria-09-profile`). Any `go()` or hashchange should close open sheets (or the router should own the sheet stack) | Open Quick Swap → change hash to `#/profile` | A |
| B2 | P1 | **Fit-rating label duplicates** «Ідеально … Ідеально» when 5 is chosen; the centre label shows the selected value while the ends are fixed | `ip15-dark-30-finish-full` | A |
| B3 | P1 | **Swap reasons ignore context**: «Тренажер зайнятий» offered for bodyweight exercises at home (`p1-daria-08-after-swap`); «Немає обладнання» offered for bodyweight | Home + no equipment → Quick Swap | A |
| B4 | P1 | **Home ignores a workout done today**: it immediately proposes the next day «Почати» (`ip15-dark-32-home-data-full`) | Finish any workout → Home | A |
| B5 | P1 | **Progress "Вправи" thumbnails blank** (grey squares) in all full-page captures; lazy images below the fold never load or have no fallback | `i15-dark-01-progress-full`, `i15-light-01-progress-full` | B |
| B6 | P1 | **Profile header breaks on 375pt**: nickname truncated to «Ва…», date wraps to 3 lines | `se-light-13-profile` | B |
| B7 | P1 | **Equipment grid and reveal meta hidden under the sticky CTA** (no bottom padding for the footer) | `ip15-dark-07-quiz4-equipment` («Тренажери» half-hidden), `ip15-dark-13-reveal` («5 вправ · 4×10» under the button) | A |
| B8 | P1 | **Split week-strip labels overflow** their pills («LOW», «Push») | `ip15-dark-11-quiz8-split`, SE worse | A |
| B9 | P2 | **Workout toast covers the header** (timer and progress) | `ip15-dark-28-live-last` | A |
| B10 | P2 | **Volume shown as «6 т» in feed vs «6 000 кг» on finish** for the same record (rounding loses 3 significant digits) | Home feed vs finish | A/B |
| B11 | P2 | **Nickname input double focus ring** | `ip15-dark-10-quiz7-nick` | A |
| B12 | P2 | **Elapsed timer stays 0:00** on exercise 1 until the first set is ticked, so the header shows a dead clock | `ip15-dark-22-live-0` | A |
| B13 | P2 | **Check-in sleep needs a drag even if the default (7,5) is right**; tapping the thumb doesn't commit | `se-light-16-checkin` | A |
| B14 | P2 | **«−51% до минулого тижня»** compares a partial week to a full one | `i15-dark-01-progress` | B |
| B15 | P2 | **Avatar initial «Д» renders like «A»** in Sofia Sans italic on Profile | `p1-daria-09-profile` | B |
| B16 | P2 | **Sheet background bleed** (text behind the sheet is legible) when blur is unavailable | `ip15-dark-25-swap-sheet`, `ip15-dark-27-player` | A |
| B17 | P2 | Overflow checker false positive on `.b-chips` (test noise, hides real overflow) | v2-shots log | A (tests) |
| B18 | P2 | Light-mode white-on-ember labels at 3.0:1 (fails AA) | all light primary buttons | A |
| B19 | P1 | **Elbow flag keeps elbow-dominant machines** (Machine Preacher Curl, Straight-Arm Pulldown) because "тренажери залишаться" | `p7-vladyslav` preview | A (plan.js) |
| B20 | P1 | **Beginner plan opens with Barbell Back Squat + Barbell Bench** (the "beginners rank simpler" fix from v1 doesn't reach slot 1) | `p2-valeriia` preview | A (plan.js) |
| B21 | P2 | **Three messages for one check-in change** (two spec notes plus «Сьогодні по 3 підходи замість 4, вага та сама») | `p5-dmytro-05-preview` | A |
| B22 | P2 | Bodyweight rows print «Власна вага» in every weight cell instead of hiding the kg column | `p6-yulia` live | A |

No console errors, no CSP violations, and no dead buttons found in the scripted paths.

---

## 7. TOP 25 fixes (ranked by impact on "wow" + functionality)

| # | Fix | Owner | Effort |
|---|---|---|---|
| 1 | **Rebuild the active-workout page around the set table**: title row → set card above the fold → chips (Техніка / Замінити / Пропустити); current-set ring with ±2,5 kg / ±1 rep steppers; aligned 4-col grid (W1, W2) | A | M |
| 2 | **Progressive-overload + first-session weight suggestions** (F1 + F2): «Сьогодні спробуй 42,5 кг» chip on the set row, «Легко / Якраз / Важко» after set 1 | A | M |
| 3 | **Replace YouTube stills as UI imagery** with rendered muscle-map tiles (Library, Picker, Preview, Home list, Reveal, Progress list); keep Shorts only in the player and the detail video card (G1) | A+B | M |
| 4 | **Unify A/B design system**: one large-title header (kill the 90pt dead band on B tabs), one chip, one button, one avatar, one check, one week strip, sentence-case stat labels, `fmtVolume` (§2.0) | A (components) + B (adopt) | M |
| 5 | **"Done today" Home state** + weekly summary card (B4, F5) | A | M |
| 6 | **Show the adaptation**: «Коліна: Back Squat → Glute Bridge», «Сон < 5 год: 3 підходи» on preview, finish and the reveal (F3, F20) | A | S |
| 7 | **Finish redesign**: one hero number, day-colour plates (no rainbow), visible 9:16 share-card thumbnail, the 0-PR state, a single fit label (B2), the light wash fix | A | M |
| 8 | **Library as a dense searchable list** with a muscle-map filter sheet and one filter row (Vlad's 20 min) | B | M |
| 9 | **Colour discipline**: done sets ember not green, energy scale ember ramp (no lime), profile tiles neutral, PR pill ember (G2) | A+B | S |
| 10 | **Day A/B variation** for repeated day types (FB×3, U/L×2, PPL×2) while keeping per-exercise memory (F4) | A | M |
| 11 | **Edit saved workout + notes** (history detail edit sheet; per-exercise note shown next time) (F6, F7) | B (UI) + A (state API) | M |
| 12 | **Close sheets on navigation**; router owns the sheet stack (B1) | A | S |
| 13 | **Context-aware swap reasons** (no «Тренажер зайнятий» for bodyweight/home) + substitution memory prompt «Завжди X замість Y?» (B3, F8) | A | S |
| 14 | **Copy pass** from §4 (gendered strings, calques, AI tells, «досвід» everywhere, «Час», «Техніка · 60 с») | A+B | S |
| 15 | **Injury step as a tappable body map** (reuse `bodyMap`) | A (+B export) | M |
| 16 | **Building-your-plan bumper plates** done properly (radial plates, rim, perspective, stagger, one family colour) + ticking plan items | A | M |
| 17 | **Activity covers unique per workout**: generative muscle-heat cover or photo rotation by wid; ember PR pill | B | M |
| 18 | **Achievements** (first workout, first PR, 5/10/25 sessions, 4-week streak, 10 t) as plate badges on finish + profile | B (+A finish hook) | M |
| 19 | **Light-mode contrast**: `--accent-ink` dark on ember in light (or a darker gradient), rest-island digits white, sheets ≥ .98 opaque without blur (G4, G5, B16, B18) | A | S |
| 20 | **Quiz equipment compact grid** + "only bodyweight" option + bottom padding under sticky CTAs (B7) | A | S |
| 21 | **Split picker clean-up**: wider strip cells, no cryptic abbreviations, single group badge, check top-right (B8) | A | S |
| 22 | **Progress honesty**: same-point-last-week delta, fix «14 усього», load or fallback the exercise thumbnails (B5, B14) | B | S |
| 23 | **Profile header for 375pt + long nicknames**: streak into the stats row, 2-line name ellipsis, neutral tiles (B6) | B | S |
| 24 | **Plate calculator + warm-up sets** on the set card (tap weight → plates per side; 2 auto ramp sets for the first compound) (F12, F13) | A | M |
| 25 | **Plan safety rules**: the elbow/wrist flag also drops preacher curls, skull crushers and dips; beginners get Leg Press / Goblet Squat / Machine Chest Press in slot 1; merge the 3 check-in messages into one card (B19, B20, B21). Next after the top 25: weekday scheduling + .ics reminders (F14, F15) | A | S |
