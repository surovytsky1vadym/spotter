# Round 2b: sample ratings (Instrument vs Editorial)

Critic: fresh, no prior scores seen. Date: 2026-11-30.
Inputs: `shots/loop/samples-r2b/` (20 shots, 390×844 @1x), sources in `app/loop-samples/{instrument,editorial}/`. Baseline: `shots/loop/r1-after/` (031 home, 044 set, 026 settings, dark).
Rule: a direction wins only at **≥ 9.7 aesthetics and no P0/P1 defects**. Fake status bars are ignored when scoring (but still noted).

Severity: **P0** = broken/unusable · **P1** = visibly wrong to a normal user or blocks the core task · **P2** = a designer would catch it · **P3** = polish.

Baseline for reference (current app, dark): home 8.0, set 7.6, settings 7.9. It is energetic but generic: orange gradient, condensed italic, stock-photo card, centre FAB. Both new directions are clearly more distinctive than the baseline. Neither is finished.

---

## 1. Direction × sample × theme

| Dir | Sample | Theme | Aesth /10 | Defects /10 | Reason (aesthetics · defects) |
|---|---|---|---|---|---|
| Instrument | Home | Dark | 8.6 | 7.9 | Strong lime-on-ink system with a confident "Leg Day" and a good CTA · the halftone hero is crunchy and muddy (face reads as noise); 5 hatched day boxes add visual static; today's `■` reads as a media "stop" button; "34/54 підходів" is a confusing metric; the next-session row "11,8 т" has no label |
| Instrument | Home | Light | 8.2 | 7.7 | Same layout, but the acid lime halftone on grey paper looks like a photocopy, not a premium product · today's tab is lime `#C8F03A` on `#EDEEEA` at 1.3:1 and has no edge; same P2s as in dark |
| Instrument | Set | Dark | 8.9 | 8.3 | Best workout table so far: mono tabular numbers, a lime live row and a clear column grid · the 22px checkboxes are the only "log set" action (P1 for one hand); mint `#5BE3A0` ticks against the lime gives two greens; "Розм" has no period; the stepper doesn't say which row it changes |
| Instrument | Set | Light | 8.6 | 8.1 | Black live numbers on a lime wash read well · the upcoming rows' 30px grey `#636B67` numbers compete with the live row; the mint check is muddy on paper; the inline timer ring is olive and looks dirty |
| Instrument | List | Dark | 8.3 | 7.8 | Numbered mono section heads ("01 ГРАФІК") are a nice touch · the toggles are square-knobbed and ambiguous (ON = lime track + **black knob with a lime outline**, OFF = big grey block), so they read as a selected box, not a switch; English values "Gym Zone", "Push / Pull / Legs" |
| Instrument | List | Light | 8.2 | 7.8 | Clean but sterile, with no surface hierarchy at all · same toggle problem; the OFF knob `#636B67` is heavier than the ON state |
| Instrument | Rest | Dark | 9.2 | 8.6 | The best single screen in the round: a 96px lime mono timer that you can read at arm's length, a segmented countdown and a three-way control bar · about 190px of dead space between "ДАЛІ" and the CTA; "RPE 8" appears with no input anywhere for it; the "Пауза" title is redundant with the card |
| Instrument | Rest | Light | 8.4 | 7.8 | The olive `#4A6400` digits look swampy · empty lime segments are barely distinguishable from filled ones (~1.3:1, P2); same dead zone |
| Instrument | Icon | — | 7.4 | 7.0 | A pixel "S" with an overhanging top-left and bottom-right bar **reads as a "5" or a currency sign** (P1 brand); hairline seams from the background grid show through the lime blocks; the 8×8 grid is visible in the background, so it is busy at 29px |
| Editorial | Home | Dark | 9.2 | 7.4 | Magazine-grade: sepia photo, 96px Playfair italic and cream on ink. This is the most beautiful screen of the round · "Leg Day" **is clipped at the right edge** ("y" cut at x=390, P1; `white-space:nowrap` + `letter-spacing:.04em`); today's box carries an orange ring and a gold dot, so there are two warm accents and today is weaker than the done days; the logo and date over the photo have no scrim |
| Editorial | Home | Light | 8.3 | 6.6 | The two-tone title trick fails: the black glyph tops sit on the dark photo (near-invisible) and **a hard photo edge slices through the title** (P1); same clip (P1) |
| Editorial | Set | Dark | 8.9 | 8.2 | The serif italic exercise title plus quiet rule-only rows is elegant, and underlined live inputs are a good affordance · the inactive numbers are tracked wider than the live row, so the numbers "jump" when a row activates; the 28px 1px-ring circles are the log action (P1 for one hand); mint ticks are foreign to the warm palette; there is no rest timer on the screen |
| Editorial | Set | Light | 8.8 | 8.0 | Same · the CTA flips to **white text on `#D9431C` (≈4.2:1 at 15px semibold, fails AA)**, while dark mode uses dark text: the on-accent token is inconsistent |
| Editorial | List | Dark | 9.1 | 9.0 | Serif italic section heads over hairlines read like a well-set book, and the cream pill toggle is excellent · English values; the 13px helper copy at `#A69F94` is a bit faint; otherwise clean |
| Editorial | List | Light | 9.2 | 9.0 | The best list of the round: warm paper, ink toggles and calm rhythm · same English values |
| Editorial | Finish | Dark | 9.0 | 7.6 | "Готово" at display size is an earned moment, and the 3-up stat row is well ruled · the eyebrow "Пт · Leg Day · 52:14" **sits on the barbell, right under the status bar** (P1 contrast/collision); "поїж білка" reads as "eat a squirrel" (P2 copy); mint "72,5 кг" is a fourth hue; there is ~90px of dead space above the CTA |
| Editorial | Finish | Light | 8.2 | 6.8 | Same hard photo seam cutting through "Готово" (P1) and the same eyebrow collision |
| Editorial | Icon (accent / light / mono) | — | 9.0 | 9.0 | A serif "S." with an orange full stop is ownable, legible at 29px and survives mono · it leans "publication" (Squarespace / Skillshare family) rather than "training", and the thin hairline serifs will drop out at 20px (Spotlight/Settings) |

