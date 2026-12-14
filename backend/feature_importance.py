
import joblib
import pandas as pd
from pathlib import Path

folder = Path(__file__).parent

model = joblib.load(folder / "flood_severity_model.joblib")

features = [
    "T1d", "T2d", "T3d", "T4d", "T5d",
    "T6d", "T7d", "T8d", "T9d", "T10d",
    "Drainage Area",
    "Catchment Relief",
    "Catchment Length",
    "Drainage Density",
    "Annual Precipitation",
    "Population Density",
    "Land cover",
    "Soil type",
    "lithology type"
]

importance = model.named_steps["classifier"].feature_importances_

encoded_features = (
    model.named_steps["preprocessor"]
    .get_feature_names_out()
)

result = pd.DataFrame({
    "Feature": encoded_features,
    "Importance": importance
})

result = result.sort_values(
    by="Importance",
    ascending=False
)

print("\nTOP 15 IMPORTANT FEATURES:")
print(result.head(15).to_string(index=False))
