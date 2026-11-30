# Spotter loop: reference notes (r1, Nov 2026)

## Apple HIG (iOS 26 / Liquid Glass, updated Sep 2025)
- Glass is for the navigation/control layer only (tab bar, toolbars, sheets). Do not put glass on content cards. Use glass sparingly, on the few most important controls.
- Two variants: regular (blurs and adjusts luminosity; use with text-heavy UI) and clear (only over photos/video, add a 35% dark dim layer when the media is bright).
- On materials, use vibrant label tiers (primary/secondary/tertiary). Never quaternary-level grey on thin glass.
- Tab bar floats above content. Content scrolls under it and peeks through. Tab bars shrink/minimise on scroll to give focus to content. Use them only for top-level sections; a tab is never an action.
- A persistent action can live as an *accessory* above the tab bar (like a mini player). This is a better model for "Train / resume workout" than a raised centre button that breaks the pill.
- Tab icons: one consistent stroke weight, filled variant for the selected state. Always show labels, or show none; don't label only the active tab.
- Type: body 17, callout 16, subheadline 15, footnote 13, caption 12, minimum 11. Large title 34 bold. Inputs ≥16px on the web to avoid iOS zoom. Targets ≥44×44pt.
- Layout: 16–20pt margins, consistent across every screen. Concentric radii (inner = outer − inset). Keep the content inside the safe area; nothing important under the home indicator.
- Scroll edge effect: content fades/blurs under bars rather than being cut by a hard line.

## Premium fitness apps: what they do well
- Strong / Hevy: the set table *is* the screen. Columns are Set · Previous · kg · Reps · ✓ in a strict grid, with tabular figures and the "previous" value inline in grey. Logging a set takes one tap.
- Fitbod: a muscle-recovery heatmap gives the reason for the next workout. Exercise cards are clean, with consistent studio thumbnails (one look and lighting, no third-party thumbnails).
- Ladder: coach-led and editorial. Full-bleed video, one huge number, almost no chrome. Accent colour is reserved for the single primary action.
- Apple Fitness: rings are the brand. One metric per colour, black canvas, SF Pro Rounded numerals, generous whitespace and very few borders.
- Gentler Streak / Strava: one hero per screen, a feed of cards with a strict internal grid, and restrained colour (the accent is never used for decoration).
- Active-workout pattern: show elapsed time, done and remaining work together. Reopening the app returns you to the session. Prefilled values stay visibly "unconfirmed" until ticked. Rest timer is tied to the confirmed set, can be extended or skipped, and the next-set action stays explicit.
- Before starting: session purpose, duration, exercise count and key equipment on one card.
- Finish: summary of done vs skipped, PRs, and allow corrections before saving.

