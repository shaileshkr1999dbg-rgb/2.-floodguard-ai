"""
FloodGuard AI - Gradient Boosting Model Comparison

Place this file directly inside backend.
Run from the project root:
    py backend/compare_boosting_models.py

Compares Gradient Boosting, HistGradientBoosting, and AdaBoost using
station-based cross-validation and one untouched station holdout.
Does not overwrite the existing saved models.
"""

from pathlib import Path
import warnings

import numpy as np
import pandas as pd

from sklearn.compose import ColumnTransformer
from sklearn.ensemble import (
    AdaBoostClassifier,
    GradientBoostingClassifier,
    HistGradientBoostingClassifier,
)
from sklearn.impute import SimpleImputer
from sklearn.metrics import (
    accuracy_score,
    balanced_accuracy_score,
    classification_report,
    confusion_matrix,
    recall_score,
)
from sklearn.model_selection import GroupKFold, GroupShuffleSplit, cross_validate
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

warnings.filterwarnings("ignore")


def main():
    backend = Path(__file__).resolve().parent
    data_path = backend / "data" / "floodguard_combined_dataset.csv"

    print("=" * 66)
    print("FLOODGUARD AI - GRADIENT BOOSTING MODEL COMPARISON")
    print("=" * 66)

    if not data_path.exists():
        print("\nERROR: Dataset not found:", data_path)
        return

    df = pd.read_csv(data_path)

    numeric_features = [
        "T1d", "T2d", "T3d", "T4d", "T5d",
        "T6d", "T7d", "T8d", "T9d", "T10d",
        "Drainage Area", "Catchment Relief", "Catchment Length",
        "Drainage Density", "Annual Precipitation", "Population Density",
    ]
    categorical_features = ["Land cover", "Soil type", "lithology type"]
    required = numeric_features + categorical_features + ["Flood Type", "GaugeID"]
    missing = [c for c in required if c not in df.columns]
    if missing:
        print("\nERROR: Missing required columns:", missing)
        return

    df = df[df["Flood Type"].isin(["Flood", "Severe Flood"])].copy()
    df = df.dropna(subset=["GaugeID"])

    y = df["Flood Type"].map({"Flood": 0, "Severe Flood": 1}).astype(int)
    X = df[numeric_features + categorical_features].copy()
    groups = df["GaugeID"].astype(str)

    for col in numeric_features:
        X[col] = pd.to_numeric(X[col], errors="coerce")
    for col in categorical_features:
        X[col] = X[col].where(X[col].notna(), np.nan).astype("object")

    print(f"\nRows: {len(df)}")
    print(f"Unique stations: {groups.nunique()}")
    print("\nTarget counts:")
    print(df["Flood Type"].value_counts())

    split = GroupShuffleSplit(n_splits=1, test_size=0.20, random_state=42)
    train_idx, test_idx = next(split.split(X, y, groups=groups))

    X_train, X_test = X.iloc[train_idx], X.iloc[test_idx]
    y_train, y_test = y.iloc[train_idx], y.iloc[test_idx]
    groups_train = groups.iloc[train_idx]

    shared = set(groups_train).intersection(set(groups.iloc[test_idx]))
    print(f"\nTraining rows: {len(X_train)}")
    print(f"Testing rows: {len(X_test)}")
    print(f"Shared stations: {len(shared)}")
    if shared:
        print("ERROR: Station overlap detected. Stopping.")
        return

    numeric_pipe = Pipeline([
        ("imputer", SimpleImputer(strategy="median")),
        ("scaler", StandardScaler()),
    ])
    categorical_pipe = Pipeline([
        ("imputer", SimpleImputer(strategy="most_frequent")),
        ("onehot", OneHotEncoder(handle_unknown="ignore")),
    ])
    preprocessing = ColumnTransformer([
        ("numeric", numeric_pipe, numeric_features),
        ("categorical", categorical_pipe, categorical_features),
    ])

    models = {
        "Gradient Boosting": GradientBoostingClassifier(
            n_estimators=150,
            learning_rate=0.05,
            max_depth=2,
            min_samples_leaf=10,
            random_state=42,
        ),
        "Hist Gradient Boosting": HistGradientBoostingClassifier(
            max_iter=150,
            learning_rate=0.05,
            max_leaf_nodes=15,
            min_samples_leaf=20,
            l2_regularization=1.0,
            random_state=42,
        ),
        "AdaBoost": AdaBoostClassifier(
            n_estimators=150,
            learning_rate=0.05,
            random_state=42,
        ),
    }

    folds = min(5, groups_train.nunique())
    if folds < 2:
        print("ERROR: Not enough stations for cross-validation.")
        return
    cv = GroupKFold(n_splits=folds)

    results = []
    fitted_models = {}

    for name, estimator in models.items():
        print("\n" + "=" * 66)
        print("MODEL:", name)
        print("=" * 66)

        pipeline = Pipeline([
            ("preprocessing", preprocessing),
            ("model", estimator),
        ])

        scores = cross_validate(
            pipeline,
            X_train,
            y_train,
            groups=groups_train,
            cv=cv,
            scoring={
                "balanced_accuracy": "balanced_accuracy",
                "accuracy": "accuracy",
                "severe_recall": "recall",
            },
            n_jobs=1,
            error_score="raise",
        )

        mean_balanced = float(np.mean(scores["test_balanced_accuracy"]))
        mean_accuracy = float(np.mean(scores["test_accuracy"]))
        mean_recall = float(np.mean(scores["test_severe_recall"]))

        print(f"CV Accuracy: {mean_accuracy:.4f}")
        print(f"CV Balanced Accuracy: {mean_balanced:.4f}")
        print(f"CV Severe Flood Recall: {mean_recall:.4f}")

        fitted = Pipeline([
            ("preprocessing", preprocessing),
            ("model", estimator),
        ])
        print("Training on all training stations...")
        fitted.fit(X_train, y_train)

        results.append({
            "Model": name,
            "CV Accuracy": mean_accuracy,
            "CV Balanced Accuracy": mean_balanced,
            "CV Severe Flood Recall": mean_recall,
        })
        fitted_models[name] = fitted

    comparison = pd.DataFrame(results).sort_values(
        "CV Balanced Accuracy", ascending=False
    )

    print("\n" + "=" * 66)
    print("CROSS-VALIDATION COMPARISON")
    print("=" * 66)
    print(comparison.to_string(index=False))

    best_name = comparison.iloc[0]["Model"]
    best_model = fitted_models[best_name]
    predictions = best_model.predict(X_test)

    print("\n" + "=" * 66)
    print("BEST BOOSTING MODEL - HELD-OUT STATION RESULTS")
    print("=" * 66)
    print("Selected model:", best_name)
    print(f"Accuracy: {accuracy_score(y_test, predictions):.4f}")
    print(f"Balanced Accuracy: {balanced_accuracy_score(y_test, predictions):.4f}")
    print(
        "Severe Flood Recall:",
        f"{recall_score(y_test, predictions, pos_label=1, zero_division=0):.4f}",
    )
    print("\nClassification Report:")
    print(classification_report(
        y_test,
        predictions,
        labels=[0, 1],
        target_names=["Flood", "Severe Flood"],
        zero_division=0,
    ))
    print("Confusion Matrix:")
    print(confusion_matrix(y_test, predictions, labels=[0, 1]))

    print("\nNo existing model files were changed.")
    print("Send the complete output so we can compare these results")
    print("with your Extra Trees and Random Forest results.")


if __name__ == "__main__":
    main()
