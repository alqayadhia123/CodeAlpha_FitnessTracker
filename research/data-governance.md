# Research dataset governance — FitTrack

## Source package reviewed
The supplied preparation package describes a 96-row, seven-column historical CSV covering 2017-10-06 through 2018-01-09. It includes a raw copy, a normalized copy, a data dictionary, a QA report, and integration notes.

## Release decision
The CSV files are intentionally not committed to this public repository and are not bundled into the deployed app. The package does not identify the original Kaggle page, dataset author, data citation, or a license covering redistribution of the data. A software repository license does not automatically license a third-party dataset.

## Data-quality findings reported by the supplied QA report
- 96 observations; seven original source columns.
- No missing cells, invalid dates, duplicate raw dates, or adjacent-day gaps were reported for the raw CSV.
- 15 observations have fewer than 500 steps; 5 report zero calories; 12 report fewer than 4 sleep hours.
- The source codes for mood are 100, 200, and 300; their meanings are not confirmed by an original source codebook.
- The source activity code contains 0 and 500, not conventional Boolean values.
- Reported calories have no documented unit or definition.
- The supplied report reports a Pearson correlation of 0.989 between steps and reported calories; this is association only and may reflect derivation or leakage.

## Integrity discrepancy requiring correction
The raw CSV contains a row dated 2017-11-14. The supplied processed CSV instead labels that row 2017-10-14, duplicating an earlier date and omitting 2017-11-14. This contradicts the processed QA report's claim of zero duplicate dates and zero date gaps. The processed file must be regenerated from the raw CSV and revalidated before any research import.

## Safe integration rules
1. Do not treat this historical sample as a live wearable feed or a real user's personal history.
2. Keep any future import under a separate `research_sample` source namespace.
3. Preserve original measurements; QA flags are review aids, not clinical thresholds.
4. Do not infer mood meanings, Boolean activity meaning, calorie units, or causal relationships.
5. Do not train or validate a production calorie estimator with this sample.
6. Do not publish the raw or processed CSV until the original source and dataset redistribution license are verified.

## FitTrack implementation
The public app currently uses explicitly synthetic demo records for chart previews. Personal user records are stored separately in IndexedDB. The research CSV is excluded from public deployment assets.


## Additional uploaded dataset reviewed (2026-12-07)

A separate archive supplied `fitness_tracker_dataset.csv` with 1,000,000 rows and 12 original columns, covering 2023-01-01 through 2025-09-26. Its source URL, author, collection protocol, and redistribution license were not supplied.

- 143,120 rows have missing `workout_type`.
- 0 exact duplicate rows were found.
- 367,625 extra rows repeat an existing `(user_id, date)` key; 631,552 rows are part of repeated-key groups. The source provides no event ID or rule for these repeats, so all rows were retained and flagged.
- There are exactly 1,000 rows per date across 1,000 consecutive dates, while the file contains 999 user-like IDs. Near-uniform distributions and near-zero numeric correlations are structural indicators consistent with generated data, but not proof.
- No values were imputed, clipped, or deleted. The cleaning output adds row lineage and QA flags.
- The public repository contains only a compact monthly summary, QA report, data dictionary, and reproducible cleaning script—not the million-row source or cleaned CSV.
- FitTrack's Analytics page presents a clearly isolated research-data panel. It does not load this sample into personal activity records, goals, or cloud sync, and its descriptive chart is not a population trend or health recommendation.

Release gate: verify source provenance and redistribution rights before publishing the full dataset. Do not use it for medical decisions, production personalization, causal inference, or validated model training.