## Rules to apply to Spotter
1. One accent use per viewport, reserved for the primary action and live state. Category colours only in data viz.
2. One card recipe: radius 20, inset 16, title 17/600, meta 13/text-2. No borders and fills combined.
3. Gutter 20 everywhere; section gap 32; card-to-card gap 12.
4. Display italic only for heroes and big numbers, max 2 per screen.
5. Contrast: text-3 (#71717A on #18181B is about 3.9:1) is for non-essential text only, never for values or labels users need.

Sources: developer.apple.com/design/human-interface-guidelines/materials, /tab-bars; WWDC25 session 284; screensdesign.com workout-tracker patterns; hevyapp.com.

## Round 2 learnings (critic r2, Nov 2026)
- Apple Design Awards 2026 (June 2026): Visuals & Graphics app winner **Tide Guide**, praised for charts "filled with custom animations", Liquid Glass integration and a palette that matches the sky. Interaction winner **Moonlitt**, praised for an "elegant" interface and "best-in-class Liquid Glass integration". Lesson: colour that *comes from the content* (sky/session), animated charts, glass only on controls. The Outsiders: Athlete Tracker and Harvee were health finalists. Sources: apple.com/newsroom/2026/06/apple-reveals-winners-of-the-2026-apple-design-awards/, 9to5mac.com/2026/06/02/apple-reveals-apple-design-awards-app-and-game-winners-for-2026/.
- ADA 2025: Lumy (curated palette, elegant widgets) and Denim (mesh gradients, elegant text) were Delight finalists. Mela's "cooking mode dims everything except the current step" maps directly to the live set row. Source: developer.apple.com/design/awards/2025/.
- 2026 tracker roundups (designrush, indiehackers GymStreak review): the praise is for dark default, clean type, subtle set-complete animation, and large uppercase session headers (ASICS Studio).
- What failed in r1-after: ember used for selection, links, icons, cues and glows at once ("wall of orange"). The 14% ember mix gives a muddy rust. Utility screens (library, settings) have no imagery or typographic idea. Next: accent = action + live state only; colour comes from the day family/session; selection is neutral.

## Round 3 learnings (fresh research, 30 Nov 2026)
**Why five directions plateaued.** Editorial, instrument, poster, aurora and the editorial-hybrid were each "one move": a typeface, a palette or a material applied to a generic table. On the screens without photos (set log, rest, lists, stats), the move ran out and the screen became an ordinary Onest or mono table. Each direction was a *skin*. None had a *system*: no glyph or chart grammar came from the training data itself. Poster's and aurora's moves (giant type and mesh glass) also could not scale to dense screens.

**What award-level non-photo screens do instead (transferable):**
- **The data is the ornament.** Tide Guide won ADA 2026 Visuals & Graphics for full-screen charts "filled with custom animations" and a palette that comes from the content (the sky). The chart is the hero, not a widget under one. → Spotter's set, rest and progress screens need an ownable *glyph* drawn from the lift itself. (apple.com/newsroom/2026/06/apple-reveals-winners-of-the-2026-apple-design-awards/)
- **The real-world analogy is the system.** Flighty (ADA winner) builds everything from airport departure-board conventions: one line per flight, fixed status hues paired with text labels, monospaced live numerals, state-aware cards and a linear route bar with a marker. → Borrow the gym's own artefacts (plates, bar, rack, chalk board) rather than generic UI. (developer.apple.com/news/?id=970ncww4; blakecrosley.com/guides/design/flighty)
- **Three zoom levels of data viz, one semantic colour language.** Oura's 2025 redesign (by Instrument) layers an abstract at-a-glance indicator, then focused short-term metrics, then exploratory long-range views, with colour reserved for the body's state. → One glyph at four scales (XL hero, M live, S rack, XS inline). Colour means state, never decoration. (instrument.com/work/oura-app; ouraring.com/blog/new-app-design)
- **Fewer, bigger dials.** Whoop's 2025 home shows three dials, each opening its own deep-dive page. → One hero metric per screen; the rest drills down. (whoop.com/thelocker/everything-whoop-launched-in-2025)
- **Make up with feel what the screen lacks.** (Not Boring) Habits, Weather and Camera (ADA 2026 V&G finalist) use real materials, lighting, physics, sound and haptics to turn "a single checkbox into an entire experience". → The ✓ key is the one control that earns material depth, press travel and a haptic. Everything else stays flat. (apps.apple.com/us/story/id1591100111; notbor.ing)
- **Warmth from a recurring illustrated character.** Gentler Streak (ADA 2024) puts its abstract mascot Yorhart on the top of the Streak tab and over charts, and translates numbers into plain-language status. → An illustrative system on the home screen beats a stock photo. (sketch.com/blog/gentler-streak)
- **One object as the brand.** Opal's gem changes colour with focus state and has become its whole identity. → One object that changes with the data (here: the loaded bar). (opalapp.com/blog/designing-for-wellbeing; brandkit.opal.so)
- **Dot-matrix and display tricks as accents only.** Nothing OS 5 moved everyday text to Geist and kept the Ndot face "more intentionally" as an accent. → Any display face or mono should appear at most 2–3 times per screen (instrument's mono caps failed at about 10 per screen). (androidauthority.com/nothing-os-5-0-3702682)
- **Fluid continuity.** Family's "trays" and morphing transitions keep the user oriented. A critic noted that its number animations "stop all of a sudden", so kinetic numerals need spring settling, not a hard stop. (benji.org/family-values; studio21design.substack.com)
- **Interaction craft.** Rauno Freiberg's guidelines cover animation timing, motion physics and predictable gestures. → Every animation is interruptible, runs under 300 ms, and respects reduced motion. (interfaces.rauno.me)
- **Cyrillic-capable variable type (verified).** Science Gothic: wdth 50–200, wght 100–900, contrast 0–85, slnt, extended Cyrillic (Thomas Phinney et al.). Geist and Geist Mono: redesigned Cyrillic in v1.7. Martian Mono: wdth axis plus Ukrainian Cyrillic. Roboto Flex: 12 axes including GRAD, which changes weight without changing width, so live digits never jump. (fontsource.org/fonts/science-gothic; github.com/vercel/geist-font/releases; fonts.google.com/specimen/Martian+Mono; m2.material.io/blog/roboto-flex)
- **Category gap.** Strength trackers (Strong, Hevy, Lyfta, Ladder, Bevel) still log in plain tables. Bevel's own users call its in-workout UI "cluttered and finicky". Nobody draws the weight. That is the opening. (feedback.bevel.health; screensdesign.com/articles/workout-tracker-app-design-examples)
