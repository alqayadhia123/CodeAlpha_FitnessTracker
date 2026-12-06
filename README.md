# FitTrack App

**Live application:** https://fittrack-app-rosy.vercel.app

**Repository:** https://github.com/alqayadhia123/CodeAlpha_FitnessTracker

A local-first fitness and activity tracker built for the CodeAlpha App Development Internship.

## Features
- Responsive dashboard with weekly activity chart and goal progress.
- Daily activity log: steps, user-reported calories, sleep and weight.
- Workout log with category and duration.
- Arabic/English interface with RTL/LTR layout.
- IndexedDB persistence through Dexie; works without a cloud account.
- Synthetic demo data is clearly labelled and stored separately from personal records.
- Research analytics area profiles an isolated 1M-row unverified sample; it never enters personal totals or cloud sync.
- JSON backup export.
- Optional Supabase email authentication and cloud sync foundation.
- PWA manifest and installable app metadata.

## Run locally
```bash
npm install
npm run dev
```

## Verify
```bash
npm run typecheck
npm test
npm run build
```

## Optional cloud setup
1. Create a Supabase project on the free tier.
2. Review and apply `supabase/migrations/202612060001_fittrack_schema.sql`.
3. Copy `.env.example` to `.env.local`.
4. Set `VITE_SUPABASE_URL` and the publishable/anon client key.
5. Never put a service-role key in the browser.
6. Register an account in Settings and choose Sync.

The cloud migration is a project artifact only; it has not been applied to any database by this repository setup.

## Data integrity and privacy
- Personal records use the `user` source.
- Demo rows use `synthetic_demo` and are excluded from personal totals.
- The 1M-row uploaded sample is not redistributed in the public repository. Only a compact descriptive summary, reproducible cleaning script and QA documentation are included; source provenance and redistribution license remain unverified.
- The earlier 96-row sample remains excluded until its source/license and date discrepancy are resolved.
- Calories are user/source-reported values, not a medically validated energy estimate.
- Data is stored locally in the browser unless the user configures cloud sync.

## Dependency security

The CI pipeline audits npm dependencies and fails on high or critical advisories. Vendor chunks are split to reduce the initial JavaScript payload.

## Research dataset governance

The Analytics page includes a separately labelled research sample (1,000,000 rows; 2023-01-01 to 2025-09-26). It is unverified and may be generated data. Duplicate `(user_id, date)` keys are flagged, not silently removed. The app uses only precomputed descriptive aggregates for the research panel. No research rows are imported into personal IndexedDB records, goals, or cloud synchronization. See `research/fitness-dataset/` and `scripts/clean_fitness_dataset.py`.

## Current limitations
- Cloud schema and basic activity/workout synchronization are provided as an optional foundation; full multi-device conflict resolution and account-switch workflows require additional integration testing.
- JSON export is implemented; restore/import UI is planned for a subsequent patch.
- The app does not connect to wearable devices or provide medical advice.
