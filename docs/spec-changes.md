# Spec changes (main vs the A4 / MVP spec)

Owner policy (2026-11-30): `main` may depart from the A4/MVP spec when the product is better. When an acceptance test
conflicts with a change, the test is updated to the new behaviour and the change is logged here with the reason.
Tests are never loosened just to pass. Branch `a4` and tag `tester-2026-11-29` keep the original behaviour.

## Batch 9 (UX test synthesis, 2026-11-30)

| # | Area | Was | Now | Reason | Test change |
|---|---|---|---|---|---|
| 1 | Exercise names | English names on screen (`nameEn`), checked by the `shown()` helper in `tests/acceptance.mjs` | Ukrainian `name` everywhere; English as small second line on the exercise page, search matches both | 5/5 blind testers could not read the English names; DESIGN.md Language rule updated | `shown()` now returns `name`; no assertion changed |
| 2 | Set ✓ with empty weight | Always showed «Вага має бути числом від 0 до 300 кг» (S5-NEG wording) | Empty field takes the previous set, else the suggestion/hint; the error stays for typed junk (S5-NEG) and for empty with nothing to suggest | First tap in the app produced an error for 4/5 testers | none: S5-NEG types `-10` / `abc` |
| 3 | Split step (S1 step 8) | 15 split cards, nothing chosen, jargon subtitles | Recommended split preselected with «Рекомендуємо», 2 alternatives, rest under «Інші варіанти (для досвідчених)»; plain-language subtitles; step is now 7 | 5/5 testers hit a jargon wall; auto-plan removes decision fatigue | `quiz()` helper: step numbers; tests still tap a split by name (all used splits are in the visible set) |
| 4 | Quiz length | 8 steps: goal, level, location, equipment, days, injuries, name+gender, split | 7 steps; gym skips equipment (chip «Обладнання: усе · Змінити» on step 3, progress shows 6 steps); name and gender asked after the plan reveal; install card is compact | Onboarding felt long; name/gender are optional and not needed to build the plan | `quiz()` helper skips step 4 for «У залі», no nickname step, split is `#/quiz/7`; S1-NEG deep link is `#/quiz/7`; install button is «Продовжити тут». Assertions unchanged (S1-NEG goal message verbatim; quiz_completed props unchanged, `nick` is now always empty there) |
| 5 | Home «Далі» | Always «завтра», tapping it started a check-in | Shows the real next planned day from the chosen weekdays («у середу», «завтра» only when true) and opens a read-only preview `#/next` with «Почати»; plan rows open the exercise page; «Редагувати» next to the plan | A false «завтра» made the plan look dumb; rows looked tappable but did nothing | none (no AC covers Home's next row) |
