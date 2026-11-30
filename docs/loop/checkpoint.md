# Checkpoint (2026-12-01 ~06:45): Opus phase → cheaper models

Usage: owner /usage 12% (06:25) → 20% (06:30); an Opus builder burns ≈1.6%/min (statusline cost excludes subagents).
Owner /usage 25% at 06:45 (Opus builder ≈ 30k tokens per 1%). Opus phase continues to 50%; this file is the interim checkpoint.

## Done so far (overnight + Opus phase)
| Step | Model | Result |
|---|---|---|
| Batch 6 part 2 (calendar/.ics, plan editor, «Мій зал») | Sonnet ×3 | built on batch-6b-planning-gym, unit 99/99, S1–S6 ip15 pass; not merged |
| loop-shots sweep script | Sonnet | 248 shots / 147 s |
| r1 critique | Opus | 5.7/10, 94 defects |
| r1 fixes | Sonnet | 9/9 P0, 47/54 P1, 24/31 P2; new icon; 4 lint checks; acceptance 22/22 |
| r2 critique + 4 directions | Opus | defects 6.3, aesthetics 7.0 |
| r2 fixes | Sonnet | P0 + most P1/P2 (docs/loop/r2-fixes.md), lint +4 rules |
| samples r2/r2b/r2c (editorial, instrument, poster, aurora, editorial-hybrid) | Sonnet build / Opus rate | best 9.0 (editorial-hybrid), plateau |
| r3 research + 3 new directions | Opus | plates / score / atlas |
| r3 samples | Sonnet | plates 9.0 closest; score, atlas dropped |
| r3b plates refinement | **Opus** | 10/10 brief items, non-barbell glyph family (dumbbell, pin-stack, bodyweight, timed), PR share card, 20 shots; self-reviewed; not yet rated |

## How the Opus builder did
- Followed the brief fully and documented 2 justified deviations; craft notably higher than the Sonnet samples (material rendering, glyph family sheet, icon size ladder 180→29px).
- Cost: 159k tokens, 13 min, 41 tool calls — about 20% of the session budget for one sample iteration.
- Finding: Opus is worth it for design building; Sonnet is fine for defect fixing and sweeps.

## Next (cheaper models)
- Sonnet critic rates r3b (strict, Gen-Z test, must suggest directions). If < 9.7 → synthesis step (redesign-loop.md).

## Checkpoint at ≈50% (2026-12-01 ~07:30)
- Opus phase results: plates r3b 8.9 → «Штанга» synthesis 8.7 aesthetics / 7.0 share-ability (critic: system is a good base,
  ceiling ≈9.2–9.3 without a signature shareable moment). Best single direction so far still 9.0 (editorial-hybrid, plates r3).
- Cost per step (Opus): builder ≈160k tokens ≈5%; critic with contact sheets ≈3%. Sonnet base-polish stopped (old design).
- Second half (owner-approved): same Opus builder refines «Штанга» (warm cache via SendMessage), then one fresh Opus
  critic; if gate < 9.5 → fresh research for a signature shareable moment, added onto «Штанга». Scripts for everything else.
