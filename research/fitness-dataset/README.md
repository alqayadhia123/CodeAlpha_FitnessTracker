# Research fitness dataset

The Analytics view exposes this dataset only as an isolated, unverified research sample. The original million-row CSV and cleaned full export are not stored in this public repository because provenance and redistribution rights are unknown.

Run the reproducible cleaner with `python -m pip install pandas` then `python scripts/clean_fitness_dataset.py path/to/fitness_tracker_dataset.csv --output-dir .`. It preserves all rows and flags ambiguous repeated user/date keys.

See `data_quality_report.md` and `data_dictionary.md`. The monthly aggregates are descriptive only and must not be treated as personal or population-level evidence.
