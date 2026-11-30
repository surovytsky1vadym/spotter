# Spotter v2: premium redesign brief (all agents read this first)

## Why this exists
The product owner reviewed v1 and rejected the look: "looks like Google Calendar", blue, childish SVGs, Google-style navigation, a "Привіт" greeting that feels like a demo, jumps straight into the workout, sloppy spacing. The target is an app that could sell on the App Store: the polish of **Strava, Apple Fitness, Gentler Streak, WaterLlama**. Rich motion, real photos where they help, beautiful rendered visuals where photos don't fit. The design-skill rules in vendor/ are guidance, not law: the eye must be satisfied.

Functional scope is unchanged (A4 S1–S6, all 22 acceptance criteria must still pass, Ukrainian spec messages stay verbatim; see CONTRACT.md and docs/test-results.md). Plus the new features below.

## Language
- UI sentences, buttons, hints: Ukrainian (ти-voice, gender-neutral).
- **Exercise names in Ukrainian everywhere** (`name`; owner decision 2026-11-30, reversing the earlier English-names rule: 5/5 blind testers could not decode names like «Inverted Row»). The English name (`nameEn`) is a small second line on the exercise detail page only; search matches both. Proper names in English: muscle names (Chest, Back, Lats, Shoulders, Side delts, Rear delts, Biceps, Triceps, Quads, Hamstrings, Glutes, Calves, Core), day types (Push, Pull, Legs, Upper, Lower, Full Body, Chest & Back, Shoulders & Arms, Chest, Back, Shoulders, Arms, Push + Legs, Pull + Legs), split names (Full Body ×3, Upper / Lower, PPL, Arnold, Bro Split, ULPPL…), equipment (Barbell, Dumbbells, Machines, Cables, Pull-up bar, Bench).
- The English exercise name appears only as a small secondary line on the exercise detail screen, and is searchable in the library.
- Spec messages (A4) stay Ukrainian, word for word: «Спершу обери мету», «Оціни енергію від 1 до 5», «Підходи зменшено: мало енергії», «Підходи зменшено: сон менше 5 год», «Відео недоступне. Натисни, щоб спробувати ще раз», «Немає альтернативи для цього м’яза вдома. Пропустити?», «Вага має бути числом від 0 до 300 кг», «Ще немає збережених результатів», tags «Біль», «Пропущено».

## Visual direction: "Night Session"
Dark-first, athletic, high contrast, one hot accent. Light mode exists too, just as considered.

