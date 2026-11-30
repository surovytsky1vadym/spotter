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
