# Fitness tracker dataset — QA and cleaning report

## Profile
- Input: `fitness_tracker_dataset.csv` in the user-uploaded archive.
- SHA-256: `875c8edba57055a9347fd538014c263033573310d4928729d7f886d65c5a0720`
- Rows: **1,000,000**; original columns: **12**.
- Coverage: **2023-01-01 to 2025-09-26**, 1,000 consecutive dates.
- User-like IDs: **999** (1–999).
- Rows per date: exactly **1,000**.
- Exact duplicate rows: **0**.
- Missing `workout_type`: **143,120**.
- Invalid dates: **0**.
- Rows involved in repeated `(user_id, date)` groups: **631,552**.
- Extra rows beyond first occurrence for repeated keys: **367,625**.
- Distinct repeated keys: **263,927**.

## Cleaning
Column names and categorical whitespace normalized; date parsed to ISO; numeric fields explicitly converted; stable source row number added; flags added for repeated user/date keys, missing workout type, and valid date. All one million rows were preserved. No imputation, clipping, row deletion, or ambiguous aggregation was performed.

## Interpretation limits
The archive contains no source URL, author, license, measurement protocol, or codebook. Exactly 1,000 rows per date, a limited ID range, near-uniform categorical frequencies, and near-zero numeric correlations are consistent with generated data, but do not prove it. Repeated user/date keys cannot be resolved without an event ID or source rule. Calories, activity, sleep, steps, distance and heart-rate semantics are not independently verified.

## FitTrack integration decision
The public app uses a separate Research Dataset panel with monthly descriptive aggregates only. No row from this dataset is inserted into personal activity, goals, IndexedDB user records, or cloud sync. The full CSV and cleaned million-row export are not committed to the public repository because source provenance and redistribution rights are unknown. Do not use for medical decisions, production personalization, causal inference, or validated model training.
