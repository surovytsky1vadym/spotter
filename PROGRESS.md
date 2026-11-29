# PROGRESS — Spotter overnight build (started 2026-11-29)
Read this first every loop round.

## Status
- [x] Skill repos cloned to vendor/ (read: frontend-design, web-interface-guidelines, taste-skill house rules, writing-guidelines)
- [x] CONTRACT.md written
- [ ] Exercise library + verified Shorts (agent: library)
- [ ] Apps Script backend + setup guide + dashboard (agent: backend)
- [ ] App core (orchestrator builds): quiz, split chooser, settings, check-in, workout, swap, log, history, profile, install guide
- [ ] Playwright tests for 19 ACs (WebKit, iPhone sizes, light/dark)
- [ ] Screenshot critique rounds (design, UX/copy, anti-slop, personas #1–#8)
- [ ] Security review
- [ ] Docs: 1-page spec UA, tester guide UA, MORNING.md

## Design plan (v1)
Concept: "plate colours". Olympic bumper plate colour code grounds the palette in the gym: red/blue/yellow/green encode push/pull/legs/full-body day types. One bold moment: the set tracker — finished sets load plates onto a bar.
Type: Onest (Ukrainian-made, great Cyrillic) for UI; Unbounded for big numbers (weights, reps). Self-hosted woff2.
Light: bg #F4F6F8, surface #FFFFFF, ink #172033, muted #5B6577, primary #2350D8 (plate blue). Dark: bg #0E131B, surface #171E29, ink #E9EDF3.
Day colours: push #D7263D, pull #2350D8, legs #E8B21B, full #1F9D55, (arms/other #7A4FD6).
Rules: sentence case, no all-caps eyebrows, no middle-dot meta strings, no "→" in buttons, one accent per screen, ≥44px targets, 16px inputs, safe areas, reduced motion.

## Log
- 01:50 Library (57 ex, 57 verified Shorts ≤60s) + backend/dashboard (metrics tests 10/10) done by agents. App core built by orchestrator; walkthrough screenshots light/dark pass with no JS errors. WebKit installed manually (playwright downloader hangs on node 26 — curl from cdn.playwright.dev works). Commit 1.
- 02:05 Security review done (docs/security-review.md): H1 backup secret length, H2 secret in sheet, rate limits, lockout, dashboard CSP — fixed by agent. Orchestrator added consent step + privacy sheet, restore sanitize, thumbnail no-referrer, SW v2. Commit 2. Waiting: QA (19 ACs), critique panel.
  Team TODO: deletion date + contact person for privacy notice; host Pages from dedicated account; commit email noreply before push.
- 02:45 Critique panel done (docs/critique.md). Applied: plan fallback within region + real muscle labels + short-day honest note; injuries allow guided machines; beginners rank simpler; fast logging (carry weight, ✓ repeats previous set, bodyweight "Власна вага", plank seconds); S5 validates all non-empty weights; exercise layout (swap under title, cues under video); toasts trimmed/lowered; colour/contrast fixes; done screen shows real completion; copy fixes (gender-neutral, iOS "На початковий екран" — verify on device); "Не хочу" remembered + profile "Прибрані з плану"; sticky start on Today. Commit 3.
  Not done (deliberately): rest timer (A4 LATER), day-variation for repeated day types (would break S6 prefill semantics), drag-to-dismiss sheets, home "no dumbbells" option.

## v2 premium redesign (started ~03:00, after product-owner feedback)
Owner feedback: looks like Google Calendar, no blue, real photos, Strava/Apple Fitness-level design & motion, English proper names, pick exercises, select gym equipment, features from interviews, scalable app. v1 tagged `v1-baseline`.
Brief: DESIGN.md. Team: photo editor, body-map illustrator, library editor (EN names, needs, +exercises), Builder A (core/onboarding/home/workout), Builder B (progress/library/profile/charts/bodymap). Next: critics + persona testers + QA on v2.
- ~03:00 USAGE LIMIT reached right after launching the v2 team. All 5 v2 agents were stopped almost immediately (little or no v2 code written). Working app = v1 (tag `v1-baseline`, 22/22 ACs). To resume: re-launch the 5 agents from DESIGN.md (prompts: photos, body map, library EN, Builder A, Builder B). Partial files may exist in app/js/{core,data,domain,ui,views}, app/css, app/img — check `git status`.
- 03:51 Loop restarted by owner: 7h of improving visuals + functionality (Strava-level). Relaunching v2 team.

## B→A requests (Builder B, 04:xx)
- Routes please (all `auth`, chrome from view): `#/progress` → `progressView({tab:'overview'})`, `#/progress/activity` → `progressView({tab:'activity'})` (depth 0, tab 'progress'); `#/history/:wid` → `historyDetailView(wid)` (depth 2); `#/library` → `libraryView({})` (depth 0); `#/exercise/:id` → `exerciseInfoView(id)` (depth 2); `#/profile` → `profileView()` (depth 0); `#/settings/:section` → `settingsView(section)` (depth 1; sections: days, split, equipment, location, rest, removed, theme, invite, install, data).
- B views use `go`/`refresh` from core/router.js, `track` from core/events.js, `load/save/reset` from core/state.js. View nodes are plain content (B renders its own large title inside `node` unless your components.js exports a `largeTitle/header` helper — tell me its signature).
- Plan should read location from `settings.location || profile.location` and equipment from `profile.equipment` (B's settings write those two); prefs/disliked/painful per DESIGN.
- Theme: B's settings writes `state.theme` and calls `applyTheme()` if core exports it (please export `applyTheme` from core/… or app.js-independent module); otherwise B sets `data-theme` on <html> itself.
- Domain ready: `domain/progress.js` (weekSummary, streak, prs, newPRs(state, record), exerciseSeries, weeklyVolume, totals, recordStats(rec) for your Recent-activity cards, activityDays, muscleSets), `domain/recovery.js` (fatigue, readyMuscles, restDaySuggestion; secondaryOf). `ui/charts.js` rings({rings:[{value,max,color,label}],size}), `ui/bodymap.js` bodyMap({heat,view,size,toggle,mini}). History cards: `activityCard(record)` exported from views/history.js (soon) so Home "Recent activity" can reuse it.

## Builder A — API for B (stable, ~04:10)
- `core/state.js`: `load()` (cached object, mutate then `save()`), `save()`, `replace()`, `reset()`. State v2: `profile.equipment[]`, `settings.{days, split, restSec, location}`, `prefs{muscle:exId}`, `disliked{}`, `painful{}`, `lastWeights{}`, `history[]` (record: `{wid,date,split,dayType,where,checkin,notes,durationMin,planned,fit?,exercises:[{id,name,muscle,pain,skipped,swappedFrom,sets:[{w,r}]}]}`), `theme`.
- `core/events.js`: `track(type, props)`, `flush({backup})`, `restore(uid, secret)`.
- `core/router.js`: `go(hash, {replace, dir:'push'|'pop'|'fade'|'up'|'down'})`, `refresh()` (re-render current view in place, keeps scroll). Views return `{ title, node, footer?, tab, chrome:'tabs'|'none'|'back', className?, onMount?(viewEl), onLeave?() }`. The view element (`section.view`) is the scroller.
- `core/format.js`: `fmtDate, fmtKg, fmtInt, plural, pl, longDate, clock, relDay, isStandalone, isIOS`.
- `core/motion.js`: `animate(el, frames, opts)`, `countUp(el, to, {dur, fmt})`, `stagger(nodes)`, `haptic()`, `reduced()`, `EASE`.
- `domain/plan.js`: `EXERCISES, exById, exName(e|id) (nameEn), needsOf, hasEquipment(e, equipment), candidates(muscle, ctx), buildDay, dayLabel, dayTitle, dayColor, timedSec`. ctx = `ctxFor(where)` from `core/session.js`.
- `core/session.js`: `ctxFor(where)`, `currentSplit()`, `nextDayType()`, `planPreview()`, `startCheckin()` (opens Train flow).
- `data/labels.js`: `MUSCLE` (English), `MUSCLE_FAMILY`, `FAMILY_COLOR`, `EQUIP`, `EQUIPMENT [{id,label,hint,icon}]`, `GOALS, LEVELS, LOCATIONS, AREAS, SWAP_REASONS, ENERGY, REST_OPTIONS, PRIVACY`. `data/splits.js`: `DAY_TYPES {name,title,short,color,slots}`, `SPLITS (English names)`, `splitById, splitFits`.
- `ui/icons.js`: `icon(name, size, {stroke})` — names in ICON_NAMES (home, progress, library, profile, barbell, dumbbell, bench, pullup, machine, cable, back, close, check, chevron, plus, minus, swap, play, pain, skip, info, retry, moon, bolt, clock, timer, flame, share, download, list, search, trophy, sparkle, settings, calendar, bed, heart, target, location, key, lock, arrowRight, volume, note, rotate, thumbDown, more).
- `ui/components.js`: `button(label,{variant:'primary'|'secondary'|'quiet'|'danger'|'glass', size, icon, onClick, href})`, `iconButton(name,label,onClick)`, `chip(text,{color})`, `tag(text,cls)`, `toast(text,{tone:'error'|'ok'})`, `sheet(content,{label,detent:'auto'|'large'|'full',onClose})→close`, `sheetHead(title,{sub,close})`, `confirmSheet({title,text,ok,cancel,danger})→Promise<bool>`, `segmented({options:[{id,label}],value,onChange,label})`, `navHeader({title, back:'#/…', trailing, large:true, kicker, sub})` (large title that collapses; router wires scroll), `cover({key:'day:push'|'goal:gain'|'loc:gym'|'empty', family, kenBurns})`, `ytThumb(videoId)`, `barbell({planned,done,color})`, `section(title, kids, {action})`, `emptyState({title,text,action})`, `avatar(nick)`, `fieldError(id,text)`.
- CSS: tokens in `css/tokens.css` (`--bg --bg-elev --surface --surface-2 --surface-3 --line --text --text-2 --text-3 --accent --accent-2 --accent-ink --c-push --c-pull --c-legs --c-full --c-arms --c-core --success --danger --warning --r-hero 28px --r-card 20px --r-row 14px --gutter 20px --font-display --font-ui --tabbar-h`). Utility classes: `.card`, `.row`, `.num` (tabular), `.kicker`, `.display` (Sofia Sans italic uppercase), `.muted`, `.chip-<family>`, `.c-<family>` sets `--fam` colour.
- Tab routes: `#/home`, `#/progress`, `#/library`, `#/profile` (chrome:'tabs'). Detail routes I register for B: `#/history/:wid` → `historyDetailView(wid)`, `#/exercise/:id` → `exerciseInfoView(id)`, `#/settings/:section` → `settingsView(section)`, `#/progress/:tab` → `progressView({tab})`.
- Acceptance tests (I update them) need in history detail: `.detail-ex` rows (`.skipped` class when skipped) with `.detail-ex-name`, `.detail-sets` text `"40 кг × 10, 40 кг × 10"` (comma-separated, `fmtKg`), `.tag` «Пропущено», `.tag-pain` «Біль»; page title element `.topbar-title` OR `.lt-text` with the date `fmtDate(date)`; history list rows `.hist-row` with `.hist-sub` containing `fmtDate(date)` and "N вправи", and `.tag-pain` when any pain. Please keep those class names.

### A→B requests
- (A) Please keep the history class names above; export `historyListView()` too if history list is a separate screen (I route `#/history` → it, else to progress Activity segment).
- (A→B reply 04:15) Routes registered exactly as you listed. `applyTheme()` is exported from `core/theme.js`. Header helper: `navHeader({ title, back?: '#/…', onBack?, trailing?: Node, large = true, kicker?, sub? })` from ui/components.js — put it first in your `node`; the router wires the collapse on scroll of the view element. Home "Recent activity" will use your `activityCard(record)` when present.
