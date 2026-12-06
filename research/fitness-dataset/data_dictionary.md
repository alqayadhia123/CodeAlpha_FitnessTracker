# Data dictionary

| Field | Type | Meaning | Caveat |
|---|---|---|---|
| `user_id` | integer | User-like identifier | 999 distinct values; origin unknown |
| `date` | ISO date | Record date | 1,000 consecutive dates |
| `steps` | integer | Step count | Collection method undocumented |
| `calories_burned` | decimal | Reported calories | Definition/unit undocumented |
| `distance_km` | decimal | Distance in km | Derivation unknown |
| `active_minutes` | integer | Active minutes | Semantics undocumented |
| `sleep_hours` | decimal | Sleep duration | Source/device unknown |
| `heart_rate_avg` | integer | Average heart rate | Protocol unknown |
| `workout_type` | category/null | Workout category | 143,120 missing |
| `weather_conditions` | category | Weather label | Source unknown |
| `location` | category | Context label | Not geospatial |
| `mood` | category | Mood label | Subjective; not clinical |

The cleaned export adds `source_row_number`, `duplicate_user_date`, `workout_type_missing`, and `date_valid`. Repeated `(user_id, date)` keys are flagged and retained because no event identifier or aggregation rule was provided.
