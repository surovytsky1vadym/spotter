# r2c samples: "editorial-hybrid" (Editorial shell + Instrument engine)

Shots: `shots/loop/samples-r2c/` (390×844 @1x, plus 512px icons). Baseline: `shots/loop/r1-after/` (home, workout, settings; dark).
Rule: a direction wins only at **≥ 9.7 aesthetics with no P0/P1 craft defects**. The status bars are fake, so they are ignored when scoring.
Severity: **P0** = broken or unusable · **P1** = visibly wrong to a normal user, or hurts the core task · **P2** = a designer would catch it · **P3** = polish.
Caveat: the shots are 1x, so hairline weights, 1px misalignments and true hit areas can't be verified pixel-exact.

Versus the baseline (orange gradient, condensed italic, photo card, centre FAB, boxed inputs), r2c is clearly calmer, more ownable and more grown-up. It is a large step up. It is still not a 9.7.

## 1. Sample × theme

| Sample | Theme | Aesthetics /10 | Reason | Defects /10 | Reason |
|---|---|---|---|---|---|
| Home (photo) | Dark | **9.3** | The best screen in the set: sepia hard-cropped photo fading into ink, an 88px Playfair italic, one orange CTA, a ruled week row | 7.4 | The hero says **"Leg Day"** and the next item says **"Pull Day"** / "PPL" in English, while settings say "Тяга / Жим / Ноги" (P1). Today's cell (orange ring + dot) is weaker than the cream-filled done cells. The tab bar's active state is weak |
| Home (photo) | Light | 8.8 | The sepia photo fades to cream through a muddy grey-beige band. The top half of "Leg Day" sits on mid-tone photo, so it loses crispness | 7.3 | The same English hero (P1). The fade band reads as dirty paper, not as an intentional duotone |
| Home (no photo) | Dark | 8.5 | The type carries it ("День ніг" is lovely), but content ends at y≈465 and there are **~290px of dead ink** above the tab bar, so the page looks unfinished | 7.8 | The photo variant says "Leg Day" and this one says "День ніг", so the same data has two names (P1, shared). The Д descender pokes ~6px into the left gutter |
| Home (no photo) | Light | 8.6 | Clean paper and ink, with the same empty lower half | 7.8 | Same as dark |
| Set | Dark | 8.9 | The serif title over a ruled table is elegant. The live row (orange bar, underlined 34px inputs) reads clearly | 7.8 | **Inverted hierarchy**: pending rows show 28px muted numbers that look like logged values, while done warm-up rows are smaller (20px) and brighter. The stepper doesn't say which field it changes. "−" is typed as a hyphen. The ПОВТ header isn't right-aligned to its numbers. About 90px of dead space sits above the CTA |
| Set | Light | 9.0 | Paper and ink suit a log sheet. Ink-filled done ticks are crisp | 7.8 | Same as dark. The live row's lighter cream fill is barely distinguishable from the page |
| List (settings) | Dark | 9.2 | Serif italic section heads over hairlines read like a well-set book. The cream pill toggle is excellent | 8.8 | The split now says "Тяга / Жим / Ноги", which contradicts "PPL / Pull Day" on home. The 1:30 rest here contradicts "пауза 2:00" on the set screen. The helper copy is faint |
| List (settings) | Light | 9.3 | The most finished screen: calm rhythm and ink toggles | 8.9 | Same consistency issues as dark |
| Rest | Dark | 8.8 | A huge tabular timer, a 2px orange progress line and a 3-way bar. It is solid, but it is a generic timer that has lost the editorial voice apart from "Далі" | **6.9** | **The hero number is the elapsed time (01:12), and the remaining time is 13px ("Залишилось 0:48")**. That is backwards for arm's-length reading (P1). Time formats are mixed (01:12 / 0:48 / 2:00). The "Підхід 2" label is indented 14px past the others. There is no exercise progress bar, though the set screen has one |
| Rest | Light | 8.9 | Same layout. Ink on paper is slightly better | 6.9 | Same |
| Finish | Dark | 9.0 | "Готово" at display size is an earned moment. The 3-up ruled stats and the "РЕКОРД" line are well done | 7.0 | **"52:14 хвилин"**: 52:14 is mm:ss, so the label is wrong (P1). "Leg Day" is in English (P1, shared). "тонн обсяг" is ungrammatical. 52:14 is shown twice |
| Finish | Light | 8.6 | The photo fades into a grey-beige mist behind the eyebrow, so the page reads as low contrast and washed out | 7.0 | Same as dark |
| Icon | Accent (ink) | 9.1 | A serif "S." with an orange full stop is ownable, confident, and coherent with the wordmark | 8.6 | The dot comes within ~8px (at 512) of the S's lower terminal, which closes up at 29px. The hairline serifs drop out at 20px. It reads "publication" more than "training" |
| Icon | Light | 9.0 | Same mark on paper | 8.6 | Same |

