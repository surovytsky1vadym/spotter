# Spotter, loop round 1: design critique

Scope: 152 dark iPhone 15 shots (all top, mid and bottom scrolls), 48 light shots, 48 SE shots and 5 icon files, all from `shots/loop/r1/`. Brief: DESIGN.md. Research notes: `docs/loop/references.md`. The automated lint reports PASS, but it does not catch the overlaps and truncations listed below, because they come from translucent chrome and text-overflow, which it does not test.

## 1. Scores

**Overall: 5.7 / 10.** The photography, the display type and the workout set-table idea give the app a real athletic identity. It is let down by a v1 blue app icon, chrome that lets content bleed through on nearly every scroll, a `null` rendered in the UI, a micro-thumbnail system with no information in it, and at least four competing recipes for selected states, headers and section titles.

| Group | Score | Why |
|---|---|---|
| Welcome / restore / install | 7.0 | The welcome carousel is the best screen in the app. Install has a chevron/kicker collision and its steps are designed twice. The restore error has a double ring. |
| Quiz (1–8) | 6.0 | Good questions and photo cards. Problems: muddy disabled CTA, invisible radios on photos, dashed debug rings on the body map, overflowing split tiles, "Skip" as the primary CTA. |
| Plan build / reveal | 6.5 | The plate loader is finally good. On reveal, the disclaimer card outranks the plan, there are 32px muscle blobs, and content clips at the top with no header. |
| Home | 6.0 | Strong hero. Below it: truncated ring legend, a header that overlaps content, zero-streak praise, a garish feed, and four "done" signals at once. |
| Check-in / preview | 6.5 | Clear and calm. Hard photo edge, the grey "unset" value looks disabled, red alarm iconography, and "0 з 20 підходів" is still there. |
| Active workout | 5.5 | The set table is the hero now, which is right. But the column grid is misaligned, the plate glyph collides with digits, names truncate, the toast covers data, and the target (10) disagrees with the prefill (8). |
| Finish | 6.0 | Big number with a good loader. It leads with a negative delta and "0 рекордів", uses a brown fog background, and the share row says "Поділитися" twice. |
| Progress | 6.0 | Rich content, but the hero is "0 кг" on Monday, the segmented control is muddy, and the body-map colours are traffic-light. |
| History | 6.5 | Good stat grid and set chips. A 200px empty note card, one tile with its own gradient, and the edit sheet is misaligned. |
| Library / exercise | 5.0 | 121 rows with near-identical torso icons. "Не доступна" is misspelled and truncates rows. The hero with no video is an empty box. Cues are squeezed to 150px. |
| Profile | 6.0 | Clean grouped list. Uneven stat columns, a recovery code used as the kicker, "Попереду" ×7, and an orange medal blob. |
| Settings sub-screens | 5.5 | Five selected-state recipes, three section-title styles, two CTA verbs, a 54-tile checklist, and a localhost URL. |
| Calendar / plan editor | 5.0 | A literal `null` on screen. 12 pencils. Each exercise card is 186px tall for two numbers. |
| Sheets | 6.0 | Grabber and detents are good. Sheet titles are inset differently from content, confirm sheets are inconsistent, and the focus ring shows on open. |
| Light mode | 5.5 | It generally holds. The pink wash on exercise detail, amber-on-white warm-up text at 1.9:1 and the white-on-peach disabled CTA all fail. |
| iPhone SE | 5.5 | The exercise name truncates on the core screen. Orphan links and chips. The hero card fills the whole viewport. |
| Brand / app icon | 2.0 | The icon is still v1: royal blue `#2350D8` plus yellow clip-art dumbbell. It contradicts the whole Ember system and the "no blue" rule. |

## 2. Defects (ranked)

Counts: **P0 = 9, P1 = 54, P2 = 31 (94 total).**

