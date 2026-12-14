
import { useEffect, useState } from "react";

const API = "https://floodguard-ai-api.onrender.com";

const styles = {
  page: {
    padding: "24px",
    color: "var(--text-primary, #f1f5f9)",
  },
  card: {
    background: "var(--card-bg, #151d2e)",
    border: "1px solid var(--border-color, #293449)",
    borderRadius: "14px",
    padding: "22px",
    marginBottom: "20px",
  },
  input: {
    width: "100%",
    padding: "11px",
    marginTop: "7px",
    borderRadius: "8px",
    border: "1px solid #39465e",
    background: "#0f172a",
    color: "#fff",
    boxSizing: "border-box",
  },
  label: {
    display: "block",
    marginTop: "15px",
    fontSize: "14px",
    color: "#cbd5e1",
  },
  button: {
    marginTop: "22px",
    padding: "12px 22px",
    background: "#2563eb",
    color: "white",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    fontWeight: "600",
  },
};

export default function Prediction() {
  const [features, setFeatures] = useState({});
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [loadingSample, setLoadingSample] = useState(true);

  useEffect(() => {
    async function loadSample() {
      try {
        const response = await fetch(`${API}/api/sample`);
        const data = await response.json();

        if (!response.ok || data.success === false) {
          throw new Error(data.message || "Could not load sample data");
        }

        const sample =
          data.sample ||
          data.features ||
          data.data ||
          data;

        if (
          !sample ||
          typeof sample !== "object" ||
          Array.isArray(sample)
        ) {
          throw new Error("Invalid sample data received from backend");
        }

        setFeatures(sample);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoadingSample(false);
      }
    }

    loadSample();
  }, []);

  function handleChange(key, value) {
    setFeatures((previous) => ({
      ...previous,
      [key]: value,
    }));

    setResult(null);
  }

  async function handlePrediction(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setResult(null);

    try {
      const response = await fetch(`${API}/api/predict`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(features),
      });

      const data = await response.json();

      if (!response.ok || data.success === false) {
        throw new Error(data.error || data.message || "Prediction failed");
      }

      setResult(data);
    } catch (err) {
      setError(
        err.message || "Unable to connect to the prediction server."
      );
    } finally {
      setLoading(false);
    }
  }

  function formatLabel(key) {
    return key.replace(/_/g, " ");
  }

  if (loadingSample) {
    return (
      <div style={styles.page}>
        <h2>AI Flood Prediction</h2>
        <p>Loading model input fields...</p>
      </div>
    );
  }

  return (
    <div style={styles.page}>
      <h2 style={{ marginBottom: "8px" }}>AI Flood Prediction</h2>

      <p style={{ color: "#94a3b8", marginBottom: "22px" }}>
        Enter the geographical and rainfall features to classify
        the severity of a recorded flood event.
      </p>

      <div style={styles.card}>
        <h3>Prediction Input</h3>

        {error && (
          <p style={{ color: "#f87171" }}>{error}</p>
        )}

        {Object.keys(features).length === 0 ? (
          <p>No input fields received from the backend.</p>
        ) : (
          <form onSubmit={handlePrediction}>
            {Object.entries(features).map(([key, value]) => (
              <label key={key} style={styles.label}>
                {formatLabel(key)}

                <input
                  style={styles.input}
                  type={
                    typeof value === "number" ? "number" : "text"
                  }
                  step="any"
                  value={features[key] ?? ""}
                  onChange={(e) => {
                    const newValue =
                      typeof value === "number"
                        ? e.target.value === ""
                          ? ""
                          : Number(e.target.value)
                        : e.target.value;

                    handleChange(key, newValue);
                  }}
                  required
                />
              </label>
            ))}

            <button
              type="submit"
              style={{
                ...styles.button,
                opacity: loading ? 0.6 : 1,
              }}
              disabled={loading}
            >
              {loading ? "Analyzing..." : "Run AI Prediction"}
            </button>
          </form>
        )}
      </div>

      {result && (
        <div style={styles.card}>
          <h3>Prediction Result</h3>

          <h2
            style={{
              color:
                result.prediction === "Severe Flood"
                  ? "#f87171"
                  : "#fbbf24",
              fontSize: "28px",
            }}
          >
            {result.prediction}
          </h2>

          <p style={{ color: "#94a3b8" }}>
            Model: HistGradientBoosting
          </p>

          <h4>Prediction Probabilities</h4>

          {Object.entries(result.probabilities || {}).map(
            ([name, probability]) => (
              <div key={name} style={{ marginBottom: "16px" }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    marginBottom: "6px",
                  }}
                >
                  <span>{name}</span>
                  <strong>{Number(probability).toFixed(2)}%</strong>
                </div>

                <div
                  style={{
                    height: "10px",
                    background: "#334155",
                    borderRadius: "10px",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      width: `${Math.max(
                        0,
                        Math.min(100, Number(probability))
                      )}%`,
                      height: "100%",
                      background:
                        name === "Severe Flood" ? "#ef4444" : "#f59e0b",
                    }}
                  />
                </div>
              </div>
            )
          )}

          <p style={{ color: "#94a3b8", fontSize: "13px" }}>
            {result.task ||
              "Flood severity classification among recorded flood events."}
          </p>

          <p style={{ color: "#fbbf24", fontSize: "13px" }}>
            {result.warning ||
              "This model does not predict whether a flood will occur."}
          </p>
        </div>
      )}

      <div
        style={{
          ...styles.card,
          borderColor: "#b45309",
        }}
      >
        <h4 style={{ color: "#fbbf24" }}>Important Disclaimer</h4>
        <p style={{ color: "#cbd5e1", fontSize: "13px" }}>
          This is a project-level ML classification model. It classifies
          Flood and Severe Flood among recorded flood events. It is not
          a real-time flood forecasting or public warning system.
        </p>
      </div>
    </div>
  );
}
