
import { useEffect, useState } from "react";

import {
  AlertTriangle,
  CloudRain,
  Waves,
  Activity,
  ShieldAlert
} from "lucide-react";

import "./RiskAnalysis.css";

function RiskAnalysis() {
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("https://floodguard-ai-api.onrender.com/api/map-data")
      .then((response) => {
        if (!response.ok) {
          throw new Error("Unable to connect to backend");
        }
        return response.json();
      })
      .then((data) => {
        if (!data.success) {
          throw new Error(data.message || "Dataset unavailable");
        }
        setLocations(data.locations || []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const validRecords = locations.filter(
    (item) =>
      Number.isFinite(Number(item.rainfall)) &&
      Number.isFinite(Number(item.waterLevel)) &&
      Number.isFinite(Number(item.riverDischarge))
  );

  const total = validRecords.length;

  const floodRecords = validRecords.filter(
    (item) => Number(item.floodOccurred) === 1
  ).length;

  const noFloodRecords = total - floodRecords;

  const floodPercentage = total
    ? ((floodRecords / total) * 100).toFixed(1)
    : "0.0";

  const average = (key) => {
    if (!total) return "0.00";

    const sum = validRecords.reduce(
      (result, item) => result + Number(item[key]),
      0
    );

    return (sum / total).toFixed(2);
  };

  const rainfall = average("rainfall");
  const waterLevel = average("waterLevel");
  const discharge = average("riverDischarge");

  return (
    <div className="risk-page">

      <div className="risk-page-heading">
        <div>
          <h2>Flood Risk Analysis</h2>
          <p>
            Historical flood records and environmental data analysis
          </p>
        </div>
        <span className="analysis-status">HISTORICAL ANALYSIS</span>
      </div>

      {loading && <p>Loading historical dataset...</p>}

      {error && (
        <p className="map-error">
          Backend Error: {error}
        </p>
      )}

      {!loading && !error && (
        <>

          <div className="risk-overview">

            <div className="risk-score-card">
              <div className="risk-score-header">
                <ShieldAlert size={22} />
                <span>Historical Flood Records</span>
              </div>

              <div className="risk-score">
                <h1>{floodPercentage}<span>%</span></h1>
                <span className="high-risk-label">
                  RECORDED FLOOD SHARE
                </span>
              </div>

              <p>
                {floodRecords} out of {total} dataset records
                have a recorded flood outcome.
              </p>
            </div>

            <div className="risk-metric-card">
              <CloudRain size={25} />
              <p>Average Rainfall</p>
              <h2>{rainfall} mm</h2>
              <span>Across available records</span>
            </div>

            <div className="risk-metric-card">
              <Waves size={25} />
              <p>Average Water Level</p>
              <h2>{waterLevel} m</h2>
              <span>Across available records</span>
            </div>

            <div className="risk-metric-card">
              <Activity size={25} />
              <p>Average River Discharge</p>
              <h2>{discharge}</h2>
              <span>m³/s</span>
            </div>

          </div>

          <div className="risk-analysis-grid">

            <div className="risk-detail-panel">
              <h3>Dataset Summary</h3>
              <p className="risk-subtitle">
                Historical flood outcome distribution
              </p>

              <div className="factor-list">

                <div className="factor-item">
                  <div className="factor-info">
                    <span>Recorded Flood</span>
                    <strong>{floodRecords}</strong>
                  </div>

                  <div className="factor-track">
                    <div
                      className="factor-fill"
                      style={{
                        width: `${total ? (floodRecords / total) * 100 : 0}%`,
                        background: "#ef4444"
                      }}
                    ></div>
                  </div>
                </div>

                <div className="factor-item">
                  <div className="factor-info">
                    <span>No Flood Recorded</span>
                    <strong>{noFloodRecords}</strong>
                  </div>

                  <div className="factor-track">
                    <div
                      className="factor-fill"
                      style={{
                        width: `${total ? (noFloodRecords / total) * 100 : 0}%`,
                        background: "#22c55e"
                      }}
                    ></div>
                  </div>
                </div>

              </div>
            </div>

            <div className="risk-detail-panel">
              <h3>Historical Classification</h3>
              <p className="risk-subtitle">
                Dataset record categories
              </p>

              <div className="classification-list">
                <div>
                  <span className="class-dot high"></span>
                  Recorded Flood
                  <strong>{floodRecords}</strong>
                </div>

                <div>
                  <span className="class-dot safe"></span>
                  No Flood Recorded
                  <strong>{noFloodRecords}</strong>
                </div>

                <div>
                  <span className="class-dot moderate"></span>
                  Total Records
                  <strong>{total}</strong>
                </div>
              </div>

              <div className="current-classification">
                <AlertTriangle size={19} />
                Historical outcomes, not future predictions.
              </div>
            </div>

          </div>

          <div className="risk-recommendation">
            <div className="recommendation-icon">
              <ShieldAlert size={24} />
            </div>

            <div>
              <h3>Safety Recommendations</h3>
              <ul>
                <li>Monitor river water levels regularly.</li>
                <li>Follow official weather and flood warnings.</li>
                <li>Avoid travelling through waterlogged roads.</li>
                <li>Keep emergency supplies ready in vulnerable areas.</li>
              </ul>
            </div>
          </div>

          <p className="risk-disclaimer">
            Analysis is based on historical dataset records.
            It is not a real-time flood prediction or operational warning system.
          </p>

        </>
      )}

    </div>
  );
}

export default RiskAnalysis;
