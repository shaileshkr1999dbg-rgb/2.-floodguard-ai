import os
from pathlib import Path
import json
import joblib
import pandas as pd

from flask import Flask, jsonify, request
from flask_cors import CORS

BASE_DIR = Path(__file__).resolve().parent

MODEL_PATH = BASE_DIR / "flood_severity_hist_gradient_boosting.joblib"
INFO_PATH = BASE_DIR / "flood_severity_model_info.json"
DATA_PATH = BASE_DIR / "data" / "floodguard_combined_dataset.csv"

app = Flask(__name__)
CORS(app)

model = None
model_error = None

try:
    if not MODEL_PATH.exists():
        raise FileNotFoundError(f"Model not found: {MODEL_PATH}")

    model = joblib.load(MODEL_PATH)

except Exception as error:
    model_error = str(error)


def get_features():
    with open(INFO_PATH, "r", encoding="utf-8") as file:
        info = json.load(file)

    return (
        info["numeric_features"],
        info["categorical_features"]
    )


@app.route("/")
def home():
    return jsonify({
        "project": "FloodGuard AI",
        "status": "Backend running",
        "message": "FloodGuard AI API is ready"
    })


@app.route("/api/health")
def health():
    return jsonify({
        "project": "FloodGuard AI",
        "backend": "Flask",
        "status": "Running",
        "model_loaded": model is not None,
        "model_error": model_error
    })


@app.route("/api/model-info")
def model_info():
    if not INFO_PATH.exists():
        return jsonify({"error": "Model information not found"}), 404

    with open(INFO_PATH, "r", encoding="utf-8") as file:
        info = json.load(file)

    return jsonify(info)


@app.route("/api/sample")
def sample():
    if not DATA_PATH.exists():
        return jsonify({"error": "Dataset not found"}), 404

    try:
        numeric, categorical = get_features()
        df = pd.read_csv(DATA_PATH)

        features = numeric + categorical
        missing = [f for f in features if f not in df.columns]

        if missing:
            return jsonify({"error": f"Missing columns: {missing}"}), 500

        row = df[features].iloc[0].to_dict()

        # Convert NumPy values into JSON-compatible values.
        row = {
            key: None if pd.isna(value) else (
                value.item() if hasattr(value, "item") else value
            )
            for key, value in row.items()
        }

        return jsonify({
            "message": "Example input from the dataset",
            "features": row
        })

    except Exception as error:
        return jsonify({"error": str(error)}), 500


@app.route("/api/predict", methods=["POST"])
def predict():
    if model is None:
        return jsonify({
            "error": "ML model could not be loaded",
            "details": model_error
        }), 503

    try:
        data = request.get_json(silent=True)

        if not isinstance(data, dict):
            return jsonify({
                "error": "Send a JSON object containing the model features"
            }), 400

        numeric, categorical = get_features()
        features = numeric + categorical

        missing = [
            feature for feature in features
            if feature not in data or data[feature] is None
        ]

        if missing:
            return jsonify({
                "error": "Required features are missing",
                "missing_features": missing
            }), 400

        row = {}

        for feature in numeric:
            try:
                row[feature] = float(data[feature])
            except (ValueError, TypeError):
                return jsonify({
                    "error": f"{feature} must be a valid number"
                }), 400

        for feature in categorical:
            if not isinstance(data[feature], str) or not data[feature].strip():
                return jsonify({
                    "error": f"{feature} must be a non-empty string"
                }), 400

            row[feature] = data[feature].strip()

        input_df = pd.DataFrame([row], columns=features)

        prediction = str(model.predict(input_df)[0])

        probabilities = {}

        if hasattr(model, "predict_proba"):
            values = model.predict_proba(input_df)[0]

            probabilities = {
                str(label): round(float(probability) * 100, 2)
                for label, probability in zip(model.classes_, values)
            }

        return jsonify({
            "success": True,
            "prediction": prediction,
            "probabilities": probabilities,
            "task": "Flood vs Severe Flood classification among recorded flood events",
            "warning": "This is not a prediction of whether a flood will occur."
        })

    except Exception as error:
        app.logger.exception("Prediction failed")
        return jsonify({
            "error": "Prediction failed",
            "details": str(error)
        }), 500
    
@app.route("/api/map-data", methods=["GET"])
def map_data():
    try:
        map_dataset_path = BASE_DIR / "data" / "flood_risk_dataset_india.csv"

        df = pd.read_csv(map_dataset_path)

        # Keep records with valid geographical coordinates
        df = df.dropna(subset=["Latitude", "Longitude"])

        # Select a manageable sample for the map
        map_df = df.sample(
            n=min(250, len(df)),
            random_state=42
        )

        locations = []

        for _, row in map_df.iterrows():
            flood_occurred = int(row["Flood Occurred"])

            locations.append({
                "latitude": float(row["Latitude"]),
                "longitude": float(row["Longitude"]),
                "rainfall": round(float(row["Rainfall (mm)"]), 2),
                "waterLevel": round(float(row["Water Level (m)"]), 2),
                "riverDischarge": round(
                    float(row["River Discharge (m³/s)"]), 2
                ),
                "floodOccurred": flood_occurred,
                "status": (
                    "Recorded Flood"
                    if flood_occurred == 1
                    else "No Flood Recorded"
                )
            })

        return jsonify({
            "success": True,
            "totalRecords": len(locations),
            "locations": locations,
            "message": "Locations from the project dataset",
            "warning": "Historical dataset records, not live monitoring data."
        })

    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500



if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port, debug=False)