#!/usr/bin/env python3
"""Reproducible, non-destructive cleaning for the FitTrack sample CSV."""
import argparse, hashlib, json
from pathlib import Path
import pandas as pd

NUMERIC = ["user_id","steps","calories_burned","distance_km","active_minutes","sleep_hours","heart_rate_avg"]
CATEGORICAL = ["workout_type","weather_conditions","location","mood"]

def clean_frame(frame):
    data = frame.copy()
    data.columns = [str(c).strip().lower() for c in data.columns]
    for col in CATEGORICAL:
        if col in data:
            data[col] = data[col].astype("string").str.strip().replace({"":pd.NA,"None":pd.NA,"none":pd.NA,"NULL":pd.NA,"null":pd.NA})
    if "date" in data:
        data["date"] = pd.to_datetime(data["date"],errors="coerce").dt.strftime("%Y-%m-%d")
    for col in NUMERIC:
        if col in data:
            data[col] = pd.to_numeric(data[col],errors="coerce")
    data.insert(0,"source_row_number",range(1,len(data)+1))
    data["duplicate_user_date"] = data.duplicated(["user_id","date"],keep=False)
    data["workout_type_missing"] = data["workout_type"].isna()
    data["date_valid"] = data["date"].notna()
    return data

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("input_csv",type=Path)
    parser.add_argument("--output-dir",type=Path,default=Path("."))
    args=parser.parse_args()
    frame=pd.read_csv(args.input_csv)
    cleaned=clean_frame(frame)
    output=args.output_dir/"data/processed/fitness_tracker_cleaned.csv.gz"
    output.parent.mkdir(parents=True,exist_ok=True)
    cleaned.to_csv(output,index=False,compression="gzip",na_rep="")
    report={
      "input":args.input_csv.name,
      "input_sha256":hashlib.sha256(args.input_csv.read_bytes()).hexdigest(),
      "rows":int(len(cleaned)),
      "exact_duplicate_rows":int(frame.duplicated().sum()),
      "rows_in_duplicate_user_date_groups":int(cleaned.duplicate_user_date.sum()),
      "extra_duplicate_user_date_rows":int(cleaned.duplicated(["user_id","date"]).sum()),
      "distinct_duplicate_user_date_keys":int(cleaned.loc[cleaned.duplicate_user_date,["user_id","date"]].drop_duplicates().shape[0]),
      "missing_by_column":{str(k):int(v) for k,v in frame.isna().sum().items()},
      "invalid_dates":int((~cleaned.date_valid).sum()),
      "date_min":str(cleaned.date.min()),"date_max":str(cleaned.date.max()),
      "unique_dates":int(cleaned.date.nunique()),"unique_users":int(cleaned.user_id.nunique()),
      "policy":"preserve all rows; flag ambiguous keys; do not impute, clip or infer clinical validity"
    }
    docs=args.output_dir/"docs"; docs.mkdir(parents=True,exist_ok=True)
    (docs/"data_quality_report.json").write_text(json.dumps(report,indent=2,ensure_ascii=False),encoding="utf-8")
    print(json.dumps(report,indent=2,ensure_ascii=False))

if __name__=="__main__": main()
