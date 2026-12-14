
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  MapPin,
  Database,
  ShieldAlert,
  CheckCircle
} from "lucide-react";
import "./Alerts.css";

function Alerts() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("https://floodguard-ai-api.onrender.com/api/map-data")
      .then((response) => {
        if (!response.ok) {
          throw new Error("Unable to connect to backend.");
        }
        return response.json();
      })
      .then((data) => {
        if (!data.success) {
          throw new Error(data.message || "Dataset unavailable.");
        }
        setRecords(data.locations || []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const total = records.length;

  const floodCount = records.filter(
    (item) => Number(item.floodOccurred) === 1
  ).length;

  const noFloodCount = total - floodCount;

  const floodShare = total
    ? ((floodCount / total) * 100).toFixed(1)
    : "0.0";

  return (
    <div className="alerts-page">

      <div className="alerts-heading">
        <div>
          <h1>Flood Alerts</h1>
          <p>Historical flood records and monitoring information.</p>
        </div>

        <div className="alerts-status">
          <span></span> Dataset Connected
        </div>
      </div>

      <div className="alerts-summary">

        <div className="alert-summary-card">
          <Database />
          <h2>{loading ? "..." : total}</h2>
          <p>Total Records</p>
        </div>

        <div className="alert-summary-card">
          <ShieldAlert />
          <h2>{loading ? "..." : floodCount}</h2>
          <p>Recorded Flood</p>
        </div>

        <div className="alert-summary-card">
          <CheckCircle />
          <h2>{loading ? "..." : noFloodCount}</h2>
          <p>No Flood Recorded</p>
        </div>

      </div>

      <div className="alerts-list">
        <h2>Dataset Monitoring Information</h2>

        {loading && <p>Loading historical records...</p>}

        {error && (
          <p style={{ color: "#ef4444", marginTop: "15px" }}>
            {error}
          </p>
        )}

        {!loading && !error && (
          <>
            <div className="alert-card">
              <div className="alert-icon">
                <AlertTriangle />
              </div>

              <div className="alert-details">
                <div className="alert-title">
                  <h3>Historical Flood Records</h3>
                  <span className="severity high">
                    Dataset
                  </span>
                </div>

                <p>
                  {floodCount} out of {total} records are
                  labelled as flood events.
                </p>

                <div className="alert-meta">
                  <span>
                    <Database size={15} />
                    {floodShare}% historical flood share
                  </span>
                </div>
              </div>
            </div>

            <div className="alert-card">
              <div className="alert-icon">
                <CheckCircle />
              </div>

              <div className="alert-details">
                <div className="alert-title">
                  <h3>Other Historical Records</h3>
                  <span className="severity low">
                    Information
                  </span>
                </div>

                <p>
                  {noFloodCount} records are labelled as
                  no flood recorded.
                </p>

                <div className="alert-meta">
                  <span>
                    <MapPin size={15} />
                    Historical dataset locations
                  </span>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      <p className="alerts-disclaimer">
        These are historical dataset summaries, not real-time
        flood alerts or emergency warnings.
      </p>

    </div>
  );
}

export default Alerts;