## 2. Overall

| Axis | Score | Note |
|---|---|---|
| Aesthetics | **9.0** | Home dark and the lists are at 9.2–9.3. Rest, no-photo home and light finish pull it down. The voice lives almost entirely in one typeface, and outside the H1s the screens are tasteful but ordinary Onest lists and tables |
| Craft defects | **7.4** | 3 × P1, about 14 × P2 |
| Brand / icon | **9.0** | "Spotter." wordmark + "S." icon + cream/ink/orange is coherent and ownable. It sits close to the editorial-SaaS family (Squarespace, Skillshare, Substack) and doesn't say "strength" |
| Mid-set usability | **8.6** | The live row and the 56px CTA are good. The elapsed-time timer, the ambiguous stepper and the look-alike pending values cost real points |
| Scales to ~60 screens | **8.4** | The three hero modes (photo / no-photo / compact) and "serif only for H1 + section heads" are the right rules. Untested: charts, calendar, exercise detail with media, onboarding quiz, sheets, empty and error states. A photo per hero is an asset dependency. Dense screens fall back to plain Onest |
| **Overall** | **8.5** | Aesthetics 9.0 doesn't meet the bar, and there are open P1s |

### P1 (blocks winning)
1. **Mixed language and naming.** Home (photo) "Leg Day", "Pull Day", "PPL" and finish "Leg Day" are English. Home (no photo) says "День ніг" and settings say "Тяга / Жим / Ноги". **Fix:** one naming source in Ukrainian (День ніг / Тяга / Жим, split "Тяга · Жим · Ноги"), used in every hero, eyebrow and "Наступне".
2. **The rest timer hero shows elapsed time.** **Fix:** the hero is the remaining time as a countdown (`0:48`, no leading zero). Put "Минуло 1:12 · пауза 2:00" in the small line. Use one time format everywhere (`m:ss`).
3. **"52:14 хвилин" on finish.** **Fix:** label it "тривалість" (or show "52 хв"). Remove the duplicate 52:14 from the eyebrow.

