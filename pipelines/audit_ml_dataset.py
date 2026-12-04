import pandas as pd
from sqlalchemy import create_engine

engine = create_engine(
    "postgresql+psycopg:///houshbin"
)

df = pd.read_sql(
    "SELECT * FROM ml.smile_preoperative_v1",
    engine
)

features = [
    "age_years",
    "sex",
    "pre_sphere_d",
    "pre_cylinder_d",
    "pre_axis_deg",
    "pre_iop_mmhg",
    "pre_cct_um",
    "pre_acd_mm"
]

audit = pd.DataFrame({
    "data_type": df[features].dtypes.astype(str),
    "missing": df[features].isna().sum(),
    "unique_values": df[features].nunique()
})

print("HOUSHBIN Machine Learning Dataset Audit")
print(f"\nObservations: {len(df)}")

print("\nFeature completeness:")
print(audit.to_string())

print("\nNumerical feature statistics:")
print(
    df[features]
    .select_dtypes(include="number")
    .describe()
    .round(3)
    .to_string()
)

print("\nPrediction target:")
print(df["target_se_d"].describe().round(3))

print("\nPreoperative SE discrepancies:")
print((df["pre_se_discrepancy_d"] > 0.01).sum())

print("\nAudit completed successfully.")
