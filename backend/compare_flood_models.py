import pandas as pd
from pathlib import Path

from sklearn.model_selection import GroupShuffleSplit
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.pipeline import Pipeline
from sklearn.impute import SimpleImputer
from sklearn.ensemble import RandomForestClassifier, ExtraTreesClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    balanced_accuracy_score,
    recall_score,
    classification_report,
    confusion_matrix
)

# --------------------------------------------------
# 1. Load the prepared dataset
# --------------------------------------------------
backend_folder = Path(__file__).parent
data_file = backend_folder / "data" / "floodguard_combined_dataset.csv"

df = pd.read_csv(data_file)

# --------------------------------------------------
# 2. Select features and target
# --------------------------------------------------
numeric_features = [
    "T1d", "T2d", "T3d", "T4d", "T5d",
    "T6d", "T7d", "T8d", "T9d", "T10d",
    "Drainage Area",
    "Catchment Relief",
    "Catchment Length",
    "Drainage Density",
    "Annual Precipitation",
    "Population Density"
]

categorical_features = [
    "Land cover",
    "Soil type",
    "lithology type"
]

features = numeric_features + categorical_features

X = df[features]
y = df["Flood Type"].map({
    "Flood": 0,
    "Severe Flood": 1
})

# Remove any rows without a valid target
valid_rows = y.notna()
X = X.loc[valid_rows]
y = y.loc[valid_rows]
groups = df.loc[valid_rows, "GaugeID"]

# --------------------------------------------------
# 3. Split by station to avoid station overlap
# --------------------------------------------------
splitter = GroupShuffleSplit(
    n_splits=1,
    test_size=0.2,
    random_state=42
)

train_idx, test_idx = next(splitter.split(X, y, groups=groups))

X_train = X.iloc[train_idx]
X_test = X.iloc[test_idx]
y_train = y.iloc[train_idx]
y_test = y.iloc[test_idx]

# --------------------------------------------------
# 4. Preprocess features
# --------------------------------------------------
numeric_preprocessor = Pipeline([
    ("imputer", SimpleImputer(strategy="median")),
    ("scaler", StandardScaler())
])

categorical_preprocessor = Pipeline([
    ("imputer", SimpleImputer(strategy="most_frequent")),
    ("encoder", OneHotEncoder(handle_unknown="ignore"))
])

preprocessor = ColumnTransformer([
    ("numeric", numeric_preprocessor, numeric_features),
    ("categorical", categorical_preprocessor, categorical_features)
])

# --------------------------------------------------
# 5. Define models to compare
# --------------------------------------------------
models = {
    "Random Forest": RandomForestClassifier(
        n_estimators=200,
        random_state=42,
        class_weight="balanced",
        n_jobs=-1
    ),

    "Extra Trees": ExtraTreesClassifier(
        n_estimators=200,
        random_state=42,
        class_weight="balanced",
        n_jobs=-1
    ),

    "Logistic Regression": LogisticRegression(
        max_iter=2000,
        class_weight="balanced",
        random_state=42
    )
}

# --------------------------------------------------
# 6. Train and evaluate each model
# --------------------------------------------------
results = []

for name, classifier in models.items():
    print("\n" + "=" * 60)
    print("MODEL:", name)
    print("=" * 60)

    model = Pipeline([
        ("preprocessor", preprocessor),
        ("classifier", classifier)
    ])

    print("Training...")
    model.fit(X_train, y_train)

    predictions = model.predict(X_test)

    accuracy = accuracy_score(y_test, predictions)
    balanced_accuracy = balanced_accuracy_score(y_test, predictions)
    severe_recall = recall_score(y_test, predictions, pos_label=1)

    results.append({
        "Model": name,
        "Accuracy": accuracy,
        "Balanced Accuracy": balanced_accuracy,
        "Severe Flood Recall": severe_recall
    })

    print(f"\nAccuracy: {accuracy:.4f}")
    print(f"Balanced Accuracy: {balanced_accuracy:.4f}")
    print(f"Severe Flood Recall: {severe_recall:.4f}")

    print("\nClassification Report:")
    print(classification_report(
        y_test,
        predictions,
        labels=[0, 1],
        target_names=["Flood", "Severe Flood"],
        zero_division=0
    ))

    print("Confusion Matrix:")
    print(confusion_matrix(y_test, predictions, labels=[0, 1]))

# --------------------------------------------------
# 7. Show comparison
# --------------------------------------------------
results_df = pd.DataFrame(results)
results_df = results_df.sort_values(
    by="Balanced Accuracy",
    ascending=False
)

print("\n" + "=" * 60)
print("FINAL MODEL COMPARISON")
print("=" * 60)
print(results_df.to_string(index=False))

print("\nNote: This is an initial comparison on one station-based split.")
print("Do not use the model for real-world flood warnings without")
print("further validation and domain review.")
