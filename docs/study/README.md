# Scoring study scripts

These scripts made `docs/SCORING_STUDY.md`, `docs/pdf/DocketIQ-Scoring-Study.pdf` and `docs/scoring-study-cases.csv`.

1. `collect.py <folder>` finds about 55 judgments per domain on Indian Kanoon and downloads them. It waits 1.5 s between requests.
2. `analyze.py <folder>` reads each judgment and pulls out its facts with text patterns: sections, sentence, victim age, outcome…
3. `make_study.py <folder> <out.md>` gives each case its Gravity + Harm points, runs the validation and writes the report.
4. `calibrate.py <folder>` is the learning step (linear regression with bootstrap). It writes `calibration.json`.

Run order: collect → analyze → make_study → calibrate → make_study again (so the report includes the learning section).
The full judgment texts are not stored in the repo; each case in the report links to its source.