Tokens (CSS custom properties in `app/css/tokens.css`):
- Dark: `--bg #0A0A0B`, `--bg-elev #121214`, `--surface #18181B`, `--surface-2 #222226`, `--surface-3 #2C2C31`, `--line rgba(255,255,255,.08)`, `--text #F5F5F4`, `--text-2 #A1A1AA`, `--text-3 #71717A`.
- Light: `--bg #F4F3F1`, `--bg-elev #FFFFFF`, `--surface #FFFFFF`, `--surface-2 #EEEDEA`, `--surface-3 #E4E2DE`, `--line rgba(10,10,11,.08)`, `--text #0A0A0B`, `--text-2 #52525B`, `--text-3 #8A8A93`.
- Accent "Ember": `--accent #FF5A1F`, `--accent-2 #FF8A3D` (gradient partner), `--accent-ink #0A0A0B` on accent fills (dark) / `#FFFFFF` (light; check contrast, use #E54A10 for small text on light).
- Muscle-group palette (rings, body map, chips, day covers): Push `#FF5A5F` coral, Pull `#A78BFA` violet, Legs `#FFB020` amber, Full Body `#34D399` mint, Arms/Shoulders `#2DD4BF` teal, Core `#F472B6` pink. **No blue anywhere** except system links if unavoidable.
- Success `#34D399`, danger `#FF453A`, warning `#FFD60A`.
- Radii: 28 (hero cards, sheets), 20 (cards), 14 (rows, inputs), 999 (pills). Concentric nesting.
- Spacing scale 4/8/12/16/20/24/32/40/56. Screen gutter 20px. Section gap 28–32px. Never ad-hoc values.
- Elevation: dark uses surface steps + 1px inner highlight (`inset 0 1px 0 rgba(255,255,255,.04)`), light uses soft layered shadows.
- Glass: `backdrop-filter: blur(24px) saturate(1.6)` on tab bar, sticky headers, sheets.

Typography:
- Body/UI: `-apple-system, "SF Pro Text", "Manrope", system-ui, sans-serif` (native SF on iPhone; Manrope is the self-hosted fallback in `app/fonts2/`).
- Display: `"Sofia Sans Extra Condensed"` 800–900, often italic + uppercase, tight tracking (-0.01em), for hero titles ("PUSH DAY"), big numbers (weights, timers, stats), section kickers. Files in `app/fonts2/` (`fonts2/fonts.css`).
- Scale: 12/13/15/17/20/24 body; display 32/44/56/72/96. Tabular numbers everywhere numbers compare.

Imagery:
- **Photos** (realistic, licensed Unsplash/Pexels, self-hosted in `app/img/photos/`, mapped in `app/js/data/photos.js`): onboarding slides, day-type hero covers, goal cards, location cards, empty states. Always under a gradient scrim for legibility; subtle Ken Burns on hero (respect reduced motion).
- **Rendered visuals** (crafted SVG/canvas, not clip-art): activity rings (Apple-style, gradient strokes, animated fill), anatomical body map front/back with muscle heat (`app/js/ui/bodymap-paths.js`), line/bar charts with gradient fills, segmented workout progress, plate-loading barbell (keep the idea but refine: realistic bumper plates with rim highlight, used for set completion and the "building your plan" loader), confetti/plates on finish.
- Exercise imagery: the YouTube Shorts thumbnail (already realistic) in cards and detail.

Motion (CSS + Web Animations; View Transitions API where supported, graceful fallback):
- Screen transitions: push/pop slide with parallax (iOS feel), tab switches crossfade; shared-element morph from the home hero card into the workout screen (view-transition-name).
- Micro: press scale .97 with spring, ring fill 900ms ease-out on appear, number count-up, set ✓ with plate-drop + haptic (`navigator.vibrate` where available), rest timer ring countdown, confetti on finish.
- Everything honours `prefers-reduced-motion` (fade only).

Navigation:
- No Google-style bottom bar. A **floating glass pill tab bar** (inset 12px from sides, 20px above safe area), 4 icon tabs (Home, Progress, Library, Profile) with a small label under the active one, and a raised **Ember "Train" button** in the centre (gradient circle with a barbell glyph) that starts the next workout (check-in). Hidden during onboarding, check-in and the active workout.
- Large-title headers (iOS style: 34px bold title that collapses into a glass compact bar on scroll).
- Sheets: iOS-style detents, grabber, drag-to-dismiss (pointer events), glass scrim.

## Screens (v2)
1. **Onboarding**: full-bleed photo carousel (3 slides, auto-advance 5s, swipe), huge italic display headline per slide, ember CTA "Почати", consent text + "Що саме і навіщо" link (privacy sheet), "У мене є код відновлення". Then **quiz** as one card per screen with animated progress segments, photo-backed choice cards for goal and location, auto-advance on single-choice (with 250ms confirm animation), equipment multi-select chips with icons, injuries as a body silhouette + chips, days as a big 1–6 selector, nickname, then split picker (cards with a 7-day week strip visual, "Fits your N days" badge; no default). Finish with an animated **"Building your plan"** moment (plates loading, 1.6s) → **plan reveal** screen (the week as cards with photos, CTA "До першого тренування").
2. **Home**: no greeting. Header: date (e.g. "Неділя, 29 листопада") small + avatar circle (initial) → Profile. Hero: **Next workout card** (photo cover of the day type, gradient scrim, kicker "Day 2 of 3 · PPL", huge italic title "PULL DAY", meta row: 5 exercises · ~50 min · muscle chips, Ember CTA "Почати" with arrow-free label). Below: **This week** rings (Workouts / Sets / Check-ins vs targets, animated) + streak flame/plate count; **Recovery** body map (front/back toggle) with "Ready to train: Chest, Triceps" text (Yulia: what to train next); **Recent activity** feed of past workouts as Strava-like cards (day cover strip, date, duration, volume, sets, PR badges, muscle mini-map); empty state with photo and copy when no workouts yet.
3. **Check-in** (full-screen sheet over the hero): "Як ти сьогодні?" with sleep slider (big display number "7,5 год", haptic ticks), energy 1–5 as large segmented with labels, "where today" if both, pain toggles per exercise (English names). CTA "Почати тренування". Spec error/notes unchanged.
4. **Workout preview** (after check-in, before set 1): cover photo header, adapted notes (reduced sets, swaps, short-day), list of exercises with thumbnails, sets×reps, last weight chips; each row has **Change** → exercise picker (list of alternatives for that muscle filtered by equipment/location/injuries, with thumbnails; also "Quick Swap" auto-pick with reason for the 2-tap spec path). "Go" button.
5. **Active workout**: immersive. Top: elapsed timer (display font), segmented progress per exercise, close (X) with confirm. Exercise page per exercise (horizontal swipe + arrows): video thumbnail card (tap → player sheet), name, muscle chips, cues (collapsible "Техніка"), set table with big inputs, last-time chips, ✓ buttons. Ticking a set starts the **rest timer** (default 90s, ring countdown overlay as a compact floating pill that expands; +15s / skip; vibrate at end). Quick Swap + "Обрати вправу" + pain toggle + skip. Finish button on last page.
6. **Finish**: celebration (plates + confetti burst), big "WORKOUT SAVED" italic, stats grid with count-up (duration, volume, sets, PRs), PR cards ("New best: Bench Press 42,5 kg"), "Remembered for next time", fit rating 1–5 as large pills, **share card** (canvas-rendered image of the workout summary with the day cover, saved/shared via Web Share), Done.
7. **Progress tab**: header stats; weekly volume bar chart (8 weeks); training calendar heatmap; muscles this week body map; personal records list; per-exercise progress (tap → line chart of top set weight + est. 1RM over time).
8. **Library tab**: search field, filter chips (muscle, equipment, "Available to me"), 2-column grid of exercise cards (thumbnail, English name, muscle, equipment). Detail: video, cues, Ukrainian name small, your history chart + last sets, "Prefer" / "Remove from plan" toggles.
9. **History**: lives inside Progress (segment "Activity"), list of workout cards → detail.
10. **Profile**: header card (avatar, nickname, member since, totals), settings groups: Days per week, Split, Equipment, Training location, Rest timer length, Removed exercises, Theme (System/Dark/Light), Invite, Install guide, Data & privacy (codes, export, restore, start over), version.

## New features (from interviews A1, plans A2/A4 LATER, A3 metrics)
- Equipment selection (quiz + settings) → plan filters by equipment (Valeriia, Yulia).
- Choose your own exercise (picker) in preview and during workout; logged as `swap` with `reason: 'manual'` (attempt counting unchanged).
- Rest timer (Yulia), configurable 60/90/120/180 s in profile.
- Exercise library with search/filter (Vlad: 20 min searching).
- Progress charts, PRs, weekly volume (A2 "charts").
- Recovery map + "what to train next" + rest-day suggestion when energy ≤2 on two consecutive check-ins or ≥4 days trained in a row (Yulia, Dmytro #5, A2 "rest-day suggestions").
- Share card (A3 Referral).
New events: `exercise_picked {wid, slot, from, to, source:'preview'|'workout'}`, `rest_timer {action:'start'|'skip'|'extend'|'done', sec}`, `library_opened {}`, `exercise_viewed {ex}`, `progress_opened {tab}`, `share_card {method}`, `equipment_set {items}`, `rest_day_suggested {reason}`.

## Architecture (scalable, no build step, ES modules)
```
app/index.html
app/css/{tokens.css, base.css, components.css, onboarding.css, home.css, workout.css, progress.css, library.css, profile.css}
app/js/app.js                      bootstrap + route table (builder A)
app/js/core/{state.js, events.js, config.js, router.js, motion.js}   (A; state/events moved from js/, keep behaviour + security fixes)
app/js/data/{exercises.js, splits.js, labels.js, photos.js}           (exercises: library agent; photos: photo agent; splits/labels: A)
app/js/domain/{plan.js}            (A)   {progress.js, recovery.js} (B)
app/js/ui/{dom.js, icons.js, components.js (sheet, toast, button, segmented, chip, header, tabbar, rings)}  (A)
app/js/ui/{charts.js, bodymap.js}  (B)   app/js/ui/bodymap-paths.js (artist agent)
app/js/views/{onboarding.js, quiz.js, home.js, checkin.js, preview.js, workout.js, finish.js}  (A)
app/js/views/{progress.js, history.js, library.js, exercise-info.js, profile.js, settings.js}  (B)
app/img/photos/*.jpg (photo agent)
app/dashboard.html + js/dashboard.js + js/metrics.js + js/demo-events.js keep working (update import paths if files move).
```
Interfaces between A and B (B exports, A imports):
- `views/progress.js`: `export function progressView(params)`; `views/history.js`: `historyDetailView(wid)`; `views/library.js`: `libraryView(params)`, `exercisePicker({ muscle, exclude, ctx, onPick })` (returns a sheet; used by A in preview/workout); `views/exercise-info.js`: `exerciseInfoView(id)`; `views/profile.js`: `profileView()`; `views/settings.js`: `settingsView(section)` (days, split, equipment, location, rest, removed, theme, data).
- `ui/charts.js`: `rings({ rings:[{value,max,color,label}], size })`, `lineChart(points:[{x:Date,y:Number}], {color, height})`, `barChart(data:[{label,value}], {color, height})`, `heatmap(days:[{date,value}])`.
- `ui/bodymap.js`: `bodyMap({ heat:{muscle:0..1}, view:'front'|'back'|'both', size })`.
- `domain/progress.js`: `weekSummary(state)`, `streak(state)`, `prs(state)`, `exerciseSeries(state, id)`, `weeklyVolume(state, weeks)`, `newPRs(state, record)`.
- `domain/recovery.js`: `fatigue(state) → {muscle:0..1}`, `readyMuscles(state)`, `restDaySuggestion(state) → null | {reason, text}`.
- Every view returns `{ title, node, tab?, chrome:'tabs'|'none'|'back', back? }`; router in `core/router.js` (A) renders it with transitions.
- State additions (A owns migration in core/state.js): `profile.equipment: string[]`, `settings.restSec: 90`, `settings.location` (initially profile.location), `prefs: {}` (preferred exercise per muscle), `disliked: {}`, `painful: {}`.

## Quality bar (critics will check)
- Pixel rhythm: everything on the 4-pt grid, consistent gutters, aligned edges.
- Every screen has a reason to look at it: hierarchy, one hero element, no orphan text.
- 60fps motion, no layout shift, ≥44px targets, ≥16px inputs, safe areas, contrast AA (body 4.5:1).
- Works offline; no external requests except YouTube thumbnails/embeds and the Apps Script endpoint. Privacy rules from docs/security-review.md stay (CSP, no innerHTML with user data, no PII).
- All 22 ACs pass (QA updates selectors, never loosens assertions).

## Loop r1 amendments (docs/loop/r1-fixes.md)
- Brand: the icon is "The Spot" (heavy italic S, a bar cut through its spine, a dot above the top terminal), ember gradient on `#0A0A0B`. Icons are full-bleed squares (no baked radius); maskable keeps the glyph in the central 72%. Generated by `node tests/make-icons.mjs`; `brandMark()` in `ui/icons.js` is the in-app glyph (welcome wordmark, Train button).
- The "Building your plan" loader stays dark in both themes on purpose: it is a full-bleed moment, like the welcome carousel.
- One selected-state recipe (`--sel-bg`, 2px inset `--sel-ring`, solid accent check), one flat disabled CTA, one invalid-field border, one body-map scale (neutral to ember at 30/60/100%). No coloured glows. All in `css/system.css`.
- Sticky headers use `--bar-bg` (96% opaque) plus blur: content never reads through them. `tests/layout-lint.mjs` enforces it.