Fake status bars (both directions): Instrument shows "09:41" with a leading zero in mono. Editorial's sits on the photo with no scrim. Not scored.

---

## 2. Overall per direction

| | Instrument | Editorial |
|---|---|---|
| Aesthetics (mean of screens, dark weighted 2:1) | **8.6** | **8.9** |
| Defects (craft) | **8.0**: 2 × P1 (icon reads "5"; tiny log-set target), ~12 × P2 | **7.6**: 4 × P1 (title clip, light photo seam on home and finish, finish eyebrow collision, tiny log-set target = 5), ~10 × P2 |
| Brand / icon | 7.4: a utilitarian look-alike of Nothing / Teenage Engineering; the icon is broken | 9.0: ownable wordmark "Spotter." and icon, coherent with the UI |
| Mid-set usability (arm's length, one hand) | **9.3**: mono numbers at 32–38px, a 96px rest timer, high-contrast lime live row, bottom CTA 56px | **8.3**: the serif display is decorative, the live numbers are good, but there is no timer on the set screen, the log circles are small, and the grey upcoming numbers are low-contrast in dark (`#77716A` on `#0E0D0B` ≈ 4:1) |
| Scales to ~60 screens | **9.0**: grid, mono and table primitives cover forms, history, stats and settings; the risk is monotony | **7.9**: depends on a strong photo per hero, and a 96px italic display doesn't fit long Ukrainian names ("Ноги та сідниці"); dense screens (stats, history, equipment) fall back to plain Onest and lose the voice |
| **Overall** | **8.5** | **8.5** |

Most beautiful: **Editorial** (home dark, list light). Most usable and scalable: **Instrument** (rest, set). They fail in opposite places.

---

## 3. Verdict

**No winner.** Neither direction is at or near 9.7 (8.9 and 8.6 aesthetics), and both have open P1s.

- **Instrument, as a standalone style: recommend the plateau rule.** Its ceiling is about 9.2–9.3. The lime, halftone and hatched graph-paper language is legible but cold and derivative (Nothing / TE / Whoop-lab). Removing its noise (halftone, hatching, grid) leaves it generic. Don't polish it further as a full style. Keep its workout engine (see Proven elements).
- **Editorial: refine once more as the base of a hybrid ("Editorial shell + Instrument engine").** It is the only direction with a 9+ aesthetic ceiling. Brief:

### Editorial refinement brief (target 9.7)
1. **Title fit (P1).** Remove `white-space:nowrap`. Use `letter-spacing:-.01em` (not `.04em`). Size the hero title with `font-size: clamp(56px, 22vw, 88px)` plus a JS/CSS fit-to-width at 358px max (16px gutters). Let it wrap to 2 lines for long Ukrainian names, with line-height .92. Test with "День ніг", "Ноги та сідниці" and "Спина + біцепс".
2. **Photo/title seam (P1, light).** Drop the two-tone `background-clip` title. The photo ends in a **160px gradient to `--bg`** (`linear-gradient(to bottom, transparent 0, var(--bg) 100%)`) in **both** themes. The title sits entirely on the faded zone in `--text`. No hard edge may be visible anywhere.
3. **Photo scrim.** Add a top 120px scrim `rgba(0,0,0,.45)→0` under the status bar, logo and eyebrow. On finish, move the eyebrow below the photo: 16px above "Готово", `--text-2`, 13px.
4. **Accent discipline: one warm accent.** Delete `--amber`, `--coral` and `--violet` from the sample palette. `--ok` becomes **`--acc` itself or cream**: done = cream-filled circle with an ink tick (dark) / ink-filled with a paper tick (light). Record weight = `--text` + a small orange "РЕКОРД" kicker, never mint. Today's day box = a 1.5px `--acc` ring and an **orange** 6px dot, with no second ring.
5. **On-accent text.** `--acc-ink` = `#16130F` in **both** themes. Light `--acc` → `#E04E26` so dark text is ≥ 5:1.
6. **Numbers.** One numeric style for all set rows: Onest 600 tabular, `letter-spacing:0`, live 34px `--text`, upcoming 30px `--text-2` (`#A69F94` dark / `#5C554C` light). The live row never changes tracking.
7. **Log-set target (P1).** Make the done control **44×44** (visual circle 32px, 1.5px stroke), right-aligned with a 12px inset. The whole row is tappable. Add a bottom-sticky **"Підхід 1 готово"** primary button (56px, full width, `--acc`) that replaces "Наступна вправа" until all sets are logged.
8. **Rest timer.** Port the Instrument rest screen re-skinned: Onest 600 tabular 96px `--text`, a 2px `--acc` progress hairline (no segments), and a "-15 / +15 / Пропустити" text-button row on hairlines.
9. **Scale kit.** Define 3 hero variants so screens don't need a photo: (a) photo + fade, (b) no photo: serif 56px title on `--bg`, (c) compact: serif 30px for list or detail screens. Rule: serif only for H1 and section heads, never in tables, buttons or numbers.
10. **Copy.** "Відпочинь і поїж білка" → "Відпочинь і поїж щось білкове". Localise "Gym Zone" (user data, fine), but "Push / Pull / Legs" → "Тяга / Жим / Ноги" or "PPL". The "2 з 3 тренувань" counter goes in `--text-2` 13px.
11. **Dead space.** Finish: the stat row moves up to 24px under the subtitle and the note field gets 2 lines, so the CTA sits 24px below the content, with no void. Home: add the "Наступне: Pull Day · Ср 02.12" row (from Instrument) under the week strip.
12. **Icon.** Keep it. Thicken the hairline serifs by about 15% for the ≤ 40px export, and nudge the dot 4px left so the group's optical centre sits at x=256.

### If Instrument is kept alive anyway (not recommended)
Replace the halftone with a flat duotone photo (`#0B0C0C`→`#D4FF3A` at 85% opacity, no dither). Remove the hatching; future days become a 1px `--line` box. Today becomes a lime-filled box with an ink dot, not `■`. Toggles become a 51×31 pill with a round knob. Remove the grid texture from cards. Kill mint (done = lime-filled with an ink tick). Redraw the icon as a symmetric 5×7 pixel S with no overhangs and no seams. Light `--volt-t` → `#3F5600`. Ceiling about 9.3 even then.

---

## 4. Proven elements

| Element | Source | Score | Port note |
|---|---|---|---|
| Rest screen: huge tabular timer + countdown + 3-way control bar + "ДАЛІ" preview | Instrument / rest dark | 9.2 | Port into Editorial with Onest numbers, `--acc` hairline progress and no segments |
| Set table: live-row tint + left 3px accent bar + "БУЛО" (previous) column | Instrument / set dark | 8.9 | Already half-present in Editorial; keep the "Було" column and the left bar |
| Underlined live inputs in the set row | Editorial / set | 8.9 | Keep; it signals "editable" without boxes |
| Serif italic section heads over hairline lists + pill toggle | Editorial / list light | 9.2 | Best settings pattern so far; use for all ~25 settings and list screens |
| Photo hero with a giant italic serif title (dark, faded) | Editorial / home dark | 9.2 | Keep only with the fit and fade fixes above |
| 3-up ruled stat row | Editorial / finish | 9.0 | Reuse on history, progress and summary screens |
| "S." icon + "Spotter." wordmark | Editorial / icon | 9.0 | Brand candidate |
| Numbered mono section index ("01 ГРАФІК") | Instrument / list | 8.3 | Optional detail; not needed in the hybrid |