| # | Sev | Screen · state · file | Problem | Fix |
|---|---|---|---|---|
| 1 | P0 | App icon · all · `icons/icon.svg`, `icon-512`, `icon-maskable-512`, `apple-touch-icon` | v1 icon: `#2350D8` blue tile with `#E8B21B` yellow plates and a white "minus" grip. It breaks Ember and the "no blue" rule, and reads as clip-art. `icon-512` is also pre-rounded (rx 112), so Android shows square corners or a halo. | Replace with the new mark (§4). Export a full-bleed square 1024 (no rx), maskable with the glyph inside the central 80%, and a monochrome variant. Set `theme_color`/`background_color` to `#0A0A0B`. |
| 2 | P0 | Plan editor · bottom · `110-plan-edit-top-bottom` | A literal `null` renders under "Додати вправу" at x=20. | Don't append empty nodes: `if (hint) node.append(hint)`. Add a lint rule that fails on `/\b(null\|undefined\|NaN)\b/` in text nodes. |
| 3 | P0 | Compact large-title header · scrolled · `033, 034, 050, 051, 053, 054, 060, 076, 080, 009, 010, 087, 088` | The compact title draws over content with no material. "Сьогодні" sits on "Підх…", and "Pull Day" sits on the ghosted "Нотатка" and "LEG DAY" text. | `.nav-compact{background:color-mix(in srgb,var(--bg) 78%,transparent);backdrop-filter:blur(24px) saturate(1.6);border-bottom:1px solid var(--line)}`. Fade the large title out (`opacity` 1→0 over 24px of scroll) so both titles are never visible together. |
| 4 | P0 | Library · sticky section header · `038, 039, 067, 068` | The sticky "● Біцепс 10" / "● Кор 11" bars are transparent and overlap the previous row's meta text. | Give the sticky header `background:var(--bg)`, `top:` equal to the header height, and `z-index:2`. Or make it non-sticky. |
| 5 | P0 | Install · top · `008`, `002-install-light`, `002-install-se` | The back chevron (y≈35) collides with the "КРОК 0" kicker (y≈49). They overlap on SE and light. | Use a 44px nav-bar row for the chevron and put the large title 8px below it. Delete the "КРОК 0" kicker (step 0 means nothing). |
| 6 | P0 | Home · rings · `033` | Ring legend labels are truncated: "Тре…", "Підх…", "Чек-…". | Put the legend under the ring as full-width rows (label 15/500, value right-aligned and tabular), or shrink the ring to 88px and allow 120px of label. |
| 7 | P0 | Workout · title row · `044-workout-se`, `045-se`, `139` | The exercise name truncates in the core screen ("BARBELL BACK SQ…", "Bar…", "Mach…"). | Name on its own line (display 28/800, up to 2 lines, `text-wrap:balance`). Muscle chip and equipment go on a second row. |
| 8 | P0 | Workout · weight input · `126, 129, 140, 141`, `044-light` | The plate glyph sits inside the input and touches the digits ("67.5⫲"). | Move the plates trigger out of the field (16px icon button under the column), or give the input `padding-right:28px` with the icon absolutely positioned. |
| 9 | P0 | Workout · target vs prefill · `126, 140` | The header says "4 підходи по 10" while every rep field is prefilled with 8. | Prefill reps from the plan target. If last time's reps differ, show them as the grey "previous" value, not the input value. |
| 10 | P1 | Tab bar · all tab screens · `032…` | A full-width opaque slab with a raised button, not the brief's floating glass pill (inset 12, 20 above the safe area). Only the active tab is labelled (HIG: all or none). | `.tabbar{left:12px;right:12px;bottom:calc(20px + env(safe-area-inset-bottom));border-radius:999px;background:color-mix(in srgb,var(--bg-elev) 70%,transparent);backdrop-filter:blur(24px) saturate(1.6)}`. Label all four tabs at 10/600. Make the Train button an accessory above the pill (iOS 26 pattern) or keep it inside the pill at 52px. |
| 11 | P1 | Sheets · CTA on open · `004, 005, 102, 065` | A visible focus ring (2px orange outline + gap) on the primary button at open reads as a double border. | `button:focus:not(:focus-visible){outline:none}`. Don't auto-focus destructive or primary buttons. Focus the sheet container instead. |
| 12 | P1 | Restore / edit sheet · error · `007, 063` | The error input shows a border plus an outer glow (double ring). | One recipe: `border:2px solid var(--danger); box-shadow:none`. |
| 13 | P1 | Edit sheet · validation · `063` | The reps field (10, valid) is also outlined red. | Validate each field. Only the invalid one gets `aria-invalid` and the red border. |
| 14 | P1 | Edit sheet · validation · `064` | The error message is at the bottom of the sheet, about 340px from the field. | Show it inline under the offending row (13/500, `--danger`) and scroll it into view. Keep the spec text verbatim. |
| 15 | P1 | Quiz · disabled CTA · `011, 013, 014, 018, 019–021`, `003-light` | Dark: muddy brown (≈`#5A2A14`) with `#0A0A0B` text. Light: white on peach, about 1.6:1. | Disabled state: `background:var(--surface-2); color:var(--text-3); box-shadow:none`. No gradient. |
| 16 | P1 | Quiz goal/location · radios · `011, 014` | The 22px, 1.5px grey radio ring on photos is near-invisible. | 24px ring, `2px solid rgba(255,255,255,.85)`, `background:rgba(0,0,0,.25)`. Selected: accent fill with a check. |
| 17 | P1 | Quiz goal · "Тримати форму" · `011` | The photo crop is thighs and buttocks only. It looks accidental and is borderline inappropriate. | Replace the photo or set `object-position:50% 25%` on a full-figure shot. |
| 18 | P1 | Quiz/settings equipment · selected check · `015–017, 089` | The check badge is a brown fill (≈`#7A3416`) with a dark tick, under 3:1. | `.check{background:var(--accent);color:var(--accent-ink)}`, the same as the split and location selected badges. |
| 19 | P1 | Quiz equipment · "Тільки власна вага" · `015` | Its title is `#6E6E73`. It reads as disabled, but it's a valid choice. | Use `--text`/`--text-2` like the other options. Grey it out only when it is actually unavailable. |
| 20 | P1 | Quiz · scrolling · `016, 017, 020, 021` | Content scrolls under the transparent progress header (subtitle cut at y≈68). | Give the progress header the material from #3. |
| 21 | P1 | Quiz injuries · body map · `019–022` | Hit zones are drawn as dashed grey circles on every joint. They look like a debug overlay. | Hide the zones at rest. On tap, show a filled `--accent` at 35% with a 2px ring. Or delete the map and keep the chips (see §3). |
| 22 | P1 | Quiz nickname · CTA · `023`, `009-light` | The primary filled CTA is "Пропустити". Skip is shown as the main action. | CTA "Продовжити" (disabled until a name is entered). "Пропустити" becomes a text button in the nav bar. |
| 23 | P1 | Split cards · day tiles · `024–027, 086–088, 041` | Ukrainian labels in 40×40 tiles overflow ("Груди + спина" is 3 lines and clipped, "Жим + ноги"). The tiles say "Жим/Тяга/Ноги" while the line below says "Push · Pull · Legs" and Home says "PUSH DAY". | Use the brief's English day names. In the tile show a 2-letter code (PU, PL, LG, FB, UP, LO, CB, SA) at 11/700 with the category colour, and the full name only in the line below. |
| 24 | P1 | Reveal · top · `029` | The medical disclaimer card (78px) sits between the title and the plan, above the hero carousel. | Move it to a 12px footnote under the carousel, with no card. |
| 25 | P1 | Reveal / preview · scrolled · `030, 123` | No compact header. Big text is cut raw at the top edge ("PPL", "5 0 ~50"). | Add a compact header with material (#3) or a top scroll-edge fade: `mask-image:linear-gradient(to bottom,transparent 0,#000 24px)`. |
| 26 | P1 | Exercise imagery system · `037–039, 033, 045, 111, 117, 122, 125` | Every exercise image is a 40–48px muscle-map torso. 13 chest rows look identical, so there is no recognition value, and they create visual noise (red, amber, pink blobs). | Use one consistent photo set (Fitbod-style studio stills, 1:1, desaturated with a 20% ember duotone). Where there's no photo, drop the image and show a 6px muscle-colour dot before the meta line. |
| 27 | P1 | Coloured glows · `032, 049, 081, 084, 095`, all CTAs | An orange `box-shadow` under the hero card, CTAs, the Train button, the avatar, medals and selected tiles. It is the main source of "loud orange". | Remove every coloured shadow. Dark elevation uses surface steps plus `inset 0 1px 0 rgba(255,255,255,.06)`. Keep one subtle glow at most, on the Train button. |
| 28 | P1 | Zero-praise · `033` "Серія: 0 тижнів", `052` "0 кг" hero, `146/150` "0 рекордів" | Zero values are shown as achievements or heroes. | Hide a metric when it is 0. The Progress hero shows last week until the first workout of this week. |
| 29 | P1 | Recovery card · `050, 151` | "Можна тренувати: Груди, Плечі…", but chest and delts are painted orange/red (the "Втома" end of the legend). Fresh muscles are grey, not the legend's green. | One sequential scale: fresh = `--surface-3`, fatigue = `--accent` at 30/60/100% opacity. Delete the green-to-red rainbow legend and the tiny "Відновлено/Втома" labels. |
| 30 | P1 | Activity cards · `051, 055–057, 152`, `020-light` | Header strips use a purple-brown gradient with traffic-light body maps (olive, green, orange, red). The back figure is cropped by the card edge. | Strip `background:var(--surface-2)`. The body map uses the single ember heat scale from #29. Both figures sit inside the 16px inset. |
| 31 | P1 | Activity cards · "5 PR" pill · `051, 055–057` | A filled orange PR pill on every card devalues PRs and adds orange noise. | Show it only when PR > 0, as a neutral `--surface-3` pill with a 12px trophy and text in `--text`. |
| 32 | P1 | Segmented control · `035, 036, 052, 055` | The selected segment is a brown tint with an orange hairline. Muddy. | `.seg [aria-selected=true]{background:var(--surface-3);color:var(--text);border:0}`. Light: white with a soft shadow. |
| 33 | P1 | Progress · empty · `035, 036` | Both segments show the same empty hero, and the segmented control appears with nothing to switch. | Hide the segmented control until the first workout. Show one empty state. |
| 34 | P1 | Empty states · `034, 035` | Three text levels say the same thing (display headline, bold line, body). The photo has a sign reading "FOCUS ON YOUR GOALS", whose text competes with ours. | One display line plus one 15px body line. Use a photo with no legible signage, or blur it to 8px. |
| 35 | P1 | Library · availability · `038, 039, 067, 068, 072` | "Не доступна" is misspelled (should be "Недоступна"). The badge forces names onto 2 lines and truncates meta ("Штанга + Ла…"). | Delete the badge. Unavailable rows get `opacity:.45` and a 14px lock before the meta. Turn the "Доступні" filter on by default. |
| 36 | P1 | Library · search empty · `074` | For a text query, "Спробуй інший м’яз: торкнися його на фігурі" is wrong copy, and the figure isn't the hint. There is no reset action. | "Нічого не знайшли за «zzzz»" plus a secondary button "Скинути фільтри". Delete the figure. |
| 37 | P1 | Exercise detail · no video · `078, 079`, `024-light/se` | A 380px empty grey box with a 16px icon. The title straddles the box's bottom edge (y≈434). The compact header box stops at x≈373 and both titles show. | With no video, the hero collapses to the title block (no box). The header gets the material from #3 at full width. |
| 38 | P1 | Exercise detail · cues · `076, 079, 080` | The mini body map and gradient legend squeeze the cues to about 150px, so each cue takes 3 lines. | Delete the mini map and legend (the hero already shows the muscles). Cues run full width at 15/22. |
| 39 | P1 | Exercise detail · chart · `076, 077` | Light-grey tooltip on a dark chart, overlapping the y-axis. The line is coral `#FF5A5F` (not ember). "60" is labelled twice. Only two x labels. | Tooltip `background:var(--surface-3);color:var(--text)` placed above the point. Line `var(--accent)` with a 12% area fill. One y-scale. 3–4 x ticks. |
| 40 | P1 | History · note · `060` | The empty note card is about 200px tall with one centred line. | A 52px row: "＋ Додати нотатку", the same as the list rows. |
| 41 | P1 | Edit sheet · title · `061, 063` | The title and subtitle start at x=40. Content starts at x=20. | Sheet header `padding-inline:20px`. The close button aligns to the right gutter. |
| 42 | P1 | Back-screen headers · `006` vs `084–101` | Restore has the title 6px under the chevron. Settings screens have 44px. | One `NavBar` (44px) plus a large title with `margin-top:8px` everywhere. |
| 43 | P1 | Selected-state recipes · `084/095` (gradient fill + glow), `085` (brown fill + orange text), `093/098` (border + check), `094/023` (white border), `069` (brown pill) | Five different "selected" looks. | One token: `--sel-bg:color-mix(in srgb,var(--accent) 14%,var(--surface))`, a 1.5px `--accent` border and an accent check badge. Solid accent fill is reserved for primary CTAs. |
| 44 | P1 | Location cards · `093` vs `014` | Settings uses display italic uppercase ("У ЗАЛІ"). The quiz uses 20/600 sentence case. The selected card grows 4px (x 818 vs 822). | Use one `PhotoChoice` component. Draw the selected border as `outline:2px solid var(--accent); outline-offset:-2px` so it doesn't grow. |
| 45 | P1 | Install · `008` vs `100` | The same 3 steps are designed twice (icon tiles with grey numbers, vs orange number discs with right icons). | Keep the `100` design and reuse it in onboarding. |
| 46 | P1 | Section titles · `041` (13/600 grey), `101`/`086` (20/700 white), `024` (12 caps kicker) | Three section-header styles. | Pick one: 20/700 `--text`, 32px above, 12px below. Kickers only above large titles. |
| 47 | P1 | Profile · stats · `040, 081` | Columns sit at x 40/134/192/258: uneven, content-width spacing. The flame shifts the last value. | `grid-template-columns:repeat(4,1fr)`. Put the flame in the label, not before the number. |
| 48 | P1 | Profile · kicker · `040, 081, 017-light` | The kicker above "Профіль" is the recovery code ("SP-Q2NJ"). | Remove it. The code lives only in "Дані й приватність". |
| 49 | P1 | Profile · achievements · `040`, `081` | "Попереду" is printed under all 7 locked medals. Six lit plates with glow make one orange blob. | Remove "Попереду" (locked = 40% opacity). Lit medals use a flat ember fill with no glow. Show the 3 most recent plus "Усі 7". |
| 50 | P1 | Removed exercises · `096` | "Barbell Bent-Ove…" is truncated by a 112px "Повернути" button. | Use a 36px circular restore icon button, or let the name wrap to 2 lines. |
| 51 | P1 | Workout · table header · `126, 129, 140` | "КГ" sits at x≈930 and "ПОВТ" at x≈1017, while the input centres are 937 and 1035. The ✓ column has no header. | Header and rows share `grid-template-columns:32px 1fr 1fr 64px`. Labels centred and tabular. |
| 52 | P1 | Workout · decimals · `126…145` | Inputs show "67.5" with a point. Everywhere else shows "67,5 кг". | Format with `Intl.NumberFormat('uk-UA')`. The input accepts both "," and ".". |
| 53 | P1 | Workout · "4 підходи по / 10" · `126, 140` | Wraps to 2 lines next to the "Минулого разу" pill. | Use "4 × 10" (display 20) plus the pill, or put the pill on its own line. |
| 54 | P1 | Workout · toast · `143–145` | "Остання вправа готова" floats over set 1 and hides its values. | Show toasts at the bottom, 12px above the CTA, or inline as a success row. |
| 55 | P1 | Workout after swap · `137` | Weight fields are prefilled with "0" in grey italic. | Leave them empty with an "—" placeholder and `inputmode=decimal`. |
| 56 | P1 | Video player · `134` | YouTube chrome (title, avatar, CC, settings, Shorts logo) dominates. The 9:16 video is pillarboxed in a 4:5 frame. | Use a 9:16 container at `height:min(70vh,560px)` and `playsinline&controls=0&modestbranding=1`, with our own play/pause overlay. |
| 57 | P1 | Exercise picker · `125, 111` | The orange "+" on every row implies add, not replace, and the rows are full of orange. | In swap context, use a trailing "Обрати" text button in `--text-2`. In add context, a neutral "+". The row is tappable. |
| 58 | P1 | Preview · stats · `122` | "0 з 20 підходів" before starting. Stats sit at x 420/480/582 (no grid). | Stats: "5 вправ · ~50 хв · 20 підходів" on a 3-column grid. Move "Скасувати тренування" into the ⋯ menu. |
| 59 | P1 | Finish · hero · `146` | It leads with "−24% до минулого Legs" (negative, and a name mismatch with LEG DAY) and "0 рекордів". | Show the delta only when it's positive or as neutral text. Use the same day naming throughout. Hide 0 PRs. |
| 60 | P1 | Home done-today · `150` | Four "done" signals: chip, check badge, "ГОТОВО" kicker and an inline ✓. The white CTA appears nowhere else. | Keep the kicker "Зроблено" plus the meta. Delete the chip, badge and inline tick. CTA uses the secondary style (`--surface-3`). |
| 61 | P1 | Invite · `099` | The link shows "127.0.0.1:8765/?ref=…". | Build it from `config.publicOrigin`. Show only the code with a copy button. |
| 62 | P1 | Light · exercise hero · `023-light` | A pink radial wash (≈`#F9D3D3`) reads as an error state. | Light hero: `--surface-2` with a 6% ember radial. |
| 63 | P1 | Light · warm-up · `044-light, 046-light` | Amber "Р" and the "Розминка" chip text `#FFB020` on white are about 1.9:1. | In light mode use `#B45309` for the text, with a chip background at 12% amber. |
| 64 | P2 | Light · kickers · `047-light, 040-light` | Small orange text on `#F4F3F1` is about 3:1. | Use `#C2410C` for small accent text in light mode (brief: `#E54A10` minimum). |
| 65 | P2 | Light · building · `011-light` | The loader stays dark in light theme. | Either make it deliberate (keep dark, and say so in the brief) or theme it. |
| 66 | P2 | Check-in · hero edge · `043, 115` | The photo ends in a hard horizontal line at y≈243. | `mask-image:linear-gradient(#000 60%,transparent)` over the last 48px. |
| 67 | P2 | Check-in · unset sleep · `043, 115` | The default "7,5" and slider thumb are grey, as if disabled. | Show it in `--text` with the hint "За замовчуванням". The thumb is white. |
| 68 | P2 | Check-in · pain list · `045, 117` | Five ghost "⚠ Болить" pills plus a red warning tile is alarm styling for a neutral question. | A neutral 16px icon tile. Rows use a trailing toggle, or a "Болить" text pill only on selection. |
| 69 | P2 | Check-in · energy pips · `044, 119` | Dot pips under the numerals 1–5 repeat the number. | Delete them. Show the label ("Бадьоро") under the selected tile only. |
| 70 | P2 | Workout · elapsed time · `126, 143` | The elapsed time is 10px italic under the title, wasted. | Display 17 tabular next to the title, or in the nav-bar centre. |
| 71 | P2 | Workout · done rows · `143` | The kg cell loses its box while the reps cell keeps it. | Both lose the box (text only) on done rows, or both keep it. |
| 72 | P2 | Workout · duplicate "Техніка" · `128, 131, 133` | A "▷ Техніка" pill and a "ТЕХНІКА" section with the video card right below it. | Delete the pill. |
| 73 | P2 | Workout · plate mini-viz · `127, 137` | The 150px barbell with dashed ghost plates is illegible at that size. | Remove it from the table. The plates sheet (from the kg field) shows the full visual. |
| 74 | P2 | Workout · thumbnails · `128, 133` | YouTube stills bring blue/green floors and gym walls (breaking the no-blue rule). | Apply `filter:grayscale(1) contrast(1.1)` plus an ember duotone overlay on all third-party stills. |
| 75 | P2 | Plates sheet · `132` | A plate is drawn as a white dot. | Draw it as a bumper plate side view coloured by IWF kg colour, with a rim highlight. |
| 76 | P2 | Pause sheet · `139` | Four stacked full-width buttons. "Згорнути" and "Продовжити" do nearly the same thing. | Primary "Продовжити", secondary "Завершити й зберегти", destructive text "Скасувати тренування". Drop "Згорнути". |
| 77 | P2 | Confirm sheets · `065, 103, 114, 139` | An icon only on reset-data. Titles centred here but left-aligned in pause and edit. | One `ConfirmSheet`: no icon, left-aligned title 20/700 and 15px body, destructive button. |
| 78 | P2 | Privacy sheet · `004, 005` vs `102` | The onboarding version has no title. Its 15-line body repeats the two rows above it. | Title "Які дані ми збираємо". Keep the 2 rows plus 4 bullet lines. Move the full text behind "Детальніше". |
| 79 | P2 | Muscle sheet · `069, 070` | A centred chip cloud with an orphan "Кор". "Скинути" floats between the map and the chips. The title is at x=42. | Left-aligned flex-wrap chips. "Скинути" goes in the sheet header right. Title at x=20. |
| 80 | P2 | Equipment sheet · `071` | The title at x=41 is not aligned with the list text (x=37) or the card (x=21). | Title at the 20 gutter. |
| 81 | P2 | Library · kicker · `037, 066` | The kicker "ТЕХНІКА Й ТВІЙ ПРОГРЕС" adds nothing. | Delete it. |
| 82 | P2 | Library · chips · `072` vs `073` | The active "Доступні" chip has ✓, but the active "Штанга" chip has none. | Active chips get the same `--sel-bg` recipe, with no tick. |
| 83 | P2 | Home · "Сьогодні в плані" · `033, 050, 151` | It repeats the hero's exercise list. Weights are shown in accent orange. | Collapse it into the hero ("5 вправ ›"). Weights in `--text`. |
| 84 | P2 | Home · section link · `033` | "Відновлення" links out with the label "Прогрес". | Use "Усе ›" or make the card tappable. |
| 85 | P2 | Gym machines · `046–048, 090–092` | 54 items as 120px 2-column tiles, each with the identical machine glyph. Section labels at x=38 vs the 20 gutter. | A grouped list (52px rows with a trailing check). Section headers at the gutter. |
| 86 | P2 | Settings · CTA verbs · `086` vs `089` | "Готово" vs "Зберегти". | Use "Зберегти" everywhere. |
| 87 | P2 | Calendar · `105–107` | A pencil icon on every row (12+). | Make the row tappable with a trailing chevron in `--text-3`. Delete the pencils. |
| 88 | P2 | Plan editor · `108–110, 113` | Each exercise card is about 186px for sets and reps. | A single 64px row: name plus a "4 × 10" stepper pair inline. Remove via swipe or the ⋯ menu. |
| 89 | P2 | Quiz progress · `012, 022` | The error state loses the segment-1 fill. 6/8 shows 5 filled segments. "1/8" duplicates the segments. | Derive the fill from the step index. Delete the numeric counter. |
| 90 | P2 | Quiz days · week strip · `018` | 7 empty grey bars before any choice. | Hide them until a number is picked. |
| 91 | P2 | Quiz injuries · chips · `021, 022` | The grey dot on unselected chips means nothing. Selected uses danger red (other choices use the accent). | Delete the dot. Selected uses the shared selected recipe (#43). |
| 92 | P2 | Quiz nickname · `023` | The placeholder "Джеймс" is a non-Ukrainian example. The avatar shows "S" before any input. | Placeholder "Наприклад, Остап". The avatar shows a person glyph until a name exists. |
| 93 | P2 | History · `058, 059` | The "Рекорди" tile alone has a brown gradient. Centred muscle chips leave an orphan "Біцепс". | All four tiles the same. Chips left-aligned. |
| 94 | P2 | Typography · global | Display italic is used for 4–6 items per screen (history tiles, feed stats, inputs), which dilutes it. `--text-3 #71717A` on `#18181B` (≈3.9:1) is used for needed labels ("Посунь повзунок", stat units). SE: orphan link "Що саме і навіщо" (`001-se`), chip orphan "Штанга + Лава" (`023-se`). The SE home hero fills 100% of the viewport (`013-se`). | Display face only for the hero title and one hero number. Stats use SF 600 tabular. Needed labels use `--text-2`. On SE, cap the hero at `min(62vh,420px)` and use `text-wrap:balance` on consent copy. |

## 3. Delete / simplify

- Coloured glows and shadows everywhere (#27). At most one accent element per viewport.
- Muscle-torso thumbnails as exercise images (#26). Use a colour dot instead.
- The injury body map (or the chips). Keep one input; the chips are faster and fully accessible.
- "КРОК 0", the Library kicker, the Profile code kicker, "1/8" counters, energy pips, the "Техніка" pill, calendar pencils, the plate mini-viz in the set table, "Згорнути" in pause.
- "Сьогодні в плані" on Home (it repeats the hero). The ring "Серія: 0". "0 рекордів". "0 з 20 підходів". The "0 кг" hero.
- Gradient legends ("Менше → Більше", "Відновлено → Втома") on cue and recovery cards.
- "Попереду" ×7. The rating card's empty 50px. The share card's duplicate "Поділитися" title.
- Repeated "Не доступна" badges. Dim the rows instead.
- The disclaimer card on reveal (make it a footnote). The 15-line privacy wall (make it bullets plus "Детальніше").
- Four "done" signals on Home. One is enough.
- The 186px plan-editor cards and the 54-tile machine grid. Use list rows.

## 4. Brand / logo direction

**Verdict: a new direction is required.** The current icon is v1 royal blue with a yellow clip-art dumbbell. It shares nothing with the Ember UI, the Sofia Sans display face or the "Night Session" mood, and at 60pt it reads as a generic stock fitness icon. The in-app wordmark (the italic "SPOTTER" with an ember S) is decent but uses no custom letterforms.

**Concept: "The Spot".** A spotter is the person whose hands hover under your bar. The mark is a heavy italic condensed **S** (drawn from Sofia Sans Extra Condensed 900 italic, then customised) with a straight horizontal **bar** cut through its spine in negative space, so the S reads as a lifter's path and the bar as the barbell. A small solid **dot** sits above the top-right terminal: the "spot", the hand that's there if you need it. It's simple enough to work at 29pt and own-able as a dot-plus-S monogram.

- **Tile:** `#0A0A0B` with a very subtle radial `#1A1210` at 30% from the top-left. Full-bleed square, no baked radius.
- **Glyph:** ember gradient `#FF8A3D → #FF5A1F` at 135°, occupying 56% of the tile height and optically centred (2% right, for the italic). The bar cut is 7% of tile height, running edge to edge of the glyph. The dot diameter equals the bar thickness × 1.6.
- **Variants:** maskable (glyph inside the central 72%), monochrome/tinted (iOS 18+, a single `#FFFFFF` path), light-mode alt (ember glyph on `#F4F3F1`), and a favicon (the S with the bar, no dot, below 32px).
- **Wordmark:** "SPOTTER" in Sofia Sans Extra Condensed 900 italic with −1% tracking. Replace the dot of the second T's crossbar logic with the brand dot after the final R (a superscript ember dot). Use it on welcome and on the share card only.
- **System tie-ins:** the Train button glyph becomes the S-bar mark (not a generic barbell). The finish screen and share card use the dot as a confetti motif. The splash is `#0A0A0B` with the centred mark.
- **Don'ts:** no blue or yellow, no clip-art dumbbells, no pre-rounded corners in PNGs, no glow around the icon.
