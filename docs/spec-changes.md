# Spec changes (main vs the A4 / MVP spec)

Owner policy (2026-11-30): `main` may depart from the A4/MVP spec when the product is better. When an acceptance test
conflicts with a change, the test is updated to the new behaviour and the change is logged here with the reason.
Tests are never loosened just to pass. Branch `a4` and tag `tester-2026-11-29` keep the original behaviour.

## Batch 9 (UX test synthesis, 2026-11-30)

| # | Area | Was | Now | Reason | Test change |
|---|---|---|---|---|---|
| 1 | Exercise names | English names on screen (`nameEn`), checked by the `shown()` helper in `tests/acceptance.mjs` | Ukrainian `name` everywhere; English as small second line on the exercise page, search matches both | 5/5 blind testers could not read the English names; DESIGN.md Language rule updated | `shown()` now returns `name`; no assertion changed |
| 2 | Set ✓ with empty weight | Always showed «Вага має бути числом від 0 до 300 кг» (S5-NEG wording) | Empty field takes the previous set, else the suggestion/hint; the error stays for typed junk (S5-NEG) and for empty with nothing to suggest | First tap in the app produced an error for 4/5 testers | none: S5-NEG types `-10` / `abc` |
