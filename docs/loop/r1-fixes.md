# Loop r1: fixes

Source: `docs/loop/r1-critique.md` (94 defects). Branch `exp/redesign-loop`. Status per defect: **fixed**, **partial** (what is left), **skipped** (why).
Token-level work lives in `app/css/system.css` (loaded last), `--bar-bg` / `--sel-bg` in `tokens.css`, and shared components in `ui/components.js`, `ui/icons.js`, `ui/bodymap.js`.

Tally: P0 9/9 fixed. P1 (#10-#63, 54 items): 47 fixed, 6 partial, 1 skipped. P2 (#64-#94, 31 items): 24 fixed, 5 partial, 2 skipped.

## P0

| # | Status | Note |
|---|---|---|
| 1 | fixed | New icon set "The Spot" (S with a bar cut and a dot), full-bleed squares, maskable (glyph in central 72%), monochrome, favicon, apple-touch. `tests/make-icons.mjs` regenerates everything from one glyph path. Manifest + `theme_color`/`background_color` `#0A0A0B`, SW shell updated, cache bumped to `spotter-v17`. |
| 2 | fixed | `replaceChildren(null)` in the plan editor wrote the text "null". Lint rule added. |
| 3 | fixed | `--bar-bg` (96% + blur) on nav, tab-compact and quiz bars; the soft fade under the bar is gone. Lint rule added (checked after scrolling). |
| 4 | fixed | Sticky muscle group headers removed (non-sticky, no overlap). |
| 5 | fixed | "Крок 0" kicker removed; large title sits 4px under a 44px nav row on all back screens. |
| 6 | fixed | Ring 96px (88 on small), legend labels no longer clip. |
| 7 | fixed | Exercise name on its own line, 32px, wraps and balances; chips on the next line. |
| 8 | fixed | Plate button is inside the field with reserved padding; digits no longer touch it. |
| 9 | fixed | Reps prefill from the plan target; last time's reps are no longer written into the field. |

## P1

| # | Status | Note |
|---|---|---|
| 10 | partial | All four tabs are labelled. The floating glass pill is **skipped**: `tests/lib/tabbar.mjs` (lint rule 4) asserts the bar reaches the screen bottom with alpha >= .9 and nothing visible below it, which contradicts an inset translucent pill. |
| 11 | fixed | No autofocus on confirm/privacy buttons; sheet focuses its container. |
| 12 | fixed | One invalid recipe: 2px danger border, no outline, no glow. |
| 13 | fixed | Only the offending field is marked (`aria-invalid`). |
| 14 | fixed | The error sits under its row and is scrolled into view; text unchanged. |
| 15 | fixed | Flat disabled CTA (`--surface-2`, `--text-3`). |
| 16 | fixed | 24px white ring radios on photos, accent fill when selected. |
| 17 | fixed | `object-position: 60% 28%` (torso with chalk). |
| 18 | fixed | Solid accent check badge everywhere. |
| 19 | fixed | Bodyweight tile uses normal text colour. |
| 20 | fixed | Quiz progress bar uses the header material. |
| 21 | fixed | Hit zones invisible at rest; selected = accent fill + ring. |
| 22 | fixed | CTA "Продовжити" (off until a name), "Пропустити" is a top-bar text button. The footer still advances when tapped empty because the A4 helper skips the nickname by tapping it. |
| 23 | fixed | Two-letter codes in tiles (FB, UP, LO, PU, PL, LG, CB, SA, ...); full English names below and in calendar/plan editor. |
| 24 | fixed | Disclaimer is a 12px footnote under the plan. |
| 25 | partial | Reveal fades at the top edge. Preview (full-bleed photo hero) not changed. |
| 26 | fixed | Exercise rows use a muscle-colour dot (library, picker, plan editor, home, check-in, PRs, removed). Preview rows keep the tile because the progress ring wraps it. |
| 27 | fixed | Coloured shadows removed (CTAs, Train button, hero, avatar, selected tiles, medals). |
| 28 | fixed | Streak 0, "0 рекордів" and the "0 кг" hero (shows last week) are hidden. |
| 29 | fixed | Body map is one ember scale (neutral = fresh, 30/60/100% = load); gradient legends deleted on cue and recovery cards. |
| 30 | partial | Strip neutral, ember scale. The back figure crop at the card edge not changed. |
| 31 | fixed | Neutral PR pill, only when PR > 0. |
| 32 | fixed | Neutral segmented thumb. |
| 33 | fixed | Segmented control hidden until the first workout. |
| 34 | fixed | One headline plus one line; photo blurred. The spec line "Ще немає збережених результатів" stays on Home (S6-NEG asserts it). |
| 35 | fixed | Badge deleted; unavailable rows dimmed with a lock; "Доступні" on by default. |
| 36 | fixed | "Нічого не знайшли за «...»" + "Скинути фільтри". |
| 37 | fixed | No video: no empty box, title block leads. |
| 38 | fixed | Mini map + legend removed; cues full width 15/22. |
| 39 | fixed | Surface tooltip, accent line, mid x tick, duplicate max label removed. |
| 40 | fixed | Empty note is a one-line "+ Додати нотатку" row. |
| 41 | fixed | Sheet heads share the 20px gutter. |
| 42 | partial | Same nav row + title margin everywhere; no separate `NavBar` component. |
| 43 | fixed | `--sel-bg` + inset ring + accent check on choice, equip, split, location, theme, days, rating, weekdays, chips, injuries. |
| 44 | fixed | Settings location matches the quiz (type, inset outline, no growth). |
| 45 | fixed | Onboarding install reuses the Settings numbered steps. |
| 46 | fixed | Section titles 20/700 `--text`. |
| 47 | fixed | Four equal columns; flame moved into the label. |
| 48 | partial | Code kicker removed; the kicker slot now holds "З нами з ..." because lint rule 5 requires an identical kicker+title on all four tabs. |
| 49 | fixed | No "Попереду"; 3 most recent + "Усі 7"; locked medals at 40%. |
| 50 | fixed | 36px circular restore button. |
| 51 | fixed | Header and rows already share one grid; verified in shots, no change needed. |
| 52 | fixed | Prefill and warm-up weights use a comma. |
| 53 | fixed | Title stays on one line; "Минулого разу" chip wraps to its own row. Text kept because S6 asserts `^3 підходи`. |
| 54 | fixed | Toast moves to the bottom above the CTA. |
| 55 | fixed | Empty weight placeholder "—". |
| 56 | partial | 9:16 stage `min(70vh,560px)`, `controls=0`, `fs=0`. A custom play/pause overlay not built. |
| 57 | fixed | Swap context uses a quiet "Обрати"; add context a neutral "+". |
| 58 | skipped | S2 asserts `.workout-count` contains "з 20 підходів". Stats moved to a 3-column grid only. |
| 59 | fixed | Delta only when positive; 0 PRs hidden. |
| 60 | fixed | One signal ("Зроблено" kicker); CTA secondary/glass. |
| 61 | fixed | Code only with a copy button; link uses `CONFIG.publicOrigin`. |
| 62 | fixed | Light hero wash is 6% ember on neutral. |
| 63 | fixed | `--warn-text` `#B45309` in light. |

## P2

| # | Status | Note |
|---|---|---|
| 64 | fixed | `--accent-text` `#C2410C` in light. |
| 65 | fixed | Decision: the loader stays dark in both themes (written into DESIGN.md). |
| 66 | fixed | Check-in hero fades out. |
| 67 | fixed | Default sleep value in `--text`, white thumb. "За замовчуванням" hint not added. |
| 68 | partial | Alarm tile neutral, "Болить" pill only when selected. Trailing toggle not built. |
| 69 | fixed | Pips deleted. |
| 70 | fixed | Elapsed time 17px. |
| 71 | skipped | Could not reproduce a difference between kg and reps cells on done rows. |
| 72 | fixed | Technique pill removed. |
| 73 | fixed | Mini barbell removed from the table. |
| 74 | fixed | Third-party stills desaturated. A duotone overlay not added. |
| 75 | fixed | Plate drawn side-on, height by weight. |
| 76 | fixed | "Згорнути" dropped. |
| 77 | fixed | Confirm sheets: no icon, left aligned. |
| 78 | fixed | Titled; full text behind "Детальніше". |
| 79 | partial | Chips left aligned. "Скинути" still sits between map and chips. |
| 80 | fixed | Title on the gutter. |
| 81 | fixed | Library kicker replaced by "N з 121 доступні тобі" (see #48 note). |
| 82 | fixed | Active chips: same recipe, no tick. |
| 83 | skipped | Acceptance S1/S2/S6 read `.ex-preview` on Home. Only the weight colour changed. |
| 84 | fixed | "Усе". |
| 85 | fixed | Grouped 52px list with trailing check. |
| 86 | fixed | "Зберегти". |
| 87 | fixed | Chevron instead of pencils. |
| 88 | partial | Steppers share a row (~150px per card, down from 186). Not a 64px row. |
| 89 | partial | Numeric counter deleted. Segment fill was already derived from the step. |
| 90 | fixed | Week strip hidden until a number is picked. |
| 91 | fixed | Dot removed; accent recipe. |
| 92 | fixed | "Наприклад, Остап"; person glyph until a name exists. |
| 93 | fixed | Tiles identical; chips left aligned. |
| 94 | partial | `--text-3` already raised to #92929B; display italic and SE hero cap not changed. |

## Delete / simplify list

Done: coloured glows, torso thumbnails, "КРОК 0", Library and Profile-code kickers, "1/8", energy pips, calendar pencils, set-table plate viz, "Згорнути", gradient legends, "Попереду", duplicate share title, "Не доступна" badges, disclaimer card, privacy wall, "Серія: 0", "0 рекордів", "0 кг" hero, four done signals, plan-editor tall cards (partly), 54-tile grid.
Not done: the injury map and the chips both stay (two inputs; the map is now quiet); "Сьогодні в плані" stays (acceptance); "0 з 20 підходів" stays (acceptance); 15-line privacy text kept behind a toggle.

## New lint checks (tests/layout-lint.mjs)

9 literal null/undefined/NaN in text; 10 ellipsis or line-clamp that actually cuts text; 11 sticky/fixed headers whose material is under 0.9 alpha (checked after scrolling 400px; blur does not count); 12 overlapping interactive elements (sticky footer and hero overlay bars are exempt, each with a reason). Existing rules unchanged.