### P2
4. Set: pending rows look logged. **Fix:** show pending values at 20px in `--text-3`, done values at 20px in `--text` with a filled tick, and only the live row at 34px.
5. Set: the stepper (−2,5 / +2,5 / −1 / +1) doesn't name its target. **Fix:** label the groups "кг" and "повт", or attach the stepper under the live row's columns. Use a true minus sign "−" (U+2212) here and in the rest bar.
6. Set: the ПОВТ and КГ headers aren't right-aligned to their number columns. **Fix:** right-align both to the number's right edge.
7. Set: "Минулого разу 67,5 кг" repeats the БУЛО column. **Fix:** remove it.
8. Set and rest: 90–130px of dead space above the CTA. **Fix:** top-align, and let the table or the "Далі" list run to the CTA, or move the stepper next to the CTA.
9. Rest: the live "Підхід 2" label is indented 14px more than "Підхід 3/4". **Fix:** keep the same x for labels, and put the accent bar in the gutter (x = 0–3).
10. Rest has no exercise progress segments, while set has them. **Fix:** use the same workout header on both.
11. Home: today's cell (orange ring + dot) is weaker than the cream-filled done cells. **Fix:** today = orange 1.5px ring + orange weekday label. Done = ink or cream tick on a transparent cell, with no fill.
12. Home (no photo): ~290px of empty page. **Fix:** fill it with a compact "Остання сесія" ruled block or a week-volume line, or vertically rebalance the hero.
13. Light theme photo fade (home, finish) is muddy grey-beige. **Fix:** duotone the photo to ink→cream for light mode, or use a shorter (96px) fade from a cream overlay at 0.85 opacity. Keep the title fully on flat `--bg`.
14. Tab bar active state is only a weight change. **Fix:** filled icon + `--text` for the active tab, `--text-3` for the rest.
15. Settings rest (1:30) contradicts the set screen's "пауза 2:00". **Fix:** if it's a per-exercise override, label it "пауза 2:00 (вправа)"; otherwise make them match.
16. Finish: "тонн обсяг" → "т · обсяг". "Усі 5 вправ закрито" → "Усі 5 вправ виконано".
17. Icon: the dot nearly touches the S terminal. **Fix:** move the dot +16px right and 8px up so it sits on the baseline. Ship a heavier-serif optical cut for ≤ 40px.

### P3
- The "День" Д descender overhangs into the gutter. Optically inset the hero by 4px.
- The "Розм." label and the dash in БУЛО are a little faint in dark.
- Sample data: the record is 72,5 while every working set is 67,5. Make the demo data coherent.

## 3. Verdict

**Not a winner.** Aesthetics are 9.0 (best screen 9.3) against 9.7, with 3 open P1s.

**What blocks 9.7.** The P1s are easy, and fixing all of the above is worth about +0.2–0.3 (about 9.2–9.3). The real gap is the ceiling. The direction's personality is one move: a Playfair italic H1 on cream or ink with one orange accent. That is a now-familiar "editorial lifestyle" template. It is beautiful on a photo hero, but on the screens that make up most of the app (set log, rest, lists, and by extension stats, history and library) it becomes a well-set but generic Onest table with a serif heading. Nothing in the system is unmistakably Spotter or unmistakably *strength training* once the photo and H1 are gone. A 9.7 needs a signature that survives the no-photo, no-H1 screens: a data or graphic language, a motion idea, an ownable component. Polish doesn't add that.

**Plateau rule applies.** This is the editorial path's third sample iteration (r2 → r2b → r2c) without a 9.7, which meets the plateau definition in `redesign-loop.md`. The marginal gain from another polish pass is about 0.2–0.3, and that won't close 0.7. **Stop polishing this path. Do fresh research and a genuinely new direction.**

Brief for the new direction:
- **Research targets:** current Apple Design Award and Webby winners in health and fitness; plus apps whose dense data screens have a signature, not just their hero (e.g. Gentler Streak, Bevel, Oura, Opal, Structured, Flighty, Teenage Engineering's apps).
- **Must answer:** "What does a logged set look like that no other app has?" Make the workout table, rest and progress the signature, not the home photo.
- **Carry over** (as proven, don't re-derive): the "S." icon and "Spotter." wordmark (9.0), serif-head ruled settings lists + pill toggle (9.3), the photo hero + giant display title for home and finish moments only (9.3), the 3-up ruled stat row, underlined live inputs, the 56px bottom CTA, and the single-warm-accent discipline.
- **Gate the new direction on:** the no-photo home, set log, rest and a stats screen being ≥ 9.5 *before* any hero photo is added.

If the owner still wants editorial as the fallback, apply the P1 and P2 fixes above (items 1–17) once. It would then be a clean 9.2–9.3 "safe" option, not a winner.
