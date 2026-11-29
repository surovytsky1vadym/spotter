# Approved screenshot baselines

Only the owner approves files in this folder. Builders and tests never write here and never update a baseline to make a run pass (that counts as weakening a test).

- Candidates are generated into `tests/baselines-pending/` with `node tests/visual.mjs --write-pending`.
- To approve a screen, the owner reviews the candidate and moves/copies it here under the same name.
- `node tests/visual.mjs` compares against these files (iPhone 15, dark, DPR 1, max 1% differing pixels). A screen with no baseline reports "pending approval" and does not fail; a screen with a baseline that differs fails.
